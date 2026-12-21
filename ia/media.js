// Imágenes y videos de Milisav IA, hechos en este equipo, sin servidores.
// Motor de imágenes: SD-Turbo (Powered by Stability AI), con ONNX Runtime Web.
import { createTokenizer, generate, MODEL_FILES, TOKENIZER_FILES } from "./imagen.js";

const BASE = "https://huggingface.co/schmuell/sd-turbo-ort-web/resolve/main/";
const CACHE = "ia-imagenes-v1";
const FILES = [
  { key: "vocab", path: TOKENIZER_FILES.vocab, mb: 1.06 },
  { key: "merges", path: TOKENIZER_FILES.merges, mb: 0.52 },
  // La U-Net (1,7 GB) va primero: necesita un bloque de memoria seguido y así lo encuentra libre.
  { key: "unet", ...MODEL_FILES.unet },
  { key: "text_encoder", ...MODEL_FILES.text_encoder },
  { key: "vae_decoder", ...MODEL_FILES.vae_decoder },
];
const TOTAL = FILES.reduce((s, f) => s + f.mb, 0) * 1e6;
export const ENGINE = { gb: TOTAL / 1e9, vram: 3 };

/* ---------- Motor: descarga una vez, guarda en el navegador y prepara la tarjeta gráfica ---------- */
export async function engineCached() {
  try {
    const c = await caches.open(CACHE);
    for (const f of FILES) if (!(await c.match(BASE + f.path))) return false;
    return true;
  } catch { return false }
}
export async function deleteEngine() { try { await caches.delete(CACHE) } catch { } }

async function fetchFile(cache, f, onBytes) {
  const url = BASE + f.path;
  const hit = await cache.match(url);
  if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); onBytes(b.length, true); return b }
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Descarga fallida (${res.status})`);
  const total = +res.headers.get("content-length") || 0;
  const [a, b] = res.body.tee();
  let putError = null;
  const put = cache.put(url, new Response(b, { headers: { "content-type": "application/octet-stream" } })).catch(e => { putError = e });
  const reader = a.getReader();
  let buf = total ? new Uint8Array(total) : null, got = 0;
  const parts = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (buf && got + value.length <= buf.length) buf.set(value, got);
    else { if (buf) { parts.push(buf.slice(0, got)); buf = null } parts.push(value) }
    got += value.length; onBytes(value.length, false);
  }
  await put;
  if (putError) console.warn("No se pudo guardar", f.path, putError);
  if (buf) return got === buf.length ? buf : buf.slice(0, got);
  const out = new Uint8Array(got); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length }
  return out;
}

/* ---------- Separar los pesos del modelo (datos externos de ONNX) ----------
 * Un .onnx con los pesos adentro obliga al navegador a tener dos copias en su memoria de 4 GB al crear la sesión,
 * y la U-Net (1,7 GB) no cabe. Aquí se reescribe solo el «índice» del modelo: cada peso grande pasa a ser una
 * referencia (desplazamiento y largo) dentro del mismo archivo descargado, que ONNX Runtime lee desde JavaScript
 * y sube directo a la tarjeta gráfica. No se copia ni se descarga nada más. */
function readVarint(b, p) {
  let x = 0, k = 1, c;
  do { c = b[p++]; x += (c & 0x7f) * k; k *= 128 } while (c & 0x80);
  return [x, p];
}
function varint(n) {
  const out = [];
  while (n > 127) { out.push((n % 128) | 128); n = Math.floor(n / 128) }
  out.push(n);
  return out;
}
function protoFields(b, start, end) {
  const list = [];
  let p = start;
  while (p < end) {
    const t0 = p;
    let tag; [tag, p] = readVarint(b, p);
    const f = Math.floor(tag / 8), wt = tag & 7;
    let vs = p;
    if (wt === 0) [, p] = readVarint(b, p);
    else if (wt === 1) p += 8;
    else if (wt === 5) p += 4;
    else if (wt === 2) { let len; [len, p] = readVarint(b, p); vs = p; p += len }
    else throw new Error("Modelo ONNX no válido");
    if (p > end) throw new Error("Modelo ONNX incompleto");
    list.push({ f, wt, t0, vs, end: p });
  }
  return list;
}
function concat(parts) {
  let n = 0;
  for (const a of parts) n += a.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const a of parts) { out.set(a, o); o += a.length }
  return out;
}
export function externalize(bytes, name, minBytes = 1024) {
  const enc = new TextEncoder();
  const len = (f, n) => Uint8Array.from([...varint(f * 8 + 2), ...varint(n)]);
  const str = (f, v) => { const b = enc.encode(v); return concat([len(f, b.length), b]) };
  const entry = (k, v) => { const b = concat([str(1, k), str(2, v)]); return concat([len(13, b.length), b]) };
  let moved = 0;
  const top = [];
  for (const t of protoFields(bytes, 0, bytes.length)) {
    if (t.f !== 7 || t.wt !== 2) { top.push(bytes.subarray(t.t0, t.end)); continue }   // 7 = graph
    const graph = [];
    for (const g of protoFields(bytes, t.vs, t.end)) {
      if (g.f !== 5 || g.wt !== 2) { graph.push(bytes.subarray(g.t0, g.end)); continue } // 5 = initializer
      const tf = protoFields(bytes, g.vs, g.end);
      const raw = tf.find(x => x.f === 9 && x.wt === 2);                                // 9 = raw_data
      if (!raw || raw.end - raw.vs < minBytes || tf.some(x => x.f === 14)) { graph.push(bytes.subarray(g.t0, g.end)); continue }
      const body = concat([
        ...tf.filter(x => x !== raw).map(x => bytes.subarray(x.t0, x.end)),
        entry("location", name), entry("offset", String(raw.vs)), entry("length", String(raw.end - raw.vs)),
        Uint8Array.from([14 * 8, 1]),                                                    // data_location = EXTERNAL
      ]);
      graph.push(len(5, body.length), body);
      moved++;
    }
    const gb = concat(graph);
    top.push(len(7, gb.length), gb);
  }
  return { model: concat(top), moved };
}

function toBlob(r) {
  const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(r.width, r.height) : Object.assign(document.createElement("canvas"), { width: r.width, height: r.height });
  c.getContext("2d").putImageData(new ImageData(r.rgba, r.width, r.height), 0, 0);
  return c.convertToBlob ? c.convertToBlob({ type: "image/png" }) : new Promise(res => c.toBlob(res, "image/png"));
}

/**
 * Carga el motor de imágenes en la tarjeta gráfica (WebGPU con «shader-f16»).
 * useGPU: false usa el procesador (muy lento; se usa para probar el motor en equipos sin tarjeta gráfica).
 * onProgress({p, phase}) con phase "descarga", "cache" o "preparar".
 */
export async function loadEngine({ useGPU = true, onProgress } = {}) {
  const ort = await import("./lib/ort.webgpu.bundle.min.mjs");
  ort.env.wasm.wasmPaths = new URL("./lib/", import.meta.url).href;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  ort.env.logLevel = "error";
  const cache = await caches.open(CACHE);
  let done = 0, fromCache = true;
  const tick = (n, cached) => { done += n; if (!cached) fromCache = false; onProgress?.({ p: Math.min(1, done / TOTAL), phase: fromCache ? "cache" : "descarga" }) };

  const dec = new TextDecoder();
  const vocab = JSON.parse(dec.decode(await fetchFile(cache, FILES[0], tick)));
  const merges = dec.decode(await fetchFile(cache, FILES[1], tick));
  const encode = createTokenizer(vocab, merges);

  const base = {
    executionProviders: [useGPU ? "webgpu" : "wasm"],
    enableMemPattern: false, enableCpuMemArena: false,
    extra: { session: { disable_prepacking: "1", use_device_allocator_for_initializers: "1" } },
  };
  // En el procesador, las optimizaciones convertirían los pesos de 16 a 32 bits (el doble de memoria) y no cabrían.
  if (!useGPU) base.graphOptimizationLevel = "disabled";
  const dims = {
    text_encoder: { batch_size: 1, sequence_length: 77 },
    unet: { batch_size: 1, num_channels: 4, height: 64, width: 64, steps: 1, sequence_length: 77 },
    vae_decoder: { batch_size: 1, num_channels_latent: 4, height_latent: 64, width_latent: 64 },
  };
  const s = {};
  try {
    for (const f of FILES.slice(2)) {
      let bytes = await fetchFile(cache, f, tick);
      onProgress?.({ p: done / TOTAL, phase: "preparar" });
      const name = f.key + ".weights";
      const { model } = externalize(bytes, name);
      s[f.key] = await ort.InferenceSession.create(model, { ...base, freeDimensionOverrides: dims[f.key], externalData: [{ path: name, data: bytes }] });
      bytes = null;
    }
  } catch (e) {
    for (const k in s) try { await s[k].release() } catch { }
    throw e;
  }
  let queue = Promise.resolve();
  return {
    gpu: useGPU,
    // Una imagen a la vez: la tarjeta gráfica no gana nada haciendo dos juntas.
    image(prompt, seed) {
      const job = queue.then(async () => toBlob(await generate(ort, s, encode(prompt), seed)));
      queue = job.catch(() => { });
      return job;
    },
    async release() { for (const k in s) try { await s[k].release() } catch { } },
  };
}

/* ---------- Guardado de imágenes en este navegador (IndexedDB) ---------- */
let dbp = null;
function idb() {
  return dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open("milisav-ia", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("media");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction("media", mode), req = fn(t.objectStore("media"));
    t.oncomplete = () => res(req?.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
export const putBlob = (id, blob) => tx("readwrite", st => { st.put(blob, id) });
export const getBlob = id => tx("readonly", st => st.get(id));
export const delBlobs = ids => tx("readwrite", st => { for (const id of ids) st.delete(id) });

/* ---------- Video: escenas animadas en un lienzo, grabadas como archivo ---------- */
export function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  return ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(m => MediaRecorder.isTypeSupported?.(m)) || "";
}
export const SIZES = { "9:16": [720, 1280], "1:1": [1080, 1080], "16:9": [1280, 720] };

/**
 * frames: [{bitmap, caption}], title, format "9:16" | "1:1" | "16:9".
 * Devuelve {el, play, pause, record(onProgress), destroy, duration}.
 */
export function createPlayer({ frames, title = "", format = "9:16", brand = "Hecho con Milisav IA" }) {
  const [W, H] = SIZES[format] || SIZES["9:16"];
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const SCENE = 3.2, FADE = 0.7, END = 2.6, n = frames.length;
  const total = n * SCENE + END;
  const ease = x => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const clamp = x => Math.max(0, Math.min(1, x));
  const font = (w, px) => `${w} ${px}px "Hanken Grotesk", system-ui, sans-serif`;

  function wrap(text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean), lines = [];
    let line = "";
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w } else line = t;
    }
    if (line) lines.push(line);
    return lines.slice(0, 4);
  }
  function scene(i, lt, alpha) {
    const f = frames[i], img = f.bitmap;
    const p = clamp((lt + FADE) / (SCENE + FADE));
    const z = i % 2 === 0 ? 1.04 + 0.12 * p : 1.16 - 0.12 * p;           // acercar o alejar
    const k = Math.max(W / img.width, H / img.height) * z;
    const dw = img.width * k, dh = img.height * k;
    const fx = [p, 1 - p, 0.5][i % 3], fy = i % 2 ? 0.35 + 0.3 * p : 0.65 - 0.3 * p;   // recorrido
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (W - dw) * fx, (H - dh) * fy, dw, dh);
    if (f.caption) {
      const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
      g.addColorStop(0, "rgba(6,18,33,0)"); g.addColorStop(1, "rgba(6,18,33,.8)");
      ctx.fillStyle = g; ctx.fillRect(0, H * 0.45, W, H * 0.55);
      const e = ease(clamp((lt - 0.25) / 0.55));
      const px = Math.round(Math.min(W, H) * (format === "9:16" ? 0.078 : 0.064));
      ctx.font = font(700, px); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      const lines = wrap(f.caption, W * 0.84), lh = px * 1.12;
      const y0 = H * (format === "16:9" ? 0.84 : 0.86) - (lines.length - 1) * lh + (1 - e) * px * 0.6;
      ctx.globalAlpha = alpha * e; ctx.fillStyle = "#fff";
      ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = px * 0.35;
      lines.forEach((l, j) => ctx.fillText(l, W / 2, y0 + j * lh));
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }
  function endCard(alpha, lt) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#0a2540"; ctx.fillRect(0, 0, W, H);
    const e = ease(clamp(lt / 0.8)), px = Math.round(Math.min(W, H) * 0.085);
    ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = font(300, px);
    const lines = wrap(title || "Milisav IA", W * 0.82), lh = px * 1.1;
    const y0 = H / 2 - ((lines.length - 1) * lh) / 2 + (1 - e) * 20;
    ctx.globalAlpha = alpha * Math.max(e, 0.001);
    lines.forEach((l, j) => ctx.fillText(l, W / 2, y0 + j * lh));
    ctx.fillStyle = "#8fd3ff"; ctx.font = font(600, Math.round(px * 0.36));
    ctx.fillText(brand, W / 2, y0 + lines.length * lh + px * 0.2);
    ctx.globalAlpha = 1;
  }
  function draw(t) {
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    if (t < n * SCENE) {
      const i = Math.min(n - 1, Math.floor(t / SCENE)), lt = t - i * SCENE;
      scene(i, lt, 1);
      if (lt > SCENE - FADE) {
        const a = ease(clamp((lt - (SCENE - FADE)) / FADE));
        if (i < n - 1) scene(i + 1, lt - SCENE, a); else endCard(a, 0);
      }
    } else endCard(1, t - n * SCENE);
  }

  // Controles
  const el = document.createElement("div");
  el.className = "player";
  el.style.setProperty("--ar", `${W} / ${H}`);
  const ctl = document.createElement("div");
  ctl.className = "pctl";
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "pbtn";
  const track = document.createElement("div");
  track.className = "track";
  const bar = document.createElement("i");
  track.append(bar);
  const time = document.createElement("span");
  time.className = "ptime";
  ctl.append(btn, track, time);
  el.append(cv, ctl);

  let cur = 0, t0 = 0, playing = false, raf = 0, onEnd = null, recording = false;
  const fmt = s => `0:${String(Math.floor(s)).padStart(2, "0")}`;
  function ui() {
    btn.innerHTML = playing ? '<svg width="18" height="18" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>';
    btn.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
    btn.disabled = recording;
    bar.style.width = (cur / total) * 100 + "%";
    time.textContent = `${fmt(cur)} / ${fmt(total)}`;
  }
  function loop(now) {
    cur = (now - t0) / 1000;
    if (cur >= total) { cur = total; draw(total - 0.001); playing = false; ui(); const f = onEnd; onEnd = null; f?.(); return }
    draw(cur); ui();
    raf = requestAnimationFrame(loop);
  }
  function play() { if (playing) return; if (cur >= total) cur = 0; t0 = performance.now() - cur * 1000; playing = true; raf = requestAnimationFrame(loop); ui() }
  function pause() { cancelAnimationFrame(raf); playing = false; ui() }
  btn.addEventListener("click", () => (playing ? pause() : play()));
  track.addEventListener("click", e => {
    if (recording) return;
    const r = track.getBoundingClientRect();
    cur = clamp((e.clientX - r.left) / r.width) * total;
    t0 = performance.now() - cur * 1000;
    if (!playing) draw(Math.min(cur, total - 0.001));
    ui();
  });

  async function record(onProgress) {
    const mime = pickMime();
    if (!mime || !cv.captureStream) throw new Error("NOREC");
    pause(); cur = 0; draw(0);
    const stream = cv.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8e6 });
    const chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) };
    const stopped = new Promise(r => (rec.onstop = r));
    recording = true;
    rec.start(250);
    const timer = setInterval(() => onProgress?.(cur / total), 250);
    await new Promise(r => { onEnd = r; play() });
    await new Promise(r => setTimeout(r, 150));
    rec.stop();
    await stopped;
    clearInterval(timer);
    stream.getTracks().forEach(t => t.stop());
    recording = false; ui();
    return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.includes("mp4") ? "mp4" : "webm" };
  }

  draw(0.9); ui();
  return { el, play, pause, record, duration: total, destroy() { pause(); frames.forEach(f => f.bitmap.close?.()) } };
}

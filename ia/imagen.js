// Motor de imágenes de Milisav IA: SD-Turbo (Stability AI) con ONNX Runtime.
// Funciona igual en el navegador (WebGPU) y en Node (para pruebas). No usa internet salvo para
// descargar el modelo la primera vez. Powered by Stability AI.

/* ---------- Tokenizador CLIP (el que usa Stable Diffusion para leer el texto) ---------- */
function bytesToUnicode() {
  const bs = [];
  for (let i = 33; i <= 126; i++) bs.push(i);
  for (let i = 161; i <= 172; i++) bs.push(i);
  for (let i = 174; i <= 255; i++) bs.push(i);
  const cs = bs.slice();
  let n = 0;
  for (let b = 0; b < 256; b++) if (!bs.includes(b)) { bs.push(b); cs.push(256 + n); n++ }
  const map = new Map();
  bs.forEach((b, i) => map.set(b, String.fromCodePoint(cs[i])));
  return map;
}

export function createTokenizer(vocab, mergesText) {
  const byteEnc = bytesToUnicode();
  const ranks = new Map();
  const lines = mergesText.split("\n").filter(l => l && !l.startsWith("#version"));
  lines.forEach((l, i) => ranks.set(l.trim(), i));
  const cache = new Map();
  const pat = /<\|startoftext\|>|<\|endoftext\|>|'s|'t|'re|'ve|'m|'ll|'d|[\p{L}]+|[\p{N}]|[^\s\p{L}\p{N}]+/giu;
  const utf8 = new TextEncoder();

  function bpe(token) {
    if (cache.has(token)) return cache.get(token);
    let word = [...token];
    word[word.length - 1] += "</w>";
    while (word.length > 1) {
      let best = null, bestRank = Infinity;
      for (let i = 0; i < word.length - 1; i++) {
        const r = ranks.get(word[i] + " " + word[i + 1]);
        if (r !== undefined && r < bestRank) { bestRank = r; best = i }
      }
      if (best === null) break;
      const a = word[best], b = word[best + 1], out = [];
      for (let i = 0; i < word.length;) {
        if (i < word.length - 1 && word[i] === a && word[i + 1] === b) { out.push(a + b); i += 2 }
        else { out.push(word[i]); i++ }
      }
      word = out;
    }
    cache.set(token, word);
    return word;
  }

  return function encode(text, maxLen = 77) {
    const clean = String(text).normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
    const ids = [];
    // «!» es un símbolo especial en el tokenizador de SD 2.x (id 0): se separa antes, igual que en diffusers.
    clean.split("!").forEach((part, k) => {
      if (k) ids.push(0);
      for (const m of part.matchAll(pat)) {
        const tok = [...utf8.encode(m[0])].map(b => byteEnc.get(b)).join("");
        for (const piece of bpe(tok)) { const id = vocab[piece]; if (id !== undefined) ids.push(id) }
      }
    });
    const out = new Int32Array(maxLen); // relleno con «!» (id 0), como el tokenizador de SD 2.x
    out[0] = 49406;
    const body = ids.slice(0, maxLen - 2);
    out.set(body, 1);
    out[body.length + 1] = 49407;
    return out;
  };
}

/* ---------- Ruido con semilla, para poder repetir o variar una imagen ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}
function randn(n, seed) {
  const r = rng(seed), out = new Float32Array(n);
  for (let i = 0; i < n; i += 2) {
    const u = Math.max(r(), 1e-12), v = r(), m = Math.sqrt(-2 * Math.log(u));
    out[i] = m * Math.cos(2 * Math.PI * v);
    if (i + 1 < n) out[i + 1] = m * Math.sin(2 * Math.PI * v);
  }
  return out;
}

// Sigma del último paso (t = 999) con los betas de SD 2.1 («scaled_linear»): ≈ 14.6146
const SIGMA = (() => {
  const T = 1000, a = Math.sqrt(0.00085), b = Math.sqrt(0.012);
  let ac = 1;
  for (let i = 0; i < T; i++) { const beta = (a + (b - a) * i / (T - 1)) ** 2; ac *= 1 - beta }
  return Math.sqrt((1 - ac) / ac);
})();
const VAE_SCALE = 0.18215;

export const MODEL_FILES = {
  text_encoder: { path: "text_encoder/model.onnx", mb: 681 },
  unet: { path: "unet/model.onnx", mb: 1733 },
  vae_decoder: { path: "vae_decoder/model.onnx", mb: 99 },
};
export const TOKENIZER_FILES = { vocab: "tokenizer/vocab.json", merges: "tokenizer/merges.txt" };

/**
 * Genera una imagen de 512×512 en un solo paso.
 * ort: el módulo de ONNX Runtime; s: {text_encoder, unet, vae_decoder} (sesiones); ids: Int32Array(77).
 * Devuelve {rgba: Uint8ClampedArray, width, height}.
 */
export async function generate(ort, s, ids, seed = 1, size = 64) {
  const te = await s.text_encoder.run({ input_ids: new ort.Tensor("int32", ids, [1, ids.length]) });
  const hidden = te.last_hidden_state;

  const n = 4 * size * size;
  const latents = randn(n, seed);
  for (let i = 0; i < n; i++) latents[i] *= SIGMA;          // ruido inicial
  const scaled = new Float32Array(n);
  const k = 1 / Math.sqrt(SIGMA * SIGMA + 1);
  for (let i = 0; i < n; i++) scaled[i] = latents[i] * k;   // entrada escalada para la U-Net

  const un = await s.unet.run({
    sample: new ort.Tensor("float32", scaled, [1, 4, size, size]),
    timestep: new ort.Tensor("int64", BigInt64Array.from([999n]), [1]),
    encoder_hidden_states: hidden,
  });
  const eps = un.out_sample.data;

  const x0 = new Float32Array(n);                           // un paso de Euler hasta sigma = 0
  for (let i = 0; i < n; i++) x0[i] = (latents[i] - SIGMA * eps[i]) / VAE_SCALE;

  const vae = await s.vae_decoder.run({ latent_sample: new ort.Tensor("float32", x0, [1, 4, size, size]) });
  const img = vae.sample.data, W = size * 8, H = size * 8, plane = W * H;
  const rgba = new Uint8ClampedArray(plane * 4);
  for (let p = 0; p < plane; p++) {
    rgba[p * 4] = (img[p] / 2 + 0.5) * 255;
    rgba[p * 4 + 1] = (img[plane + p] / 2 + 0.5) * 255;
    rgba[p * 4 + 2] = (img[2 * plane + p] / 2 + 0.5) * 255;
    rgba[p * 4 + 3] = 255;
  }
  for (const t of [hidden]) t.dispose?.();
  return { rgba, width: W, height: H };
}

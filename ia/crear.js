// Juegos y modelos 3D dentro de la conversación: lo que se ve mientras se construyen, los cambios y las descargas.
// Funciona sin modelo de chat; si hay uno cargado, le pide solo lo creativo.
import { Juego, planJuego, editarJuego, ajustar, limpiarJuego } from "./juegos.js";
import { planModelo, editarModelo, limpiarModelo, aGLB, aSTL, medidas, DISENOS } from "./modelos3d.js";
import { elMotor, Visor3D, fotoModelo, intencion, esCambio, parcial, preguntaJuego, unirJuego, preguntaCambio, aplicarCambios, preguntaModelo, pasosJuego, pasosModelo, juegoEnHTML, cuentas } from "./taller.js";

export { intencion, esCambio, parcial, cuentas };
export const CSS = `
.obra{max-width:820px}
.obra .ph{aspect-ratio:16/10;max-height:none}
.poster{position:relative;display:block;width:100%;max-width:420px;padding:0;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--bg2);aspect-ratio:16/10}
.poster img{width:100%;height:100%;object-fit:cover;display:block}
.poster span{position:absolute;left:10px;bottom:10px;background:var(--ink);color:var(--bg);font-weight:700;font-size:14px;border-radius:999px;padding:7px 14px}
.pasos{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;padding:0;list-style:none}
.pasos li{font-size:14px;background:var(--bg2);border:1px solid var(--line);border-radius:999px;padding:4px 12px;color:var(--mute);animation:entra .3s}
.pasos b{color:var(--ink);font-weight:600}
@keyframes entra{from{opacity:0;transform:translateY(6px)}}
.estado{display:flex;align-items:center;gap:10px;color:var(--mute);font-size:15px;margin:10px 0 0;min-height:24px}
.rapidos{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}
.rapidos button{border:1px solid var(--line);background:none;border-radius:999px;padding:0 14px;min-height:40px;font-size:14px;color:var(--sky)}
.rapidos button:hover{background:var(--bg2);border-color:var(--sky)}
.hizo{margin:10px 0 0;color:var(--mute);font-size:14px}
.hizo summary{cursor:pointer;min-height:32px;display:flex;align-items:center}
.hizo ol{margin:4px 0 0;padding-left:22px}`;

const JUEGOS = [
  ["Plataformas en la nieve", "un robot azul, enemigos y un jefe al final", "Un juego de plataformas en la nieve con un robot azul y un jefe final"],
  ["Batalla de zombis", "un ninja que dispara, de noche", "Un juego donde soy un ninja y disparo contra zombis de noche"],
  ["Carreras en el desierto", "carros, turbo y siete rivales", "Una carrera de carros en el desierto con turbo"],
  ["Aventura en los dulces", "un conejo que busca corazones", "Una aventura de un conejo que recoge corazones en el país de los dulces"],
  ["Batalla espacial", "una nave contra platillos y un jefe", "Un juego de una nave espacial contra platillos con jefe final"],
  ["Fuga por la ciudad", "un encapuchado que esquiva robots", "Un juego de un encapuchado rojo que corre sin parar por la ciudad y esquiva robots"],
];
const MODELOS = [
  ["Hoodie", "rojo con cordones blancos", "Un hoodie rojo con cordones blancos"], ["Gato con estilo", "con gafas y corona dorada", "Un gato negro con gafas y corona dorada"], ["Robot héroe", "con capa y escudo", "Un robot celeste con capa roja y escudo dorado"],
  ["Casa del árbol", "con escalera y techo rojo", "Una casa del árbol"], ["Dragón", "morado con sombrero", "Un dragón morado con sombrero negro"], ["Trofeo", "de oro, para imprimir en 3D", "Un trofeo de oro"],
];
const RAPIDO = { game: ["Más difícil", "Otro mundo", "Otro héroe", "Con jefe final", "Más enemigos"], model3d: ["Más alto", "Ponle un sombrero", "Ponle alas", "Píntalo de azul"] };

export function crearTaller(app) {
  const { S, esc, chat, newChat, paint, saveChats, toast, download, fileName, pedirJSON, toBottom } = app;
  let activo = null;                                  // {key, obj}: solo hay una escena encendida a la vez
  const caja = k => document.querySelector(`[data-obra="${CSS_.escape(k)}"]`), clave = (c, i) => `${c.id}:${i}`;
  const msj = k => { const [id, i] = k.split(":"); return S.chats.find(c => c.id === id)?.messages[+i] };
  const es = k => k === "game" || k === "model3d";
  const copia = o => JSON.parse(JSON.stringify(o));

  /* ---------- La escena ---------- */
  function soltar() { if (!activo) return; activo.obj.cerrar(); activo = null; try { elMotor().vaciar() } catch { } }
  function encender(key, m, op) {
    soltar(); const M = elMotor();
    const obj = m.kind === "game" ? new Juego(M, limpiarJuego(m.spec)) : new Visor3D(M, limpiarModelo(m.model)); activo = { key, obj };
    if (op?.armando && obj.cargar && m.kind === "game") obj.cargar(limpiarJuego(m.spec), { armar: true, panel: false });
    const b = caja(key); if (b) { b.replaceChildren(obj.el); obj.arrancar?.(); obj.pedir?.() } return obj;
  }
  function montar() {
    const B = [...document.querySelectorAll("[data-obra]")]; if (activo && !caja(activo.key)) soltar();
    if (!activo && B.length && !S.busy) { const k = B[B.length - 1].dataset.obra, m = msj(k); if (m && (m.spec || m.model)) try { encender(k, m) } catch (e) { sinGraficos(B[B.length - 1], e) } }
    for (const b of B) {
      const k = b.dataset.obra, m = msj(k); if (activo?.key === k) { if (activo.obj.el.parentNode !== b) { b.replaceChildren(activo.obj.el); activo.obj.arrancar?.(); activo.obj.pedir?.() } continue }
      if (b.firstElementChild?.classList.contains("poster") || !m || !(m.spec || m.model)) continue;
      const p = document.createElement("button"); p.type = "button"; p.className = "poster"; p.dataset.cr = "abrir"; p.dataset.k = k; if (/^data:image\/jpeg;base64,/.test(m.foto || "")) { const i = new Image(); i.src = m.foto; i.alt = ""; p.append(i) } const s = document.createElement("span"); s.textContent = m.kind === "game" ? "Abrir juego" : "Abrir modelo"; p.append(s); b.replaceChildren(p);
    }
  }
  function sinGraficos(b, e) { console.error(e); b.innerHTML = `<div class="ph">${e?.message === "SIN_WEBGL" ? "Este navegador no puede mostrar gráficos 3D. Prueba con Chrome o Edge, o reinicia el navegador si antes sí funcionaba." : "No se pudo mostrar la escena. Recarga la página."}</div>` }
  function retratar(m) { try { const o = activo.obj; m.foto = m.kind === "game" ? o.m.foto(360, 225, o.vista.escena(0, { salta: true })) : fotoModelo(o.m, m.model, 360, 225, "image/jpeg"); o.pintar?.(0); o.pedir?.() } catch (e) { console.error(e) } }

  /* ---------- Lo que se escribe en la conversación ---------- */
  const li = l => (l || []).map(([k, v]) => `<li><b>${esc(k)}</b> ${esc(v)}</li>`).join("");
  const ICO = { baja: app.DL_ICON, otra: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>', juego: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5.500"/><path d="M7 10.500v4M5 12.500h4M15.500 11.500h.01M18 13.500h.01"/></svg>' };
  function html(m, i, live) {
    const k = clave(chat(), i), tiene = m.spec || m.model;
    return `<div class="obra">${tiene || live ? `<div data-obra="${esc(k)}"></div>` : ""}<ul class="pasos" data-pasos="${esc(k)}">${li(m.pasos)}</ul>${live ? `<p class="estado"><span class="dots"><i></i><i></i><i></i></span><span data-estado>${esc(m.estado || "Pensando…")}</span></p>` : ""}</div>`;
  }
  function acts(m, i) {
    if (!(m.spec || m.model)) return ""; const b = (cr, ic, t) => `<button type="button" data-cr="${cr}" data-i="${i}">${ic}${t}</button>`, ult = i === chat().messages.length - 1;
    const log = m.log?.length ? `<details class="hizo"><summary>Ver qué hizo la IA, paso a paso</summary><ol>${m.log.map(t => `<li>${esc(t)}</li>`).join("")}</ol></details>` : "";
    return `<div class="acts">${m.kind === "game" ? b("html", ICO.baja, "Descargar juego") + b("otra", ICO.otra, "Otra versión") : b("glb", ICO.baja, "Descargar GLB") + b("stl", ICO.baja, "STL para imprimir") + b("png", ICO.baja, "Foto") + b("jugar", ICO.juego, "Hacer un juego con esto")}</div>${ult ? `<div class="rapidos">${RAPIDO[m.kind].map(t => `<button type="button" data-cr="rapido" data-i="${i}">${t}</button>`).join("")}</div>` : ""}${log}`;
  }
  function saludo(modo) {
    const g = modo === "game", l = g ? JUEGOS : MODELOS;
    return `<div class="wrap"><div class="greet"><h1>${g ? "¿Qué juego hacemos?" : "¿Qué modelo 3D hacemos?"}</h1><p>${g ? "Di el personaje, el lugar y contra quién. Verás cómo se arma y podrás jugarlo aquí mismo." : "Personajes, animales, vehículos, ropa, objetos… con los colores y accesorios que quieras."} No hay que descargar nada.</p>
      <div class="sugs">${l.map((x, i) => `<button type="button" data-cr="idea" data-i="${i}"><b>${x[0]}</b><span>${x[1]}</span></button>`).join("")}</div></div></div>`;
  }

  /* ---------- Hacer ---------- */
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  function marca(a, k, { estado, pasos, log } = {}) {
    if (estado) { a.estado = estado; const e = document.querySelector("[data-estado]"); if (e) e.textContent = estado; app.paintTop() } if (log) (a.log ||= []).push(log);
    if (pasos && JSON.stringify(pasos) !== JSON.stringify(a.pasos)) { const antes = new Set((a.pasos || []).map(String)); a.pasos = pasos; const u = document.querySelector(`[data-pasos="${CSS_.escape(k)}"]`); if (u) { u.innerHTML = li(pasos); [...u.children].forEach((e, i) => { if (antes.has(String(pasos[i]))) e.style.animation = "none" }) } }
  }
  // Muestra un guion en la escena; solo vuelve a armar el mundo si de verdad cambió algo que se ve.
  const visible = s => { const { titulo, historia, ...o } = s; return JSON.stringify(o) };
  function mostrar(a, k) {
    const s = limpiarJuego(a.spec); try { if (activo?.key !== k) { encender(k, a, { armando: true }); return } if (visible(activo.obj.s) !== visible(s)) activo.obj.cargar(s, { armar: true, panel: false }); else activo.obj.s = activo.obj.S.s = s } catch (e) { const b = caja(k); if (b) sinGraficos(b, e) }
  }
  async function terminarJuego(a, k, t0) {
    marca(a, k, { estado: "Un jugador automático lo está probando…" });
    const r = await ajustar(a.spec, t => marca(a, k, { log: t, estado: t }), () => pausa(30)); a.spec = r.juego; marca(a, k, { pasos: pasosJuego(a.spec) }); if (!r.prueba.gano) a.note = "El jugador automático no logró ganarlo: puede que te quede difícil. Pide «más fácil» si hace falta."; mostrar(a, k);
    const falta = 2300 - (performance.now() - t0); if (falta > 0 && !S.stopped) await pausa(falta); a.title = a.spec.titulo; if (activo?.key === k) { retratar(a); activo.obj.armar = false }
  }
  async function nuevoJuego(a, k, texto, semilla) {
    const t0 = performance.now(), p = planJuego(texto), sabe = p.reconocido; if (semilla) p.juego.semilla = semilla; if (a.heroe) { p.juego.heroe = { ...p.juego.heroe, propio: a.heroe }; p.juego.titulo = p.juego.historia = ""; p.juego = limpiarJuego(p.juego); if (!sabe.includes("heroe")) sabe.push("heroe"); delete a.heroe }
    a.spec = p.juego; marca(a, k, { estado: "Armando el mundo…", pasos: pasosJuego(a.spec), log: sabe.length ? `Del pedido entendí: ${sabe.map(x => ({ tipo: "el género", mundo: "el lugar", heroe: "el héroe", enemigo: "los enemigos", premio: "los premios", poder: "el poder" })[x]).join(", ")}.` : "No dijiste detalles, así que los elegí yo." }); if (p.famoso) (a.log ||= []).push("Ese juego ya existe: hice uno original del mismo estilo."); mostrar(a, k);
    if (S.ready) {
      const q = preguntaJuego(texto, a.spec, sabe), base = a.spec; marca(a, k, { estado: "La IA escribe la historia…" });
      const r = await pedirJSON(q.mensajes, q.esquema, 260, j => { if (!j) return; const listo = Object.fromEntries(q.falta.filter(x => j[x] && (typeof j[x] !== "object" || j[x].color)).map(x => [x, j[x]])), n = unirJuego(base, listo, q.falta); if (visible(n) !== visible(a.spec)) { a.spec = n; mostrar(a, k); marca(a, k, { pasos: pasosJuego(n) }) } if (j.titulo) marca(a, k, { estado: j.historia ? `«${j.historia}»` : `«${j.titulo}»` }) });
      if (r) { a.spec = unirJuego(base, r, q.falta); marca(a, k, { pasos: pasosJuego(a.spec), log: `El modelo de chat escribió el título y la historia${q.falta.length ? ", y eligió lo que no dijiste" : ""}.` }); mostrar(a, k) } else a.log.push("El modelo de chat no respondió a tiempo: usé un título y una historia del motor.");
    }
    await terminarJuego(a, k, t0);
  }
  async function cambiarJuego(a, k, texto, antes) {
    const t0 = performance.now(); a.spec = copia(antes); marca(a, k, { estado: "Aplicando el cambio…", pasos: pasosJuego(a.spec) }); mostrar(a, k); let r = editarJuego(a.spec, texto);
    if (!r && S.ready) { const q = preguntaCambio(texto, a.spec); marca(a, k, { estado: "La IA piensa cómo hacer ese cambio…" }); const j = await pedirJSON(q.mensajes, q.esquema, 220); r = j && aplicarCambios(a.spec, j.cambios) }
    if (!r) { a.note = `No supe hacer ese cambio, así que lo dejé igual. Puedo cambiar el género, el mundo, el héroe, los enemigos, los premios, el poder, las vidas, la velocidad, la dificultad y agregar un jefe.${S.ready ? "" : " Con un modelo de chat cargado entiendo más cosas."}`; activo?.obj.panel("inicio"); a.title = a.spec.titulo; if (activo?.key === k) retratar(a); return }
    a.spec = r.juego; marca(a, k, { pasos: pasosJuego(a.spec), log: `Cambios: ${r.hechos.join(", ")}.` }); mostrar(a, k); await terminarJuego(a, k, t0);
  }
  function verModelo(a, k) { const m = limpiarModelo(a.model); a.model = m; try { if (activo?.key !== k) encender(k, a); else activo.obj.cargar(m) } catch (e) { const b = caja(k); if (b) sinGraficos(b, e) } }
  function terminarModelo(a, k) { a.title = a.model.nombre; const d = medidas(a.model).map(v => v.toFixed(1).replace(".", ",")); marca(a, k, { pasos: [...pasosModelo(a.model), ["Medidas", d.join(" × ")]] }); if (activo?.key === k) retratar(a) }
  async function nuevoModelo(a, k, texto) {
    const p = planModelo(texto); if (p.reconocido) { a.model = p.modelo; marca(a, k, { estado: "Uniendo las piezas…", log: `Usé el diseño «${p.modelo.base}» de la biblioteca${p.modelo.accesorios.length ? ` y le puse ${p.modelo.accesorios.map(x => x.tipo).join(" y ")}` : ""}.` }); verModelo(a, k); await pausa(500); return terminarModelo(a, k) }
    if (!S.ready) { a.note = `«${p.modelo.nombre}» no está en mi biblioteca de ${Object.keys(DISENOS).length} diseños. Carga un modelo de chat (mejor Potente) para que la IA lo arme parte por parte, o prueba con algo parecido: un animal, un personaje, un vehículo, un mueble, comida o ropa.`; return }
    const q = preguntaModelo(texto); marca(a, k, { estado: "La IA piensa de qué partes está hecho…", log: "No está en la biblioteca, así que el modelo de chat lo armó parte por parte." }); let n = 0;
    const r = await pedirJSON(q.mensajes, q.esquema, 900, j => { const P = (j?.partes || []).filter(x => x?.forma && x.color && x.fondo); if (P.length > n) { n = P.length; a.model = { nombre: j.nombre, base: "ninguna", partes: P }; verModelo(a, k); marca(a, k, { estado: `Poniendo la parte ${n}…`, pasos: pasosModelo(a.model) }) } });
    const P = (r?.partes || []).filter(x => x?.forma && x.color); if (!P.length) { a.error = "La IA no logró armarlo. Prueba a describirlo de otra forma."; delete a.model; return } a.model = { nombre: r.nombre || p.modelo.nombre, base: "ninguna", partes: P }; verModelo(a, k); terminarModelo(a, k);
    if (S.ready !== "potente" && S.ready !== "maxima") a.note = "Lo armó un modelo de chat pequeño, que en objetos nuevos suele quedarse corto. Con Potente o Máxima sale mejor.";
  }
  async function cambiarModelo(a, k, texto, antes) {
    a.model = copia(antes); const r = editarModelo(a.model, texto); if (r) { a.model = r.modelo; marca(a, k, { log: `Cambios: ${r.hechos.join(", ")}.` }); verModelo(a, k); await pausa(300); return terminarModelo(a, k) }
    const p = planModelo(texto); if (p.reconocido) { a.model = null; return nuevoModelo(a, k, texto) } verModelo(a, k); terminarModelo(a, k); a.note = "No supe hacer ese cambio, así que lo dejé igual. Puedo cambiar los colores y el tamaño (más alto, ancho, largo…) y ponerle o quitarle sombrero, gorra, corona, gafas, alas, capa, antenas, cuernos, espada, escudo, bufanda o mochila.";
  }
  // Deja la escena completa a la vista, con sus botones debajo.
  const alTiro = k => { const f = () => { const b = caja(k), l = document.querySelector("#log"); if (!b || !b.offsetHeight) return toBottom(); l.scrollTop += b.getBoundingClientRect().top - l.getBoundingClientRect().top - 44 }; f(); setTimeout(f, 80) };
  async function hacer(tipo, texto, extra = {}) {
    if (S.busy) return; const c = chat() || newChat(); if (!c.messages.length) c.title = texto.replace(/\s+/g, " ").slice(0, 60);
    const prev = [...c.messages].reverse().find(m => m.kind === tipo && (m.spec || m.model)), cambio = !extra.nuevo && prev && (extra.cambio || esCambio(texto));
    c.messages.push({ role: "user", content: texto }); const a = { role: "assistant", kind: tipo, prompt: texto, pasos: [], log: [], estado: "Leyendo tu idea…", ...(extra.heroe ? { heroe: extra.heroe } : {}) }; c.messages.push(a); const k = clave(c, c.messages.length - 1);
    soltar(); S.busy = true; S.busyKind = tipo; S.stopped = false; c.updated = Date.now(); paint(); alTiro(k);
    try { if (tipo === "game") await (cambio ? cambiarJuego(a, k, texto, prev.spec) : nuevoJuego(a, k, texto)); else await (cambio ? cambiarModelo(a, k, texto, prev.model) : nuevoModelo(a, k, texto)) }
    catch (e) { console.error(e); a.error = e?.message === "SIN_WEBGL" ? "Este navegador no puede mostrar gráficos 3D. Prueba con Chrome o Edge." : "Algo salió mal al crearlo: " + String(e?.message || e).slice(0, 200) }
    delete a.estado; delete a.heroe; if (!a.model) delete a.model; S.busy = false; S.busyKind = null; c.updated = Date.now(); saveChats(); paint(); if (activo?.key === k && a.kind === "game" && activo.obj.modo === "muestra") activo.obj.panel("inicio"); alTiro(k);
  }
  /** ¿Este mensaje del chat pide un juego o un modelo, o un cambio del que se acaba de hacer? */
  function detectar(texto) {
    const t = intencion(texto); if (t) return t === "juego" ? "game" : "model3d"; const c = chat(), u = c?.messages[c.messages.length - 1]; if (!u || !es(u.kind) || !esCambio(texto)) return null;
    return (u.kind === "game" ? u.spec && editarJuego(u.spec, texto) : u.model && editarModelo(u.model, texto)) ? u.kind : null;
  }

  /* ---------- Botones ---------- */
  async function clic(t) {
    const q = t.dataset.cr; if (!q) return false; const c = chat(), i = +t.dataset.i, m = c?.messages[i];
    if (q === "idea") { const x = (S.mode === "game" ? JUEGOS : MODELOS)[i]; hacer(S.mode, x[2]) }
    if (q === "abrir" && !S.busy) { const o = msj(t.dataset.k), b = caja(t.dataset.k); try { encender(t.dataset.k, o); montar() } catch (e) { sinGraficos(b, e) } }
    if (S.busy && q !== "html") return true;
    if (q === "rapido") hacer(m.kind, t.textContent, { cambio: true });
    if (q === "otra") hacer("game", m.prompt && !esCambio(m.prompt) ? m.prompt : [...c.messages].reverse().find(x => x.kind === "game" && !esCambio(x.prompt))?.prompt || "Un juego", { nuevo: true, ...(m.spec.heroe.propio ? { heroe: m.spec.heroe.propio } : {}) });
    if (q === "jugar") { S.mode = S.set.mode = "game"; app.saveSet(); hacer("game", `Un juego con mi modelo: ${m.model.nombre}`, { nuevo: true, heroe: copia(m.model) }) }
    if (q === "html") { try { t.disabled = true; download(new Blob([await juegoEnHTML(limpiarJuego(m.spec))], { type: "text/html" }), fileName(m.spec.titulo) + ".html"); toast("Juego descargado: se abre con doble clic y no necesita internet") } catch (e) { console.error(e); toast("No se pudo descargar el juego") } t.disabled = false }
    if (q === "glb") { download(new Blob([aGLB(limpiarModelo(m.model))], { type: "model/gltf-binary" }), fileName(m.model.nombre) + ".glb"); toast("GLB listo para Blender, Unity, Godot, Unreal o Roblox Studio") }
    if (q === "stl") { download(new Blob([aSTL(limpiarModelo(m.model))], { type: "model/stl" }), fileName(m.model.nombre) + ".stl"); toast("STL listo: mide 80 mm en su lado más largo") }
    if (q === "png") { const u = fotoModelo(elMotor(), m.model, 1600, 1200, "image/png"); activo?.obj.pedir?.(); activo?.obj.pintar?.(0); download(await (await fetch(u)).blob(), fileName(m.model.nombre) + ".png") }
    return true;
  }
  const resumen = m => (m.kind === "game" ? `(Aquí creé un videojuego jugable: «${m.title || m.prompt}».)` : `(Aquí creé un modelo 3D: «${m.title || m.prompt}».)`);
  return { es, html, acts, saludo, montar, soltar, hacer, detectar, clic, resumen, activo: () => activo };
}
const CSS_ = globalThis.CSS;

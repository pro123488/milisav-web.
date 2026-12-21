// El taller de Milisav IA: une el modelo de chat con el motor de juegos y el de modelos 3D.
// La IA no escribe código: escribe un guion corto con opciones cerradas. Así gasta poco, no se equivoca de formato
// y se puede ver cómo va armando el resultado mientras escribe.
import { Motor, construir, matriz, porMatriz } from "./motor3d.js";
import { NOMBRES_COLOR, concordar, PERSONAJES, VEHICULOS, OBJETOS, FORMAS_IA, LUGARES, compilar, limpiarModelo, quitarTildes, DISENOS } from "./modelos3d.js";
import { TIPOS, MUNDOS, PODERES, CONDUCTAS, limpiarJuego, nombreDe, plural, ponerCSS, CSS_JUEGO } from "./juegos.js";

/* ---------- Lo que se le pide a la IA ---------- */
const TODOS = [...new Set([...PERSONAJES, ...VEHICULOS, ...OBJETOS])], uno = l => ({ type: "string", enum: l }), txt = { type: "string" };
const obj = p => ({ type: "object", properties: p, required: Object.keys(p), additionalProperties: false });
const BICHOS = PERSONAJES.filter(k => !["persona", "encapuchado", "rey"].includes(k)), HEROES = [...PERSONAJES, ...VEHICULOS];
// Lo que el usuario dijo ya lo entendió el motor (planJuego). A la IA solo se le pregunta lo que falta y lo creativo:
// así cumple siempre el pedido, tarda pocos segundos y sirve hasta con el modelo más pequeño.
const PREGUNTAS = {
  tipo: [uno(Object.keys(TIPOS)), "tipo: explorar (recoger cosas en un mapa abierto), plataformas (saltar hasta la meta), corredor (correr sin parar y esquivar), arena (resistir oleadas disparando), nave (volar y disparar), carrera (carros en una pista)."],
  mundo: [uno(Object.keys(MUNDOS)), `mundo: ${Object.keys(MUNDOS).join(", ")}.`],
  heroe: [obj({ modelo: uno(HEROES), color: uno(NOMBRES_COLOR) }), `heroe, modelo: ${HEROES.join(", ")}.`],
  enemigo: [obj({ modelo: uno(BICHOS), color: uno(NOMBRES_COLOR) }), `enemigo, modelo distinto al héroe: ${BICHOS.join(", ")}.`],
  premio: [obj({ modelo: uno(OBJETOS), color: uno(NOMBRES_COLOR) }), `premio, modelo: ${OBJETOS.join(", ")}.`],
};
/** Qué preguntarle a la IA para completar este plan. */
export function preguntaJuego(pedido, plan, sabido) {
  const falta = Object.keys(PREGUNTAS).filter(k => !sabido.includes(k) && !(k === "enemigo" && plan.tipo === "carrera")), s = plan, ya = [];
  if (sabido.includes("tipo")) ya.push(`es de ${TIPOS[s.tipo].nombre.toLowerCase()} (${TIPOS[s.tipo].quieto})`); if (sabido.includes("mundo")) ya.push(`ocurre en ${MUNDOS[s.mundo].nombre}`); if (sabido.includes("heroe")) ya.push(`el héroe es ${s.heroe.propio ? s.heroe.propio.nombre : nombreDe(s.heroe.modelo) + " " + s.heroe.color}`); if (sabido.includes("enemigo")) ya.push(`los enemigos son ${plural(s.enemigo.modelo)}`); if (sabido.includes("premio")) ya.push(`se recogen ${plural(s.premio.modelo)}`); if (s.jefe) ya.push("al final hay un jefe");
  const sys = `Eres guionista de videojuegos. Respondes solo con el JSON, en español.
${falta.map(k => PREGUNTAS[k][1]).join("\n")}${falta.some(k => !["tipo", "mundo"].includes(k)) ? `\ncolor: ${NOMBRES_COLOR.join(", ")}.` : ""}
titulo: nombre original del juego, de 2 a 5 palabras, sin nombres de juegos famosos.
historia: una frase corta y emocionante para el jugador, de 8 a 16 palabras, que hable del héroe y de su misión.
Elige lo que combine con el pedido.`;
  return { mensajes: [{ role: "system", content: sys }, { role: "user", content: `Pedido: ${pedido}${ya.length ? `\nYa está decidido: ${ya.join("; ")}.` : ""}` }], esquema: obj({ ...Object.fromEntries(falta.map(k => [k, PREGUNTAS[k][0]])), titulo: txt, historia: txt }), falta };
}
/** Une lo que decidió la IA con el plan, sin tocar lo que el usuario pidió. */
export function unirJuego(plan, r, falta) {
  const j = JSON.parse(JSON.stringify(plan)); if (!r || typeof r !== "object") return plan;
  for (const k of falta) if (r[k]) j[k] = typeof r[k] === "object" ? { ...j[k], ...r[k] } : r[k];
  if (r.titulo) j.titulo = r.titulo; if (r.historia) j.historia = r.historia; return limpiarJuego(j);
}
const CAMPOS = { tipo: "tipo", mundo: "mundo", heroe: "heroe.modelo", color_heroe: "heroe.color", enemigo: "enemigo.modelo", color_enemigo: "enemigo.color", conducta: "enemigo.conducta", cantidad_enemigos: "enemigos", premio: "premio.modelo", cantidad_premios: "premios", poder: "poder", jefe: "jefe", dificultad: "dificultad", velocidad: "velocidad", salto: "salto", vidas: "vidas", titulo: "titulo" };
/** Cambios que el motor no entendió solo: la IA los traduce a campos del guion. */
export function preguntaCambio(pedido, s) {
  const sys = `Traduces un pedido a cambios en un videojuego. Respondes solo con el JSON: una lista corta de cambios, cada uno con campo y valor.
tipo: ${Object.keys(TIPOS).join(", ")}. mundo: ${Object.keys(MUNDOS).join(", ")}. heroe y enemigo: ${HEROES.join(", ")}. colores: ${NOMBRES_COLOR.join(", ")}. conducta: ${Object.keys(CONDUCTAS).join(", ")}. poder: ${Object.keys(PODERES).join(", ")}. jefe: si, no. dificultad, velocidad y salto: 1 a 5. vidas: 1 a 9.
Cambia solo lo necesario para cumplir el pedido.`;
  const { semilla, historia, ...a } = s; if (a.heroe.propio) a.heroe = { modelo: a.heroe.propio.nombre };
  return { mensajes: [{ role: "system", content: sys }, { role: "user", content: `Juego actual: ${JSON.stringify(a)}\nPedido: ${pedido}` }], esquema: obj({ cambios: { type: "array", minItems: 1, maxItems: 5, items: obj({ campo: uno(Object.keys(CAMPOS)), valor: txt }) } }) };
}
export function aplicarCambios(s, lista) {
  const j = JSON.parse(JSON.stringify(s)), hechos = [];
  for (const c of Array.isArray(lista) ? lista : []) { const ruta = CAMPOS[c?.campo]; if (!ruta || c.valor == null) continue; const [a, b] = ruta.split("."), v = a === "jefe" ? /^(s|t|1)/i.test(c.valor) : quitarTildes(String(c.valor)).toLowerCase().trim(); if (b) { j[a] = { ...j[a], [b]: v }; if (ruta === "heroe.modelo") { delete j.heroe.propio; delete j.heroe.color } if (ruta === "enemigo.modelo") delete j.enemigo.color } else j[a] = a === "titulo" ? c.valor : v; }
  const n = limpiarJuego(j); for (const [k, ruta] of Object.entries(CAMPOS)) { const [a, b] = ruta.split("."), x = b ? n[a][b] : n[a], y = b ? s[a][b] : s[a]; if (x !== y) hechos.push(`${k.replace("_", " ")}: ${x === true ? "sí" : x === false ? "no" : x}`.replace(/^./, q => q.toUpperCase())) }
  return hechos.length ? { juego: n, hechos } : null;
}
const parte = obj({ forma: uno(FORMAS_IA), lugar: uno(LUGARES), ancho: { type: "number" }, alto: { type: "number" }, fondo: { type: "number" }, color: uno(NOMBRES_COLOR) });
export const ESQUEMA_MODELO = obj({ nombre: txt, partes: { type: "array", minItems: 2, maxItems: 12, items: parte } });
/** Cosas que no están en la biblioteca: la IA las arma por partes, de abajo hacia arriba, sin coordenadas. */
export function preguntaModelo(pedido) {
  const E = (nombre, ...p) => JSON.stringify({ nombre, partes: p.map(([forma, lugar, ancho, alto, fondo, color]) => ({ forma, lugar, ancho, alto, fondo, color })) });
  const sys = `Construyes objetos 3D con formas simples, de abajo hacia arriba. Respondes solo con el JSON.
forma: ${FORMAS_IA.join(", ")}. "suave" es un bloque redondeado. color: ${NOMBRES_COLOR.join(", ")}.
lugar: encima (se apoya sobre lo último que quedó encima), a_los_lados (dos iguales, izquierda y derecha), al_frente, atras. La primera parte es la base.
ancho, alto y fondo van de 0.1 a 2.5. Piensa en qué partes tiene de verdad el objeto, con sus proporciones y colores reales. Usa de 3 a 10 partes.`;
  return { mensajes: [{ role: "system", content: sys },
    { role: "user", content: "un microfono" }, { role: "assistant", content: E("Micrófono", ["cilindro", "encima", 0.9, 0.12, 0.9, "gris"], ["cilindro", "encima", 0.12, 1, 0.12, "plata"], ["cono_invertido", "encima", 0.4, 0.6, 0.4, "negro"], ["esfera", "encima", 0.6, 0.6, 0.6, "plata"], ["anillo", "encima", 0.5, 0.08, 0.5, "negro"]) },
    { role: "user", content: "un buzón rojo" }, { role: "assistant", content: E("Buzón", ["cilindro", "encima", 0.2, 1.1, 0.2, "marron"], ["suave", "encima", 0.8, 0.8, 1.2, "rojo"], ["caja", "al_frente", 0.5, 0.1, 0.1, "negro"], ["caja", "a_los_lados", 0.08, 0.4, 0.2, "amarillo"]) },
    { role: "user", content: pedido }], esquema: ESQUEMA_MODELO };
}

/* ---------- Leer el JSON mientras la IA todavía lo está escribiendo ---------- */
export function parcial(t) {
  const i = t.indexOf("{"); if (i < 0) return null; t = t.slice(i);
  try { return JSON.parse(t) } catch { }
  const pila = []; let com = false, esc = false, corte = 0, pc = [];
  for (let k = 0; k < t.length; k++) {
    const c = t[k]; if (com) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') com = false; continue }
    if (c === '"') com = true; else if (c === "{" || c === "[") { pila.push(c === "{" ? "}" : "]"); corte = k + 1; pc = [...pila] } else if (c === "}" || c === "]") { pila.pop(); corte = k + 1; pc = [...pila] } else if (c === ",") { corte = k; pc = [...pila] }
  }
  try { return JSON.parse(t.slice(0, corte) + pc.reverse().join("")) } catch { return null }
}
/** Los pasos que se muestran en pantalla, sacados de lo que la IA ya decidió. */
export function pasosJuego(j) {
  if (!j) return []; const p = [], on = (l, v) => l.includes(v);
  if (TIPOS[j.tipo]) p.push(["Género", TIPOS[j.tipo].nombre]); if (MUNDOS[j.mundo]) p.push(["Mundo", MUNDOS[j.mundo].nombre.replace(/^(el|la) /, "")]);
  if (j.heroe?.propio) p.push(["Héroe", j.heroe.propio.nombre]); else if (on(TODOS, j.heroe?.modelo) && j.heroe.color) p.push(["Héroe", `${nombreDe(j.heroe.modelo)} ${concordar(nombreDe(j.heroe.modelo), j.heroe.color)}`]);
  if (on(TODOS, j.enemigo?.modelo) && j.enemigo.conducta) p.push([j.tipo === "carrera" ? "Rivales" : "Enemigos", j.tipo === "carrera" ? `${Math.max(3, Math.min(7, j.enemigos ?? 5))} en la pista` : `${j.enemigos ?? ""} ${plural(j.enemigo.modelo)} que ${CONDUCTAS[j.enemigo.conducta] || "patrullan"}`.trim()]);
  if (on(OBJETOS, j.premio?.modelo) && j.premios != null) p.push(["Premios", `${j.premios} ${plural(j.premio.modelo)}`]); if (j.poder && j.poder !== "ninguno" && PODERES[j.poder]) p.push(["Poder", PODERES[j.poder]]);
  if (j.jefe && !["corredor", "carrera"].includes(j.tipo)) p.push(["Final", "un jefe gigante"]); if (j.dificultad) p.push(["Dificultad", `${Math.max(1, Math.min(5, j.dificultad))} de 5`]); return p;
}
export function pasosModelo(m) {
  if (!m) return []; const p = [], c = m.colores || {}; if (DISENOS[m.base]) p.push(["Diseño", nombreDe(m.base)]); else if (m.partes || m.piezas?.length) p.push(["Diseño", "desde cero, parte por parte"]);
  if (c.principal && DISENOS[m.base]) p.push(["Colores", [c.principal, c.secundario, c.detalle].filter((v, i, a) => v && a.indexOf(v) === i).join(", ")]); const n = (m.partes || m.piezas || []).filter(x => x?.forma && x.color).length; if (n) p.push(["Partes", String(n)]); if (m.accesorios?.length) p.push(["Accesorios", m.accesorios.map(a => `${a.tipo} ${concordar(a.tipo, a.color)}`.trim()).join(", ")]); return p;
}

/* ---------- ¿Qué está pidiendo? Para mandarlo solo al modo correcto desde el chat ---------- */
const PIDE = "(?:(?:por favor|porfa|oye|hola)[ ,]*)?(?:(?:me )?(?:puedes|podrias|quiero que(?: me)?|quiero|quisiera|necesito)\\s+)?(?:que )?(?:me )?(?:ha(?:z|zme|gas|cer|cerme)|crea(?:me|r|rme)?|crees|genera(?:me|r)?|disena(?:me|r)?|arma(?:me|r)?|construye(?:me)?|modela(?:me|r)?|dame|un|una|quiero|programa(?:me)?)\\b";
export function intencion(texto) {
  const t = quitarTildes(texto.toLowerCase()).trim(); if (t.length > 400 || /\?$/.test(t) && !/^(me |puedes|podrias)/.test(t)) return null;
  const abre = new RegExp("^" + PIDE); if (!abre.test(t)) return null;
  if (/\b(lista|ideas?|codigo|texto|explica|resumen|reglas|nombres?|correo|guion|historia de)\b/.test(t)) return null;
  if (/\b(video)?juego\b/.test(t.slice(0, 80)) && !/juegos? de (palabras|mesa|cartas|rol|adivinanzas|preguntas)/.test(t)) return "juego";
  if (/\b(3d|tres dimensiones|tridimensional)\b/.test(t)) return "modelo";
  return null;
}
/** ¿Es un cambio sobre lo que ya está hecho, o algo nuevo? */
export function esCambio(texto) {
  const t = quitarTildes(texto.toLowerCase()).trim();
  if (/^(otro|otra) (mundo|lugar|escenario|heroe|heroina|personaje|protagonista|mapa|nivel|color)\b/.test(t) || /^(que|con|sin)\b/.test(t)) return t.length < 160;
  if (/^(ahora )?(haz|hazme|crea|creame|quiero|dame|genera)?\s*(un|una|otro|otra)\s+(nuev[oa]\s+)?(video)?(juego|modelo)\b/.test(t) || /^(otro|otra|nuevo|nueva)\b/.test(t)) return false;
  return /\b(mas|menos|cambia|cambiale|agrega|agregale|anade|quita|quitale|pon|ponle|ponlo|ponla|hazlo|hazla|que (sea|tenga|dispare|salte|persig|el|la|los|las)|sin|ahora|convierte|vuelvelo|mejor|en vez|reemplaza|con)\b/.test(t) && t.length < 160;
}

/* ---------- Cuentas exactas: los modelos pequeños fallan en aritmética, así que calcula la página ---------- */
const NUMERO = "\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d+)?";
const aNumero = t => { if (/^\d{1,3}([.,]\d{3})+$/.test(t) && !/^0/.test(t)) return +t.replace(/[.,]/g, ""); const i = Math.max(t.lastIndexOf("."), t.lastIndexOf(",")); return i < 0 ? +t : +(t.slice(0, i).replace(/[.,]/g, "") + "." + t.slice(i + 1)) };
function calcular(e) {                              // + - * / ^ y paréntesis, con su orden correcto
  let i = 0; const ojo = () => e[i], P = () => { if (ojo() === "(") { i++; const v = S(); if (e[i++] !== ")") throw 0; return v } if (ojo() === "-") { i++; return -P() } const v = e[i++]; if (typeof v !== "number") throw 0; return v };
  const E = () => { const a = P(); if (ojo() === "^") { i++; return a ** E() } return a }, T = () => { let a = E(); while (ojo() === "*" || ojo() === "/") { const o = e[i++], b = E(); a = o === "*" ? a * b : a / b } return a }, S = () => { let a = T(); while (ojo() === "+" || ojo() === "-") { const o = e[i++], b = T(); a = o === "+" ? a + b : a - b } return a };
  const v = S(); if (i !== e.length || !Number.isFinite(v)) throw 0; return v;
}
export function cuentas(texto) {
  const out = [], f = v => (Math.abs(v) >= 1e15 ? String(v) : v.toLocaleString("es-CO", { maximumFractionDigits: 4 })), pon = (e, v) => { if (out.length < 4 && !out.some(x => x.startsWith(e + " ="))) out.push(`${e} = ${f(v)}`) };
  let t = " " + String(texto).slice(0, 3000) + " "; if (!/\d/.test(t)) return out;
  t = t.replace(new RegExp(`(${NUMERO})\\s*(?:%|por ciento)\\s+(?:de|sobre)\\s+\\$?\\s*(${NUMERO})(?!\\s*%)`, "gi"), (m, a, b) => { pon(`${a} % de ${b}`, aNumero(a) / 100 * aNumero(b)); return " ; " });
  t = t.replace(new RegExp(`ra[ií]z(?: cuadrada)? de (${NUMERO})`, "gi"), (m, a) => { pon(`raíz de ${a}`, Math.sqrt(aNumero(a))); return " ; " });
  t = t.replace(/\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b/g, " ; ");                      // fechas
  const N = `(?:${NUMERO})`, op = "(?:\\s*[x×*+]\\s*|\\s+[-−/÷:]\\s+|\\s*[÷^]\\s*|\\s+(?:por|m[aá]s|menos|entre|dividido (?:por|entre|en)|multiplicado por)\\s+)", A = "(?:\\(\\s*)*\\$?", Z = "(?:\\s*\\))*";
  for (const m of t.matchAll(new RegExp(`(?<![\\w.,-])${A}${N}${Z}(?:${op}${A}${N}${Z})+(?![\\w%])`, "gi"))) {
    const s = m[0].trim().replace(/\$/g, ""), e = []; for (const q of s.matchAll(new RegExp(`${NUMERO}|multiplicado por|dividido (?:por|entre|en)|por|m[aá]s|menos|entre|[x×*+\\-−/÷:^()]`, "gi"))) { const w = q[0].toLowerCase(); e.push(/^\d/.test(w) ? aNumero(w) : /^(x|×|\*|por|mult)/.test(w) ? "*" : /^(\+|m)/.test(w) && w !== "menos" ? "+" : /^(-|−|menos)/.test(w) ? "-" : /^(\/|÷|:|entre|div)/.test(w) ? "/" : w) }
    try { pon(s.replace(/\s+/g, " "), calcular(e)) } catch { }
  }
  return out;
}

/* ---------- Visor de modelos 3D: se gira con el dedo o el ratón ---------- */
export const CSS_VISOR = `
.v3{position:relative;width:100%;aspect-ratio:16/10;max-height:70vh;border-radius:16px;overflow:hidden;background:#0a2540;touch-action:pan-y;cursor:grab}
.v3:active{cursor:grabbing}.v3 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.v3 p{position:absolute;left:14px;bottom:12px;margin:0;font-size:13px;color:#d5e6f5;background:#071c33cc;border-radius:999px;padding:4px 11px;pointer-events:none}
@media(max-width:600px){.v3{aspect-ratio:1}}`;
export const AMB_VISOR = { sol: [0.5, 0.82, 0.55], luz: [1.5, 1.4, 1.26], cielo: [0.46, 0.55, 0.7], suelo: [0.22, 0.2, 0.22], alto: [0.012, 0.045, 0.12], bajo: [0.05, 0.16, 0.3], niebla: [16, 34] };
const suelo = m => m.malla("suelo", () => construir([{ f: "cilindro", p: [0, -0.06, 0], t: [80, 0.1, 80], c: "#1d5b8f", lados: 40 }, { f: "cilindro", p: [0, -0.09, 0], t: [1, 0.2, 1], c: "#8fd3ff" }].slice(0, 1)).grupos.cuerpo);
function escenaModelo(motor, m, ang, alt, zoom, entra = 99, viejo) {
  const c = compilar(m), e = c.escala, a = c.lim, C = [0, 1, 2].map(i => (a.min[i] + a.max[i]) / 2 * e[i]), d = Math.max(0.6, Math.hypot(...[0, 1, 2].map(i => (a.max[i] - a.min[i]) * e[i]))), D = d * 1.42 * zoom, y0 = -Math.min(0, a.min[1] * e[1]);
  const k = entra < 0.5 ? 1 + 2.2 * (entra * 2 - 1) ** 3 + 1.2 * (entra * 2 - 1) ** 2 : 1, M = matriz(0, y0, 0, 0, e[0] * k, e[1] * k, e[2] * k), cosas = Object.entries(c.grupos).map(([g, v]) => [motor.malla(c.clave + g, v), M]);
  cosas.push([suelo(motor), matriz(0, 0, 0, 0, d * 0.3, 1, d * 0.3)]); const mira = [C[0], C[1] + y0, C[2]];
  return { ojo: [mira[0] + Math.sin(ang) * Math.cos(alt) * D, Math.max(0.15, mira[1] + Math.sin(alt) * D), mira[2] + Math.cos(ang) * Math.cos(alt) * D], mira, fov: 40, amb: { ...AMB_VISOR, niebla: [d * 3, d * 9] }, foco: mira, alcance: d * 1.25, cosas };
}
export class Visor3D {
  constructor(motor, modelo) {
    ponerCSS(CSS_VISOR, "css-visor"); this.m = motor; const el = this.el = document.createElement("div"); el.className = "v3"; el.tabIndex = 0; el.setAttribute("role", "img"); el.append(motor.cv); const p = document.createElement("p"); p.textContent = "Arrastra para girar"; el.append(p);
    this.ang = 0.6; this.alt = 0.32; this.zoom = 1; this.sola = 0; this.t = 99; this.quieto = matchMedia("(prefers-reduced-motion:reduce)").matches; let ult = null;
    el.addEventListener("pointerdown", e => { ult = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); this.gira = false; p.hidden = true });
    el.addEventListener("pointermove", e => { if (!ult) return; this.ang -= (e.clientX - ult[0]) * 0.01; this.alt = Math.max(-0.1, Math.min(1.45, this.alt + (e.clientY - ult[1]) * 0.008)); ult = [e.clientX, e.clientY]; this.pedir() });
    for (const x of ["pointerup", "pointercancel"]) el.addEventListener(x, () => { ult = null });
    el.addEventListener("wheel", e => { if (!e.ctrlKey && document.activeElement !== el) return; e.preventDefault(); this.zoom = Math.max(0.5, Math.min(2.2, this.zoom * (1 + Math.sign(e.deltaY) * 0.09))); this.pedir() }, { passive: false });
    el.addEventListener("keydown", e => { const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key]; if (!k) return; e.preventDefault(); this.gira = false; this.ang += k[0]; this.alt = Math.max(-0.1, Math.min(1.45, this.alt + k[1])); this.pedir() });
    this.ro = new ResizeObserver(() => this.pedir()); this.ro.observe(el); motor.alVolver = () => this.pedir(); motor.vaciar(); this.cargar(modelo);
  }
  vivo() { return this.el.isConnected && this.m.cv.parentNode === this.el }
  cargar(modelo) { const n = compilar(modelo); if (this.clave === n.clave) return; this.clave = n.clave; this.modelo = modelo; this.el.setAttribute("aria-label", "Modelo 3D: " + modelo.nombre); this.t = 0; this.gira = !this.quieto; this.sola = 0; this.pedir() }
  pedir() { if (!this.raf && !this.cerrado) this.raf = requestAnimationFrame(t => this.cuadro(t)) }
  cuadro(t) {
    this.raf = 0; if (!this.vivo() || this.cerrado || !this.el.clientWidth) return; const dt = Math.min(0.1, (t - (this.ult || t)) / 1000); this.ult = t; this.t += dt; if (this.gira) { this.ang += dt * 0.6; this.sola += dt; if (this.sola > 11) this.gira = false }
    this.m.medir(this.el.clientWidth, this.el.clientHeight); this.m.dibujar(escenaModelo(this.m, this.modelo, this.ang, this.alt, this.zoom, this.t)); if (this.gira || this.t < 0.5) this.raf = requestAnimationFrame(q => this.cuadro(q)); else this.ult = 0;
  }
  cerrar() { this.cerrado = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.m.alVolver = null; this.el.remove() }
}
export const fotoModelo = (motor, m, w = 640, h = 400, tipo) => motor.foto(w, h, escenaModelo(motor, limpiarModelo(m), 0.6, 0.32, 1), tipo);

/* ---------- Un solo lienzo para todo: así no se gasta memoria de más ---------- */
let motor = null;
export function elMotor() {
  if (motor && !motor.perdido) return motor; if (motor) return motor;
  const cv = document.createElement("canvas"); cv.width = cv.height = 2; return motor = new Motor(cv);
}

/* ---------- Descargar el juego como un archivo que se abre con doble clic ---------- */
export async function juegoEnHTML(spec, leer = f => fetch(new URL(f, import.meta.url)).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text() })) {
  const partes = await Promise.all(["./motor3d.js", "./modelos3d.js", "./juegos.js"].map(leer));
  // Los tres archivos se unen en uno: se quitan los import y export y cada uno queda en su propio bloque.
  const limpio = partes.map(t => t.replace(/^import .*$/gm, "").replace(/^export \{[^}]*\};?\s*$/gm, "").replace(/^export /gm, "")), nombres = partes.map(t => [...t.matchAll(/^export (?:async )?(?:const|let|function|class) ([\w$]+)/gm)].map(m => m[1]));
  const js = limpio.map((t, i) => `const M${i} = (() => {\n${i ? `const { ${[...new Set(nombres.slice(0, i).flat())].join(", ")} } = { ${Array.from({ length: i }, (_, k) => "...M" + k).join(", ")} };\n` : ""}${t}\nreturn { ${nombres[i].join(", ")} };\n})();`).join("\n");
  const e = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), datos = JSON.stringify(spec).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(spec.titulo)}</title>
<style>html,body{height:100%;margin:0;background:#061627}body{display:grid;place-items:center}.mj{width:100%;height:100%;max-height:none!important;aspect-ratio:auto!important;border-radius:0!important}</style></head>
<body><script>
"use strict";
// Juego hecho con Milisav IA. Funciona sin internet.
${js.replace(/<\/script/gi, "<\\/script")}
try { const j = new M2.Juego(new M0.Motor(document.createElement("canvas")), M2.limpiarJuego(${datos})); document.body.append(j.el); j.arrancar(); }
catch (e) { document.body.textContent = e.message === "SIN_WEBGL" ? "Este navegador no puede mostrar gráficos 3D." : "No se pudo abrir el juego: " + e.message; document.body.style.color = "#fff"; }
</script></body></html>`;
}
export { limpiarJuego, limpiarModelo, CSS_JUEGO, porMatriz };

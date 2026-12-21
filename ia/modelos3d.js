// Modelos 3D de Milisav IA: diseños hechos con piezas, un planificador que entiende español
// (funciona sin cargar ningún modelo de IA) y exportadores a GLB y STL.
import { construir, FLOATS } from "./motor3d.js";

/* ---------- Colores con nombre: la IA elige nombres, así no se equivoca ---------- */
export const COLORES = {
  rojo: "#e5383b", naranja: "#f77f00", amarillo: "#ffca3a", dorado: "#e6a817", verde: "#43aa4b", lima: "#9bd93c", turquesa: "#1fbfb8",
  celeste: "#6cc6f5", azul: "#2f6fde", marino: "#1d2f5f", morado: "#7b3fe4", lila: "#b79cf0", rosa: "#ff7eb6", fucsia: "#e0218a",
  marron: "#8a5a33", beige: "#e3cba1", blanco: "#f7f7f4", plata: "#b9c2cc", gris: "#7c8590", negro: "#24262b",
};
export const NOMBRES_COLOR = Object.keys(COLORES);
export const hex = c => COLORES[c] || (/^#[0-9a-f]{6}$/i.test(c || "") ? c : COLORES.gris);
export function tono(h, k) {                        // k > 0 aclara, k < 0 oscurece
  const n = parseInt(hex(h).slice(1), 16);
  return "#" + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, "0")).join("");
}

/* ---------- Diseños. a, b, c: colores principal, secundario y de detalle. Miran hacia +Z y se apoyan en Y = 0 ---------- */
const P = (f, p, t, c, o) => ({ f, p, t, c, ...o });
const ESP = { espejo: true };
const NEG = "#1c1d22", BLA = "#ffffff", PIEL = "#f0b98d";
const ojos = (y, z, x = 0.14, s = 0.1, o) => [P("esfera", [x, y, z], [s, s * 1.35, s * 0.7], NEG, { ...ESP, d: 0.6 }), P("esfera", [x + s * 0.18, y + s * 0.3, z + s * 0.3], [s * 0.36, s * 0.36, s * 0.2], BLA, { brillo: true, d: 0.5, ...o })];
const ojosGrandes = (y, z, x = 0.16, s = 0.24) => [P("esfera", [x, y, z], [s, s * 1.15, s * 0.6], BLA, { ...ESP, d: 0.7 }), P("esfera", [x * 0.92, y, z + s * 0.24], [s * 0.45, s * 0.55, s * 0.3], NEG, { ...ESP, d: 0.6 })];
const rueda = (x, z, r, a = 0.22) => [P("cilindro", [x, r, z], [r * 2, a, r * 2], "#23252a", { r: [0, 0, 90], ...ESP }), P("cilindro", [x + a * 0.34, r, z], [r * 1.1, a * 0.5, r * 1.1], "#c9d0d8", { r: [0, 0, 90], ...ESP })];

function cuatroPatas(a, b, c, o = {}) {             // gato, perro, zorro, oso, conejo, león, cerdo, caballo…
  const { alto = 0.42, largo = 0.95, ancho = 0.52, cab = 0.56, hocico = 0.16, oreja = "punta", cola = "larga", melena, cuello = 0, gordo = 1 } = o;
  const y = alto + 0.22, zc = largo / 2 + 0.05 + cuello * 0.3, yc = y + 0.3 + cuello, r = [];
  r.push(P("suave", [0, y, 0], [ancho * gordo, 0.48 * gordo, largo], a, { blando: 0.62 }), P("suave", [0, y - 0.09, 0.02], [ancho * 0.8 * gordo, 0.36 * gordo, largo * 0.92], b, { blando: 0.7 }));
  if (cuello) r.push(P("capsula", [0, y + cuello * 0.6, largo / 2 - 0.06 + cuello * 0.12], [0.3, cuello + 0.45, 0.32], a, { r: [24, 0, 0] }));
  if (melena) r.push(P("esfera", [0, yc, zc - 0.13], [cab * 1.62, cab * 1.62, cab * 0.9], c));
  r.push(P("suave", [0, yc, zc], [cab, cab * 0.92, cab * 0.9], a, { blando: 0.7 }));
  if (hocico) r.push(P("suave", [0, yc - cab * 0.16, zc + cab * 0.42], [cab * 0.5, cab * 0.36, hocico * 2], b, { blando: 0.75 }), P("esfera", [0, yc - cab * 0.05, zc + cab * 0.42 + hocico], [0.1, 0.075, 0.07], NEG, { d: 0.6 }));
  r.push(...ojos(yc + cab * 0.1, zc + cab * 0.41, cab * 0.24, cab * 0.17));
  if (oreja === "punta") r.push(P("piramide", [cab * 0.31, yc + cab * 0.56, zc - 0.03], [0.2, 0.28, 0.12], a, { r: [0, 0, -10], ...ESP }), P("piramide", [cab * 0.31, yc + cab * 0.53, zc + 0.012], [0.11, 0.18, 0.08], c, { r: [0, 0, -10], ...ESP }));
  if (oreja === "caida") r.push(P("suave", [cab * 0.55, yc + 0.02, zc - 0.04], [0.11, 0.36, 0.2], tono(a, -0.25), { r: [0, 0, 12], blando: 0.7, ...ESP }));
  if (oreja === "redonda") r.push(P("esfera", [cab * 0.38, yc + cab * 0.46, zc - 0.05], [0.2, 0.2, 0.12], a, ESP), P("esfera", [cab * 0.38, yc + cab * 0.45, zc], [0.11, 0.11, 0.07], b, ESP));
  if (oreja === "larga") r.push(P("suave", [cab * 0.2, yc + cab * 0.85, zc - 0.06], [0.14, 0.54, 0.09], a, { r: [-8, 0, -8], blando: 0.8, ...ESP }), P("suave", [cab * 0.2, yc + cab * 0.85, zc - 0.03], [0.07, 0.42, 0.06], c, { r: [-8, 0, -8], blando: 0.8, ...ESP }));
  for (const [z, g] of [[largo * 0.32, "pi"], [-largo * 0.32, "bi"]]) r.push(P("capsula", [ancho * 0.31 * gordo, alto / 2, z], [0.17, alto + 0.16, 0.18], a, { g, ...ESP }), P("suave", [ancho * 0.31 * gordo, 0.055, z + 0.03], [0.19, 0.11, 0.24], c, { g, ...ESP }));
  if (cola === "larga") r.push(P("capsula", [0, y + 0.24, -largo / 2 - 0.14], [0.11, 0.6, 0.11], a, { r: [-34, 0, 0] }), P("esfera", [0, y + 0.5, -largo / 2 - 0.31], [0.13, 0.16, 0.13], c));
  if (cola === "peluda") r.push(P("suave", [0, y + 0.18, -largo / 2 - 0.26], [0.26, 0.3, 0.62], a, { r: [32, 0, 0], blando: 0.9 }), P("esfera", [0, y + 0.37, -largo / 2 - 0.53], [0.2, 0.22, 0.24], b));
  if (cola === "bola") r.push(P("esfera", [0, y + 0.08, -largo / 2 - 0.04], [0.2, 0.2, 0.2], b));
  if (cola === "crin") r.push(P("suave", [0, y + 0.02, -largo / 2 - 0.1], [0.15, 0.6, 0.18], c, { r: [16, 0, 0], blando: 0.8 }), P("suave", [0, yc - 0.02, zc - cab * 0.5], [0.1, 0.72, 0.2], c, { r: [18, 0, 0], blando: 0.7 }));
  r.anclas = { cima: [0, yc + cab * 0.44, zc], w: cab, cara: [0, yc + cab * 0.1, zc + cab * 0.45], mano: [0, yc - cab * 0.24, zc + cab * 0.62], espalda: [0, y + 0.24 * gordo, -0.02], cuello: [0, yc - cab * 0.46, zc - 0.05] };
  r.pivotes = { pi: [ancho * 0.31, alto, largo * 0.32], pd: [-ancho * 0.31, alto, largo * 0.32], bi: [ancho * 0.31, alto, -largo * 0.32], bd: [-ancho * 0.31, alto, -largo * 0.32] };
  return r;
}
function humano(a, b, c, o = {}) {
  const { piel = PIEL, pelo = "#4a2f22", capucha, casco, corona, capa, faldon, barba } = o;
  const r = [
    P("caja", [0.15, 0.27, 0], [0.22, 0.5, 0.25], b, { g: "pi", ...ESP }), P("suave", [0.15, 0.07, 0.06], [0.25, 0.15, 0.4], c, { g: "pi", blando: 0.55, ...ESP }),
    P("suave", [0, 0.78, 0], [0.66, 0.64, 0.44], a, { blando: 0.5 }),
    P("capsula", [0.42, 0.82, 0], [0.19, 0.52, 0.2], a, { r: [0, 0, 10], g: "bi", ...ESP }), P("esfera", [0.47, 0.55, 0.01], [0.17, 0.17, 0.17], piel, { g: "bi", d: 0.7, ...ESP }),
    P("suave", [0, 1.39, 0], [0.62, 0.58, 0.57], piel, { blando: 0.75 }), ...ojos(1.39, 0.275, 0.13, 0.095),
    P("suave", [0, 1.24, 0.275], [0.14, 0.03, 0.03], "#8c3f3a", { d: 0.5 }),
  ];
  if (capucha) r.push(P("suave", [0, 1.42, -0.06], [0.78, 0.74, 0.62], a, { blando: 0.8 }), P("anillo", [0, 1.4, 0.15], [0.74, 0.12, 0.7], tono(a, -0.18), { r: [90, 0, 0] }), P("suave", [0, 0.66, 0.2], [0.42, 0.22, 0.1], tono(a, -0.14), { blando: 0.5 }), P("capsula", [0.09, 0.95, 0.225], [0.03, 0.24, 0.03], c, ESP));
  else if (casco) r.push(P("esfera", [0, 1.44, 0], [0.74, 0.7, 0.72], c), P("suave", [0, 1.4, 0.24], [0.5, 0.36, 0.32], "#7fd4ff", { blando: 0.8, brillo: true }), P("suave", [0, 0.82, -0.29], [0.46, 0.5, 0.2], tono(a, -0.25), { blando: 0.4 }));
  else r.push(P("suave", [0, 1.6, -0.05], [0.67, 0.3, 0.62], pelo, { blando: 0.8 }), P("suave", [0, 1.42, -0.21], [0.66, 0.52, 0.24], pelo, { blando: 0.8 }));
  if (corona) r.push(P("cilindro", [0, 1.78, 0], [0.44, 0.12, 0.44], "#f4c430"), ...[0, 60, 120, 180, 240, 300].map(g => P("cono", [Math.sin(g * Math.PI / 180) * 0.19, 1.89, Math.cos(g * Math.PI / 180) * 0.19], [0.1, 0.16, 0.1], "#f4c430")));
  if (capa) r.push(P("suave", [0, 0.76, -0.27], [0.74, 0.86, 0.08], c, { r: [7, 0, 0], blando: 0.4 }));
  if (faldon) r.push(P("cilindro", [0, 0.44, 0], [0.82, 0.42, 0.66], a, { punta: 0.62 }));
  if (barba) r.push(P("suave", [0, 1.17, 0.2], [0.42, 0.34, 0.22], barba, { blando: 0.8 }));
  r.anclas = { cima: [0, capucha ? 1.78 : corona ? 1.98 : 1.7, capucha ? -0.06 : -0.03], w: capucha ? 0.76 : 0.64, cara: [0, 1.39, 0.29], mano: [0.48, 0.55, 0.08], espalda: [0, 0.86, -0.24], cuello: [0, 1.1, 0], de_pie: true };
  r.pivotes = { pi: [0.15, 0.5, 0], pd: [-0.15, 0.5, 0], bi: [0.36, 1.02, 0], bd: [-0.36, 1.02, 0] };
  return r;
}
const auto = (a, b, c, alto = 0.5) => [
  P("suave", [0, 0.46, 0], [1.06, 0.42, 2.2], a, { blando: 0.32 }), P("suave", [0, 0.46 + alto / 2 + 0.1, -0.12], [0.88, alto, 1.12], b, { blando: 0.4 }),
  P("suave", [0, 0.46 + alto / 2 + 0.12, -0.12], [0.92, alto * 0.62, 0.96], "#26323f", { blando: 0.35 }), P("suave", [0, 0.36, 0], [1.1, 0.14, 2.26], tono(a, -0.35), { blando: 0.3 }),
  P("suave", [0.34, 0.5, 1.07], [0.24, 0.13, 0.1], "#fff6cf", { brillo: true, ...ESP }), P("suave", [0.36, 0.52, -1.07], [0.22, 0.1, 0.08], "#ff4d4d", { brillo: true, ...ESP }),
  P("caja", [0, 0.68, 0.62], [0.2, 0.02, 0.78], c), P("caja", [0, 0.3, 1.1], [0.5, 0.1, 0.05], "#2b2f36"),
  ...rueda(0.5, 0.7, 0.27), ...rueda(0.5, -0.7, 0.27),
];
const arbol = (a, b) => [P("cilindro", [0, 0.55, 0], [0.34, 1.1, 0.34], b, { punta: 0.7, lados: 8 }), P("suave", [0, 1.65, 0], [1.6, 1.25, 1.6], a, { blando: 0.9, d: 0.6 }), P("suave", [0.42, 1.3, 0.25], [0.95, 0.8, 0.95], tono(a, -0.12), { blando: 0.9, d: 0.5 }), P("suave", [-0.4, 1.4, -0.2], [1, 0.85, 1], tono(a, 0.1), { blando: 0.9, d: 0.5 }), P("suave", [0.05, 2.15, -0.05], [0.95, 0.75, 0.95], tono(a, 0.16), { blando: 0.9, d: 0.5 })];

// nombre: [función, colores por defecto, palabras que lo piden]
export const DISENOS = {
  persona: [(a, b, c) => humano(a, b, c), ["azul", "marino", "blanco"], "persona|humano|hombre|mujer|nino|nina|chico|chica|muchach|aventurer|explorador"],
  encapuchado: [(a, b, c) => humano(a, b, c, { capucha: true }), ["rojo", "negro", "blanco"], "encapuchad|con hoodie|con capucha|con sudadera|urbano|rapero"],
  astronauta: [(a, b, c) => humano(a, b, c, { casco: true }), ["blanco", "plata", "blanco"], "astronauta|cosmonauta"],
  caballero: [(a, b, c) => [...humano(a, b, c, { capa: true }), P("suave", [0, 1.46, 0], [0.7, 0.62, 0.66], "#aeb8c4", { blando: 0.6 }), P("caja", [0, 1.4, 0.32], [0.46, 0.08, 0.06], NEG), P("suave", [0, 1.86, -0.06], [0.1, 0.36, 0.42], c, { blando: 0.8 })], ["plata", "gris", "rojo"], "caballero|guerrer|soldado medieval|paladin"],
  mago: [(a, b, c) => [...humano(a, a, b, { faldon: true, barba: "#f1f1ee" }), P("cono", [0, 1.98, -0.03], [0.6, 0.72, 0.6], a), P("cilindro", [0, 1.65, 0], [0.94, 0.05, 0.94], a), P("cilindro", [0.62, 0.75, 0.12], [0.07, 1.5, 0.07], "#7a5230", { g: "bi" }), P("esfera", [0.62, 1.55, 0.12], [0.2, 0.2, 0.2], c, { brillo: true, g: "bi" })], ["morado", "marron", "turquesa"], "mago|bruj|hechicer"],
  rey: [(a, b, c) => humano(a, b, c, { corona: true, capa: true }), ["rojo", "blanco", "morado"], "rey|reina|princ"],
  ninja: [(a, b, c) => [...humano(a, a, b, {}), P("suave", [0, 1.42, -0.02], [0.74, 0.72, 0.68], a, { blando: 0.75 }), P("suave", [0, 1.4, 0.24], [0.52, 0.17, 0.22], PIEL, { blando: 0.6 }), ...ojos(1.4, 0.35, 0.12, 0.085), P("suave", [0, 1.56, -0.01], [0.77, 0.12, 0.72], b, { blando: 0.9 }), P("caja", [0, 0.86, -0.27], [0.06, 1, 0.05], "#cfd6de", { r: [0, 0, 38] })], ["negro", "rojo", "plata"], "ninja|samurai"],
  robot: [(a, b, c) => { const r = [P("caja", [0.17, 0.26, 0], [0.22, 0.44, 0.26], b, { g: "pi", ...ESP }), P("caja", [0.17, 0.07, 0.06], [0.28, 0.14, 0.42], a, { g: "pi", ...ESP }), P("caja", [0, 0.8, 0], [0.74, 0.64, 0.5], a, { bisel: 0.16 }), P("caja", [0, 0.84, 0.25], [0.4, 0.28, 0.06], b), P("esfera", [0, 0.85, 0.28], [0.15, 0.15, 0.08], c, { brillo: true }), P("cilindro", [0.46, 0.84, 0], [0.17, 0.5, 0.17], b, { g: "bi", ...ESP }), P("esfera", [0.44, 1.04, 0], [0.26, 0.26, 0.26], a, { g: "bi", ...ESP }), P("caja", [0.46, 0.54, 0.02], [0.22, 0.18, 0.24], a, { g: "bi", ...ESP }), P("cilindro", [0, 1.15, 0], [0.24, 0.12, 0.24], b), P("caja", [0, 1.46, 0], [0.68, 0.52, 0.54], a, { bisel: 0.2 }), P("caja", [0, 1.46, 0.25], [0.54, 0.32, 0.08], NEG, { bisel: 0.3 }), P("esfera", [0.13, 1.48, 0.29], [0.12, 0.15, 0.06], c, { brillo: true, ...ESP }), P("cilindro", [0, 1.83, 0], [0.04, 0.24, 0.04], b), P("esfera", [0, 1.98, 0], [0.13, 0.13, 0.13], c, { brillo: true })]; r.pivotes = { pi: [0.17, 0.48, 0], pd: [-0.17, 0.48, 0], bi: [0.44, 1.04, 0], bd: [-0.44, 1.04, 0] }; return r }, ["celeste", "gris", "amarillo"], "robot|androide|cyborg|mecha"],
  gato: [(a, b, c) => cuatroPatas(a, b, c, { cola: "larga" }), ["naranja", "blanco", "rosa"], "gat[oai]|felin|michi"],
  perro: [(a, b, c) => cuatroPatas(a, b, c, { oreja: "caida", hocico: 0.2 }), ["marron", "beige", "negro"], "perr|cachorr|canino"],
  zorro: [(a, b, c) => cuatroPatas(a, b, c, { cola: "peluda", hocico: 0.22 }), ["naranja", "blanco", "negro"], "zorr|lobo|mapache"],
  conejo: [(a, b, c) => cuatroPatas(a, b, c, { oreja: "larga", cola: "bola", largo: 0.74, alto: 0.3, hocico: 0.1 }), ["blanco", "blanco", "rosa"], "conej|liebre"],
  oso: [(a, b, c) => cuatroPatas(a, b, c, { oreja: "redonda", cola: "bola", gordo: 1.4, cab: 0.66, hocico: 0.17 }), ["marron", "beige", "negro"], "oso|osa|osit|panda|koala"],
  leon: [(a, b, c) => cuatroPatas(a, b, c, { oreja: "redonda", melena: true, gordo: 1.15 }), ["dorado", "beige", "marron"], "leon|tigre"],
  cerdo: [(a, b, c) => cuatroPatas(a, b, c, { oreja: "punta", cola: "bola", gordo: 1.35, alto: 0.3, hocico: 0.12 }), ["rosa", "rosa", "fucsia"], "cerd|chanch|marran|puerco|cochin"],
  vaca: [(a, b, c) => { const r = cuatroPatas(a, c, b, { oreja: "caida", hocico: 0.2, alto: 0.42, largo: 1.16, cab: 0.5 }), A = r.anclas; r.push(...[[0.3, 0.86, 0.12], [0.26, 0.98, -0.34]].map(p => P("esfera", p, [0.14, 0.34, 0.4], b, ESP)), P("cono", [A.cima[0] + 0.17, A.cima[1] + 0.04, A.cima[2]], [0.1, 0.24, 0.1], "#f0e2c0", { r: [0, 0, -30], ...ESP })); return r }, ["blanco", "negro", "rosa"], "vaca|toro|ternero|buey"],
  tortuga: [(a, b, c) => { const r = [P("torno", [0, 0.6, -0.05], [1.3, 0.72, 1.46], a, { perfil: [[0, 0], [1, 0], [0.98, 0.16], [0.82, 0.56], [0.48, 0.88], [0, 1]] }), P("cilindro", [0, 0.27, -0.05], [1.36, 0.13, 1.5], b), ...[[0, 0.93, -0.05], [0.36, 0.78, 0.2], [0.36, 0.78, -0.34], [0, 0.76, 0.42], [0, 0.76, -0.52]].map((p, i) => P("cilindro", p, [0.36, 0.09, 0.36], tono(a, 0.22), { lados: 6, r: [p[2] > 0.1 ? 34 : p[2] < -0.1 ? -34 : 0, 0, p[0] ? -38 : 0], ...(p[0] ? ESP : {}) })), P("suave", [0, 0.46, 0.96], [0.5, 0.48, 0.52], c, { blando: 0.8 }), ...ojosGrandes(0.54, 1.16, 0.15, 0.14), P("suave", [0.5, 0.15, 0.46], [0.3, 0.3, 0.42], c, { blando: 0.7, ...ESP }), P("suave", [0.5, 0.15, -0.54], [0.3, 0.3, 0.36], c, { blando: 0.7, ...ESP }), P("cono", [0, 0.3, -0.92], [0.16, 0.34, 0.16], c, { r: [-90, 0, 0] })]; r.anclas = { cima: [0, 0.68, 0.94], w: 0.5, cara: [0, 0.52, 1.18], mano: [0.56, 0.3, 0.7], espalda: [0, 0.8, -0.4], cuello: [0, 0.42, 0.74] }; return r }, ["verde", "beige", "lima"], "tortuga"],
  caballo: [(a, b, c) => cuatroPatas(a, b, c, { cola: "crin", cuello: 0.42, alto: 0.68, largo: 1.2, hocico: 0.24, cab: 0.46 }), ["marron", "marron", "negro"], "caball|yegua|pony|burro"],
  unicornio: [(a, b, c) => [...cuatroPatas(a, b, c, { cola: "crin", cuello: 0.42, alto: 0.68, largo: 1.2, hocico: 0.24, cab: 0.46 }), P("cono", [0, 2.04, 0.86], [0.11, 0.44, 0.11], "#ffd23f", { r: [24, 0, 0], brillo: true })], ["blanco", "blanco", "fucsia"], "unicornio|pegaso"],
  dinosaurio: [(a, b, c) => { const r = [P("suave", [0, 0.86, -0.06], [0.7, 0.8, 0.94], a, { blando: 0.75 }), P("suave", [0, 0.8, 0.14], [0.5, 0.66, 0.74], b, { blando: 0.8 }), P("capsula", [0, 1.36, 0.26], [0.42, 0.66, 0.42], a, { r: [16, 0, 0] }), P("suave", [0, 1.72, 0.5], [0.52, 0.46, 0.74], a, { blando: 0.6 }), P("suave", [0, 1.56, 0.58], [0.44, 0.14, 0.6], b, { blando: 0.5 }), ...ojos(1.84, 0.56, 0.23, 0.12), P("cono", [0.08, 1.52, 0.9], [0.06, 0.1, 0.06], BLA, { r: [180, 0, 0], ...ESP }), P("cono", [0, 0.8, -0.86], [0.46, 1.1, 0.46], a, { r: [-100, 0, 0] }), P("capsula", [0.32, 1.1, 0.42], [0.11, 0.34, 0.11], a, { r: [-50, 0, 0], g: "bi", ...ESP }), P("suave", [0.24, 0.36, -0.06], [0.3, 0.68, 0.42], a, { blando: 0.7, g: "pi", ...ESP }), P("suave", [0.24, 0.08, 0.1], [0.3, 0.16, 0.5], c, { blando: 0.6, g: "pi", ...ESP }), ...[[1.98, 0.3, 0.2], [1.62, -0.02, 0.24], [1.32, -0.42, 0.26], [1.06, -0.78, 0.2]].map(([y, z, t]) => P("piramide", [0, y, z], [0.09, t * 1.3, t], c, { r: [-26, 0, 0] }))]; r.pivotes = { pi: [0.24, 0.64, -0.06], pd: [-0.24, 0.64, -0.06], bi: [0.3, 1.16, 0.34], bd: [-0.3, 1.16, 0.34] }; return r }, ["verde", "lima", "naranja"], "dinosaur|dino|t-rex|trex|rex"],
  dragon: [(a, b, c) => { const r = [...DISENOS.dinosaurio[0](a, b, c)]; r.pivotes = { pi: [0.24, 0.64, -0.06], pd: [-0.24, 0.64, -0.06], bi: [0.24, 1.2, -0.2], bd: [-0.24, 1.2, -0.2] }; r.push(P("suave", [0.86, 1.42, -0.3], [1.16, 0.06, 0.74], c, { r: [0, 14, 22], blando: 0.7, g: "bi", ...ESP }), P("cono", [0.14, 2.04, 0.28], [0.1, 0.36, 0.1], b, { r: [-30, 0, -8], ...ESP })); return r }, ["rojo", "naranja", "dorado"], "dragon"],
  pajaro: [(a, b, c) => { const r = [P("suave", [0, 0.6, 0], [0.62, 0.66, 0.74], a, { blando: 0.85 }), P("suave", [0, 0.52, 0.12], [0.46, 0.48, 0.58], b, { blando: 0.9 }), P("suave", [0, 1.02, 0.18], [0.5, 0.48, 0.48], a, { blando: 0.9 }), ...ojosGrandes(1.08, 0.36, 0.12, 0.17), P("cono", [0, 0.98, 0.52], [0.16, 0.3, 0.14], c, { r: [90, 0, 0] }), P("suave", [0.42, 0.66, -0.06], [0.5, 0.12, 0.5], tono(a, -0.2), { r: [0, 0, -30], blando: 0.8, g: "bi", ...ESP }), P("suave", [0, 0.64, -0.5], [0.36, 0.08, 0.46], tono(a, -0.2), { r: [22, 0, 0], blando: 0.6 }), P("cilindro", [0.12, 0.16, 0.02], [0.05, 0.3, 0.05], c, { g: "pi", ...ESP }), P("suave", [0.12, 0.03, 0.08], [0.18, 0.06, 0.24], c, { g: "pi", ...ESP })]; r.pivotes = { bi: [0.24, 0.76, 0], bd: [-0.24, 0.76, 0], pi: [0.12, 0.3, 0], pd: [-0.12, 0.3, 0] }; return r }, ["celeste", "blanco", "naranja"], "pajar|ave|loro|aguila|pollit|pollo|gallina|pato|pinguin|buho"],
  pez: [(a, b, c) => [P("suave", [0, 0.62, 0.05], [0.44, 0.72, 1.06], a, { blando: 0.95 }), P("suave", [0, 0.52, 0.12], [0.38, 0.46, 0.9], b, { blando: 0.95 }), ...ojosGrandes(0.72, 0.34, 0.17, 0.18), P("suave", [0, 0.64, -0.66], [0.08, 0.72, 0.44], c, { r: [0, 0, 0], blando: 0.7 }), P("suave", [0, 1.04, -0.04], [0.07, 0.34, 0.5], c, { r: [-20, 0, 0], blando: 0.7 }), P("suave", [0.28, 0.5, 0.1], [0.32, 0.06, 0.28], c, { r: [0, 0, -30], blando: 0.7, ...ESP })], ["naranja", "blanco", "naranja"], "pez|peces|pescad"],
  tiburon: [(a, b, c) => [P("suave", [0, 0.72, 0.05], [0.74, 0.72, 1.7], a, { blando: 0.9 }), P("suave", [0, 0.58, 0.1], [0.66, 0.5, 1.56], b, { blando: 0.9 }), P("piramide", [0, 1.24, -0.06], [0.1, 0.5, 0.48], a, { r: [-16, 0, 0] }), P("suave", [0, 0.94, -0.98], [0.09, 0.86, 0.34], a, { r: [-24, 0, 0], blando: 0.7 }), P("suave", [0.5, 0.52, 0.22], [0.66, 0.08, 0.34], a, { r: [0, 24, -22], blando: 0.7, ...ESP }), ...ojosGrandes(0.86, 0.6, 0.27, 0.15), P("suave", [0, 0.52, 0.78], [0.44, 0.13, 0.16], "#7c2430", { blando: 0.6 }), ...[-0.15, -0.05, 0.05, 0.15].map(x => P("cono", [x, 0.55, 0.85], [0.07, 0.09, 0.05], BLA, { r: [180, 0, 0] }))], ["gris", "blanco", "gris"], "tiburon|orca|delfin|ballena"],
  arana: [(a, b, c) => [P("esfera", [0, 0.56, -0.28], [0.78, 0.7, 0.86], a), P("esfera", [0, 0.5, 0.3], [0.48, 0.42, 0.46], b), P("esfera", [0.09, 0.6, 0.49], [0.12, 0.12, 0.08], c, { brillo: true, ...ESP }), P("esfera", [0.2, 0.52, 0.45], [0.08, 0.08, 0.06], c, { brillo: true, ...ESP }), ...[[0.36, 40], [0.16, 12], [-0.06, -14], [-0.26, -42]].flatMap(([z, g]) => [P("capsula", [0.46, 0.66, z * 1.2 + 0.1], [0.08, 0.62, 0.08], b, { r: [0, -g, -58], ...ESP }), P("capsula", [0.86, 0.38, z * 1.9 + 0.12], [0.07, 0.84, 0.07], b, { r: [0, -g, 20], ...ESP })])], ["negro", "gris", "rojo"], "aran|escorpion|insect|bicho|hormiga"],
  slime: [(a, b, c) => [P("suave", [0, 0.42, 0], [1, 0.84, 1], a, { blando: 0.72 }), P("suave", [0, 0.07, 0], [1.14, 0.14, 1.14], tono(a, -0.16), { blando: 0.7 }), ...ojosGrandes(0.52, 0.43, 0.19, 0.25), P("suave", [0, 0.26, 0.48], [0.3, 0.07, 0.06], NEG), P("esfera", [0.24, 0.72, 0.18], [0.2, 0.12, 0.16], tono(a, 0.55), { brillo: true })], ["lima", "verde", "blanco"], "slime|gelatina|moco|baba|blob"],
  fantasma: [(a, b, c) => [P("suave", [0, 0.96, 0], [0.86, 1.1, 0.8], a, { blando: 0.8 }), ...[0, 60, 120, 180, 240, 300].map(g => P("esfera", [Math.sin(g * Math.PI / 180) * 0.28, 0.48, Math.cos(g * Math.PI / 180) * 0.26], [0.32, 0.34, 0.32], a)), P("esfera", [0.16, 1.1, 0.36], [0.17, 0.26, 0.1], NEG, ESP), P("esfera", [0, 0.86, 0.385], [0.16, 0.2, 0.08], NEG), P("esfera", [0.46, 0.86, 0.12], [0.2, 0.18, 0.26], a, ESP)], ["blanco", "blanco", "celeste"], "fantasma|espirit|espectro"],
  monstruo: [(a, b, c) => { const r = [P("suave", [0, 0.86, 0], [1.06, 1.24, 0.86], a, { blando: 0.7 }), P("suave", [0, 0.72, 0.14], [0.74, 0.86, 0.72], b, { blando: 0.8 }), P("esfera", [0, 1.18, 0.38], [0.42, 0.42, 0.24], BLA), P("esfera", [0, 1.18, 0.48], [0.2, 0.22, 0.12], NEG), P("suave", [0, 0.8, 0.5], [0.46, 0.13, 0.08], NEG), P("cono", [0.11, 0.79, 0.54], [0.09, 0.12, 0.06], BLA, ESP), P("cono", [0.34, 1.58, 0], [0.18, 0.46, 0.18], c, { r: [0, 0, -20], ...ESP }), P("capsula", [0.62, 0.8, 0.05], [0.24, 0.72, 0.26], a, { r: [0, 0, 14], g: "bi", ...ESP }), P("suave", [0.26, 0.13, 0.06], [0.36, 0.28, 0.5], a, { g: "pi", blando: 0.6, ...ESP })]; r.pivotes = { pi: [0.26, 0.36, 0], pd: [-0.26, 0.36, 0], bi: [0.5, 1.06, 0], bd: [-0.5, 1.06, 0] }; return r }, ["morado", "lila", "amarillo"], "monstru|ogro|demonio|diabl|bestia|troll|gigante"],
  zombi: [(a, b, c) => humano(a, b, c, { piel: "#8fbf72", pelo: "#3a4a2c" }), ["marron", "gris", "negro"], "zombi|muerto|momia"],
  esqueleto: [(a, b, c) => { const r = [P("cilindro", [0.13, 0.3, 0], [0.1, 0.56, 0.1], a, { g: "pi", ...ESP }), P("suave", [0.13, 0.05, 0.05], [0.16, 0.1, 0.3], a, { g: "pi", ...ESP }), P("suave", [0, 0.6, 0], [0.4, 0.14, 0.24], a), P("cilindro", [0, 0.84, 0], [0.1, 0.5, 0.1], a), ...[0.78, 0.9, 1.02].map(y => P("anillo", [0, y, 0], [0.5, 0.07, 0.34], a)), P("cilindro", [0.33, 0.84, 0], [0.09, 0.5, 0.09], a, { r: [0, 0, 10], g: "bi", ...ESP }), P("suave", [0, 1.42, 0], [0.56, 0.52, 0.52], a, { blando: 0.75 }), P("suave", [0, 1.18, 0.06], [0.36, 0.16, 0.34], a), P("esfera", [0.13, 1.42, 0.24], [0.16, 0.18, 0.1], NEG, ESP), P("esfera", [0.13, 1.42, 0.27], [0.06, 0.06, 0.06], c, { brillo: true, ...ESP })]; r.pivotes = { pi: [0.13, 0.56, 0], pd: [-0.13, 0.56, 0], bi: [0.3, 1.06, 0], bd: [-0.3, 1.06, 0] }; return r }, ["blanco", "blanco", "rojo"], "esqueleto|calavera|hueso"],
  murcielago: [(a, b, c) => { const r = [P("esfera", [0, 0.8, 0], [0.54, 0.54, 0.5], a), P("piramide", [0.17, 1.12, 0], [0.18, 0.26, 0.1], a, { r: [0, 0, -14], ...ESP }), P("esfera", [0.12, 0.86, 0.22], [0.12, 0.14, 0.08], c, { brillo: true, ...ESP }), P("cono", [0.06, 0.66, 0.24], [0.05, 0.1, 0.05], BLA, { r: [180, 0, 0], ...ESP }), P("suave", [0.62, 0.92, -0.04], [0.86, 0.05, 0.5], b, { r: [0, 0, 16], blando: 0.7, g: "bi", ...ESP })]; r.pivotes = { bi: [0.22, 0.84, 0], bd: [-0.22, 0.84, 0] }; return r }, ["marino", "morado", "rojo"], "murcielag|vampir"],
  dron: [(a, b, c) => [P("esfera", [0, 0.9, 0], [0.76, 0.56, 0.76], a), P("anillo", [0, 0.88, 0], [1.16, 0.14, 1.16], b), P("esfera", [0, 0.9, 0.32], [0.3, 0.26, 0.18], c, { brillo: true }), P("cono", [0, 0.5, 0], [0.34, 0.34, 0.34], b, { r: [180, 0, 0] }), P("cilindro", [0.3, 1.24, -0.1], [0.04, 0.3, 0.04], b, ESP), P("esfera", [0.3, 1.4, -0.1], [0.1, 0.1, 0.1], c, { brillo: true, ...ESP })], ["gris", "negro", "rojo"], "dron|ovni|platillo|alien|marciano|extraterrestre"],
  carro: [(a, b, c) => auto(a, b, c), ["rojo", "blanco", "blanco"], "carro|coche|auto|automovil|vehiculo|taxi"],
  deportivo: [(a, b, c) => [P("suave", [0, 0.36, 0], [1.12, 0.32, 2.4], a, { blando: 0.35 }), P("suave", [0, 0.5, 0.7], [1, 0.2, 0.9], a, { r: [6, 0, 0], blando: 0.4 }), P("suave", [0, 0.6, -0.16], [0.82, 0.38, 1.1], "#1d2733", { blando: 0.6 }), P("caja", [0, 0.8, -1.08], [1.12, 0.05, 0.26], b), P("caja", [0.4, 0.66, -1.06], [0.06, 0.26, 0.14], b, ESP), P("caja", [0.2, 0.62, 0.62], [0.12, 0.02, 0.9], c, { r: [6, 0, 0], ...ESP }), P("suave", [0.38, 0.42, 1.14], [0.26, 0.09, 0.14], "#eaf6ff", { brillo: true, ...ESP }), P("caja", [0, 0.44, -1.18], [0.86, 0.06, 0.05], "#ff3b3b", { brillo: true }), ...rueda(0.54, 0.78, 0.28, 0.26), ...rueda(0.54, -0.78, 0.29, 0.3)], ["azul", "negro", "blanco"], "deportiv|superauto|auto de carrera|carro de carrera|coche de carrera|formula"],
  tren: [(a, b, c) => [P("caja", [0, 0.42, 0], [0.94, 0.18, 2.7], "#3a3f47"), P("cilindro", [0, 0.94, 0.4], [0.86, 1.6, 0.86], a, { r: [90, 0, 0] }), ...[1.12, 0.66, 0.12].map(z => P("cilindro", [0, 0.94, z], [0.9, 0.08, 0.9], c, { r: [90, 0, 0] })), P("cilindro", [0, 0.94, 1.22], [0.6, 0.06, 0.6], "#3a3f47", { r: [90, 0, 0] }), P("caja", [0, 1.14, -0.84], [1.1, 1.3, 0.96], b, { bisel: 0.08 }), P("caja", [0, 1.84, -0.84], [1.28, 0.12, 1.16], a), P("caja", [0.555, 1.38, -0.84], [0.03, 0.44, 0.54], "#26323f", ESP), P("cilindro", [0, 1.54, 0.86], [0.24, 0.5, 0.24], "#3a3f47"), P("cono", [0, 1.84, 0.86], [0.46, 0.3, 0.46], "#3a3f47", { r: [180, 0, 0] }), P("esfera", [0, 1.4, 0.34], [0.34, 0.3, 0.34], c), P("esfera", [0, 1.42, 1.16], [0.2, 0.2, 0.14], "#fff6cf", { brillo: true }), P("cuna", [0, 0.22, 1.44], [0.9, 0.34, 0.3], c), ...rueda(0.46, 0.86, 0.26), ...rueda(0.46, 0.2, 0.26), ...rueda(0.46, -0.84, 0.36)], ["rojo", "negro", "dorado"], "tren|locomotora|vagon|metro"],
  camion: [(a, b, c) => [P("caja", [0, 0.98, 0.86], [1.06, 1, 0.8], a, { bisel: 0.12 }), P("caja", [0, 1.14, 1.24], [0.88, 0.4, 0.08], "#26323f"), P("caja", [0, 1.14, -0.5], [1.14, 1.32, 1.8], b, { bisel: 0.05 }), P("caja", [0, 0.42, 0], [0.9, 0.16, 2.7], "#3a3f47"), P("caja", [0.36, 0.7, 1.28], [0.2, 0.14, 0.06], "#fff6cf", { brillo: true, ...ESP }), P("caja", [0.575, 1.14, -0.5], [0.02, 0.26, 1.5], c, ESP), ...rueda(0.5, 0.86, 0.32), ...rueda(0.5, -0.3, 0.32), ...rueda(0.5, -1, 0.32)], ["naranja", "blanco", "naranja"], "camion|bus|furgon|ambulancia|bombero"],
  moto: [(a, b, c) => [P("cilindro", [0, 0.36, 0.72], [0.72, 0.16, 0.72], "#23252a", { r: [0, 0, 90] }), P("cilindro", [0, 0.36, -0.68], [0.72, 0.2, 0.72], "#23252a", { r: [0, 0, 90] }), P("suave", [0, 0.76, 0.12], [0.34, 0.34, 0.74], a, { blando: 0.6 }), P("suave", [0, 0.82, -0.44], [0.3, 0.14, 0.66], b, { blando: 0.6 }), P("suave", [0, 0.46, 0], [0.3, 0.36, 0.52], "#6b737d", { blando: 0.4 }), P("cilindro", [0, 0.74, 0.58], [0.08, 0.86, 0.08], "#aab3bd", { r: [-22, 0, 0] }), P("capsula", [0, 1.16, 0.42], [0.06, 0.78, 0.06], "#30343b", { r: [0, 0, 90] }), P("esfera", [0, 0.98, 0.62], [0.24, 0.24, 0.18], "#fff6cf", { brillo: true })], ["rojo", "negro", "plata"], "moto|bicicleta|bici"],
  tanque: [(a, b, c) => [P("caja", [0, 0.52, 0], [1.1, 0.4, 1.8], a, { bisel: 0.2 }), P("caja", [0.62, 0.34, 0], [0.32, 0.56, 2], b, { bisel: 0.3, ...ESP }), P("suave", [0, 0.9, -0.1], [0.86, 0.42, 0.96], a, { blando: 0.4 }), P("cilindro", [0, 0.92, 0.86], [0.16, 1.2, 0.16], b, { r: [90, 0, 0] }), P("cilindro", [0, 1.14, -0.2], [0.36, 0.08, 0.36], c)], ["verde", "negro", "marron"], "tanque|blindado"],
  nave: [(a, b, c) => [P("suave", [0, 0.6, 0.05], [0.56, 0.42, 1.9], a, { blando: 0.8 }), P("cono", [0, 0.6, 1.16], [0.34, 0.6, 0.28], b, { r: [90, 0, 0] }), P("suave", [0, 0.8, 0.28], [0.36, 0.3, 0.66], "#7fd4ff", { blando: 0.9, brillo: true }), P("suave", [0.72, 0.54, -0.36], [1.04, 0.09, 0.72], b, { r: [0, 24, -4], blando: 0.4, ...ESP }), P("suave", [1.18, 0.6, -0.42], [0.1, 0.18, 0.92], c, { blando: 0.5, ...ESP }), P("caja", [0.2, 0.92, -0.7], [0.06, 0.42, 0.42], c, { r: [-18, 0, -14], ...ESP }), P("cilindro", [0.22, 0.58, -0.96], [0.3, 0.36, 0.3], "#4a515b", { r: [90, 0, 0], ...ESP }), P("esfera", [0.22, 0.58, -1.14], [0.24, 0.24, 0.2], "#ffb347", { brillo: true, ...ESP })], ["blanco", "azul", "rojo"], "nave|caza|espacial"],
  cohete: [(a, b, c) => [P("torno", [0, 1.5, 0], [0.9, 2.2, 0.9], a, { perfil: [[0.62, 0], [0.92, 0.18], [1, 0.42], [0.9, 0.66], [0.6, 0.86], [0, 1]] }), P("torno", [0, 2.36, 0], [0.76, 0.52, 0.76], b, { perfil: [[0.98, 0], [0.66, 0.46], [0, 1]] }), P("esfera", [0, 1.62, 0.41], [0.36, 0.36, 0.16], "#7fd4ff", { brillo: true }), P("anillo", [0, 1.62, 0.42], [0.46, 0.09, 0.46], c, { r: [90, 0, 0] }), ...[0, 120, 240].map(g => P("suave", [Math.sin(g * Math.PI / 180) * 0.5, 0.5, Math.cos(g * Math.PI / 180) * 0.5], [0.1, 0.86, 0.5], b, { r: [16, g, 0], blando: 0.5 })), P("cilindro", [0, 0.34, 0], [0.46, 0.2, 0.46], "#4a515b", { punta: 0.8 }), P("cono", [0, 0.1, 0], [0.34, 0.4, 0.34], "#ffb347", { r: [180, 0, 0], brillo: true })], ["blanco", "rojo", "plata"], "cohete|misil|transbordador"],
  avion: [(a, b, c) => [P("suave", [0, 0.7, 0], [0.56, 0.58, 2.3], a, { blando: 0.8 }), P("suave", [0, 0.72, 0.2], [2.9, 0.1, 0.56], b, { blando: 0.4 }), P("suave", [0, 0.86, -1.02], [1.1, 0.08, 0.36], b, { blando: 0.4 }), P("suave", [0, 1.14, -1], [0.08, 0.62, 0.42], c, { r: [-18, 0, 0], blando: 0.5 }), P("suave", [0, 0.96, 0.48], [0.38, 0.26, 0.56], "#7fd4ff", { blando: 0.8, brillo: true }), P("esfera", [0, 0.7, 1.16], [0.2, 0.2, 0.2], c), P("caja", [0, 0.7, 1.24], [0.94, 0.09, 0.03], "#3a3f47", { r: [0, 0, 24] }), P("cilindro", [0.3, 0.2, 0.3], [0.26, 0.09, 0.26], "#23252a", { r: [0, 0, 90], ...ESP })], ["amarillo", "blanco", "rojo"], "avion|avioneta|helicoptero|jet"],
  barco: [(a, b, c) => [P("suave", [0, 0.36, 0], [1, 0.66, 2.3], a, { blando: 0.55 }), P("caja", [0, 0.66, -0.05], [0.8, 0.08, 1.8], "#c89b63"), P("cilindro", [0, 1.5, 0.05], [0.08, 1.9, 0.08], "#8a5a33"), P("poligono", [0, 1.6, -0.02], [1, 1.4, 0.05], b, { pts: [[0, 0.5], [-0.8, -0.5], [0, -0.5]], centro: [-0.25, -0.2], r: [0, 90, 0] }), P("poligono", [0, 1.6, 0.16], [1, 1.2, 0.05], b, { pts: [[0, 0.5], [0, -0.5], [0.72, -0.5]], centro: [0.2, -0.2], r: [0, 90, 0] }), P("caja", [0, 2.5, -0.12], [0.03, 0.2, 0.34], c)], ["marron", "blanco", "rojo"], "barco|bote|velero|barco pirata|lancha"],
  casa: [(a, b, c) => [P("caja", [0, 0.7, 0], [2, 1.4, 1.7], a, { bisel: 0.02 }), P("poligono", [0, 1.75, 0], [2.4, 0.9, 1.98], b, { pts: [[-0.5, -0.4], [0.5, -0.4], [0, 0.6]].reverse() }), P("caja", [0, 0.45, 0.86], [0.44, 0.86, 0.08], c), P("esfera", [0.13, 0.45, 0.92], [0.06, 0.06, 0.06], "#f4c430"), P("caja", [0.62, 0.82, 0.86], [0.42, 0.42, 0.07], "#a9e1ff", { brillo: true, ...ESP }), P("caja", [0.62, 0.82, 0.9], [0.05, 0.46, 0.04], BLA, ESP), P("caja", [0.62, 0.82, 0.9], [0.46, 0.05, 0.04], BLA, ESP), P("caja", [0.62, 1.95, -0.3], [0.28, 0.72, 0.28], tono(b, -0.3)), P("caja", [0, 0.05, 1.02], [0.8, 0.1, 0.36], "#b9b2a5")], ["beige", "rojo", "marron"], "casa|cabana|hogar|edificio|tienda|granja"],
  castillo: [(a, b, c) => [P("caja", [0, 0.75, 0], [2.1, 1.5, 1.7], a, { bisel: 0.02 }), ...[-0.8, -0.4, 0, 0.4, 0.8].map(x => P("caja", [x, 1.6, 0.76], [0.22, 0.22, 0.18], a)), P("cilindro", [1.1, 1.05, 0.8], [0.66, 2.1, 0.66], tono(a, -0.08), ESP), P("cilindro", [1.1, 1.05, -0.8], [0.66, 2.1, 0.66], tono(a, -0.08), ESP), P("cono", [1.1, 2.42, 0.8], [0.86, 0.72, 0.86], b, ESP), P("cono", [1.1, 2.42, -0.8], [0.86, 0.72, 0.86], b, ESP), P("suave", [0, 0.5, 0.86], [0.62, 1.04, 0.12], "#6b4526", { blando: 0.4 }), P("cilindro", [0, 1.8, -0.2], [0.9, 1.6, 0.9], a), P("cono", [0, 3.02, -0.2], [1.12, 0.9, 1.12], b), P("caja", [0.2, 3.66, -0.2], [0.42, 0.24, 0.03], c)], ["gris", "azul", "rojo"], "castillo|fortaleza|palacio|templo"],
  torre: [(a, b, c) => [P("cilindro", [0, 1.1, 0], [1, 2.2, 1], a, { punta: 0.82, lados: 12 }), P("cilindro", [0, 2.3, 0], [1.14, 0.3, 1.14], tono(a, -0.12), { lados: 12 }), P("cono", [0, 2.86, 0], [1.2, 0.9, 1.2], b), P("suave", [0, 0.42, 0.46], [0.42, 0.8, 0.14], "#6b4526"), P("suave", [0, 1.5, 0.42], [0.24, 0.36, 0.12], "#ffe9a8", { brillo: true }), P("esfera", [0, 3.36, 0], [0.16, 0.16, 0.16], c)], ["beige", "rojo", "dorado"], "torre|faro|molino"],
  arbol: [(a, b) => arbol(a, b), ["verde", "marron", "rojo"], "arbol|roble|manzano"],
  pino: [(a, b, c) => [P("cilindro", [0, 0.3, 0], [0.26, 0.6, 0.26], b, { lados: 8 }), P("cono", [0, 0.98, 0], [1.4, 1, 1.4], a, { lados: 12 }), P("cono", [0, 1.56, 0], [1.1, 0.9, 1.1], tono(a, 0.08), { lados: 12 }), P("cono", [0, 2.12, 0], [0.76, 0.8, 0.76], tono(a, 0.18), { lados: 12 })], ["verde", "marron", "blanco"], "pino|abeto|navidad"],
  palmera: [(a, b, c) => [...[0, 1, 2, 3].map(i => P("cilindro", [i * i * 0.03, 0.3 + i * 0.52, 0], [0.26 - i * 0.02, 0.56, 0.26 - i * 0.02], tono(b, i % 2 ? 0.08 : -0.05), { r: [0, 0, -i * 4], punta: 0.86, lados: 9 })), ...[0, 60, 120, 180, 240, 300].map(g => P("suave", [0.32 + Math.sin(g * Math.PI / 180) * 0.52, 2.16, Math.cos(g * Math.PI / 180) * 0.52], [0.3, 0.07, 1.16], a, { r: [24, g, 0], blando: 0.8, d: 0.6 })), P("esfera", [0.4, 1.98, 0.14], [0.2, 0.22, 0.2], "#6b4526"), P("esfera", [0.24, 1.98, -0.1], [0.2, 0.22, 0.2], "#6b4526")], ["verde", "marron", "marron"], "palmera|coco"],
  cactus: [(a, b, c) => [P("capsula", [0, 0.9, 0], [0.52, 1.8, 0.52], a), P("capsula", [0.42, 0.9, 0], [0.24, 0.56, 0.24], a, { r: [0, 0, 90] }), P("capsula", [0.62, 1.22, 0], [0.24, 0.72, 0.24], a), P("capsula", [-0.42, 0.7, 0], [0.24, 0.5, 0.24], a, { r: [0, 0, 90] }), P("capsula", [-0.58, 0.94, 0], [0.24, 0.6, 0.24], a), P("esfera", [0, 1.84, 0], [0.26, 0.18, 0.26], c)], ["verde", "verde", "rosa"], "cactus"],
  roca: [a => [P("suave", [0, 0.36, 0], [1.2, 0.82, 1], a, { blando: 0.62, d: 0.3, r: [0, 20, 6] }), P("suave", [0.5, 0.2, 0.26], [0.6, 0.44, 0.56], tono(a, -0.12), { blando: 0.6, d: 0.3, r: [0, 50, 0] })], ["gris", "gris", "gris"], "roca|piedra|montana"],
  hongo: [(a, b, c) => [P("cilindro", [0, 0.4, 0], [0.46, 0.8, 0.46], b, { punta: 0.8 }), P("torno", [0, 0.96, 0], [1.3, 0.66, 1.3], a, { perfil: [[0.4, 0.1], [0.92, 0], [1, 0.16], [0.86, 0.56], [0.5, 0.88], [0, 1]] }), ...[[0, 1.24, 0.24], [0.4, 1.04, 0.24], [-0.36, 1.08, 0.22], [0.1, 1.2, -0.32], [-0.42, 1, -0.24]].map(p => P("esfera", p, [0.22, 0.14, 0.22], c))], ["turquesa", "beige", "blanco"], "hongo|seta|champinon"],
  flor: [(a, b, c) => [P("cilindro", [0, 0.5, 0], [0.09, 1, 0.09], b), P("suave", [0.22, 0.42, 0], [0.42, 0.06, 0.2], b, { r: [0, 0, 28], blando: 0.8, ...ESP }), ...[0, 60, 120, 180, 240, 300].map(g => P("suave", [Math.sin(g * Math.PI / 180) * 0.3, 1.08 + Math.cos(g * Math.PI / 180) * 0.3, 0.02], [0.32, 0.32, 0.12], a, { blando: 0.9 })), P("esfera", [0, 1.08, 0.06], [0.32, 0.32, 0.2], c)], ["rosa", "verde", "amarillo"], "flor|rosa|girasol|tulipan"],
  cristal: [(a, b, c) => [P("cilindro", [0, 0.72, 0], [0.5, 1.1, 0.5], a, { lados: 6, r: [0, 0, 6] }), P("cono", [-0.075, 1.42, 0], [0.5, 0.4, 0.5], tono(a, 0.35), { lados: 6, r: [0, 0, 6], brillo: true }), P("cilindro", [0.38, 0.4, 0.12], [0.3, 0.72, 0.3], tono(a, -0.12), { lados: 6, r: [0, 0, -20] }), P("cono", [0.52, 0.84, 0.12], [0.3, 0.26, 0.3], tono(a, 0.3), { lados: 6, r: [0, 0, -20], brillo: true }), P("suave", [0, 0.08, 0], [1.1, 0.2, 0.9], "#6d737c", { d: 0.4 })], ["morado", "lila", "blanco"], "cristal"],
  espada: [(a, b, c) => [P("caja", [0, 1.36, 0], [0.2, 1.5, 0.05], a, { bisel: 0.4 }), P("piramide", [0, 2.22, 0], [0.2, 0.24, 0.05], a), P("caja", [0, 1.34, 0], [0.05, 1.4, 0.07], tono(a, -0.2)), P("suave", [0, 0.6, 0], [0.66, 0.12, 0.16], b, { blando: 0.4 }), P("cilindro", [0, 0.34, 0], [0.11, 0.44, 0.11], c), P("esfera", [0, 0.1, 0], [0.18, 0.18, 0.18], b)], ["plata", "dorado", "marron"], "espada|sable|katana|daga"],
  hacha: [(a, b, c) => [P("cilindro", [0, 0.9, 0], [0.11, 1.8, 0.11], c), P("poligono", [0.3, 1.52, 0], [0.62, 0.8, 0.1], a, { pts: [[-0.4, -0.2], [0.3, -0.5], [0.5, 0], [0.3, 0.5], [-0.4, 0.2]].reverse(), espejo: true }), P("cilindro", [0, 1.52, 0], [0.2, 0.36, 0.2], b)], ["plata", "gris", "marron"], "hacha|martillo|pico"],
  escudo: [(a, b, c) => [P("poligono", [0, 0.8, 0], [1.24, 1.5, 0.14], b, { pts: [[-0.5, 0.42], [0, 0.5], [0.5, 0.42], [0.46, -0.06], [0.26, -0.36], [0, -0.5], [-0.26, -0.36], [-0.46, -0.06]].reverse() }), P("poligono", [0, 0.81, 0.05], [1.04, 1.28, 0.14], a, { pts: [[-0.5, 0.42], [0, 0.5], [0.5, 0.42], [0.46, -0.06], [0.26, -0.36], [0, -0.5], [-0.26, -0.36], [-0.46, -0.06]].reverse() }), P("estrella", [0, 0.88, 0.14], [0.5, 0.5, 0.14], c)], ["azul", "plata", "dorado"], "escudo"],
  pocion: [(a, b, c) => [P("esfera", [0, 0.44, 0], [0.86, 0.84, 0.86], a, { brillo: true }), P("cilindro", [0, 0.96, 0], [0.28, 0.36, 0.28], "#dff3ff"), P("anillo", [0, 1.12, 0], [0.4, 0.09, 0.4], "#dff3ff"), P("cilindro", [0, 1.24, 0], [0.24, 0.2, 0.24], c)], ["fucsia", "blanco", "marron"], "pocion|frasco|botella|perfume"],
  cofre: [(a, b, c) => [P("caja", [0, 0.32, 0], [1.2, 0.62, 0.8], a), P("cilindro", [0, 0.62, 0], [0.8, 1.2, 0.66], a, { r: [0, 0, 90] }), P("caja", [0.42, 0.34, 0], [0.12, 0.68, 0.84], b, ESP), P("cilindro", [0.42, 0.62, 0], [0.85, 0.12, 0.71], b, { r: [0, 0, 90], ...ESP }), P("caja", [0, 0.56, 0.42], [0.24, 0.28, 0.08], c), P("caja", [0, 0.52, 0.465], [0.05, 0.12, 0.02], NEG)], ["marron", "gris", "dorado"], "cofre|tesoro|baul|caja"],
  moneda: [(a, b, c) => [P("cilindro", [0, 0.5, 0], [0.9, 0.14, 0.9], a, { r: [90, 0, 0] }), P("cilindro", [0, 0.5, 0], [0.66, 0.18, 0.66], tono(a, 0.28), { r: [90, 0, 0] }), P("estrella", [0, 0.5, 0], [0.4, 0.4, 0.24], a)], ["dorado", "amarillo", "amarillo"], "moneda|dinero|oro"],
  gema: [(a, b, c) => [P("cono", [0, 0.72, 0], [0.8, 0.4, 0.8], tono(a, 0.3), { lados: 6, punta: 0.55 }), P("cilindro", [0, 0.68, 0], [0.8, 0.26, 0.8], tono(a, 0.35), { lados: 6, punta: 0.56 }), P("cono", [0, 0.28, 0], [0.8, 0.54, 0.8], a, { lados: 6, r: [180, 0, 0] })], ["turquesa", "celeste", "blanco"], "gema|diamante|joya|rubi|esmeralda"],
  estrella: [a => [P("estrella", [0, 0.55, 0], [1.1, 1.1, 0.4], a, { brillo: true })], ["amarillo", "amarillo", "blanco"], "estrella"],
  corazon: [a => [P("corazon", [0, 0.5, 0], [1, 0.95, 0.42], a)], ["rojo", "rosa", "blanco"], "corazon|vida"],
  llave: [(a, b, c) => [P("anillo", [0, 1.02, 0], [0.56, 0.14, 0.56], a, { r: [90, 0, 0] }), P("cilindro", [0, 0.44, 0], [0.12, 0.66, 0.12], a), P("caja", [0.13, 0.18, 0], [0.2, 0.09, 0.1], a), P("caja", [0.11, 0.34, 0], [0.16, 0.09, 0.1], a)], ["dorado", "dorado", "dorado"], "llave"],
  corona: [(a, b, c) => [P("cilindro", [0, 0.26, 0], [1, 0.4, 1], a), P("cilindro", [0, 0.48, 0], [0.86, 0.06, 0.86], b), ...[0, 60, 120, 180, 240, 300].flatMap(g => { const x = Math.sin(g * Math.PI / 180) * 0.42, z = Math.cos(g * Math.PI / 180) * 0.42; return [P("cono", [x, 0.64, z], [0.24, 0.44, 0.24], a), P("esfera", [x, 0.88, z], [0.12, 0.12, 0.12], c, { brillo: true }), P("esfera", [x * 1.18, 0.26, z * 1.18], [0.12, 0.14, 0.12], c)] })], ["dorado", "rojo", "rojo"], "corona"],
  pelota: [(a, b, c) => [P("esfera", [0, 0.5, 0], [1, 1, 1], a, { d: 1.3 }), ...[[0, 1, 0], [0, -1, 0], [0.9, 0.44, 0], [-0.9, 0.44, 0], [0.28, 0.44, 0.86], [0.28, 0.44, -0.86], [-0.73, -0.44, 0.53], [0.73, -0.44, 0.53], [-0.28, -0.44, -0.86]].map(([x, y, z]) => P("esfera", [x * 0.4, 0.5 + y * 0.4, z * 0.4], [0.3, 0.3, 0.3], b, { d: 0.8 }))], ["blanco", "negro", "negro"], "pelota|balon|bola|futbol|basket"],
  bomba: [(a, b, c) => [P("esfera", [0, 0.46, 0], [0.9, 0.9, 0.9], a), P("cilindro", [0, 0.92, 0], [0.3, 0.14, 0.3], b), P("capsula", [0.08, 1.08, 0], [0.06, 0.32, 0.06], "#c9b48a", { r: [0, 0, -24] }), P("estrella", [0.16, 1.24, 0], [0.26, 0.26, 0.16], c, { brillo: true }), ...ojosGrandes(0.52, 0.4, 0.15, 0.2)], ["negro", "gris", "naranja"], "bomba|explosiv"],
  silla: [(a, b, c) => [P("suave", [0, 0.86, 0], [0.92, 0.14, 0.9], a, { blando: 0.35 }), P("suave", [0, 1.44, -0.4], [0.88, 0.94, 0.12], a, { r: [-6, 0, 0], blando: 0.35 }), P("cilindro", [0.36, 0.4, 0.34], [0.09, 0.82, 0.09], b, ESP), P("cilindro", [0.36, 0.4, -0.34], [0.09, 0.82, 0.09], b, ESP), P("cilindro", [0, 0.3, 0.34], [0.05, 0.72, 0.05], b, { r: [0, 0, 90] })], ["turquesa", "marron", "marron"], "silla|banco|asiento"],
  sofa: [(a, b, c) => [P("suave", [0, 0.44, 0], [2.3, 0.46, 1.02], a, { blando: 0.3 }), P("suave", [0, 0.9, -0.42], [2.2, 0.86, 0.34], a, { blando: 0.35 }), P("suave", [1.08, 0.64, 0.02], [0.32, 0.72, 1.06], tono(a, -0.1), { blando: 0.35, ...ESP }), P("suave", [0.48, 0.74, 0.1], [0.92, 0.24, 0.78], tono(a, 0.12), { blando: 0.4, ...ESP }), P("suave", [0.7, 0.98, -0.12], [0.46, 0.44, 0.2], c, { r: [-14, -12, 0], blando: 0.6 }), P("cilindro", [0.94, 0.1, 0.36], [0.1, 0.2, 0.1], b, ESP), P("cilindro", [0.94, 0.1, -0.36], [0.1, 0.2, 0.1], b, ESP)], ["azul", "marron", "amarillo"], "sofa|sillon|mueble"],
  mesa: [(a, b, c) => [P("suave", [0, 1, 0], [1.9, 0.12, 1.2], a, { blando: 0.25 }), P("cilindro", [0.76, 0.48, 0.44], [0.13, 0.96, 0.13], b, { punta: 1.3, ...ESP }), P("cilindro", [0.76, 0.48, -0.44], [0.13, 0.96, 0.13], b, { punta: 1.3, ...ESP })], ["marron", "marron", "marron"], "mesa|escritorio"],
  lampara: [(a, b, c) => [P("cilindro", [0, 0.06, 0], [0.7, 0.12, 0.7], b), P("cilindro", [0, 0.72, 0], [0.07, 1.3, 0.07], b), P("cilindro", [0, 1.52, 0], [0.96, 0.62, 0.96], a, { punta: 0.62 }), P("esfera", [0, 1.24, 0], [0.34, 0.24, 0.34], "#fff2b8", { brillo: true })], ["amarillo", "negro", "blanco"], "lampara|farol|luz"],
  taza: [(a, b, c) => [P("torno", [0, 0.5, 0], [0.96, 1, 0.96], a, { perfil: [[0, 0], [0.84, 0], [0.94, 0.08], [1, 0.96], [0.94, 1], [0.86, 0.96], [0.82, 0.8], [0, 0.8]] }), P("cilindro", [0, 0.815, 0], [0.8, 0.02, 0.8], c), P("anillo", [0.56, 0.52, 0], [0.56, 0.12, 0.62], a, { r: [90, 0, 0] }), P("corazon", [0, 0.5, 0.46], [0.36, 0.34, 0.1], b)], ["blanco", "rojo", "marron"], "taza|vaso|cafe|copa"],
  hoodie: [(a, b, c) => { const o = tono(a, -0.16), k = tono(a, -0.3); return [
    P("suave", [0, 0.98, 0], [1.3, 1.42, 0.64], a, { blando: 0.5 }), P("suave", [0, 0.29, 0], [1.2, 0.2, 0.6], o, { blando: 0.4 }),
    P("capsula", [0.78, 1.02, 0.02], [0.42, 1.3, 0.44], a, { r: [0, 0, 17], ...ESP }), P("capsula", [0.97, 0.4, 0.03], [0.36, 0.38, 0.37], o, { r: [0, 0, 17], ...ESP }),
    P("poligono", [0, 0.68, 0.3], [0.86, 0.44, 0.12], o, { pts: [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.1], [0.3, 0.5], [-0.3, 0.5], [-0.5, -0.1]] }),
    P("suave", [0, 1.8, -0.12], [0.86, 0.78, 0.72], a, { blando: 0.85 }), P("suave", [0, 1.78, 0.13], [0.6, 0.58, 0.4], k, { blando: 0.9 }), P("anillo", [0, 1.78, 0.18], [0.78, 0.13, 0.74], o, { r: [82, 0, 0] }),
    P("capsula", [0.13, 1.3, 0.33], [0.045, 0.44, 0.045], b, ESP), P("esfera", [0.13, 1.08, 0.335], [0.07, 0.09, 0.07], b, ESP), P("estrella", [0, 1.12, 0.33], [0.01, 0.01, 0.01], c)] }, ["negro", "blanco", "rojo"], "hoodie|sudadera|buzo|capucha|saco|sueter|chaqueta"],
  camiseta: [(a, b, c) => [P("suave", [0, 0.86, 0], [1.16, 1.5, 0.46], a, { blando: 0.42 }), P("suave", [0.68, 1.32, 0], [0.62, 0.5, 0.42], a, { r: [0, 0, -32], blando: 0.45, ...ESP }), P("anillo", [0, 1.58, 0.02], [0.56, 0.1, 0.44], tono(a, -0.18)), P("suave", [0, 1.56, 0], [0.42, 0.14, 0.32], tono(a, -0.4)), P("suave", [0, 1.04, 0.225], [0.46, 0.46, 0.05], b, { blando: 0.6 }), P("estrella", [0, 1.04, 0.245], [0.34, 0.34, 0.06], c)], ["blanco", "negro", "blanco"], "camiseta|remera|playera|polera|uniforme"],
  gorra: [(a, b, c) => [P("torno", [0, 0.42, 0], [1.1, 0.72, 1.14], a, { perfil: [[0.98, 0], [1, 0.2], [0.9, 0.6], [0.6, 0.9], [0, 1]] }), P("suave", [0, 0.11, 0.72], [0.98, 0.07, 0.86], b, { r: [6, 0, 0], blando: 0.75 }), P("esfera", [0, 0.8, 0], [0.13, 0.08, 0.13], b), P("suave", [0, 0.4, 0.51], [0.42, 0.28, 0.1], c, { r: [-16, 0, 0], blando: 0.5 })], ["negro", "negro", "blanco"], "gorra|sombrero|cachucha"],
  mochila: [(a, b, c) => [P("suave", [0, 0.72, 0], [1.06, 1.36, 0.56], a, { blando: 0.45 }), P("suave", [0, 0.48, 0.3], [0.78, 0.6, 0.24], tono(a, -0.14), { blando: 0.45 }), P("suave", [0, 1.12, 0.08], [0.98, 0.5, 0.52], tono(a, 0.1), { blando: 0.5 }), P("caja", [0, 0.94, 0.36], [0.16, 0.2, 0.05], c), P("anillo", [0, 1.42, -0.02], [0.32, 0.09, 0.3], b, { r: [90, 0, 0] }), P("capsula", [0.3, 0.74, -0.34], [0.13, 1.16, 0.1], b, ESP)], ["azul", "negro", "amarillo"], "mochila|maleta|bolso|morral"],
  helado: [(a, b, c) => [P("cono", [0, 0.62, 0], [0.86, 1.24, 0.86], "#d9a05b", { r: [180, 0, 0] }), P("anillo", [0, 1.2, 0], [0.92, 0.12, 0.92], "#c68a45"), P("esfera", [0, 1.42, 0], [0.92, 0.84, 0.92], a), P("esfera", [0, 1.96, 0], [0.78, 0.72, 0.78], b), P("esfera", [0, 2.4, 0], [0.62, 0.58, 0.62], c), P("esfera", [0, 2.72, 0], [0.18, 0.18, 0.18], "#e5383b"), ...[[0.3, 1.66, 0.28], [-0.2, 2.1, 0.32], [0.14, 2.56, 0.24]].map(p => P("capsula", p, [0.04, 0.13, 0.04], BLA, { r: [60, 30, 0] }))], ["rosa", "beige", "marron"], "helado|paleta|raspado"],
  trofeo: [(a, b, c) => [P("caja", [0, 0.16, 0], [0.86, 0.32, 0.86], b), P("caja", [0, 0.18, 0.44], [0.46, 0.15, 0.03], c), P("torno", [0, 0.52, 0], [0.62, 0.44, 0.62], a, { perfil: [[1, 0], [0.86, 0.14], [0.3, 0.42], [0.3, 1]] }), P("torno", [0, 1.24, 0], [1.1, 1.06, 1.1], a, { perfil: [[0.16, 0], [0.5, 0.1], [0.82, 0.4], [0.94, 0.78], [1, 1], [0.88, 1], [0.8, 0.8], [0, 0.72]] }), P("anillo", [0.58, 1.38, 0], [0.56, 0.11, 0.62], a, { r: [90, 0, 0], ...ESP }), P("estrella", [0, 1.36, 0.5], [0.42, 0.42, 0.14], c)], ["dorado", "marron", "blanco"], "trofeo|copa de|medalla|premio"],
  casaarbol: [(a, b, c) => [P("cilindro", [0, 0.9, 0], [0.62, 1.8, 0.62], "#7a5230", { punta: 0.8, lados: 9 }), P("cilindro", [0, 0.12, 0], [0.96, 0.24, 0.96], "#6a4527", { punta: 0.7, lados: 9 }), P("caja", [0, 1.84, 0.12], [1.9, 0.12, 1.7], "#a8743f"), P("caja", [-0.05, 2.36, 0], [1.2, 0.94, 1.1], a), P("poligono", [-0.05, 3.06, 0], [1.6, 0.62, 1.44], b, { pts: [[0, 0.6], [-0.5, -0.4], [0.5, -0.4]] }), P("caja", [-0.05, 2.2, 0.56], [0.32, 0.6, 0.06], "#6a4527"), P("caja", [0.36, 2.46, 0.56], [0.24, 0.24, 0.05], "#ffe9a8", { brillo: true }), P("suave", [-0.9, 2.9, -0.5], [1.3, 1.1, 1.2], c, { blando: 0.9, d: 0.6 }), P("suave", [0.86, 3, -0.4], [1.2, 1, 1.1], tono(c, 0.1), { blando: 0.9, d: 0.6 }), P("suave", [0, 3.4, -0.7], [1.4, 1, 1.1], tono(c, -0.1), { blando: 0.9, d: 0.6 }), P("caja", [0.66, 0.92, 0.94], [0.06, 1.86, 0.06], "#a8743f"), P("caja", [0.96, 0.92, 0.94], [0.06, 1.86, 0.06], "#a8743f"), ...[0.3, 0.66, 1.02, 1.38, 1.7].map(y => P("caja", [0.81, y, 0.94], [0.3, 0.06, 0.06], "#c08a52"))], ["beige", "rojo", "verde"], "casa del arbol|casa en (?:el|un) arbol|casa de arbol"],
  hamburguesa: [(a, b, c) => [P("suave", [0, 0.16, 0], [1.3, 0.32, 1.3], a, { blando: 0.6 }), P("suave", [0, 0.42, 0], [1.4, 0.24, 1.4], "#6b3a22", { blando: 0.5 }), P("caja", [0, 0.56, 0], [1.28, 0.05, 1.28], "#ffca3a", { r: [0, 45, 0] }), P("cilindro", [0, 0.63, 0], [1.34, 0.1, 1.34], c), P("suave", [0, 0.71, 0], [1.5, 0.1, 1.5], b, { blando: 0.6 }), P("torno", [0, 1, 0], [1.4, 0.6, 1.4], a, { perfil: [[0, 0], [0.96, 0], [1, 0.2], [0.86, 0.62], [0.5, 0.92], [0, 1]] }), ...[[0.2, 1.24, 0.24], [-0.26, 1.24, 0.12], [0.02, 1.29, -0.18], [0.36, 1.16, -0.16], [-0.14, 1.18, 0.42]].map(p => P("esfera", p, [0.09, 0.05, 0.05], "#fff1cf"))], ["naranja", "lima", "rojo"], "hamburguesa|burger|sandwich|perro caliente"],
  pizza: [(a, b, c) => [P("poligono", [0, 0.12, 0], [1.5, 1.9, 0.16], "#e0a050", { r: [90, 0, 0], pts: [[0, 0.5], [-0.5, -0.36], [0, -0.44], [0.5, -0.36]], centro: [0, -0.2] }), P("poligono", [0, 0.2, 0.05], [1.32, 1.66, 0.08], a, { r: [90, 0, 0], pts: [[0, 0.5], [-0.5, -0.34], [0, -0.42], [0.5, -0.34]], centro: [0, -0.2] }), P("capsula", [0, 0.2, -0.8], [0.26, 1.56, 0.26], "#c98840", { r: [0, 0, 90] }), ...[[0, -0.28], [0.34, -0.42], [-0.32, -0.36], [0.02, 0.22]].map(([x, z]) => P("cilindro", [x, 0.26, z], [0.3, 0.06, 0.3], b)), ...[[0.2, -0.08], [-0.14, 0.02]].map(([x, z]) => P("esfera", [x, 0.25, z], [0.14, 0.05, 0.1], c))], ["amarillo", "rojo", "verde"], "pizza"],
  pastel: [(a, b, c) => [P("cilindro", [0, 0.06, 0], [1.9, 0.1, 1.9], "#e6eaf0"), P("cilindro", [0, 0.42, 0], [1.56, 0.62, 1.56], a, { lados: 28 }), P("anillo", [0, 0.74, 0], [1.6, 0.18, 1.6], b), P("cilindro", [0, 1, 0], [1.04, 0.54, 1.04], a, { lados: 24 }), P("anillo", [0, 1.28, 0], [1.08, 0.16, 1.08], b), ...[0, 72, 144, 216, 288].flatMap(g => { const x = Math.sin(g * Math.PI / 180) * 0.3, z = Math.cos(g * Math.PI / 180) * 0.3; return [P("cilindro", [x, 1.44, z], [0.07, 0.34, 0.07], c), P("esfera", [x, 1.67, z], [0.08, 0.14, 0.08], "#ffb347", { brillo: true })] })], ["rosa", "blanco", "celeste"], "pastel|torta|cumpleanos|bizcocho|ponque"],
  manzana: [(a, b, c) => [P("torno", [0, 0.56, 0], [1.16, 1.06, 1.12], a, { perfil: [[0, 0.08], [0.36, 0], [0.72, 0.14], [0.98, 0.5], [0.94, 0.78], [0.62, 0.98], [0.24, 0.96], [0, 0.84]] }), P("cilindro", [0.02, 1.14, 0], [0.07, 0.36, 0.07], b, { r: [0, 0, -10] }), P("suave", [0.22, 1.22, 0], [0.42, 0.06, 0.22], c, { r: [0, 0, 24], blando: 0.85 })], ["rojo", "marron", "verde"], "manzana|fruta|cereza|naranja jugosa|durazno"],
  guitarra: [(a, b, c) => [P("esfera", [0, 0.5, 0], [1.1, 1, 0.26], a), P("esfera", [0, 1.06, 0], [0.84, 0.78, 0.26], a), P("cilindro", [0, 0.92, 0.12], [0.34, 0.05, 0.34], NEG, { r: [90, 0, 0] }), P("caja", [0, 0.44, 0.13], [0.44, 0.08, 0.06], b), P("caja", [0, 1.9, 0.06], [0.16, 1.4, 0.1], b), P("caja", [0, 2.72, 0.04], [0.26, 0.38, 0.1], tono(b, -0.2)), ...[2.6, 2.72, 2.84].map(y => P("esfera", [0.17, y, 0.04], [0.09, 0.07, 0.07], c, ESP)), ...[-0.045, -0.015, 0.015, 0.045].map(x => P("caja", [x, 1.6, 0.145], [0.008, 2.3, 0.008], "#e8edf2", { bisel: 0 }))], ["naranja", "marron", "plata"], "guitarra|violin|ukelele|bajo electrico"],
  computador: [(a, b, c) => [P("caja", [0, 0.06, 0.5], [1.7, 0.1, 1.1], a, { bisel: 0.3 }), P("caja", [0, 0.115, 0.42], [1.5, 0.02, 0.56], b), P("caja", [0, 0.118, 0.86], [0.5, 0.02, 0.24], tono(a, -0.12)), P("caja", [0, 0.66, -0.12], [1.7, 1.14, 0.08], a, { r: [-12, 0, 0], bisel: 0.3 }), P("caja", [0, 0.67, -0.07], [1.54, 0.96, 0.05], c, { r: [-12, 0, 0], brillo: true })], ["plata", "negro", "celeste"], "computador|computadora|laptop|portatil|ordenador|pantalla|televis"],
  celular: [(a, b, c) => [P("caja", [0, 1, 0], [0.96, 1.96, 0.13], a, { bisel: 0.42 }), P("caja", [0, 1, 0.06], [0.86, 1.8, 0.03], b, { brillo: true, bisel: 0.3 }), P("capsula", [0, 1.8, 0.085], [0.05, 0.26, 0.02], NEG, { r: [0, 0, 90] }), P("caja", [-0.26, 1.62, -0.07], [0.32, 0.42, 0.06], tono(a, 0.12), { bisel: 0.4 }), P("esfera", [-0.26, 1.7, -0.11], [0.14, 0.14, 0.05], NEG), P("esfera", [-0.26, 1.54, -0.11], [0.14, 0.14, 0.05], NEG), P("suave", [0, 1.1, 0.075], [0.5, 0.5, 0.03], c, { blando: 0.5 })], ["negro", "azul", "blanco"], "celular|telefono|movil|iphone|smartphone"],
  munecodenieve: [(a, b, c) => { const r = [P("esfera", [0, 0.5, 0], [1.16, 1.06, 1.16], "#f7fbff"), P("esfera", [0, 1.2, 0], [0.86, 0.8, 0.86], "#f7fbff"), P("esfera", [0, 1.78, 0], [0.64, 0.6, 0.64], "#f7fbff"), ...ojos(1.86, 0.28, 0.11, 0.09), P("cono", [0, 1.76, 0.44], [0.11, 0.36, 0.11], "#f77f00", { r: [90, 0, 0] }), P("anillo", [0, 1.5, 0], [0.72, 0.18, 0.72], a), P("suave", [0.2, 1.24, 0.38], [0.17, 0.46, 0.09], a, { r: [-8, 0, -8] }), ...[1.36, 1.18, 1].map(y => P("esfera", [0, y, 0.41], [0.08, 0.08, 0.06], NEG)), P("cilindro", [0.6, 1.36, 0], [0.05, 0.7, 0.05], "#6a4527", { r: [0, 0, -56], ...ESP }), P("cilindro", [0, 2.02, 0], [0.8, 0.05, 0.8], b), P("cilindro", [0, 2.22, 0], [0.5, 0.42, 0.5], b), P("anillo", [0, 2.08, 0], [0.54, 0.09, 0.54], c)]; r.anclas = { cima: [0, 2.44, 0], w: 0.6, cara: [0, 1.84, 0.32], mano: [0.86, 1.56, 0], espalda: [0, 1.2, -0.42], cuello: [0, 1.5, 0], de_pie: true }; return r }, ["rojo", "negro", "rojo"], "muneco de nieve|hombre de nieve|snowman"],
  calabaza: [(a, b, c) => [...[0, 40, 80, 120, 160].map(g => P("esfera", [0, 0.52, 0], [1.34, 1.02, 0.66], g % 80 ? tono(a, -0.08) : a, { r: [0, g, 0] })), P("cilindro", [0, 1.12, 0], [0.2, 0.36, 0.2], b, { punta: 0.6, r: [0, 0, 10] }), P("piramide", [0.24, 0.66, 0.56], [0.24, 0.22, 0.2], c, { brillo: true, ...ESP }), P("suave", [0, 0.36, 0.58], [0.62, 0.14, 0.2], c, { brillo: true, blando: 0.6 })], ["naranja", "verde", "amarillo"], "calabaza|halloween"],
  semaforo: [(a, b, c) => [P("cilindro", [0, 0.08, 0], [0.6, 0.16, 0.6], b), P("cilindro", [0, 0.8, 0], [0.14, 1.4, 0.14], b), P("suave", [0, 2.02, 0], [0.62, 1.44, 0.44], a, { blando: 0.25 }), ...[["#e5383b", 2.46], ["#ffca3a", 2.02], ["#38b000", 1.58]].flatMap(([k, y]) => [P("cilindro", [0, y, 0.21], [0.4, 0.08, 0.4], c, { r: [90, 0, 0] }), P("esfera", [0, y, 0.23], [0.31, 0.31, 0.14], k, { brillo: true }), P("cuna", [0, y + 0.2, 0.32], [0.4, 0.07, 0.24], c)])], ["negro", "gris", "gris"], "semaforo"],
  faro: [(a, b, c) => [P("suave", [0, 0.12, 0], [1.6, 0.32, 1.5], "#7d8a97", { blando: 0.6 }), ...[0, 1, 2, 3].map(i => P("cilindro", [0, 0.56 + i * 0.56, 0], [0.98 - i * 0.12, 0.57, 0.98 - i * 0.12], i % 2 ? b : a, { punta: 0.88 })), P("cilindro", [0, 2.56, 0], [0.86, 0.1, 0.86], c), P("cilindro", [0, 2.8, 0], [0.42, 0.42, 0.42], "#ffe08a", { brillo: true }), P("cono", [0, 3.18, 0], [0.7, 0.4, 0.7], b), P("esfera", [0, 3.4, 0], [0.1, 0.1, 0.1], c), P("caja", [0, 0.5, 0.48], [0.26, 0.46, 0.06], c)], ["blanco", "rojo", "negro"], "faro"],
  bandera: [(a, b, c) => [P("cilindro", [-0.8, 0.06, 0], [0.5, 0.12, 0.5], "#7d8a97"), P("cilindro", [-0.8, 1.4, 0], [0.08, 2.7, 0.08], "#c9d1d9"), P("esfera", [-0.8, 2.8, 0], [0.16, 0.16, 0.16], "#e6a817"), ...[[a, 2.42], [b, 2.05], [c, 1.68]].flatMap(([k, y]) => [0, 1, 2].map(i => P("caja", [-0.5 + i * 0.52, y, 0.03 * (i % 2 ? 1 : -1)], [0.55, 0.375, 0.05], i % 2 ? tono(k, 0.05) : k, { r: [0, i % 2 ? 9 : -9, 0], bisel: 0 })))], ["amarillo", "azul", "rojo"], "bandera"],
  microfono: [(a, b, c) => [P("cilindro", [0, 0.06, 0], [0.9, 0.12, 0.9], b), P("cilindro", [0, 0.6, 0], [0.09, 1, 0.09], b), P("cilindro", [0, 1.36, 0], [0.32, 0.74, 0.32], c, { punta: 0.7, r: [180, 0, 0] }), P("cilindro", [0, 1.24, 0.12], [0.08, 0.05, 0.08], "#e5383b", { r: [90, 0, 0] }), P("anillo", [0, 1.76, 0], [0.46, 0.1, 0.46], c), P("esfera", [0, 1.96, 0], [0.54, 0.54, 0.54], a), P("anillo", [0, 1.97, 0], [0.57, 0.05, 0.57], tono(a, -0.25))], ["plata", "gris", "negro"], "microfono"],
  piano: [(a, b, c) => [P("caja", [0, 0.72, 0], [2.6, 0.2, 0.9], a, { bisel: 0.3 }), P("caja", [0, 0.86, -0.3], [2.6, 0.12, 0.28], a, { bisel: 0.3 }), P("caja", [-0.7, 0.93, -0.3], [0.7, 0.03, 0.16], c, { brillo: true }), ...[0.3, 0.5, 0.7, 0.9].map(x => P("cilindro", [x, 0.94, -0.3], [0.1, 0.06, 0.1], "#c9d1d9")), ...Array.from({ length: 14 }, (_, i) => P("caja", [-1.17 + i * 0.18, 0.85, 0.14], [0.168, 0.09, 0.58], b, { bisel: 0.1 })), ...Array.from({ length: 13 }, (_, i) => i).filter(i => ![2, 6, 9].includes(i)).map(i => P("caja", [-1.08 + i * 0.18, 0.92, 0.02], [0.1, 0.1, 0.34], "#10141c")), P("caja", [0.95, 0.32, 0], [0.09, 0.66, 0.7], "#5b6470", ESP)], ["negro", "blanco", "celeste"], "teclado musical|teclado|piano|sintetizador"],
  licuadora: [(a, b, c) => [P("torno", [0, 0.34, 0], [0.94, 0.68, 0.94], a, { perfil: [[0, 0], [1, 0], [0.96, 0.4], [0.7, 0.96], [0, 1]] }), P("cilindro", [0, 0.3, 0.45], [0.24, 0.1, 0.24], c, { r: [84, 0, 0] }), P("cilindro", [0, 0.72, 0], [0.56, 0.12, 0.56], c), P("torno", [0, 1.32, 0], [0.86, 1.12, 0.86], b, { perfil: [[0, 0], [0.66, 0], [0.8, 0.4], [1, 1], [0, 1]] }), P("caja", [0, 1.92, 0], [0.62, 0.1, 0.62], c, { bisel: 0.4 }), P("cilindro", [0, 1.92, 0], [0.9, 0.1, 0.9], c), P("cilindro", [0, 2.02, 0], [0.3, 0.14, 0.3], c), P("anillo", [0.46, 1.42, 0], [0.5, 0.11, 0.72], a, { r: [90, 0, 0] })], ["rojo", "celeste", "negro"], "licuadora|batidora"],
  reloj: [(a, b, c) => [P("cilindro", [0, 1, 0], [1.7, 0.34, 1.7], a, { r: [90, 0, 0], lados: 32 }), P("cilindro", [0, 1, 0.16], [1.46, 0.06, 1.46], b, { r: [90, 0, 0], lados: 32 }), ...Array.from({ length: 12 }, (_, i) => { const g = i * Math.PI / 6; return P("caja", [Math.sin(g) * 0.62, 1 + Math.cos(g) * 0.62, 0.2], [0.05, i % 3 ? 0.1 : 0.18, 0.03], c, { r: [0, 0, -i * 30], bisel: 0 }) }), P("caja", [-0.12, 1.14, 0.22], [0.07, 0.42, 0.03], c, { r: [0, 0, 42] }), P("caja", [0.15, 1.2, 0.24], [0.05, 0.56, 0.03], c, { r: [0, 0, -38] }), P("cilindro", [0, 1, 0.24], [0.12, 0.06, 0.12], a, { r: [90, 0, 0] }), P("esfera", [0.42, 1.92, 0], [0.52, 0.4, 0.4], a, { r: [0, 0, -28], ...ESP }), P("capsula", [0.5, 0.14, 0], [0.14, 0.42, 0.14], c, { r: [0, 0, 30], ...ESP })], ["rojo", "blanco", "negro"], "reloj|despertador"],
  libro: [(a, b, c) => [P("caja", [0, 0.06, 0], [1.5, 0.08, 2], a, { bisel: 0.3 }), P("caja", [0.04, 0.26, 0], [1.38, 0.34, 1.88], b, { bisel: 0.05 }), P("caja", [0, 0.46, 0], [1.5, 0.08, 2], a, { bisel: 0.3 }), P("cilindro", [-0.74, 0.26, 0], [0.48, 2, 0.16], a, { r: [90, 0, 90] }), P("caja", [0.06, 0.51, -0.3], [0.9, 0.03, 0.34], c), P("estrella", [0.06, 0.52, 0.42], [0.5, 0.5, 0.05], c, { r: [-90, 0, 0] }), P("caja", [0.4, 0.3, 1.04], [0.14, 0.02, 0.3], "#e5383b")], ["morado", "beige", "dorado"], "libro|cuaderno|diccionario"],
  paraguas: [(a, b, c) => [P("torno", [0, 1.98, 0], [2.3, 0.72, 2.3], a, { perfil: [[0.98, 0], [1, 0.03], [0.86, 0.42], [0.56, 0.78], [0.24, 0.96], [0, 1]], lados: 8 }), P("cilindro", [0, 1.2, 0], [0.07, 2, 0.07], b), P("cono", [0, 2.42, 0], [0.1, 0.24, 0.1], b), P("anillo", [0.13, 0.24, 0], [0.34, 0.09, 0.4], c, { r: [90, 0, 0] })], ["rosa", "gris", "marron"], "paraguas|sombrilla"],
  globo: [(a, b, c) => [P("esfera", [0, 2.2, 0], [1.8, 1.9, 1.8], a), ...[0, 60, 120].map(g => P("anillo", [0, 2.2, 0], [1.84, 0.12, 1.94], b, { r: [90, g, 0] })), P("cono", [0, 1.22, 0], [0.92, 0.6, 0.92], a, { r: [180, 0, 0] }), P("cilindro", [0.24, 0.82, 0.24], [0.03, 0.72, 0.03], "#7a5230", ESP), P("cilindro", [0.24, 0.82, -0.24], [0.03, 0.72, 0.03], "#7a5230", ESP), P("suave", [0, 0.28, 0], [0.7, 0.54, 0.7], c, { blando: 0.25 }), P("anillo", [0, 0.54, 0], [0.78, 0.1, 0.78], tono(c, -0.25))], ["rojo", "amarillo", "marron"], "globo aerostatico|globo"],
  barril: [(a, b, c) => [P("torno", [0, 0.7, 0], [1.1, 1.4, 1.1], a, { perfil: [[0, 0], [0.8, 0], [0.96, 0.3], [1, 0.5], [0.96, 0.7], [0.8, 1], [0, 1]] }), P("cilindro", [0, 0.34, 0], [1.07, 0.11, 1.07], b), P("cilindro", [0, 1.06, 0], [1.07, 0.11, 1.07], b)], ["marron", "gris", "gris"], "barril|tonel|cubeta|balde"],
  cama: [(a, b, c) => [P("caja", [0, 0.3, 0], [1.6, 0.24, 2.3], b), P("suave", [0, 0.54, 0], [1.5, 0.32, 2.2], "#f7f7f4", { blando: 0.3 }), P("suave", [0, 0.62, 0.34], [1.58, 0.28, 1.56], a, { blando: 0.3 }), P("suave", [0.36, 0.78, -0.82], [0.62, 0.2, 0.42], c, { blando: 0.6, ...ESP }), P("caja", [0, 0.76, -1.16], [1.7, 1.1, 0.12], b, { bisel: 0.3 }), P("caja", [0.7, 0.1, 0.98], [0.14, 0.24, 0.14], b, ESP), P("caja", [0.7, 0.1, -1], [0.14, 0.24, 0.14], b, ESP)], ["azul", "marron", "blanco"], "cama|cuna de bebe"],
  tenis: [(a, b, c) => [P("suave", [0, 0.1, 0.02], [0.62, 0.2, 1.62], b, { blando: 0.5 }), P("suave", [0, 0.36, 0.3], [0.56, 0.42, 0.96], a, { blando: 0.7 }), P("suave", [0, 0.56, -0.44], [0.54, 0.74, 0.68], a, { blando: 0.55 }), P("suave", [0, 0.92, -0.44], [0.4, 0.12, 0.46], tono(a, -0.4)), P("suave", [0, 0.62, 0.02], [0.32, 0.3, 0.5], c, { r: [34, 0, 0], blando: 0.6 }), ...[0, 1, 2, 3].map(i => P("capsula", [0, 0.58 + i * 0.08, 0.27 - i * 0.12], [0.035, 0.36, 0.035], BLA, { r: [0, 0, 90] })), P("suave", [0.27, 0.42, -0.06], [0.04, 0.12, 0.6], c, { r: [-18, 0, 0], ...ESP })], ["rojo", "blanco", "negro"], "tenis|zapat|zapatilla|sneaker|bota"],
};
export const NOMBRES_DISENO = Object.keys(DISENOS);
export const PERSONAJES = ["persona", "encapuchado", "astronauta", "caballero", "mago", "rey", "ninja", "robot", "gato", "perro", "zorro", "conejo", "oso", "leon", "cerdo", "vaca", "tortuga", "caballo", "unicornio", "dinosaurio", "dragon", "pajaro", "pez", "tiburon", "arana", "slime", "fantasma", "monstruo", "zombi", "esqueleto", "murcielago", "dron", "hongo", "bomba"];
export const VEHICULOS = ["carro", "deportivo", "camion", "tren", "moto", "tanque", "nave", "cohete", "avion", "barco"];
export const OBJETOS = ["moneda", "gema", "estrella", "corazon", "llave", "corona", "pocion", "cofre", "cristal", "flor", "hongo", "pelota", "hoodie", "camiseta", "gorra", "tenis"];

/* ---------- Accesorios: se ponen sobre cualquier diseño («un gato con sombrero y alas») ---------- */
// A es la guía del cuerpo: cima (coronilla), w (ancho de la cabeza), cara, mano, espalda y cuello.
export const ACCESORIOS = {
  sombrero: [(A, c) => { const [x, y, z] = A.cima, w = A.w; return [P("cilindro", [x, y, z], [w * 1.45, w * 0.07, w * 1.45], c), P("cilindro", [x, y + w * 0.3, z], [w * 0.86, w * 0.56, w * 0.86], c, { punta: 0.9 }), P("cilindro", [x, y + w * 0.1, z], [w * 0.9, w * 0.13, w * 0.9], tono(c, 0.45))] }, "negro", "sombrero|copa alta|vaquero"],
  gorra: [(A, c) => { const [x, y, z] = A.cima, w = A.w; return [P("torno", [x, y - w * 0.02, z], [w * 1.12, w * 0.6, w * 1.14], c, { perfil: [[1, 0], [0.98, 0.3], [0.8, 0.72], [0.44, 0.95], [0, 1]] }), P("suave", [x, y - w * 0.27, z + w * 0.72], [w * 0.92, w * 0.08, w * 0.72], tono(c, -0.2), { r: [6, 0, 0], blando: 0.75 })] }, "rojo", "gorra|cachucha"],
  corona: [(A, c) => { const [x, y, z] = A.cima, w = A.w; return [P("cilindro", [x, y + w * 0.06, z], [w * 0.8, w * 0.2, w * 0.8], c), ...[0, 60, 120, 180, 240, 300].map(g => P("cono", [x + Math.sin(g * Math.PI / 180) * w * 0.33, y + w * 0.27, z + Math.cos(g * Math.PI / 180) * w * 0.33], [w * 0.2, w * 0.28, w * 0.2], c))] }, "dorado", "corona|tiara"],
  gafas: [(A, c) => { const [x, y, z] = A.cara, w = A.w; return [P("suave", [x + w * 0.22, y, z + w * 0.05], [w * 0.38, w * 0.27, w * 0.1], c, { blando: 0.5, ...ESP }), P("caja", [x, y + w * 0.04, z + w * 0.06], [w * 0.14, w * 0.06, w * 0.06], c), P("caja", [x + w * 0.44, y + w * 0.05, z - w * 0.22], [w * 0.05, w * 0.06, w * 0.56], c, ESP)] }, "negro", "gafas|lentes|anteojos"],
  alas: [(A, c) => { const [x, y, z] = A.espalda, w = A.w; return [P("suave", [x + w * 1.05, y + w * 0.5, z - w * 0.12], [w * 1.7, w * 0.1, w * 0.86], c, { r: [0, 12, 30], blando: 0.75, ...ESP }), P("suave", [x + w * 0.86, y + w * 0.14, z - w * 0.16], [w * 1.2, w * 0.08, w * 0.6], tono(c, -0.12), { r: [0, 20, 6], blando: 0.75, ...ESP })] }, "blanco", "alas|alitas"],
  capa: [(A, c) => { const [x, y, z] = A.espalda, w = A.w; return A.de_pie ? [P("suave", [x, y - w * 0.14, z - w * 0.08], [w * 1.2, w * 1.5, w * 0.1], c, { r: [8, 0, 0], blando: 0.4 }), P("anillo", A.cuello, [w * 0.84, w * 0.14, w * 0.74], c)] : [P("suave", [x, y + w * 0.05, z - w * 0.1], [w * 1.12, w * 0.1, w * 1.5], c, { r: [-5, 0, 0], blando: 0.5 }), P("anillo", A.cuello, [w * 0.94, w * 0.16, w * 0.86], c, { r: [60, 0, 0] })] }, "rojo", "capa|superheroe|superman"],
  antenas: [(A, c) => { const [x, y, z] = A.cima, w = A.w; return [P("cilindro", [x + w * 0.22, y + w * 0.2, z], [w * 0.06, w * 0.62, w * 0.06], "#5b6470", { r: [0, 0, -16], ...ESP }), P("esfera", [x + w * 0.31, y + w * 0.53, z], [w * 0.2, w * 0.2, w * 0.2], c, { brillo: true, ...ESP })] }, "amarillo", "antenas?"],
  cuernos: [(A, c) => { const [x, y, z] = A.cima, w = A.w; return [P("cono", [x + w * 0.32, y + w * 0.14, z], [w * 0.22, w * 0.62, w * 0.22], c, { r: [0, 0, -24], ...ESP })] }, "beige", "cuernos?"],
  espada: [(A, c) => { const [x, y, z] = A.mano, w = A.w; return [P("caja", [x, y + w * 0.86, z + w * 0.06], [w * 0.16, w * 1.36, w * 0.05], c, { bisel: 0.4 }), P("suave", [x, y + w * 0.16, z + w * 0.06], [w * 0.48, w * 0.1, w * 0.14], "#e6a817", { blando: 0.4 }), P("cilindro", [x, y, z + w * 0.06], [w * 0.1, w * 0.3, w * 0.1], "#7a5230")] }, "plata", "espada|sable"],
  escudo: [(A, c) => { const [x, y, z] = A.mano, w = A.w; return [P("cilindro", [-x || -w * 0.8, y + w * 0.28, z + w * 0.24], [w * 0.98, w * 0.1, w * 0.98], c, { r: [90, 0, 0] }), P("cilindro", [-x || -w * 0.8, y + w * 0.28, z + w * 0.27], [w * 0.42, w * 0.12, w * 0.42], tono(c, 0.45), { r: [90, 0, 0] })] }, "azul", "escudo"],
  bufanda: [(A, c) => { const [x, y, z] = A.cuello, w = A.w; return [P("anillo", [x, y, z], [w * 0.98, w * 0.24, w * 0.9], c, { r: [A.de_pie ? 0 : 40, 0, 0] }), P("suave", [x + w * 0.22, y - w * 0.36, z + w * 0.42], [w * 0.24, w * 0.66, w * 0.1], tono(c, -0.12), { r: [-6, 0, -6], blando: 0.5 })] }, "rojo", "bufanda|pañuelo|panuelo|corbata"],
  mochila: [(A, c) => { const [x, y, z] = A.espalda, w = A.w; return [P("suave", [x, y + (A.de_pie ? 0 : w * 0.28), z - w * 0.24], [w * 0.92, w * 1, w * 0.44], c, { blando: 0.45 }), P("suave", [x, y - w * 0.14 + (A.de_pie ? 0 : w * 0.28), z - w * 0.48], [w * 0.6, w * 0.46, w * 0.18], tono(c, -0.18), { blando: 0.45 })] }, "verde", "mochila|maleta"],
};
export const NOMBRES_ACCESORIO = Object.keys(ACCESORIOS);
// Si el diseño no trae guía propia, se calcula con su forma.
function guiaDe(m) {
  const r = DISENOS[m.base]?.[0]("#888888", "#888888", "#888888"); if (r?.anclas) return r.anclas;
  const c = construir(r || piezasSueltas(m)), v = c.lim, V = []; for (const g of Object.values(c.grupos)) for (let i = 0; i < g.length; i += FLOATS) if (Math.abs(g[i]) < 0.16) V.push([g[i + 1], g[i + 2]]);
  const top = V.reduce((a, b) => (b[0] > a[0] ? b : a), [v.max[1], 0]), w = Math.max(0.3, Math.min(v.max[0] - v.min[0], v.max[2] - v.min[2], (v.max[1] - v.min[1])) * 0.62), y = (v.min[1] + v.max[1]) / 2;
  return { cima: [0, top[0] - 0.03, top[1]], w, cara: [0, top[0] - w * 0.6, v.max[2] - w * 0.1], mano: [v.max[0] * 0.92, y * 0.7, v.max[2] * 0.4], espalda: [0, y + w * 0.1, Math.min(0, ...V.filter(q => q[0] > v.min[1] + (v.max[1] - v.min[1]) * 0.5 && q[0] < v.min[1] + (v.max[1] - v.min[1]) * 0.66).map(q => q[1])) + w * 0.06], cuello: [0, top[0] - w * 0.95, top[1]], de_pie: true };
}

/* ---------- De la receta a piezas ---------- */
const FORMAS_IA = ["caja", "suave", "esfera", "cilindro", "cono", "cono_invertido", "capsula", "anillo", "cuna", "piramide", "estrella", "corazon"];
export const LUGARES = ["encima", "a_los_lados", "al_frente", "atras"];
/**
 * La IA describe las partes de abajo hacia arriba y dice dónde va cada una; aquí se calculan las posiciones.
 * Así un modelo pequeño arma cosas coherentes sin saber de coordenadas.
 */
export function acomodar(partes) {
  const out = []; let ref = null, previa = "", veces = 0;
  for (const q of (Array.isArray(partes) ? partes : []).slice(0, 18)) {
    if (!q || typeof q !== "object" || !FORMAS_IA.includes(q.forma)) continue;
    // Los modelos pequeños a veces repiten la misma parte en bucle: se queda una sola.
    const huella = [q.forma, q.lugar, q.ancho, q.fondo, q.color].join(); if (huella === previa) { if (++veces > 1 || q.lugar !== "al_frente") continue } else veces = 0; previa = huella;
    const t = [num(q.ancho, 0.6, 0.05, 4), num(q.alto, 0.6, 0.05, 4), num(q.fondo, num(q.ancho, 0.6, 0.05, 4), 0.05, 4)], inv = q.forma === "cono_invertido", f = inv ? "cono" : q.forma, color = colorDe(q.color, "gris"); let p, espejo = false;
    const blanda = x => ["esfera", "cono", "cono_invertido", "piramide", "corazon", "estrella", "capsula", "suave"].includes(x);
    if (!ref) p = [0, t[1] / 2, 0];
    else if (q.lugar === "a_los_lados") { espejo = true; p = [ref.t[0] / 2 + t[0] / 2 - Math.min(t[0], ref.t[0]) * (blanda(ref.f) ? 0.3 : 0.12), ref.p[1] + (ref.f === "cono" ? -ref.t[1] * 0.2 : 0), ref.p[2]] }
    else if (q.lugar === "al_frente") { p = [0, ref.p[1], ref.p[2] + ref.t[2] / 2 + t[2] * (blanda(ref.f) ? 0.12 : 0.36)]; const antes = out.filter(o => o.frente === ref); if (antes.length) { if (t[0] < ref.t[0] * 0.34 && antes.length < 3) p[1] += (antes.length % 2 ? -1 : 1) * ref.t[1] * 0.24 * Math.ceil(antes.length / 2); p[2] += 0.02 * antes.length } }
    else if (q.lugar === "atras") p = [0, ref.p[1], ref.p[2] - ref.t[2] / 2 - t[2] * (blanda(ref.f) ? 0.12 : 0.36)];
    else p = [ref.p[0], ref.p[1] + ref.t[1] / 2 + t[1] / 2 - Math.min(t[1], ref.t[1]) * ((blanda(f) ? 0.12 : 0.02) + (blanda(ref.f) && ref.f !== "suave" ? 0.12 : 0.02)), ref.p[2]];
    const o = { forma: f, pos: p.map(v => +v.toFixed(3)), tam: t, color, espejo }; if (inv) o.giro = [180, 0, 0]; if (["estrella", "corazon"].includes(f)) o.tam[2] = Math.min(t[2], t[0] * 0.4); if (f === "anillo" && q.lugar === "a_los_lados") o.giro = [90, 0, 0];
    const nuevo = { f, p, t }; if (q.lugar === "al_frente" && ref) o.frente = ref; if (!ref || !q.lugar || q.lugar === "encima") ref = nuevo; out.push(o);
  }
  // Tamaño parejo: que todo mida alrededor de 2 de alto.
  const alto = Math.max(...out.map(o => o.pos[1] + o.tam[1] / 2), 0.1), k = alto > 3 || alto < 1 ? 2 / alto : 1;
  return out.map(({ frente, ...o }) => ({ ...o, pos: o.pos.map(v => v * k), tam: o.tam.map(v => v * k), espejo: o.espejo || undefined }));
}
const num = (v, d, a, b) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d };
const tres = (v, d, a, b) => [0, 1, 2].map(i => num(Array.isArray(v) ? v[i] : undefined, d[i], a, b));
const colorDe = (v, d) => { const k = quitarTildes(String(v || "").toLowerCase()).trim(); return COLORES[k] ? k : /^#[0-9a-f]{6}$/.test(k) ? k : d };

/** Revisa y completa lo que escribió la IA. Nunca falla: lo que no sirve se cambia por algo que sí. */
export function limpiarModelo(m) {
  m = m && typeof m === "object" ? m : {};
  const extras = (Array.isArray(m.partes) && m.partes.length ? acomodar(m.partes) : Array.isArray(m.piezas) ? m.piezas : []).slice(0, 40).filter(p => p && typeof p === "object").map(p => {
    const q = { forma: FORMAS_IA.includes(p.forma) ? p.forma : "caja", pos: tres(p.pos, [0, 0.5, 0], -6, 6), tam: tres(p.tam, [0.5, 0.5, 0.5], 0.02, 8), color: colorDe(p.color, "gris") };
    const g = tres(p.giro, [0, 0, 0], -360, 360);
    if (g.some(v => v)) q.giro = g;
    if (p.espejo) q.espejo = true;
    if (p.brilla) q.brilla = true;
    return q;
  });
  const conAlas = ["dragon", "pajaro", "murcielago", "abeja", "mariposa"].includes(m.base);
  const acc = (Array.isArray(m.accesorios) ? m.accesorios : []).filter(a => !conAlas || (a?.tipo || a) !== "alas").map(a => (typeof a === "string" ? { tipo: a } : a)).filter((a, i, l) => a && ACCESORIOS[a.tipo] && l.findIndex(b => (b.tipo || b) === a.tipo) === i).slice(0, 5).map(a => ({ tipo: a.tipo, color: colorDe(a.color, ACCESORIOS[a.tipo][1]) }));
  let base = NOMBRES_DISENO.includes(m.base) ? m.base : "ninguna";
  if (base === "ninguna" && !extras.length) base = "cristal";
  const def = base === "ninguna" ? ["azul", "blanco", "rojo"] : DISENOS[base][1], c = m.colores && typeof m.colores === "object" ? m.colores : {};
  return {
    nombre: String(m.nombre || "").replace(/\s+/g, " ").trim().slice(0, 48) || (base === "ninguna" ? "Modelo 3D" : base[0].toUpperCase() + base.slice(1)),
    base, colores: { principal: colorDe(c.principal, def[0]), secundario: colorDe(c.secundario, def[1]), detalle: colorDe(c.detalle, def[2]) },
    ancho: num(m.ancho, 1, 0.5, 2), alto: num(m.alto, 1, 0.5, 2), largo: num(m.largo, 1, 0.5, 2), piezas: extras, accesorios: acc,
  };
}
const piezasSueltas = m => (m.piezas || []).map(p => ({ f: p.forma, p: p.pos, t: p.tam, r: p.giro, c: hex(p.color), espejo: p.espejo && Math.abs(p.pos[0]) > 0.01, brillo: p.brilla }));
export function piezasDe(m) {
  const c = m.colores, out = [];
  let piv = {};
  if (m.base !== "ninguna" && DISENOS[m.base]) {
    const r = DISENOS[m.base][0](hex(c.principal), hex(c.secundario), hex(c.detalle));
    out.push(...r); piv = r.pivotes || {};
  }
  out.push(...piezasSueltas(m));
  if (m.accesorios?.length) { const A = guiaDe(m); for (const a of m.accesorios) for (const z of ACCESORIOS[a.tipo][0](A, hex(a.color))) out.push(piv.bi && ["espada"].includes(a.tipo) ? { ...z, g: "bi" } : piv.bd && a.tipo === "escudo" ? { ...z, g: "bd" } : z) }
  return { piezas: out, pivotes: piv, escala: [m.ancho || 1, m.alto || 1, m.largo || 1] };
}
const cacheMallas = new Map();
/** Devuelve {clave, grupos, lim, tri, pivotes, escala}. Se guarda para no repetir el trabajo. */
export function compilar(m) {
  const clave = JSON.stringify([m.base, m.colores, m.piezas, m.accesorios, m.ancho, m.alto, m.largo]);
  let r = cacheMallas.get(clave);
  if (!r) {
    const d = piezasDe(m);
    r = { clave, ...construir(d.piezas), pivotes: d.pivotes, escala: d.escala };
    if (cacheMallas.size > 90) cacheMallas.delete(cacheMallas.keys().next().value);
    cacheMallas.set(clave, r);
  }
  return r;
}
/** Un modelo de la biblioteca con colores. */
export const modelo = (base, principal, secundario, detalle) => limpiarModelo({ base, colores: { principal, secundario, detalle } });

/* ---------- Entender español sin IA ---------- */
export const quitarTildes = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const SINONIMOS = { cafe: "marron", carmelita: "marron", oro: "dorado", dorada: "dorado", plateado: "plata", plateada: "plata", violeta: "morado", purpura: "morado", rosado: "rosa", rosada: "rosa", roja: "rojo", rojos: "rojo", rojas: "rojo", amarilla: "amarillo", negra: "negro", negros: "negro", negras: "negro", blanca: "blanco", blancos: "blanco", blancas: "blanco", morada: "morado", magenta: "fucsia", cian: "turquesa", aguamarina: "turquesa", azules: "azul", verdes: "verde", crema: "beige", grises: "gris", anaranjado: "naranja" };
export function coloresEn(texto) {
  const out = [];
  for (const w of quitarTildes(texto.toLowerCase()).match(/[a-z]+/g) || []) { const c = COLORES[w] ? w : SINONIMOS[w]; if (c && !out.includes(c)) out.push(c) }
  return out;
}
/** Busca los diseños que se nombran, en el orden en que aparecen. */
export function disenosEn(texto, lista = NOMBRES_DISENO) {
  const t = " " + quitarTildes(texto.toLowerCase()).replace(/[^a-z0-9ñ-]+/g, " ") + " ", out = [];
  for (const k of lista) {
    const m = new RegExp(`(?<= )(?:${DISENOS[k][2]})[a-z]{0,4}(?= )`).exec(t);
    if (m) out.push([m.index, -m[0].length, k]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
const frase = (t, n = 48) => { t = t.replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") : t };
/** «alas» + «blanco» → «blancas»: el color concuerda con la palabra. */
export function concordar(palabra, color) {
  if (!color) return ""; const w = String(palabra).toLowerCase().split(" ")[0], f = /a$|as$|^(nave|moto|flor|llave|serpiente)$/.test(w) && !/^(astronauta|fantasma|robot|panda|pirata|gorila|ninja)$/.test(w), s = /[aeo]s$/.test(w) && !/^(tenis)$/.test(w);
  let c = f ? color.replace(/o$/, "a").replace("marron", "marrón") : color.replace("marron", "marrón"); if (s && /[aeo]$/.test(c) && !/^(naranja|rosa|lila|lima|turquesa|celeste|plata|beige)$/.test(c)) c += "s"; return c;
}
const juntar = l => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + (/^h?i/i.test(l.at(-1)) ? " e " : " y ") + l.at(-1));
// El nombre se mantiene al día con los cambios: mismo objeto, color y accesorios actuales.
export function renombrar(m, color) {
  let n = m.nombre.split(/ (?:con|sin) /i)[0].trim(); if (color) n = n.split(" ").filter((w, i) => !i || !coloresEn(w).length).join(" ").replace(/ (de|color)$/, ""), n += " " + concordar(n, color);
  const a = (m.accesorios || []).map(x => (x.color && x.color !== ACCESORIOS[x.tipo][1] ? `${x.tipo} ${concordar(x.tipo, x.color)}` : x.tipo)); let t = n + (a.length ? " con " + juntar(a) : ""); if (t.length > 48) t = n + (a.length ? ` con ${a.length} accesorios` : ""); return t;
}
/** Lo que viene después de «con»: accesorios y su color. */
export function accesoriosEn(texto) {
  const t = quitarTildes(texto.toLowerCase()), i = t.search(/\b(con|lleva|tiene|ponle|agregale|usa)\b/); if (i < 0) return [];
  const cola = t.slice(i), out = [];
  for (const k of NOMBRES_ACCESORIO) { const m = new RegExp(`\\b(?:${ACCESORIOS[k][2]})\\b((?:\\s+(?:de color\\s+|color\\s+)?\\w+){0,2})`).exec(cola); if (m) out.push([m.index, { tipo: k, color: coloresEn(m[1].split(/\b(?:y|con|en)\b/)[0])[0] }]) }
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
export function planModelo(texto) {
  const t = quitarTildes(texto.toLowerCase()), acc = accesoriosEn(texto), i = t.search(/\b(con|lleva)\b/), cuerpo = acc.length && i > 0 ? texto.slice(0, i) : texto;
  const cs = coloresEn(cuerpo), limpio = cuerpo.replace(/\b(modelo|figura|objeto|dise[nñ]o)\b/gi, " "), D = disenosEn(limpio), base = D.includes("casaarbol") ? "casaarbol" : D[0] || (/\b(personaje|heroe|heroina|jugador|avatar)\b/.test(t) ? "persona" : undefined);
  const nombre = frase(texto.replace(/^\s*(por favor|porfa)?[, ]*(haz(me)?|crea(me)?|cr[eé]ame|dise[nñ]a(me)?|quiero|genera(me)?|modela(me)?|dame|necesito)\s+/i, "").replace(/^(un|una|el|la)\s+/i, "").replace(/^(modelo|figura|objeto)\s*(3d|en 3d|tridimensional)?\s*(de|del)?\s*(un|una|el|la)?\s*/i, "").replace(/\b(en )?3d\b/gi, ""));
  const m = { nombre: nombre ? nombre[0].toUpperCase() + nombre.slice(1) : "", base: base || "ninguna", colores: { principal: cs[0], secundario: cs[1], detalle: cs[2] }, piezas: [], accesorios: acc };
  if (/\b(alto|alta|largo cuello|gigante)\b/.test(t)) m.alto = 1.3;
  if (/\b(gordo|gorda|ancho|ancha|robusto)\b/.test(t)) m.ancho = 1.35;
  if (/\b(flaco|flaca|delgado|delgada)\b/.test(t)) m.ancho = 0.75;
  return { modelo: limpiarModelo(m), reconocido: !!base };
}
/** Cambios sencillos sobre un modelo ya hecho («hazlo más alto», «ponlo azul»). Devuelve null si no entiende. */
export function editarModelo(m, texto) {
  const t = quitarTildes(texto.toLowerCase()), n = JSON.parse(JSON.stringify(m)), cs = coloresEn(texto), hechos = [];
  const esc = (k, f, dicho) => { n[k] = Math.max(0.5, Math.min(2, +(n[k] * f).toFixed(2))); hechos.push(dicho) };
  if (/mas alt/.test(t)) esc("alto", 1.25, "Más alto"); if (/mas baj/.test(t)) esc("alto", 0.8, "Más bajo");
  if (/mas (anch|gord|robust)/.test(t)) esc("ancho", 1.25, "Más ancho"); if (/mas (delgad|flac|angost|fin)/.test(t)) esc("ancho", 0.8, "Más delgado");
  const quita = /\b(quita|quitale|sin)\b/.test(t), antes = hechos.length;
  for (const k of NOMBRES_ACCESORIO) if (new RegExp(`\\b(?:${ACCESORIOS[k][2]})\\b`).test(t) && n.base !== k) { n.accesorios = (n.accesorios || []).filter(a => a.tipo !== k); if (quita) hechos.push(`Sin ${k}`); else { const c = accesoriosEn("con " + texto).find(a => a.tipo === k)?.color; n.accesorios.push({ tipo: k, color: c }); hechos.push(`${k[0].toUpperCase() + k.slice(1)}${c ? " " + c : ""}`) } }
  if (hechos.length > antes) {                              // «una espada roja y píntalo de verde»: el rojo es de la espada
    let r = t; for (const k of NOMBRES_ACCESORIO) r = r.replace(new RegExp(`\\b(?:${ACCESORIOS[k][2]})\\b(?:\\s+(?:de\\s+)?(?:color\\s+)?(\\w+))?`, "g"), (q, w) => (w && !coloresEn(w).length ? " " + w : " "));
    cs.splice(0, cs.length, ...coloresEn(r));
  }
  if (/mas larg/.test(t)) esc("largo", 1.25, "Más largo"); if (/mas cort/.test(t)) esc("largo", 0.8, "Más corto");
  if (cs.length) {
    const cual = /detalle|adorno|cordon|boton/.test(t) ? "detalle" : /secundari|segund|barriga|techo|\balas?\b/.test(t) ? "secundario" : "principal";
    n.colores[cual] = cs[0]; hechos.push(`Color ${cual}: ${cs[0]}`);
    if (cs[1] && cual === "principal") { n.colores.secundario = cs[1]; hechos.push(`Color secundario: ${cs[1]}`) }
  }
  if (!hechos.length) return null; const nuevo = limpiarModelo(n); nuevo.nombre = renombrar(nuevo, n.colores.principal !== m.colores.principal ? nuevo.colores.principal : ""); return { modelo: nuevo, hechos };
}

/* ---------- Exportar ---------- */
function porColor(r) {                              // triángulos agrupados por color: cada grupo es un material
  const G = new Map(), [ex, ey, ez] = r.escala;
  for (const g of Object.values(r.grupos)) for (let i = 0; i < g.length; i += FLOATS * 3) {
    const k = [g[i + 6], g[i + 7], g[i + 8], g[i + 9]].map(v => v.toFixed(4)).join();
    let o = G.get(k);
    if (!o) G.set(k, o = { c: [g[i + 6], g[i + 7], g[i + 8]], e: g[i + 9], p: [], n: [] });
    for (let j = i; j < i + FLOATS * 3; j += FLOATS) {
      o.p.push(g[j] * ex, g[j + 1] * ey, g[j + 2] * ez);
      const n = [g[j + 3] / ex, g[j + 4] / ey, g[j + 5] / ez], l = Math.hypot(...n) || 1;
      o.n.push(n[0] / l, n[1] / l, n[2] / l);
    }
  }
  return [...G.values()];
}
/** GLB (glTF 2.0): se abre en Blender, Unity, Godot, Unreal, Roblox Studio y el Visor 3D de Windows. */
export function aGLB(m) {
  const partes = porColor(compilar(m)), bin = [], g = { asset: { version: "2.0", generator: "Milisav IA" }, scene: 0, scenes: [{ name: m.nombre, nodes: [0] }], nodes: [{ name: m.nombre, children: [] }], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
  let off = 0;
  const vista = (a, minmax) => {
    const f = new Float32Array(a);
    g.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: f.byteLength, target: 34962 });
    const acc = { bufferView: g.bufferViews.length - 1, componentType: 5126, count: f.length / 3, type: "VEC3" };
    if (minmax) { acc.min = [Infinity, Infinity, Infinity]; acc.max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < f.length; i++) { const k = i % 3; if (f[i] < acc.min[k]) acc.min[k] = f[i]; if (f[i] > acc.max[k]) acc.max[k] = f[i] } }
    g.accessors.push(acc); bin.push(new Uint8Array(f.buffer)); off += f.byteLength;
    return g.accessors.length - 1;
  };
  partes.forEach((o, i) => {
    const nombre = NOMBRES_COLOR.find(k => construirColor(k).every((v, j) => Math.abs(v - o.c[j]) < 0.002)) || "color" + (i + 1), mat = { name: nombre + (o.e ? "_brilla" : ""), pbrMetallicRoughness: { baseColorFactor: [...o.c, 1], metallicFactor: 0, roughnessFactor: 0.7 } };
    if (o.e) mat.emissiveFactor = o.c.map(v => Math.min(1, v));
    g.materials.push(mat);
    g.meshes.push({ name: `parte_${i + 1}_${nombre}`, primitives: [{ attributes: { POSITION: vista(o.p, true), NORMAL: vista(o.n) }, material: i }] });
    g.nodes.push({ name: `parte_${i + 1}_${nombre}`, mesh: i }); g.nodes[0].children.push(i + 1);
  });
  g.buffers.push({ byteLength: off });
  let js = new TextEncoder().encode(JSON.stringify(g));
  const pad = (4 - js.length % 4) % 4, largo = 12 + 8 + js.length + pad + 8 + off, out = new Uint8Array(largo), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, largo, true);
  dv.setUint32(12, js.length + pad, true); dv.setUint32(16, 0x4e4f534a, true); out.set(js, 20); out.fill(32, 20 + js.length, 20 + js.length + pad);
  let o = 20 + js.length + pad;
  dv.setUint32(o, off, true); dv.setUint32(o + 4, 0x004e4942, true); o += 8;
  for (const b of bin) { out.set(b, o); o += b.length }
  return out;
}
function construirColor(k) { const n = parseInt(COLORES[k].slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)) }
/** STL para impresión 3D: de pie sobre la cama, con 80 mm en su lado más largo. */
export function aSTL(m, mm = 80) {
  const r = compilar(m), [ex, ey, ez] = r.escala, T = Object.values(r.grupos), n = T.reduce((s, g) => s + g.length / FLOATS / 3, 0);
  const d = [0, 1, 2].map(i => (r.lim.max[i] - r.lim.min[i]) * r.escala[i]), k = mm / Math.max(...d, 1e-6), y0 = r.lim.min[1] * ey;
  const out = new DataView(new ArrayBuffer(84 + n * 50));
  "Milisav IA".split("").forEach((c, i) => out.setUint8(i, c.charCodeAt(0)));
  out.setUint32(80, n, true);
  let o = 84;
  for (const g of T) for (let i = 0; i < g.length; i += FLOATS * 3) {
    const v = [0, 1, 2].map(j => { const q = i + j * FLOATS; return [g[q] * ex * k, -g[q + 2] * ez * k, (g[q + 1] * ey - y0) * k] });
    const a = v[1].map((x, j) => x - v[0][j]), b = v[2].map((x, j) => x - v[0][j]);
    let N = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...N) || 1;
    for (const p of [N.map(x => x / l), ...v]) for (const x of p) { out.setFloat32(o, x, true); o += 4 }
    o += 2;
  }
  return new Uint8Array(out.buffer);
}
export const medidas = m => { const r = compilar(m); return [0, 1, 2].map(i => (r.lim.max[i] - r.lim.min[i]) * r.escala[i]) };
export { FORMAS_IA };

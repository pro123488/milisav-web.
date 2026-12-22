// Pasa los diseños de la página (ia/modelos3d.js y ia/juegos.js) a datos para el programa de Windows.
// Así los 100 diseños se escriben una sola vez. Uso: node generar.mjs
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const aqui = dirname(fileURLToPath(import.meta.url)), ia = join(aqui, "../../ia"), t = mkdtempSync(join(tmpdir(), "gen-"));
copyFileSync(join(ia, "motor3d.js"), join(t, "motor3d.js"));
let m = readFileSync(join(ia, "modelos3d.js"), "utf8");
const m2 = m.replace(/export function tono\(h, k\) \{[\s\S]*?\n\}/, "export function tono(h, k) { return `T|${h}|${+k.toFixed(4)}` }");
if (m2 === m) throw new Error("no encontré tono()");
writeFileSync(join(t, "simbolos.mjs"), m2.replace("./motor3d.js", "./motor3d.mjs")); copyFileSync(join(ia, "motor3d.js"), join(t, "motor3d.mjs"));
writeFileSync(join(t, "modelos3d.mjs"), m.replace("./motor3d.js", "./motor3d.mjs"));
writeFileSync(join(t, "juegos.mjs"), readFileSync(join(ia, "juegos.js"), "utf8").replace("./motor3d.js", "./motor3d.mjs").replace("./modelos3d.js", "./modelos3d.mjs") + "\nexport { ADORNOS };");
const S = await import(join(t, "simbolos.mjs")), J = await import(join(t, "juegos.mjs"));
const n = v => +(+v).toFixed(5), pieza = p => {
  const o = {}; for (const k of ["r", "blando", "d", "bisel", "punta", "lados", "perfil", "pts", "centro", "g"]) if (p[k] !== undefined) o[k] = Array.isArray(p[k]) ? p[k].map(v => (Array.isArray(v) ? v.map(n) : n(v))) : typeof p[k] === "number" ? n(p[k]) : p[k];
  if (p.espejo) o.espejo = 1; if (p.brillo) o.brillo = 1; return [p.f, p.p.map(n), p.t.map(n), p.c, o];
};
const D = { colores: S.COLORES, disenos: {}, accesorios: {}, mundos: {}, adornos: {}, personajes: S.PERSONAJES, vehiculos: S.VEHICULOS, objetos: S.OBJETOS };
for (const [k, [f, c, r]] of Object.entries(S.DISENOS)) { const p = f("@a", "@b", "@c"); D.disenos[k] = { c, r, p: p.map(pieza), ...(p.anclas ? { a: p.anclas } : {}), ...(p.pivotes ? { v: p.pivotes } : {}) } }
for (const [k, [, c, r]] of Object.entries(S.ACCESORIOS)) D.accesorios[k] = { c, r };
for (const [k, M] of Object.entries(J.MUNDOS)) D.mundos[k] = M;
for (const [k, f] of Object.entries(J.ADORNOS)) if (["isla", "mata", "piedrita", "valla"].includes(k)) for (const [w, M] of Object.entries(J.MUNDOS)) D.adornos[`${k}:${w}`] = f(M).map(pieza); else D.adornos[k] = f().map(pieza);
let s = JSON.stringify(D), o = "// Hecho por herramientas/generar.mjs a partir de la página. No se edita a mano.\n"; if (s.includes(')~"')) throw new Error("delimitador");
const L = []; for (let i = 0; i < s.length; i += 12000) L.push(`R"~(${s.slice(i, i + 12000)})~"`); o += "static const char* const DATOS[] = {\n" + L.join(",\n") + "};\n";
writeFileSync(join(aqui, "../src/datos.inc"), o); console.log(Object.keys(D.disenos).length, "diseños,", Object.keys(D.adornos).length, "adornos,", Math.round(o.length / 1024), "KB");

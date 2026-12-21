// Motor de videojuegos de Milisav IA: reglas, física, enemigos, un jugador automático que prueba cada juego
// y la pantalla para jugar. Dibuja con motor3d.js y usa los diseños de modelos3d.js.
import { Motor, construir, matriz, porMatriz, hexLineal } from "./motor3d.js";
import { DISENOS, ACCESORIOS, NOMBRES_COLOR, PERSONAJES, VEHICULOS, OBJETOS, compilar, modelo, limpiarModelo, coloresEn, disenosEn, accesoriosEn, renombrar, quitarTildes, hex, tono } from "./modelos3d.js";

/* ==================== 1. El guion de un juego ==================== */
export const TIPOS = {
  explorar: { nombre: "Aventura", quieto: "recoge todo y llega a la salida" },
  plataformas: { nombre: "Plataformas", quieto: "salta hasta la meta" },
  corredor: { nombre: "Carrera sin freno", quieto: "esquiva todo hasta el final" },
  arena: { nombre: "Batalla", quieto: "sobrevive a las oleadas" },
  nave: { nombre: "Vuelo y disparos", quieto: "derriba a los enemigos" },
  carrera: { nombre: "Carreras", quieto: "llega primero" },
};
export const PODERES = { ninguno: "sin poder especial", doble_salto: "doble salto", disparo: "disparos", escudo: "escudo que se recarga", iman: "imán que atrae premios", turbo: "turbo" };
export const CONDUCTAS = { persigue: "te persiguen", patrulla: "patrullan", dispara: "disparan", salta: "saltan hacia ti" };
const L = hexLineal, sol1 = [0.5, 0.85, 0.42];
// Cada mundo: cielo, luz, suelo, adornos y color de las plataformas.
export const MUNDOS = {
  bosque: { nombre: "el bosque", alto: "#2f7fd6", bajo: "#bfe3f2", luz: [1.5, 1.38, 1.14], cielo: [0.44, 0.55, 0.66], suelo: [0.2, 0.22, 0.14], piso: ["#5fae4b", "#6fbf55"], tapa: "#6cbf4f", lado: "#8b6440", deco: ["arbol", "pino", "arbol", "roca", "flor"], heroe: "zorro", enemigo: "slime", premio: "gema" },
  desierto: { nombre: "el desierto", alto: "#3d8fe0", bajo: "#fbe3b4", luz: [1.7, 1.45, 1.06], cielo: [0.5, 0.52, 0.55], suelo: [0.32, 0.24, 0.15], piso: ["#e6bd74", "#efca86"], tapa: "#efc983", lado: "#c08447", deco: ["cactus", "roca", "cactus", "palmera"], heroe: "encapuchado", enemigo: "esqueleto", premio: "moneda" },
  nieve: { nombre: "la nieve", alto: "#5a9fe0", bajo: "#e6f2fb", luz: [0.98, 0.98, 1.02], cielo: [0.4, 0.48, 0.62], suelo: [0.26, 0.3, 0.38], piso: ["#dfeaf4", "#cfdfee"], tapa: "#eef5fc", lado: "#7fa6c9", deco: ["pino", "pino", "roca", "cristal"], heroe: "oso", enemigo: "monstruo", premio: "estrella" },
  ciudad: { nombre: "la ciudad", alto: "#4b86cf", bajo: "#d8e2ea", luz: [1.42, 1.34, 1.2], cielo: [0.46, 0.52, 0.6], suelo: [0.2, 0.2, 0.22], piso: ["#8d959e", "#99a1a9"], tapa: "#a9b1ba", lado: "#5c6570", deco: ["edificio", "edificio2", "edificio", "lampara"], heroe: "encapuchado", enemigo: "robot", premio: "moneda" },
  espacio: { nombre: "el espacio", alto: "#070a1f", bajo: "#2a2260", luz: [1.4, 1.35, 1.5], cielo: [0.34, 0.33, 0.56], suelo: [0.16, 0.13, 0.28], piso: ["#5d5a86", "#6a6796"], tapa: "#8d88c9", lado: "#3f3a70", deco: ["roca", "cristal", "roca", "planeta"], estrellas: 1, heroe: "astronauta", enemigo: "dron", premio: "estrella" },
  oceano: { nombre: "el fondo del mar", alto: "#0b4f8a", bajo: "#2f9fc4", luz: [1.05, 1.3, 1.4], cielo: [0.3, 0.52, 0.66], suelo: [0.14, 0.26, 0.32], piso: ["#d9c68e", "#cdb97f"], tapa: "#5cc7a8", lado: "#2c7f86", deco: ["coral", "roca", "alga", "coral"], heroe: "pez", enemigo: "arana", premio: "gema" },
  volcan: { nombre: "el volcán", alto: "#2a1020", bajo: "#d2562a", luz: [1.6, 1.05, 0.72], cielo: [0.5, 0.32, 0.3], suelo: [0.42, 0.16, 0.08], piso: ["#4a3b3d", "#574547"], tapa: "#6b5452", lado: "#a83c1f", deco: ["rocalava", "roca", "cristal", "rocalava"], heroe: "dragon", enemigo: "bomba", premio: "gema" },
  dulces: { nombre: "el país de los dulces", alto: "#ff9ecb", bajo: "#ffe9f2", luz: [1.45, 1.32, 1.32], cielo: [0.62, 0.5, 0.6], suelo: [0.34, 0.24, 0.28], piso: ["#ffc4dd", "#ffd3e6"], tapa: "#fff1f7", lado: "#e87aa8", deco: ["paleta", "baston", "paleta", "cupcake"], heroe: "conejo", enemigo: "slime", premio: "corazon" },
  noche: { nombre: "la noche", alto: "#070d24", bajo: "#24365c", luz: [0.95, 1.06, 1.4], cielo: [0.34, 0.4, 0.6], suelo: [0.11, 0.13, 0.2], piso: ["#33503f", "#3b5a47"], tapa: "#4d7a5a", lado: "#38324a", deco: ["pino", "lapida", "pino", "arbolseco"], estrellas: 0.9, heroe: "caballero", enemigo: "fantasma", premio: "llave" },
  castillo: { nombre: "el reino", alto: "#3a78c9", bajo: "#f5d9b0", luz: [1.55, 1.32, 1.04], cielo: [0.46, 0.48, 0.58], suelo: [0.24, 0.21, 0.18], piso: ["#7fae5c", "#8cba66"], tapa: "#c9bfae", lado: "#8a7f72", deco: ["torre", "arbol", "roca", "bandera"], heroe: "caballero", enemigo: "monstruo", premio: "corona" },
};
const NM = Object.keys(MUNDOS), NT = Object.keys(TIPOS);
const lim = (v, a, b, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d };
const color = (v, d) => { const k = quitarTildes(String(v || "").toLowerCase()).trim(); return NOMBRES_COLOR.includes(k) ? k : d };
const deLista = (v, l, d) => (l.includes(v) ? v : d);
const TODOS = [...new Set([...PERSONAJES, ...VEHICULOS, ...OBJETOS])];

/** Completa y corrige un guion. Siempre devuelve un juego que se puede jugar. */
export function limpiarJuego(j) {
  j = j && typeof j === "object" ? j : {};
  const o = v => (v && typeof v === "object" ? v : {}), h = o(j.heroe), e = o(j.enemigo), p = o(j.premio);
  const tipo = deLista(j.tipo, NT, "explorar"), mundo = deLista(j.mundo, NM, tipo === "nave" ? "espacio" : "bosque"), M = MUNDOS[mundo];
  const hd = tipo === "carrera" ? "deportivo" : tipo === "nave" ? (mundo === "espacio" ? "nave" : "avion") : M.heroe, ed = tipo === "carrera" ? "deportivo" : tipo === "nave" ? "dron" : M.enemigo;
  const hm = deLista(h.modelo, TODOS, hd); let em = deLista(e.modelo, TODOS, ed);
  const s = {
    titulo: String(j.titulo || "").replace(/["«»]/g, "").replace(/\s+/g, " ").trim().slice(0, 40), historia: String(j.historia || "").replace(/\s+/g, " ").trim().slice(0, 180), tipo, mundo,
    heroe: { modelo: hm, color: color(h.color, DISENOS[hm][1][0]) },
    enemigo: { modelo: em, color: color(e.color, DISENOS[em][1][0]), conducta: deLista(e.conducta, Object.keys(CONDUCTAS), "patrulla") },
    enemigos: lim(j.enemigos, 0, 16, 6), premio: { modelo: deLista(p.modelo, OBJETOS, M.premio) }, premios: lim(j.premios, 3, 30, 12), jefe: !!j.jefe,
    poder: deLista(j.poder, Object.keys(PODERES), "ninguno"), velocidad: lim(j.velocidad, 1, 5, 3), salto: lim(j.salto, 1, 5, 3), vidas: lim(j.vidas, 1, 9, 3), dificultad: lim(j.dificultad, 1, 5, 2),
    semilla: lim(j.semilla, 1, 999999, 1),
  };
  s.premio.color = color(p.color, DISENOS[s.premio.modelo][1][0]);
  // Que el héroe y los enemigos no se confundan.
  if (hm === em && s.heroe.color === s.enemigo.color) s.enemigo.color = s.heroe.color === "negro" ? "rojo" : "negro";
  if (h.propio && typeof h.propio === "object") s.heroe.propio = limpiarModelo(h.propio);
  if (s.enemigos === 0 && ["arena", "nave"].includes(tipo)) s.enemigos = 4;
  if (!s.titulo) s.titulo = tituloPara(s);
  if (!s.historia) s.historia = historiaPara(s);
  return s;
}
const NOMBRE = { arana: "araña", murcielago: "murciélago", pajaro: "pájaro", dragon: "dragón", camion: "camión", avion: "avión", leon: "león", corazon: "corazón", pocion: "poción", dron: "platillo", zombi: "zombi" };
export const nombreDe = k => NOMBRE[k] || k;
const PLURAL = { pez: "peces", rey: "reyes", llave: "llaves", dragon: "dragones", camion: "camiones", avion: "aviones", leon: "leones", corazon: "corazones", pocion: "pociones", dron: "platillos", robot: "robots", cristal: "cristales", flor: "flores" };
export const plural = k => PLURAL[k] || (/[aeiouáéí]$/.test(nombreDe(k)) ? nombreDe(k) + "s" : nombreDe(k) + "es");
const may = t => t[0].toUpperCase() + t.slice(1);
const nombreHeroe = s => (s.heroe.propio ? s.heroe.propio.nombre.split(/ con /)[0].split(" ").slice(0, 3).join(" ") : may(nombreDe(s.heroe.modelo)));
const masculino = k => /^(corazon|cristal|hongo|cofre|hoodie|tenis)$/.test(k);
function tituloPara(s) {
  const h = nombreHeroe(s), m = MUNDOS[s.mundo].nombre, r = azar(s.semilla * 7 + 3), de = m.startsWith("el ") ? "del " + m.slice(3) : "de " + m;
  const T = { explorar: [`${h} y el secreto ${de}`, `La búsqueda ${de}`, `${h}: ${may(plural(s.premio.modelo))} perdid${masculino(s.premio.modelo) ? "os" : "as"}`], plataformas: [`${h} salta en ${m}`, `Saltos ${de}`, `La cima ${de}`], corredor: [`${h} sin freno`, `Fuga ${de}`, `Corre, ${h}`], arena: [`${h} contra todos`, `Noche de ${plural(s.enemigo.modelo)}`, `Última defensa ${de}`], nave: [`Alas ${de}`, `${h}: cielo en llamas`, `Escuadrón ${de}`], carrera: [`Gran Premio ${de}`, `Pista ${de}`, `Turbo en ${m}`] }[s.tipo];
  return T[Math.floor(r() * T.length)].slice(0, 40);
}
function historiaPara(s) {
  const m = MUNDOS[s.mundo].nombre, e = plural(s.enemigo.modelo), p = plural(s.premio.modelo), los = /^(arana|bomba|nave|tortuga|vaca|moto)$/.test(s.enemigo.modelo) ? "las" : "los";
  return { explorar: `${masculino(s.premio.modelo) ? "Los" : "Las"} ${p} se perdieron en ${m}. Encuéntral${masculino(s.premio.modelo) ? "os" : "as"} antes que ${los} ${e}.`, plataformas: `El camino en ${m} está en el aire. Un salto a la vez.`, corredor: `No hay frenos y ${m} está llen${m.startsWith("la ") ? "a" : "o"} de trampas.`, arena: `${may(los)} ${e} rodearon ${m}. Aguanta todas las oleadas.`, nave: `${may(los)} ${e} cruzan ${m}. Que no pase ninguno.`, carrera: `Todos quieren ganar en ${m}. Solo uno llega primero.` }[s.tipo];
}
export function objetivo(s) {
  const p = plural(s.premio.modelo), jefe = s.jefe ? " y vence al jefe" : "";
  return { explorar: `Recoge ${s.premios} ${p}${s.jefe ? " y vence al jefe" : " y entra al portal"}.`, plataformas: `Salta de plataforma en plataforma hasta la meta${jefe}.`, corredor: `Cambia de carril y salta los obstáculos hasta el final.`, arena: `Resiste 3 oleadas${jefe}.`, nave: `Derriba a los enemigos${jefe}.`, carrera: `Termina ${vueltas(s)} vueltas en primer lugar.` }[s.tipo];
}
const vueltas = s => (s.dificultad >= 4 ? 4 : 3);
const tieneTiro = s => s.poder === "disparo" || s.tipo === "arena" || s.tipo === "nave";
export function controles(s, tactil) {
  const mover = { corredor: "izquierda y derecha para cambiar de carril", carrera: "izquierda y derecha para girar (acelera solo), abajo para frenar" }[s.tipo] || "para moverte";
  const a = tieneTiro(s) ? "disparar" : s.poder === "turbo" ? "usar el turbo" : "";
  const salta = !["nave", "carrera"].includes(s.tipo);
  if (tactil) return `Palanca: ${mover}.${salta ? " Botón ↑: saltar." : ""}${a ? ` Botón ●: ${a}.` : ""}`;
  return `Flechas o WASD: ${mover}.${salta ? " Espacio: saltar." : ""}${a ? ` ${salta ? "X o clic" : "Espacio, X o clic"}: ${a}.` : ""}`;
}

/* ---------- Entender un pedido en español, sin IA ---------- */
const PISTAS_TIPO = [
  ["carrera", /\b(carreras?|pista|carros?|autos?|coches?|racing|formula|motos?|kart|manejar|conducir)\b/],
  ["nave", /\b(naves?|galax|asteroid|aviones|volar|vuele|vuela|marcianit|espacial de disparos)/],
  ["arena", /\b(oleadas?|arena|batalla|guerra|pelea|pelear|luchar?|sobrevivi|supervivencia|zombis?|shooter|dispar|matar?)/],
  ["corredor", /\b(corredor|runner|infinit|esquiv|sin parar|carril|escap|huir|huye|fuga)/],
  ["plataformas", /\b(plataformas?|salt|parkour|obby|escalar|trepar|niveles)/],
  ["explorar", /\b(aventura|explor|recog|recolect|juntar?|busca|tesoros?|mundo abierto|encontrar|laberinto)/],
];
const PISTAS_MUNDO = [["nieve", /\b(nieve|hielo|invierno|navidad|artic|polo|congelad)/], ["desierto", /\b(desierto|arena del|egipt|piramide|oeste|vaquer)/], ["espacio", /\b(espacio|galax|espacial|planeta|luna|marte|estrellas|astronaut|cosmos)/], ["oceano", /\b(mar|oceano|submarin|playa|acuatic|agua|isla|pirata)\b/], ["volcan", /\b(volcan|lava|fuego|infierno)/], ["dulces", /\b(dulces?|caramel|chocolate|golosina|pastel|helado)/], ["ciudad", /\b(ciudad|urban|calle|edificio|barrio|trafico)/], ["noche", /\b(noche|oscur|terror|miedo|cementerio|halloween|fantasma|vampir)/], ["castillo", /\b(castillo|reino|medieval|caballero|princesa|rey|reina|mago)/], ["bosque", /\b(bosque|selva|jungla|campo|pradera|jardin|granja)/]];
// Si piden un juego que ya existe, se hace uno original del mismo género.
const FAMOSOS = [["plataformas", /\b(mario|sonic|crash|megaman|donkey|rayman|celeste|hollow)\b/], ["corredor", /\b(subway|temple run|geometry|flappy)\b/], ["arena", /\b(fortnite|free fire|call of duty|doom|brawl|vampire surv|pubg|halo)\b/], ["nave", /\b(galaga|space invaders|star fox)\b/], ["carrera", /\b(mario kart|need for speed|forza|gran turismo|asphalt)\b/], ["explorar", /\b(minecraft|zelda|pokemon|pok[eé]mon|roblox|pac-?man|among us|gta|genshin)\b/]];
export const pideFamoso = t => FAMOSOS.some(([, r]) => r.test(quitarTildes(t.toLowerCase())));

export function planJuego(texto) {
  const t = quitarTildes(texto.toLowerCase()).replace(/\bpara (?:mis? |los |las |unos )?(?:nin[oa]s?|hij[oa]s?|chic[oa]s|principiantes)\b/, m => (/nin|hij|princ/.test(m) ? " facil " : " ")), j = { semilla: 1 + Math.floor(Math.random() * 999998) }, sab = [];
  const kart = /\bkart\b/.test(t), F = FAMOSOS.find(([k, r]) => r.test(t) && !(kart && k !== "carrera"));
  const T = PISTAS_TIPO.find(([, r]) => r.test(t));
  j.tipo = T?.[0] || F?.[0]; if (j.tipo) sab.push("tipo");
  const W = PISTAS_MUNDO.find(([, r]) => r.test(t)); if (W) { j.mundo = W[0]; sab.push("mundo") }
  // «contra zombis», «esquivando rocas», «recoge monedas»: a quién enfrentas y qué recoges.
  const corta = r => { const m = r.exec(t); return m ? m[1] : "" };
  const tE = corta(/\b(?:contra|enemig[oa]s?(?: son| sean)?|esquiv\w*|mata\w*|derrot\w*|dispar\w* a|huy\w* de|huir de|escap\w* de|persig\w*|atac\w*|pele\w* con|lucha\w* con|oleadas? de|invasion de)\s+(.{3,60})/), tP = corta(/\b(?:recog\w*|recolect\w*|junt\w*|busc\w*|encontr\w*|atrap\w*|reun\w*|colecc\w*|rob\w*|com\w+)\s+(.{3,50})/);
  // «que yo sea un ninja», «donde un gato…», «juega como…»: el héroe. «de zombis», «hordas de…»: los enemigos.
  const tH = corta(/\b(?:(?:yo|el heroe|la heroina|el personaje|el protagonista|el jugador) (?:sea|es|soy|fuera)|juega\w* (?:como|con)|ser|soy|controlar?|manejar?) (?:un |una |el |la )?(.{3,40})/), tV = !tE && corta(/\bde ((?:\w+s)\b.{0,20})/);
  const [e] = disenosEn(tE || (tV && !/^(carreras|motos|carros|autos|coches|naves|plataformas|aventuras|disparos|saltos)/.test(tV) ? tV.split(" ")[0] : ""), TODOS.filter(k => !OBJETOS.includes(k) || k === "hongo")), [p] = disenosEn(tP, OBJETOS);
  let resto = t; for (const x of [tE, tP]) if (x) resto = resto.replace(x, " ");
  const h = disenosEn(tH, TODOS).find(k => k !== e) || disenosEn(resto, TODOS).find(k => k !== e && k !== p && !(OBJETOS.includes(k) && !["hongo", "hoodie", "tenis", "corazon", "estrella"].includes(k))) || (!e && !p ? disenosEn(t, [...PERSONAJES, ...VEHICULOS])[0] : null);
  if (h) {
    j.heroe = { modelo: h, color: coloresEn(trozo(t, h))[0] }; sab.push("heroe");
    const acc = accesoriosEn(resto).filter(a => a.tipo !== h); if (acc.length) j.heroe.propio = { ...modelo(h, j.heroe.color), nombre: may(nombreDe(h)), accesorios: acc };
  }
  if (e) { j.enemigo = { modelo: e, color: coloresEn(trozo(t, e))[0] }; sab.push("enemigo") }
  if (p) { j.premio = { modelo: p, color: coloresEn(trozo(t, p))[0] }; sab.push("premio") }
  if (!j.tipo) j.tipo = h && VEHICULOS.includes(h) ? (["nave", "cohete", "avion"].includes(h) ? "nave" : "carrera") : e ? "arena" : ["explorar", "plataformas"][j.semilla % 2];
  if (j.tipo === "carrera" && h && !VEHICULOS.includes(h) && !sab.includes("tipo")) j.tipo = "corredor";
  if (!j.mundo) j.mundo = Object.keys(MUNDOS).find(k => MUNDOS[k].heroe === h) || (j.tipo === "nave" ? "espacio" : j.tipo === "arena" && e === "zombi" ? "noche" : NM[j.semilla % NM.length]);
  const c = CONDUCTA(t); j.enemigo = { ...j.enemigo, conducta: c || ["patrulla", "persigue", "salta", "dispara"][j.semilla % (j.tipo === "plataformas" ? 1 : 4)] };
  j.dificultad = /\b(imposible|extremo|muy dificil)\b/.test(t) ? 5 : /\bdificil/.test(t) ? 4 : /\b(facil|nin[oa]s?|principiante|tranquil)/.test(t) ? 1 : 2;
  j.jefe = /\b(jefe|boss|final)\b/.test(t) || (j.semilla % 3 === 0 && ["arena", "nave"].includes(j.tipo));
  j.poder = PODER(t) || (j.semilla % 2 ? "doble_salto" : "ninguno");
  if (PODER(t)) sab.push("poder");
  const v = /\b(\d+|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve) vidas?\b/.exec(t); if (v) j.vidas = NUM(v[1]);
  if (/\brapid/.test(t)) j.velocidad = 5; if (/\blent/.test(t)) j.velocidad = 1;
  const q = /\b(\d+)\s+(\w+)/.exec(t.replace(/\d+ vidas/, "")); if (q && (/^enemig|^rival/.test(q[2]) || (e && disenosEn(q[2], TODOS)[0] === e))) j.enemigos = +q[1]; else j.enemigos = /\bmuch[oa]s\b/.test(t) ? 11 : 4 + j.dificultad;
  return { juego: limpiarJuego(j), reconocido: sab, famoso: !!F };
}
const NUM = w => ({ una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 })[w] || +w;
const CONDUCTA = t => (/persig|persegu/.test(t) ? "persigue" : /(enemig\w*|que) (?:que )?dispar/.test(t) ? "dispara" : /enemig\w* (?:que )?salt/.test(t) ? "salta" : /patrull/.test(t) ? "patrulla" : null);
const PODER = t => (/doble salto/.test(t) ? "doble_salto" : /\b(dispar|armas?|laser|pistola|bala|canon)/.test(t) ? "disparo" : /\bescudo|proteccion/.test(t) ? "escudo" : /\biman\b/.test(t) ? "iman" : /\b(turbo|nitro|velocidad|acelerar)\b/.test(t) ? "turbo" : null);
function trozo(t, k) { const m = new RegExp(`(?:${DISENOS[k][2]})\\w{0,4}((?:\\s+\\S+){0,3})`).exec(t); return m ? m[1].split(/\b(?:contra|en|que|y|con|por|para)\b/)[0] : "" }

/** Cambios sobre un juego ya hecho («hazlo más difícil», «que el héroe sea un robot azul»). null si no entiende. */
export function editarJuego(s, texto) {
  const t = quitarTildes(texto.toLowerCase()), n = JSON.parse(JSON.stringify(s)), hechos = [], cs = coloresEn(texto);
  const pone = (k, v, dicho) => { n[k] = v; hechos.push(dicho) };
  if (/mas dificil|mas reto/.test(t)) { pone("dificultad", Math.min(5, s.dificultad + 1), "Más difícil"); n.enemigos = Math.min(16, s.enemigos + 2) }
  if (/mas facil|muy dificil|imposible de ganar/.test(t)) { pone("dificultad", Math.max(1, s.dificultad - 1), "Más fácil"); n.enemigos = Math.max(0, s.enemigos - 2); n.vidas = Math.min(9, s.vidas + 1) }
  if (/mas rapid/.test(t)) pone("velocidad", Math.min(5, s.velocidad + 1), "Más rápido"); if (/mas lent/.test(t)) pone("velocidad", Math.max(1, s.velocidad - 1), "Más lento");
  if (/salt\w* mas|mas salto|mas alto/.test(t)) pone("salto", Math.min(5, s.salto + 1), "Salta más alto");
  if (/mas vidas?/.test(t)) pone("vidas", Math.min(9, s.vidas + 2), "Más vidas"); const v = /\b(\d+|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve) vidas?\b/.exec(t); if (v) pone("vidas", NUM(v[1]), `${NUM(v[1])} vidas`);
  if (/mas (enemig|zomb|monstr|robots|rivales)/.test(t)) pone("enemigos", Math.min(16, s.enemigos + 4), "Más enemigos"); if (/menos (enemig|zomb|monstr|rivales)/.test(t)) pone("enemigos", Math.max(1, s.enemigos - 3), "Menos enemigos"); if (/sin enemig/.test(t)) pone("enemigos", 0, "Sin enemigos");
  if (/mas (premios|moned|gemas|estrell|corazon|llaves)/.test(t)) pone("premios", Math.min(30, s.premios + 6), "Más premios");
  if (/sin (jefe|boss)/.test(t)) pone("jefe", false, "Sin jefe"); else if (/\b(jefe|boss)\b/.test(t)) pone("jefe", true, "Con jefe final");
  const lugar = /\b(mundo|escenario|fondo|lugar|ambient\w*|ponl[oa] en|miedo|terror|(?:en|al?|de) (?:el |la |un |una )?(?:nieve|hielo|desierto|espacio|mar|oceano|playa|volcan|lava|dulces|ciudad|noche|castillo|reino|bosque|selva|cementerio))\b/.test(t);
  const W = lugar && PISTAS_MUNDO.find(([, r]) => r.test(t)); if (W && W[0] !== s.mundo) pone("mundo", W[0], `Mundo: ${MUNDOS[W[0]].nombre}`);
  const T = /\b(tipo|convierte|vuelvelo|juego) .*/.test(t) && PISTAS_TIPO.find(([, r]) => r.test(t)); if (T && T[0] !== s.tipo) pone("tipo", T[0], `Tipo: ${TIPOS[T[0]].nombre}`);
  const C = CONDUCTA(t); const P = C === "dispara" ? null : PODER(t); if (P && P !== s.poder) pone("poder", P, `Poder: ${PODERES[P]}`); if (C && C !== s.enemigo.conducta) { n.enemigo.conducta = C; hechos.push(`Los enemigos ${CONDUCTAS[C]}`) }
  const deEnem = /\b(enemig\w*|malos?|rival\w*|contra)\b/.test(t), A = accesoriosEn(/\b(con|ponle|agregale|lleva)\b/.test(t) ? texto : ""), D = disenosEn(A.reduce((x, a) => x.replace(new RegExp(`\\b(?:${ACCESORIOS[a.tipo][2]})\\b`, "g"), " "), t), TODOS).filter(k => !OBJETOS.includes(k) || !/moned|gema|estrell|corazon|llave|corona/.test(k)), O = disenosEn(t, OBJETOS);
  if (A.length && !deEnem) { const b = (!D[0] && n.heroe.propio) || { ...modelo(D[0] || s.heroe.modelo, D[0] ? cs[0] : s.heroe.color), nombre: may(nombreDe(D[0] || s.heroe.modelo)) }; n.heroe = { ...n.heroe, modelo: D[0] || n.heroe.modelo, propio: { ...b, accesorios: [...(b.accesorios || []).filter(x => !A.some(a => a.tipo === x.tipo)), ...A] } }; n.heroe.propio.nombre = renombrar(limpiarModelo(n.heroe.propio)); hechos.push(`Héroe con ${A.map(a => a.tipo).join(" y ")}`) }
  else if (D.length) { const q = deEnem ? "enemigo" : "heroe"; n[q] = { ...n[q], modelo: D[0], color: cs[0] || DISENOS[D[0]][1][0] }; if (q === "heroe") delete n.heroe.propio; hechos.push(`${deEnem ? "Enemigos" : "Héroe"}: ${nombreDe(D[0])}`) }
  else if (cs.length && !W) { const q = deEnem ? "enemigo" : "heroe"; n[q].color = cs[0]; if (n[q].propio) { n[q].propio.colores.principal = cs[0]; n[q].propio.nombre = renombrar(n[q].propio, cs[0]) } hechos.push(`${deEnem ? "Enemigos" : "Héroe"} de color ${cs[0]}`) }
  else if (O.length && !hechos.length) { n.premio = { modelo: O[0], color: cs[0] }; hechos.push(`Premios: ${plural(O[0])}`) }
  const otro = l => l[Math.floor(Math.random() * l.length)];
  if (/\b(otro|cambia(?: el| de)?|distinto) (mundo|lugar|escenario|fondo)\b/.test(t) && n.mundo === s.mundo) { const m = otro(NM.filter(k => k !== s.mundo)); pone("mundo", m, `Mundo: ${MUNDOS[m].nombre}`) }
  if (/\b(otr[oa]|cambia(?: el| la| de)?) (heroe|heroina|personaje|protagonista)\b/.test(t) && n.heroe.modelo === s.heroe.modelo && !A.length) { const h = otro((s.tipo === "carrera" ? VEHICULOS : PERSONAJES).filter(k => k !== s.heroe.modelo && k !== s.enemigo.modelo)); n.heroe = { modelo: h, color: DISENOS[h][1][0] }; hechos.push(`Héroe: ${nombreDe(h)}`) }
  if (P && P === s.poder && !hechos.length) hechos.push(`Ya tenía ${PODERES[P]}`);
  if (/\b(otro mapa|otro nivel|distinto|cambia el (nivel|mapa)|nuevo nivel)\b/.test(t)) { n.semilla = 1 + Math.floor(Math.random() * 999998); hechos.push("Nivel nuevo") }
  if (!hechos.length) return null;
  if (n.titulo === tituloPara(s) || n.mundo !== s.mundo || n.heroe.modelo !== s.heroe.modelo) { n.titulo = ""; n.historia = "" }
  return { juego: limpiarJuego(n), hechos };
}

/* ==================== 2. La simulación (sin dibujar nada) ==================== */
export function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}
const DT = 1 / 60, G = 26, hip = Math.hypot, acota = (v, a, b) => (v < a ? a : v > b ? b : v), signo = Math.sign;
const giraHacia = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k };
const NADA = { x: 0, y: 0, salto: false, accion: false };

export class Sim {
  constructor(spec) {
    this.s = spec; this.r = azar(spec.semilla); this.t = 0; this.estado = "jugando"; this.vidas = spec.vidas; this.puntos = 0; this.premios = 0;
    this.ev = []; this.balas = []; this.enem = []; this.coins = []; this.solidos = []; this.cil = []; this.deco = []; this.aviso = ""; this.jefe = null;
    this.vel = 5 + spec.velocidad * 0.65; this.vs = 9.6 + spec.salto * 0.45; this.D = spec.dificultad;
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ry: Math.PI, suelo: true, coyote: 0, espera: 0, saltos: 0, inv: 0, r: 0.42, h: 1.5, fuego: 0, turbo: 0, enfria: 0, escudo: spec.poder === "escudo" ? 1 : 0, soltado: true, sobre: null };
    this.T = REGLAS[spec.tipo]; this.T.crear(this);
  }
  e(tipo, o) { this.ev.push({ e: tipo, x: o?.x ?? this.p.x, y: (o?.y ?? this.p.y) + 0.6, z: o?.z ?? this.p.z, c: o?.color }) }
  rnd(a, b) { return a + this.r() * (b - a) }
  paso(i) {
    if (this.estado !== "jugando") return;
    this.t += DT; const p = this.p;
    if (p.inv > 0) p.inv -= DT; if (p.fuego > 0) p.fuego -= DT; if (p.turbo > 0) p.turbo -= DT; if (p.enfria > 0) p.enfria -= DT;
    if (this.s.poder === "escudo" && p.escudo < 1) { p.escudo += DT / 9; if (p.escudo >= 1) { p.escudo = 1; this.e("poder") } }
    if (this.s.poder === "turbo" && i.accion && p.turbo <= 0 && p.enfria <= 0 && !tieneTiro(this.s)) { p.turbo = 1.6; p.enfria = 5; this.e("turbo") }
    this.T.paso(this, i || NADA);
    this.moverBalas(); this.recoger();
  }
  // Golpe al jugador: el escudo lo absorbe; si no, pierde una vida.
  danar(dx = 0, dz = 0) {
    const p = this.p; if (p.inv > 0 || this.estado !== "jugando") return false;
    if (this.s.poder === "escudo" && p.escudo >= 1) { p.escudo = 0; p.inv = 1; this.e("escudo"); return false }
    this.vidas--; p.inv = 1.7; const l = hip(dx, dz) || 1; p.vx = dx / l * 9; p.vz = dz / l * 9; this.e("golpe");
    if (this.vidas <= 0) this.fin(false);
    return true;
  }
  fin(gana, msg) { if (this.estado !== "jugando") return; this.estado = gana ? "gano" : "perdio"; this.msg = msg || ""; if (gana) this.puntos += this.vidas * 100; this.e(gana ? "gana" : "pierde") }
  // Caminar, saltar (con un poco de perdón) y chocar con el mundo.
  andar(i, vel = this.vel) {
    const p = this.p, l = Math.max(1, hip(i.x, i.y)), tx = i.x / l * vel * (p.turbo > 0 ? 1.55 : 1), tz = -i.y / l * vel * (p.turbo > 0 ? 1.55 : 1), k = Math.min(1, (p.suelo ? 14 : 7) * DT);
    p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k;
    if (hip(p.vx, p.vz) > 0.6) p.ry = giraHacia(p.ry, Math.atan2(p.vx, p.vz), 0.22);
  }
  saltar(i) {
    const p = this.p;
    if (i.salto && p.soltado) p.espera = 0.13; else if (p.espera > 0) p.espera -= DT;
    if (!i.salto) { if (!p.soltado && p.vy > 3 && !p.rebote) p.vy *= 0.55; p.soltado = true } else p.soltado = false;
    if (p.suelo) { p.coyote = 0.1; p.saltos = 0; p.rebote = false } else if (p.coyote > 0) p.coyote -= DT;
    if (p.espera > 0 && (p.coyote > 0 || (this.s.poder === "doble_salto" && p.saltos < 1))) {
      if (p.coyote <= 0) { p.saltos++; this.e("salto2") } else this.e("salto");
      p.vy = this.vs; p.suelo = false; p.coyote = 0; p.espera = 0; p.sobre = null; p.rebote = false;
    }
  }
  fisica(piso = -Infinity) {
    const p = this.p, antes = p.y;
    if (p.sobre) { p.x += p.sobre.dx || 0; p.y = p.sobre.y }
    p.x += p.vx * DT; p.z += p.vz * DT; p.vy = Math.max(-24, p.vy - G * DT); p.y += p.vy * DT; p.suelo = false; p.sobre = null;
    for (const s of this.solidos) {
      if (s.fuera) continue;
      const ax = s.w / 2 + p.r * 0.55, az = s.d / 2 + p.r * 0.55, dx = p.x - s.x, dz = p.z - s.z;
      if (Math.abs(dx) > ax || Math.abs(dz) > az) continue;
      if (p.vy <= 0 && antes >= s.y - 0.35 && p.y <= s.y + 0.001) { p.y = s.y; p.vy = 0; p.suelo = true; p.sobre = s; if (s.tipo === "cae" && !s.t0) s.t0 = this.t }
      else if (p.y < s.y - 0.3 && p.y + p.h > s.y - s.h) { if (p.vy > 0 && p.y + p.h * 0.6 < s.y - s.h) p.vy = 0; else if (ax - Math.abs(dx) < az - Math.abs(dz)) { p.x = s.x + signo(dx || 1) * ax; p.vx = 0 } else { p.z = s.z + signo(dz || 1) * az; p.vz = 0 } }
    }
    for (const c of this.cil) {
      if (p.y > c.h) continue; const dx = p.x - c.x, dz = p.z - c.z, d = hip(dx, dz), m = c.r + p.r;
      if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m }
    }
    if (p.y <= piso) { p.y = piso; p.vy = 0; p.suelo = true }
  }
  moverSolidos() {
    for (const s of this.solidos) {
      if (s.tipo === "movil") { const x = s.x0 + Math.sin(this.t * s.w1 + s.f1) * s.amp; s.dx = x - s.x; s.x = x }
      if (s.t0) { const q = this.t - s.t0; if (q > 0.75) { s.vy = (s.vy || 0) - G * 0.6 * DT; s.y += s.vy * DT; if (q > 2) s.fuera = true } if (q > 5) { s.t0 = 0; s.fuera = false; s.vy = 0; s.y = s.y0 } }
    }
  }
  // Enemigos de a pie. zona: {x,z,w,d} límites donde puede moverse.
  moverEnemigo(e) {
    const p = this.p, dx = p.x - e.x, dz = p.z - e.z, d = hip(dx, dz) || 1, v = e.v; e.t = (e.t || 0) + DT; let vx = 0, vz = 0;
    if (e.inv > 0) e.inv -= DT;
    const cerca = d < e.vista && Math.abs(p.y - e.y) < 3.5;
    if (e.modo === "persigue" && cerca) { vx = dx / d * v; vz = dz / d * v }
    else if (e.modo === "salta") {
      if (e.y <= e.y0 + 0.01) { e.vy = 0; if (e.t > e.prox) { e.vy = 8.4; e.prox = e.t + 1.1 + (e.id % 5) * 0.14; const a = cerca ? Math.atan2(dx, dz) : e.id * 1.7 + e.t; e.hx = Math.sin(a) * v * 1.35; e.hz = Math.cos(a) * v * 1.35 } else e.hx = e.hz = 0 }
      e.vy -= G * DT; e.y = Math.max(e.y0, e.y + e.vy * DT); vx = e.hx || 0; vz = e.hz || 0;
    } else if (e.modo === "dispara") {
      if (cerca && e.t > e.prox) { e.prox = e.t + 3.1 - this.D * 0.22; const n = e.jefe ? 3 + 2 * Math.floor(this.D / 2) : 1; for (let k = 0; k < n; k++) { const a = Math.atan2(dx, dz) + (k - (n - 1) / 2) * 0.32; this.balas.push({ x: e.x, y: e.y + e.h * 0.55, z: e.z, vx: Math.sin(a) * (5 + this.D * 0.5), vy: 0, vz: Math.cos(a) * (5 + this.D * 0.5), t: 3.4, de: 1 }) } this.e("tiroE", e) }
      if (cerca) e.ry = giraHacia(e.ry, Math.atan2(dx, dz), 0.12);
      if (cerca && d > (e.jefe ? 5 : 8)) { const k = e.jefe ? 0.5 : 0.8; vx = dx / d * v * k; vz = dz / d * v * k }
    } else { const a = e.eje ? "z" : "x", m = e.eje ? e.zona.d : e.zona.w, c = e.zona[a], n = c + Math.sin(e.t * v / Math.max(1, m) * 1.9 + e.id) * m / 2; const q = (n - e[a]) / DT; a === "x" ? vx = acota(q, -v * 1.6, v * 1.6) : vz = acota(q, -v * 1.6, v * 1.6) }
    e.x = acota(e.x + vx * DT, e.zona.x - e.zona.w / 2, e.zona.x + e.zona.w / 2); e.z = acota(e.z + vz * DT, e.zona.z - e.zona.d / 2, e.zona.z + e.zona.d / 2);
    if (hip(vx, vz) > 0.3) e.ry = giraHacia(e.ry, Math.atan2(vx, vz), 0.15); e.mov = hip(vx, vz);
    for (const c of this.cil) { const ax = e.x - c.x, az = e.z - c.z, q = hip(ax, az), m = c.r + e.r; if (q < m && q > 1e-4) { e.x = c.x + ax / q * m; e.z = c.z + az / q * m } }
    // Contacto: caerle encima lo vence; de lado, te golpea.
    const y = p.y - e.y;
    if (d < e.r + p.r && y < e.h && y > -p.h * 0.85) {
      if (p.vy < 1 && y > e.h * 0.42) { this.pegar(e, e.jefe ? e.max / 3 : 9); p.vy = 9.2; p.rebote = true; p.suelo = false; p.saltos = 0; if (e.jefe) { p.vx = dx / d * 8; p.vz = dz / d * 8; p.inv = Math.max(p.inv, 0.7) } }
      else if (!(e.inv > 0) && y <= e.h * 0.42) this.danar(dx, dz);
    }
  }
  pegar(e, n) {
    if (e.inv > 0 || e.muerto) return; e.vida -= n; e.dolor = this.t; if (e.jefe && n > 1) e.inv = 1.1;
    if (e.vida <= 0) { e.muerto = true; this.puntos += e.jefe ? 500 : 50; this.e(e.jefe ? "granmuerte" : "mata", e); if (e.jefe) this.jefe = null } else this.e("impacto", e);
  }
  nuevoEnemigo(x, z, y, zona, extra) {
    const e = { id: this.enem.length + 1, x, y, z, y0: y, vy: 0, ry: Math.PI * 2 * this.r(), r: 0.5, h: 1.25, v: 1.9 + this.D * 0.32, vista: 9 + this.D, modo: this.s.enemigo.conducta, vida: 1, max: 1, zona, eje: this.r() < 0.5, prox: 0.6 + this.r() * 2, nace: this.t, ...extra };
    this.enem.push(e); return e;
  }
  nuevoJefe(x, z, y, zona) {
    const v = 9 + this.D * 3; this.jefe = this.nuevoEnemigo(x, z, y, zona, { jefe: true, r: 1.25, h: 2.7, vida: v, max: v, v: 2.3 + this.D * 0.25, vista: 40, modo: this.s.enemigo.conducta === "patrulla" ? "persigue" : this.s.enemigo.conducta });
    this.aviso = "¡Llegó el jefe!"; this.tAviso = this.t; this.e("jefe", this.jefe);
  }
  disparar(i, alcance, cad, frente) {
    const p = this.p; if (!i.accion || p.fuego > 0) return; p.fuego = cad; let m = null, dm = alcance;
    if (!frente) for (const e of this.enem) if (!e.muerto) { const d = hip(e.x - p.x, e.z - p.z); if (d < dm) { dm = d; m = e } }
    const a = frente ? Math.PI : m ? Math.atan2(m.x - p.x, m.z - p.z) : p.ry; if (m) p.ry = giraHacia(p.ry, a, 0.7);
    const vy = m ? acota((m.y + m.h * 0.5 - p.y - 0.8) / Math.max(0.15, dm / 20), -9, 9) : 0;
    this.balas.push({ x: p.x + Math.sin(a) * 0.5, y: p.y + 0.8, z: p.z + Math.cos(a) * 0.5, vx: Math.sin(a) * 20, vy, vz: Math.cos(a) * 20, t: frente ? 1.7 : 0.95, de: 0 }); this.e("tiro");
  }
  moverBalas() {
    const p = this.p;
    for (const b of this.balas) {
      b.t -= DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
      if (b.de) { if (hip(b.x - p.x, b.z - p.z) < 0.55 && b.y > p.y - 0.2 && b.y < p.y + p.h) { b.t = 0; this.danar(b.vx, b.vz) } }
      else for (const e of this.enem) if (!e.muerto && hip(b.x - e.x, b.z - e.z) < e.r + 0.3 && b.y > e.y - 0.3 && b.y < e.y + e.h + 0.4) { b.t = 0; this.pegar(e, 1); break }
      if (b.t > 0) for (const c of this.cil) if (b.y < c.h && hip(b.x - c.x, b.z - c.z) < c.r) b.t = 0;
    }
    if (this.balas.length) this.balas = this.balas.filter(b => b.t > 0);
    if (this.enem.some(e => e.muerto)) this.enem = this.enem.filter(e => !e.muerto);
  }
  recoger() {
    const p = this.p, im = this.s.poder === "iman" ? 5.5 : 0;
    for (const c of this.coins) {
      if (c.ya) continue; const dx = p.x - c.x, dy = p.y + 0.7 - c.y, dz = p.z - c.z, d = hip(dx, dy, dz);
      if (im && d < im) { const v = 11 * DT / d; c.x += dx * v; c.y += dy * v; c.z += dz * v }
      if (hip(dx, dz) < 0.95 && Math.abs(dy) < 1.25) { c.ya = true; this.premios++; this.puntos += 10; this.e("premio", c); this.T.alRecoger?.(this, c) }
    }
  }
  guia() { return this.T.guia(this) }
  bot() { return this.T.bot(this) }
}

const lejosDe = (l, x, z, m) => l.every(o => hip(o.x - x, o.z - z) > m + (o.r || 0));
const REGLAS = {
  /* ---------- Aventura: recoger todo en un mapa abierto ---------- */
  explorar: {
    crear(S) {
      const R = S.R = 22 + Math.min(10, S.s.premios * 0.4), M = MUNDOS[S.s.mundo].deco, usados = [{ x: 0, z: 0, r: 3 }];
      for (let k = 0, n = 0; k < 400 && n < 34; k++) {
        const a = S.r() * 6.283, d = Math.sqrt(S.r()) * (R - 2), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!lejosDe(usados, x, z, 3)) continue;
        if (n % 6 === 0) { const w = S.rnd(2.8, 4), b = { x, z, y: S.rnd(0.95, 1.35), h: 3, w, d: S.rnd(2.8, 4), y0: 1 }; S.solidos.push(b); usados.push({ x, z, r: w * 0.7 }) }
        else { const m = M[n % M.length], e = S.rnd(0.85, 1.25), r = ({ flor: 0, alga: 0 })[m] ?? (GRANDE[m] || 0.45) * e; S.deco.push({ m, x, y: 0, z, e, ry: S.r() * 6.283 }); if (r) S.cil.push({ x, z, r, h: 3 }); usados.push({ x, z, r: r + 0.4 }) }
        n++;
      }
      const cajas = S.solidos.slice();
      for (let k = 0, n = 0; k < 900 && n < S.s.premios; k++) {
        const c = n < cajas.length && k < 40 ? cajas[n] : null, a = S.r() * 6.283, d = 4 + Math.sqrt(S.r()) * (R - 6), x = c ? c.x : Math.sin(a) * d, z = c ? c.z : Math.cos(a) * d;
        if (!c && (!lejosDe(usados, x, z, 0.8) || !lejosDe(S.coins, x, z, 2.4))) continue; S.coins.push({ x, y: (c ? c.y : 0) + 0.9, z }); n++;
      }
      for (let k = 0, n = 0; k < 500 && n < S.s.enemigos; k++) { const a = S.r() * 6.283, d = S.rnd(9, R - 2), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!lejosDe(S.cil, x, z, 1) || !lejosDe(cajas.map(c => ({ ...c, r: 2.4 })), x, z, 1)) continue; const g = S.s.enemigo.conducta === "patrulla" ? 7 : 2 * R; S.nuevoEnemigo(x, z, 0, g > 9 ? { x: 0, z: 0, w: g, d: g } : { x, z, w: g, d: g }); n++ }
      S.meta = null; S.total = S.coins.length;
    },
    paso(S, i) {
      const p = S.p; S.andar(i); S.saltar(i); S.fisica(0); if (S.s.poder === "disparo") S.disparar(i, 13, 0.32);
      const d = hip(p.x, p.z); if (d > S.R) { p.x *= S.R / d; p.z *= S.R / d }
      for (const e of S.enem) { S.moverEnemigo(e); for (const c of S.solidos) { const ax = c.w / 2 + e.r, az = c.d / 2 + e.r, dx = e.x - c.x, dz = e.z - c.z; if (Math.abs(dx) < ax && Math.abs(dz) < az) ax - Math.abs(dx) < az - Math.abs(dz) ? e.x = c.x + signo(dx || 1) * ax : e.z = c.z + signo(dz || 1) * az } }
      if (S.premios >= S.total && !S.lista) {
        S.lista = true; const lejos = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ x: Math.sin(k * 0.785) * (S.R - 4), z: Math.cos(k * 0.785) * (S.R - 4) })).filter(q => lejosDe(S.cil, q.x, q.z, 2) && lejosDe(S.solidos.map(c => ({ ...c, r: 3 })), q.x, q.z, 1.5)).sort((a, b) => hip(b.x - p.x, b.z - p.z) - hip(a.x - p.x, a.z - p.z))[0] || { x: 0, z: 0 };
        if (S.s.jefe) S.nuevoJefe(lejos.x, lejos.z, 0, { x: 0, z: 0, w: 2 * S.R, d: 2 * S.R }); else { S.aviso = "¡Se abrió el portal!"; S.tAviso = S.t } S.salida = lejos;
      }
      if (S.lista && !S.jefe && !S.meta) S.meta = { ...S.salida, y: 0 };
      if (S.meta && hip(p.x - S.meta.x, p.z - S.meta.z) < 1.3 && p.y < 2) S.fin(true);
    },
    guia: S => S.meta || S.jefe || S.coins.filter(c => !c.ya).sort((a, b) => hip(a.x - S.p.x, a.z - S.p.z) - hip(b.x - S.p.x, b.z - S.p.z))[0],
    bot(S) {
      const p = S.p, m = S.guia(), out = { x: 0, y: 0, salto: false, accion: true, plan: "" }; if (!m) return out;
      let dx = m.x - p.x, dz = m.z - p.z, d = hip(dx, dz) || 1; out.plan = m === S.jefe ? "Le caigo encima al jefe" : m === S.meta ? "Voy al portal" : "Voy por el premio más cercano";
      if (m === S.jefe && (S.jefe.inv > 0 || p.inv > 0)) { dx = -dx; dz = -dz; out.plan = "Tomo distancia del jefe" }
      let vx = dx / d, vz = dz / d;
      for (const e of S.enem) { const ex = e.x - p.x, ez = e.z - p.z, q = hip(ex, ez) || 1; if (q < (e.jefe ? 4.2 : 2.7) && !(e.inv > 0)) { if (p.suelo && q < (e.jefe ? 4 : 2.5)) { out.salto = true; out.plan = "Salto sobre el enemigo" } if (!p.suelo) { vx = ex / q * Math.min(1, q); vz = ez / q * Math.min(1, q); out.salto = p.vy > 0 } } }
      for (const b of S.balas) if (b.de && hip(b.x - p.x, b.z - p.z) < 2.6) { if (p.suelo) out.salto = true; vx += b.vz * 0.12; vz -= b.vx * 0.12; out.plan = "Esquivo un disparo" }
      for (const c of S.cil) { const cx = c.x - p.x, cz = c.z - p.z, q = hip(cx, cz), al = (cx * vx + cz * vz) / (q || 1); if (q < c.r + 1.7 && al > 0.55) { const s = cx * vz - cz * vx > 0 ? 1 : -1; vx += -cz / q * -s * 1.2; vz += cx / q * -s * 1.2 } }
      for (const c of S.solidos) if (p.y < c.y - 0.3 && Math.abs(c.x - p.x) < c.w / 2 + 1.2 && Math.abs(c.z - p.z) < c.d / 2 + 1.2 && (c.x - p.x) * vx + (c.z - p.z) * vz > 0 && p.suelo) out.salto = true;
      if (!p.suelo && p.vy > 0) out.salto = true;
      S.b ||= { x: 0, z: 0, t: 0, g: 0 }; if (S.t - S.b.t > 1.2) { S.b.g = hip(p.x - S.b.x, p.z - S.b.z) < 1 ? S.t + 0.7 : 0; S.b.x = p.x; S.b.z = p.z; S.b.t = S.t } if (S.b.g > S.t) { [vx, vz] = [vz, -vx]; if (p.suelo) out.salto = true }
      const l = Math.max(1, hip(vx, vz)); out.x = vx / l; out.y = -vz / l; return out;
    },
  },

  /* ---------- Plataformas: saltar hasta la meta ---------- */
  plataformas: {
    crear(S) {
      const alc = S.vel * 2 * S.vs / G, alto = S.vs * S.vs / 2 / G, n = 13 + S.D * 4, k = 0.34 + S.D * 0.05; let a = { x: 0, y: 0, y0: 0, z: 0, w: 6, d: 6, h: 1.4, tipo: "normal", punto: true }; S.solidos.push(a);
      const con = new Set(); for (let i = 0; i < S.s.enemigos; i++) con.add(2 + Math.round((i + 0.5) * (n - 3) / Math.max(1, S.s.enemigos)));
      for (let i = 1; i <= n; i++) {
        const fin = i === n, cp = i % 6 === 0, u = S.r(), malo = con.has(i) && !fin && !cp; let tipo = fin || cp || malo || i < 3 ? "normal" : u < 0.1 + S.D * 0.045 ? "movil" : u < 0.1 + S.D * 0.09 ? "cae" : "normal";
        const w = fin ? (S.s.jefe ? 12 : 7) : malo ? 5.4 : cp ? 5 : S.rnd(2.9, 4.4) - S.D * 0.12, d = fin ? (S.s.jefe ? 12 : 7) : malo ? 4 : cp ? 4.4 : S.rnd(2.8, 4) - S.D * 0.1;
        const g = S.rnd(1.7, Math.max(2, alc * k)) * (tipo === "movil" || a.tipo === "movil" ? 0.72 : 1), dy = S.rnd(-0.9, Math.min(1.25, alto * 0.5)) * (fin ? 0.3 : 1), x = acota(a.x0 ?? a.x, -40, 40) + S.rnd(-1, 1) * Math.min(2.5, (a.w + w) * 0.36);
        const b = { x, x0: x, y: a.y0 + dy, y0: a.y0 + dy, z: a.z - a.d / 2 - g - d / 2, w, d, h: fin ? 2 : 1.1 + S.r() * 0.6, tipo, punto: cp || fin, amp: 1.5 + S.r() * 0.7, w1: 0.9 + S.D * 0.09, f1: S.r() * 6.28, i };
        S.solidos.push(b); if (malo) S.nuevoEnemigo(x, b.z, b.y, { x, z: b.z, w: w - 0.9, d: d - 0.9 }, { v: 1.5 + S.D * 0.22, eje: false, modo: S.s.enemigo.conducta === "salta" ? "salta" : S.s.enemigo.conducta }); a = b;
      }
      S.fin1 = a; S.meta = { x: a.x, y: a.y, z: a.z - a.d / 2 + 1.4 }; const pl = S.solidos.slice(1, -1), N = S.s.premios;
      for (let i = 0; i < N; i++) { const q = pl[Math.floor((i + 0.5) * pl.length / N)], m = i % 2; S.coins.push({ x: q.x + (m ? 0 : S.rnd(-0.8, 0.8)), y: q.y + (m ? 1.9 : 0.9), z: m ? q.z + q.d / 2 + 0.7 : q.z, pega: q.tipo === "movil" && !m ? q : null }) }
      S.p.cp = S.solidos[0]; S.p.idx = 0; S.minY = Math.min(...S.solidos.map(q => q.y)); S.total = N;
      const D = MUNDOS[S.s.mundo].deco; for (const q of S.solidos) if (q.w > 4.8 && q.i !== n) for (const s of [-1, 1]) if (S.r() < 0.6) S.deco.push({ m: D[Math.floor(S.r() * D.length)], x: q.x + s * (q.w / 2 - 0.45), y: q.y, z: q.z - q.d / 2 + 0.5, e: 0.55, ry: S.r() * 6 });
      for (let i = 0; i < 16; i++) { const z = S.r() * a.z, s = i % 2 ? 1 : -1; S.deco.push({ m: "isla", x: s * S.rnd(13, 28) + a.x * z / a.z, y: S.rnd(-7, 3) + a.y * z / a.z, z, e: S.rnd(1.2, 2.8), ry: S.r() * 6 }) }
    },
    paso(S, i) {
      const p = S.p; S.moverSolidos(); for (const c of S.coins) if (c.pega && !c.ya) c.x += c.pega.dx || 0;
      S.andar(i); S.saltar(i); S.fisica(); if (S.s.poder === "disparo") S.disparar(i, 12, 0.34); for (const e of S.enem) S.moverEnemigo(e);
      if (p.sobre) { p.idx = S.solidos.indexOf(p.sobre); if (p.sobre.punto && p.sobre !== p.cp && p.sobre.z < p.cp.z) { p.cp = p.sobre; S.e("punto"); S.puntos += 25; if (p.sobre !== S.fin1) { S.aviso = "Punto de control"; S.tAviso = S.t } } if (p.sobre === S.fin1 && S.s.jefe && !S.yaJefe) { S.yaJefe = true; S.nuevoJefe(S.fin1.x, S.fin1.z - 3, S.fin1.y, { x: S.fin1.x, z: S.fin1.z, w: 9, d: 9 }) } }
      const cerca = S.solidos[Math.max(0, p.idx)], piso = Math.min(cerca.y0, S.solidos[Math.min(S.solidos.length - 1, p.idx + 1)].y0) - 8;
      if (p.y < piso) { S.vidas--; S.e("caida"); if (S.vidas <= 0) return S.fin(false); const c = p.cp; Object.assign(p, { x: c.x, y: c.y + 0.3, z: c.z, vx: 0, vy: 0, vz: 0, inv: 1.5, sobre: null, idx: S.solidos.indexOf(c) }) }
      if ((!S.s.jefe || (S.yaJefe && !S.jefe)) && hip(p.x - S.meta.x, p.z - S.meta.z) < 1.4 && Math.abs(p.y - S.meta.y) < 2) S.fin(true);
    },
    guia: S => (S.jefe ? S.jefe : S.meta),
    bot(S) {
      const p = S.p, o = { x: 0, y: 0, salto: false, accion: true, plan: "Avanzo a la siguiente plataforma" }, A = S.solidos[Math.max(0, p.idx)], B = S.solidos[Math.min(S.solidos.length - 1, p.idx + 1)], fin = A === S.fin1;
      const ir = (x, z, f = 1.2) => { const dx = x - p.x, dz = z - p.z, d = hip(dx, dz); o.x = acota(dx * f, -1, 1); o.y = acota(-dz * f, -1, 1); return d };
      if (fin) {
        if (S.jefe) { const e = S.jefe, d = hip(e.x - p.x, e.z - p.z); if (e.inv > 0 || p.inv > 0.2) { ir(A.x + (p.x - e.x) * 2, A.z + (p.z - e.z) * 2); o.x = acota(o.x, -0.8, 0.8); if (Math.abs(p.x - A.x) > A.w / 2 - 1.4) o.x = -signo(p.x - A.x); if (Math.abs(p.z - A.z) > A.d / 2 - 1.4) o.y = signo(p.z - A.z); o.plan = "Tomo distancia del jefe" } else { ir(e.x, e.z); o.salto = p.suelo ? d < 4 : p.vy > 0; o.plan = "Le caigo encima al jefe" } } else { ir(S.meta.x, S.meta.z); o.plan = "¡La meta!" }
        return o;
      }
      const vuelo = 0.62, bx = B.tipo === "movil" ? B.x0 + Math.sin((S.t + (p.suelo ? vuelo : 0.12)) * B.w1 + B.f1) * B.amp : B.x, borde = A.z - A.d / 2;
      if (p.suelo) {
        const e = S.enem.find(q => q.zona.z === A.z && Math.abs(q.z - p.z) < 3.4); const tx = acota(bx, A.x - A.w / 2 + 0.35, A.x + A.w / 2 - 0.35);
        if (e && Math.abs(e.x - p.x) < 2.3 && e.z < p.z + 1) { ir(e.x, e.z); o.salto = hip(e.x - p.x, e.z - p.z) < 2.4; o.plan = "Salto sobre el enemigo"; return o }
        const listo = Math.abs(bx - p.x) < B.w / 2 + 0.7 || Math.abs(tx - p.x) < 0.35; ir(tx, listo ? borde - 1 : borde + 0.7, 1.5);
        if (listo && Math.abs(bx - tx) > B.w / 2 + 2.2) { ir(tx, borde + 0.6); o.plan = "Espero a que llegue la plataforma" }
        else if (p.z < borde + 0.42 + Math.max(0, -p.vz) * 0.03) { o.salto = true; o.plan = "¡Salto!" } if (A.tipo === "cae") o.plan = "Rápido, que se cae";
      } else { const e = S.enem.find(q => q.zona.z === B.z); ir(e && Math.abs(e.x - bx) < 1.3 ? e.x : bx, B.z + B.d * 0.12, 1.3); const falta = p.z - (B.z + B.d / 2); o.salto = p.vy > 0 && (falta > 0.4 || p.y < B.y + 0.6); if (S.s.poder === "doble_salto" && p.vy < -2 && p.y < B.y + 0.7 && falta > 0.2 && p.saltos < 1) o.salto = p.soltado; o.plan = "Apunto al centro de la plataforma" }
      return o;
    },
  },

  /* ---------- Carrera sin freno: tres carriles ---------- */
  corredor: {
    crear(S) {
      const v = S.v0 = 8.6 + S.s.velocidad * 0.85, paso = Math.max(9.5, 15.5 - S.D * 1.1), n = 26 + S.D * 4; S.largo = 24 + n * paso + 18; S.filas = []; let libre = 1;
      for (let i = 0; i < n; i++) {
        const z = -24 - i * paso, f = { z, c: [0, 0, 0] }, u = S.r(); libre = acota(libre + Math.floor(S.r() * 3) - 1, 0, 2);
        for (let c = 0; c < 3; c++) if (c !== libre && S.r() < 0.42 + S.D * 0.08) f.c[c] = S.r() < 0.45 ? 1 : 2; if (S.r() < 0.12 + S.D * 0.03) f.c[libre] = 1; if (u < 0.1 && i > 2) f.c = [1, 1, 1]; S.filas.push(f);
        f.c.forEach((q, c) => { if (q) S.solidosR(f, c, q) }); if (i * S.s.premios % n < S.s.premios) for (let q = 0; q < 1; q++) S.coins.push({ x: (libre - 1) * 2.5, y: f.c[libre] === 1 ? 2.1 : 0.9, z: z + (f.c[libre] ? 0 : -paso * 0.4) });
      }
      for (let i = 0; i < S.s.enemigos; i++) { const k = 3 + Math.floor((i + 0.5) * (n - 4) / S.s.enemigos), z = S.filas[k].z - paso / 2, c = Math.floor(S.r() * 3); S.nuevoEnemigo((c - 1) * 2.5, z, 0, { x: (c - 1) * 2.5, z, w: 0, d: 99 }, { carril: c, viene: true, ry: 0 }) }
      S.meta = { x: 0, y: 0, z: -S.largo }; S.p.carril = 1; S.total = S.coins.length; S.p.libre = true; const D = MUNDOS[S.s.mundo].deco; for (let z = 6; z > -S.largo - 40; z -= 5.5) for (const s of [-1, 1]) S.deco.push({ m: D[Math.floor(S.r() * D.length)], x: s * S.rnd(7, 13), y: 0, z: z + S.rnd(-2, 2), e: S.rnd(0.9, 1.5), ry: S.r() * 6 });
    },
    paso(S, i) {
      const p = S.p, prog = acota(-p.z / S.largo, 0, 1); if (Math.abs(i.x) > 0.5) { if (p.libre) { p.carril = acota(p.carril + signo(i.x), 0, 2); p.libre = false; S.e("cambio") } } else p.libre = true;
      const v = S.v0 * (1 + prog * 0.35) * (p.turbo > 0 ? 1.4 : 1) * (p.inv > 1.1 ? 0.55 : 1); p.vz = -v; const tx = (p.carril - 1) * 2.5; p.vx = (tx - p.x) * 11; p.ry = Math.PI - acota(p.vx * 0.05, -0.5, 0.5); S.saltar(i); S.fisica(0); if (S.s.poder === "disparo") S.disparar(i, 22, 0.34);
      for (const o of S.obst || []) if (Math.abs(o.z - p.z) < 0.75 && Math.abs(o.x - p.x) < 1.15 && p.y < o.alto - 0.15 && !o.dio) { o.dio = true; S.danar(0, 0) }
      for (const e of S.enem) { if (e.z < p.z - 34) continue; e.t = (e.t || 0) + DT; e.mov = 3; e.z += (1.2 + S.D * 0.5) * DT; if (e.modo === "salta") e.y = Math.abs(Math.sin(e.t * 3)) * 1.1; else if (e.modo === "persigue" && p.z - e.z > 9 && p.z - e.z < 20) e.x += (((p.carril - 1) * 2.5) - e.x) * 1.4 * DT; if (Math.abs(e.z - p.z) < 0.85 && Math.abs(e.x - p.x) < 1) { if (p.y > e.y + e.h * 0.42 && p.vy < 1) { S.pegar(e, 9); p.vy = 9.2; p.rebote = true } else S.danar(0, 0) } if (e.z > p.z + 8) e.muerto = true }
      if (p.z < S.meta.z) S.fin(true);
    },
    guia: () => null,
    bot(S) {
      const p = S.p, o = { x: 0, y: 0, salto: false, accion: true, plan: "Carril libre" }, v = -p.vz || 10, mira = v * 1.35; const mal = [0, 0, 0], bajo = [99, 99, 99];
      for (const q of S.obst || []) { const d = p.z - q.z; if (d > -0.6 && d < mira) { const c = Math.round(q.x / 2.5) + 1; mal[c] += q.alto > 1.5 ? 10 : 1; if (q.alto < 1.5) bajo[c] = Math.min(bajo[c], d) } } for (const e of S.enem) { const d = p.z - e.z; if (d > -0.6 && d < mira) { const c = acota(Math.round(e.x / 2.5) + 1, 0, 2); mal[c] += 2; bajo[c] = Math.min(bajo[c], d) } }
      const c = p.carril, op = [c, c - 1, c + 1, c - 2, c + 2].filter(k => k >= 0 && k < 3).sort((a, b) => mal[a] + Math.abs(a - c) * 0.3 - mal[b] - Math.abs(b - c) * 0.3)[0];
      if (op !== c && mal[c] > mal[op]) { o.x = p.libre ? signo(op - c) : 0; o.plan = "Cambio de carril" } if (bajo[c] < v * 0.3 && p.suelo) { o.salto = true; o.plan = "Salto el obstáculo" } else if (!p.suelo && p.vy > 0) o.salto = true; return o;
    },
  },

  /* ---------- Batalla: tres oleadas ---------- */
  arena: {
    crear(S) {
      const R = S.R = 16, D = MUNDOS[S.s.mundo].deco; for (let k = 0, n = 0; k < 200 && n < 7; k++) { const a = S.r() * 6.283, d = S.rnd(5, R - 3), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!lejosDe(S.cil, x, z, 4.5)) continue; const m = D[n % D.length], e = S.rnd(0.8, 1.05); S.deco.push({ m, x, y: 0, z, e, ry: S.r() * 6 }); S.cil.push({ x, z, r: (GRANDE[m] || 0.45) * e, h: 3 }); n++ }
      S.ola = 0; S.olas = 3; S.cola = 0; S.sig = 1; S.p.h = 1.5;
    },
    paso(S, i) {
      const p = S.p; S.andar(i); S.saltar(i); S.fisica(0); S.disparar(i, 15, S.s.poder === "disparo" ? 0.17 : 0.27); const d = hip(p.x, p.z); if (d > S.R) { p.x *= S.R / d; p.z *= S.R / d }
      if (!S.enem.length && !S.cola && S.sig <= 0) { if (S.ola >= S.olas) return S.fin(true); S.sig = 1.6 } if (S.sig > 0) { S.sig -= DT; if (S.sig <= 0) { S.ola++; S.cola = Math.round((3 + S.s.enemigos * 0.55) * (0.65 + S.ola * 0.35)); S.cada = 0; S.aviso = S.ola === S.olas ? "Última oleada" : `Oleada ${S.ola} de ${S.olas}`; S.tAviso = S.t; S.e("ola"); if (S.ola === S.olas && S.s.jefe) { S.cola = Math.ceil(S.cola / 2); S.nuevoJefe(0, -S.R + 2, 0, { x: 0, z: 0, w: 2 * S.R, d: 2 * S.R }) } } }
      if (S.cola) { S.cada -= DT; if (S.cada <= 0) { S.cada = Math.max(0.35, 1.05 - S.D * 0.12); let a, k = 0; do a = S.r() * 6.283; while (hip(Math.sin(a) * S.R - p.x, Math.cos(a) * S.R - p.z) < 9 && k++ < 12); const v = S.D >= 4 ? 2 : 1; S.nuevoEnemigo(Math.sin(a) * S.R, Math.cos(a) * S.R, 0, { x: 0, z: 0, w: 2 * S.R, d: 2 * S.R }, { modo: S.s.enemigo.conducta === "patrulla" ? "persigue" : S.s.enemigo.conducta, vista: 60, v: 1.8 + S.D * 0.42 + S.ola * 0.25, vida: v, max: v }); S.cola-- } }
      const E = S.enem; for (const e of E) { S.moverEnemigo(e); for (const o of E) if (o !== e) { const dx = e.x - o.x, dz = e.z - o.z, q = hip(dx, dz), m = e.r + o.r; if (q < m && q > 1e-4) { const k = (m - q) * 0.25 / q; e.x += dx * k; e.z += dz * k } } } S.coins = S.coins.filter(c => !c.ya && S.t - c.t < 12);
      for (const v of S.ev) if (v.e === "mata" && !v.v) { v.v = 1; if (S.r() < 0.12 + S.s.premios * 0.012) S.coins.push({ x: v.x, y: 0.9, z: v.z, t: S.t, vida: S.vidas < S.s.vidas && S.r() < 0.35 }) }
    },
    alRecoger(S, c) { if (c.vida) { S.vidas = Math.min(9, S.vidas + 1); S.e("vida") } },
    guia: S => S.jefe,
    bot(S) {
      const p = S.p, o = { x: 0, y: 0, salto: false, accion: true, plan: "Disparo y mantengo distancia" }; let vx = -p.x * 0.05, vz = -p.z * 0.05, c = 99;
      for (const e of S.enem) { const dx = p.x - e.x, dz = p.z - e.z, d = hip(dx, dz) || 1, R = e.jefe ? 9 : 6.5; c = Math.min(c, d); if (d < R) { const f = (R - d) / R * (e.jefe ? 2.2 : 1.6); vx += dx / d * f + dz / d * f * 0.75; vz += dz / d * f - dx / d * f * 0.75 } } for (const b of S.balas) if (b.de) { const dx = p.x - b.x, dz = p.z - b.z, d = hip(dx, dz); if (d < 4) { const s = dx * b.vz - dz * b.vx > 0 ? 1 : -1; vx += b.vz * 0.16 * s; vz -= b.vx * 0.16 * s; o.plan = "Esquivo un disparo" } }
      for (const q of S.cil) { const dx = p.x - q.x, dz = p.z - q.z, d = hip(dx, dz); if (d < q.r + 1.6) { vx += dx / d; vz += dz / d } } const b = S.coins.find(q => !q.ya); if (b && c > 4) { const dx = b.x - p.x, dz = b.z - p.z, d = hip(dx, dz) || 1; vx += dx / d * 0.7; vz += dz / d * 0.7; o.plan = "Aprovecho para recoger un premio" }
      const R = hip(p.x, p.z); if (R > S.R - 3) { vx -= p.x / R * 1.6; vz -= p.z / R * 1.6 } if (c < 1.9 && p.suelo) { o.salto = true; o.plan = "Salto para escapar" } const l = Math.max(1, hip(vx, vz)); o.x = vx / l; o.y = -vz / l; return o;
    },
  },

  /* ---------- Vuelo y disparos ---------- */
  nave: {
    crear(S) { S.ola = 0; S.olas = 4 + Math.ceil(S.D / 2); S.sig = 1.2; S.cola = []; S.p.y = 0; S.p.h = 1; S.p.r = 0.45; S.tot = 0; const D = MUNDOS[S.s.mundo].deco; for (let i = 0; i < 40; i++) S.deco.push({ m: D[Math.floor(S.r() * D.length)], x: S.rnd(-32, 32), y: -11, z: S.rnd(-70, 14), e: S.rnd(1.4, 3), ry: S.r() * 6, corre: true }) },
    paso(S, i) {
      const p = S.p, l = Math.max(1, hip(i.x, i.y)), v = S.vel * 1.25 * (p.turbo > 0 ? 1.5 : 1); p.vx += (i.x / l * v - p.vx) * 0.16; p.vz += (-i.y / l * v - p.vz) * 0.16; p.x = acota(p.x + p.vx * DT, -8.5, 8.5); p.z = acota(p.z + p.vz * DT, -9, 4); p.ry = Math.PI; p.rz = acota(p.vx * 0.06, -0.6, 0.6); S.disparar({ accion: i.accion || i.salto }, 0, S.s.poder === "disparo" ? 0.13 : 0.2, true);
      for (const d of S.deco) { d.z += 9 * DT; if (d.z > 16) d.z -= 86 }
      if (!S.enem.length && !S.cola.length && S.sig <= 0) { if (S.ola >= S.olas) return S.fin(true); S.sig = 1 } if (S.sig > 0) { S.sig -= DT; if (S.sig <= 0) { S.ola++; const n = Math.round(3 + S.s.enemigos * 0.45 + S.ola * 0.4), f = Math.floor(S.r() * 4); if (S.ola === S.olas && S.s.jefe) { S.nuevoJefe(0, -20, 0, { x: 0, z: -12, w: 14, d: 4 }); S.jefe.vida = S.jefe.max = 14 + S.D * 5 } else { S.aviso = `Escuadrón ${S.ola} de ${S.olas}`; S.tAviso = S.t; for (let k = 0; k < n; k++) S.cola.push({ t: S.t + k * [0.5, 0.42, 0.62, 0.36][f], f, k, n, x: [(k / Math.max(1, n - 1) - 0.5) * 13, k % 2 ? 6 : -6, S.rnd(-7, 7), 0][f] }) } } }
      S.cola = S.cola.filter(q => { if (S.t < q.t) return true; S.nuevoEnemigo(q.x, -30, 0, { x: 0, z: 0, w: 99, d: 99 }, { x0: q.x, f: q.f, k: q.k, h: 1, r: 0.6, ry: 0, prox: S.t + 1 + S.r() * 2, vida: S.D >= 4 ? 2 : 1, max: 2 }); return false });
      for (const e of S.enem) {
        e.t = (e.t || 0) + DT; e.mov = 4; if (e.inv > 0) e.inv -= DT; if (e.jefe) { e.z += (-13 - e.z) * 0.02; e.x = Math.sin(e.t * 0.8) * 6; if (e.t > e.prox) { e.prox = e.t + 1.9 - S.D * 0.14; for (let k = -2; k <= 2; k++) { const a = Math.atan2(p.x - e.x, p.z - e.z) + k * 0.3; S.balas.push({ x: e.x, y: 0.5, z: e.z, vx: Math.sin(a) * 7, vy: 0, vz: Math.cos(a) * 7, t: 5, de: 1 }) } S.e("tiroE", e) } }
        else { const w = 5 + S.D * 0.7; e.z += w * DT; e.x = e.x0 + (e.f === 3 ? Math.sin(e.z * 0.22) * 6.5 : e.f === 1 ? -signo(e.x0) * Math.max(0, (e.z + 24) * 0.42) : e.f === 2 ? Math.sin(e.z * 0.35 + e.k) * 1.6 : 0); if (e.f === 1) e.x = acota(e.x, -8, 8); if (S.s.enemigo.conducta === "persigue" && e.z > -16) e.x0 += acota(p.x - e.x, -1, 1) * 1.7 * DT; if (S.t > e.prox && e.z < p.z - 5) { e.prox = S.t + 4.2 - S.D * 0.4; if (S.s.enemigo.conducta === "dispara" || S.r() < 0.12 + S.D * 0.07) { const a = Math.atan2(p.x - e.x, p.z - e.z); S.balas.push({ x: e.x, y: 0.5, z: e.z, vx: Math.sin(a) * 7.5, vy: 0, vz: Math.cos(a) * 7.5 + 2, t: 5, de: 1 }) } } if (e.z > 9) e.muerto = true }
        if (hip(e.x - p.x, e.z - p.z) < e.r + p.r) { S.danar(0, 0); if (!e.jefe) S.pegar(e, 9) }
      }
      if (S.t > (S.pm || 2) && S.premios + S.coins.filter(c => !c.ya).length < S.s.premios) { S.pm = S.t + 2.4; S.coins.push({ x: S.rnd(-7, 7), y: 0.7, z: -28 }) } for (const c of S.coins) c.z += 5 * DT; S.coins = S.coins.filter(c => !c.ya && c.z < 8);
    },
    guia: () => null,
    bot(S) {
      const p = S.p, o = { x: 0, y: 0, salto: false, accion: true, plan: "Apunto al más cercano" }; const e = S.enem.filter(q => q.z < p.z - 1.5).sort((a, b) => b.z - a.z || Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; let vx = e ? acota((e.x - p.x) * 0.7, -1, 1) : -p.x * 0.2, vz = (2.5 - p.z) * 0.3; const c = S.coins.find(q => !q.ya && Math.abs(q.z - p.z) < 6); if (c && !e) { vx = acota(c.x - p.x, -1, 1); o.plan = "Recojo un premio" }
      for (const b of [...S.balas.filter(q => q.de), ...S.enem.filter(q => !q.jefe)]) { const bz = b.vz ?? 6, t = (p.z - b.z) / Math.max(1, bz); if (t > -0.1 && t < 0.75) { const x = b.x + (b.vx || 0) * t - p.x, m = b.de ? 1.15 : 1.5; if (Math.abs(x) < m) { vx += (x > 0 ? -1 : 1) * (1 - t) * 3 * (Math.abs(p.x) > 7.6 && signo(-x) === signo(p.x) ? -1 : 1); o.plan = "Esquivo" } } } const l = Math.max(1, hip(vx, vz)); o.x = vx / l; o.y = -vz / l; return o;
    },
  },

  /* ---------- Carreras en pista ---------- */
  carrera: {
    crear(S) {
      const N = S.N = 180, a1 = S.rnd(4, 8), a2 = S.rnd(2, 4.5), f1 = S.r() * 6.28, f2 = S.r() * 6.28; S.ancho = 8.4 - S.D * 0.25; S.pista = [];
      for (let i = 0; i < N; i++) { const a = -i / N * 6.2832, r = 38 + a1 * Math.sin(2 * a + f1) + a2 * Math.sin(3 * a + f2); S.pista.push({ x: Math.sin(a) * r, z: Math.cos(a) * r }) } for (let i = 0; i < N; i++) { const a = S.pista[(i + N - 1) % N], b = S.pista[(i + 1) % N], l = hip(b.x - a.x, b.z - a.z); S.pista[i].tx = (b.x - a.x) / l; S.pista[i].tz = (b.z - a.z) / l }
      S.vmax = 14.5 + S.s.velocidad * 1.3; S.vueltas = vueltas(S.s); const n = acota(S.s.enemigos, 3, 7), sale = k => { const q = S.pista[(N - 3 - Math.floor(k / 2) * 3 + N) % N], s = k % 2 ? 1.7 : -1.7; return { x: q.x - q.tz * s, z: q.z + q.tx * s, i: N - 3 - Math.floor(k / 2) * 3, s, q } };
      for (let k = 0; k < n; k++) { const q = sale(k); S.nuevoEnemigo(q.x, q.z, 0, null, { rival: true, u: q.i - N, lat: q.s, v: 0, vt: S.vmax * (0.8 + S.D * 0.028 + S.r() * 0.055), ry: Math.atan2(q.q.tx, q.q.tz), r: 0.85, h: 1, f: S.r() * 6 }) }
      const q = sale(n); Object.assign(S.p, { x: q.x, z: q.z, ry: Math.atan2(q.q.tx, q.q.tz), v: 0, u: q.i - N, r: 0.85, h: 1 }); S.cuenta = 3; S.pos = n + 1;
      for (let k = 0; k < S.s.premios; k++) { const q = S.pista[Math.floor((k + 0.7) * N / S.s.premios) % N], l = S.rnd(-0.32, 0.32) * S.ancho; S.coins.push({ x: q.x - q.tz * l, y: 0.75, z: q.z + q.tx * l }) } const D = MUNDOS[S.s.mundo].deco;
      for (let k = 0; k < 90; k++) { const x = S.rnd(-66, 66), z = S.rnd(-66, 66); if (S.pista.every(q => hip(q.x - x, q.z - z) > S.ancho * 0.5 + 3.4)) S.deco.push({ m: D[k % D.length], x, y: 0, z, e: S.rnd(1, 1.7), ry: S.r() * 6 }) }
    },
    paso(S, i) {
      const p = S.p, N = S.N; if (S.cuenta > 0) { S.cuenta -= DT; if (S.cuenta <= 0) { S.aviso = "¡Ya!"; S.tAviso = S.t; S.e("ola") } return }
      const cerca = (u, x, z) => { let m = 1e9, k = u; for (let d = -4; d <= 8; d++) { const q = S.pista[((Math.floor(u) + d) % N + N) % N], e = hip(q.x - x, q.z - z); if (e < m) { m = e; k = Math.floor(u) + d } } return [k, m] };
      const [u, d] = cerca(p.u, p.x, p.z); p.u = u; const fuera = d > S.ancho / 2 + 0.3, tope = S.vmax * (fuera ? 0.5 : 1) * (p.turbo > 0 ? 1.32 : 1) * (i.y < -0.4 ? 0.35 : 1); p.fuera = fuera; p.v += (tope - p.v) * DT * (tope < p.v ? 2.6 : 0.95); p.ry -= i.x * 2.35 * Math.min(1, p.v / 9) * DT; p.gx = (p.gx || 0) + (i.x - (p.gx || 0)) * 0.12; p.rz = -p.gx * 0.09; p.x += Math.sin(p.ry) * p.v * DT; p.z += Math.cos(p.ry) * p.v * DT;
      if (d > S.ancho * 1.35) { const q = S.pista[((u % N) + N) % N], k = (d - S.ancho * 1.35) / d; p.x += (q.x - p.x) * k; p.z += (q.z - p.z) * k; p.v *= 0.97 }
      for (const e of S.enem) { e.t = (e.t || 0) + DT; const q = S.pista[((Math.floor(e.u) % N) + N) % N], w = S.pista[((Math.floor(e.u) + 1) % N + N) % N], f = e.u - Math.floor(e.u), dif = p.u - e.u; e.v += (e.vt * (1 + acota(dif * 0.0016, -0.07, 0.07)) * (1 + Math.sin(e.t * 0.6 + e.f) * 0.05) - e.v) * DT * 0.9; e.u += e.v * DT / (hip(w.x - q.x, w.z - q.z) || 1); const l = e.lat + Math.sin(e.t * 0.5 + e.f) * 0.9; e.x = q.x + (w.x - q.x) * f - q.tz * l; e.z = q.z + (w.z - q.z) * f + q.tx * l; e.ry = giraHacia(e.ry, Math.atan2(q.tx, q.tz), 0.15); e.mov = e.v; const dx = p.x - e.x, dz = p.z - e.z, g = hip(dx, dz); if (g < 1.6 && g > 1e-4) { p.x += dx / g * (1.6 - g); p.z += dz / g * (1.6 - g); if (p.inv <= 0) { p.v *= 0.86; p.inv = 0.5; S.e("choque") } } if (e.u >= S.vueltas * N && !e.llego) { e.llego = true; S.llegaron = (S.llegaron || 0) + 1 } }
      S.pos = 1 + S.enem.filter(e => e.u > p.u).length; const v = acota(Math.floor(p.u / N) + 1, 1, S.vueltas); if (v > (S.vuelta || 1)) { S.vuelta = v; S.aviso = v === S.vueltas ? "Última vuelta" : `Vuelta ${v}`; S.tAviso = S.t; S.e("punto") } S.vuelta ||= 1;
      if (p.u >= S.vueltas * N) { S.pos = 1 + (S.llegaron || 0); S.puntos += Math.max(0, 600 - S.pos * 100); S.fin(S.pos === 1, S.pos === 1 ? "" : `Llegaste en el puesto ${S.pos}.`) }
    },
    alRecoger(S) { S.p.turbo = Math.max(S.p.turbo, 0.75); if (S.coins.every(c => c.ya)) S.coins.forEach(c => c.ya = false) },
    guia: () => null,
    bot(S) {
      const p = S.p, o = { x: 0, y: 1, salto: false, accion: true, plan: "Busco la mejor línea" }, N = S.N, k = 4 + Math.round(p.v * 0.3), q = S.pista[((p.u + k) % N + N) % N]; let tx = q.x, tz = q.z; const c = S.coins.filter(m => !m.ya && hip(m.x - p.x, m.z - p.z) < 11 && (m.x - p.x) * Math.sin(p.ry) + (m.z - p.z) * Math.cos(p.ry) > 3)[0]; if (c) { tx = c.x; tz = c.z; o.plan = "Voy por el turbo" }
      let a = Math.atan2(tx - p.x, tz - p.z) - p.ry; while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; o.x = acota(-a * 3, -1, 1); if (Math.abs(a) > 0.9) o.y = -1; return o;
    },
  },
};
Sim.prototype.solidosR = function (f, c, q) { (this.obst ||= []).push({ x: (c - 1) * 2.5, z: f.z, alto: q === 1 ? 0.95 : 2.4, ry: this.r() * 0.5 - 0.25 }) };
const GRANDE = { edificio: 1.5, edificio2: 1.5, torre: 0.75, roca: 0.75, rocalava: 0.8, cristal: 0.6, paleta: 0.35, cupcake: 0.8, coral: 0.6, lapida: 0.5, planeta: 1, pino: 0.4, arbol: 0.4 };

/** Juega solo, sin dibujar y a toda velocidad, para saber si el juego se puede ganar. */
export function probar(spec, maxSeg = 240) {
  const S = new Sim(spec); let n = maxSeg * 60;
  while (n-- && S.estado === "jugando") { S.paso(S.bot()); S.ev.length = 0 }
  return { gano: S.estado === "gano", tiempo: Math.round(S.t), vidas: S.vidas, avance: S.premios };
}
/**
 * Prueba el juego hasta 3 veces y, si el jugador automático no lo gana, lo suaviza y vuelve a probar.
 * avisar(texto) cuenta lo que va pasando. Descansa entre pruebas para no congelar la página.
 */
export async function ajustar(spec, avisar = () => { }, descanso = () => new Promise(r => setTimeout(r))) {
  let s = spec;
  for (let v = 0; v < 6; v++) {
    await descanso(); const r = probar(s);
    if (r.gano) { avisar(`El jugador automático lo ganó en ${r.tiempo} s${s.tipo === "carrera" ? "" : ` y le quedaron ${r.vidas} de ${s.vidas} vidas`}`, true); return { juego: s, prueba: r, cambios: v } }
    const n = { ...s, enemigo: { ...s.enemigo } };
    if (v % 2 === 0) { n.enemigos = Math.max(["arena", "nave", "carrera"].includes(s.tipo) ? 3 : 0, s.enemigos - 2); n.dificultad = Math.max(1, s.dificultad - 1); avisar("Era demasiado difícil: bajo la dificultad y vuelvo a probar") }
    else { n.semilla = s.semilla % 999000 + 101; n.vidas = Math.min(9, s.vidas + 1); if (s.enemigo.conducta === "dispara") n.enemigo.conducta = "patrulla"; avisar("Rehago el nivel y vuelvo a probar") }
    s = n;
  }
  return { juego: s, prueba: probar(s), cambios: 6 };
}

/* ==================== 3. Dibujar el juego ==================== */
const pz = (f, p, t, c, o) => ({ f, p, t, c, ...o });
// Adornos que no son «diseños» de la biblioteca.
const ADORNOS = {
  edificio: () => [pz("caja", [0, 2.4, 0], [2.6, 4.8, 2.6], "#c96f4a", { bisel: 0.02 }), pz("caja", [0, 4.86, 0], [2.8, 0.2, 2.8], "#8f4a30"), ...[1, 2.1, 3.2, 4.2].flatMap(y => [-0.75, 0, 0.75].flatMap(x => [pz("caja", [x, y, 1.31], [0.46, 0.6, 0.04], "#ffe7a3", { brillo: (y * 7 + x * 3) % 2 > 0.9 }), pz("caja", [1.31, y, x], [0.04, 0.6, 0.46], "#9fd6f2")]))],
  edificio2: () => [pz("caja", [0, 3.4, 0], [2.4, 6.8, 2.4], "#5d7f9e", { bisel: 0.02 }), ...[0.9, 1.9, 2.9, 3.9, 4.9, 5.9].flatMap(y => [pz("caja", [0, y, 1.21], [2, 0.5, 0.04], "#bfe6ff"), pz("caja", [1.21, y, 0], [0.04, 0.5, 2], "#a9d6f2")]), pz("cilindro", [0, 7.4, 0], [0.08, 1.2, 0.08], "#c9d0d8")],
  planeta: () => [pz("esfera", [0, 1.4, 0], [1.9, 1.9, 1.9], "#e08a5b"), pz("anillo", [0, 1.4, 0], [3.3, 0.12, 3.3], "#f3d6a0", { r: [18, 0, 12] })],
  coral: () => [pz("capsula", [0, 0.8, 0], [0.34, 1.6, 0.34], "#ff6f7d"), pz("capsula", [0.42, 0.86, 0], [0.26, 1.1, 0.26], "#ff8f7a", { r: [0, 0, -26] }), pz("capsula", [-0.4, 0.7, 0.1], [0.26, 1, 0.26], "#ff5a86", { r: [0, 0, 28] }), pz("capsula", [0, 0.6, 0.38], [0.22, 0.8, 0.22], "#ffa27d", { r: [30, 0, 0] })],
  alga: () => [-0.3, 0, 0.3].map((x, i) => pz("suave", [x, 0.8 + i * 0.14, 0], [0.16, 1.7 + i * 0.3, 0.08], i % 2 ? "#2fae7a" : "#43c98e", { r: [0, i * 40, x * 26], blando: 0.8 })),
  rocalava: () => [pz("suave", [0, 0.44, 0], [1.4, 1, 1.2], "#3b2f33", { blando: 0.6, d: 0.35 }), pz("suave", [0.1, 0.42, 0.06], [1.24, 0.34, 1.22], "#ff6a1f", { brillo: true, blando: 0.6, d: 0.35, r: [0, 10, 12] })],
  paleta: () => [pz("cilindro", [0, 0.9, 0], [0.12, 1.8, 0.12], "#fff7fb"), pz("cilindro", [0, 2.1, 0], [1.5, 0.3, 1.5], "#ff5fa2", { r: [90, 0, 0] }), pz("anillo", [0, 2.1, 0.06], [1.05, 0.3, 1.05], "#fff0f6", { r: [90, 0, 0] }), pz("esfera", [0, 2.1, 0.14], [0.34, 0.34, 0.16], "#fff0f6")],
  baston: () => [0, 1, 2, 3, 4].map(i => pz("cilindro", [0, 0.18 + i * 0.34, 0], [0.24, 0.35, 0.24], i % 2 ? "#ffffff" : "#e5383b")).concat([pz("esfera", [0.06, 1.84, 0], [0.26, 0.3, 0.26], "#ffffff"), pz("esfera", [0.24, 1.98, 0], [0.3, 0.26, 0.26], "#e5383b"), pz("esfera", [0.44, 1.88, 0], [0.26, 0.28, 0.26], "#ffffff")]),
  cupcake: () => [pz("cilindro", [0, 0.42, 0], [1.1, 0.84, 1.1], "#b06b3b", { r: [180, 0, 0], punta: 0.78 }), pz("suave", [0, 1.02, 0], [1.4, 0.56, 1.4], "#ffa9cf", { blando: 0.9 }), pz("suave", [0, 1.36, 0], [0.96, 0.5, 0.96], "#ffc0dc", { blando: 0.9 }), pz("esfera", [0, 1.7, 0], [0.32, 0.32, 0.32], "#e5383b")],
  lapida: () => [pz("suave", [0, 0.6, 0], [0.9, 1.3, 0.24], "#8b93a3", { blando: 0.5 }), pz("caja", [0, 0.08, 0.1], [1.2, 0.16, 0.6], "#5f6675"), pz("caja", [0, 0.8, 0.13], [0.1, 0.42, 0.04], "#5f6675"), pz("caja", [0, 0.88, 0.13], [0.3, 0.1, 0.04], "#5f6675")],
  arbolseco: () => [pz("cilindro", [0, 1, 0], [0.34, 2, 0.34], "#4b3f4d", { punta: 0.6, lados: 7 }), pz("cilindro", [0.42, 1.9, 0], [0.16, 1.2, 0.16], "#4b3f4d", { r: [0, 0, -44], punta: 0.5, lados: 7 }), pz("cilindro", [-0.36, 2, 0.1], [0.15, 1.1, 0.15], "#4b3f4d", { r: [14, 0, 40], punta: 0.5, lados: 7 }), pz("cilindro", [0.06, 2.3, -0.16], [0.14, 0.9, 0.14], "#4b3f4d", { r: [-20, 0, -6], punta: 0.4, lados: 7 })],
  bandera: () => [pz("cilindro", [0, 1.4, 0], [0.1, 2.8, 0.1], "#c9b48a"), pz("caja", [0.5, 2.36, 0], [0.96, 0.66, 0.05], "#e5383b"), pz("esfera", [0, 2.86, 0], [0.2, 0.2, 0.2], "#e6a817")],
  isla: M => [pz("cilindro", [0, 0.1, 0], [2, 0.3, 2], M.tapa, { lados: 9 }), pz("cono", [0, -0.7, 0], [1.9, 1.4, 1.9], M.lado, { lados: 9, r: [180, 0, 0] }), pz("suave", [0.3, 0.42, 0.1], [0.5, 0.4, 0.5], tono(M.tapa, -0.2), { blando: 0.9, d: 0.5 })],
  mata: M => [-34, -12, 12, 32].map((g, i) => pz("piramide", [g * 0.0045, 0.15 + (i % 2) * 0.03, (i % 3 - 1) * 0.06], [0.09, 0.34 + (i % 2) * 0.08, 0.06], tono(M.piso[1], i % 2 ? 0.12 : -0.12), { r: [0, i * 50, -g] })),
  piedrita: M => [pz("suave", [0, 0.05, 0], [0.34, 0.18, 0.28], tono(M.piso[0], -0.16), { d: 0.3, blando: 0.7 }), pz("suave", [0.22, 0.03, 0.1], [0.16, 0.1, 0.16], tono(M.piso[0], -0.24), { d: 0.3, blando: 0.7 })],
  valla: M => [pz("cilindro", [0, 0.45, 0], [0.2, 0.95, 0.2], M.lado, { lados: 8 }), pz("esfera", [0, 0.98, 0], [0.24, 0.2, 0.24], M.tapa, { d: 0.6 }), pz("caja", [1.15, 0.62, 0], [2.3, 0.12, 0.09], tono(M.lado, 0.18)), pz("caja", [1.15, 0.32, 0], [2.3, 0.12, 0.09], tono(M.lado, 0.18))],
  portal: () => [pz("anillo", [0, 1.3, 0], [2.5, 0.34, 2.5], "#ffca3a", { r: [90, 0, 0], brillo: true }), pz("cilindro", [0, 1.3, 0], [2, 0.06, 2], "#6fe3ff", { r: [90, 0, 0], brillo: true }), pz("caja", [0, 0.1, 0], [2.4, 0.22, 1.1], "#7c8590")],
  meta: () => [pz("cilindro", [1.5, 1.6, 0], [0.18, 3.2, 0.18], "#f7f7f4", { espejo: true }), ...[0, 1, 2, 3, 4, 5].flatMap(i => [0, 1].map(j => pz("caja", [-1.25 + i * 0.5, 2.8 + j * 0.4, 0], [0.5, 0.4, 0.08], (i + j) % 2 ? "#24262b" : "#ffffff", { bisel: 0 })))],
};
const mallasAdorno = new Map();
const compA = (k, mundo) => { const id = k + ":" + (["isla", "mata", "piedrita", "valla"].includes(k) ? mundo : ""); let r = mallasAdorno.get(id); if (!r) mallasAdorno.set(id, r = ADORNOS[k] ? { clave: "ad:" + id, ...construir(ADORNOS[k](MUNDOS[mundo])), pivotes: {}, escala: [1, 1, 1] } : compilar(modelo(k))); return r };
const ALADOS = new Set(["pajaro", "murcielago", "dragon"]), TUMBA = 1.6;

// Suelo de baldosas con tonos variados y lomas suaves fuera de la zona de juego.
function terreno(R, c, s, lomas = 1) {
  const r = azar(s), out = [], A = L(c[0]), B = L(c[1]), P = 2.2, n = Math.ceil((R + 46) / P), al = (x, z) => { const d = hip(x, z) - R - 3; return d < 0 ? 0 : Math.min(1, d / 14) * (2.2 + 2.6 * Math.sin(x * 0.13 + s) * Math.cos(z * 0.11 + s * 2)) * lomas };
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const x = i * P, z = j * P; if (hip(x, z) > R + 46) continue; const k = r(), col = A.map((v, q) => v + (B[q] - v) * k), V = [[x, z], [x, z + P], [x + P, z + P], [x + P, z]].map(([a, b]) => [a, al(a, b), b]);
    for (const T of [[0, 1, 2], [0, 2, 3]]) { const [a, b, d] = T.map(q => V[q]), u = b.map((v, q) => v - a[q]), w = d.map((v, q) => v - a[q]); let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hip(...N); N = N.map(v => v / l); for (const q of [a, b, d]) out.push(...q, ...N, ...col, 0) }
  }
  return new Float32Array(out);
}
function cintaPista(S, M) {
  const o = [], N = S.N, W = S.ancho / 2, gris = L("#4a4f58"), g2 = L("#535862"), bl = L("#f4f4f0"), ro = L("#e5383b"), Q = (a, b, c, d, col) => { for (const p of [a, b, c, a, c, d]) o.push(...p, 0, 1, 0, ...col, 0) };
  const pt = (i, l, y) => { const q = S.pista[(i + N) % N]; return [q.x - q.tz * l, y, q.z + q.tx * l] };
  for (let i = 0; i < N; i++) { const F = (a, b, y, c) => Q(pt(i, a, y), pt(i, b, y), pt(i + 1, b, y), pt(i + 1, a, y), c); F(-W, W, 0.03, i % 2 ? gris : g2); F(-W - 0.55, -W, 0.05, i % 4 < 2 ? ro : bl); F(W, W + 0.55, 0.05, i % 4 < 2 ? ro : bl); if (i % 6 < 3) F(-0.09, 0.09, 0.045, bl); if (i === 0) for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) { const a = -W + k * W / 4, b = a + W / 4, A = pt(0, a, 0.06), B = pt(0, b, 0.06), q = S.pista[0], m = (p, t) => [p[0] + q.tx * t, p[1], p[2] + q.tz * t]; Q(m(A, j * 0.7), m(B, j * 0.7), m(B, j * 0.7 + 0.7), m(A, j * 0.7 + 0.7), (k + j) % 2 ? L("#1c1d22") : bl) } }
  return new Float32Array(o);
}

export class Vista {
  constructor(motor, sim) {
    this.m = motor; this.S = sim; const s = sim.s, M = this.M = MUNDOS[s.mundo]; this.lejos = s.tipo === "carrera" ? 105 : s.tipo === "nave" ? 90 : s.tipo === "corredor" ? 80 : 66;
    this.amb = { sol: s.tipo === "corredor" ? [0.45, 0.85, 0.5] : sol1, luz: M.luz, cielo: M.cielo, suelo: M.suelo, alto: L(M.alto), bajo: L(M.bajo), estrellas: M.estrellas, niebla: [this.lejos * 0.42, this.lejos] };
    this.heroe = compilar(s.heroe.propio || modelo(s.heroe.modelo, s.heroe.color)); this.enemigo = compilar(modelo(s.enemigo.modelo, s.enemigo.color)); this.premio = compilar(modelo(s.premio.modelo, s.premio.color)); this.vida = compilar(modelo("corazon", "rojo"));
    this.hAla = ALADOS.has(s.heroe.modelo) && !s.heroe.propio; this.eAla = ALADOS.has(s.enemigo.modelo);
    this.chispas = []; this.cam = null; this.temblor = 0; this.t0 = null; this.paso = 0;
    this.velo = [...L(M.bajo), 0.5];                  // lo que queda muy abajo se ve más apagado
    this.matas = [];                                  // hierba, piedritas y el cerco del borde: solo adorno
    { const r = azar(s.semilla + 77), R = sim.R || 0, hierba = ["bosque", "castillo", "noche", "dulces", "oceano"].includes(s.mundo), en = (x, z, k, e, ry) => this.matas.push({ x, z, c: compA(k, s.mundo), e, ry });
      if (R) { for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R + 9); en(Math.sin(a) * d, Math.cos(a) * d, hierba && r() < 0.8 ? "mata" : "piedrita", 0.8 + r() * 0.7, r() * 6) } const n = Math.round(6.283 * (R + 1) / 2.3); for (let i = 0; i < n; i++) { const a = i / n * 6.283; en(Math.sin(a) * (R + 1), Math.cos(a) * (R + 1), "valla", 1, a) } }
      if (s.tipo === "carrera") for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 110, z = (r() - 0.5) * 110; if (sim.pista.every(q => hip(q.x - x, q.z - z) > sim.ancho * 0.5 + 0.9)) en(x, z, hierba && r() < 0.8 ? "mata" : "piedrita", 1 + r() * 0.9, r() * 6) }
      if (s.tipo === "corredor") for (let i = 0; i < 260; i++) en((r() < 0.5 ? -1 : 1) * (4.9 + r() * 9), 8 - r() * (sim.largo + 40), hierba && r() < 0.8 ? "mata" : "piedrita", 0.9 + r() * 0.8, r() * 6) }
    this.fijo = [];                                   // mallas que no se mueven
    const k = `${s.tipo}:${s.mundo}:${s.semilla}:${s.dificultad}`;
    if (["explorar", "arena"].includes(s.tipo)) this.fijo.push([motor.malla("t" + k, () => terreno(sim.R, M.piso, s.semilla)), matriz(0, 0, 0)]);
    if (s.tipo === "carrera") this.fijo.push([motor.malla("t" + k, () => terreno(62, M.piso, s.semilla)), matriz(0, 0, 0)], [motor.malla("p" + k, () => cintaPista(sim, M)), matriz(0, 0, 0)]);
    if (["plataformas", "nave"].includes(s.tipo) && !M.estrellas) this.hondo = motor.malla("h" + s.mundo, () => terreno(30, [M.piso[0], M.piso[1]], 5, 0));
    this.bloque = motor.malla("b" + s.mundo, () => construir([pz("caja", [0, -0.1, 0], [1, 0.2, 1], M.tapa, { bisel: 0.2 }), pz("caja", [0, -0.6, 0], [0.95, 0.8, 0.95], M.lado, { bisel: 0.06 })]).grupos.cuerpo);
    this.movil = motor.malla("bm" + s.mundo, () => construir([pz("caja", [0, -0.1, 0], [1, 0.2, 1], tono(M.tapa, 0.35), { bisel: 0.2 }), pz("caja", [0, -0.45, 0], [0.8, 0.5, 0.8], "#e6a817", { bisel: 0.1 })]).grupos.cuerpo);
    this.fragil = motor.malla("bf", () => construir([pz("caja", [-0.26, -0.12, 0], [0.47, 0.24, 1], "#c98f55", { bisel: 0.1 }), pz("caja", [0.26, -0.12, 0], [0.47, 0.24, 1], "#b67d45", { bisel: 0.1 })]).grupos.cuerpo);
    this.cubo = motor.malla("cubo", () => construir([pz("caja", [0, 0, 0], [1, 1, 1], "#ffffff", { bisel: 0.15, brillo: true })]).grupos.cuerpo);
    this.bola = motor.malla("bola", () => construir([pz("esfera", [0, 0, 0], [1, 1, 1], "#ffffff", { brillo: true, d: 0.6 })]).grupos.cuerpo);
    this.via = motor.malla("via" + s.mundo, () => construir([pz("caja", [0, -0.3, 0], [8.4, 0.6, 10], M.piso[0], { bisel: 0 }), ...[-1.25, 1.25].map(x => pz("caja", [x, 0.005, 0], [0.09, 0.02, 5], tono(M.piso[1], 0.4), { bisel: 0 })), ...[-4.3, 4.3].map(x => pz("caja", [x, -0.05, 0], [0.4, 0.5, 10], M.lado, { bisel: 0.1 }))]).grupos.cuerpo);
    this.campo = motor.malla("campo" + s.mundo, () => construir([pz("caja", [0, -0.4, 0], [90, 0.6, 10], M.piso[1], { bisel: 0 })]).grupos.cuerpo);
    this.valla = motor.malla("valla", () => construir([pz("caja", [0, 0.62, 0], [2.1, 0.34, 0.24], "#ffca3a"), pz("caja", [-0.5, 0.62, 0.01], [0.4, 0.35, 0.25], "#24262b", { r: [0, 0, 0], espejo: true }), pz("caja", [0.85, 0.36, 0], [0.18, 0.72, 0.3], "#e5383b", { espejo: true })]).grupos.cuerpo);
    this.muro = motor.malla("muro" + s.mundo, () => construir([pz("caja", [0, 1.2, 0], [2.1, 2.4, 0.9], M.lado, { bisel: 0.08 }), pz("caja", [0, 2.42, 0], [2.24, 0.2, 1.04], M.tapa), pz("caja", [0, 1.3, 0.46], [1.2, 1.2, 0.06], "#e5383b"), pz("caja", [0, 1.3, 0.5], [0.8, 0.18, 0.04], "#ffffff")]).grupos.cuerpo);
  }
  // Un personaje: lleva brazos, piernas o alas que se mueven.
  poner(out, c, x, y, z, o = {}) {
    const d = c.lim, h = (d.max[1] - d.min[1]) * c.escala[1] || 1, largo = Math.max(d.max[0] - d.min[0], d.max[2] - d.min[2]) || 1, k = (o.largo ? o.largo / largo : Math.min((o.alto || 1.5) / h, (o.alto || 1.5) * 1.75 / largo)) * (o.k ?? 1); if (k <= 0.001) return;
    const M = matriz(x, y - d.min[1] * k * c.escala[1] * (o.sy || 1), z, o.ry || 0, k * c.escala[0] * (o.sx || 1), k * c.escala[1] * (o.sy || 1), k * c.escala[2] * (o.sx || 1), o.rx || 0, o.rz || 0), f = o.fase || 0, a = o.amp || 0;
    for (const g in c.grupos) {
      const m = this.m.malla(c.clave + g, c.grupos[g]), v = c.pivotes[g]; let T = M;
      if (v && (a || o.ala)) { const ala = o.ala && g[0] === "b", s = (g === "pi" || g === "bd" ? 1 : -1) * Math.sin(f) * a, q = ala ? matriz(v[0], v[1], v[2], 0, 1, 1, 1, 0, (g === "bi" ? 1 : -1) * (Math.sin(f * 1.3) * 0.55 + 0.1)) : matriz(v[0], v[1], v[2], 0, 1, 1, 1, s); for (let i = 0; i < 3; i++) q[i * 4 + 3] -= q[i * 4] * v[0] + q[i * 4 + 1] * v[1] + q[i * 4 + 2] * v[2]; T = porMatriz(M, q) }
      out.push([m, T, o.tinte]);
    }
  }
  estallar(x, y, z, c, n = 12, v = 5) { const q = L(c); for (let i = 0; i < n && this.chispas.length < 130; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.5; this.chispas.push({ x, y, z, vx: Math.cos(a) * v * Math.random(), vy: b * v * 0.9 + 1, vz: Math.sin(a) * v * Math.random(), t: 0.5 + Math.random() * 0.4, c: q, s: 0.1 + Math.random() * 0.14 }) } }
  eventos(ev) {
    const s = this.S.s; for (const e of ev) { const c = { premio: hex(s.premio.color), mata: hex(s.enemigo.color), granmuerte: hex(s.enemigo.color), golpe: "#e5383b", impacto: "#ffffff", escudo: "#6cc6f5", salto2: "#ffffff", punto: "#ffca3a", vida: "#e5383b", gana: "#ffca3a", turbo: "#ffb347", choque: "#ffca3a" }[e.e]; if (c) this.estallar(e.x, e.y, e.z, c, { granmuerte: 60, gana: 70, mata: 16, salto2: 6, impacto: 4 }[e.e] || 10, e.e === "gana" || e.e === "granmuerte" ? 9 : 5); if (["golpe", "granmuerte", "choque", "caida"].includes(e.e)) this.temblor = 0.35 }
  }
  escena(dt, o = {}) {
    const S = this.S, s = S.s, p = S.p, t = S.t, out = this.fijo.slice(), T = s.tipo; this.reloj = (this.reloj || 0) + dt; const R = this.reloj; this.t0 ??= R; const na = o.armar ? R - this.t0 : 99;
    // Mientras se arma, cada cosa «brota» según lo lejos que está.
    const brota = (x, z) => { if (na > 4) return 1; const u = acota((na - 0.25 - hip(x - p.x, z - p.z) * 0.045) / 0.4, 0, 1); return u <= 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 };
    const v = T === "carrera" ? p.v : hip(p.vx, p.vz); this.paso += dt * Math.min(16, v * 2.1);
    let ojo, mira, foco = [p.x, p.y, p.z], alc = 22, fov = 50;
    if (T === "carrera") { const a = p.ry, k = o.muestra ? 1.5 : 1; ojo = [p.x - Math.sin(a) * 7.4 * k, 3.7 * k, p.z - Math.cos(a) * 7.4 * k]; mira = [p.x + Math.sin(a) * 6, 1, p.z + Math.cos(a) * 6]; foco = [p.x + Math.sin(a) * 14, 0, p.z + Math.cos(a) * 14]; alc = 28; fov = 56 + (p.turbo > 0 ? 8 : 0) }
    else if (T === "nave") { ojo = [p.x * 0.25, 13.5, 13.5]; mira = [p.x * 0.18, 0, -7]; foco = [0, 0, -9]; alc = 24 }
    else if (T === "corredor") { ojo = [p.x * 0.5, 4.7 + p.y * 0.25, p.z + 7.6]; mira = [p.x * 0.4, 1.1, p.z - 8]; foco = [0, 0, p.z - 15]; alc = 25; fov = 56 }
    else if (T === "plataformas") { const y = (this.yc ??= p.y); this.yc += ((p.suelo ? p.y : Math.min(p.y, y)) - y) * Math.min(1, dt * 5); ojo = [p.x * 0.86, this.yc + 5.4, p.z + 9.4]; mira = [p.x, this.yc + 0.9, p.z - 3.6]; foco = [p.x, this.yc, p.z - 7]; alc = 20 }
    else if (T === "arena") { ojo = [p.x * 0.8, 10.8, p.z * 0.8 + 10.2]; mira = [p.x * 0.86, 0.4, p.z * 0.86 - 0.8]; alc = 22 }
    else { ojo = [p.x, 8.2 + p.y * 0.4, p.z + 10.4]; mira = [p.x, 0.9 + p.y * 0.4, p.z - 2.4]; alc = 24 }
    if (o.muestra) { const a = Math.sin(R * 0.35) * 0.5, x = ojo[0] - mira[0], z = ojo[2] - mira[2], c = Math.cos(a), n = Math.sin(a); ojo = [mira[0] + x * c + z * n, ojo[1] * (T === "carrera" ? 1.2 : 1), mira[2] - x * n + z * c] }
    if (!this.cam || o.salta) this.cam = { ojo: [...ojo], mira: [...mira], fov }; const k = Math.min(1, dt * (T === "carrera" ? 9 : 7)); for (let i = 0; i < 3; i++) { this.cam.ojo[i] += (ojo[i] - this.cam.ojo[i]) * k; this.cam.mira[i] += (mira[i] - this.cam.mira[i]) * k } this.cam.fov += (fov - this.cam.fov) * k; if (hip(p.x - this.cam.mira[0], p.z - this.cam.mira[2]) > 40) this.cam = null;
    const C = this.cam || { ojo, mira, fov }, E = [...C.ojo]; if (this.temblor > 0) { this.temblor -= dt; if (!o.quieto) { E[0] += (Math.random() - 0.5) * this.temblor; E[1] += (Math.random() - 0.5) * this.temblor } }
    const fx = C.mira[0] - E[0], fz = C.mira[2] - E[2], fl = hip(fx, fz) || 1, ve = (x, z, m = 6) => { const dx = x - E[0], dz = z - E[2]; return dx * dx + dz * dz < (this.lejos + m) ** 2 && (dx * fx + dz * fz) / fl > -m };
    // El mundo
    if (this.hondo) out.push([this.hondo, matriz(Math.round(p.x / 3) * 3, T === "nave" ? -11.2 : (S.minY || 0) - 13, T === "nave" ? 0 : Math.round(p.z / 3) * 3)]);
    if (T === "corredor") for (let i = -1; i < 9; i++) { const z = Math.round(p.z / 10) * 10 - i * 10; out.push([this.via, matriz(0, 0, z)], [this.campo, matriz(0, 0, z)]) }
    for (const d of S.deco) if (ve(d.x, d.z)) { const q = brota(d.x, d.z) * d.e; if (q > 0.01) { const c = compA(d.m, s.mundo), y = d.m === "isla" ? d.y + Math.sin(R * 0.6 + d.x) * 0.3 : d.y; for (const g in c.grupos) out.push([this.m.malla(c.clave + g, c.grupos[g]), matriz(d.x, d.corre && !this.hondo ? y - 5 : y, d.z, d.ry, q), d.corre ? this.velo : null]) } }
    for (const d of this.matas) if (ve(d.x, d.z, 2)) { const q = brota(d.x, d.z) * d.e; if (q > 0.01) for (const g in d.c.grupos) out.push([this.m.malla(d.c.clave + g, d.c.grupos[g]), matriz(d.x, 0, d.z, d.ry, q)]) }
    for (const b of S.solidos) if (!b.fuera && ve(b.x, b.z)) { const q = brota(b.x, b.z); if (q > 0.01) { const tiem = b.t0 && t - b.t0 < 0.75 ? Math.sin(t * 60) * 0.05 : 0; out.push([b.tipo === "movil" ? this.movil : b.tipo === "cae" ? this.fragil : this.bloque, matriz(b.x + tiem, b.y - (1 - q) * 5, b.z, 0, b.w * q, b.h, b.d * q)]); if (b.punto && b.i && b !== S.fin1) { const c = compA("bandera"), y = b === p.cp || b.z > p.cp.z ? 1 : 0.62; for (const g in c.grupos) out.push([this.m.malla(c.clave + g, c.grupos[g]), matriz(b.x - b.w / 2 + 0.5, b.y, b.z, 0, 0.7 * q, 0.7 * q * y, 0.7 * q)]) } } }
    for (const b of S.obst || []) if (b.z < p.z + 9 && ve(b.x, b.z)) out.push([b.alto < 1.5 ? this.valla : this.muro, matriz(b.x, 0, b.z, b.alto < 1.5 ? 0 : 0, brota(b.x, b.z) || 0.001)]);
    if (S.meta && (T !== "explorar" || S.meta)) { const c = compA(T === "corredor" ? "meta" : "portal"), q = brota(S.meta.x, S.meta.z) * (T === "plataformas" && S.s.jefe && (S.jefe || !S.yaJefe) ? 0.001 : 1) * (T === "corredor" ? 2.6 : 1); if (q > 0.01 && ve(S.meta.x, S.meta.z)) for (const g in c.grupos) out.push([this.m.malla(c.clave + g, c.grupos[g]), matriz(S.meta.x, S.meta.y, S.meta.z, 0, q)]) }
    // Premios, enemigos, disparos
    for (const c of S.coins) if (!c.ya && ve(c.x, c.z)) this.poner(out, c.vida ? this.vida : this.premio, c.x, c.y - 0.4 + Math.sin(R * 3 + c.x + c.z) * 0.1, c.z, { alto: 0.8, ry: R * 2.2 + c.x, k: brota(c.x, c.z) });
    for (const e of S.enem) if (ve(e.x, e.z)) {
      const q = brota(e.x, e.z) * acota((t - e.nace) * 4 + (e.nace < 0.1 ? 1 : 0), 0.05, 1), d = e.dolor && t - e.dolor < 0.14 ? [1, 1, 1, 0.75] : e.inv > 0 && Math.sin(t * 40) > 0 ? [1, 0.4, 0.3, 0.5] : null, w = e.mov || 0, sal = e.modo === "salta" && !e.viene;
      const flota = this.eAla || ["fantasma", "dron"].includes(s.enemigo.modelo) || T === "nave" ? Math.sin(R * 3 + e.id) * 0.13 + 0.16 : 0, bl = s.enemigo.modelo === "slime" || s.enemigo.modelo === "bomba" ? Math.sin(R * 6 + e.id) * 0.08 : 0;
      this.poner(out, this.enemigo, e.x, e.y + flota, e.z, { ...(e.rival ? { largo: 2.1 } : T === "nave" && !e.jefe ? { largo: 1.6 } : { alto: e.h * (e.jefe ? 1.15 : 1.12) }), ry: e.ry, k: q, fase: R * Math.min(14, 4 + w * 2.4) + e.id, amp: Math.min(0.7, w * 0.22), ala: this.eAla, tinte: d, sy: 1 + bl + (sal ? acota(e.vy * 0.02, -0.15, 0.2) : 0), sx: 1 - bl * 0.6 });
    }
    for (const b of S.balas) out.push([this.bola, matriz(b.x, b.y, b.z, 0, b.de ? 0.4 : 0.26), b.de ? [1, 0.14, 0.05, 1] : [1, 0.75, 0.12, 1]]);
    // El héroe
    const cae = !p.suelo && !["nave", "carrera"].includes(T), par = p.inv > 0 && T !== "carrera" && Math.sin(t * 34) > 0.2;
    if (!par && !(S.estado === "perdio" && T !== "carrera")) { const g = S.estado === "gano"; this.poner(out, this.heroe, p.x, p.y + (g ? Math.abs(Math.sin(R * 6)) * 0.5 : 0) + (T === "nave" ? 0.1 + Math.sin(R * 2.4) * 0.08 : 0), p.z, { ...(T === "carrera" ? { largo: 2.1 } : T === "nave" ? { largo: 1.9 } : { alto: TUMBA }), ry: g && T !== "carrera" ? R * 4 : p.ry, rz: -(p.rz || 0) * (T === "nave" ? 1 : 1), fase: cae ? 1.2 : this.paso, amp: cae ? 0.8 : Math.min(0.85, v * 0.13), ala: this.hAla, sy: cae ? 1 + acota(p.vy * 0.012, -0.1, 0.14) : 1 + Math.sin(this.paso * 2) * Math.min(0.03, v * 0.006), tinte: p.turbo > 0 ? [1, 0.85, 0.5, 0.1] : null }) }
    if (p.escudo >= 1) for (let i = 0; i < 6; i++) { const a = R * 2.4 + i * 1.047; out.push([this.bola, matriz(p.x + Math.cos(a) * 0.95, p.y + 0.8, p.z + Math.sin(a) * 0.95, 0, 0.16), [0.2, 0.75, 1, 1]]) }
    if (p.turbo > 0 && Math.random() < 0.7) this.chispas.push({ x: p.x, y: p.y + 0.4, z: p.z, vx: 0, vy: 1, vz: 0, t: 0.35, c: L("#ffb347"), s: 0.22 }); if (p.fuera && p.v > 4 && Math.random() < 0.5) this.chispas.push({ x: p.x, y: 0.2, z: p.z, vx: 0, vy: 2, vz: 0, t: 0.4, c: L(this.M.piso[0]), s: 0.2 });
    for (const c of this.chispas) { c.t -= dt; c.vy -= 13 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; out.push([this.cubo, matriz(c.x, c.y, c.z, c.t * 9, c.s * Math.min(1, c.t * 3), undefined, undefined, c.t * 7), [...c.c, 1]]) } if (this.chispas.length) this.chispas = this.chispas.filter(c => c.t > 0);
    // Flecha que señala a dónde ir cuando queda lejos
    const G0 = !o.muestra && S.estado === "jugando" && S.guia(); if (G0 && T === "explorar") { const dx = G0.x - p.x, dz = G0.z - p.z, d = hip(dx, dz); if (d > 7) out.push([this.m.malla("flecha", () => construir([pz("cono", [0, 0, 0.2], [0.42, 0.6, 0.16], "#ffca3a", { r: [90, 0, 0], brillo: true })]).grupos.cuerpo), matriz(p.x + dx / d * 1.5, p.y + 0.12, p.z + dz / d * 1.5, Math.atan2(dx, dz), 1)]) }
    return { ojo: E, mira: C.mira, fov: C.fov, amb: this.amb, foco, alcance: alc, cosas: out };
  }
}

/* ==================== 4. Sonido: efectos y música hechos con matemáticas ==================== */
class Sonido {
  constructor(s) { this.s = s; this.mudo = false; this.paso = 0 }
  abrir() { try { this.c ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); this.c.resume(); if (!this.g) { this.g = this.c.createGain(); this.g.gain.value = 0.5; this.g.connect(this.c.destination) } } catch { } }
  tono(f, f2, d, tipo = "square", v = 0.12, t = 0) { if (!this.c || this.mudo) return; const c = this.c, a = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), a + d); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, a + d); o.connect(g).connect(this.g); o.start(a); o.stop(a + d + 0.02) }
  ruido(d, v = 0.2, f = 900) { if (!this.c || this.mudo) return; const c = this.c, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = "lowpass"; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(this.g); s.start() }
  evento(e) {
    ({ salto: () => this.tono(300, 620, 0.16, "square", 0.07), salto2: () => this.tono(460, 900, 0.16, "square", 0.07), premio: () => { this.tono(880, 0, 0.07, "square", 0.07); this.tono(1320, 0, 0.16, "square", 0.07, 0.06) }, golpe: () => { this.tono(220, 60, 0.3, "sawtooth", 0.16); this.ruido(0.2) }, mata: () => { this.tono(520, 120, 0.18, "square", 0.1); this.ruido(0.12, 0.12) }, granmuerte: () => { this.ruido(0.9, 0.35, 500); this.tono(200, 40, 0.8, "sawtooth", 0.18) }, tiro: () => this.tono(900, 260, 0.09, "square", 0.04), tiroE: () => this.tono(340, 160, 0.16, "sawtooth", 0.05), impacto: () => this.tono(240, 180, 0.06, "square", 0.06), escudo: () => this.tono(700, 1400, 0.25, "sine", 0.14), poder: () => this.tono(500, 1000, 0.2, "sine", 0.1), turbo: () => { this.ruido(0.5, 0.16, 1600); this.tono(180, 520, 0.45, "sawtooth", 0.07) }, punto: () => [523, 659, 784].forEach((f, i) => this.tono(f, 0, 0.14, "triangle", 0.14, i * 0.08)), ola: () => [392, 523].forEach((f, i) => this.tono(f, 0, 0.18, "sawtooth", 0.08, i * 0.12)), jefe: () => [196, 185, 174, 130].forEach((f, i) => this.tono(f, 0, 0.3, "sawtooth", 0.13, i * 0.17)), caida: () => this.tono(500, 70, 0.55, "sine", 0.18), choque: () => this.ruido(0.18, 0.2, 700), vida: () => [659, 784, 1046].forEach((f, i) => this.tono(f, 0, 0.13, "sine", 0.14, i * 0.07)), cambio: () => this.tono(420, 520, 0.05, "triangle", 0.05), gana: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tono(f, 0, 0.24, "square", 0.09, i * 0.12)), pierde: () => [392, 370, 349, 262].forEach((f, i) => this.tono(f, 0, 0.32, "triangle", 0.16, i * 0.2)) })[e]?.();
  }
  // Una melodía distinta para cada juego, sacada de su semilla.
  musica() {
    if (!this.c || this.mudo) return; const c = this.c, T = { bosque: [0, 2, 4, 7, 9], desierto: [0, 1, 4, 5, 8], nieve: [0, 2, 4, 7, 11], ciudad: [0, 3, 5, 7, 10], espacio: [0, 2, 3, 7, 10], oceano: [0, 2, 4, 6, 9], volcan: [0, 1, 3, 7, 8], dulces: [0, 2, 4, 7, 9], noche: [0, 3, 5, 6, 10], castillo: [0, 2, 3, 7, 8] }[this.s.mundo], d = 60 / (104 + this.s.velocidad * 9) / 2;
    if (!this.mel) { const r = azar(this.s.semilla + 9); let n = 5; this.mel = Array.from({ length: 32 }, (_, i) => (r() < 0.3 && i % 4 ? null : (n = acota(n + Math.floor(r() * 5) - 2, 0, 11)))); this.baj = Array.from({ length: 4 }, () => Math.floor(r() * 4)); this.sig = c.currentTime + 0.1 } if (this.sig < c.currentTime - 0.5) this.sig = c.currentTime + 0.05;
    while (this.sig < c.currentTime + 0.25) { const i = this.paso++ % 32, t = this.sig - c.currentTime, n = this.mel[i], H = (k, o) => 110 * 2 ** ((T[k % 5] + 12 * Math.floor(k / 5)) / 12 + o); if (n !== null) this.tono(H(n, 1), 0, d * 1.5, "triangle", 0.045, t); if (i % 4 === 0) this.tono(H(this.baj[i >> 3], 0), 0, d * 3, "sine", 0.1, t); if (i % 8 === 4) this.tono(180, 70, 0.07, "square", 0.02, t); this.sig += d }
  }
  cerrar() { try { this.c?.suspend() } catch { } }
}

/* ==================== 5. La pantalla del juego ==================== */
export const CSS_JUEGO = `
.mj{position:relative;width:100%;aspect-ratio:16/10;max-height:78vh;border-radius:16px;overflow:hidden;background:#0a2540;color:#fff;font-family:"Hanken Grotesk",system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;outline:none}
.mj canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.mj:fullscreen{max-height:none;border-radius:0;aspect-ratio:auto;height:100%}
.mj{container-type:inline-size}
@container (max-width:470px){.mj .mj-hud{gap:5px;font-size:13px;inset:9px 9px auto 9px}.mj .mj-hud span{padding:5px 9px;gap:5px}.mj .mj-hud [data-c]{display:none}}
.mj-hud{position:absolute;inset:12px 12px auto 12px;display:flex;gap:8px;align-items:flex-start;pointer-events:none;font-weight:700;font-size:15px}
.mj-hud span{background:#071c33cc;border-radius:999px;padding:6px 13px;display:inline-flex;gap:7px;align-items:center;font-variant-numeric:tabular-nums;white-space:nowrap}
.mj-hud span:empty{display:none}.mj-hud svg{width:17px;height:17px}.mj-esp{flex:1}
.mj-bot{position:absolute;left:12px;bottom:12px;right:12px;display:flex;justify-content:center;pointer-events:none}
.mj-bot span{background:#8fd3ff;color:#06223a;font-weight:700;font-size:14px;border-radius:999px;padding:7px 14px}
.mj-btns{display:flex;gap:6px;pointer-events:auto}
.mj-btns button{width:40px;height:40px;border:0;border-radius:50%;background:#071c33cc;color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}
.mj-btns button:hover{background:#13375c}
.mj-aviso{position:absolute;left:0;right:0;top:26%;text-align:center;font-size:clamp(24px,5vw,44px);font-weight:700;text-shadow:0 3px 14px #000a;pointer-events:none;opacity:0;transition:opacity .25s}
.mj-aviso.on{opacity:1}
.mj-jefe{position:absolute;left:25%;right:25%;top:62px;height:12px;border-radius:6px;background:#071c33cc;overflow:hidden;pointer-events:none}
.mj-jefe i{display:block;height:100%;background:#ff5c8a;transition:width .2s}
.mj-panel{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:7px;padding:clamp(16px,3.4vw,34px);background:linear-gradient(0deg,#061627f2 0,#061627a8 42%,#06162700 82%)}
.mj-panel h2{margin:0;font-size:clamp(26px,4.6vw,44px);line-height:1.05;font-weight:700;text-wrap:balance}
.mj-panel p{margin:0;max-width:62ch;font-size:15px;line-height:1.42;color:#d5e6f5}
.mj-fila{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.mj-fila button{min-height:46px;border-radius:12px;border:1px solid #ffffff55;background:#0a2540cc;color:#fff;font:700 16px/1 inherit;font-family:inherit;padding:0 18px;cursor:pointer}
.mj-fila button.si{background:#ff5c8a;border-color:#ff5c8a;color:#2a0612}
.mj :focus-visible{outline:3px solid #8fd3ff;outline-offset:2px}
.mj-tactil{position:absolute;inset:0;display:none;pointer-events:none}
.mj.tactil.jugando .mj-tactil{display:block}
.mj-pal{position:absolute;left:18px;bottom:18px;width:124px;height:124px;border-radius:50%;background:#ffffff22;border:2px solid #ffffff44;pointer-events:auto;touch-action:none}
.mj-pal i{position:absolute;left:36px;top:36px;width:52px;height:52px;border-radius:50%;background:#ffffffaa}
.mj-ac{position:absolute;right:18px;bottom:18px;display:flex;gap:12px;align-items:flex-end}
.mj-ac button{width:76px;height:76px;border-radius:50%;border:2px solid #ffffff55;background:#ffffff2e;color:#fff;font-size:28px;pointer-events:auto;touch-action:none}
.mj-ac button.b2{width:64px;height:64px;margin-bottom:44px}
@media(max-width:600px){.mj{aspect-ratio:4/5}.mj-hud{font-size:14px}.mj-hud span{padding:5px 10px}.mj-panel p{font-size:14px}}`;
const IC = {
  vida: '<svg viewBox="0 0 24 24" fill="#ff5c8a"><path d="M12 21S3 14.6 3 8.6A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.6C21 14.6 12 21 12 21z"/></svg>', premio: '<svg viewBox="0 0 24 24" fill="#ffca3a"><path d="M12 2l3 6.6 7 .8-5.200 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L2 9.400l7-.8z"/></svg>',
  pausa: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>', son: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6l-5 4zM17 9a4 4 0 0 1 0 6"/></svg>', mudo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6l-5 4zM17 9.500l5 5M22 9.500l-5 5"/></svg>', full: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
};
const elem = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e };
export function ponerCSS(css, id) { if (!document.getElementById(id)) { const s = elem("style"); s.id = id; s.textContent = css; document.head.append(s) } }
const TECLAS = { ArrowLeft: "i", KeyA: "i", ArrowRight: "d", KeyD: "d", ArrowUp: "a", KeyW: "a", ArrowDown: "b", KeyS: "b", Space: "s", KeyX: "f", KeyJ: "f", KeyE: "f", ShiftLeft: "f", ShiftRight: "f", Enter: "f" };

/** La pantalla de un juego. motor: un Motor ya creado (se comparte para no gastar memoria). */
export class Juego {
  constructor(motor, spec, { alFin } = {}) {
    ponerCSS(CSS_JUEGO, "css-juego"); this.m = motor; this.modo = "muestra"; this.teclas = {}; this.pal = { x: 0, y: 0 }; this.alFin = alFin; this.quieto = globalThis.matchMedia?.("(prefers-reduced-motion:reduce)").matches;
    const el = this.el = elem("div", "mj" + (globalThis.matchMedia?.("(pointer:coarse)").matches ? " tactil" : "")); el.tabIndex = 0; el.setAttribute("role", "application"); el.append(motor.cv);
    this.hud = elem("div", "mj-hud", '<span data-a></span><span data-b></span><b class="mj-esp"></b><span data-c></span><div class="mj-btns"><button type="button" data-g="pausa" aria-label="Pausar">' + IC.pausa + '</button><button type="button" data-g="son" aria-label="Quitar o poner sonido">' + IC.son + '</button><button type="button" data-g="full" aria-label="Pantalla completa">' + IC.full + "</button></div>");
    this.av = elem("div", "mj-aviso"); this.bj = elem("div", "mj-jefe", "<i></i>"); this.bt = elem("div", "mj-bot", "<span></span>"); this.pn = elem("div", "mj-panel"); this.tc = elem("div", "mj-tactil", '<div class="mj-pal"><i></i></div><div class="mj-ac"><button type="button" class="b2" aria-label="Acción">●</button><button type="button" class="b1" aria-label="Saltar">↑</button></div>'); el.append(this.hud, this.av, this.bj, this.bt, this.tc, this.pn);
    this.oye = []; const on = (o, e, f, x) => { o.addEventListener(e, f, x); this.oye.push(() => o.removeEventListener(e, f, x)) };
    on(el, "click", e => { const g = e.target.closest("[data-g]")?.dataset.g; if (g) this.boton(g) });
    const tecla = (e, v) => { if (!this.vivo() || e.target.closest?.("input,textarea,select,dialog") || e.ctrlKey || e.metaKey) return; if (v && (e.code === "KeyP" || e.code === "Escape")) { this.boton("pausa"); return } const k = TECLAS[e.code]; if (k && this.modo === "jugando" && !(k === "f" && e.target.closest?.("button") && e.code === "Enter")) { this.teclas[k] = v; e.preventDefault() } };
    on(window, "keydown", e => tecla(e, true)); on(window, "keyup", e => tecla(e, false)); on(window, "blur", () => { this.teclas = {}; if (this.modo === "jugando") this.boton("pausa") }); on(document, "visibilitychange", () => { if (document.hidden) { this.son?.cerrar(); if (this.modo === "jugando") this.boton("pausa") } });
    on(motor.cv, "pointerdown", e => { el.focus({ preventScroll: true }); if (e.pointerType === "mouse" && this.modo === "jugando") this.raton = true }); on(window, "pointerup", () => { this.raton = false });
    const P = this.tc.querySelector(".mj-pal"), bola = P.firstChild, mv = e => { const r = P.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 44, y = (e.clientY - r.top - r.height / 2) / 44, l = Math.max(1, hip(x, y)); this.pal = { x: Math.abs(x / l) < 0.2 ? 0 : x / l, y: Math.abs(y / l) < 0.2 ? 0 : -y / l }; bola.style.transform = `translate(${x / l * 36}px,${y / l * 36}px)` }, fin = () => { this.pal = { x: 0, y: 0 }; bola.style.transform = "" };
    on(P, "pointerdown", e => { P.setPointerCapture(e.pointerId); this.pid = e.pointerId; mv(e) }); on(P, "pointermove", e => { if (e.pointerId === this.pid) mv(e) }); on(P, "pointerup", e => { this.pid = null; fin(e) }); on(P, "pointercancel", () => { this.pid = null; fin() });
    for (const [c, k] of [[".b1", "s"], [".b2", "f"]]) { const b = this.tc.querySelector(c); on(b, "pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.teclas[k] = true }); for (const x of ["pointerup", "pointercancel"]) on(b, x, () => { this.teclas[k] = false }) } on(el, "contextmenu", e => e.preventDefault());
    this.ro = new ResizeObserver(() => { if (this.vivo()) { this.m.medir(el.clientWidth, el.clientHeight); this.pintar(0) } }); this.ro.observe(el);
    this.io = new IntersectionObserver(r => { this.visible = r[r.length - 1].isIntersecting; if (!this.visible && this.modo === "jugando") this.boton("pausa"); if (this.visible) this.arrancar() }); this.io.observe(el); this.visible = true;
    motor.alVolver = () => { this.vista = new Vista(motor, this.S); this.arrancar() };
    this.cargar(spec);
  }
  vivo() { return this.el.isConnected && this.m.cv.parentNode === this.el }
  // Cambia el juego que se ve. armar: se construye pieza por pieza a la vista.
  cargar(spec, { armar = true, panel = true } = {}) {
    this.s = spec; this.S = new Sim(spec); this.m.vaciar(); this.vista = new Vista(this.m, this.S); this.armar = armar; this.modo = "muestra"; this.desde = 0; this.son?.cerrar(); this.son = Object.assign(new Sonido(spec), { mudo: this.son?.mudo, c: this.son?.c, g: this.son?.g });
    this.tc.querySelector(".b1").hidden = ["nave", "carrera"].includes(spec.tipo); this.tc.querySelector(".b2").hidden = !(tieneTiro(spec) || spec.poder === "turbo"); this.panel(panel ? "inicio" : ""); this.arrancar();
  }
  panel(que) {
    const p = this.pn, S = this.S, s = this.s, tac = this.el.classList.contains("tactil"); p.replaceChildren(); p.style.display = que ? "" : "none"; this.el.classList.toggle("jugando", this.modo === "jugando"); this.hud.style.display = this.modo === "muestra" ? "none" : ""; this.bt.style.display = this.modo === "bot" ? "" : "none"; if (!que) return;
    const tit = elem("h2"), a = elem("p"), b = elem("p"), f = elem("div", "mj-fila"), bot = (t, g, si) => { const x = elem("button", si ? "si" : ""); x.type = "button"; x.textContent = t; x.dataset.g = g; f.append(x) };
    if (que === "inicio") { tit.textContent = s.titulo; a.textContent = `${s.historia} ${objetivo(s)}`; b.textContent = controles(s, tac); bot("Jugar", "jugar", 1); bot("Ver jugar a la IA", "bot") }
    if (que === "pausa") { tit.textContent = "En pausa"; a.textContent = objetivo(s); b.textContent = controles(s, tac); bot("Seguir", "seguir", 1); bot("Empezar de nuevo", "jugar") }
    if (que === "fin") { const g = S.estado === "gano"; tit.textContent = g ? "¡Ganaste!" : this.fueBot ? "La IA perdió esta vez" : "Fin del juego"; if (g && this.fueBot) tit.textContent = "La IA lo ganó"; a.textContent = `${S.msg ? S.msg + " " : ""}${S.puntos} puntos en ${Math.round(S.t)} segundos.`; bot(this.fueBot ? "Ahora juego yo" : "Jugar otra vez", "jugar", 1); bot("Ver jugar a la IA", "bot") }
    p.append(tit, a); if (b.textContent) p.append(b); p.append(f);
  }
  boton(g) {
    if (g === "jugar" || g === "bot") { this.S = new Sim(this.s); this.vista.S = this.S; this.vista.cam = null; this.vista.chispas = []; this.vista.yc = undefined; this.modo = g === "bot" ? "bot" : "jugando"; this.fueBot = g === "bot"; this.armar = false; this.teclas = {}; this.son.abrir(); this.panel(""); this.el.scrollIntoView({ block: "nearest" }); this.el.focus({ preventScroll: true }); this.arrancar() }
    if (g === "seguir") { this.modo = this.antes || "jugando"; this.son.abrir(); this.panel(""); this.el.focus({ preventScroll: true }); this.arrancar() }
    if (g === "pausa" && ["jugando", "bot"].includes(this.modo)) { this.antes = this.modo; this.modo = "pausa"; this.son.cerrar(); this.teclas = {}; this.panel("pausa") } else if (g === "pausa" && this.modo === "pausa") this.boton("seguir");
    if (g === "son") { this.son.mudo = !this.son.mudo; this.hud.querySelector('[data-g="son"]').innerHTML = this.son.mudo ? IC.mudo : IC.son }
    if (g === "full") { if (document.fullscreenElement) document.exitFullscreen(); else this.el.requestFullscreen?.().catch(() => { }) }
  }
  entrada() { const t = this.teclas, x = (t.d ? 1 : 0) - (t.i ? 1 : 0) || this.pal.x, y = (t.a ? 1 : 0) - (t.b ? 1 : 0) || this.pal.y, solo = ["nave", "carrera"].includes(this.s.tipo); return { x, y, salto: !!t.s, accion: !!(t.f || this.raton || (solo && t.s)) } }
  arrancar() { if (!this.raf && !this.cerrado) { this.ult = 0; this.raf = requestAnimationFrame(t => this.cuadro(t)) } }
  cuadro(t) {
    this.raf = 0; if (!this.vivo() || this.cerrado) return; const activo = this.modo === "jugando" || this.modo === "bot"; let ms = this.ult ? t - this.ult : 16; if (!this.visible || document.hidden) return;
    // En la vista previa basta con la mitad de cuadros; a los 14 s se queda quieta y ya no gasta nada.
    if (!activo && this.ult && ms < 30) { this.raf = requestAnimationFrame(q => this.cuadro(q)); return } this.ult = t; const dt = Math.min(0.1, ms / 1000);
    if (activo) {
      this.resto = Math.min(0.1, (this.resto || 0) + dt); while (this.resto >= DT) { this.resto -= DT; const i = this.modo === "bot" ? this.S.bot() : this.entrada(); if (i.plan) this.plan = i.plan; this.S.paso(i) } this.m.ritmo(ms); this.son.musica();
      if (this.S.ev.length) { this.vista.eventos(this.S.ev); for (const e of new Set(this.S.ev.map(e => e.e))) this.son.evento(e); this.S.ev = [] } if (this.S.estado !== "jugando" && !this.acaba) this.acaba = setTimeout(() => { this.acaba = 0; if (!this.vivo() || this.S.estado === "jugando") return; this.modo = "fin"; this.panel("fin"); this.son.cerrar(); this.alFin?.(this.S) }, 1500); this.marcador();
    } else this.desde += dt;
    this.pintar(dt); if (activo || this.modo === "fin" && this.desde < 4 || (this.modo === "muestra" && this.desde < (this.quieto ? 4 : 14))) this.raf = requestAnimationFrame(q => this.cuadro(q));
  }
  pintar(dt) { if (!this.vista || !this.el.clientWidth) return; this.m.medir(this.el.clientWidth, this.el.clientHeight); this.m.dibujar(this.vista.escena(dt, { armar: this.armar, muestra: this.modo === "muestra", quieto: this.quieto })) }
  marcador() {
    const S = this.S, s = this.s, T = s.tipo, H = this.hud, pon = (k, v) => { const e = H.querySelector(`[data-${k}]`); if (e.dataset.v !== v) { e.dataset.v = v; e.innerHTML = v } };
    pon("a", T === "carrera" ? `Puesto ${S.pos} de ${S.enem.length + 1}` : IC.vida + S.vidas); pon("b", T === "carrera" ? `Vuelta ${S.vuelta || 1} de ${S.vueltas}` : T === "arena" ? `Oleada ${Math.max(1, S.ola)} de ${S.olas}` : T === "nave" ? `Escuadrón ${Math.max(1, S.ola)} de ${S.olas}` : T === "corredor" ? `${Math.round(acota(-S.p.z / S.largo, 0, 1) * 100)} %` : T === "plataformas" ? `${Math.round(S.p.idx / (S.solidos.length - 1) * 100)} %` : `${IC.premio}${S.premios} de ${S.total}`); pon("c", `${S.puntos} puntos`);
    const av = S.cuenta > 0 ? String(Math.ceil(S.cuenta)) : S.aviso && S.t - S.tAviso < 1.7 ? S.aviso : ""; if (av) this.av.textContent = av; this.av.classList.toggle("on", !!av); this.bj.style.display = S.jefe && ["jugando", "bot", "pausa"].includes(this.modo) ? "" : "none"; if (S.jefe) this.bj.firstChild.style.width = Math.max(0, S.jefe.vida / S.jefe.max * 100) + "%"; if (this.modo === "bot" && this.t2 !== this.plan) { this.t2 = this.plan; this.bt.firstChild.textContent = "La IA piensa: " + this.plan }
  }
  cerrar() { this.cerrado = true; cancelAnimationFrame(this.raf); clearTimeout(this.acaba); this.son?.cerrar(); for (const f of this.oye) f(); this.ro.disconnect(); this.io.disconnect(); if (this.m.alVolver) this.m.alVolver = null; this.el.remove() }
}
/** Portada: una foto del juego, para mostrarlo sin tenerlo encendido. */
export function portada(motor, spec, w = 640, h = 400) { const S = new Sim(spec), V = new Vista(motor, S); for (let i = 0; i < 3; i++) V.escena(0.4, {}); return motor.foto(w, h, V.escena(0.1, {})) }
export { Motor };

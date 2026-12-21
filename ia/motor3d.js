// Motor 3D de Milisav IA. Escrito desde cero sobre WebGL2, sin librerías.
// Hecho para gastar poco: una sola llamada de dibujo por tipo de objeto, resolución que se ajusta sola
// y nada de trabajo cuando no se ve. Lo usan los juegos (juegos.js) y los modelos 3D (modelos3d.js).

/* ---------- Geometría: cada vértice son 10 números (posición, normal, color, brillo) ---------- */
export const FLOATS = 10;
const RAD = Math.PI / 180;

export function hexLineal(h) {
  const n = parseInt(String(h || "#888888").slice(1), 16) || 0;
  return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2));
}
// Matriz de giro (Y, luego X, luego Z) en grados.
function giro(r) {
  const [x, y, z] = (r || [0, 0, 0]).map(v => (v || 0) * RAD);
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  return [
    cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx,
    cx * sz, cx * cz, -sx,
    -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx,
  ];
}
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
const cara = (a, b, c) => norm([
  (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
  (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]);

// Superficie de revolución o rejilla: f(u,v) devuelve [posición, normal].
function rejilla(T, nu, nv, f) {
  const g = [];
  for (let j = 0; j <= nv; j++) { const fila = []; for (let i = 0; i <= nu; i++) fila.push(f(i / nu, j / nv)); g.push(fila) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], d = g[j + 1][i];
    T(a[0], b[0], c[0], a[1], b[1], c[1]); T(a[0], c[0], d[0], a[1], c[1], d[1]);
  }
}
// Un contorno plano (en X,Y) con grosor en Z.
function extruir(T, pts, fondo, centro) {
  const z = fondo / 2, n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    T([...centro, z], [...p, z], [...q, z]); T([...centro, -z], [...q, -z], [...p, -z]);
    T([...p, z], [...p, -z], [...q, -z]); T([...p, z], [...q, -z], [...q, z]);
  }
}
const pot = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

const FORMAS = {
  caja(T, [w, h, d], o) {
    // Caja con las aristas un poco biseladas: atrapan la luz y no se ven «de plástico».
    const m = Math.min(w, h, d), b = m * (o.bisel ?? 0.1), X = w / 2, Y = h / 2, Z = d / 2;
    const Q = (a, b2, c, e) => { T(a, b2, c); T(a, c, e) };
    const E = [X, Y, Z], I = [X - b, Y - b, Z - b];
    for (let eje = 0; eje < 3; eje++) for (const s of [1, -1]) {
      const u = (eje + 1) % 3, v = (eje + 2) % 3;
      const P = (a, c) => { const p = [0, 0, 0]; p[eje] = s * E[eje]; p[u] = a * I[u]; p[v] = c * I[v]; return p };
      const c = [P(1, 1), P(-1, 1), P(-1, -1), P(1, -1)];
      s > 0 ? Q(c[0], c[1], c[2], c[3]) : Q(c[3], c[2], c[1], c[0]);
      if (!b) continue;
      for (const t of [1, -1]) {                    // arista entre este eje y el siguiente
        const A = k => { const p = [0, 0, 0]; p[eje] = s * E[eje]; p[u] = t * I[u]; p[v] = k * I[v]; return p };
        const B = k => { const p = [0, 0, 0]; p[eje] = s * I[eje]; p[u] = t * E[u]; p[v] = k * I[v]; return p };
        s * t > 0 ? Q(A(1), A(-1), B(-1), B(1)) : Q(B(1), B(-1), A(-1), A(1));
      }
    }
    if (b) for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
      const a = [sx * E[0], sy * I[1], sz * I[2]], c = [sx * I[0], sy * E[1], sz * I[2]], e = [sx * I[0], sy * I[1], sz * E[2]];
      sx * sy * sz > 0 ? T(a, c, e) : T(e, c, a);
    }
  },
  suave(T, [w, h, d], o) {                          // bloque redondeado (superelipsoide)
    const e = o.blando ?? 0.45, k = o.d ?? 1;
    rejilla(T, Math.round(20 * k), Math.round(12 * k), (u, v) => {
      const a = (0.5 - v) * Math.PI, b = -u * 2 * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const p = [w / 2 * pot(ca, e) * pot(sb, e), h / 2 * pot(sa, e), d / 2 * pot(ca, e) * pot(cb, e)];
      return [p, norm([pot(ca, 2 - e) * pot(sb, 2 - e) / w, pot(sa, 2 - e) / h, pot(ca, 2 - e) * pot(cb, 2 - e) / d])];
    });
  },
  esfera(T, t, o) { FORMAS.suave(T, t, { ...o, blando: 1 }) },
  cilindro(T, [w, h, d], o) {
    const k = o.punta ?? 1, n = o.lados ?? 20, X = w / 2, Z = d / 2, Y = h / 2, c = i => [Math.sin(-i / n * 2 * Math.PI), Math.cos(-i / n * 2 * Math.PI)];
    const incl = (1 - k) * (X + Z) / 2 / (h || 1);
    for (let i = 0; i < n; i++) {
      const [s0, c0] = c(i), [s1, c1] = c(i + 1);
      const A = [s0 * X * k, Y, c0 * Z * k], B = [s1 * X * k, Y, c1 * Z * k], C = [s1 * X, -Y, c1 * Z], D = [s0 * X, -Y, c0 * Z];
      const nA = norm([s0 / X, incl / X, c0 / Z]), nB = norm([s1 / X, incl / X, c1 / Z]);
      const plano = n < 8 ? cara(A, B, C) : null;
      if (k > 0.001) T(A, B, C, plano || nA, plano || nB, plano || nB);
      T(A, C, D, plano || nA, plano || nB, plano || nA);
      if (k > 0.001) T([0, Y, 0], B, A);
      T([0, -Y, 0], D, C);
    }
  },
  cono(T, t, o) { FORMAS.cilindro(T, t, { ...o, punta: 0 }) },
  piramide(T, [w, h, d]) {
    const X = w / 2, Y = h / 2, Z = d / 2, a = [0, Y, 0], b = [[X, -Y, Z], [X, -Y, -Z], [-X, -Y, -Z], [-X, -Y, Z]];
    for (let i = 0; i < 4; i++) T(a, b[i], b[(i + 1) % 4]);
    T(b[0], b[3], b[2]); T(b[0], b[2], b[1]);
  },
  capsula(T, [w, h, d], o) {
    const r = Math.min(w, d) / 2, L = Math.max(0, h / 2 - r), n = 16, m = 10;
    rejilla(T, n, m + 1, (u, v0) => {
      const j = Math.round(v0 * (m + 1)), arriba = j <= m / 2, a = (0.5 - (arriba ? j : j - 1) / m) * Math.PI, b = -u * 2 * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a), sb = Math.sin(b), cb = Math.cos(b);
      return [[w / 2 * ca * sb, r * sa + (arriba ? L : -L), d / 2 * ca * cb], norm([ca * sb / w, sa / (2 * r), ca * cb / d])];
    });
  },
  anillo(T, [w, h, d], o) {                         // rosca acostada; h es el grosor
    const g = Math.min(h / 2, w / 4, d / 4), X = w / 2 - g, Z = d / 2 - g;
    rejilla(T, 26, 10, (u, v) => {
      const a = -u * 2 * Math.PI, b = v * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a), cb = Math.cos(b), sb = Math.sin(b);
      return [[s * (X + g * cb), -g * sb, c * (Z + g * cb)], [s * cb, -sb, c * cb]];
    });
  },
  cuna(T, [w, h, d]) {                              // rampa: alta atrás (-Z), baja adelante (+Z)
    const X = w / 2, Y = h / 2, Z = d / 2, A = [-X, -Y, Z], B = [X, -Y, Z], C = [X, -Y, -Z], D = [-X, -Y, -Z], E = [X, Y, -Z], F = [-X, Y, -Z];
    T(A, B, E); T(A, E, F); T(D, F, E); T(D, E, C); T(A, D, C); T(A, C, B); T(B, C, E); T(A, F, D);
  },
  estrella(T, [w, h, d]) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.42 : 1; pts.push([-Math.sin(a) * r * w / 2, Math.cos(a) * r * h / 2]) }
    // Con el centro abultado, para que cada punta tenga dos caras.
    const z = d / 2;
    for (let i = 0; i < 10; i++) { const p = pts[i], q = pts[(i + 1) % 10]; T([0, 0, z], [...p, 0], [...q, 0]); T([0, 0, -z], [...q, 0], [...p, 0]) }
  },
  corazon(T, [w, h, d]) {
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = -i / 28 * 2 * Math.PI, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      pts.push([x / 33 * w, (y + 2.5) / 29.5 * h]);
    }
    const z = d / 2;
    for (let i = 0; i < 28; i++) {
      const p = pts[i], q = pts[(i + 1) % 28], c = [0, h * 0.06], A = [p[0] * 0.72, p[1] * 0.72 + h * 0.02], B = [q[0] * 0.72, q[1] * 0.72 + h * 0.02];
      for (const s of [1, -1]) {
        const o = (a, b, e) => (s > 0 ? T(a, b, e) : T(e, b, a));
        o([...c, s * z], [...A, s * z], [...B, s * z]); o([...A, s * z], [...p, 0], [...q, 0]); o([...A, s * z], [...q, 0], [...B, s * z]);
      }
    }
  },
  torno(T, [w, h, d], o) {                          // perfil [radio, altura] de 0 a 1, de abajo hacia arriba
    const pf = o.perfil || [[0, 0], [1, 0], [1, 1], [0, 1]], n = 24;
    for (let j = 0; j < pf.length - 1; j++) {
      const [r0, y0] = pf[j], [r1, y1] = pf[j + 1], nr = (y1 - y0) * h, ny = -(r1 - r0) * w / 2;
      for (let i = 0; i < n; i++) {
        const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI;
        const V = (r, y, g) => [Math.sin(g) * r * w / 2, (y - 0.5) * h, Math.cos(g) * r * d / 2], N = g => norm([Math.sin(g) * nr, ny, Math.cos(g) * nr]);
        if (r0 > 0) T(V(r0, y0, a), V(r0, y0, b), V(r1, y1, b), N(a), N(b), N(b));
        if (r1 > 0) T(V(r0, y0, a), V(r1, y1, b), V(r1, y1, a), N(a), N(b), N(a));
      }
    }
  },
  poligono(T, [w, h, d], o) { extruir(T, (o.pts || []).map(([x, y]) => [x * w, y * h]), d, o.centro || [0, 0]) },
};
export const NOMBRES_FORMAS = Object.keys(FORMAS);

/**
 * Convierte piezas en triángulos.
 * pieza: {f forma, p [x,y,z] centro, t [ancho,alto,fondo], r [grados], c "#color", brillo, espejo, g grupo}
 */
export function construir(piezas) {
  const grupos = {}, lim = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  let tri = 0;
  for (const z of piezas) {
    const F = FORMAS[z.f] || FORMAS.caja, t = z.t || [1, 1, 1], p = z.p || [0, 0, 0], col = hexLineal(z.c), e = z.brillo ? 1 : 0;
    for (const lado of z.espejo ? [1, -1] : [1]) {
      const M = giro(z.r), g = z.g ? (lado < 0 ? z.g.replace("i", "d") : z.g) : "cuerpo";
      const out = grupos[g] ||= [];
      const pos = v => [(M[0] * v[0] + M[1] * v[1] + M[2] * v[2] + p[0]) * lado, M[3] * v[0] + M[4] * v[1] + M[5] * v[2] + p[1], M[6] * v[0] + M[7] * v[1] + M[8] * v[2] + p[2]];
      const dir = v => [(M[0] * v[0] + M[1] * v[1] + M[2] * v[2]) * lado, M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
      F((a, b, c, na, nb, nc) => {
        const A = pos(a), B = pos(b), C = pos(c);
        const area = Math.hypot((B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]));
        if (!(area > 1e-9)) return;                 // triángulo sin superficie
        const n = na ? null : dir(cara(a, b, c));
        const V = lado > 0 ? [[A, na], [B, nb], [C, nc]] : [[A, na], [C, nc], [B, nb]];
        for (const [q, m] of V) {
          const w = n || dir(m);
          out.push(q[0], q[1], q[2], w[0], w[1], w[2], col[0], col[1], col[2], e);
          for (let i = 0; i < 3; i++) { if (q[i] < lim.min[i]) lim.min[i] = q[i]; if (q[i] > lim.max[i]) lim.max[i] = q[i] }
        }
        tri++;
      }, t, z);
    }
  }
  if (!tri) lim.min = lim.max = [0, 0, 0];
  for (const k in grupos) grupos[k] = new Float32Array(grupos[k]);
  return { grupos, lim, tri };
}

/* ---------- Matrices ---------- */
// Matriz de un objeto en 12 números (3 filas): posición, giros en radianes (Y, X, Z) y escala.
export function matriz(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
  const cx = Math.cos(rx), s1 = Math.sin(rx), cy = Math.cos(ry), s2 = Math.sin(ry), cz = Math.cos(rz), s3 = Math.sin(rz);
  return [
    (cy * cz + s2 * s1 * s3) * sx, (-cy * s3 + s2 * s1 * cz) * sy, s2 * cx * sz, x,
    cx * s3 * sx, cx * cz * sy, -s1 * sz, y,
    (-s2 * cz + cy * s1 * s3) * sx, (s2 * s3 + cy * s1 * cz) * sy, cy * cx * sz, z,
  ];
}
export function porMatriz(a, b) {
  const o = new Array(12);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
  return o;
}
function mul4(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function mirar(e, c, up = [0, 1, 0]) {
  const f = norm([c[0] - e[0], c[1] - e[1], c[2] - e[2]]);
  const s = norm([f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]);
  const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
  const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return { m: new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -d(s, e), -d(u, e), d(f, e), 1]), f, s, u };
}

/* ---------- Programas de la tarjeta gráfica ---------- */
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c;
layout(location=3) in vec4 a0; layout(location=4) in vec4 a1; layout(location=5) in vec4 a2; layout(location=6) in vec4 t;
uniform mat4 vp, lp; out vec3 wp, wn; out vec4 col; out vec3 sp;
void main(){
  vec4 P=vec4(p,1.); wp=vec3(dot(a0,P),dot(a1,P),dot(a2,P));
  mat3 M=mat3(a0.x,a1.x,a2.x,a0.y,a1.y,a2.y,a0.z,a1.z,a2.z);
  wn=M*(n/max(vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2])),1e-6));
  col=vec4(mix(c.rgb,t.rgb,t.a),c.a); vec4 q=lp*vec4(wp,1.); sp=q.xyz*.5+.5;
  gl_Position=vp*vec4(wp,1.);
}`;
const FS = `#version 300 es
precision highp float; precision mediump sampler2DShadow;
in vec3 wp, wn; in vec4 col; in vec3 sp; out vec4 o;
uniform vec3 sol, luz, cielo, suelo, niebla, ojo; uniform vec2 fr; uniform float sombra; uniform sampler2DShadow sm;
void main(){
  vec3 N=normalize(wn), V=normalize(ojo-wp); float d=max(dot(N,sol),0.), s=1.;
  if(sombra>0. && d>0. && all(greaterThan(sp,vec3(0.))) && all(lessThan(sp,vec3(1.)))){
    float b=.0018+.0075*(1.-d), e=1./sombra; s=0.;
    s+=texture(sm,vec3(sp.xy+vec2(-e,-e)*.7,sp.z-b)); s+=texture(sm,vec3(sp.xy+vec2(e,-e)*.7,sp.z-b));
    s+=texture(sm,vec3(sp.xy+vec2(-e,e)*.7,sp.z-b)); s+=texture(sm,vec3(sp.xy+vec2(e,e)*.7,sp.z-b)); s*=.25;
  }
  vec3 amb=mix(suelo,cielo,N.y*.5+.5);
  vec3 L=col.rgb*(amb+luz*d*s);
  L+=pow(max(dot(N,normalize(sol+V)),0.),40.)*.16*s*luz;
  L+=pow(1.-max(dot(N,V),0.),3.)*.22*cielo*(.35+col.rgb);
  L=mix(L,col.rgb*1.35+.08,col.a);
  float f=smoothstep(fr.x,fr.y,distance(ojo,wp)); L=mix(L,niebla,f);
  L=L/(1.+max(max(L.r,L.g),L.b)*.18);
  o=vec4(pow(L,vec3(1./2.2)),1.);
}`;
const VSS = `#version 300 es
layout(location=0) in vec3 p; layout(location=3) in vec4 a0; layout(location=4) in vec4 a1; layout(location=5) in vec4 a2;
uniform mat4 lp; void main(){ vec4 P=vec4(p,1.); gl_Position=lp*vec4(dot(a0,P),dot(a1,P),dot(a2,P),1.); }`;
const FSS = `#version 300 es
precision mediump float; void main(){}`;
const VSC = `#version 300 es
out vec2 q; void main(){ q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(q,.9999,1.); }`;
const FSC = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform vec3 F,S,U,alto,bajo,sol,luz; uniform vec2 a; uniform float est;
float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){ vec3 d=normalize(F+S*q.x*a.x+U*q.y*a.y); float k=pow(clamp(d.y*1.35+.08,0.,1.),.62);
  vec3 c=mix(bajo,alto,k); float g=max(dot(d,sol),0.); c+=luz*(pow(g,900.)*3.+pow(g,24.)*.14);
  if(est>0.){ vec3 e=floor(d*240.); float r=h(e); c+=step(.9975,r)*est*(.4+.6*fract(r*913.))*smoothstep(-.05,.25,d.y+est*.4); }
  o=vec4(pow(c/(1.+max(max(c.r,c.g),c.b)*.18),vec3(1./2.2)),1.); }`;

export class Motor {
  constructor(lienzo) {
    this.cv = lienzo;
    const gl = this.gl = lienzo.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
    if (!gl) throw new Error("SIN_WEBGL");
    this.escala = 1; this.conSombra = true; this.ms = 16; this.cuadros = 0; this.mallas = new Map(); this.perdido = false;
    lienzo.addEventListener("webglcontextlost", e => { e.preventDefault(); this.perdido = true });
    lienzo.addEventListener("webglcontextrestored", () => { this.mallas.clear(); this.iniciar(); this.perdido = false; this.alVolver?.() });
    this.iniciar();
  }
  iniciar() {
    const gl = this.gl;
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("Shader: " + gl.getShaderInfoLog(h));
        gl.attachShader(p, h);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("Programa: " + gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) }
      return { p, u };
    };
    this.P = prog(VS, FS); this.PS = prog(VSS, FSS); this.PC = prog(VSC, FSC);
    this.vacio = gl.createVertexArray();
    this.SM = 1024;
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  // Sube una malla una sola vez; después se reutiliza por su nombre.
  malla(nombre, datos) {
    let m = this.mallas.get(nombre);
    if (m) return m;
    const gl = this.gl, d = typeof datos === "function" ? datos() : datos;
    m = { n: d.length / FLOATS, vao: gl.createVertexArray(), vbo: gl.createBuffer(), ibo: gl.createBuffer(), cap: 0, lista: [] };
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, o) }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.ibo);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(3 + i, 1) }
    gl.bindVertexArray(null);
    this.mallas.set(nombre, m);
    return m;
  }
  vaciar() {
    const gl = this.gl;
    for (const m of this.mallas.values()) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vbo); gl.deleteBuffer(m.ibo) }
    this.mallas.clear();
  }
  medir(w, h) {
    const d = Math.min(globalThis.devicePixelRatio || 1, 2) * this.escala, W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H }
  }
  // Si el equipo no alcanza a 45 cuadros por segundo baja la resolución y, al final, quita las sombras.
  ritmo(ms) {
    this.ms += (Math.min(ms, 100) - this.ms) * 0.05;
    if (++this.cuadros < 45) return;
    if (this.ms > 23) {
      if (this.escala > 0.5) this.escala = Math.max(0.5, this.escala - 0.2); else if (this.conSombra) this.conSombra = false; else return;
      this.cuadros = 0; this.ms = 16;
    }
  }
  /**
   * Dibuja un cuadro. e: {ojo, mira, fov, amb, foco, alcance, cosas: [[malla, matriz12, [r,g,b,mezcla]?]]}
   */
  dibujar(e) {
    const gl = this.gl;
    if (this.perdido || gl.isContextLost()) return;
    const W = this.cv.width, H = this.cv.height, A = e.amb, asp = W / H;
    // En pantallas verticales se abre el ángulo para que quepa lo mismo a lo ancho.
    let tf = Math.tan((e.fov || 50) * RAD / 2);
    if (asp < 1.2) tf *= Math.min(1.9, 1.2 / asp);
    const cerca = 0.1, lejos = 400, v = mirar(e.ojo, e.mira);
    const pr = new Float32Array([1 / (tf * asp), 0, 0, 0, 0, 1 / tf, 0, 0, 0, 0, (lejos + cerca) / (cerca - lejos), -1, 0, 0, 2 * lejos * cerca / (cerca - lejos), 0]);
    const vp = mul4(pr, v.m), sol = norm(A.sol), R = e.alcance || 26, c = e.foco || e.mira;
    // La sombra se mueve en pasos de un píxel, para que no tiemble al caminar.
    const lv = mirar([sol[0] * 60, sol[1] * 60, sol[2] * 60], [0, 0, 0], [0, 0, 1]);
    const px = 2 * R / this.SM, cx = Math.round((lv.m[0] * c[0] + lv.m[4] * c[1] + lv.m[8] * c[2]) / px) * px, cy = Math.round((lv.m[1] * c[0] + lv.m[5] * c[1] + lv.m[9] * c[2]) / px) * px, cz = lv.m[2] * c[0] + lv.m[6] * c[1] + lv.m[10] * c[2] + lv.m[14];
    const lo = new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / 60, 0, -cx / R, -cy / R, cz / 60, 1]);
    const lp = mul4(lo, lv.m);

    const uso = [];
    for (const [m, mat, t] of e.cosas) {
      if (!m || !m.n) continue;
      if (!m.lista.length) uso.push(m);
      m.lista.push(mat[0], mat[1], mat[2], mat[3], mat[4], mat[5], mat[6], mat[7], mat[8], mat[9], mat[10], mat[11], t ? t[0] : 0, t ? t[1] : 0, t ? t[2] : 0, t ? t[3] : 0);
    }
    for (const m of uso) {
      const n = m.lista.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.ibo);
      if (n > m.cap) { m.cap = Math.max(64, Math.ceil(n * 1.5)); m.arr = new Float32Array(m.cap); gl.bufferData(gl.ARRAY_BUFFER, m.cap * 4, gl.DYNAMIC_DRAW) }
      m.arr.set(m.lista); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.arr, 0, n);
      m.cuantos = n / 16; m.lista.length = 0;
    }
    if (this.conSombra) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.SM, this.SM); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.PS.p); gl.uniformMatrix4fv(this.PS.u.lp, false, lp);
      for (const m of uso) { gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.cuantos) }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    const u = this.P.u;
    gl.useProgram(this.P.p);
    gl.uniformMatrix4fv(u.vp, false, vp); gl.uniformMatrix4fv(u.lp, false, lp);
    gl.uniform3fv(u.sol, sol); gl.uniform3fv(u.luz, A.luz); gl.uniform3fv(u.cielo, A.cielo); gl.uniform3fv(u.suelo, A.suelo); gl.uniform3fv(u.niebla, A.bajo);
    gl.uniform3fv(u.ojo, e.ojo); gl.uniform2fv(u.fr, A.niebla); gl.uniform1f(u.sombra, this.conSombra ? this.SM : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.sm, 0);
    for (const m of uso) { gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.cuantos) }
    const k = this.PC.u;
    gl.useProgram(this.PC.p); gl.bindVertexArray(this.vacio); gl.depthFunc(gl.LEQUAL);
    gl.uniform3fv(k.F, v.f); gl.uniform3fv(k.S, v.s); gl.uniform3fv(k.U, v.u); gl.uniform2f(k.a, tf * asp, tf);
    gl.uniform3fv(k.alto, A.alto); gl.uniform3fv(k.bajo, A.bajo); gl.uniform3fv(k.sol, sol); gl.uniform3fv(k.luz, A.luz); gl.uniform1f(k.est, A.estrellas || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); gl.bindVertexArray(null);
    this.vp = vp;
  }
  // Foto fija (portada): se dibuja y se copia en el mismo instante.
  foto(w, h, escena, tipo = "image/jpeg") {
    const antes = [this.cv.width, this.cv.height];
    this.cv.width = w; this.cv.height = h;
    this.dibujar(escena);
    const url = this.cv.toDataURL(tipo, 0.86);
    [this.cv.width, this.cv.height] = antes;
    return url;
  }
}

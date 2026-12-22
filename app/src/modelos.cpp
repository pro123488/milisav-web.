#include "modelos.h"
#include "datos.inc"
#include "regla.h"
#include <algorithm>
static const double PI = 3.14159265358979323846;
const Json& datos() { static const Json j = [] { Txt s; for (auto* p : DATOS) s += p; return Json::leer(s); }(); return j; }

/* ==================== Colores ==================== */
Txt hex(const Txt& c) { const Json& v = datos()["colores"][c]; if (v.esTxt()) return v.txt(); if (c.size() == 7 && c[0] == '#') { bool ok = true; for (int i = 1; i < 7; i++) ok &= isxdigit((unsigned char)c[i]) != 0; if (ok) return c; } return datos()["colores"]["gris"].txt(); }
static std::array<int, 3> rgb(const Txt& h) { long n = strtol(h.size() > 1 ? h.c_str() + 1 : "888888", nullptr, 16); return {int(n >> 16 & 255), int(n >> 8 & 255), int(n & 255)}; }
std::array<float, 3> hexLineal(const Txt& h) { auto c = rgb(h); std::array<float, 3> r; for (int i = 0; i < 3; i++) r[i] = (float)std::pow(c[i] / 255.0, 2.2); return r; }
Txt tono(const Txt& h, double k) { auto c = rgb(hex(h)); Txt o = "#"; for (int v : c) o += fmt("%02x", (int)std::lround(k > 0 ? v + (255 - v) * k : v * (1 + k))); return o; }

/* ==================== Geometría ==================== */
struct M3 { double m[9]; V3 por(V3 v) const { return {m[0] * v.x + m[1] * v.y + m[2] * v.z, m[3] * v.x + m[4] * v.y + m[5] * v.z, m[6] * v.x + m[7] * v.y + m[8] * v.z}; } };
static M3 giro(V3 r) { r = r * (PI / 180); double cx = cos(r.x), sx = sin(r.x), cy = cos(r.y), sy = sin(r.y), cz = cos(r.z), sz = sin(r.z); return {{cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx}}; }
static double pot(double v, double e) { return (v > 0) - (v < 0) ? ((v > 0) - (v < 0)) * std::pow(std::fabs(v), e) : 0; }
struct VN { V3 p, n; };
double detalle = 1; static int cortes(double n, int m) { return detalle == 1 ? (int)std::lround(n) : std::max(m, (int)std::lround(n * detalle)); }
struct Trazo {                                                    // recibe triángulos y los guarda ya colocados
  Vertices* o[2]; M3 M; V3 p; int lados; std::array<float, 3> col; float e; Figura& F;
  void tri(V3 a, V3 b, V3 c, const V3* na, const V3* nb, const V3* nc) {
    for (int l = 0; l < lados; l++) {
      double s = l ? -1 : 1; auto pos = [&](V3 v) { v = M.por(v) + p; v.x *= s; return v; }; auto dir = [&](V3 v) { v = M.por(v); v.x *= s; return v; };
      V3 A = pos(a), B = pos(b), C = pos(c); if (!(largo3(cruz(B - A, C - A)) > 1e-9)) continue;
      V3 pl; if (!na) pl = dir(unidad(cruz(b - a, c - a))); const V3 *P[3] = {&A, &B, &C}, *N[3] = {na, nb, nc}; if (l) std::swap(P[1], P[2]), std::swap(N[1], N[2]);
      for (int k = 0; k < 3; k++) { V3 q = *P[k], w = na ? dir(*N[k]) : pl; float v[10] = {(float)q.x, (float)q.y, (float)q.z, (float)w.x, (float)w.y, (float)w.z, col[0], col[1], col[2], e}; o[l]->insert(o[l]->end(), v, v + 10); for (int i = 0; i < 3; i++) { F.min[i] = std::min(F.min[i], q[i]); F.max[i] = std::max(F.max[i], q[i]); } } F.tri++;
    }
  }
  void T(V3 a, V3 b, V3 c) { tri(a, b, c, nullptr, nullptr, nullptr); } void T(VN a, VN b, VN c) { tri(a.p, b.p, c.p, &a.n, &b.n, &c.n); }
};
template <class F> static void rejilla(Trazo& t, int nu, int nv, F f) {
  vector<VN> g((nu + 1) * (nv + 1)); for (int j = 0; j <= nv; j++) for (int i = 0; i <= nu; i++) g[j * (nu + 1) + i] = f((double)i / nu, (double)j / nv);
  for (int j = 0; j < nv; j++) for (int i = 0; i < nu; i++) { auto &a = g[j * (nu + 1) + i], &b = g[j * (nu + 1) + i + 1], &c = g[(j + 1) * (nu + 1) + i + 1], &d = g[(j + 1) * (nu + 1) + i]; t.T(a, b, c); t.T(a, c, d); }
}
static void forma(Trazo& T, const Pieza& z, Txt f) {
  double w = z.t.x, h = z.t.y, d = z.t.z, X = w / 2, Y = h / 2, Z = d / 2, blando = z.blando < 0 ? 0.45 : z.blando, punta = z.punta;
  if (f == "esfera") f = "suave", blando = 1; if (f == "cono") f = "cilindro", punta = 0;
  if (f == "suave") {
    double e = blando; rejilla(T, std::max(3, cortes(20 * z.d, 6)), std::max(2, cortes(12 * z.d, 4)), [&](double u, double v) { double a = (0.5 - v) * PI, b = -u * 2 * PI, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b); return VN{{w / 2 * pot(ca, e) * pot(sb, e), h / 2 * pot(sa, e), d / 2 * pot(ca, e) * pot(cb, e)}, unidad({pot(ca, 2 - e) * pot(sb, 2 - e) / w, pot(sa, 2 - e) / h, pot(ca, 2 - e) * pot(cb, 2 - e) / d})}; });
  } else if (f == "cilindro") {
    double k = punta, incl = (1 - k) * (X + Z) / 2 / (h ? h : 1); int n = z.lados > 12 ? cortes(z.lados, 10) : z.lados;
    for (int i = 0; i < n; i++) {
      double a0 = -(double)i / n * 2 * PI, a1 = -(double)(i + 1) / n * 2 * PI, s0 = sin(a0), c0 = cos(a0), s1 = sin(a1), c1 = cos(a1);
      V3 A{s0 * X * k, Y, c0 * Z * k}, B{s1 * X * k, Y, c1 * Z * k}, C{s1 * X, -Y, c1 * Z}, D{s0 * X, -Y, c0 * Z}, nA = unidad({s0 / X, incl / X, c0 / Z}), nB = unidad({s1 / X, incl / X, c1 / Z});
      if (n < 8) nA = nB = k > 0.001 ? unidad(cruz(B - A, C - A)) : unidad(cruz(C - A, D - A)); if (k > 0.001) T.T(VN{A, nA}, VN{B, nB}, VN{C, nB}); T.T(VN{A, nA}, VN{C, nB}, VN{D, nA}); if (k > 0.001) T.T({0, Y, 0}, B, A); T.T({0, -Y, 0}, D, C);
    }
  } else if (f == "piramide") { V3 a{0, Y, 0}, b[4] = {{X, -Y, Z}, {X, -Y, -Z}, {-X, -Y, -Z}, {-X, -Y, Z}}; for (int i = 0; i < 4; i++) T.T(a, b[i], b[(i + 1) % 4]); T.T(b[0], b[3], b[2]); T.T(b[0], b[2], b[1]);
  } else if (f == "capsula") {
    double r = std::min(w, d) / 2, L = std::max(0.0, h / 2 - r); const int m = detalle < 1 ? 6 : 10;
    rejilla(T, cortes(16, 8), m + 1, [&](double u, double v0) { int j = (int)std::lround(v0 * (m + 1)); bool ar = j <= m / 2; double a = (0.5 - (double)(ar ? j : j - 1) / m) * PI, b = -u * 2 * PI, ca = cos(a), sa = sin(a), sb = sin(b), cb = cos(b); return VN{{w / 2 * ca * sb, r * sa + (ar ? L : -L), d / 2 * ca * cb}, unidad({ca * sb / w, sa / (2 * r), ca * cb / d})}; });
  } else if (f == "anillo") {
    double g = std::min({h / 2, w / 4, d / 4}), A = w / 2 - g, B = d / 2 - g; rejilla(T, cortes(26, 12), cortes(10, 5), [&](double u, double v) { double a = -u * 2 * PI, b = v * 2 * PI, s = sin(a), c = cos(a), cb = cos(b), sb = sin(b); return VN{{s * (A + g * cb), -g * sb, c * (B + g * cb)}, {s * cb, -sb, c * cb}}; });
  } else if (f == "cuna") { V3 A{-X, -Y, Z}, B{X, -Y, Z}, C{X, -Y, -Z}, D{-X, -Y, -Z}, E{X, Y, -Z}, F{-X, Y, -Z}; T.T(A, B, E); T.T(A, E, F); T.T(D, F, E); T.T(D, E, C); T.T(A, D, C); T.T(A, C, B); T.T(B, C, E); T.T(A, F, D);
  } else if (f == "estrella") { V3 p[10]; for (int i = 0; i < 10; i++) { double a = i * PI / 5, r = i % 2 ? 0.42 : 1; p[i] = {-sin(a) * r * w / 2, cos(a) * r * h / 2, 0}; } for (int i = 0; i < 10; i++) { V3 a = p[i], b = p[(i + 1) % 10]; T.T({0, 0, Z}, a, b); T.T({0, 0, -Z}, b, a); }
  } else if (f == "corazon") {
    V3 p[28]; for (int i = 0; i < 28; i++) { double a = -(double)i / 28 * 2 * PI; p[i] = {16 * pow(sin(a), 3) / 33 * w, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2.5) / 29.5 * h, 0}; }
    for (int i = 0; i < 28; i++) { V3 a = p[i], b = p[(i + 1) % 28]; for (int s : {1, -1}) { V3 c{0, h * 0.06, s * Z}, A{a.x * 0.72, a.y * 0.72 + h * 0.02, s * Z}, B{b.x * 0.72, b.y * 0.72 + h * 0.02, s * Z}; auto o = [&](V3 x, V3 y, V3 q) { s > 0 ? T.T(x, y, q) : T.T(q, y, x); }; o(c, A, B); o(A, a, b); o(A, b, B); } }
  } else if (f == "torno") {
    static const vector<std::array<double, 2>> def = {{0, 0}, {1, 0}, {1, 1}, {0, 1}}; auto& pf = z.perfil.empty() ? def : z.perfil; const int n = cortes(24, 10);
    for (size_t j = 0; j + 1 < pf.size(); j++) { double r0 = pf[j][0], y0 = pf[j][1], r1 = pf[j + 1][0], y1 = pf[j + 1][1], nr = (y1 - y0) * h, ny = -(r1 - r0) * w / 2; for (int i = 0; i < n; i++) { double a = (double)i / n * 2 * PI, b = (double)(i + 1) / n * 2 * PI; auto V = [&](double r, double y, double g) { return VN{{sin(g) * r * w / 2, (y - 0.5) * h, cos(g) * r * d / 2}, unidad({sin(g) * nr, ny, cos(g) * nr})}; }; if (r0 > 0) T.T(V(r0, y0, a), V(r0, y0, b), V(r1, y1, b)); if (r1 > 0) T.T(V(r0, y0, a), V(r1, y1, b), V(r1, y1, a)); } }
  } else if (f == "poligono") {
    int n = (int)z.pts.size(); V3 c{z.centro[0], z.centro[1], Z}, c2 = c; c2.z = -Z; for (int i = 0; i < n; i++) { V3 p{z.pts[i][0] * w, z.pts[i][1] * h, Z}, q{z.pts[(i + 1) % n][0] * w, z.pts[(i + 1) % n][1] * h, Z}, p2 = p, q2 = q; p2.z = q2.z = -Z; T.T(c, p, q); T.T(c2, q2, p2); T.T(p, p2, q2); T.T(p, q2, q); }
  } else {                                                         // caja con aristas biseladas
    double m = std::min({w, h, d}), b = m * z.bisel; V3 E{X, Y, Z}, I{X - b, Y - b, Z - b}; auto Q = [&](V3 a, V3 q, V3 c, V3 e) { T.T(a, q, c); T.T(a, c, e); };
    for (int j = 0; j < 3; j++) for (int s : {1, -1}) {
      int u = (j + 1) % 3, v = (j + 2) % 3; auto P = [&](double a, double c) { V3 p; p[j] = s * E[j]; p[u] = a * I[u]; p[v] = c * I[v]; return p; }; V3 c[4] = {P(1, 1), P(-1, 1), P(-1, -1), P(1, -1)}; s > 0 ? Q(c[0], c[1], c[2], c[3]) : Q(c[3], c[2], c[1], c[0]); if (b <= 0) continue;
      for (int t : {1, -1}) { auto A = [&](double k) { V3 p; p[j] = s * E[j]; p[u] = t * I[u]; p[v] = k * I[v]; return p; }; auto B = [&](double k) { V3 p; p[j] = s * I[j]; p[u] = t * E[u]; p[v] = k * I[v]; return p; }; s * t > 0 ? Q(A(1), A(-1), B(-1), B(1)) : Q(B(1), B(-1), A(-1), A(1)); }
    }
    if (b > 0) for (int sx : {1, -1}) for (int sy : {1, -1}) for (int sz : {1, -1}) { V3 a{sx * E.x, sy * I.y, sz * I.z}, c{sx * I.x, sy * E.y, sz * I.z}, e{sx * I.x, sy * I.y, sz * E.z}; sx * sy * sz > 0 ? T.T(a, c, e) : T.T(e, c, a); }
  }
}
Figura construir(const vector<Pieza>& ps) {
  Figura F; F.min = {1e30, 1e30, 1e30}; F.max = {-1e30, -1e30, -1e30};
  for (auto& z : ps) { Txt g = z.g.empty() ? "cuerpo" : z.g, g2 = g; if (!z.g.empty()) { auto i = g2.find('i'); if (i != Txt::npos) g2[i] = 'd'; } Vertices &a = F.grupos[g], &b = z.espejo ? F.grupos[g2] : a; Trazo T{{&a, &b}, giro(z.r), z.p, z.espejo ? 2 : 1, hexLineal(z.c), z.brillo ? 1.f : 0.f, F}; forma(T, z, z.f); }
  if (!F.tri) F.min = F.max = V3{}; return F;
}

/* ==================== Diseños ==================== */
static V3 v3(const Json& j, V3 d = {}) { if (j.esLista()) for (int i = 0; i < 3; i++) if (j[(size_t)i].esNum()) d[i] = j[(size_t)i].num(); return d; }
static Txt colorSim(const Txt& c, const Txt* k) { if (c.size() == 2 && c[0] == '@') return k[c[1] - 'a']; if (c.size() > 2 && c[0] == 'T' && c[1] == '|') { size_t u = c.rfind('|'); return tono(colorSim(c.substr(2, u - 2), k), atof(c.c_str() + u + 1)); } return c; }
static vector<Pieza> piezasDatos(const Json& l, const Txt* k) {
  vector<Pieza> r; for (auto& j : l.l) { Pieza p; p.f = j[(size_t)0].txt(); p.p = v3(j[1]); p.t = v3(j[2]); p.c = colorSim(j[3].txt(), k); const Json& o = j[4]; for (auto& [n, v] : o.o) { if (n == "r") p.r = v3(v); else if (n == "blando") p.blando = v.num(); else if (n == "d") p.d = v.num(); else if (n == "bisel") p.bisel = v.num(); else if (n == "punta") p.punta = v.num(); else if (n == "lados") p.lados = (int)v.num(); else if (n == "g") p.g = v.txt(); else if (n == "espejo") p.espejo = true; else if (n == "brillo") p.brillo = true; else if (n == "centro") p.centro = {v[(size_t)0].num(), v[1].num()}; else if (n == "perfil" || n == "pts") for (auto& q : v.l) (n == "pts" ? p.pts : p.perfil).push_back({q[(size_t)0].num(), q[1].num()}); } r.push_back(std::move(p)); }
  return r;
}
bool existe(const Txt& d) { return datos()["disenos"][d].esObj(); }
const vector<Txt>& lista(const char* c) { static std::map<Txt, vector<Txt>> m = [] { std::map<Txt, vector<Txt>> r; for (const char* k : {"personajes", "vehiculos", "objetos"}) for (auto& v : datos()[k].l) r[k].push_back(v.txt()); for (const char* k : {"disenos", "colores", "accesorios", "mundos"}) for (auto& p : datos()[k].o) r[k].push_back(p.first); return r; }(); return m[c]; }
Txt colorBase(const Txt& d, int i) { return datos()["disenos"][d]["c"][(size_t)i].txt(); } Txt patronDe(const Txt& d) { return datos()["disenos"][d]["r"].txt(); } Txt patronAcc(const Txt& a) { return datos()["accesorios"][a]["r"].txt(); }
bool en(const vector<Txt>& l, const Txt& v) { return std::find(l.begin(), l.end(), v) != l.end(); }

static vector<Pieza> piezasSueltas(const Modelo& m) { vector<Pieza> r; for (auto& p : m.piezas) { Pieza q; q.f = p.forma; q.p = p.pos; q.t = p.tam; q.r = p.giro; q.c = hex(p.color); q.espejo = p.espejo && std::fabs(p.pos.x) > 0.01; q.brillo = p.brilla; r.push_back(q); } return r; }
static Anclas guiaDe(const Modelo& m) {
  Anclas A; const Json& D = datos()["disenos"][m.base]; if (D["a"].esObj()) { const Json& a = D["a"]; A.cima = v3(a["cima"]); A.cara = v3(a["cara"]); A.mano = v3(a["mano"]); A.espalda = v3(a["espalda"]); A.cuello = v3(a["cuello"]); A.w = a["w"].num(); A.de_pie = a["de_pie"].si(); return A; }
  Txt g[3] = {"#888888", "#888888", "#888888"}; Figura c = construir(D.esObj() ? piezasDatos(D["p"], g) : piezasSueltas(m)); double top = c.max.y, tz = 0, mz = 0, y0 = c.min.y, H = c.max.y - c.min.y; bool pr = true;
  for (auto& [k, v] : c.grupos) for (size_t i = 0; i < v.size(); i += FLOATS) if (std::fabs(v[i]) < 0.16) { double y = v[i + 1], z = v[i + 2]; if (pr || y > top) top = y, tz = z, pr = false; if (y > y0 + H * 0.5 && y < y0 + H * 0.66) mz = std::min(mz, z); }
  double w = std::max(0.3, std::min({c.max.x - c.min.x, c.max.z - c.min.z, H}) * 0.62), y = (c.min.y + c.max.y) / 2; if (pr) top = c.max.y;
  A.cima = {0, top - 0.03, tz}; A.w = w; A.cara = {0, top - w * 0.6, c.max.z - w * 0.1}; A.mano = {c.max.x * 0.92, y * 0.7, c.max.z * 0.4}; A.espalda = {0, y + w * 0.1, mz + w * 0.06}; A.cuello = {0, top - w * 0.95, tz}; A.de_pie = true; return A;
}
static vector<Pieza> piezasAcc(const Txt& k, const Anclas& A, const Txt& c) {
  vector<Pieza> r; const double w = A.w; auto P = [&](const char* f, V3 p, V3 t, const Txt& col) -> Pieza& { Pieza q; q.f = f; q.p = p; q.t = t; q.c = col; r.push_back(q); return r.back(); };
  if (k == "sombrero") { V3 a = A.cima; P("cilindro", a, {w * 1.45, w * 0.07, w * 1.45}, c); P("cilindro", a + V3{0, w * 0.3, 0}, {w * 0.86, w * 0.56, w * 0.86}, c).punta = 0.9; P("cilindro", a + V3{0, w * 0.1, 0}, {w * 0.9, w * 0.13, w * 0.9}, tono(c, 0.45)); }
  if (k == "gorra") { V3 a = A.cima; P("torno", a + V3{0, -w * 0.02, 0}, {w * 1.12, w * 0.6, w * 1.14}, c).perfil = {{1, 0}, {0.98, 0.3}, {0.8, 0.72}, {0.44, 0.95}, {0, 1}}; auto& q = P("suave", a + V3{0, -w * 0.27, w * 0.72}, {w * 0.92, w * 0.08, w * 0.72}, tono(c, -0.2)); q.r = {6, 0, 0}; q.blando = 0.75; }
  if (k == "corona") { V3 a = A.cima; P("cilindro", a + V3{0, w * 0.06, 0}, {w * 0.8, w * 0.2, w * 0.8}, c); for (int g = 0; g < 360; g += 60) P("cono", a + V3{sin(g * PI / 180) * w * 0.33, w * 0.27, cos(g * PI / 180) * w * 0.33}, {w * 0.2, w * 0.28, w * 0.2}, c); }
  if (k == "gafas") { V3 a = A.cara; auto& q = P("suave", a + V3{w * 0.22, 0, w * 0.05}, {w * 0.38, w * 0.27, w * 0.1}, c); q.blando = 0.5; q.espejo = true; P("caja", a + V3{0, w * 0.04, w * 0.06}, {w * 0.14, w * 0.06, w * 0.06}, c); P("caja", a + V3{w * 0.44, w * 0.05, -w * 0.22}, {w * 0.05, w * 0.06, w * 0.56}, c).espejo = true; }
  if (k == "alas") { V3 a = A.espalda; { auto& q = P("suave", a + V3{w * 1.05, w * 0.5, -w * 0.12}, {w * 1.7, w * 0.1, w * 0.86}, c); q.r = {0, 12, 30}; q.blando = 0.75; q.espejo = true; } auto& q = P("suave", a + V3{w * 0.86, w * 0.14, -w * 0.16}, {w * 1.2, w * 0.08, w * 0.6}, tono(c, -0.12)); q.r = {0, 20, 6}; q.blando = 0.75; q.espejo = true; }
  if (k == "capa") { V3 a = A.espalda; if (A.de_pie) { { auto& q = P("suave", a + V3{0, -w * 0.14, -w * 0.08}, {w * 1.2, w * 1.5, w * 0.1}, c); q.r = {8, 0, 0}; q.blando = 0.4; } P("anillo", A.cuello, {w * 0.84, w * 0.14, w * 0.74}, c); } else { { auto& q = P("suave", a + V3{0, w * 0.05, -w * 0.1}, {w * 1.12, w * 0.1, w * 1.5}, c); q.r = {-5, 0, 0}; q.blando = 0.5; } P("anillo", A.cuello, {w * 0.94, w * 0.16, w * 0.86}, c).r = {60, 0, 0}; } }
  if (k == "antenas") { V3 a = A.cima; { auto& q = P("cilindro", a + V3{w * 0.22, w * 0.2, 0}, {w * 0.06, w * 0.62, w * 0.06}, "#5b6470"); q.r = {0, 0, -16}; q.espejo = true; } auto& q = P("esfera", a + V3{w * 0.31, w * 0.53, 0}, {w * 0.2, w * 0.2, w * 0.2}, c); q.brillo = q.espejo = true; }
  if (k == "cuernos") { auto& q = P("cono", A.cima + V3{w * 0.32, w * 0.14, 0}, {w * 0.22, w * 0.62, w * 0.22}, c); q.r = {0, 0, -24}; q.espejo = true; }
  if (k == "espada") { V3 a = A.mano; P("caja", a + V3{0, w * 0.86, w * 0.06}, {w * 0.16, w * 1.36, w * 0.05}, c).bisel = 0.4; P("suave", a + V3{0, w * 0.16, w * 0.06}, {w * 0.48, w * 0.1, w * 0.14}, "#e6a817").blando = 0.4; P("cilindro", a + V3{0, 0, w * 0.06}, {w * 0.1, w * 0.3, w * 0.1}, "#7a5230"); }
  if (k == "escudo") { V3 a = A.mano; double x = a.x ? -a.x : -w * 0.8; P("cilindro", {x, a.y + w * 0.28, a.z + w * 0.24}, {w * 0.98, w * 0.1, w * 0.98}, c).r = {90, 0, 0}; P("cilindro", {x, a.y + w * 0.28, a.z + w * 0.27}, {w * 0.42, w * 0.12, w * 0.42}, tono(c, 0.45)).r = {90, 0, 0}; }
  if (k == "bufanda") { V3 a = A.cuello; P("anillo", a, {w * 0.98, w * 0.24, w * 0.9}, c).r = {A.de_pie ? 0. : 40., 0, 0}; auto& q = P("suave", a + V3{w * 0.22, -w * 0.36, w * 0.42}, {w * 0.24, w * 0.66, w * 0.1}, tono(c, -0.12)); q.r = {-6, 0, -6}; q.blando = 0.5; }
  if (k == "mochila") { V3 a = A.espalda; double s = A.de_pie ? 0 : w * 0.28; P("suave", a + V3{0, s, -w * 0.24}, {w * 0.92, w, w * 0.44}, c).blando = 0.45; P("suave", a + V3{0, s - w * 0.14, -w * 0.48}, {w * 0.6, w * 0.46, w * 0.18}, tono(c, -0.18)).blando = 0.45; }
  return r;
}
std::shared_ptr<Figura> compilar(const Modelo& m) {
  static std::mutex mu; static vector<std::pair<Txt, std::shared_ptr<Figura>>> cache; Json j = aJson(m); j.pon("nombre", ""); Txt clave = fmt("%.2f", detalle) + j.texto();
  { std::lock_guard<std::mutex> g(mu); for (auto& p : cache) if (p.first == clave) return p.second; }
  vector<Pieza> ps; std::map<Txt, V3> piv; const Json& D = datos()["disenos"][m.base]; if (D.esObj()) { Txt k[3] = {hex(m.col[0]), hex(m.col[1]), hex(m.col[2])}; ps = piezasDatos(D["p"], k); for (auto& [n, v] : D["v"].o) piv[n] = v3(v); }
  for (auto& p : piezasSueltas(m)) ps.push_back(p);
  if (!m.accesorios.empty()) { Anclas A = guiaDe(m); for (auto& a : m.accesorios) for (auto& z : piezasAcc(a.tipo, A, hex(a.color))) { if (piv.count("bi") && a.tipo == "espada") z.g = "bi"; else if (piv.count("bd") && a.tipo == "escudo") z.g = "bd"; ps.push_back(z); } }
  auto f = std::make_shared<Figura>(construir(ps)); f->clave = clave; f->pivotes = piv; f->escala = {m.ancho, m.alto, m.largo}; std::lock_guard<std::mutex> g(mu); if (cache.size() > 120) cache.erase(cache.begin()); cache.push_back({clave, f}); return f;
}
std::shared_ptr<Figura> adorno(const Txt& k, const Txt& mundo) {
  static std::mutex mu; static std::map<Txt, std::shared_ptr<Figura>> cache; bool dep = k == "isla" || k == "mata" || k == "piedrita" || k == "valla"; Txt id = dep ? k + ":" + mundo : k; const Txt id0 = id; id = fmt("%.2f", detalle) + id; { std::lock_guard<std::mutex> g(mu); auto it = cache.find(id); if (it != cache.end()) return it->second; }
  const Json& A = datos()["adornos"][id0]; std::shared_ptr<Figura> f; if (A.esLista()) { Txt n[3]; f = std::make_shared<Figura>(construir(piezasDatos(A, n))); f->clave = "ad:" + id; } else f = compilar(modelo(k)); std::lock_guard<std::mutex> g(mu); return cache[id] = f;
}

/* ==================== Recetas de la IA ==================== */
static const vector<Txt> FORMAS_IA = {"caja", "suave", "esfera", "cilindro", "cono", "cono_invertido", "capsula", "anillo", "cuna", "piramide", "estrella", "corazon"};
static double num(const Json& v, double d, double a, double b) { double x = v.esNum() ? v.num() : v.esTxt() && !v.txt().empty() ? atof(v.txt().c_str()) : NAN; return std::isfinite(x) ? std::max(a, std::min(b, x)) : d; }
static Txt colorDe(const Json& v, const Txt& d) { Txt k = recortar(llano(v.txt())); if (en(lista("colores"), k)) return k; if (k.size() == 7 && k[0] == '#') return k; return d; }
// La IA dice dónde va cada parte (encima, a los lados…) y aquí se calculan las posiciones.
static vector<Suelta> acomodar(const Json& partes) {
  struct Ref { Txt f; V3 p, t; int id; }; struct S : Suelta { int frente = -1; }; vector<S> out; bool hayRef = false; Ref ref; int ids = 0, veces = 0; Txt previa;
  for (size_t n = 0; n < partes.l.size() && n < 18; n++) {
    const Json& q = partes.l[n]; Txt fo = q["forma"].txt(), lu = q["lugar"].txt(); if (!en(FORMAS_IA, fo)) continue;
    Txt hu = fo + lu + q["ancho"].texto() + q["fondo"].texto() + q["color"].texto(); if (hu == previa) { if (++veces > 1 || lu != "al_frente") continue; } else veces = 0; previa = hu;
    V3 t; t.x = num(q["ancho"], 0.6, 0.05, 4); t.y = num(q["alto"], 0.6, 0.05, 4); t.z = num(q["fondo"], t.x, 0.05, 4); bool inv = fo == "cono_invertido"; Txt f = inv ? "cono" : fo; auto blanda = [](const Txt& x) { return x == "esfera" || x == "cono" || x == "piramide" || x == "corazon" || x == "estrella" || x == "capsula" || x == "suave"; }; V3 p; S o; int fr = -1;
    if (!hayRef) p = {0, t.y / 2, 0};
    else if (lu == "a_los_lados") { o.espejo = true; p = {ref.t.x / 2 + t.x / 2 - std::min(t.x, ref.t.x) * (blanda(ref.f) ? 0.3 : 0.12), ref.p.y + (ref.f == "cono" ? -ref.t.y * 0.2 : 0), ref.p.z}; }
    else if (lu == "al_frente") { p = {0, ref.p.y, ref.p.z + ref.t.z / 2 + t.z * (blanda(ref.f) ? 0.12 : 0.36)}; int an = 0; for (auto& x : out) an += x.frente == ref.id; if (an) { if (t.x < ref.t.x * 0.34 && an < 3) p.y += (an % 2 ? -1 : 1) * ref.t.y * 0.24 * std::ceil(an / 2.0); p.z += 0.02 * an; } fr = ref.id; }
    else if (lu == "atras") p = {0, ref.p.y, ref.p.z - ref.t.z / 2 - t.z * (blanda(ref.f) ? 0.12 : 0.36)};
    else p = {ref.p.x, ref.p.y + ref.t.y / 2 + t.y / 2 - std::min(t.y, ref.t.y) * ((blanda(f) ? 0.12 : 0.02) + (blanda(ref.f) && ref.f != "suave" ? 0.12 : 0.02)), ref.p.z};
    o.forma = f; o.pos = p; o.tam = t; o.color = colorDe(q["color"], "gris"); if (inv) o.giro = {180, 0, 0}; if (f == "estrella" || f == "corazon") o.tam.z = std::min(t.z, t.x * 0.4); if (f == "anillo" && lu == "a_los_lados") o.giro = {90, 0, 0}; o.frente = fr; if (!hayRef || lu.empty() || lu == "encima") ref = {f, p, t, ids++}, hayRef = true; out.push_back(o);
  }
  double alto = 0.1; for (auto& o : out) alto = std::max(alto, o.pos.y + o.tam.y / 2); double k = alto > 3 || alto < 1 ? 2 / alto : 1; vector<Suelta> r; for (auto& o : out) { o.pos = o.pos * k; o.tam = o.tam * k; r.push_back(o); } return r;
}
Json aJson(const Modelo& m) {
  Json j = Json::objeto(), c = Json::objeto(), pz = Json::lista(), ac = Json::lista(); auto L = [](V3 v) { Json l = Json::lista(); for (int i = 0; i < 3; i++) l.mas(v[i]); return l; }; c.pon("principal", m.col[0]).pon("secundario", m.col[1]).pon("detalle", m.col[2]);
  for (auto& p : m.piezas) { Json q = Json::objeto(); q.pon("forma", p.forma).pon("pos", L(p.pos)).pon("tam", L(p.tam)).pon("color", p.color); if (p.giro.x || p.giro.y || p.giro.z) q.pon("giro", L(p.giro)); if (p.espejo) q.pon("espejo", true); if (p.brilla) q.pon("brilla", true); pz.mas(q); } for (auto& a : m.accesorios) ac.mas(Json::objeto().pon("tipo", a.tipo).pon("color", a.color));
  j.pon("nombre", m.nombre).pon("base", m.base).pon("colores", c).pon("ancho", m.ancho).pon("alto", m.alto).pon("largo", m.largo).pon("piezas", pz).pon("accesorios", ac); return j;
}
Modelo limpiarModelo(const Json& j) {
  Modelo m; if (j["partes"].esLista() && !j["partes"].l.empty()) m.piezas = acomodar(j["partes"]); else for (auto& p : j["piezas"].l) { if (!p.esObj() || m.piezas.size() >= 40) continue; Suelta q; q.forma = en(FORMAS_IA, p["forma"].txt()) ? p["forma"].txt() : "caja"; for (int i = 0; i < 3; i++) { q.pos[i] = num(p["pos"][(size_t)i], i == 1 ? 0.5 : 0, -6, 6); q.tam[i] = num(p["tam"][(size_t)i], 0.5, 0.02, 8); q.giro[i] = num(p["giro"][(size_t)i], 0, -360, 360); } q.color = colorDe(p["color"], "gris"); q.espejo = p["espejo"].si(); q.brilla = p["brilla"].si(); m.piezas.push_back(q); }
  Txt b = j["base"].txt(); m.base = existe(b) ? b : "ninguna"; bool conAlas = b == "dragon" || b == "pajaro" || b == "murcielago" || b == "abeja" || b == "mariposa";
  for (auto& a : j["accesorios"].l) { Txt t = a.esTxt() ? a.txt() : a["tipo"].txt(); if (!datos()["accesorios"][t].esObj() || (conAlas && t == "alas") || m.accesorios.size() >= 5) continue; bool ya = false; for (auto& x : m.accesorios) ya |= x.tipo == t; if (!ya) m.accesorios.push_back({t, colorDe(a["color"], datos()["accesorios"][t]["c"].txt())}); }
  if (m.base == "ninguna" && m.piezas.empty()) m.base = "cristal"; const char *d0[3] = {"azul", "blanco", "rojo"}, *kc[3] = {"principal", "secundario", "detalle"}; for (int i = 0; i < 3; i++) m.col[i] = colorDe(j["colores"][kc[i]], m.base == "ninguna" ? Txt(d0[i]) : colorBase(m.base, i));
  Txt n = recortar(regla("\\s+").cambia(j["nombre"].txt(), " ")); auto u = aLetras(n); if (u.size() > 48) n = deLetras(u, 0, 48); m.nombre = !n.empty() ? n : m.base == "ninguna" ? "Modelo 3D" : mayus1(m.base); m.ancho = num(j["ancho"], 1, 0.5, 2); m.alto = num(j["alto"], 1, 0.5, 2); m.largo = num(j["largo"], 1, 0.5, 2); return m;
}
Modelo modelo(const Txt& b, const Txt& c1, const Txt& c2, const Txt& c3) { Json j = Json::objeto(), c = Json::objeto(); c.pon("principal", c1).pon("secundario", c2).pon("detalle", c3); j.pon("base", b).pon("colores", c); return limpiarModelo(j); }

/* ==================== Entender español ==================== */
Txt minus(const Txt& s) { Txt o; for (uint32_t c : aLetras(s)) ponerUtf8(o, (c >= 'A' && c <= 'Z') || (c >= 0xC0 && c <= 0xDE && c != 0xD7) ? c + 32 : c); return o; }
Txt quitarTildes(const Txt& s) {
  static const char* T = "aaaaaaaceeeeiiiidnooooo*ouuuuypsaaaaaaaceeeeiiiidnooooo/ouuuuypy"; Txt o; for (uint32_t c : aLetras(s)) { if (c >= 0x300 && c < 0x370) continue; if (c >= 0xC0 && c <= 0xFF && c != 0xD7 && c != 0xF7) { char b = T[c - 0xC0]; o += c < 0xDF ? (char)toupper(b) : b; } else ponerUtf8(o, c); } return o;
}
Txt recortar(const Txt& s) { size_t a = 0, b = s.size(); while (a < b && (unsigned char)s[a] <= 32) a++; while (b > a && (unsigned char)s[b - 1] <= 32) b--; return s.substr(a, b - a); }
Txt mayus1(const Txt& s) { auto v = aLetras(s); if (v.empty()) return s; uint32_t c = v[0]; if ((c >= 'a' && c <= 'z') || (c >= 0xE0 && c <= 0xFE && c != 0xF7)) v[0] -= 32; return deLetras(v); }
static const std::map<Txt, Txt> SIN = {{"cafe", "marron"}, {"carmelita", "marron"}, {"oro", "dorado"}, {"dorada", "dorado"}, {"plateado", "plata"}, {"plateada", "plata"}, {"violeta", "morado"}, {"purpura", "morado"}, {"rosado", "rosa"}, {"rosada", "rosa"}, {"roja", "rojo"}, {"rojos", "rojo"}, {"rojas", "rojo"}, {"amarilla", "amarillo"}, {"amarillos", "amarillo"}, {"amarillas", "amarillo"}, {"negra", "negro"}, {"negros", "negro"}, {"negras", "negro"}, {"blanca", "blanco"}, {"blancos", "blanco"}, {"blancas", "blanco"}, {"morada", "morado"}, {"magenta", "fucsia"}, {"cian", "turquesa"}, {"aguamarina", "turquesa"}, {"azules", "azul"}, {"verdes", "verde"}, {"crema", "beige"}, {"grises", "gris"}, {"anaranjado", "naranja"}};
vector<Txt> coloresEn(const Txt& t) {
  vector<Txt> r; Txt w; auto cierra = [&] { if (w.empty()) return; Txt c = en(lista("colores"), w) ? w : SIN.count(w) ? SIN.at(w) : ""; if (!c.empty() && !en(r, c)) r.push_back(c); w.clear(); }; for (char c : llano(t)) { if (c >= 'a' && c <= 'z') w += c; else cierra(); } cierra(); return r;
}
vector<Txt> disenosEn(const Txt& texto, const vector<Txt>& l) {
  Txt t = " " + regla("[^a-z0-9-]+").cambia(llano(texto), " ") + " "; struct E { int a, n; Txt k; }; vector<E> r; auto u = std::make_shared<vector<uint32_t>>(aLetras(t));
  for (auto& k : l) { Hallazgo h = regla(" (?:" + patronDe(k) + ")[a-z]{0,4}(?= )").buscaEn(u, 0); if (h) r.push_back({h.a, h.a - h.b, k}); } std::stable_sort(r.begin(), r.end(), [](const E& a, const E& b) { return a.a != b.a ? a.a < b.a : a.n < b.n; }); vector<Txt> o; for (auto& e : r) o.push_back(e.k); return o;
}
Txt concordar(const Txt& pal, const Txt& color) {
  if (color.empty()) return ""; Txt w = minus(pal); w = w.substr(0, w.find(' ')); bool f = hay(w, "a$|as$|^(nave|moto|flor|llave|serpiente)$") && !hay(w, "^(astronauta|fantasma|robot|panda|pirata|gorila|ninja)$"), s = hay(w, "[aeo]s$") && w != "tenis"; Txt c = color; if (f && c.back() == 'o') c.back() = 'a'; if (c == "marron") c = "marrón"; if (s && hay(c, "[aeo]$") && !hay(c, "^(naranja|rosa|lila|lima|turquesa|celeste|plata|beige)$")) c += "s"; return c;
}
Txt renombrar(const Modelo& m, const Txt& color) {
  Txt n = recortar(deLetras(aLetras(m.nombre))); if (auto h = regla(" (?:con|sin) ", true).busca(n)) n = deLetras(*h.t, 0, h.a); if (!color.empty()) { Txt o; bool pr = true; for (size_t i = 0; i < n.size();) { size_t e = n.find(' ', i); Txt w = n.substr(i, e == Txt::npos ? Txt::npos : e - i); if (pr || coloresEn(w).empty()) o += (o.empty() ? "" : " ") + w; pr = false; if (e == Txt::npos) break; i = e + 1; } n = regla(" (de|color)$").cambia(o, "") + " " + concordar(o, color); }
  vector<Txt> a; for (auto& x : m.accesorios) a.push_back(!x.color.empty() && x.color != datos()["accesorios"][x.tipo]["c"].txt() ? x.tipo + " " + concordar(x.tipo, x.color) : x.tipo); Txt j; for (size_t i = 0; i < a.size(); i++) j += (i ? i + 1 == a.size() ? " y " : ", " : "") + a[i]; Txt t = n + (a.empty() ? "" : " con " + j); return aLetras(t).size() > 48 ? n + (a.empty() ? "" : fmt(" con %d accesorios", (int)a.size())) : t;
}
vector<Accesorio> accesoriosEn(const Txt& texto) {
  auto u = std::make_shared<vector<uint32_t>>(aLetras(llano(texto))); Hallazgo i = regla("\\b(con|lleva|tiene|ponle|agregale|usa)\\b").buscaEn(u, 0); vector<Accesorio> o; if (!i) return o; vector<std::pair<int, Accesorio>> r;
  for (auto& k : lista("accesorios")) if (auto m = regla("\\b(?:" + patronAcc(k) + ")\\b((?:\\s+(?:de color\\s+|color\\s+)?\\w+){0,2})").buscaEn(u, i.a)) { Txt c = m.txt(1); if (auto h = regla("\\b(?:y|con|en)\\b").busca(c)) c = deLetras(*h.t, 0, h.a); auto cs = coloresEn(c); r.push_back({m.a, {k, cs.empty() ? "" : cs[0]}}); } std::stable_sort(r.begin(), r.end(), [](auto& a, auto& b) { return a.first < b.first; }); for (auto& x : r) o.push_back(x.second); return o;
}
PlanM planModelo(const Txt& texto) {
  Txt t = llano(texto); auto acc = accesoriosEn(texto); Txt cuerpo = texto; if (!acc.empty()) if (auto h = regla("\\b(con|lleva)\\b").busca(t); h && h.a > 0) cuerpo = deLetras(aLetras(texto), 0, h.a);
  auto cs = coloresEn(cuerpo); cs.resize(3); auto D = disenosEn(regla("\\b(modelo|figura|objeto|dise[nñ]o)\\b", true).cambia(cuerpo, " "), lista("disenos")); Txt base = en(D, "casaarbol") ? "casaarbol" : !D.empty() ? D[0] : hay(t, "\\b(personaje|heroe|heroina|jugador|avatar)\\b") ? "persona" : ""; Txt n = texto;
  n = regla("^\\s*(por favor|porfa)?[, ]*(haz(me)?|crea(me)?|cr[eé]ame|dise[nñ]a(me)?|quiero|genera(me)?|modela(me)?|dame|necesito)\\s+", true).cambia(n, "", false); n = regla("^(un|una|el|la)\\s+", true).cambia(n, "", false); n = regla("^(modelo|figura|objeto)\\s*(3d|en 3d|tridimensional)?\\s*(de|del)?\\s*(un|una|el|la)?\\s*", true).cambia(n, "", false); n = recortar(regla("\\s+").cambia(regla("\\b(en )?3d\\b", true).cambia(n, ""), " ")); auto u = aLetras(n); if (u.size() > 48) { size_t k = 48; while (k > 1 && u[k] != ' ') k--; n = deLetras(u, 0, k); }
  Json j = Json::objeto(), c = Json::objeto(), a = Json::lista(); c.pon("principal", cs[0]).pon("secundario", cs[1]).pon("detalle", cs[2]); for (auto& x : acc) a.mas(Json::objeto().pon("tipo", x.tipo).pon("color", x.color)); j.pon("nombre", mayus1(n)).pon("base", base).pon("colores", c).pon("accesorios", a);
  if (hay(t, "\\b(alto|alta|largo cuello|gigante)\\b")) j.pon("alto", 1.3); if (hay(t, "\\b(gordo|gorda|ancho|ancha|robusto)\\b")) j.pon("ancho", 1.35); if (hay(t, "\\b(flaco|flaca|delgado|delgada)\\b")) j.pon("ancho", 0.75); return {limpiarModelo(j), !base.empty()};
}
bool editarModelo(Modelo& m, const Txt& texto, vector<Txt>& H) {
  Txt t = llano(texto), antesC = m.col[0]; Modelo n = m; auto cs = coloresEn(texto); auto esc = [&](double& v, double f, const char* d) { v = std::max(0.5, std::min(2.0, std::round(v * f * 100) / 100)); H.push_back(d); };
  if (hay(t, "mas alt")) esc(n.alto, 1.25, "Más alto"); if (hay(t, "mas baj")) esc(n.alto, 0.8, "Más bajo"); if (hay(t, "mas (anch|gord|robust)")) esc(n.ancho, 1.25, "Más ancho"); if (hay(t, "mas (delgad|flac|angost|fin)")) esc(n.ancho, 0.8, "Más delgado"); bool quita = hay(t, "\\b(quita|quitale|sin)\\b"); size_t antes = H.size();
  for (auto& k : lista("accesorios")) if (hay(t, "\\b(?:" + patronAcc(k) + ")\\b") && n.base != k) { std::erase_if(n.accesorios, [&](auto& a) { return a.tipo == k; }); if (quita) H.push_back("Sin " + k); else { Txt c; for (auto& a : accesoriosEn("con " + texto)) if (a.tipo == k) c = a.color; n.accesorios.push_back({k, c}); H.push_back(mayus1(k) + (c.empty() ? "" : " " + concordar(k, c))); } }
  if (H.size() > antes) { Txt r = t; for (auto& k : lista("accesorios")) r = regla("\\b(?:" + patronAcc(k) + ")\\b(?:\\s+(?:de\\s+)?(?:color\\s+)?(\\w+))?").cambia(r, [](const Hallazgo& h) { return h.hay(1) && coloresEn(h.txt(1)).empty() ? " " + h.txt(1) : Txt(" "); }); cs = coloresEn(r); }
  if (hay(t, "mas larg")) esc(n.largo, 1.25, "Más largo"); if (hay(t, "mas cort")) esc(n.largo, 0.8, "Más corto");
  if (!cs.empty()) { int q = hay(t, "detalle|adorno|cordon|boton") ? 2 : hay(t, "secundari|segund|barriga|techo|\\balas?\\b") ? 1 : 0; static const char* N[3] = {"principal", "secundario", "de detalle"}; n.col[q] = cs[0]; H.push_back(Txt("Color ") + N[q] + ": " + cs[0]); if (cs.size() > 1 && !q) { n.col[1] = cs[1]; H.push_back("Color secundario: " + cs[1]); } }
  if (H.empty()) return false; m = limpiarModelo(aJson(n)); m.nombre = renombrar(m, m.col[0] != antesC ? m.col[0] : ""); return true;
}

/* ==================== Exportar ==================== */
struct Parte { float c[3], e; vector<float> p, n; };
static vector<Parte> porColor(const Figura& r) {
  vector<Parte> o; std::map<std::array<int, 4>, int> G; V3 E = r.escala; for (auto& [k, g] : r.grupos) for (size_t i = 0; i < g.size(); i += FLOATS * 3) { std::array<int, 4> c; for (int u = 0; u < 4; u++) c[u] = (int)std::lround(g[i + 6 + u] * 10000); auto it = G.find(c); if (it == G.end()) { it = G.emplace(c, (int)o.size()).first; o.push_back({{g[i + 6], g[i + 7], g[i + 8]}, g[i + 9], {}, {}}); } Parte& P = o[it->second]; for (size_t j = i; j < i + FLOATS * 3; j += FLOATS) { for (int u = 0; u < 3; u++) P.p.push_back((float)(g[j + u] * E[u])); V3 n = unidad({g[j + 3] / E.x, g[j + 4] / E.y, g[j + 5] / E.z}); for (int u = 0; u < 3; u++) P.n.push_back((float)n[u]); } } return o;
}
Txt aGLB(const Modelo& m) {
  auto P = porColor(*compilar(m)); Txt bin; Json g = Json::objeto(), vistas = Json::lista(), acc = Json::lista(), mats = Json::lista(), mall = Json::lista(), nod = Json::lista(), hijos = Json::lista(), nodos = Json::lista();
  auto vista = [&](const vector<float>& a, bool mm) { vistas.mas(Json::objeto().pon("buffer", 0).pon("byteOffset", bin.size()).pon("byteLength", a.size() * 4).pon("target", 34962)); Json c = Json::objeto(); c.pon("bufferView", vistas.l.size() - 1).pon("componentType", 5126).pon("count", a.size() / 3).pon("type", "VEC3"); if (mm) { Json lo = Json::lista(), hi = Json::lista(); for (int k = 0; k < 3; k++) { float x = a[k], y = a[k]; for (size_t i = k; i < a.size(); i += 3) x = std::min(x, a[i]), y = std::max(y, a[i]); lo.mas((double)x); hi.mas((double)y); } c.pon("min", lo).pon("max", hi); } acc.mas(c); bin.append((const char*)a.data(), a.size() * 4); return acc.l.size() - 1; };
  for (size_t i = 0; i < P.size(); i++) {
    auto& o = P[i]; Txt nom = fmt("color%d", (int)i + 1); for (auto& k : lista("colores")) { auto c = hexLineal(hex(k)); if (std::fabs(c[0] - o.c[0]) < 0.002 && std::fabs(c[1] - o.c[1]) < 0.002 && std::fabs(c[2] - o.c[2]) < 0.002) { nom = k; break; } }
    Json col = Json::lista(), em = Json::lista(); for (float v : o.c) col.mas((double)v), em.mas((double)std::min(1.f, v)); col.mas(1); Json mt = Json::objeto(); mt.pon("name", nom + (o.e ? "_brilla" : "")).pon("pbrMetallicRoughness", Json::objeto().pon("baseColorFactor", col).pon("metallicFactor", 0).pon("roughnessFactor", 0.7)); if (o.e) mt.pon("emissiveFactor", em); mats.mas(mt); Txt pn = fmt("parte_%d_", (int)i + 1) + nom; size_t a = vista(o.p, true), b = vista(o.n, false);
    mall.mas(Json::objeto().pon("name", pn).pon("primitives", Json::lista().mas(Json::objeto().pon("attributes", Json::objeto().pon("POSITION", a).pon("NORMAL", b)).pon("material", i)))); nod.mas(Json::objeto().pon("name", pn).pon("mesh", i)); hijos.mas(i + 1);
  }
  nodos.mas(Json::objeto().pon("name", m.nombre).pon("children", hijos)); for (auto& n : nod.l) nodos.mas(n); g.pon("asset", Json::objeto().pon("version", "2.0").pon("generator", "Milisav IA")).pon("scene", 0).pon("scenes", Json::lista().mas(Json::objeto().pon("name", m.nombre).pon("nodes", Json::lista().mas(0)))).pon("nodes", nodos).pon("meshes", mall).pon("materials", mats).pon("accessors", acc).pon("bufferViews", vistas).pon("buffers", Json::lista().mas(Json::objeto().pon("byteLength", bin.size())));
  Txt js = g.texto(); while (js.size() % 4) js += ' '; Txt o; auto u = [&](uint32_t v) { o.append((const char*)&v, 4); }; u(0x46546c67); u(2); u((uint32_t)(28 + js.size() + bin.size())); u((uint32_t)js.size()); u(0x4e4f534a); o += js; u((uint32_t)bin.size()); u(0x004e4942); return o + bin;
}
Txt aSTL(const Modelo& m, double mm) {
  auto r = compilar(m); V3 E = r->escala, d = medidas(m); double k = mm / std::max({d.x, d.y, d.z, 1e-6}), y0 = r->min.y * E.y; uint32_t n = 0; for (auto& [q, g] : r->grupos) n += (uint32_t)(g.size() / FLOATS / 3); Txt o = "Milisav IA"; o.resize(80, 0); o.append((const char*)&n, 4);
  for (auto& [q, g] : r->grupos) for (size_t i = 0; i < g.size(); i += FLOATS * 3) { V3 v[4]; for (int j = 0; j < 3; j++) { const float* p = &g[i + j * FLOATS]; v[j + 1] = {p[0] * E.x * k, -p[2] * E.z * k, (p[1] * E.y - y0) * k}; } v[0] = unidad(cruz(v[2] - v[1], v[3] - v[1])); for (auto& p : v) for (int u = 0; u < 3; u++) { float f = (float)p[u]; o.append((const char*)&f, 4); } o.append(2, 0); } return o;
}
V3 medidas(const Modelo& m) { auto r = compilar(m); V3 d = r->max - r->min; return {d.x * r->escala.x, d.y * r->escala.y, d.z * r->escala.z}; }

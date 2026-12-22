#include "cerebro.h"
#include "tarjeta.h"
#include <algorithm>
#include <cassert>

static float f16(uint16_t h) { uint32_t s = (h & 0x8000u) << 16, e = h >> 10 & 31, m = h & 1023, r; if (!e) { float f = m * 5.9604645e-8f; return s ? -f : f; } r = s | (e == 31 ? 0x7F800000u : (e + 112) << 23) | m << 13; float f; memcpy(&f, &r, 4); return f; }
static uint32_t u32(const uint8_t*& p) { uint32_t v; memcpy(&v, p, 4); p += 4; return v; }

/* ==================== Letras ==================== */
bool Letras::cargar(const uint8_t* p, size_t n) {
  if (n < 24 || memcmp(p, "LETRAS1", 8)) return false;
  uniones.clear(); componer.clear(); p += 8; total = u32(p); comunes = u32(p); int nu = u32(p); pos.assign(1, 0); bytes.clear();
  for (int i = 0; i < total; i++) { int l = p[0] | (p[1] >> 1) << 8; p += 2; bytes.append((const char*)p, l); p += l; pos.push_back((uint32_t)bytes.size()); }
  original.resize(total); memcpy(original.data(), p, 4 * total); p += 4 * total;
  for (int& b : byteA) b = -1; for (int i = 26; i < comunes; i++) if (trozo(i).size() == 1) byteA[(uint8_t)trozo(i)[0]] = i;
  uniones.reserve(nu * 2); for (int i = 0; i < nu; i++) { uint32_t a = u32(p), b = u32(p), c = u32(p); uniones.emplace((uint64_t)a << 32 | b, std::pair<int, int>(i, c)); }
  int nr = u32(p); rangos.resize(nr * 3); memcpy(rangos.data(), p, nr * 12); p += nr * 12;
  int nc = u32(p); for (int i = 0; i < nc; i++) { uint32_t a = u32(p), b = u32(p), c = u32(p); componer.emplace((uint64_t)a << 32 | b, c); }
  memset(rapida, 0, sizeof rapida); for (int i = 0; i < nr; i++) for (uint32_t x = rangos[i * 3]; x < rangos[i * 3 + 1] && x < 0x3000; x++) rapida[x] = (uint8_t)rangos[i * 3 + 2];
  return true;
}
int Letras::clase(uint32_t c) const {
  if (c < 0x3000) return rapida[c];
  int a = 0, b = (int)rangos.size() / 3 - 1; while (a <= b) { int m = (a + b) / 2; if (c < rangos[m * 3]) b = m - 1; else if (c >= rangos[m * 3 + 1]) a = m + 1; else return rangos[m * 3 + 2]; }
  return 0;
}
void Letras::bpe(std::string_view w, vector<int>& o) const {
  struct P { int id, sig; }; vector<P> v(w.size()); for (size_t i = 0; i < w.size(); i++) v[i] = {byteA[(uint8_t)w[i]], (int)i + 1}; v.back().sig = -1;
  if (w.size() < 600) for (;;) {                      // une siempre el par más frecuente
    int mejor = 1 << 30, donde = -1, res = 0; for (int i = 0; v[i].sig >= 0; i = v[i].sig) { auto it = uniones.find((uint64_t)v[i].id << 32 | (uint32_t)v[v[i].sig].id); if (it != uniones.end() && it->second.first < mejor) { mejor = it->second.first; donde = i; res = it->second.second; } }
    if (donde < 0) break; v[donde].id = res; v[donde].sig = v[v[donde].sig].sig;
  }
  for (int i = 0; i >= 0; i = v[i].sig) o.push_back(v[i].id);
}
vector<int> Letras::partir(std::string_view t, bool esp) const {
  vector<int> o; if (t.empty()) return o;
  if (esp) {                                             // corta donde haya marcas internas
    size_t a = 0; for (size_t i = 0; i < t.size(); i++) if (t[i] == '<') for (int e = 0; e < 26; e++) { auto s = trozo(e); if (t.substr(i, s.size()) == s) { auto x = partir(t.substr(a, i - a)); o.insert(o.end(), x.begin(), x.end()); o.push_back(e); i += s.size() - 1; a = i + 1; break; } }
    auto x = partir(t.substr(a)); o.insert(o.end(), x.begin(), x.end()); return o;
  }
  vector<uint32_t> L = aLetras(t);
  { size_t k = 0; for (size_t i = 0; i < L.size(); i++) { if (k && L[i] >= 0x300 && L[i] < 0x370) { auto it = componer.find((uint64_t)L[k - 1] << 32 | L[i]); if (it != componer.end()) { L[k - 1] = it->second; continue; } } L[k++] = L[i]; } L.resize(k); }
  const size_t n = L.size(); vector<uint8_t> C(n + 1, 9); for (size_t i = 0; i < n; i++) C[i] = (uint8_t)clase(L[i]);
  auto letra = [&](size_t i) { return C[i] == 1 || C[i] == 2; }; auto salto = [&](size_t i) { return i < n && (L[i] == 10 || L[i] == 13); }; auto otro = [&](size_t i) { return i < n && C[i] == 0; };
  auto emitir = [&](size_t a, size_t b) { Txt w; for (size_t i = a; i < b; i++) ponerUtf8(w, L[i]); bpe(w, o); };
  for (size_t i = 0; i < n;) {
    size_t j = i; uint32_t c = L[i];
    if (c == '\'' && i + 1 < n) { auto m = [&](size_t q) { return q < n ? (L[q] | 32) : 0u; }; uint32_t a = m(i + 1), b = m(i + 2); if ((a == 'r' && b == 'e') || (a == 'v' && b == 'e') || (a == 'l' && b == 'l')) j = i + 3; else if (a == 's' || a == 't' || a == 'm' || a == 'd') j = i + 2; if (j > i) { emitir(i, j); i = j; continue; } }
    if (letra(i) || (!salto(i) && C[i] != 1 && C[i] != 3 && i + 1 < n && letra(i + 1))) { j = letra(i) ? i : i + 1; while (j < n && letra(j)) j++; }
    else if (C[i] == 3) j = i + 1;
    else if (otro(i) || (c == ' ' && otro(i + 1))) { j = otro(i) ? i : i + 1; while (otro(j)) j++; while (salto(j)) j++; }
    else {                                               // espacios
      size_t e = i; while (e < n && C[e] == 4) e++; size_t u = e; while (u > i && !salto(u - 1)) u--;
      if (u > i) j = u; else if (e < n && e > i + 1) j = e - 1; else j = e > i ? e : i + 1;
    }
    emitir(i, j); i = j;
  }
  return o;
}

/* ==================== Abrir ==================== */
Cerebro::~Cerebro() { delete ac; }
bool Cerebro::abrir(const Txt& ruta, int nh, bool tarjeta, Txt& error, const char* forzar) {
  delete ac; ac = nullptr; c = {}; capas.clear(); desde.clear(); tensores.clear(); K.clear(); V.clear(); posicion = 0;
  if (!mapa.abrir(ruta) || mapa.n < 64 || memcmp(mapa.p, "MILISAV1", 8)) { error = "No encuentro el cerebro o el archivo está dañado."; return false; }
  uint32_t nj; memcpy(&nj, mapa.p + 8, 4); bool bien; Json j = Json::leer({(const char*)mapa.p + 12, nj}, &bien); if (!bien) { error = "El archivo del cerebro está dañado."; return false; }
  const Json& f = j["config"]; auto I = [&](const char* q) { return (int)f[q].num(); };
  c.capas = I("capas"); c.dim = I("dim"); c.ffn = I("ffn"); c.cab = I("cab"); c.cabKV = I("cabKV"); c.dimCab = I("dimCab"); c.linK = I("linK"); c.linV = I("linV"); c.vocab = I("vocab"); c.theta = (float)f["theta"].num(); c.eps = (float)f["eps"].num(); c.rot = (float)f["rot"].num(); c.nombre = f["nombre"].txt();
  for (auto& v : f["atencion"].l) c.atencion.push_back((int)v.num());
  for (auto& [n, v] : j["tensores"].o) { Tensor t; t.tipo = (int)v[(size_t)0].num(); t.filas = (int)v[1].num(); t.cols = (int)v[2].num(); t.p = mapa.p + (size_t)v[3].num(); t.bytes = (size_t)v[4].num(); if ((size_t)(t.p - mapa.p) + t.bytes > mapa.n) { error = "Al archivo del cerebro le falta una parte."; return false; } tensores[n] = t; }
  if (!letras.cargar(mapa.p + (size_t)j["letras"][(size_t)0].num(), (size_t)j["letras"][1].num())) { error = "El vocabulario está dañado."; return false; }
  c.comunes = (letras.comunes + 7) & ~7;
  k = mejoresCuentas(forzar); hilos = std::make_unique<Hilos>(nh > 0 ? nh : Hilos::nucleosFisicos());
  auto num = [&](const Tensor& t) { vector<float> v((size_t)t.filas * t.cols); if (t.tipo == 0) memcpy(v.data(), t.p, v.size() * 4); else for (size_t i = 0; i < v.size(); i++) { uint16_t h; memcpy(&h, t.p + i * 2, 2); uint32_t u = (uint32_t)h << 16; memcpy(&v[i], &u, 4); } return v; };
  auto mas1 = [&](vector<float> v) { for (float& x : v) x += 1; return v; };
  tabla = tensores["tabla"]; normaF = mas1(num(tensores["normaF"])); size_t d = 0;
  for (int i = 0; i < c.capas; i++) {
    Capa L; L.aten = c.atencion[i]; auto T = [&](const char* q) { return tensores[fmt("%d.%s", i, q)]; };
    L.fn1 = mas1(num(T("n1"))); L.fn2 = mas1(num(T("n2"))); L.puerta = T("puerta"); L.sube = T("sube"); L.baja = T("baja"); desde.push_back(d);
    if (L.aten) { L.q = T("q"); L.k = T("k"); L.v = T("v"); L.o = T("o"); L.fnq = mas1(num(T("nq"))); L.fnk = mas1(num(T("nk"))); }
    else { L.qkv = T("qkv"); L.z = T("z"); L.sal = T("sal"); L.fa = num(T("a")); L.fb = num(T("b")); L.fconv = num(T("conv")); L.falog = num(T("alog")); L.fdt = num(T("dt")); L.fnorma = num(T("norma")); d += (size_t)c.linV * 128 * 128 + 3 * (size_t)(2 * c.linK + c.linV) * 128; }
    capas.push_back(std::move(L));
  }
  desde.push_back(d); mem.assign(d, 0); K.resize(c.capas); V.resize(c.capas); aparato = Txt("Procesador (") + k->nombre + fmt(", %d hilos)", hilos->cuantos());
  if (tarjeta) { ac = crearAcelerador(*this, error); if (!ac) return false; aparato = ac->nombre(); }
  return true;
}
void Cerebro::reiniciar() { posicion = 0; if (ac) return ac->reiniciar(); std::fill(mem.begin(), mem.end(), 0.f); for (auto& v : K) v.clear(); for (auto& v : V) v.clear(); }
Marca Cerebro::marcar() { Marca m; m.pos = posicion; if (ac) { m.enTarjeta = ac->guardar(posicion); return m; } m.mem = mem; const size_t n = (size_t)posicion * c.cabKV * c.dimCab; m.K.resize(c.capas); m.V.resize(c.capas); for (int i = 0; i < c.capas; i++) if (K[i].size() >= n) m.K[i].assign(K[i].begin(), K[i].begin() + n), m.V[i].assign(V[i].begin(), V[i].begin() + n); return m; }
void Cerebro::volver(Marca& m) { posicion = m.pos; if (ac) return ac->cargar(m.enTarjeta); mem = m.mem; for (int i = 0; i < c.capas; i++) if (!m.K[i].empty()) { if (K[i].size() < m.K[i].size()) K[i].resize(m.K[i].size()), V[i].resize(m.V[i].size()); std::copy(m.K[i].begin(), m.K[i].end(), K[i].begin()); std::copy(m.V[i].begin(), m.V[i].end(), V[i].begin()); } }

/* ==================== Pensar ==================== */
void Cerebro::fila(int id, float* x) const {
  if (tabla.tipo == 1) { const uint16_t* w = (const uint16_t*)tabla.p + (size_t)id * c.dim; for (int i = 0; i < c.dim; i++) { uint32_t u = (uint32_t)w[i] << 16; memcpy(x + i, &u, 4); } return; }
  if (tabla.tipo == 8) { int G = c.dim / 32, r = id & 7; const Bloque8* b = (const Bloque8*)tabla.p + (size_t)(id >> 3) * G; for (int g = 0; g < G; g++, b++) { float e = f16(b->escala[r]), z = b->cero[r] * 0.5f; for (int q = 0; q < 8; q++) for (int j = 0; j < 4; j++) x[g * 32 + q * 4 + j] = e * (b->q[q * 32 + r * 4 + j] - z); } return; }
  int G = c.dim / 32, r = id & 7; const Bloque4* b = (const Bloque4*)tabla.p + (size_t)(id >> 3) * G;
  for (int g = 0; g < G; g++, b++) { float e = f16(b->escala[r]), z = b->cero[r] * 0.0625f; for (int q = 0; q < 4; q++) for (int j = 0; j < 4; j++) { int p = b->q[q * 32 + r * 4 + j]; x[g * 32 + q * 4 + j] = e * ((p & 15) - z); x[g * 32 + q * 4 + 16 + j] = e * ((p >> 4) - z); } }
}
// y[n][filas] = w · x[n][cols]
void Cerebro::por(const Tensor& w, const float* x, int n, float* y, const char* nombre, int capa, int F) {
  if (!F) F = w.filas; const int C = w.cols, H = hilos->cuantos(); if (espia && nombre) espia(capa < 0 ? Txt(nombre) : fmt("%d.%s", capa, nombre), x, n, C);
  if (w.tipo == 1) {
    int T = (F + 63) / 64; hilos->repartir(T, [&](int t, int) { for (int f = t * 64; f < std::min(F, t * 64 + 64); f++) for (int i = 0; i < n; i += 4) { int m = std::min(4, n - i); const float* p[4]; float r[4]; for (int u = 0; u < m; u++) p[u] = x + (size_t)(i + u) * C; k->b16((const uint16_t*)w.p + (size_t)f * C, C, m, p, r); for (int u = 0; u < m; u++) y[(size_t)(i + u) * F + f] = r[u]; } }); return;
  }
  const int G = C / 32; if (en.size() < (size_t)n * C) { en.resize((size_t)n * C); es.resize((size_t)n * G); su.resize((size_t)n * G); }
  if (n > 3) hilos->repartir(n, [&](int i, int) { k->aEnteros(x + (size_t)i * C, C, en.data() + (size_t)i * C, es.data() + (size_t)i * G, su.data() + (size_t)i * G); });
  else for (int i = 0; i < n; i++) k->aEnteros(x + (size_t)i * C, C, en.data() + (size_t)i * C, es.data() + (size_t)i * G, su.data() + (size_t)i * G);
  const Bloque4* W = (const Bloque4*)w.p; const Bloque8* W8 = w.tipo == 8 ? (const Bloque8*)w.p : nullptr; int R = F / 8, paso = std::max(1, std::min(R / (H * 4), 32 * 64 / G)), T = (R + paso - 1) / paso;
  hilos->repartir(T, [&](int t, int) {
    for (int r = t * paso; r < std::min(R, (t + 1) * paso); r++) for (int i = 0; i < n; i += 4) {
      int m = std::min(4, n - i); const int8_t* q[4]; const float *s[4], *u[4]; float* o[4];
      for (int a = 0; a < m; a++) { q[a] = en.data() + (size_t)(i + a) * C; s[a] = es.data() + (size_t)(i + a) * G; u[a] = su.data() + (size_t)(i + a) * G; o[a] = y + (size_t)(i + a) * F + r * 8; }
      if (W8) k->c8(W8 + (size_t)r * G, G, m, q, s, u, o); else k->c4(W + (size_t)r * G, G, m, q, s, u, o);
    }
  });
}
// Memoria de largo plazo: resume todo lo leído en un tamaño fijo.
void Cerebro::lineal(int i, Capa& L, const float* x, int n, float* y) {
  const int nk = c.linK, nv = c.linV, dk = nk * 128, dv = nv * 128, D = 2 * dk + dv, d = c.dim, rep = nv / nk; t1.resize((size_t)n * D); t2.resize((size_t)n * dv); t3.resize((size_t)n * dv);
  por(L.qkv, x, n, t1.data(), "qkv", i); por(L.z, x, n, t2.data(), "z", i);
  float *S = mem.data() + desde[i], *ant = S + (size_t)nv * 128 * 128;                       // ant: las 3 entradas anteriores
  const float* w = L.fconv.data(); t4.resize((size_t)n * D);
  hilos->repartir((D + 1023) / 1024, [&](int b, int) {
    int a = b * 1024, z = std::min(D, a + 1024); for (int t = 0; t < n; t++) {
      const float* e[4]; for (int u = 0; u < 4; u++) { int q = t - 3 + u; e[u] = q < 0 ? ant + (size_t)(q + 3) * D : t1.data() + (size_t)q * D; }
      float* o = t4.data() + (size_t)t * D; for (int j = a; j < z; j++) o[j] = w[j * 4] * e[0][j] + w[j * 4 + 1] * e[1][j] + w[j * 4 + 2] * e[2][j] + w[j * 4 + 3] * e[3][j];
      k->siluPor(o + a, o + a, nullptr, z - a);
    }
    float tm[3]; for (int j = a; j < z; j++) { for (int u = 0; u < 3; u++) { int q = n - 3 + u; tm[u] = q < 0 ? ant[(size_t)(q + 3) * D + j] : t1[(size_t)q * D + j]; } for (int u = 0; u < 3; u++) ant[(size_t)u * D + j] = tm[u]; }
  });
  vector<float> ca((size_t)n * nv), be((size_t)n * nv);
  for (int t = 0; t < n; t++) for (int h = 0; h < nv; h++) { float a = k->punto(L.fa.data() + (size_t)h * d, x + (size_t)t * d, d) + L.fdt[h], b = k->punto(L.fb.data() + (size_t)h * d, x + (size_t)t * d, d); float sp = a > 20 ? a : std::log1p(std::exp(a)); ca[(size_t)t * nv + h] = std::exp(-std::exp(L.falog[h]) * sp); be[(size_t)t * nv + h] = 1.f / (1.f + std::exp(-b)); }
  hilos->repartir(n * nk * 2, [&](int u, int) { int t = u / (nk * 2), h = u % (nk * 2); float* p = t4.data() + (size_t)t * D + (size_t)h * 128; float r = 1.f / std::sqrt(k->punto(p, p, 128) + 1e-6f); if (h < nk) r *= 0.08838834764831845f; for (int j = 0; j < 128; j++) p[j] *= r; });
  hilos->repartir(nv, [&](int h, int) {
    for (int t = 0; t < n; t++) {
      const float* b = t4.data() + (size_t)t * D; float* o = t3.data() + (size_t)t * dv + h * 128; int hk = h / rep;
      k->memoria(S + (size_t)h * 128 * 128, b + hk * 128, b + dk + hk * 128, b + 2 * dk + h * 128, ca[(size_t)t * nv + h], be[(size_t)t * nv + h], o);
      k->norma(o, o, L.fnorma.data(), 128, c.eps); k->siluPor(o, t2.data() + (size_t)t * dv + h * 128, o, 128);
    }
  });
  por(L.sal, t3.data(), n, y, "sal", i);
}
// Atención: vuelve a mirar cada palabra anterior.
void Cerebro::atencion(int i, Capa& L, const float* x, int n, float* y) {
  const int H = c.cab, KV = c.cabKV, E = c.dimCab, rep = H / KV, R = (int)(E * c.rot) / 2; t1.resize((size_t)n * H * E * 2); t2.resize((size_t)n * KV * E); t3.resize((size_t)n * KV * E); t4.assign((size_t)n * H * E, 0.f);
  por(L.q, x, n, t1.data(), "q", i); por(L.k, x, n, t2.data(), "k", i); por(L.v, x, n, t3.data(), "v", i);
  auto girar = [&](float* p, int t) { const float* cs = cosS.data() + (size_t)t * R * 2; for (int j = 0; j < R; j++) { float a = p[j], b = p[j + R], co = cs[j * 2], se = cs[j * 2 + 1]; p[j] = a * co - b * se; p[j + R] = b * co + a * se; } };
  size_t paso = (size_t)KV * E, nec = (posicion + n) * paso; if (K[i].size() < nec) { size_t m = std::max(nec, std::min((size_t)limite * paso, K[i].size() * 2)); K[i].resize(m); V[i].resize(m); }
  hilos->repartir(n, [&](int t, int) { for (int h = 0; h < KV; h++) { float* p = t2.data() + (size_t)t * paso + h * E; k->norma(p, p, L.fnk.data(), E, c.eps); girar(p, t); } k->a16(t2.data() + (size_t)t * paso, K[i].data() + (posicion + t) * paso, (int)paso); k->a16(t3.data() + (size_t)t * paso, V[i].data() + (posicion + t) * paso, (int)paso); });
  const float e = 1.f / std::sqrt((float)E);
  hilos->repartir(n * H, [&](int u, int) {
    int t = u / H, h = u % H, m = posicion + t + 1; float q[512]; const float* p = t1.data() + (size_t)u * E * 2; k->norma(q, p, L.fnq.data(), E, c.eps); girar(q, t); for (int j = 0; j < E; j++) q[j] *= e;
    thread_local vector<float> w; w.resize(m); int g = h / rep; k->punto16(q, K[i].data() + g * E, (int)paso, m, E, w.data()); k->suavizar(w.data(), m);
    float* o = t4.data() + (size_t)u * E; k->sumar16(o, V[i].data() + g * E, (int)paso, m, E, w.data()); k->sigmoidePor(o, p + E, E);
  });
  por(L.o, t4.data(), n, y, "o", i);
}
void Cerebro::bloque(const int* ids, int n, float* sale, bool todo) {
  const int d = c.dim, R = (int)(c.dimCab * c.rot) / 2; X.resize((size_t)n * d); H.resize((size_t)n * d); Y.resize((size_t)n * d);
  for (int t = 0; t < n; t++) fila(ids[t], X.data() + (size_t)t * d);
  cosS.resize((size_t)n * R * 2); for (int t = 0; t < n; t++) for (int j = 0; j < R; j++) { double a = (posicion + t) * std::pow((double)c.theta, -(double)j / R); cosS[((size_t)t * R + j) * 2] = (float)std::cos(a); cosS[((size_t)t * R + j) * 2 + 1] = (float)std::sin(a); }
  vector<float> g((size_t)n * c.ffn), s((size_t)n * c.ffn);
  auto sumar = [&] { for (size_t j = 0; j < (size_t)n * d; j++) X[j] += Y[j]; };
  for (int i = 0; i < c.capas; i++) {
    Capa& L = capas[i]; for (int t = 0; t < n; t++) k->norma(H.data() + (size_t)t * d, X.data() + (size_t)t * d, L.fn1.data(), d, c.eps);
    L.aten ? atencion(i, L, H.data(), n, Y.data()) : lineal(i, L, H.data(), n, Y.data()); sumar();
    for (int t = 0; t < n; t++) k->norma(H.data() + (size_t)t * d, X.data() + (size_t)t * d, L.fn2.data(), d, c.eps);
    por(L.puerta, H.data(), n, g.data(), "puerta", i); por(L.sube, H.data(), n, s.data(), "sube", i);
    hilos->repartir(n * 4, [&](int u, int) { size_t a = (size_t)(u / 4) * c.ffn + (size_t)(u % 4) * (c.ffn / 4); k->siluPor(g.data() + a, g.data() + a, s.data() + a, c.ffn / 4); });
    por(L.baja, g.data(), n, Y.data(), "baja", i); sumar();
  }
  int F = tabla.tipo == 4 ? c.comunes : c.comunes;
  if (todo) { for (int t = 0; t < n; t++) k->norma(H.data() + (size_t)t * d, X.data() + (size_t)t * d, normaF.data(), d, c.eps); vector<float> l((size_t)n * F); por(tabla, H.data(), n, l.data(), "tabla", -1, F); for (int t = 0; t < n; t++) cadaPalabra(posicion + t, l.data() + (size_t)t * F); }
  else if (sale) { k->norma(H.data(), X.data() + (size_t)(n - 1) * d, normaF.data(), d, c.eps); por(tabla, H.data(), 1, sale, "tabla", -1, F); }
  posicion += n;
}
void Cerebro::avanzar(const int* ids, int n, float* sale, bool todo) {
  if (ac && !todo) { ac->avanzar(ids, n, posicion, sale); posicion += n; return; }
  for (int i = 0; i < n; i += 32) { int m = std::min(32, n - i); bloque(ids + i, m, i + m >= n ? sale : nullptr, todo); }
}

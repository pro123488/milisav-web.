// Convierte los pesos originales a mi formato: 4 bits con mi propia compresión, que cuida más los pesos que más se usan.
// Uso: convertir carpeta letras.bin salida.cerebro nombre c4|b16 [importancia.json]
// FINO=1 busca con más paciencia. FINOS=sal,z guarda esas partes con el doble de precisión; ENTEROS=… las deja en 16 bits.
#include "../src/cuentas.h"
#include "../src/nucleo.h"
#include <algorithm>
#include <unordered_map>
static uint16_t a16(float f) { _Float16 h = (_Float16)f; uint16_t u; memcpy(&u, &h, 2); return u; }
static float de16(uint16_t u) { _Float16 h; memcpy(&h, &u, 2); return (float)h; }
// Busca la escala y el cero que menos error dejan en 32 pesos.
static int FINO = 0;
template <int TOPE, int DZ> static void grupo(const float* x, const float* w, uint16_t& e16, uint8_t& cero, uint8_t* q) {
  float lo = 0, hi = 0, W = 0; for (int i = 0; i < 32; i++) { lo = std::min(lo, x[i]); hi = std::max(hi, x[i]); W += w[i]; } if (hi - lo < 1e-12f) { e16 = 0; cero = 0; memset(q, 0, 32); return; }
  float mejor = 1e30f; float qs[32];
  const int NC = FINO ? 20 : 8; const float PC = FINO ? 0.02f : 0.045f;
  for (int c = 0; c < NC; c++) {
    float f = 1.02f - c * PC, s = (hi - lo) * f / TOPE, z = -lo * f / s;
    for (int v = 0; v < (FINO ? 3 : 2); v++) {
      float sq = 0, sqq = 0, sx = 0, sxq = 0, in = 1 / s;
      for (int i = 0; i < 32; i++) { float r = std::nearbyintf(x[i] * in + z); r = r < 0 ? 0 : r > TOPE ? (float)TOPE : r; qs[i] = r; sq += w[i] * r; sqq += w[i] * r * r; sx += w[i] * x[i]; sxq += w[i] * x[i] * r; }
      float D = W * sqq - sq * sq, ns, b; if (D <= 1e-20f) break; ns = (W * sxq - sx * sq) / D; b = (sx - ns * sq) / W; if (b > 0 || ns <= 0) { b = 0; ns = sxq / std::max(sqq, 1e-20f); } if (!(ns > 0)) break;
      float zz = std::min(255.f, std::nearbyintf(-b / ns * DZ)); uint16_t h = a16(ns); float sh = de16(h), zh = zz / DZ, er = 0;
      for (int i = 0; i < 32; i++) { float r = std::nearbyintf(x[i] / sh + zh); r = r < 0 ? 0 : r > TOPE ? (float)TOPE : r; qs[i] = r; float d = x[i] - sh * (r - zh); er += w[i] * d * d; }
      if (er < mejor) { mejor = er; e16 = h; cero = (uint8_t)zz; for (int i = 0; i < 32; i++) q[i] = (uint8_t)qs[i]; }
      s = sh; z = zh;
    }
  }
}
int main(int n, char** a) {
  if (n < 6) return puts("uso: convertir carpeta letras.bin salida nombre c4|b16 [importancia]"), 1;
  FINO = getenv("FINO") != nullptr; Txt dir = a[1], let, tj; bool c4 = !strcmp(a[5], "c4"); Json imp; if (n > 6) { Txt t; leerArchivo(a[6], t); imp = Json::leer(t); }
  if (!leerArchivo(a[2], let) || !leerArchivo(dir + "/config.json", tj)) return puts("faltan archivos"), 1;
  Json cf = Json::leer(tj)["text_config"]; const int V = (int)cf["vocab_size"].num(), d = (int)cf["hidden_size"].num(); vector<uint32_t> orden(V);
  { const uint8_t* p = (const uint8_t*)let.data() + 20; for (int i = 0; i < V; i++) p += 2 + (p[0] | (p[1] >> 1) << 8); memcpy(orden.data(), p, V * 4); }
  struct Fuente { const uint8_t* p; int f, c; Txt t; }; std::unordered_map<Txt, Fuente> F; vector<std::unique_ptr<Mapa>> M;
  for (int k = 1; k < 9; k++) { auto m = std::make_unique<Mapa>(); if (!m->abrir(dir + fmt("/m%d.safetensors", k))) break; uint64_t h; memcpy(&h, m->p, 8); Json j = Json::leer({(const char*)m->p + 8, h}); for (auto& [nm, v] : j.o) if (nm != "__metadata__") { auto& s = v["shape"].l; int f = (int)s[0].num(), c = 1; for (size_t i = 1; i < s.size(); i++) c *= (int)s[i].num(); if (s.size() == 1) c = f, f = 1; F[nm] = {m->p + 8 + h + (size_t)v["data_offsets"][(size_t)0].num(), f, c, v["dtype"].txt()}; } M.push_back(std::move(m)); }
  Json cj = Json::objeto(), tz = Json::objeto(), at = Json::lista(); int L = (int)cf["num_hidden_layers"].num(); for (auto& x : cf["layer_types"].l) at.mas(x.txt() == "full_attention" ? 1 : 0);
  cj.pon("nombre", a[4]).pon("capas", L).pon("dim", d).pon("ffn", cf["intermediate_size"]).pon("cab", cf["num_attention_heads"]).pon("cabKV", cf["num_key_value_heads"]).pon("dimCab", cf["head_dim"]).pon("linK", cf["linear_num_key_heads"]).pon("linV", cf["linear_num_value_heads"]).pon("vocab", V).pon("theta", cf["rope_parameters"]["rope_theta"]).pon("rot", cf["rope_parameters"]["partial_rotary_factor"]).pon("eps", cf["rms_norm_eps"]).pon("atencion", at);
  struct Sal { Txt n; Fuente f; int q; }; vector<Sal> S; Txt B = "model.language_model."; auto mete = [&](Txt n, Txt o, bool q) { auto it = F.find(B + o); if (it == F.end()) { printf("falta %s\n", o.c_str()); exit(1); } Txt tp = n.substr(n.find('.') == Txt::npos ? 0 : n.find('.') + 1), enteros = Txt(",") + (getenv("ENTEROS") ? getenv("ENTEROS") : "") + ",", finos = Txt(",") + (getenv("FINOS") ? getenv("FINOS") : "") + ","; S.push_back({n, it->second, !q || !c4 || enteros.find("," + tp + ",") != Txt::npos ? 0 : finos.find("," + tp + ",") != Txt::npos ? 8 : 4}); };
  mete("tabla", "embed_tokens.weight", true); mete("normaF", "norm.weight", false);
  for (int i = 0; i < L; i++) { Txt p = fmt("%d.", i), o = fmt("layers.%d.", i); mete(p + "n1", o + "input_layernorm.weight", 0); mete(p + "n2", o + "post_attention_layernorm.weight", 0);
    for (auto [x, y] : {std::pair<const char*, const char*>{"puerta", "gate"}, {"sube", "up"}, {"baja", "down"}}) mete(p + x, o + "mlp." + y + "_proj.weight", 1);
    if (at.l[i].num()) { for (const char* x : {"q", "k", "v", "o"}) mete(p + x, o + "self_attn." + x + "_proj.weight", 1); mete(p + "nq", o + "self_attn.q_norm.weight", 0); mete(p + "nk", o + "self_attn.k_norm.weight", 0); }
    else { o += "linear_attn."; mete(p + "qkv", o + "in_proj_qkv.weight", 1); mete(p + "z", o + "in_proj_z.weight", 1); mete(p + "sal", o + "out_proj.weight", 1); mete(p + "a", o + "in_proj_a.weight", 0); mete(p + "b", o + "in_proj_b.weight", 0); mete(p + "conv", o + "conv1d.weight", 0); mete(p + "alog", o + "A_log", 0); mete(p + "dt", o + "dt_bias", 0); mete(p + "norma", o + "norm.weight", 0); } }
  auto tam = [&](const Sal& s) -> size_t { return s.q ? (size_t)((s.f.f + 7) / 8) * (s.f.c / 32) * (s.q == 8 ? sizeof(Bloque8) : sizeof(Bloque4)) : (size_t)s.f.f * s.f.c * (s.f.t == "F32" ? 4 : 2); };
  Txt cab; size_t base = 1 << 16; Json lj; for (int v = 0; v < 2; v++) { size_t o = base; tz = Json::objeto(); for (auto& s : S) { Json e = Json::lista(); e.mas(s.q ? s.q : s.f.t == "F32" ? 0 : 1).mas(s.f.f).mas(s.f.c).mas(o).mas(tam(s)); tz.pon(s.n, e); o = (o + tam(s) + 63) & ~(size_t)63; } lj = Json::lista(); lj.mas(o).mas(let.size()); Json j = Json::objeto(); j.pon("config", cj).pon("tensores", tz).pon("letras", lj); cab = j.texto(); if (cab.size() + 12 > base) { base = (cab.size() + 8192) & ~4095ull; } else break; }
  FILE* f = fopen(a[3], "wb"); uint32_t nj = (uint32_t)cab.size(); fwrite("MILISAV1", 1, 8, f); fwrite(&nj, 4, 1, f); fwrite(cab.data(), 1, nj, f); Hilos H((int)std::thread::hardware_concurrency()); double errT = 0, sumT = 0;
  for (auto& s : S) {
    fseeko(f, (off_t)tz[s.n][3].num(), SEEK_SET); bool tab = s.n == "tabla";
    if (!s.q) { size_t fb = tam(s) / s.f.f; for (int r = 0; r < s.f.f; r++) fwrite(s.f.p + (size_t)(tab ? orden[r] : r) * fb, 1, fb, f); continue; }
    int G = s.f.c / 32, R = (s.f.f + 7) / 8; vector<Bloque4> out(s.q == 4 ? (size_t)R * G : 0); vector<Bloque8> ou8(s.q == 8 ? (size_t)R * G : 0); vector<float> iw(s.f.c, 1.f); bool hay = false; if (auto& v = imp[s.n]; v.largo() == (size_t)s.f.c) { hay = true; double m = 0; for (auto& x : v.l) m += x.num(); m /= s.f.c; for (int i = 0; i < s.f.c; i++) iw[i] = (float)(v.l[i].num() / m + 1e-3); }
    vector<double> er(R), sm(R);
    H.repartir(R, [&](int r, int) {
      vector<float> x(s.f.c * 8); for (int u = 0; u < 8; u++) { int fi = r * 8 + u; if (fi >= s.f.f) continue; const uint16_t* w = (const uint16_t*)(s.f.p + (size_t)(tab ? orden[fi] : fi) * s.f.c * 2); for (int i = 0; i < s.f.c; i++) { uint32_t v = (uint32_t)w[i] << 16; memcpy(&x[u * s.f.c + i], &v, 4); } }
      for (int u = 0; u < 8; u++) { float sg = 0; for (int i = 0; i < s.f.c; i++) sg += x[u * s.f.c + i] * x[u * s.f.c + i]; sg /= s.f.c; for (int g = 0; g < G; g++) { const float* p = &x[u * s.f.c + g * 32]; float w[32]; uint8_t q[32]; for (int i = 0; i < 32; i++) w[i] = iw[g * 32 + i] * std::sqrt(sg + p[i] * p[i]); if (s.q == 8) { Bloque8& b = ou8[(size_t)r * G + g]; grupo<127, 2>(p, w, b.escala[u], b.cero[u], q); float e = de16(b.escala[u]); for (int i = 0; i < 32; i++) { float dd = p[i] - e * (q[i] - b.cero[u] / 2.f); er[r] += dd * dd; sm[r] += p[i] * p[i]; b.q[(i >> 2) * 32 + u * 4 + (i & 3)] = q[i]; } continue; }
        Bloque4& b = out[(size_t)r * G + g]; grupo<15, 16>(p, w, b.escala[u], b.cero[u], q); float e = de16(b.escala[u]); for (int i = 0; i < 32; i++) { float dd = p[i] - e * (q[i] - b.cero[u] / 16.f); er[r] += dd * dd; sm[r] += p[i] * p[i]; } for (int k = 0; k < 4; k++) for (int j = 0; j < 4; j++) b.q[k * 32 + u * 4 + j] = q[k * 4 + j] | q[k * 4 + 16 + j] << 4; } }
    });
    if (s.q == 8) fwrite(ou8.data(), sizeof(Bloque8), ou8.size(), f); else fwrite(out.data(), sizeof(Bloque4), out.size(), f); double e = 0, m = 0; for (int r = 0; r < R; r++) e += er[r], m += sm[r]; errT += e; sumT += m; if (s.n[0] == '0' || tab) printf("%-10s error %.2f %%%s\n", s.n.c_str(), 100 * std::sqrt(e / m), hay ? " (con importancia)" : ""); fflush(stdout);
  }
  fseeko(f, (off_t)lj[(size_t)0].num(), SEEK_SET); fwrite(let.data(), 1, let.size(), f); size_t t = ftello(f); fclose(f); printf("listo: %.0f MB, error medio %.2f %%\n", t / 1e6, 100 * std::sqrt(errT / sumT));
}

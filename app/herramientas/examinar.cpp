// Herramienta de taller: mide el cerebro. Modos: letras archivo | duda archivo [n] | peso archivo salida [n] | escribir "pedido" [n]
#include "../src/cerebro.h"
#include <algorithm>
#include <map>
int main(int n, char** a) {
  if (n < 4) return puts("uso: examinar cerebro modo dato ..."), 1;
  Cerebro c; Txt e; double t0 = ahora(); const char* fz = getenv("CUENTAS"); if (!c.abrir(a[1], getenv("HILOS") ? atoi(getenv("HILOS")) : 0, getenv("TARJETA") != nullptr, e, fz)) return printf("%s\n", e.c_str()), 1;
  fprintf(stderr, "%s · %s · abrir %.2f s\n", c.c.nombre.c_str(), c.aparato.c_str(), ahora() - t0); Txt m = a[2], d;
  if (m == "letras") { leerArchivo(a[3], d); for (int i : c.letras.partir(d)) printf("%u ", c.letras.original[i]); return 0; }
  if (m == "duda" || m == "peso") {
    leerArchivo(a[3], d); auto ids = c.letras.partir(d); int N = n > (m == "duda" ? 4 : 5) ? atoi(a[m == "duda" ? 4 : 5]) : 2048; if ((int)ids.size() > N) ids.resize(N); double s = 0; int k = 0;
    std::map<Txt, std::pair<vector<double>, double>> imp; if (m == "peso") c.espia = [&](const Txt& nm, const float* x, int f, int C) { auto& r = imp[nm]; if (r.first.empty()) r.first.resize(C); for (int i = 0; i < f; i++) for (int j = 0; j < C; j++) r.first[j] += (double)x[(size_t)i * C + j] * x[(size_t)i * C + j]; r.second += f; };
    int F = c.c.comunes; c.cadaPalabra = [&](int p, const float* l) { if (p + 1 >= (int)ids.size()) return; float mx = *std::max_element(l, l + F); double z = 0; for (int i = 0; i < F; i++) z += std::exp((double)l[i] - mx); if (ids[p + 1] < F) { s -= l[ids[p + 1]] - mx - std::log(z); k++; } };
    double t = ahora(); c.avanzar(ids.data(), (int)ids.size(), nullptr, true); fprintf(stderr, "%d palabras · duda %.4f (perplejidad %.3f) · %.1f palabras/s\n", (int)ids.size(), s / k, std::exp(s / k), ids.size() / (ahora() - t));
    if (m == "peso") { Json j = Json::objeto(); for (auto& [nm, r] : imp) { Json l = Json::lista(); for (double v : r.first) l.mas(v / r.second); j.pon(nm, l); } guardarArchivo(a[4], j.texto()); } return 0;
  }
  if (m == "distancia") {                                          // cuánto se aparta un cerebro comprimido del original: distancia archivo n otro.cerebro
    Cerebro o; if (!o.abrir(a[5], getenv("HILOS") ? atoi(getenv("HILOS")) : 0, false, e, fz)) return puts(e.c_str()), 1; leerArchivo(a[3], d); auto ids = c.letras.partir(d); ids.resize(std::min((int)ids.size(), atoi(a[4]))); const int F = c.c.comunes, B = 64; vector<float> l((size_t)B * F); double kl = 0, ig = 0; int k = 0, base = 0; auto prob = [&](const float* x, vector<double>& p) { float mx = *std::max_element(x, x + F); double z = 0; for (int i = 0; i < F; i++) z += p[i] = std::exp((double)x[i] - mx); for (auto& v : p) v /= z; }; vector<double> P(F), Q(F);
    c.cadaPalabra = [&](int p, const float* x) { memcpy(&l[(size_t)(p - base) * F], x, F * 4); }; o.cadaPalabra = [&](int p, const float* x) { const float* y = &l[(size_t)(p - base) * F]; prob(y, P); prob(x, Q); double s = 0; for (int i = 0; i < F; i++) if (P[i] > 1e-12) s += P[i] * std::log(P[i] / std::max(1e-30, Q[i])); kl += s; ig += std::max_element(y, y + F) - y == std::max_element(x, x + F) - x; k++; };
    for (int i = 0; i < (int)ids.size(); i += B) { int q = std::min(B, (int)ids.size() - i); base = i; c.avanzar(&ids[i], q, nullptr, true); o.avanzar(&ids[i], q, nullptr, true); } printf("distancia %.4f · misma elección %.1f %%\n", kl / k, 100 * ig / k); return 0;
  }
  Txt p = Txt("<|im_start|>system\nEres Milisav IA. Respondes en español, claro y breve.<|im_end|>\n<|im_start|>user\n") + a[3] + "<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"; auto ids = c.letras.partir(p, true); int N = n > 4 ? atoi(a[4]) : 200; vector<float> l(c.c.comunes); double t = ahora(); c.avanzar(ids.data(), (int)ids.size(), l.data()); double t1 = ahora(); int fin = c.letras.idEspecial("<|im_end|>"), k = 0;
  for (; k < N; k++) { int i = int(std::max_element(l.begin(), l.end()) - l.begin()); if (i == fin) break; auto w = c.letras.trozo(i); fwrite(w.data(), 1, w.size(), stdout); fflush(stdout); c.avanzar(&i, 1, l.data()); }
  fprintf(stderr, "\n[leer %d a %.1f/s · escribir %d a %.1f/s]\n", (int)ids.size(), ids.size() / (t1 - t), k, k / (ahora() - t1));
}

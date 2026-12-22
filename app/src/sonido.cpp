#include "sonido.h"
#ifdef _WIN32
#define NOMINMAX
#include <windows.h>
#include <mmsystem.h>
#endif
enum { CUADRADA, SIERRA, TRIANGULO, SENO, RUIDO }; static const double HZ = 48000;
void Sonido::tono(double f, double f2, double d, int ti, double v, double t) { voces.push_back({f, f2, d, v, -t, 0, 0, ti}); } void Sonido::ruido(double d, double v, double f) { voces.push_back({f, 0, d, v, 0, 0, 0, RUIDO}); }
void Sonido::evento(const Txt& e) {
  if (mudo) return; std::lock_guard g(m); if (voces.size() > 40) return; auto serie = [&](std::initializer_list<double> l, double d, int ti, double v, double p) { int i = 0; for (double f : l) tono(f, 0, d, ti, v, i++ * p); };
  if (e == "salto") tono(300, 620, .16, CUADRADA, .07); else if (e == "salto2") tono(460, 900, .16, CUADRADA, .07); else if (e == "premio") tono(880, 0, .07, CUADRADA, .07), tono(1320, 0, .16, CUADRADA, .07, .06); else if (e == "golpe") tono(220, 60, .3, SIERRA, .16), ruido(.2, .2, 900); else if (e == "mata") tono(520, 120, .18, CUADRADA, .1), ruido(.12, .12, 900); else if (e == "granmuerte") ruido(.9, .35, 500), tono(200, 40, .8, SIERRA, .18); else if (e == "tiro") tono(900, 260, .09, CUADRADA, .04); else if (e == "tiroE") tono(340, 160, .16, SIERRA, .05); else if (e == "impacto") tono(240, 180, .06, CUADRADA, .06); else if (e == "escudo") tono(700, 1400, .25, SENO, .14); else if (e == "poder") tono(500, 1000, .2, SENO, .1); else if (e == "turbo") ruido(.5, .16, 1600), tono(180, 520, .45, SIERRA, .07);
  else if (e == "punto") serie({523, 659, 784}, .14, TRIANGULO, .14, .08); else if (e == "ola") serie({392, 523}, .18, SIERRA, .08, .12); else if (e == "jefe") serie({196, 185, 174, 130}, .3, SIERRA, .13, .17); else if (e == "caida") tono(500, 70, .55, SENO, .18); else if (e == "choque") ruido(.18, .2, 700); else if (e == "vida") serie({659, 784, 1046}, .13, SENO, .14, .07); else if (e == "cambio") tono(420, 520, .05, TRIANGULO, .05); else if (e == "gana") serie({523, 659, 784, 1046, 784, 1046}, .24, CUADRADA, .09, .1); else if (e == "pierde") serie({392, 330, 262, 196}, .3, TRIANGULO, .15, .16);
}
void Sonido::juego(const Guion& s) { std::lock_guard g(m); mundo = s.mundo; vel = s.velocidad; Azar r(s.semilla + 9); mel.clear(); baj.clear(); int n = 5; for (int i = 0; i < 32; i++) { if (r() < 0.3 && i % 4) mel.push_back(-1); else n = std::max(0, std::min(11, n + (int)std::floor(r() * 5) - 2)), mel.push_back(n); } for (int i = 0; i < 4; i++) baj.push_back((int)std::floor(r() * 4)); paso = 0; sig = reloj + 0.1; }
void Sonido::sonar(bool si) { if (si && !suena) { std::lock_guard g(m); voces.clear(); sig = reloj + 0.05; } suena = si; }
void Sonido::musica(double t0, double dt) {
  static const std::map<Txt, std::array<int, 5>> E = {{"bosque", {0, 2, 4, 7, 9}}, {"desierto", {0, 1, 4, 5, 8}}, {"nieve", {0, 2, 4, 7, 11}}, {"ciudad", {0, 3, 5, 7, 10}}, {"espacio", {0, 2, 3, 7, 10}}, {"oceano", {0, 2, 4, 6, 9}}, {"volcan", {0, 1, 3, 7, 8}}, {"dulces", {0, 2, 4, 7, 9}}, {"noche", {0, 3, 5, 6, 10}}, {"castillo", {0, 2, 3, 7, 8}}}; auto it = E.find(mundo); auto& T = it == E.end() ? E.at("bosque") : it->second; double d = 60 / (104 + vel * 9) / 2;
  while (!mel.empty() && sig < t0 + dt) { int i = paso++ % 32, n = mel[i]; double t = std::max(0., sig - t0); auto H = [&](int k, int o) { return 110 * std::pow(2, (T[k % 5] + 12 * (k / 5)) / 12. + o); }; if (n >= 0) tono(H(n, 1), 0, d * 1.5, TRIANGULO, .045, t); if (i % 4 == 0) tono(H(baj[i >> 3], 0), 0, d * 3, SENO, .1, t); if (i % 8 == 4) tono(180, 70, .07, CUADRADA, .02, t); sig += d; }
}
void Sonido::mezclar(float* o, int n) {
  std::lock_guard g(m); std::fill_n(o, n, 0.f); double meta = suena && !mudo ? 0.6 : 0; if (meta == 0 && volumen < 1e-4) { voces.clear(); return; } if (suena) musica(reloj, n / HZ); reloj += n / HZ;
  for (auto& v : voces) for (int i = 0; i < n; i++) { double t = v.t; v.t += 1 / HZ; if (t < 0) continue; if (t >= v.d) break; if (v.tipo == RUIDO) { rn ^= rn << 13; rn ^= rn >> 17; rn ^= rn << 5; double k = 1 - t / v.d, x = (rn / 2147483648.0 - 1) * k * k; v.lp += (x - v.lp) * std::min(1., 6.2832 * v.f / HZ); o[i] += (float)(v.lp * v.v * 1.6); continue; } double f = v.f2 ? v.f * std::pow(v.f2 / v.f, t / v.d) : v.f; v.fase += f / HZ; double p = v.fase - std::floor(v.fase), x = v.tipo == CUADRADA ? (p < 0.5 ? 1 : -1) : v.tipo == SIERRA ? 2 * p - 1 : v.tipo == TRIANGULO ? 4 * std::fabs(p - 0.5) - 1 : std::sin(p * 6.283185307), a = t < 0.008 ? std::pow(v.v / 1e-4, t / 0.008) * 1e-4 : v.v * std::pow(1e-4 / v.v, (t - 0.008) / (v.d - 0.008)); o[i] += (float)(x * a); }
  std::erase_if(voces, [](auto& v) { return v.t >= v.d; }); for (int i = 0; i < n; i++) { volumen += (meta - volumen) * 0.0015; o[i] = (float)std::tanh(o[i] * volumen * 1.4); }
}
#ifdef _WIN32
Sonido::Sonido() {
  h = std::thread([this] {
    SetThreadPriority(GetCurrentThread(), THREAD_PRIORITY_TIME_CRITICAL); HANDLE ev = CreateEventW(nullptr, 0, 0, nullptr); HWAVEOUT w = nullptr; constexpr int B = 4, N = 720; static int16_t d[B][N * 2]; float f[N]; WAVEHDR k[B]{}; int vacios = 0;
    while (!fin) {
      if (!w) { if (!suena) { Sleep(30); continue; } WAVEFORMATEX fo{WAVE_FORMAT_PCM, 2, 48000, 192000, 4, 16, 0}; if (waveOutOpen(&w, WAVE_MAPPER, &fo, (DWORD_PTR)ev, 0, CALLBACK_EVENT) != MMSYSERR_NOERROR) { w = nullptr; Sleep(1000); continue; } for (int i = 0; i < B; i++) k[i] = {}, k[i].lpData = (LPSTR)d[i], k[i].dwBufferLength = sizeof d[i], waveOutPrepareHeader(w, &k[i], sizeof k[i]), k[i].dwFlags |= WHDR_DONE; vacios = 0; }
      bool hubo = false; for (int i = 0; i < B; i++) if (k[i].dwFlags & WHDR_DONE) { mezclar(f, N); for (int j = 0; j < N; j++) d[i][j * 2] = d[i][j * 2 + 1] = (int16_t)(f[j] * 32000); k[i].dwFlags &= ~WHDR_DONE; waveOutWrite(w, &k[i], sizeof k[i]); hubo = true; vacios = suena ? 0 : vacios + 1; }
      if (vacios > 200) { waveOutReset(w); for (auto& q : k) waveOutUnprepareHeader(w, &q, sizeof q); waveOutClose(w); w = nullptr; continue; } if (!hubo) WaitForSingleObject(ev, 100);
    } if (w) { waveOutReset(w); for (auto& q : k) waveOutUnprepareHeader(w, &q, sizeof q); waveOutClose(w); } CloseHandle(ev);
  });
}
#else
Sonido::Sonido() {}
#endif
Sonido::~Sonido() { fin = true; if (h.joinable()) h.join(); }

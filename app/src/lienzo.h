// Dibujo de la ventana: formas suaves, iconos, imágenes y letras. Todo cae en una imagen propia.
#pragma once
#include "nucleo.h"
#include <unordered_map>
struct Caja { int x = 0, y = 0, w = 0, h = 0; bool tiene(int a, int b) const { return a >= x && b >= y && a < x + w && b < y + h; } Caja mete(int m) const { return {x + m, y + m, w - 2 * m, h - 2 * m}; } Caja cruza(const Caja& o) const { int a = std::max(x, o.x), b = std::max(y, o.y); return {a, b, std::max(0, std::min(x + w, o.x + o.w) - a), std::max(0, std::min(y + h, o.y + o.h) - b)}; } bool vacia() const { return w <= 0 || h <= 0; } bool operator==(const Caja&) const = default; };
using Color = uint32_t;                                          // 0xAARRGGBB
inline Color velo(Color c, double a) { return (c & 0xffffff) | (uint32_t)(a * (c >> 24)) << 24; }
enum Letra { NORMAL, FUERTE, CURSIVA, CHICA, CHICAF, TITULO, SUB, GRANDE, ENORME, CODIGO, NLETRAS };
struct Fuentes {                                                  // letras del sistema (Segoe UI); la forma se pinta aquí mismo
  Fuentes(); ~Fuentes(); void escala(double e); int ancho(Letra f, const Txt& t); int alto(Letra f) const { return al[f]; } struct Mancha { int w, h; vector<uint8_t> c; }; const Mancha& mancha(Letra f, const Txt& t);
  double e = 0;
 private: void* fu[NLETRAS] = {}; int al[NLETRAS] = {}; void *dc = nullptr, *bmp = nullptr; uint32_t* px = nullptr; int bw = 0, bh = 0; void lugar(int w, int h); std::unordered_map<Txt, Mancha> guardadas; std::unordered_map<Txt, int> anchos[NLETRAS];
};
struct Lienzo {
  vector<uint32_t> px; int w = 0, h = 0; Caja clip; Fuentes* F = nullptr;
  void medir(int W, int H) { if (W != w || H != h) w = W, h = H, px.assign((size_t)W * H, 0xff000000); clip = {0, 0, W, H}; }
  void llena(Caja c, Color k); void redondo(Caja c, float r, Color k); void borde(Caja c, float r, float g, Color k); void circulo(float x, float y, float r, Color k); void sombra(Caja c, float r, float difuso, Color k);
  void degradado(Caja c, Color arriba, Color abajo); void imagen(const uint32_t* s, int sw, int sh, Caja d, float r, Hilos* H = nullptr);
  int texto(int x, int y, const Txt& t, Letra f, Color k, int max = 0); int textoMedio(Caja c, const Txt& t, Letra f, Color k); int textoDer(int x, int y, const Txt& t, Letra f, Color k) { int a = F->ancho(f, t); texto(x - a, y, t, f, k); return a; }
  int parrafo(int x, int y, int ancho, const Txt& t, Letra f, Color k, bool mide = false, int renglon = 0, int maxLineas = 0);        // devuelve el alto
  void punto(int x, int y, Color k); void esquinas(Caja c, float r, Color fuera);
  void icono(const char* nombre, float x, float y, float tam, Color k);
 private: std::unordered_map<Txt, vector<uint8_t>> iconos;
};
vector<uint32_t> dibujoLogo(int t);                             // el icono de Milisav IA a cualquier tamaño, con transparencia
Txt cabe(Fuentes& F, Letra f, const Txt& t, int max); vector<Txt> partirLineas(Fuentes& F, Letra f, const Txt& t, int ancho);
#ifdef _WIN32
std::wstring aW(const Txt& t); Txt deW(const wchar_t* s, int n = -1);
#endif

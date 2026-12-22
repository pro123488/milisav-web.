// Hace el icono de Windows a partir del mismo dibujo que usa la aplicación. icono salida.ico
#include "../src/lienzo.h"
int main(int, char** a) {
  const int T[] = {16, 20, 24, 32, 40, 48, 64, 128, 256}; Txt cab, cuerpo; auto p2 = [](Txt& o, uint32_t v) { o += (char)v; o += (char)(v >> 8); }; auto p4 = [&](Txt& o, uint32_t v) { p2(o, v & 0xffff); p2(o, v >> 16); }; p2(cab, 0); p2(cab, 1); p2(cab, 9); uint32_t pos = 6 + 16 * 9;
  for (int t : T) { auto v = dibujoLogo(t); Txt b; p4(b, 40); p4(b, t); p4(b, t * 2); p2(b, 1); p2(b, 32); for (int i = 0; i < 6; i++) p4(b, 0); for (int y = t; y-- > 0;) for (int x = 0; x < t; x++) p4(b, v[y * t + x]); b += Txt((size_t)((t + 31) / 32 * 4) * t, 0); cab += (char)t; cab += (char)t; p2(cab, 0); p2(cab, 1); p2(cab, 32); p4(cab, (uint32_t)b.size()); p4(cab, pos); pos += (uint32_t)b.size(); cuerpo += b; } return guardarArchivo(a[1], cab + cuerpo) ? 0 : 1;
}

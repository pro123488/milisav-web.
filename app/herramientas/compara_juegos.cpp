// Entiende cada frase, juega solo y muestra el resultado, para compararlo con la página (compara_juegos.mjs).
#include "../src/juegos.h"
int main(int n, char** a) {
  Txt t; leerArchivo(a[1], t); for (size_t i = 0; i < t.size();) { size_t e = t.find('\n', i); if (e == Txt::npos) e = t.size(); Txt l = t.substr(i, e - i); i = e + 1; if (l.empty()) continue; Json j = Json::leer(l); Guion g = limpiarJuego(j); Sim S(g); int k = 0; double h = 0; while (k < 240 * 60 && !S.estado) { S.paso(S.bot()); S.ev.clear(); k++; h += S.p.x + S.p.z * 3; } printf("%s|%s|%d|%d|%d|%d|%d|%.1f\n", TIPO_ID[g.tipo], g.titulo.c_str(), S.estado, k, S.vidas, S.puntos, (int)S.enem.size(), h); }
}

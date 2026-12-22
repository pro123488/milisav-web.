// Buscador de patrones en texto («expresiones regulares»), propio y pequeño.
#pragma once
#include "nucleo.h"
struct Hallazgo {
  bool ok = false; int a = 0, b = 0; vector<std::pair<int, int>> g; const vector<uint32_t>* t = nullptr; std::shared_ptr<vector<uint32_t>> dueno;
  explicit operator bool() const { return ok; }
  Txt txt(int i = 0) const { int x = i ? g[i - 1].first : a, y = i ? g[i - 1].second : b; return x < 0 ? Txt() : deLetras(*t, x, y); }
  bool hay(int i) const { return g[i - 1].first >= 0; }
};
struct Regla {
  explicit Regla(std::string_view patron, bool igual = false);         // igual: no distingue mayúsculas
  Hallazgo busca(const Txt& s) const;
  Hallazgo buscaEn(std::shared_ptr<vector<uint32_t>> t, int desde) const;
  Txt cambia(const Txt& s, const std::function<Txt(const Hallazgo&)>& f, bool todas = true) const;
  Txt cambia(const Txt& s, const Txt& por, bool todas = true) const { return cambia(s, [&](const Hallazgo&) { return por; }, todas); }
 private:
  struct Nodo { enum T { Letra, Punto, Clase, Grupo, Ini, Fin, Borde, Mira } t; uint32_t c = 0; bool no = false; vector<std::pair<uint32_t, uint32_t>> r; vector<vector<Nodo>> alt; int cap = -1, min = 1, max = 1; bool pereza = false; };
  vector<vector<Nodo>> raiz; int caps = 0; bool igual; vector<uint32_t> P; size_t i = 0;
  vector<vector<Nodo>> alternas(); Nodo atomo(); void clase(Nodo& n, uint32_t c); struct M;
};
const Regla& regla(std::string_view patron, bool igual = false);        // las guarda para no repetir trabajo
inline bool hay(const Txt& s, std::string_view patron) { return regla(patron).busca(s).ok; }

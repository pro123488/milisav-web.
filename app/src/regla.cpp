#include "regla.h"
#include <map>
Regla::Regla(std::string_view p, bool ig) : igual(ig), P(aLetras(p)) { raiz = alternas(); }
vector<vector<Regla::Nodo>> Regla::alternas() {
  vector<vector<Nodo>> r(1);
  while (i < P.size() && P[i] != ')') {
    if (P[i] == '|') { i++; r.emplace_back(); continue; }
    Nodo n = atomo(); if (i < P.size()) {
      auto num = [&] { int v = 0; while (i < P.size() && P[i] >= '0' && P[i] <= '9') v = v * 10 + (P[i++] - '0'); return v; }; uint32_t q = P[i];
      if (q == '?') n.min = 0, n.max = 1, i++; else if (q == '*') n.min = 0, n.max = 1 << 30, i++; else if (q == '+') n.min = 1, n.max = 1 << 30, i++; else if (q == '{') { i++; n.min = num(); n.max = n.min; if (P[i] == ',') { i++; n.max = P[i] == '}' ? 1 << 30 : num(); } i++; }
      if ((q == '?' || q == '*' || q == '+' || q == '{') && i < P.size() && P[i] == '?') n.pereza = true, i++;
    }
    r.back().push_back(std::move(n));
  }
  return r;
}
void Regla::clase(Nodo& n, uint32_t c) {
  if (c == 'd' || c == 'w') n.r.push_back({'0', '9'}); if (c == 'w') { n.r.push_back({'a', 'z'}); n.r.push_back({'A', 'Z'}); n.r.push_back({'_', '_'}); } if (c == 's') { n.r.push_back({9, 13}); n.r.push_back({' ', ' '}); n.r.push_back({0xA0, 0xA0}); }
}
Regla::Nodo Regla::atomo() {
  Nodo n; uint32_t c = P[i++]; n.t = Nodo::Letra; n.c = c;
  if (c == '.') n.t = Nodo::Punto; else if (c == '^') n.t = Nodo::Ini; else if (c == '$') n.t = Nodo::Fin;
  else if (c == '\\') { c = P[i++]; n.c = c; if (c == 'b') n.t = Nodo::Borde; else if (strchr("dws", (int)c)) n.t = Nodo::Clase, clase(n, c); else if (strchr("DWS", (int)c)) n.t = Nodo::Clase, n.no = true, clase(n, c | 32); else if (c == 'n') n.c = '\n'; }
  else if (c == '[') { n.t = Nodo::Clase; if (P[i] == '^') n.no = true, i++; while (P[i] != ']') { uint32_t a = P[i++]; if (a == '\\') { a = P[i++]; if (strchr("dws", (int)a)) { clase(n, a); continue; } if (a == 'n') a = '\n'; } uint32_t b = a; if (P[i] == '-' && P[i + 1] != ']') { i++; b = P[i++]; } n.r.push_back({a, b}); } i++; }
  else if (c == '(') { n.t = Nodo::Grupo; if (P[i] == '?') { uint32_t k = P[i + 1]; i += 2; if (k != ':') n.t = Nodo::Mira, n.no = k == '!'; } else n.cap = caps++; n.alt = alternas(); i++; }
  return n;
}
static uint32_t menor(uint32_t c) { return (c >= 'A' && c <= 'Z') || (c >= 0xC0 && c <= 0xDE && c != 0xD7) ? c + 32 : c; }
struct Regla::M {
  const Regla& R; const vector<uint32_t>& t; vector<std::pair<int, int>> g; using Sigue = std::function<bool(int)>; int pasos = 0;
  bool letra(uint32_t c) const { return (c | 32) - 'a' < 26u || c - '0' < 10u || c == '_'; }
  bool una(const Nodo& n, int p) const {
    if (p >= (int)t.size()) return false; uint32_t c = t[p]; if (n.t == Nodo::Letra) return c == n.c || (R.igual && menor(c) == menor(n.c)); if (n.t == Nodo::Punto) return c != '\n';
    bool d = false; for (auto& r : n.r) if ((c >= r.first && c <= r.second) || (R.igual && ((menor(c) >= r.first && menor(c) <= r.second) || (c >= 'a' && c <= 'z' && c - 32 >= r.first && c - 32 <= r.second)))) { d = true; break; } return d != n.no;
  }
  bool alt(const vector<vector<Nodo>>& A, int p, const Sigue& k) { for (auto& s : A) if (sec(s, 0, p, k)) return true; return false; }
  bool rep(const vector<Nodo>& s, size_t j, int v, int p, const Sigue& k) {              // grupos repetidos
    const Nodo& n = s[j]; auto mas = [&] { if (v >= n.max) return false; auto v0 = n.cap >= 0 ? g[n.cap] : std::pair<int, int>{}; if (alt(n.alt, p, [&](int q) { if (q == p && v >= n.min) return false; auto a = n.cap >= 0 ? g[n.cap] : v0; if (n.cap >= 0) g[n.cap] = {p, q}; if (rep(s, j, v + 1, q, k)) return true; if (n.cap >= 0) g[n.cap] = a; return false; })) return true; if (n.cap >= 0) g[n.cap] = v0; return false; };
    auto ya = [&] { return v >= n.min && sec(s, j + 1, p, k); }; return n.pereza ? ya() || mas() : mas() || ya();
  }
  bool sec(const vector<Nodo>& s, size_t j, int p, const Sigue& k) {
    if (++pasos > 400000) return false;
    for (; j < s.size(); j++) {
      const Nodo& n = s[j];
      if (n.t == Nodo::Ini) { if (p) return false; continue; } if (n.t == Nodo::Fin) { if (p != (int)t.size()) return false; continue; }
      if (n.t == Nodo::Borde) { if ((p > 0 && letra(t[p - 1])) == (p < (int)t.size() && letra(t[p]))) return false; continue; }
      if (n.t == Nodo::Mira) { if (alt(n.alt, p, [](int) { return true; }) == n.no) return false; continue; }
      if (n.t == Nodo::Grupo) return rep(s, j, 0, p, k);
      if (n.min == 1 && n.max == 1) { if (!una(n, p)) return false; p++; continue; }
      int m = 0; if (n.pereza) { while (m < n.min) { if (!una(n, p + m)) return false; m++; } for (;; m++) { if (sec(s, j + 1, p + m, k)) return true; if (m >= n.max || !una(n, p + m)) return false; } }
      while (m < n.max && una(n, p + m)) m++; for (; m >= n.min; m--) if (sec(s, j + 1, p + m, k)) return true; return false;
    }
    return k(p);
  }
};
Hallazgo Regla::buscaEn(std::shared_ptr<vector<uint32_t>> t, int desde) const {
  Hallazgo h; h.dueno = t; h.t = t.get(); M m{*this, *t, {}};
  for (int p = desde; p <= (int)t->size(); p++) { m.g.assign(caps, {-1, -1}); m.pasos = 0; int fin = 0; if (m.alt(raiz, p, [&](int q) { fin = q; return true; })) { h.ok = true; h.a = p; h.b = fin; h.g = m.g; return h; } }
  return h;
}
Hallazgo Regla::busca(const Txt& s) const { return buscaEn(std::make_shared<vector<uint32_t>>(aLetras(s)), 0); }
Txt Regla::cambia(const Txt& s, const std::function<Txt(const Hallazgo&)>& f, bool todas) const {
  auto t = std::make_shared<vector<uint32_t>>(aLetras(s)); Txt o; int p = 0;
  while (p <= (int)t->size()) { Hallazgo h = buscaEn(t, p); if (!h) break; o += deLetras(*t, p, h.a); o += f(h); if (h.b == h.a) { if (h.a < (int)t->size()) ponerUtf8(o, (*t)[h.a]); p = h.a + 1; } else p = h.b; if (!todas) break; }
  if (p < (int)t->size()) o += deLetras(*t, p); return o;
}
const Regla& regla(std::string_view p, bool ig) { static std::mutex m; static std::map<Txt, std::unique_ptr<Regla>> c; std::lock_guard<std::mutex> g(m); Txt k = (ig ? "i" : "c") + Txt(p); auto& r = c[k]; if (!r) r = std::make_unique<Regla>(p, ig); return *r; }

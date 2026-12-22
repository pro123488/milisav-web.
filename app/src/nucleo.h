// Piezas básicas de Milisav IA para Windows: texto, JSON, archivos e hilos. Todo propio, sin librerías.
#pragma once
#include <atomic>
#include <cmath>
#include <condition_variable>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <memory>
#include <mutex>
#include <string>
#include <string_view>
#include <thread>
#include <utility>
#include <vector>

using Txt = std::string;
using std::vector;

/* ---------- Texto UTF-8 ---------- */
inline void ponerUtf8(Txt& o, uint32_t c) {
  if (c < 0x80) o += (char)c;
  else if (c < 0x800) { o += (char)(0xC0 | c >> 6); o += (char)(0x80 | (c & 63)); }
  else if (c < 0x10000) { o += (char)(0xE0 | c >> 12); o += (char)(0x80 | (c >> 6 & 63)); o += (char)(0x80 | (c & 63)); }
  else { o += (char)(0xF0 | c >> 18); o += (char)(0x80 | (c >> 12 & 63)); o += (char)(0x80 | (c >> 6 & 63)); o += (char)(0x80 | (c & 63)); }
}
// Lee un carácter y avanza i. Los bytes sueltos se devuelven como U+FFFD.
inline uint32_t leerUtf8(std::string_view s, size_t& i) {
  uint8_t a = s[i++];
  if (a < 0x80) return a;
  int n = a >= 0xF0 ? 3 : a >= 0xE0 ? 2 : a >= 0xC2 ? 1 : 0;
  if (!n || a > 0xF4 || i + n > s.size()) return 0xFFFD;
  uint32_t c = a & (0x3F >> n);
  for (int k = 0; k < n; k++) { uint8_t b = s[i + k]; if ((b & 0xC0) != 0x80) return 0xFFFD; c = c << 6 | (b & 63); }
  i += n;
  return c;
}
inline vector<uint32_t> aLetras(std::string_view s) { vector<uint32_t> r; r.reserve(s.size()); for (size_t i = 0; i < s.size();) r.push_back(leerUtf8(s, i)); return r; }
inline Txt deLetras(const vector<uint32_t>& v, size_t a = 0, size_t b = (size_t)-1) { Txt o; for (size_t i = a; i < std::min(b, v.size()); i++) ponerUtf8(o, v[i]); return o; }
// Cuántos bytes del final son un carácter a medias (para no mostrarlo todavía).
inline size_t colaIncompleta(std::string_view s) {
  for (size_t k = 1; k <= 3 && k <= s.size(); k++) { uint8_t b = s[s.size() - k]; if (b >= 0xC0) { size_t n = b >= 0xF0 ? 4 : b >= 0xE0 ? 3 : 2; return n > k ? k : 0; } if (b < 0x80) return 0; }
  return 0;
}
template <class... A> Txt fmt(const char* f, A... a) { int n = snprintf(nullptr, 0, f, a...); Txt s(n, 0); snprintf(s.data(), n + 1, f, a...); return s; }

/* ---------- JSON ---------- */
struct Json {
  enum Tipo { Nulo, Bool, Num, Texto, Lista, Objeto } t = Nulo;
  double n = 0; Txt s; vector<Json> l; vector<std::pair<Txt, Json>> o;
  Json() {}
  Json(bool b) : t(Bool), n(b) {}
  Json(double v) : t(Num), n(v) {}
  Json(int v) : t(Num), n(v) {}
  Json(int64_t v) : t(Num), n((double)v) {}
  Json(size_t v) : t(Num), n((double)v) {}
  Json(const char* v) : t(Texto), s(v) {}
  Json(Txt v) : t(Texto), s(std::move(v)) {}
  static Json lista() { Json j; j.t = Lista; return j; }
  static Json objeto() { Json j; j.t = Objeto; return j; }
  bool esNum() const { return t == Num; } bool esTxt() const { return t == Texto; } bool esObj() const { return t == Objeto; } bool esLista() const { return t == Lista; }
  bool si() const { return t == Bool || t == Num ? n != 0 : t == Texto ? !s.empty() : t >= Lista; }
  double num(double d = 0) const { return t == Num || t == Bool ? n : d; }
  const Txt& txt() const { static const Txt v; return t == Texto ? s : v; }
  const Json& operator[](std::string_view k) const { static const Json nulo; if (t == Objeto) for (auto& p : o) if (p.first == k) return p.second; return nulo; }
  const Json& operator[](size_t i) const { static const Json nulo; return t == Lista && i < l.size() ? l[i] : nulo; }
  Json& pon(const Txt& k, Json v) { t = Objeto; for (auto& p : o) if (p.first == k) { p.second = std::move(v); return *this; } o.emplace_back(k, std::move(v)); return *this; }
  Json& mas(Json v) { t = Lista; l.push_back(std::move(v)); return *this; }
  size_t largo() const { return t == Lista ? l.size() : o.size(); }
  static void cadena(Txt& r, const Txt& s) {
    r += '"';
    for (unsigned char c : s) { if (c == '"' || c == '\\') { r += '\\'; r += (char)c; } else if (c == '\n') r += "\\n"; else if (c == '\t') r += "\\t"; else if (c < 32) r += fmt("\\u%04x", c); else r += (char)c; }
    r += '"';
  }
  void escribir(Txt& r) const {
    switch (t) {
      case Nulo: r += "null"; break;
      case Bool: r += n ? "true" : "false"; break;
      case Num: r += n == std::floor(n) && std::fabs(n) < 1e15 ? fmt("%lld", (long long)n) : fmt("%.9g", n); break;
      case Texto: cadena(r, s); break;
      case Lista: { r += '['; bool p = false; for (auto& v : l) { if (p) r += ','; p = true; v.escribir(r); } r += ']'; break; }
      case Objeto: { r += '{'; bool p = false; for (auto& v : o) { if (p) r += ','; p = true; cadena(r, v.first); r += ':'; v.second.escribir(r); } r += '}'; break; }
    }
  }
  Txt texto() const { Txt r; escribir(r); return r; }
  // Lector tolerante: si el texto está cortado a la mitad, devuelve lo que alcanzó a leer.
  static Json leer(std::string_view s, bool* entero = nullptr) { size_t i = 0; bool bien = true; Json j = valor(s, i, bien, 0); if (entero) *entero = bien; return j; }
 private:
  static void blancos(std::string_view s, size_t& i) { while (i < s.size() && (s[i] == ' ' || s[i] == '\n' || s[i] == '\r' || s[i] == '\t')) i++; }
  static Json valor(std::string_view s, size_t& i, bool& bien, int prof) {
    blancos(s, i);
    if (i >= s.size() || prof > 200) { bien = false; return {}; }
    char c = s[i];
    if (c == '{') {
      Json j = objeto(); i++;
      for (;;) {
        blancos(s, i); if (i >= s.size()) { bien = false; return j; }
        if (s[i] == '}') { i++; return j; }
        if (s[i] == ',') { i++; continue; }
        if (s[i] != '"') { bien = false; return j; }
        Txt k = cadenaDe(s, i, bien); if (!bien) return j;
        blancos(s, i); if (i >= s.size() || s[i] != ':') { bien = false; return j; } i++;
        Json v = valor(s, i, bien, prof + 1); if (bien || v.t != Nulo) j.pon(k, std::move(v)); if (!bien) return j;
      }
    }
    if (c == '[') {
      Json j = lista(); i++;
      for (;;) {
        blancos(s, i); if (i >= s.size()) { bien = false; return j; }
        if (s[i] == ']') { i++; return j; }
        if (s[i] == ',') { i++; continue; }
        Json v = valor(s, i, bien, prof + 1); if (bien || v.t != Nulo) j.l.push_back(std::move(v)); if (!bien) return j;
      }
    }
    if (c == '"') { Json j; j.t = Texto; j.s = cadenaDe(s, i, bien); return j; }
    for (auto [p, v] : { std::pair<const char*, int>{"true", 1}, {"false", 0}, {"null", 2} }) if (s.substr(i, strlen(p)) == p) { i += strlen(p); if (v == 2) return {}; return Json((bool)v); }
    size_t a = i; while (i < s.size() && (isdigit((unsigned char)s[i]) || strchr("+-.eE", s[i]))) i++;
    if (a == i) { bien = false; return {}; }
    if (i >= s.size() && prof > 0) bien = false;
    return Json(strtod(Txt(s.substr(a, i - a)).c_str(), nullptr));
  }
  static Txt cadenaDe(std::string_view s, size_t& i, bool& bien) {
    Txt r; i++;
    while (i < s.size()) {
      char c = s[i++];
      if (c == '"') return r;
      if (c != '\\') { r += c; continue; }
      if (i >= s.size()) break;
      c = s[i++];
      if (c == 'n') r += '\n'; else if (c == 't') r += '\t'; else if (c == 'r') r += '\r'; else if (c == 'b' || c == 'f') r += ' ';
      else if (c == 'u' && i + 4 <= s.size()) {
        uint32_t v = strtoul(Txt(s.substr(i, 4)).c_str(), nullptr, 16); i += 4;
        if (v >= 0xD800 && v < 0xDC00 && i + 6 <= s.size() && s[i] == '\\') { uint32_t w = strtoul(Txt(s.substr(i + 2, 4)).c_str(), nullptr, 16); i += 6; v = 0x10000 + ((v - 0xD800) << 10) + (w - 0xDC00); }
        ponerUtf8(r, v);
      } else r += c;
    }
    bien = false; return r;
  }
};

/* ---------- Archivos ---------- */
FILE* abrir(const Txt& ruta, const char* modo);
bool leerArchivo(const Txt& ruta, Txt& salida);
bool guardarArchivo(const Txt& ruta, std::string_view datos);   // primero a un temporal, para no dañar el anterior
struct Mapa {                                                    // archivo visto como memoria
  const uint8_t* p = nullptr; size_t n = 0;
  bool abrir(const Txt& ruta); void cerrar();
  ~Mapa() { cerrar(); }
 private: void *h1 = nullptr, *h2 = nullptr;
};

/* ---------- Hilos ---------- */
struct Hilos {
  explicit Hilos(int n);
  ~Hilos();
  int cuantos() const { return n; }
  // Reparte f(i) para i en [0, total) entre todos los hilos; vuelve cuando termina.
  void repartir(int total, const std::function<void(int i, int hilo)>& f);
  static int nucleosFisicos();
 private:
  void trabajar(int id);
  int n; vector<std::thread> h; std::mutex m; std::condition_variable cv;
  std::atomic<uint32_t> tanda{0}; std::atomic<int> sig{0}, listos{0}; int total = 0; const std::function<void(int, int)>* fn = nullptr; std::atomic<bool> fin{false}; std::atomic<int> dormidos{0};
};
double ahora();   // segundos

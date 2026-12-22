// El motor que hace pensar a la IA. Lee mi propio formato de cerebro y calcula con el procesador.
#pragma once
#include "cuentas.h"
#include "nucleo.h"
#include <unordered_map>

/* ---------- Letras: pasa de texto a números y al revés ---------- */
struct Letras {
  bool cargar(const uint8_t* p, size_t n);
  // especiales: si el texto es de la persona va en false, y así nunca puede hacerse pasar por una orden interna.
  vector<int> partir(std::string_view t, bool especiales = false) const;
  std::string_view trozo(int id) const { return id >= 0 && id < total ? std::string_view(bytes.data() + pos[id], pos[id + 1] - pos[id]) : std::string_view(); }
  bool especial(int id) const { return id < 26; }
  int idEspecial(std::string_view s) const { for (int i = 0; i < 26; i++) if (trozo(i) == s) return i; return -1; }
  int total = 0, comunes = 0;
  vector<uint32_t> original;
 private:
  int clase(uint32_t c) const;
  void bpe(std::string_view w, vector<int>& o) const;
  Txt bytes; vector<uint32_t> pos; int byteA[256];
  std::unordered_map<uint64_t, std::pair<int, int>> uniones; vector<uint32_t> rangos; std::unordered_map<uint64_t, uint32_t> componer; uint8_t rapida[0x3000];
};

/* ---------- El cerebro ---------- */
struct Tensor { int tipo = -1; int filas = 0, cols = 0; const uint8_t* p = nullptr; size_t bytes = 0; };   // 0: 32 bits, 1: 16 bits, 4: C4, 8: C8
struct ConfigC { int capas, dim, ffn, cab, cabKV, dimCab, linK, linV, vocab, comunes; float theta, eps, rot; vector<int> atencion; Txt nombre; };
struct Capa { bool aten; Tensor n1, n2, qkv, z, sal, a, b, conv, alog, dt, norma, q, k, v, o, nq, nk, puerta, sube, baja; vector<float> fn1, fn2, fnorma, fnq, fnk, falog, fdt, fconv, fa, fb; };

struct Acelerador;                                               // la tarjeta gráfica (tarjeta.cpp)
struct Marca { int pos = 0; vector<float> mem; vector<vector<uint16_t>> K, V; std::shared_ptr<void> enTarjeta; };                // foto de la memoria, para no releer lo ya leído

struct Cerebro {
  ~Cerebro();
  bool abrir(const Txt& ruta, int hilos, bool tarjeta, Txt& error, const char* forzar = nullptr);
  void reiniciar();
  // Lee n palabras. Si sale no es nulo, deja ahí la puntuación de cada palabra posible después de la última.
  void avanzar(const int* ids, int n, float* sale, bool todo = false);
  Marca marcar(); void volver(Marca& m);
  int limite = 8192; int posicion = 0;
  ConfigC c; Letras letras; std::unique_ptr<Hilos> hilos; const Cuentas* k = nullptr; vector<Capa> capas; Tensor tabla; vector<float> normaF;
  std::unordered_map<Txt, Tensor> tensores; Mapa mapa; Txt aparato;
  std::function<void(const Txt&, const float*, int, int)> espia;  // para medir qué pesos importan más
  std::function<void(int, const float*)> cadaPalabra;              // puntuación de todas las posiciones (para el examen)
  Acelerador* ac = nullptr;
  void fila(int id, float* x) const;
 private:
  void bloque(const int* ids, int n, float* sale, bool todo);
  void por(const Tensor& w, const float* x, int n, float* y, const char* nombre = nullptr, int capa = 0, int filas = 0);
  void lineal(int i, Capa& L, const float* x, int n, float* y); void atencion(int i, Capa& L, const float* x, int n, float* y);
  vector<float> mem, X, H, Y, t1, t2, t3, t4, es, su; vector<int8_t> en; vector<vector<uint16_t>> K, V; vector<size_t> desde; vector<float> cosS;
};

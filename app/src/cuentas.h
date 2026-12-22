// Las cuentas pesadas del cerebro. Hay una versión por tipo de procesador y se elige al arrancar.
#pragma once
#include <cstdint>
// Bloque «C4»: 8 filas × 32 columnas en 152 bytes. peso = escala * (q - cero/16), con q de 0 a 15.
struct Bloque4 { uint16_t escala[8]; uint8_t cero[8]; uint8_t q[128]; };
static_assert(sizeof(Bloque4) == 152);
// Bloque «C8»: lo mismo con el doble de precisión, para las partes más delicadas. peso = escala * (q - cero/2), con q de 0 a 127.
struct Bloque8 { uint16_t escala[8]; uint8_t cero[8]; uint8_t q[256]; };
static_assert(sizeof(Bloque8) == 280);
struct Cuentas {
  const char* nombre;
  // Pasa una fila de decimales a enteros de 8 bits, en grupos de 32 con su escala y su suma.
  void (*aEnteros)(const float* x, int n, int8_t* q, float* s, float* suma);
  // 8 filas de pesos por hasta 4 vectores a la vez.
  void (*c4)(const Bloque4* b, int grupos, int nt, const int8_t* const* q, const float* const* s, const float* const* suma, float* const* y);
  void (*c8)(const Bloque8* b, int grupos, int nt, const int8_t* const* q, const float* const* s, const float* const* suma, float* const* y);
  void (*b16)(const uint16_t* w, int n, int nt, const float* const* x, float* y);   // fila en 16 bits por hasta 4 vectores
  float (*punto)(const float* a, const float* b, int n);
  void (*punto16)(const float* a, const uint16_t* b, int paso, int filas, int n, float* y);   // y[i] = a · b[i*paso]
  void (*sumar16)(float* y, const uint16_t* b, int paso, int filas, int n, const float* w);    // y += Σ w[i]·b[i*paso]
  void (*a16)(const float* x, uint16_t* y, int n);
  void (*siluPor)(float* y, const float* a, const float* b, int n);       // y = silu(a)·b  (b nulo: 1)
  void (*sigmoidePor)(float* y, const float* a, int n);                    // y *= sigmoide(a)
  void (*suavizar)(float* x, int n);                                       // softmax
  void (*norma)(float* y, const float* x, const float* peso, int n, float eps);
  // Memoria de largo plazo de una cabeza: estado S[128][128], un paso por palabra.
  void (*memoria)(float* S, const float* q, const float* k, const float* v, float caida, float beta, float* sale);
};
const Cuentas* cuentasSimples();
const Cuentas* cuentasAvx2();
const Cuentas* cuentasVnni();
const Cuentas* cuentas512();
const Cuentas* mejoresCuentas(const char* forzar = nullptr);

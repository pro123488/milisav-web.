// Versión sin instrucciones especiales, para procesadores antiguos. Lenta, pero funciona en todos.
#include "cuentas.h"
#include <cmath>
#include <cstdlib>
#include <cstring>
namespace {
float de16(uint16_t h) { uint32_t s = (h & 0x8000u) << 16, e = h >> 10 & 31, m = h & 1023, r; if (!e) { float f = m * 5.9604645e-8f; return s ? -f : f; } r = s | (e == 31 ? 0x7F800000u : (e + 112) << 23) | m << 13; float f; memcpy(&f, &r, 4); return f; }
uint16_t hacia16(float f) { uint32_t x; memcpy(&x, &f, 4); uint32_t s = x >> 16 & 0x8000; int e = (int)(x >> 23 & 255) - 112; uint32_t m = x & 0x7FFFFF; if (e >= 31) return (uint16_t)(s | 0x7C00); if (e <= 0) { if (e < -10) return (uint16_t)s; m |= 0x800000; int k = 14 - e; return (uint16_t)(s | ((m + (1u << (k - 1))) >> k)); } return (uint16_t)(s + ((e << 10) | m >> 13) + (m >> 12 & 1)); }
void aEnteros(const float* x, int n, int8_t* q, float* s, float* su) { for (int g = 0; g < n / 32; g++, x += 32, q += 32) { float m = 0; for (int i = 0; i < 32; i++) m = std::fmax(m, std::fabs(x[i])); float e = m / 127.f, k = e > 0 ? 1 / e : 0; int t = 0; for (int i = 0; i < 32; i++) { q[i] = (int8_t)std::lrintf(x[i] * k); t += q[i]; } s[g] = e; su[g] = t * e * 0.0625f; } }
void c4(const Bloque4* b, int G, int nt, const int8_t* const* q, const float* const* s, const float* const* su, float* const* y) {
  for (int t = 0; t < nt; t++) for (int r = 0; r < 8; r++) y[t][r] = 0;
  for (int g = 0; g < G; g++, b++) { float e[8]; for (int r = 0; r < 8; r++) e[r] = de16(b->escala[r]);
    for (int t = 0; t < nt; t++) { const int8_t* x = q[t] + g * 32; for (int r = 0; r < 8; r++) { int a = 0; for (int c = 0; c < 4; c++) for (int j = 0; j < 4; j++) { int p = b->q[c * 32 + r * 4 + j]; a += (p & 15) * x[c * 4 + j] + (p >> 4) * x[c * 4 + 16 + j]; } y[t][r] += e[r] * (a * s[t][g] - b->cero[r] * su[t][g]); } } }
}
void c8(const Bloque8* b, int G, int nt, const int8_t* const* q, const float* const* s, const float* const* su, float* const* y) {
  for (int t = 0; t < nt; t++) for (int r = 0; r < 8; r++) y[t][r] = 0;
  for (int g = 0; g < G; g++, b++) for (int r = 0; r < 8; r++) { float e = de16(b->escala[r]); for (int t = 0; t < nt; t++) { const int8_t* x = q[t] + g * 32; int a = 0; for (int c = 0; c < 8; c++) for (int j = 0; j < 4; j++) a += b->q[c * 32 + r * 4 + j] * x[c * 4 + j]; y[t][r] += e * (a * s[t][g] - b->cero[r] * 8.f * su[t][g]); } }
}
void b16(const uint16_t* w, int n, int nt, const float* const* x, float* y) { for (int t = 0; t < nt; t++) { float a = 0; for (int i = 0; i < n; i++) { uint32_t u = (uint32_t)w[i] << 16; float f; memcpy(&f, &u, 4); a += f * x[t][i]; } y[t] = a; } }
float punto(const float* a, const float* b, int n) { float s[4] = {}; int i = 0; for (; i + 4 <= n; i += 4) for (int k = 0; k < 4; k++) s[k] += a[i + k] * b[i + k]; float t = s[0] + s[1] + s[2] + s[3]; for (; i < n; i++) t += a[i] * b[i]; return t; }
void punto16(const float* a, const uint16_t* b, int p, int F, int n, float* y) { for (int f = 0; f < F; f++, b += p) { float s = 0; for (int i = 0; i < n; i++) s += a[i] * de16(b[i]); y[f] = s; } }
void sumar16(float* y, const uint16_t* b, int p, int F, int n, const float* w) { for (int f = 0; f < F; f++, b += p) if (w[f] >= 1e-7f) for (int i = 0; i < n; i++) y[i] += w[f] * de16(b[i]); }
void a16(const float* x, uint16_t* y, int n) { for (int i = 0; i < n; i++) y[i] = hacia16(x[i]); }
void siluPor(float* y, const float* a, const float* b, int n) { for (int i = 0; i < n; i++) y[i] = a[i] / (1 + std::exp(-a[i])) * (b ? b[i] : 1); }
void sigmoidePor(float* y, const float* a, int n) { for (int i = 0; i < n; i++) y[i] /= 1 + std::exp(-a[i]); }
void suavizar(float* x, int n) { float m = x[0], s = 0; for (int i = 1; i < n; i++) m = std::fmax(m, x[i]); for (int i = 0; i < n; i++) s += x[i] = std::exp(x[i] - m); for (int i = 0; i < n; i++) x[i] /= s; }
void norma(float* y, const float* x, const float* w, int n, float eps) { float r = 1 / std::sqrt(punto(x, x, n) / n + eps); for (int i = 0; i < n; i++) y[i] = x[i] * r * w[i]; }
void memoria(float* S, const float* q, const float* k, const float* v, float c, float b, float* o) {
  float m[128] = {}, u[128] = {}, qk = punto(q, k, 128); for (int i = 0; i < 128; i++) for (int j = 0; j < 128; j++) { m[j] += S[i * 128 + j] * k[i]; u[j] += S[i * 128 + j] * q[i]; }
  for (int j = 0; j < 128; j++) { m[j] = b * (v[j] - c * m[j]); o[j] = c * u[j] + qk * m[j]; } for (int i = 0; i < 128; i++) for (int j = 0; j < 128; j++) S[i * 128 + j] = c * S[i * 128 + j] + k[i] * m[j];
}
const Cuentas tabla = {"básico", aEnteros, c4, c8, b16, punto, punto16, sumar16, a16, siluPor, sigmoidePor, suavizar, norma, memoria};
}  // namespace
const Cuentas* cuentasSimples() { return &tabla; }
#include <cpuid.h>
static uint64_t xcr0() { uint32_t a, d; __asm__("xgetbv" : "=a"(a), "=d"(d) : "c"(0)); return (uint64_t)d << 32 | a; }
const Cuentas* mejoresCuentas(const char* f) {
  uint32_t a, b, c, d; int nivel = 0;
  if (__get_cpuid(1, &a, &b, &c, &d) && (c >> 27 & 1) && (c >> 28 & 1) && (c >> 12 & 1) && (c >> 29 & 1) && (xcr0() & 6) == 6 && __get_cpuid_count(7, 0, &a, &b, &c, &d) && (b >> 5 & 1)) {
    nivel = 2; bool z = (xcr0() & 0xE6) == 0xE6 && (b >> 16 & 1) && (b >> 17 & 1) && (b >> 30 & 1) && (b >> 31 & 1) && (c >> 11 & 1); uint32_t a1, b1, c1, d1; bool vn = __get_cpuid_count(7, 1, &a1, &b1, &c1, &d1) && (a1 >> 4 & 1);
    nivel = z ? 5 : vn ? 3 : 2;
  }
  if (f) nivel = atoi(f) < nivel || !strcmp(f, "3") ? atoi(f) : nivel;
  return nivel == 5 ? cuentas512() : nivel == 3 ? cuentasVnni() : nivel == 2 ? cuentasAvx2() : cuentasSimples();
}

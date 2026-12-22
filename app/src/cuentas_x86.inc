// Se compila una vez por procesador: AVX2, AVX-VNNI y AVX-512 (macro MODO = 2, 3, 5).
#include "cuentas.h"
#include <cmath>
#include <cstring>
#include <immintrin.h>
#include <initializer_list>
namespace {
inline float sumaH(__m256 v) { __m128 a = _mm_add_ps(_mm256_castps256_ps128(v), _mm256_extractf128_ps(v, 1)); a = _mm_add_ps(a, _mm_movehl_ps(a, a)); return _mm_cvtss_f32(_mm_add_ss(a, _mm_movehdup_ps(a))); }
inline __m256 exp8(__m256 x) {
  x = _mm256_max_ps(_mm256_min_ps(x, _mm256_set1_ps(88.f)), _mm256_set1_ps(-87.f));
  __m256 n = _mm256_round_ps(_mm256_mul_ps(x, _mm256_set1_ps(1.44269504f)), _MM_FROUND_TO_NEAREST_INT | _MM_FROUND_NO_EXC);
  __m256 r = _mm256_fnmadd_ps(n, _mm256_set1_ps(0.693359375f), x); r = _mm256_fnmadd_ps(n, _mm256_set1_ps(-2.12194440e-4f), r);
  __m256 p = _mm256_set1_ps(1.9875691500e-4f);
  for (float c : {1.3981999507e-3f, 8.3334519073e-3f, 4.1665795894e-2f, 1.6666665459e-1f, 5.0000001201e-1f, 1.f, 1.f}) p = _mm256_fmadd_ps(p, r, _mm256_set1_ps(c));
  return _mm256_mul_ps(p, _mm256_castsi256_ps(_mm256_slli_epi32(_mm256_add_epi32(_mm256_cvtps_epi32(n), _mm256_set1_epi32(127)), 23)));
}
inline __m256 sigm8(__m256 x) { __m256 u = _mm256_set1_ps(1.f); return _mm256_div_ps(u, _mm256_add_ps(u, exp8(_mm256_sub_ps(_mm256_setzero_ps(), x)))); }
inline float sigm1(float x) { return 1.f / (1.f + std::exp(-x)); }

void aEnteros(const float* x, int n, int8_t* q, float* s, float* suma) {
  const __m256 sg = _mm256_set1_ps(-0.f); const __m256i orden = _mm256_setr_epi32(0, 4, 1, 5, 2, 6, 3, 7);
  for (int g = 0; g < n / 32; g++, x += 32, q += 32) {
    __m256 m = _mm256_setzero_ps(); for (int i = 0; i < 32; i += 8) m = _mm256_max_ps(m, _mm256_andnot_ps(sg, _mm256_loadu_ps(x + i)));
    __m128 a = _mm_max_ps(_mm256_castps256_ps128(m), _mm256_extractf128_ps(m, 1)); a = _mm_max_ps(a, _mm_movehl_ps(a, a)); float mx = _mm_cvtss_f32(_mm_max_ss(a, _mm_movehdup_ps(a)));
    float e = mx / 127.f; s[g] = e; __m256 in = _mm256_set1_ps(e > 0 ? 1.f / e : 0.f); __m256i v[4];
    for (int i = 0; i < 4; i++) v[i] = _mm256_cvtps_epi32(_mm256_mul_ps(_mm256_loadu_ps(x + i * 8), in));
    __m256i t = _mm256_add_epi32(_mm256_add_epi32(v[0], v[1]), _mm256_add_epi32(v[2], v[3])); __m128i h = _mm_add_epi32(_mm256_castsi256_si128(t), _mm256_extracti128_si256(t, 1)); h = _mm_hadd_epi32(h, h); h = _mm_hadd_epi32(h, h);
    suma[g] = _mm_cvtsi128_si32(h) * e * 0.0625f;
    _mm256_storeu_si256((__m256i*)q, _mm256_permutevar8x32_epi32(_mm256_packs_epi16(_mm256_packs_epi32(v[0], v[1]), _mm256_packs_epi32(v[2], v[3])), orden));
  }
}
template <int NT> void c4n(const Bloque4* b, int G, const int8_t* const* q, const float* const* s, const float* const* suma, float* const* y) {
  __m256 ac[NT]; for (int t = 0; t < NT; t++) ac[t] = _mm256_setzero_ps();
  for (int g = 0; g < G; g++, b++) {
    _mm_prefetch((const char*)b + 1216, _MM_HINT_T0); _mm_prefetch((const char*)b + 1280, _MM_HINT_T0); _mm_prefetch((const char*)b + 1344, _MM_HINT_T0);
    __m256i su[NT];
#if MODO == 5
    const __m512i m4 = _mm512_set1_epi8(15); __m512i a[NT]; for (int t = 0; t < NT; t++) a[t] = _mm512_setzero_si512();
    for (int k = 0; k < 2; k++) {
      __m512i r = _mm512_loadu_si512(b->q + k * 64), lo = _mm512_and_si512(r, m4), hi = _mm512_and_si512(_mm512_srli_epi16(r, 4), m4);
      for (int t = 0; t < NT; t++) {
        const int32_t* x = (const int32_t*)(q[t] + g * 32) + k * 2; int32_t e[4]; memcpy(e, x, 8); memcpy(e + 2, x + 4, 8);
        a[t] = _mm512_dpbusd_epi32(a[t], lo, _mm512_inserti64x4(_mm512_castsi256_si512(_mm256_set1_epi32(e[0])), _mm256_set1_epi32(e[1]), 1));
        a[t] = _mm512_dpbusd_epi32(a[t], hi, _mm512_inserti64x4(_mm512_castsi256_si512(_mm256_set1_epi32(e[2])), _mm256_set1_epi32(e[3]), 1));
      }
    }
    for (int t = 0; t < NT; t++) su[t] = _mm256_add_epi32(_mm512_castsi512_si256(a[t]), _mm512_extracti64x4_epi64(a[t], 1));
#else
    const __m256i m4 = _mm256_set1_epi8(15); __m256i a[NT]; for (int t = 0; t < NT; t++) a[t] = _mm256_setzero_si256();
    for (int k = 0; k < 4; k++) {
      __m256i r = _mm256_loadu_si256((const __m256i*)(b->q + k * 32)), lo = _mm256_and_si256(r, m4), hi = _mm256_and_si256(_mm256_srli_epi16(r, 4), m4);
      for (int t = 0; t < NT; t++) {
        const int8_t* x = q[t] + g * 32 + k * 4; int32_t e0, e1; memcpy(&e0, x, 4); memcpy(&e1, x + 16, 4);
#if MODO == 3
        a[t] = _mm256_dpbusd_avx_epi32(a[t], lo, _mm256_set1_epi32(e0)); a[t] = _mm256_dpbusd_avx_epi32(a[t], hi, _mm256_set1_epi32(e1));
#else
        // Cada suma cabe en 16 bits: 8 pasos × 2 × 15 × 127 = 30480.
        a[t] = _mm256_add_epi16(a[t], _mm256_maddubs_epi16(lo, _mm256_set1_epi32(e0))); a[t] = _mm256_add_epi16(a[t], _mm256_maddubs_epi16(hi, _mm256_set1_epi32(e1)));
#endif
      }
    }
#if MODO == 3
    for (int t = 0; t < NT; t++) su[t] = a[t];
#else
    for (int t = 0; t < NT; t++) su[t] = _mm256_madd_epi16(a[t], _mm256_set1_epi16(1));
#endif
#endif
    __m256 e = _mm256_cvtph_ps(_mm_loadu_si128((const __m128i*)b->escala)), z = _mm256_mul_ps(e, _mm256_cvtepi32_ps(_mm256_cvtepu8_epi32(_mm_loadl_epi64((const __m128i*)b->cero))));
    for (int t = 0; t < NT; t++) {
      ac[t] = _mm256_fmadd_ps(_mm256_cvtepi32_ps(su[t]), _mm256_mul_ps(e, _mm256_broadcast_ss(s[t] + g)), ac[t]);
      ac[t] = _mm256_fnmadd_ps(z, _mm256_broadcast_ss(suma[t] + g), ac[t]);
    }
  }
  for (int t = 0; t < NT; t++) _mm256_storeu_ps(y[t], ac[t]);
}
void c4(const Bloque4* b, int G, int nt, const int8_t* const* q, const float* const* s, const float* const* su, float* const* y) {
  switch (nt) { case 1: c4n<1>(b, G, q, s, su, y); break; case 2: c4n<2>(b, G, q, s, su, y); break; case 3: c4n<3>(b, G, q, s, su, y); break; default: c4n<4>(b, G, q, s, su, y); }
}
template <int NT> void c8n(const Bloque8* b, int G, const int8_t* const* q, const float* const* s, const float* const* suma, float* const* y) {
  __m256 ac[NT]; for (int t = 0; t < NT; t++) ac[t] = _mm256_setzero_ps(); [[maybe_unused]] const __m256i un = _mm256_set1_epi16(1); const __m256 ocho = _mm256_set1_ps(8.f);
  for (int g = 0; g < G; g++, b++) {
    for (int k = 0; k < 5; k++) _mm_prefetch((const char*)b + 1680 + k * 64, _MM_HINT_T0); __m256i a[NT]; for (int t = 0; t < NT; t++) a[t] = _mm256_setzero_si256();
    for (int k = 0; k < 8; k++) { __m256i r = _mm256_loadu_si256((const __m256i*)(b->q + k * 32)); for (int t = 0; t < NT; t++) { int32_t e; memcpy(&e, q[t] + g * 32 + k * 4, 4);
#if MODO == 3
      a[t] = _mm256_dpbusd_avx_epi32(a[t], r, _mm256_set1_epi32(e));
#elif MODO == 5
      a[t] = _mm256_dpbusd_epi32(a[t], r, _mm256_set1_epi32(e));
#else
      a[t] = _mm256_add_epi32(a[t], _mm256_madd_epi16(_mm256_maddubs_epi16(r, _mm256_set1_epi32(e)), un));   // 2 × 127 × 127 cabe en 16 bits
#endif
    } }
    __m256 e = _mm256_cvtph_ps(_mm_loadu_si128((const __m128i*)b->escala)), z = _mm256_mul_ps(_mm256_mul_ps(e, ocho), _mm256_cvtepi32_ps(_mm256_cvtepu8_epi32(_mm_loadl_epi64((const __m128i*)b->cero))));
    for (int t = 0; t < NT; t++) { ac[t] = _mm256_fmadd_ps(_mm256_cvtepi32_ps(a[t]), _mm256_mul_ps(e, _mm256_broadcast_ss(s[t] + g)), ac[t]); ac[t] = _mm256_fnmadd_ps(z, _mm256_broadcast_ss(suma[t] + g), ac[t]); }
  }
  for (int t = 0; t < NT; t++) _mm256_storeu_ps(y[t], ac[t]);
}
void c8(const Bloque8* b, int G, int nt, const int8_t* const* q, const float* const* s, const float* const* su, float* const* y) {
  switch (nt) { case 1: c8n<1>(b, G, q, s, su, y); break; case 2: c8n<2>(b, G, q, s, su, y); break; case 3: c8n<3>(b, G, q, s, su, y); break; default: c8n<4>(b, G, q, s, su, y); }
}
void b16(const uint16_t* w, int n, int nt, const float* const* x, float* y) {
  __m256 a[4] = {_mm256_setzero_ps(), _mm256_setzero_ps(), _mm256_setzero_ps(), _mm256_setzero_ps()};
  for (int i = 0; i < n; i += 8) { __m256 v = _mm256_castsi256_ps(_mm256_slli_epi32(_mm256_cvtepu16_epi32(_mm_loadu_si128((const __m128i*)(w + i))), 16)); for (int t = 0; t < nt; t++) a[t] = _mm256_fmadd_ps(v, _mm256_loadu_ps(x[t] + i), a[t]); }
  for (int t = 0; t < nt; t++) y[t] = sumaH(a[t]);
}
float punto(const float* a, const float* b, int n) {
  __m256 s = _mm256_setzero_ps(), r = s; int i = 0; for (; i + 16 <= n; i += 16) { s = _mm256_fmadd_ps(_mm256_loadu_ps(a + i), _mm256_loadu_ps(b + i), s); r = _mm256_fmadd_ps(_mm256_loadu_ps(a + i + 8), _mm256_loadu_ps(b + i + 8), r); }
  float t = sumaH(_mm256_add_ps(s, r)); for (; i < n; i++) t += a[i] * b[i]; return t;
}
void punto16(const float* a, const uint16_t* b, int paso, int F, int n, float* y) {
  for (int f = 0; f < F; f++, b += paso) {
    __m256 s0 = _mm256_setzero_ps(), s1 = s0, s2 = s0, s3 = s0; _mm_prefetch((const char*)(b + paso * 2), _MM_HINT_T0);
    for (int i = 0; i < n; i += 32) {
      s0 = _mm256_fmadd_ps(_mm256_loadu_ps(a + i), _mm256_cvtph_ps(_mm_loadu_si128((const __m128i*)(b + i))), s0); s1 = _mm256_fmadd_ps(_mm256_loadu_ps(a + i + 8), _mm256_cvtph_ps(_mm_loadu_si128((const __m128i*)(b + i + 8))), s1);
      s2 = _mm256_fmadd_ps(_mm256_loadu_ps(a + i + 16), _mm256_cvtph_ps(_mm_loadu_si128((const __m128i*)(b + i + 16))), s2); s3 = _mm256_fmadd_ps(_mm256_loadu_ps(a + i + 24), _mm256_cvtph_ps(_mm_loadu_si128((const __m128i*)(b + i + 24))), s3);
    }
    y[f] = sumaH(_mm256_add_ps(_mm256_add_ps(s0, s1), _mm256_add_ps(s2, s3)));
  }
}
void sumar16(float* y, const uint16_t* b, int paso, int F, int n, const float* w) {
  for (int f = 0; f < F; f++, b += paso) { if (w[f] < 1e-7f) continue; __m256 e = _mm256_set1_ps(w[f]); for (int i = 0; i < n; i += 8) _mm256_storeu_ps(y + i, _mm256_fmadd_ps(e, _mm256_cvtph_ps(_mm_loadu_si128((const __m128i*)(b + i))), _mm256_loadu_ps(y + i))); }
}
void a16(const float* x, uint16_t* y, int n) { for (int i = 0; i < n; i += 8) _mm_storeu_si128((__m128i*)(y + i), _mm256_cvtps_ph(_mm256_loadu_ps(x + i), 0)); }
void siluPor(float* y, const float* a, const float* b, int n) {
  int i = 0; for (; i + 8 <= n; i += 8) { __m256 v = _mm256_loadu_ps(a + i); v = _mm256_mul_ps(v, sigm8(v)); if (b) v = _mm256_mul_ps(v, _mm256_loadu_ps(b + i)); _mm256_storeu_ps(y + i, v); }
  for (; i < n; i++) y[i] = a[i] * sigm1(a[i]) * (b ? b[i] : 1.f);
}
void sigmoidePor(float* y, const float* a, int n) { for (int i = 0; i < n; i += 8) _mm256_storeu_ps(y + i, _mm256_mul_ps(_mm256_loadu_ps(y + i), sigm8(_mm256_loadu_ps(a + i)))); }
void suavizar(float* x, int n) {
  float m = x[0]; for (int i = 1; i < n; i++) m = x[i] > m ? x[i] : m; __m256 mm = _mm256_set1_ps(m), su = _mm256_setzero_ps(); int i = 0;
  for (; i + 8 <= n; i += 8) { __m256 v = exp8(_mm256_sub_ps(_mm256_loadu_ps(x + i), mm)); su = _mm256_add_ps(su, v); _mm256_storeu_ps(x + i, v); }
  float s = sumaH(su); for (; i < n; i++) { x[i] = std::exp(x[i] - m); s += x[i]; } s = 1.f / s; for (i = 0; i < n; i++) x[i] *= s;
}
void norma(float* y, const float* x, const float* w, int n, float eps) { __m256 r = _mm256_set1_ps(1.f / std::sqrt(punto(x, x, n) / n + eps)); for (int i = 0; i < n; i += 8) _mm256_storeu_ps(y + i, _mm256_mul_ps(_mm256_mul_ps(_mm256_loadu_ps(x + i), r), _mm256_loadu_ps(w + i))); }
void memoria(float* S, const float* q, const float* k, const float* v, float ca, float be, float* sale) {
  float qk = punto(q, k, 128); __m256 c = _mm256_set1_ps(ca), b = _mm256_set1_ps(be), Q = _mm256_set1_ps(qk);
  for (int j = 0; j < 128; j += 32) {
    __m256 m[4], o[4], d[4]; for (int u = 0; u < 4; u++) m[u] = o[u] = _mm256_setzero_ps();
    for (int i = 0; i < 128; i++) { const float* s = S + i * 128 + j; __m256 ki = _mm256_broadcast_ss(k + i), qi = _mm256_broadcast_ss(q + i); for (int u = 0; u < 4; u++) { __m256 x = _mm256_loadu_ps(s + u * 8); m[u] = _mm256_fmadd_ps(x, ki, m[u]); o[u] = _mm256_fmadd_ps(x, qi, o[u]); } }
    for (int u = 0; u < 4; u++) { d[u] = _mm256_mul_ps(b, _mm256_fnmadd_ps(c, m[u], _mm256_loadu_ps(v + j + u * 8))); _mm256_storeu_ps(sale + j + u * 8, _mm256_fmadd_ps(c, o[u], _mm256_mul_ps(Q, d[u]))); }
    for (int i = 0; i < 128; i++) { float* s = S + i * 128 + j; __m256 ki = _mm256_broadcast_ss(k + i); for (int u = 0; u < 4; u++) _mm256_storeu_ps(s + u * 8, _mm256_fmadd_ps(c, _mm256_loadu_ps(s + u * 8), _mm256_mul_ps(ki, d[u]))); }
  }
}
const Cuentas tabla = {NOMBRE, aEnteros, c4, c8, b16, punto, punto16, sumar16, a16, siluPor, sigmoidePor, suavizar, norma, memoria};
}  // namespace

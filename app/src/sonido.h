// Efectos y música hechos con matemáticas: no hay ningún archivo de sonido.
#pragma once
#include "juegos.h"
struct Sonido {
  Sonido(); ~Sonido(); void juego(const Guion& g); void sonar(bool si); void evento(const Txt& e); std::atomic<bool> mudo{false}; void mezclar(float* o, int n);          // n muestras, 48000 por segundo
 private: struct Voz { double f, f2, d, v, t, fase = 0, lp = 0; int tipo; }; void tono(double f, double f2, double d, int tipo, double v, double t = 0); void ruido(double d, double v, double f); void musica(double t0, double dt); std::mutex m; vector<Voz> voces; Txt mundo = "bosque"; double vel = 3, sig = 0.1, reloj = 0, volumen = 0; vector<int> mel, baj; int paso = 0; std::atomic<bool> suena{false}, fin{false}; std::thread h; uint32_t rn = 1;
};

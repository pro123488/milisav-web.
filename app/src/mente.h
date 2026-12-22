// La mente: usa el cerebro para conversar, llenar guiones y aprender. Trabaja en un hilo aparte.
#pragma once
#include "cerebro.h"
#include "taller.h"
struct Gusto { float temp = 0.35f, cola = 0.9f, repite = 1.05f; int k = 30; };
struct Mente {
  Cerebro c; bool lista = false; std::atomic<bool> parar{false}; double velocidad = 0, leer = 0; Azar az{1};
  bool abrir(const Txt& ruta, int hilos, bool tarjeta, Txt& error);
  // Responde a la conversación. alSalir recibe cada trozo (y si todavía está pensando).
  Txt responder(const vector<Turno>& t, bool pensar, int maximo, const std::function<void(const Txt& trozo, bool pensando)>& alSalir, const std::function<void(double)>& alLeer = nullptr);
  // Llena una forma exacta: la IA solo elige los valores, el resto lo pone el programa.
  Json llenar(const Pregunta& p, float temp, const std::function<void(const Json&)>& alAvanzar = nullptr);
  int cuantas(const Txt& s) const { return (int)c.letras.partir(s).size(); }
 private:
  struct Foto { int n; Marca m; }; vector<int> dentro; vector<Foto> fotos; vector<float> lg; vector<uint8_t> clase; int ini = -1, fin = -1;
  void entrar(const vector<int>& ids, const vector<int>& cortes, const std::function<void(double)>& alLeer); void sumar(const int* ids, int n); int elegir(const vector<int>& ult, const Gusto& g); vector<int> arma(const vector<Turno>& t, bool pensar, vector<int>& cortes) const;
};
Txt instrucciones(const Txt& persona, const vector<Txt>& memoria, const Txt& fecha);

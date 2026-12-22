// Lo que se le pregunta a la IA para hacer juegos y modelos, y las ayudas que no necesitan IA (cuentas, intención).
#pragma once
#include "juegos.h"
struct Esq {                                                      // forma exacta que debe tener una respuesta
  enum T { Obj, Uno, Num, Texto, Lista } t = Texto; vector<std::pair<Txt, Esq>> campos; vector<Txt> op; double a = 0, b = 0; int dec = 0, mi = 0, ma = 0;
  static Esq uno(vector<Txt> o) { Esq e; e.t = Uno; e.op = std::move(o); return e; } static Esq texto(int max) { Esq e; e.ma = max; return e; } static Esq num(double a, double b, int dec) { Esq e; e.t = Num; e.a = a; e.b = b; e.dec = dec; return e; }
  static Esq obj(vector<std::pair<Txt, Esq>> c) { Esq e; e.t = Obj; e.campos = std::move(c); return e; } static Esq lista(Esq item, int mi, int ma) { Esq e; e.t = Lista; e.campos.push_back({"", std::move(item)}); e.mi = mi; e.ma = ma; return e; }
};
struct Turno { char de; Txt t; vector<int> ids = {}; };                                 // 's' instrucciones, 'u' persona, 'a' IA
struct Pregunta { vector<Turno> turnos; Esq forma; vector<Txt> falta; };
Pregunta preguntaJuego(const Txt& pedido, const Guion& g, const vector<Txt>& sabe); Guion unirJuego(const Guion& g, const Json& r, const vector<Txt>& falta);
Pregunta preguntaCambio(const Txt& pedido, const Guion& g); bool aplicarCambios(Guion& g, const Json& lista, vector<Txt>& hechos);
Pregunta preguntaModelo(const Txt& pedido); Pregunta preguntaDatos(const Txt& mensaje, const vector<Txt>& sabidos); bool hablaDeSi(const Txt& t);
using Pasos = vector<std::pair<Txt, Txt>>; Pasos pasosJuego(const Guion& g); Pasos pasosModelo(const Modelo& m);
int intencion(const Txt& t);                                      // 0 conversar, 1 juego, 2 modelo 3D
bool esCambio(const Txt& t); vector<Txt> cuentas(const Txt& t);
double parecido(const Txt& a, const Txt& b); vector<Txt> memoriaPara(const vector<Txt>& mem, const Txt& t);

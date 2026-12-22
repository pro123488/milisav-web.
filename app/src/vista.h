// La escena: qué se dibuja en cada cuadro. No sabe si dibuja la tarjeta gráfica o el procesador.
#pragma once
#include "juegos.h"
#include <unordered_map>
struct Malla { uint32_t id = 0; Vertices v; V3 c; float r = 0; };
struct Cosa { const Malla* m; float M[12]; float t[4]; };
struct Luces { V3 sol, luz, cielo, suelo, alto, bajo; double estrellas = 0, n0 = 30, n1 = 66; };
struct Escena { V3 ojo, mira; double fov = 50; const Luces* amb = nullptr; V3 foco; double alcance = 26; vector<Cosa> cosas; };
struct Camara { V3 f, s, u, lx, ly, lz; double ax, ay, cx, cy, cz, R; Camara(const Escena& e, double aspecto, int ladoSombra); };   // ejes de la cámara y de la luz
struct Almacen { const Malla& dame(const Txt& nombre, const std::function<Vertices()>& hacer); void vaciar() { m.clear(); } private: std::unordered_map<Txt, std::unique_ptr<Malla>> m; uint32_t sig = 1; };
struct Mat { double m[12]; }; Mat matriz(double x, double y, double z, double ry = 0, double sx = 1, double sy = NAN, double sz = NAN, double rx = 0, double rz = 0); Mat por(const Mat& a, const Mat& b);
// Un modelo listo para dibujar, separado en las partes que se mueven.
struct Muneco { struct Parte { const Malla* m; Txt g; bool piv; V3 v; }; vector<Parte> partes; V3 min, max, escala; Muneco() {} Muneco(Almacen& a, const Figura& f); };
struct Pose { double alto = 1.5, largo = 0, k = 1, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, fase = 0, amp = 0; bool ala = false; const float* tinte = nullptr; };
void poner(vector<Cosa>& out, const Muneco& c, double x, double y, double z, const Pose& o); void poner(vector<Cosa>& out, const Malla& m, const Mat& M, const float* t = nullptr);
struct ModoVista { bool armar = false, muestra = false, quieto = false; };
struct Vista {
  Vista(Almacen& a, Sim* s); Sim* S; Luces amb; void eventos(const vector<Evento>& ev); void escena(Escena& e, double dt, ModoVista o); void reinicia(Sim* s) { S = s; hayCam = false; hayY = false; chispas.clear(); }
 private:
  struct Chispa { double x, y, z, vx, vy, vz, t, s; float c[3]; }; struct Mata { double x, z, e, ry; const Muneco* c; };
  Almacen& A; const Muneco& deco(const Txt& k); void estallar(double x, double y, double z, const Txt& c, int n, double v); std::map<Txt, Muneco> adornos; Muneco heroe, enemigo, premio, vida; bool hAla, eAla; double lejos; vector<Chispa> chispas; vector<Mata> matas; vector<Cosa> fijo; const Malla *hondo = nullptr, *bloque, *movil, *fragil, *cubo, *bola, *via, *campo, *valla, *muro, *flecha; float velo[4];
  bool hayCam = false, hayY = false; V3 cOjo, cMira; double cFov = 50, yc = 0, temblor = 0, reloj = 0, t0 = -1, pasoA = 0; Azar az{12345};
};
// Fondo y luz para mostrar un modelo suelto que gira.
struct Expo { Expo(Almacen& a); void poner(const Modelo& m); void escena(Escena& e, double giro, double alto, double zoom); Luces amb; private: Almacen& A; Muneco c; const Malla* piso; double esc = 1; };

struct Pintor { virtual ~Pintor() {} virtual void dibujar(const Escena& e, uint32_t* px, int w, int h, int paso) = 0; virtual void olvidar() {} bool sombra = true; };   // px: 0xAARRGGBB, de arriba hacia abajo
std::unique_ptr<Pintor> pintorProcesador(Hilos& h); std::unique_ptr<Pintor> pintorTarjeta(Txt& nombre, Txt& error);

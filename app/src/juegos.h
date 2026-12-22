// Motor de videojuegos: guion, reglas, física, enemigos y un jugador automático que prueba cada juego.
#pragma once
#include "modelos.h"
enum Tipo { EXPLORAR, PLATAFORMAS, CORREDOR, ARENA, NAVE, CARRERA };
extern const char *TIPO_ID[6], *TIPO_NOMBRE[6];
extern int semillaFija;
struct Guion { Txt titulo, historia; int tipo = 0; Txt mundo = "bosque"; Txt heroe, colorH; std::optional<Modelo> propio; Txt enemigo, colorE, conducta = "patrulla"; int enemigos = 6; Txt premio, colorP; int premios = 12; bool jefe = false; Txt poder = "ninguno"; int velocidad = 3, salto = 3, vidas = 3, dificultad = 2, semilla = 1; };
Guion limpiarJuego(const Json& j); Json aJson(const Guion& g);
struct PlanJ { Guion g; vector<Txt> sabe; bool famoso; }; PlanJ planJuego(const Txt& t); bool pideFamoso(const Txt& t); bool editarJuego(Guion& g, const Txt& t, vector<Txt>& hechos);
Txt objetivo(const Guion& g); Txt controles(const Guion& g); Txt nombreDe(const Txt& k); Txt plural(const Txt& k); bool tieneTiro(const Guion& g); Txt nombreMundo(const Txt& m); Txt nombrePoder(const Txt& p); Txt nombreConducta(const Txt& c);
struct Azar { uint32_t a; explicit Azar(uint32_t s = 1) : a(s) {} double operator()() { a += 0x6d2b79f5u; uint32_t t = (a ^ (a >> 15)) * (1 | a); t = (t + (t ^ (t >> 7)) * (61 | t)) ^ t; return (t ^ (t >> 14)) / 4294967296.0; } };

constexpr double DT = 1.0 / 60, G = 26;
inline double hip(double a, double b) { return std::sqrt(a * a + b * b); } inline double acota(double v, double a, double b) { return v < a ? a : v > b ? b : v; } inline double signo(double v) { return (v > 0) - (v < 0); }
double giraHacia(double a, double b, double k);
struct Entrada { double x = 0, y = 0; bool salto = false, accion = false; const char* plan = ""; };
struct Solido { double x = 0, y = 0, z = 0, w = 1, d = 1, h = 1, y0 = 0, x0 = 0, amp = 0, w1 = 0, f1 = 0, dx = 0, t0 = 0, vy = 0; int tipo = 0, i = 0; bool punto = false, fuera = false; };   // tipo: 0 fijo, 1 móvil, 2 se cae
struct Zona { double x = 0, z = 0, w = 0, d = 0; };
struct Enemigo { int id = 0; double x = 0, y = 0, z = 0, y0 = 0, vy = 0, ry = 0, r = 0.5, h = 1.25, v = 2, vista = 10; Txt modo; double vida = 1, max = 1; Zona zona; bool eje = false; double prox = 0, nace = 0, hx = 0, hz = 0, t = 0, inv = 0, mov = 0, dolor = -9, u = 0, lat = 0, vt = 0, f = 0, x0 = 0; int fila = 0, k = 0, carril = 0; bool jefe = false, rival = false, viene = false, llego = false, muerto = false; };
struct Bala { double x, y, z, vx, vy, vz, t; bool mala; }; struct Premio { double x = 0, y = 0, z = 0; bool ya = false; Solido* pega = nullptr; double t = 0; bool vida = false; };
struct Cilindro { double x, z, r, h = 3; }; struct Adorno { Txt m; double x, y, z, e, ry; bool corre = false; }; struct Obst { double x, z, alto; bool dio = false; }; struct Curva { double x = 0, z = 0, tx = 0, tz = 0; };
struct Evento { Txt e; double x, y, z; bool visto = false; };
struct Jugador { double x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0, ry = 3.14159265358979, coyote = 0, espera = 0, inv = 0, r = 0.42, h = 1.5, fuego = 0, turbo = 0, enfria = 0, escudo = 0, rz = 0, v = 0, gx = 0; int saltos = 0, idx = 0, carril = 1, u = 0; bool suelo = true, soltado = true, rebote = false, libre = true, fuera = false; Solido *sobre = nullptr, *cp = nullptr; };
struct Sim {
  explicit Sim(const Guion& g);
  void paso(const Entrada& e); Entrada bot(); bool guia(double& x, double& z) const;
  Guion s; Azar r; double t = 0; int estado = 0; int vidas, puntos = 0, premios = 0, total = 0; Txt msg, aviso; double tAviso = -9;   // estado: 0 jugando, 1 ganó, 2 perdió
  vector<Evento> ev; vector<Bala> balas; vector<std::unique_ptr<Enemigo>> enem; vector<Premio> coins; vector<Solido> solidos; vector<Cilindro> cil; vector<Adorno> deco; vector<Obst> obst; vector<Curva> pista; Enemigo* jefe = nullptr; Jugador p;
  double vel, vs, R = 0, ancho = 0, largo = 0, vmax = 0, cuenta = 0, minY = 0; int D, N = 0, vueltas = 3, vuelta = 1, pos = 1, ola = 0, olas = 3; bool meta = false; V3 pmeta; Solido* fin1 = nullptr; bool yaJefe = false;
 private:
  void e(const char* tipo, const Enemigo* o = nullptr); double rnd(double a, double b) { return a + r() * (b - a); }
  void crear(); void andar(const Entrada& i); void saltar(const Entrada& i); void fisica(double piso); void moverSolidos(); void moverEnemigo(Enemigo& e); void pegar(Enemigo& e, double n); Enemigo& nuevo(double x, double z, double y, Zona zo); void nuevoJefe(double x, double z, double y, Zona zo); void disparar(bool acc, double alcance, double cad, bool frente = false); void moverBalas(); void recoger(); bool danar(double dx, double dz); void fin(bool g, const Txt& m = "");
  double sig = 0, cada = 0, pm = 2, v0 = 0; int cola = 0, llegaron = 0; bool listaS = false; V3 salida; struct Cola { double t; int f, k; double x; }; vector<Cola> colaN; struct { double x = 0, z = 0, t = 0, g = 0; } b;
};
struct Prueba { bool gano; int tiempo, vidas; }; Prueba probar(const Guion& g, int seg = 240);
Guion ajustar(Guion g, const std::function<void(const Txt&)>& avisar, Prueba* p = nullptr, const std::atomic<bool>* parar = nullptr);
double tamGrande(const Txt& m);

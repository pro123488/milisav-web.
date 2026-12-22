// Milisav IA para Windows: estado de la aplicación y sus partes.
#pragma once
#include "lienzo.h"
#include "mente.h"
#include "sonido.h"
#include "vista.h"
#include <deque>
extern const char* VERSION;
/* ---------- Conversaciones ---------- */
enum Clase { CHARLA, JUEGO, MODELO };
struct Diseno { int ancho = -1, alto = 0; size_t largo = 0; struct Trozo { int x; Letra f; Color k; Txt t; }; struct Linea { int y; vector<Trozo> t; }; struct Fondo { Caja c; Color k; float r; }; struct Copia { Caja c; Txt t; }; vector<Linea> l; vector<Fondo> f; vector<Copia> copias; };   // cómo quedó repartido un texto en la pantalla
struct Mensaje {
  char de = 'a'; int clase = CHARLA; Txt t, pensado; std::optional<Guion> g; std::optional<Modelo> mod; Pasos pasos; vector<Txt> log; Txt nota, error, estado; vector<int> ids;
  bool vivo = false, abierto = false; int faltaCerebro = 0; Diseno d, dp; vector<uint32_t> foto; int fw = 0, fh = 0;
};
using PMensaje = std::shared_ptr<Mensaje>;
struct Charla { Txt id, titulo; double hora = 0; vector<PMensaje> m; bool cargada = false; vector<Txt> memoria; bool conMemoria = false; };
using PCharla = std::shared_ptr<Charla>;
struct Ajustes { bool tarjeta = true, elegido = false, aprender = true, mudo = false, pensar = false; Txt cerebro = "listo", persona; Json pruebas = Json::objeto(); vector<Txt> memoria; };
/* ---------- La escena encendida ---------- */
struct Tablero { PMensaje m; Guion g; std::unique_ptr<Sim> S; std::unique_ptr<Vista> V; enum { MUESTRA, JUGANDO, BOT, PAUSA, FIN } modo = MUESTRA; int antes = JUGANDO; bool fueBot = false, armar = true, panel = true; double resto = 0, desde = 0, acaba = -1; Txt plan; std::unique_ptr<Expo> expo; double giro = 0.5, alto = 0.28, zoom = 1, quieto = 0; };
/* ---------- Cerebros ---------- */
struct FichaCerebro { const char *id, *nombre, *que; double gb, ram; }; extern const FichaCerebro CEREBROS[2];
struct Descarga { std::atomic<bool> activa{false}, parar{false}; std::atomic<double> parte{0}; Txt id, error; };
struct Toque { Caja c; Txt id; std::function<void()> f; Txt ayuda; bool mano = true; };
enum Pagina { CONVERSAR, AJUSTES, BIENVENIDA, INSTALAR };
struct App {
  /* datos */
  Txt casa; Ajustes aj; vector<PCharla> charlas; PCharla ch; int modo = CHARLA; void cargarTodo(); void guardarAjustes(); void guardar(Charla& c); void leer(Charla& c); void borrar(PCharla c); Txt rutaCerebro(const Txt& id) const; bool tieneCerebro(const Txt& id) const;
  /* tareas: todo lo pesado va en otro hilo; la ventana nunca se congela */
  Mente mente; enum { SIN, CARGANDO, LISTO, FALLO } estadoCerebro = SIN; Txt cerebroPuesto, errorCerebro; bool ocupado = false; std::atomic<bool> alto{false}; Descarga baja; Txt notaCerebro; double medida = 0; bool midiendo = false;
  void iniciarTareas(); void cerrarTareas(); void tarea(std::function<void()> f); void enUI(std::function<void()> f); void vaciarUI(); void ponerCerebro(); void calentar(); void enviar(const Txt& t); void hacer(int clase, const Txt& t, PMensaje base, std::optional<Modelo> heroe = {}); void conversar(PMensaje a, const Txt& t); void aprender(const Txt& t); void detener(); void medirVelocidad(); void bajarCerebro(const Txt& id); void traerCerebro();
  vector<Turno> turnos(const Charla& c, bool todo); PMensaje ultimaObra(int clase) const;
  /* escena */
  std::unique_ptr<Hilos> hilosDibujo; std::unique_ptr<Pintor> pintor; bool conTarjeta = false; Txt nombreTarjeta, errorTarjeta; Almacen almacen; Tablero tab; vector<uint32_t> foto; double escalaR = 1, msDibujo = 8; bool pantalla = false; Sonido son; bool teclas[5] = {}; bool ratonJuego = false; Caja cajaEscena;
  int fotoW = 0, fotoH = 0, cuadros = 0; void ponerPintor(); void encender(PMensaje m, bool armar, bool panel); void apagar(); void accion(const Txt& que); bool animando(); void cuadro(double dt); void pintarEscena(Lienzo& L, Caja c, double dt); void pintarHud(Lienzo& L, Caja c); void retrato(Mensaje& m, int w, int h); bool tecla(int vk, bool baja); void exportar(PMensaje m, const Txt& que);
  /* ventana */
  Lienzo L; Fuentes F; double e = 1; int S(double v) const { return (int)std::lround(v * e); } Pagina pag = CONVERSAR; vector<Toque> zonas; Caja rec, region; bool conTeclado = false; double msTexto = 0; int mx = -1, my = -1; Txt foco, apretado; double rueda = 0; int desliza = 0, maxDesliza = 0, desLado = 0, maxLado = 0, desAj = 0, maxAj = 0; bool abajo = true, verObra = false; Txt aviso; double avisoHasta = 0; Txt porBorrar; Txt fijar; bool sucio = true; Caja cajaTexto, cajaPersona; double reloj = 0;
  void dibujar(); void pintarSolo(Caja z); void lado(Caja c); void conversacion(Caja c); void portada(Caja c); int mensaje(Mensaje& m, PMensaje p, int x, int y, int w, bool ultimo, bool mide); void ajustes(Caja c); void bienvenida(Caja c); void entrada(Caja c); void avisar(const Txt& t, double s = 3.5);
  bool sobre(Caja c) const { return c.tiene(mx, my) && rec.tiene(mx, my) && !arrastraBarra; } bool arrastraBarra = false; void recortado(Caja c, const std::function<void()>& f); void logo(int x, int y, int t); void barra(Caja c, int total, int& pos, const char* id); Txt barraId; int barraIni = 0, barraY = 0; double barraK = 1; void zona(Caja c, const Txt& id, std::function<void()> f, const Txt& ayuda = "", bool mano = true); int boton(int x, int y, const Txt& t, const Txt& id, std::function<void()> f, int estilo = 0, const char* icono = nullptr, bool solo = false); void redondito(Caja c, const char* icono, const Txt& id, std::function<void()> f, const Txt& ayuda, Color fondo = 0, Color tinta = 0xffa8c3dc);
  void repartir(Diseno& d, const Txt& t, int ancho, Color base); void pintarTexto(const Diseno& d, int x, int y, const Txt& id);
  void nuevaCharla(int clase); void abrirCharla(PCharla c); void eliminarCharla(PCharla c); void irAjustes();
};
extern App* app;
/* ---------- Lo que depende de Windows (ventana.cpp) ---------- */
namespace sis { void despertar(); void repintar(); void copiar(const Txt& t); bool guardarComo(const Txt& nombre, const Txt& tipo, Txt& ruta); bool abrirArchivo(Txt& ruta); Txt carpetaDatos(); vector<Txt> archivosEn(const Txt& dir, const Txt& ext); bool existeArchivo(const Txt& r); double tamArchivo(const Txt& r); void crearCarpeta(const Txt& r); void borrarArchivo(const Txt& r); bool mover(const Txt& a, const Txt& b); Txt fechaHoy(); double horaUnix(); Txt cuando(double t); Txt textoDe(int campo); void ponerTexto(int campo, const Txt& t); void enfocar(int campo); double memoriaLibreGB(); double memoriaGB(); double discoLibreGB(const Txt& dir); bool bajar(const Txt& url, const Txt& destino, double desde, const std::function<bool(double, double)>& avance, Txt& error); void pantallaCompleta(bool si); bool instalar(bool escritorio, Txt& error); void lanzarInstalada(); Txt carpetaPrograma(); bool instalada(); }
Txt aPNG(const uint32_t* px, int w, int h); Txt sha256(const std::function<size_t(uint8_t*, size_t)>& lee);
namespace tinta { constexpr Color FONDO = 0xff0a2540, FONDO2 = 0xff0e2d4d, FONDO3 = 0xff13375c, LINEA = 0xff21486f, BLANCO = 0xffffffff, SUAVE = 0xffa8c3dc, CIELO = 0xff8fd3ff, ROSA = 0xffff5c8a, OSCURO = 0xff071c33, VERDE = 0xff7ee2a8, TINTAR = 0xff2a0612; }

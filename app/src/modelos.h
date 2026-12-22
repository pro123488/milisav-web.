// Figuras hechas con piezas: geometría, los 100 diseños, entender pedidos en español y exportar.
#pragma once
#include "nucleo.h"
#include <array>
#include <map>
#include <optional>
struct V3 { double x = 0, y = 0, z = 0; double& operator[](int i) { return (&x)[i]; } double operator[](int i) const { return (&x)[i]; } };
inline V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; } inline V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; } inline V3 operator*(V3 a, double k) { return {a.x * k, a.y * k, a.z * k}; }
inline double punto3(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; } inline double largo3(V3 a) { return std::sqrt(punto3(a, a)); } inline V3 cruz(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; } inline V3 unidad(V3 a) { double l = largo3(a); return a * (1 / (l ? l : 1)); }
constexpr int FLOATS = 10;                                        // posición, normal, color y brillo
struct Pieza { Txt f; V3 p, t{1, 1, 1}, r; Txt c; double blando = -1, d = 1, bisel = 0.1, punta = 1; int lados = 20; bool espejo = false, brillo = false; Txt g; vector<std::array<double, 2>> perfil, pts; std::array<double, 2> centro{0, 0}; };
struct Anclas { V3 cima, cara, mano, espalda, cuello; double w = 0.6; bool de_pie = false; };
using Vertices = vector<float>;
struct Figura { Txt clave; std::map<Txt, Vertices> grupos; V3 min, max, escala{1, 1, 1}; int tri = 0; std::map<Txt, V3> pivotes; };
extern double detalle;                                           // 1 = todo el detalle; menos, si dibuja el procesador
Figura construir(const vector<Pieza>& p);
std::array<float, 3> hexLineal(const Txt& h); Txt hex(const Txt& c); Txt tono(const Txt& h, double k);

struct Suelta { Txt forma; V3 pos, tam, giro; Txt color; bool espejo = false, brilla = false; };   // pieza inventada por la IA
struct Accesorio { Txt tipo, color; };
struct Modelo { Txt nombre, base = "ninguna", col[3]; double ancho = 1, alto = 1, largo = 1; vector<Suelta> piezas; vector<Accesorio> accesorios; };
Json aJson(const Modelo& m); Modelo limpiarModelo(const Json& j); Modelo modelo(const Txt& base, const Txt& c1 = "", const Txt& c2 = "", const Txt& c3 = "");
std::shared_ptr<Figura> compilar(const Modelo& m); std::shared_ptr<Figura> adorno(const Txt& k, const Txt& mundo);
const Json& datos();
bool existe(const Txt& diseno); const vector<Txt>& lista(const char* cual);          // personajes, vehiculos, objetos, disenos, colores, accesorios
Txt colorBase(const Txt& diseno, int i); Txt patronDe(const Txt& diseno); Txt patronAcc(const Txt& a);
Txt quitarTildes(const Txt& s); Txt minus(const Txt& s); inline Txt llano(const Txt& s) { return quitarTildes(minus(s)); } Txt mayus1(const Txt& s); Txt recortar(const Txt& s);
bool en(const vector<Txt>& l, const Txt& v);
vector<Txt> coloresEn(const Txt& t); vector<Txt> disenosEn(const Txt& t, const vector<Txt>& l); vector<Accesorio> accesoriosEn(const Txt& t);
Txt concordar(const Txt& palabra, const Txt& color); Txt renombrar(const Modelo& m, const Txt& color = "");
struct PlanM { Modelo m; bool reconocido; }; PlanM planModelo(const Txt& t);
bool editarModelo(Modelo& m, const Txt& t, vector<Txt>& hechos);
Txt aGLB(const Modelo& m); Txt aSTL(const Modelo& m, double mm = 80); V3 medidas(const Modelo& m);

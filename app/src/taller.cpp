#include "taller.h"
#include "regla.h"
#include <algorithm>
#include <set>
static Txt une(const vector<Txt>& l, const char* s = ", ") { Txt o; for (size_t i = 0; i < l.size(); i++) o += (i ? s : "") + l[i]; return o; }
static vector<Txt> sin(vector<Txt> l, const vector<Txt>& q) { std::erase_if(l, [&](auto& k) { return en(q, k); }); return l; }
static const vector<Txt>& TIPOS() { static const vector<Txt> v(TIPO_ID, TIPO_ID + 6); return v; } static const vector<Txt>& HEROES() { static const vector<Txt> v = [] { auto a = lista("personajes"); for (auto& k : lista("vehiculos")) a.push_back(k); return a; }(); return v; } static const vector<Txt>& BICHOS() { static const vector<Txt> v = sin(lista("personajes"), {"persona", "encapuchado", "rey"}); return v; }
static const vector<Txt> PODER = {"ninguno", "doble_salto", "disparo", "escudo", "iman", "turbo"}, CONDUCTA = {"persigue", "patrulla", "dispara", "salta"};
static const char* QUIETO[6] = {"recoger cosas en un mapa abierto", "saltar hasta la meta", "correr sin parar y esquivar", "resistir oleadas", "volar y disparar", "ganar en una pista"};

Pregunta preguntaJuego(const Txt& pedido, const Guion& s, const vector<Txt>& sabe) {
  Pregunta P; const auto& C = lista("colores"); auto con = [&](const vector<Txt>& l) { return Esq::obj({{"modelo", Esq::uno(l)}, {"color", Esq::uno(C)}}); }; vector<std::pair<Txt, Esq>> f; Txt sys = "Eres guionista de videojuegos. Respondes solo con el JSON, en español.\n"; bool col = false;
  for (Txt k : {"tipo", "mundo", "heroe", "enemigo", "premio"}) {
    if (en(sabe, k) || (k == "enemigo" && s.tipo == CARRERA)) continue; P.falta.push_back(k);
    if (k == "tipo") f.push_back({k, Esq::uno(TIPOS())}), sys += "tipo: explorar (recoger cosas en un mapa abierto), plataformas (saltar hasta la meta), corredor (correr sin parar y esquivar), arena (resistir oleadas disparando), nave (volar y disparar), carrera (carros en una pista).\n"; if (k == "mundo") f.push_back({k, Esq::uno(lista("mundos"))}), sys += "mundo: " + une(lista("mundos")) + ".\n";
    if (k == "heroe") f.push_back({k, con(HEROES())}), sys += "heroe, modelo: " + une(HEROES()) + ".\n", col = true; if (k == "enemigo") f.push_back({k, con(BICHOS())}), sys += "enemigo, modelo distinto al héroe: " + une(BICHOS()) + ".\n", col = true; if (k == "premio") f.push_back({k, con(lista("objetos"))}), sys += "premio, modelo: " + une(lista("objetos")) + ".\n", col = true;
  }
  if (col) sys += "color: " + une(C) + ".\n"; sys += "titulo: nombre original del juego, de 2 a 5 palabras, sin nombres de juegos famosos.\nhistoria: una frase corta y emocionante para el jugador, de 8 a 16 palabras, que hable del héroe y de su misión.\nElige lo que combine con el pedido."; f.push_back({"titulo", Esq::texto(40)}); f.push_back({"historia", Esq::texto(150)});
  vector<Txt> ya; if (en(sabe, "tipo")) ya.push_back("es de " + minus(TIPO_NOMBRE[s.tipo]) + " (" + QUIETO[s.tipo] + ")"); if (en(sabe, "mundo")) ya.push_back("ocurre en " + nombreMundo(s.mundo)); if (en(sabe, "heroe")) ya.push_back("el héroe es " + (s.propio ? s.propio->nombre : nombreDe(s.heroe) + " " + s.colorH)); if (en(sabe, "enemigo")) ya.push_back("los enemigos son " + plural(s.enemigo)); if (en(sabe, "premio")) ya.push_back("se recogen " + plural(s.premio)); if (s.jefe) ya.push_back("al final hay un jefe");
  P.turnos = {{'s', sys}, {'u', "Pedido: " + pedido + (ya.empty() ? "" : "\nYa está decidido: " + une(ya, "; ") + ".")}}; P.forma = Esq::obj(f); return P;
}
Guion unirJuego(const Guion& g, const Json& r, const vector<Txt>& falta) {
  Json j = aJson(g); for (auto& k : falta) { const Json& v = r[k]; if (v.esObj()) { Json q = j[k]; for (auto& [a, b] : v.o) q.pon(a, b); j.pon(k, q); } else if (v.esTxt()) j.pon(k, v); } if (r["titulo"].si()) j.pon("titulo", r["titulo"]); if (r["historia"].si()) j.pon("historia", r["historia"]); return limpiarJuego(j);
}
static const vector<std::pair<Txt, Txt>> CAMPOS = {{"tipo", "tipo"}, {"mundo", "mundo"}, {"heroe", "heroe.modelo"}, {"color_heroe", "heroe.color"}, {"enemigo", "enemigo.modelo"}, {"color_enemigo", "enemigo.color"}, {"conducta", "enemigo.conducta"}, {"cantidad_enemigos", "enemigos"}, {"premio", "premio.modelo"}, {"cantidad_premios", "premios"}, {"poder", "poder"}, {"jefe", "jefe"}, {"dificultad", "dificultad"}, {"velocidad", "velocidad"}, {"salto", "salto"}, {"vidas", "vidas"}, {"titulo", "titulo"}};
Pregunta preguntaCambio(const Txt& pedido, const Guion& g) {
  Pregunta P; vector<Txt> c; for (auto& p : CAMPOS) c.push_back(p.first); Guion a = g; a.historia = ""; Json j = aJson(a); if (g.propio) j.pon("heroe", Json::objeto().pon("modelo", g.propio->nombre)); std::erase_if(j.o, [](auto& p) { return p.first == "semilla" || p.first == "historia"; });
  P.turnos = {{'s', "Traduces un pedido a cambios en un videojuego. Respondes solo con el JSON: una lista corta de cambios, cada uno con campo y valor.\ntipo: " + une(TIPOS()) + ". mundo: " + une(lista("mundos")) + ". heroe y enemigo: " + une(HEROES()) + ". colores: " + une(lista("colores")) + ". conducta: " + une(CONDUCTA) + ". poder: " + une(PODER) + ". jefe: si, no. dificultad, velocidad y salto: 1 a 5. vidas: 1 a 9.\nCambia solo lo necesario para cumplir el pedido."}, {'u', "Juego actual: " + j.texto() + "\nPedido: " + pedido}};
  P.forma = Esq::obj({{"cambios", Esq::lista(Esq::obj({{"campo", Esq::uno(c)}, {"valor", Esq::texto(40)}}), 1, 5)}}); return P;
}
static Json campo(const Json& j, const Txt& r) { size_t p = r.find('.'); return p == Txt::npos ? j[r] : j[r.substr(0, p)][r.substr(p + 1)]; }
bool aplicarCambios(Guion& g, const Json& l, vector<Txt>& H) {
  Json j = aJson(g), antes = j; for (auto& c : l.l) { Txt ruta; for (auto& p : CAMPOS) if (p.first == c["campo"].txt()) ruta = p.second; if (ruta.empty()) continue; Txt v = c["valor"].txt(), n = recortar(llano(v)); size_t p = ruta.find('.'); if (p != Txt::npos) { Txt a = ruta.substr(0, p); Json q = j[a]; if (ruta == "heroe.modelo" || ruta == "enemigo.modelo") std::erase_if(q.o, [](auto& x) { return x.first == "propio" || x.first == "color"; }); q.pon(ruta.substr(p + 1), n); j.pon(a, q); } else if (ruta == "jefe") j.pon(ruta, !n.empty() && (n[0] == 's' || n[0] == 't' || n[0] == '1')); else j.pon(ruta, ruta == "titulo" ? v : n); }
  Guion n = limpiarJuego(j); Json d = aJson(n); for (auto& [k, r] : CAMPOS) { Json x = campo(d, r), y = campo(antes, r); if (x.texto() != y.texto()) { Txt q = k; std::replace(q.begin(), q.end(), '_', ' '); H.push_back(mayus1(q) + ": " + (x.t == Json::Bool ? (x.si() ? "sí" : "no") : x.esTxt() ? x.txt() : x.texto())); } } if (H.empty()) return false; g = n; return true;
}
Pregunta preguntaModelo(const Txt& pedido) {
  static const vector<Txt> F = {"caja", "suave", "esfera", "cilindro", "cono", "cono_invertido", "capsula", "anillo", "cuna", "piramide", "estrella", "corazon"}, LU = {"encima", "a_los_lados", "al_frente", "atras"}; Pregunta P;
  P.turnos = {{'s', "Construyes objetos 3D con formas simples, de abajo hacia arriba. Respondes solo con el JSON.\nforma: " + une(F) + ". \"suave\" es un bloque redondeado. color: " + une(lista("colores")) + ".\nlugar: encima (se apoya sobre lo último que quedó encima), a_los_lados (dos iguales, izquierda y derecha), al_frente, atras. La primera parte es la base.\nancho, alto y fondo van de 0.1 a 2.5. Piensa en qué partes tiene de verdad el objeto, con sus proporciones y colores reales. Usa de 3 a 10 partes."},
    {'u', "un microfono"}, {'a', R"({"nombre":"Micrófono","partes":[{"forma":"cilindro","lugar":"encima","ancho":0.9,"alto":0.12,"fondo":0.9,"color":"gris"},{"forma":"cilindro","lugar":"encima","ancho":0.12,"alto":1,"fondo":0.12,"color":"plata"},{"forma":"cono_invertido","lugar":"encima","ancho":0.4,"alto":0.6,"fondo":0.4,"color":"negro"},{"forma":"esfera","lugar":"encima","ancho":0.6,"alto":0.6,"fondo":0.6,"color":"plata"},{"forma":"anillo","lugar":"encima","ancho":0.5,"alto":0.08,"fondo":0.5,"color":"negro"}]})"},
    {'u', "un buzón rojo"}, {'a', R"({"nombre":"Buzón","partes":[{"forma":"cilindro","lugar":"encima","ancho":0.2,"alto":1.1,"fondo":0.2,"color":"marron"},{"forma":"suave","lugar":"encima","ancho":0.8,"alto":0.8,"fondo":1.2,"color":"rojo"},{"forma":"caja","lugar":"al_frente","ancho":0.5,"alto":0.1,"fondo":0.1,"color":"negro"},{"forma":"caja","lugar":"a_los_lados","ancho":0.08,"alto":0.4,"fondo":0.2,"color":"amarillo"}]})"}, {'u', pedido}};
  Esq n = Esq::num(0.05, 4, 2); P.forma = Esq::obj({{"nombre", Esq::texto(40)}, {"partes", Esq::lista(Esq::obj({{"forma", Esq::uno(F)}, {"lugar", Esq::uno(LU)}, {"ancho", n}, {"alto", n}, {"fondo", n}, {"color", Esq::uno(lista("colores"))}}), 2, 12)}}); return P;
}
bool hablaDeSi(const Txt& t) { return aLetras(t).size() >= 12 && hay(llano(t), "\\b(yo|soy|mi|mis|tengo|trabajo|vivo|prefiero|estudio|vendo|nuestr[oa]s?|me llamo|me gusta|me encanta|me dedico|recuerda que)\\b"); }
Pregunta preguntaDatos(const Txt& m, const vector<Txt>& sabe) {
  Txt k; for (size_t i = sabe.size() > 40 ? sabe.size() - 40 : 0; i < sabe.size(); i++) k += "- " + sabe[i] + "\n"; Pregunta P;
  P.turnos = {{'s', "Extraes datos duraderos que la persona contó sobre sí misma, para recordarlos en futuras conversaciones: su nombre, a qué se dedica, su negocio o marca, dónde vive, sus gustos, sus metas y cómo prefiere que le respondan. Solo lo que dijo de sí misma y seguirá siendo cierto: nada de la tarea del momento, ni preguntas, ni datos de otras personas, ni suposiciones. No repitas lo que ya se sabe. Cada dato es una frase corta en español, en tercera persona, que empieza con un verbo (Tiene…, Vende…, Prefiere…). Si no hay nada nuevo, la lista va vacía. Responde solo con el JSON."}, {'u', "Lo que ya se sabe:\n" + (k.empty() ? "(nada todavía)\n" : k) + "\nMensaje de la persona:\n" + deLetras(aLetras(m), 0, 2000)}};
  P.forma = Esq::obj({{"nuevos", Esq::lista(Esq::texto(150), 0, 3)}}); return P;
}
Pasos pasosJuego(const Guion& g) {
  Pasos p; p.push_back({"Género", TIPO_NOMBRE[g.tipo]}); p.push_back({"Mundo", regla("^(el|la) ").cambia(nombreMundo(g.mundo), "")}); p.push_back({"Héroe", g.propio ? g.propio->nombre : nombreDe(g.heroe) + " " + concordar(nombreDe(g.heroe), g.colorH)});
  if (g.tipo == CARRERA) p.push_back({"Rivales", fmt("%d en la pista", std::max(3, std::min(7, g.enemigos)))}); else p.push_back({"Enemigos", fmt("%d ", g.enemigos) + plural(g.enemigo) + " que " + nombreConducta(g.conducta)}); p.push_back({"Premios", fmt("%d ", g.premios) + plural(g.premio)}); if (g.poder != "ninguno") p.push_back({"Poder", nombrePoder(g.poder)}); if (g.jefe && g.tipo != CORREDOR && g.tipo != CARRERA) p.push_back({"Final", "un jefe gigante"}); p.push_back({"Dificultad", fmt("%d de 5", g.dificultad)}); return p;
}
Pasos pasosModelo(const Modelo& m) {
  Pasos p; bool b = existe(m.base); p.push_back({"Diseño", b ? nombreDe(m.base) : "desde cero, parte por parte"}); if (b) { vector<Txt> c; for (auto& k : m.col) if (!en(c, k)) c.push_back(k); p.push_back({"Colores", une(c)}); } if (!m.piezas.empty()) p.push_back({"Partes", fmt("%d", (int)m.piezas.size())}); if (!m.accesorios.empty()) { vector<Txt> a; for (auto& x : m.accesorios) a.push_back(recortar(x.tipo + " " + concordar(x.tipo, x.color))); p.push_back({"Accesorios", une(a)}); } return p;
}
/* ---------- ¿Qué está pidiendo? ---------- */
int intencion(const Txt& texto) {
  Txt t = recortar(llano(texto)); if (t.size() > 400 || (!t.empty() && t.back() == '?' && !hay(t, "^(me |puedes|podrias)"))) return 0;
  static const Regla abre = regla("^(?:(?:por favor|porfa|oye|hola)[ ,]*)?(?:(?:me )?(?:puedes|podrias|quiero que(?: me)?|quiero|quisiera|necesito)\\s+)?(?:que )?(?:me )?(?:ha(?:z|zme|gas|cer|cerme)|crea(?:me|r|rme)?|crees|genera(?:me|r)?|disena(?:me|r)?|arma(?:me|r)?|construye(?:me)?|modela(?:me|r)?|dame|un|una|quiero|programa(?:me)?)\\b"); if (!abre.busca(t)) return 0;
  if (hay(t, "\\b(lista|ideas?|codigo|texto|explica|resumen|reglas|nombres?|correo|guion|historia de)\\b")) return 0; if (hay(t.substr(0, 80), "\\b(video)?juego\\b") && !hay(t, "juegos? de (palabras|mesa|cartas|rol|adivinanzas|preguntas)")) return 1; if (hay(t, "\\b(3d|tres dimensiones|tridimensional)\\b")) return 2; return 0;
}
bool esCambio(const Txt& texto) {
  Txt t = recortar(llano(texto)); if (t.size() >= 160) return false; if (hay(t, "^(otro|otra) (mundo|lugar|escenario|heroe|heroina|personaje|protagonista|mapa|nivel|color)\\b") || hay(t, "^(que|con|sin)\\b")) return true; if (hay(t, "^(ahora )?(haz|hazme|crea|creame|quiero|dame|genera)?\\s*(un|una|otro|otra)\\s+(nuev[oa]\\s+)?(video)?(juego|modelo)\\b") || hay(t, "^(otro|otra|nuevo|nueva)\\b")) return false;
  return hay(t, "\\b(mas|menos|cambia|cambiale|agrega|agregale|anade|quita|quitale|pon|ponle|ponlo|ponla|pintalo|pintala|hazlo|hazla|que (sea|tenga|dispare|salte|persig|el|la|los|las)|sin|ahora|convierte|vuelvelo|mejor|en vez|reemplaza|con)\\b");
}
/* ---------- Cuentas exactas ---------- */
static double aNumero(const Txt& t) { static const Regla M = regla("^[1-9]\\d{0,2}([.,]\\d{3})+$"); Txt o; if (M.busca(t)) { for (char c : t) if (isdigit((unsigned char)c)) o += c; return atof(o.c_str()); } size_t i = t.find_last_of(".,"); if (i == Txt::npos) return atof(t.c_str()); for (size_t k = 0; k < i; k++) if (isdigit((unsigned char)t[k])) o += t[k]; return atof((o + "." + t.substr(i + 1)).c_str()); }
static Txt bonito(double v) { if (std::fabs(v) >= 1e15) return fmt("%g", v); Txt s = fmt("%.4f", std::fabs(v)); size_t p = s.find('.'); Txt e = s.substr(0, p), d = s.substr(p + 1); while (!d.empty() && d.back() == '0') d.pop_back(); for (int i = (int)e.size() - 3; i > 0; i -= 3) e.insert(i, "."); return (v < 0 && (e != "0" || !d.empty()) ? "-" : "") + e + (d.empty() ? "" : "," + d); }
struct Ficha { double v; char o; };                              // o = 'n' si es número
static double opera(const vector<Ficha>& e, bool& ok) {
  size_t i = 0; std::function<double()> S, T, E, P; auto ojo = [&] { return i < e.size() ? e[i].o : 0; };
  P = [&]() -> double { if (ojo() == '(') { i++; double v = S(); if (ojo() != ')') ok = false; i++; return v; } if (ojo() == '-') { i++; return -P(); } if (ojo() != 'n') { ok = false; i++; return 0; } return e[i++].v; }; E = [&] { double a = P(); if (ojo() == '^') { i++; return std::pow(a, E()); } return a; }; T = [&] { double a = E(); while (ojo() == '*' || ojo() == '/') { char o = e[i++].o; double b = E(); a = o == '*' ? a * b : a / b; } return a; }; S = [&] { double a = T(); while (ojo() == '+' || ojo() == '-') { char o = e[i++].o; double b = T(); a = o == '+' ? a + b : a - b; } return a; }; double v = S(); if (i != e.size() || !std::isfinite(v)) ok = false; return v;
}
vector<Txt> cuentas(const Txt& texto) {
  static const char* N = "\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d+)?"; vector<Txt> out; auto pon = [&](const Txt& e, double v) { if (out.size() >= 4) return; for (auto& x : out) if (x.rfind(e + " =", 0) == 0) return; out.push_back(e + " = " + bonito(v)); };
  Txt t = " " + deLetras(aLetras(texto), 0, 3000) + " "; if (t.find_first_of("0123456789") == Txt::npos) return out;
  static const Regla PC = regla(Txt("(") + N + ")\\s*(?:%|por ciento)\\s+(?:de|sobre)\\s+\\$?\\s*(" + N + ")(?!\\s*%)", true), RZ = regla(Txt("ra[ií]z(?: cuadrada)? de (") + N + ")", true), FE = regla("\\b\\d{1,4}[-/]\\d{1,2}[-/]\\d{1,4}\\b"), UN = regla(Txt("^(?:") + N + ")"), OP = regla("^(?:\\s*[x×*+]\\s*|\\s+[-−/÷:]\\s+|\\s*[÷^]\\s*|\\s+(?:por|m[aá]s|menos|entre|dividido (?:por|entre|en)|multiplicado por)\\s+)", true);
  t = PC.cambia(t, [&](const Hallazgo& h) { pon(h.txt(1) + " % de " + h.txt(2), aNumero(h.txt(1)) / 100 * aNumero(h.txt(2))); return Txt(" ; "); }); t = RZ.cambia(t, [&](const Hallazgo& h) { pon("raíz de " + h.txt(1), std::sqrt(aNumero(h.txt(1)))); return Txt(" ; "); }); t = FE.cambia(t, " ; ");
  auto pal = [](char c) { return isalnum((unsigned char)c) || c == '_' || (unsigned char)c >= 0x80; };
  for (size_t i = 1; i < t.size(); i++) {
    if (pal(t[i - 1]) || strchr(".,-", t[i - 1]) || !(isdigit((unsigned char)t[i]) || t[i] == '(' || t[i] == '$')) continue; vector<Ficha> e, bien; size_t p = i, fin = 0; int prof = 0, ops = 0;
    for (;;) {
      while (p < t.size() && (t[p] == '(' || t[p] == ' ')) { if (t[p] == '(') e.push_back({0, '('}), prof++; p++; } if (p < t.size() && t[p] == '$') p++; Txt r = t.substr(p, 40); auto m = UN.busca(r); if (!m) break; e.push_back({aNumero(m.txt()), 'n'}); p += m.txt().size(); size_t q = p; while (prof > 0) { while (q < t.size() && t[q] == ' ') q++; if (q < t.size() && t[q] == ')') { e.push_back({0, ')'}); prof--; p = ++q; } else break; }
      if (ops && !prof && (p >= t.size() || (!pal(t[p]) && t[p] != '%'))) bien = e, fin = p; r = t.substr(p, 40); auto o = OP.busca(r); if (!o) break; Txt w = llano(recortar(o.txt())); char c = w[0] == 'x' || w == "×" || w[0] == '*' || w == "por" || w.rfind("mult", 0) == 0 ? '*' : w[0] == '+' || w == "mas" ? '+' : w[0] == '-' || w == "−" || w == "menos" ? '-' : w[0] == '^' ? '^' : '/'; e.push_back({0, c}); ops++; p += o.txt().size();
    }
    if (fin) { bool ok = true; double v = opera(bien, ok); Txt s = recortar(regla("\\s+").cambia(regla("\\$").cambia(t.substr(i, fin - i), ""), " ")); if (ok) pon(s, v); i = fin; } else while (i < t.size() && isdigit((unsigned char)t[i])) i++;
  } return out;
}
/* ---------- Lo aprendido ---------- */
static std::set<Txt> palabras(const Txt& t) { std::set<Txt> r; Txt w; for (char c : llano(t) + " ") { if (isalnum((unsigned char)c) && (unsigned char)c < 128) w += c; else { if (w.size() > 2) r.insert(w); w.clear(); } } return r; }
double parecido(const Txt& a, const Txt& b) { auto A = palabras(a), B = palabras(b); if (A.empty() || B.empty()) return 0; int n = 0; for (auto& w : A) n += (int)B.count(w); return (double)n / std::min(A.size(), B.size()); }
vector<Txt> memoriaPara(const vector<Txt>& m, const Txt& t) { if (m.size() <= 25) return m; auto q = palabras(t); vector<std::pair<double, int>> s; for (size_t i = 0; i < m.size(); i++) { double v = (double)i / m.size(); for (auto& w : palabras(m[i])) v += 3 * q.count(w); s.push_back({-v, (int)i}); } std::sort(s.begin(), s.end()); vector<Txt> r; for (int i = 0; i < 25; i++) r.push_back(m[s[i].second]); return r; }

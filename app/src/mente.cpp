#include "mente.h"
#include <algorithm>
enum : uint8_t { COMILLA = 1, COMA = 2, LLAVE = 4, CORCH = 8, MALO = 16, DIGITO = 32, PUNTO = 64 };
bool Mente::abrir(const Txt& r, int h, bool ta, Txt& e) {
  lista = false; dentro.clear(); fotos.clear(); if (!c.abrir(r, h, ta, e)) return false; ini = c.letras.idEspecial("<|im_start|>"); fin = c.letras.idEspecial("<|im_end|>"); lg.resize(c.c.comunes); clase.assign(c.c.comunes, 0);
  for (int i = 26; i < c.c.comunes; i++) { auto s = c.letras.trozo(i); uint8_t v = 0; if (s.empty()) continue; if (s[0] == '"') v |= COMILLA; if (s[0] == ',') v |= COMA; if (s[0] == '}') v |= LLAVE; if (s[0] == ']') v |= CORCH; if (s.find_first_of("\\\n\r\t{}[]<>*`") != Txt::npos) v |= MALO; if (s.size() == 1 && isdigit((unsigned char)s[0])) v |= DIGITO; if (s == ".") v |= PUNTO; clase[i] = v; } for (int i = 0; i < 26; i++) clase[i] = MALO;
  az = Azar((uint32_t)(ahora() * 1e6)); return lista = true;
}
void Mente::sumar(const int* ids, int n) { if (!n) return; c.avanzar(ids, n, lg.data()); dentro.insert(dentro.end(), ids, ids + n); }
// Deja leída toda la lista. Aprovecha lo que ya estaba leído y, si no sirve, la foto guardada que más se le parezca.
void Mente::entrar(const vector<int>& ids, const vector<int>& cortes, const std::function<void(double)>& al) {
  auto empieza = [&](const vector<int>& a) { return a.size() < ids.size() && std::equal(a.begin(), a.end(), ids.begin()); };
  if (!empieza(dentro)) { Foto* f = nullptr; for (auto& x : fotos) if (empieza(x.ids) && (!f || x.ids.size() > f->ids.size())) f = &x; if (f) c.volver(f->m), dentro = f->ids; else c.reiniciar(), dentro.clear(); }
  size_t i = dentro.size(), total = ids.size() - i, ci = 0; double t = ahora(); while (i < ids.size() && !parar) {
    while (ci < cortes.size() && (size_t)cortes[ci] <= i) ci++; size_t f = std::min(ids.size(), i + 128); bool foto = false; if (ci < cortes.size() && (size_t)cortes[ci] <= f) f = cortes[ci], foto = ci == 0 || ci + 1 == cortes.size(); sumar(&ids[i], (int)(f - i)); i = f;
    if (foto) { if (fotos.size() >= 4) fotos.erase(fotos.begin()); fotos.push_back({dentro, c.marcar()}); } if (al) al(1 - (double)(ids.size() - i) / total); } if (total > 20) leer = total / (ahora() - t);
}
void Mente::calentar(const vector<Turno>& t) { if (!lista || t.empty() || t[0].de != 's') return; parar = false; vector<int> cortes; auto ids = arma({t[0]}, false, cortes); ids.resize(cortes[0] + 3); entrar(ids, cortes, nullptr); }
double Mente::costo() {
  auto v = c.letras.partir("La ciudad está en un valle rodeado de montañas. Muchas personas llegan cada año para conocer sus parques, sus museos y su gente amable, que siempre recibe a los visitantes con una sonrisa. Por la mañana el metro se llena de estudiantes y trabajadores, y por la tarde las calles huelen a café."); v.resize(64, v[3]);
  c.reiniciar(); dentro.clear(); fotos.clear(); c.avanzar(v.data(), 4, lg.data()); double t = ahora(); c.avanzar(v.data(), 64, lg.data()); double a = (ahora() - t) / 64; t = ahora(); for (int i = 0; i < 8; i++) c.avanzar(&v[i], 1, lg.data()); double b = (ahora() - t) / 8; c.reiniciar(); return 250 * a + 130 * b;
}
double Mente::medir(int n) { parar = false; fotos.clear(); dentro.clear(); c.reiniciar(); auto v = c.letras.partir("Hola, hoy vamos a contar una historia sobre una ciudad junto al mar"); sumar(v.data(), (int)v.size()); double t = ahora(); for (int i = 0; i < n && !parar; i++) sumar(&v[i % v.size()], 1); t = ahora() - t; dentro.clear(); c.reiniciar(); return n / t; }
vector<int> Mente::arma(const vector<Turno>& t, bool pensar, vector<int>& cortes) const {
  vector<int> r; auto esp = [&](const char* s) { auto v = c.letras.partir(s, true); r.insert(r.end(), v.begin(), v.end()); }; auto txt = [&](const Txt& s) { auto v = c.letras.partir(s, false); r.insert(r.end(), v.begin(), v.end()); };   // lo que escribe la persona nunca se lee como orden interna
  for (auto& q : t) { esp(q.de == 's' ? "<|im_start|>system\n" : q.de == 'u' ? "<|im_start|>user\n" : "<|im_start|>assistant\n<think>\n\n</think>\n\n"); if (q.ids.empty()) txt(q.t); else r.insert(r.end(), q.ids.begin(), q.ids.end()); esp("<|im_end|>\n"); if (q.de != 'u') cortes.push_back((int)r.size()); } esp(pensar ? "<|im_start|>assistant\n" : "<|im_start|>assistant\n<think>\n\n</think>\n\n"); if (pensar) cortes.push_back((int)r.size()), esp("<think>\n"), txt("Pienso en español, con calma y sin rodeos. Lo que me piden es"); return r;
}
int Mente::elegir(const vector<int>& ult, const Gusto& g) {
  for (int i : ult) if (i >= 26) { float& v = lg[i]; v = v > 0 ? v / g.repite : v * g.repite; } for (int i = 0; i < 26; i++) if (i != fin && c.letras.trozo(i) != "</think>") lg[i] = -1e9f;
  if (g.temp <= 0) return int(std::max_element(lg.begin(), lg.end()) - lg.begin()); static thread_local vector<int> id; id.clear(); float mx = *std::max_element(lg.begin(), lg.end()), corte = mx - g.temp * 9; for (int i = 0; i < (int)lg.size(); i++) if (lg[i] >= corte) id.push_back(i); int k = std::min(g.k, (int)id.size()); std::partial_sort(id.begin(), id.begin() + k, id.end(), [&](int a, int b) { return lg[a] > lg[b]; });
  vector<double> p(k); double s = 0; for (int i = 0; i < k; i++) s += p[i] = std::exp((lg[id[i]] - mx) / g.temp); double ac = 0; int n = 0; for (; n < k; n++) { ac += p[n] / s; if (ac >= g.cola) { n++; break; } } n = std::min(n, k); double r = az() * std::min(1.0, ac) * s; for (int i = 0; i < n; i++) { r -= p[i]; if (r <= 0) return id[i]; } return id[0];
}
Txt Mente::responder(const vector<Turno>& t, bool pensar, int maximo, const std::function<void(const Txt&, bool)>& al, const std::function<void(double)>& alLeer) {
  parar = false; vector<int> cortes; auto ids = arma(t, pensar, cortes); entrar(ids, cortes, alLeer); if (parar) return ""; const int fp = c.letras.idEspecial("</think>"); Txt todo, cola; bool pensando = pensar; int n = 0, np = 0; vector<int> ult; dicho.clear(); double t0 = ahora(); Gusto g; if (pensar) g.temp = 0.6f;
  while (!parar && n < maximo && c.posicion < c.limite - 8) {
    int i; if (pensando && np >= (c.c.dim < 2500 ? 600 : 1300)) { auto v = c.letras.partir("\n</think>\n\n", true); sumar(v.data(), (int)v.size()); pensando = false; ult.clear(); g.temp = 0.35f; continue; } i = elegir(ult, g); if (i == fin) break;
    if (i == fp) { auto v = c.letras.partir("</think>\n\n", true); sumar(v.data(), (int)v.size()); pensando = false; ult.clear(); cola.clear(); g.temp = 0.35f; continue; } ult.push_back(i); if (ult.size() > 80) ult.erase(ult.begin());
    cola += c.letras.trozo(i); size_t q = colaIncompleta(cola); Txt sale = cola.substr(0, cola.size() - q); cola.erase(0, sale.size()); if (!pensando) todo += sale, n++, dicho.push_back(i); else np++; if (!sale.empty()) al(sale, pensando); sumar(&i, 1); velocidad = (n + np) / std::max(1e-3, ahora() - t0);
  } return todo;
}
Json Mente::llenar(const Pregunta& P, float temp, const std::function<void(const Json&)>& al) {
  parar = false; vector<int> cortes; auto ids = arma(P.turnos, false, cortes); if (!cortes.empty()) cortes.resize(1); entrar(ids, cortes, nullptr); Txt out, pend; const int F = c.c.comunes;
  [[maybe_unused]] auto pon = [&](const Txt& s) { out += s; pend += s; }; auto lee = [&] { if (pend.empty()) return; auto v = c.letras.partir(pend, false); pend.clear(); sumar(v.data(), (int)v.size()); }; auto mejor = [&](uint8_t m) { float b = -1e9f; for (int i = 26; i < F; i++) if (clase[i] & m) b = std::max(b, lg[i]); return b; }; auto avisa = [&] { if (al) al(Json::leer(out)); };
  auto sortea = [&](const vector<std::pair<float, int>>& o) { float mx = -1e9f; for (auto& x : o) mx = std::max(mx, x.first); if (temp <= 0) { for (auto& x : o) if (x.first == mx) return x.second; } double s = 0; for (auto& x : o) s += std::exp((x.first - mx) / std::max(0.05f, temp)); double r = az() * s; for (auto& x : o) { r -= std::exp((x.first - mx) / std::max(0.05f, temp)); if (r <= 0) return x.second; } return o.back().second; };
  // ¿Sigue la lista o se acaba? Se le pregunta con los signos tal como ella los escribiría, que suelen ir pegados («"},{"»).
  auto decide = [&](char si, char no) {
    size_t k = pend.size(); while (k && strchr("\"}]:[{ ", pend[k - 1])) k--; Txt T; for (char q : pend.substr(k)) if (q != ' ') T += q; pend.erase(k); if (dentro.empty() || !pend.empty()) lee(); bool texto = si == '"';
    for (;;) {
      int b = -1; Txt bs; for (int i = 26; i < F; i++) { if (b >= 0 && lg[i] <= lg[b]) continue; auto w = c.letras.trozo(i); size_t e = 0; while (e < w.size() && w[e] == ' ') e++; w.remove_prefix(e); if (w.empty() || !strchr("\",}]:[{", w[0])) continue; Txt s; for (char q : w) if (q != ' ') s += q; if (s.size() <= T.size() ? T.compare(0, s.size(), s) == 0 : s.compare(0, T.size(), T) == 0 && (s[T.size()] == si || s[T.size()] == no || (texto && s[T.size()] == '{'))) b = i, bs = s; }
      if (b < 0) { pend += T; return false; } if (bs.size() > T.size()) { pend += T; return bs[T.size()] != no; } T.erase(0, bs.size()); sumar(&b, 1);
    }
  };
  std::function<void(const Esq&)> va = [&](const Esq& e) {
    if (parar || c.posicion > c.limite - 64) { if (e.t == Esq::Texto || e.t == Esq::Uno) pon("\"\""); else if (e.t == Esq::Num) pon("0"); else if (e.t == Esq::Lista) pon("[]"); else pon("{}"); return; }
    if (e.t == Esq::Obj) { for (size_t i = 0; i < e.campos.size(); i++) { pon((i ? ", \"" : "{\"") + e.campos[i].first + "\": "); va(e.campos[i].second); avisa(); } pon("}"); }
    else if (e.t == Esq::Uno) {
      pon("\""); lee(); vector<std::pair<vector<int>, int>> v; for (int i = 0; i < (int)e.op.size(); i++) v.push_back({c.letras.partir(e.op[i]), i}); size_t k = 0; for (;;) { if (v.size() == 1) { Txt q; for (size_t i = k; i < v[0].first.size(); i++) q += c.letras.trozo(v[0].first[i]); pon(q + "\""); return; } vector<std::pair<float, int>> o; bool cab = false; for (auto& x : v) { if (x.first.size() == k) { o.push_back({mejor(COMILLA), -1}); cab = true; } else { bool ya = false; for (auto& y : o) ya |= y.second == x.first[k]; if (!ya) o.push_back({lg[x.first[k]], x.first[k]}); } } (void)cab; int s = o.size() == 1 ? o[0].second : sortea(o); if (s < 0) { pon("\""); return; } std::erase_if(v, [&](auto& x) { return x.first.size() <= k || x.first[k] != s; }); out += c.letras.trozo(s); if (v.size() > 1) sumar(&s, 1); else pend += c.letras.trozo(s); k++; }
    } else if (e.t == Esq::Num) {
      lee(); int ent = 0, dec = -1; for (int k = 0; k < 6; k++) { float d = -1e9f, p = -1e9f; int di = -1, pi = -1; for (int i = 26; i < F; i++) if (clase[i] & DIGITO) { if (lg[i] > d) d = lg[i], di = i; } else if (clase[i] & PUNTO) { if (lg[i] > p) p = lg[i], pi = i; } float f = std::max(mejor(COMA), std::max(mejor(LLAVE), mejor(CORCH))); bool pd = dec < 0 ? ent < 2 : dec < e.dec, pp = ent && dec < 0 && e.dec > 0, pf = ent && dec != 0; if (!pd) d = -1e9f; if (!pp) p = -1e9f; if (!pf) f = -1e9f; if (f >= d && f >= p) break; int s = d >= p ? di : pi; if (s == pi) dec = 0; else if (dec >= 0) dec++; else ent++; out += c.letras.trozo(s); sumar(&s, 1); } if (dec == 0) out += "0", pend += "0";
    } else if (e.t == Esq::Texto) {
      pon("\""); lee(); int n = 0; Txt hecho; for (int k = 0; k < e.ma / 2 + 4; k++) { for (int i = 0; i < F; i++) if (clase[i] & MALO) lg[i] = -1e9f; if (hecho.empty()) for (int i = 26; i < F; i++) if (clase[i] & COMILLA) lg[i] = -1e9f; vector<int> nada; Gusto g; g.temp = temp; int i = elegir(nada, g); Txt s(c.letras.trozo(i)); size_t q = s.find('"'); if (q != Txt::npos) { s = s.substr(0, q); out += s; pend += s; break; } n += (int)aLetras(s).size(); if (n > e.ma) { size_t b = out.rfind(' '); if (b != Txt::npos && b > out.size() - hecho.size()) out.erase(b); break; } hecho += s; out += s; sumar(&i, 1); if (al && k % 3 == 2) avisa(); } pon("\"");
    } else {
      pon("["); for (int n = 0; n < e.ma; n++) { if (n >= e.mi && !decide(n ? ',' : e.campos[0].second.t == Esq::Texto ? '"' : '{', ']')) break; if (n) pon(", "); va(e.campos[0].second); avisa(); if (parar) break; } pon("]");
    }
  }; va(P.forma); return Json::leer(out);
}
Txt instrucciones(const Txt& persona, const vector<Txt>& mem, const Txt& fecha) {
  Txt s = "Eres Milisav IA, un asistente muy capaz que funciona por completo dentro del computador de la persona, sin internet. Hoy es " + fecha + ".\n"
    "Responde en el idioma en que te escriben; por defecto, en español claro y natural, como lo haría una persona amable que sabe del tema. Ve al grano y no agregues secciones de relleno ni expliques tu propia respuesta. Usa listas o tablas solo cuando ayuden. Escribe código solo si te lo piden.\n"
    "Si hay que calcular o razonar, primero haz las cuentas paso a paso y da el resultado al final. Si el mensaje trae un cálculo exacto, úsalo tal cual.\n"
    "Si no estás seguro de un dato, dilo con franqueza: nunca inventes nombres, fechas ni cifras. No tienes internet ni datos en tiempo real.\n"
    "Esta aplicación también hace videojuegos y modelos 3D: si te los piden, di que escriban, por ejemplo, «hazme un juego de…» o «haz un modelo 3D de…».";
  if (!recortar(persona).empty()) s += "\n\nInstrucciones de la persona (síguelas siempre):\n" + recortar(persona); if (!mem.empty()) { s += "\n\nLo que sabes de la persona por conversaciones anteriores (úsalo cuando ayude, sin repetirlo en cada respuesta):"; for (auto& m : mem) s += "\n- " + m; } return s;
}

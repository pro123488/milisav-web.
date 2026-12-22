// Las reglas de los seis tipos de juego y el jugador automático. No dibuja nada.
#include "juegos.h"
#include <algorithm>
static const double PI = 3.14159265358979323846;
double giraHacia(double a, double b, double k) { double d = std::fmod(b - a, 2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; }
double tamGrande(const Txt& m) { static const std::map<Txt, double> g = {{"edificio", 1.5}, {"edificio2", 1.5}, {"torre", 0.75}, {"roca", 0.75}, {"rocalava", 0.8}, {"cristal", 0.6}, {"paleta", 0.35}, {"cupcake", 0.8}, {"coral", 0.6}, {"lapida", 0.5}, {"planeta", 1}, {"pino", 0.4}, {"arbol", 0.4}}; auto i = g.find(m); return i == g.end() ? 0.45 : i->second; }
struct Usado { double x, z, r; };
template <class L> static bool lejos(const L& l, double x, double z, double m) { for (auto& o : l) if (!(hip(o.x - x, o.z - z) > m + o.r)) return false; return true; }
static bool lejosP(const vector<Premio>& l, double x, double z, double m) { for (auto& o : l) if (!(hip(o.x - x, o.z - z) > m)) return false; return true; }
static bool lejosC(const vector<Solido>& l, double r, double x, double z, double m) { for (auto& o : l) if (!(hip(o.x - x, o.z - z) > m + r)) return false; return true; }

Sim::Sim(const Guion& g) : s(g), r(g.semilla) {
  vidas = s.vidas; vel = 5 + s.velocidad * 0.65; vs = 9.6 + s.salto * 0.45; D = s.dificultad; p.escudo = s.poder == "escudo" ? 1 : 0; crear();
}
void Sim::e(const char* t, const Enemigo* o) { ev.push_back({t, o ? o->x : p.x, (o ? o->y : p.y) + 0.6, o ? o->z : p.z}); }
void Sim::fin(bool g, const Txt& m) { if (estado) return; estado = g ? 1 : 2; msg = m; if (g) puntos += vidas * 100; e(g ? "gana" : "pierde"); }
bool Sim::danar(double dx, double dz) {
  if (p.inv > 0 || estado) return false; if (s.poder == "escudo" && p.escudo >= 1) { p.escudo = 0; p.inv = 1; e("escudo"); return false; }
  vidas--; p.inv = 1.7; double l = hip(dx, dz); if (!l) l = 1; p.vx = dx / l * 9; p.vz = dz / l * 9; e("golpe"); if (vidas <= 0) fin(false); return true;
}
void Sim::andar(const Entrada& i) {
  double l = std::max(1.0, hip(i.x, i.y)), q = vel * (p.turbo > 0 ? 1.55 : 1), tx = i.x / l * q, tz = -i.y / l * q, k = std::min(1.0, (p.suelo ? 14 : 7) * DT); p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; if (hip(p.vx, p.vz) > 0.6) p.ry = giraHacia(p.ry, std::atan2(p.vx, p.vz), 0.22);
}
void Sim::saltar(const Entrada& i) {
  if (i.salto && p.soltado) p.espera = 0.13; else if (p.espera > 0) p.espera -= DT; if (!i.salto) { if (!p.soltado && p.vy > 3 && !p.rebote) p.vy *= 0.55; p.soltado = true; } else p.soltado = false;
  if (p.suelo) { p.coyote = 0.1; p.saltos = 0; p.rebote = false; } else if (p.coyote > 0) p.coyote -= DT;
  if (p.espera > 0 && (p.coyote > 0 || (s.poder == "doble_salto" && p.saltos < 1))) { if (p.coyote <= 0) { p.saltos++; e("salto2"); } else e("salto"); p.vy = vs; p.suelo = false; p.coyote = 0; p.espera = 0; p.sobre = nullptr; p.rebote = false; }
}
void Sim::fisica(double piso) {
  double antes = p.y; if (p.sobre) { p.x += p.sobre->dx; p.y = p.sobre->y; } p.x += p.vx * DT; p.z += p.vz * DT; p.vy = std::max(-24.0, p.vy - G * DT); p.y += p.vy * DT; p.suelo = false; p.sobre = nullptr;
  for (auto& o : solidos) {
    if (o.fuera) continue; double ax = o.w / 2 + p.r * 0.55, az = o.d / 2 + p.r * 0.55, dx = p.x - o.x, dz = p.z - o.z; if (std::fabs(dx) > ax || std::fabs(dz) > az) continue;
    if (p.vy <= 0 && antes >= o.y - 0.35 && p.y <= o.y + 0.001) { p.y = o.y; p.vy = 0; p.suelo = true; p.sobre = &o; if (o.tipo == 2 && !o.t0) o.t0 = t; }
    else if (p.y < o.y - 0.3 && p.y + p.h > o.y - o.h) { if (p.vy > 0 && p.y + p.h * 0.6 < o.y - o.h) p.vy = 0; else if (ax - std::fabs(dx) < az - std::fabs(dz)) { p.x = o.x + signo(dx ? dx : 1) * ax; p.vx = 0; } else { p.z = o.z + signo(dz ? dz : 1) * az; p.vz = 0; } }
  }
  for (auto& c : cil) { if (p.y > c.h) continue; double dx = p.x - c.x, dz = p.z - c.z, d = hip(dx, dz), m = c.r + p.r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
  if (p.y <= piso) { p.y = piso; p.vy = 0; p.suelo = true; }
}
void Sim::moverSolidos() {
  for (auto& o : solidos) { if (o.tipo == 1) { double x = o.x0 + std::sin(t * o.w1 + o.f1) * o.amp; o.dx = x - o.x; o.x = x; } if (o.t0) { double q = t - o.t0; if (q > 0.75) { o.vy -= G * 0.6 * DT; o.y += o.vy * DT; if (q > 2) o.fuera = true; } if (q > 5) { o.t0 = 0; o.fuera = false; o.vy = 0; o.y = o.y0; } } }
}
void Sim::pegar(Enemigo& o, double n) { if (o.inv > 0 || o.muerto) return; o.vida -= n; o.dolor = t; if (o.jefe && n > 1) o.inv = 1.1; if (o.vida <= 0) { o.muerto = true; puntos += o.jefe ? 500 : 50; e(o.jefe ? "granmuerte" : "mata", &o); if (o.jefe) jefe = nullptr; } else e("impacto", &o); }
Enemigo& Sim::nuevo(double x, double z, double y, Zona zo) { auto o = std::make_unique<Enemigo>(); o->id = (int)enem.size() + 1; o->x = x; o->y = o->y0 = y; o->z = z; o->ry = PI * 2 * r(); o->v = 1.9 + D * 0.32; o->vista = 9 + D; o->modo = s.conducta; o->zona = zo; o->eje = r() < 0.5; o->prox = 0.6 + r() * 2; o->nace = t; enem.push_back(std::move(o)); return *enem.back(); }
void Sim::nuevoJefe(double x, double z, double y, Zona zo) { double v = 9 + D * 3; Enemigo& o = nuevo(x, z, y, zo); o.jefe = true; o.r = 1.25; o.h = 2.7; o.vida = o.max = v; o.v = 2.3 + D * 0.25; o.vista = 40; o.modo = s.conducta == "patrulla" ? "persigue" : s.conducta; jefe = &o; aviso = "¡Llegó el jefe!"; tAviso = t; e("jefe", jefe); }
void Sim::moverEnemigo(Enemigo& o) {
  double dx = p.x - o.x, dz = p.z - o.z, d = hip(dx, dz), v = o.v, vx = 0, vz = 0; if (!d) d = 1; o.t += DT; if (o.inv > 0) o.inv -= DT; bool cerca = d < o.vista && std::fabs(p.y - o.y) < 3.5;
  if (o.modo == "persigue") { if (cerca) vx = dx / d * v, vz = dz / d * v; else goto patrulla; }
  else if (o.modo == "salta") { if (o.y <= o.y0 + 0.01) { o.vy = 0; if (o.t > o.prox) { o.vy = 8.4; o.prox = o.t + 1.1 + (o.id % 5) * 0.14; double a = cerca ? std::atan2(dx, dz) : o.id * 1.7 + o.t; o.hx = std::sin(a) * v * 1.35; o.hz = std::cos(a) * v * 1.35; } else o.hx = o.hz = 0; } o.vy -= G * DT; o.y = std::max(o.y0, o.y + o.vy * DT); vx = o.hx; vz = o.hz; }
  else if (o.modo == "dispara") {
    if (cerca && o.t > o.prox) { o.prox = o.t + 3.1 - D * 0.22; int n = o.jefe ? 3 + 2 * (D / 2) : 1; for (int k = 0; k < n; k++) { double a = std::atan2(dx, dz) + (k - (n - 1) / 2.0) * 0.32; balas.push_back({o.x, o.y + o.h * 0.55, o.z, std::sin(a) * (5 + D * 0.5), 0, std::cos(a) * (5 + D * 0.5), 3.4, true}); } e("tiroE", &o); }
    if (cerca) o.ry = giraHacia(o.ry, std::atan2(dx, dz), 0.12); if (cerca && d > (o.jefe ? 5 : 8)) { double k = o.jefe ? 0.5 : 0.8; vx = dx / d * v * k; vz = dz / d * v * k; }
  } else { patrulla: double m = o.eje ? o.zona.d : o.zona.w, c = o.eje ? o.zona.z : o.zona.x, n = c + std::sin(o.t * v / std::max(1.0, m) * 1.9 + o.id) * m / 2, q = acota((n - (o.eje ? o.z : o.x)) / DT, -v * 1.6, v * 1.6); (o.eje ? vz : vx) = q; }
  o.x = acota(o.x + vx * DT, o.zona.x - o.zona.w / 2, o.zona.x + o.zona.w / 2); o.z = acota(o.z + vz * DT, o.zona.z - o.zona.d / 2, o.zona.z + o.zona.d / 2); o.mov = hip(vx, vz); if (o.mov > 0.3) o.ry = giraHacia(o.ry, std::atan2(vx, vz), 0.15);
  for (auto& c : cil) { double ax = o.x - c.x, az = o.z - c.z, q = hip(ax, az), m = c.r + o.r; if (q < m && q > 1e-4) { o.x = c.x + ax / q * m; o.z = c.z + az / q * m; } }
  double y = p.y - o.y;                                         // caerle encima lo vence; de lado, te golpea
  if (d < o.r + p.r && y < o.h && y > -p.h * 0.85) { if (p.vy < 1 && y > o.h * 0.42) { bool j = o.jefe; pegar(o, j ? o.max / 3 : 9); p.vy = 9.2; p.rebote = true; p.suelo = false; p.saltos = 0; if (j) { p.vx = dx / d * 8; p.vz = dz / d * 8; p.inv = std::max(p.inv, 0.7); } } else if (!(o.inv > 0) && y <= o.h * 0.42) danar(dx, dz); }
}
void Sim::disparar(bool acc, double alcance, double cad, bool frente) {
  if (!acc || p.fuego > 0) return; p.fuego = cad; Enemigo* m = nullptr; double dm = alcance; if (!frente) for (auto& o : enem) if (!o->muerto) { double d = hip(o->x - p.x, o->z - p.z); if (d < dm) dm = d, m = o.get(); }
  double a = frente ? PI : m ? std::atan2(m->x - p.x, m->z - p.z) : p.ry; if (m) p.ry = giraHacia(p.ry, a, 0.7); double vy = m ? acota((m->y + m->h * 0.5 - p.y - 0.8) / std::max(0.15, dm / 20), -9, 9) : 0; balas.push_back({p.x + std::sin(a) * 0.5, p.y + 0.8, p.z + std::cos(a) * 0.5, std::sin(a) * 20, vy, std::cos(a) * 20, frente ? 1.7 : 0.95, false}); e("tiro");
}
void Sim::moverBalas() {
  for (size_t i = 0; i < balas.size(); i++) {
    Bala& b = balas[i]; b.t -= DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; if (b.mala) { if (hip(b.x - p.x, b.z - p.z) < 0.55 && b.y > p.y - 0.2 && b.y < p.y + p.h) { b.t = 0; danar(b.vx, b.vz); } }
    else for (auto& o : enem) if (!o->muerto && hip(b.x - o->x, b.z - o->z) < o->r + 0.3 && b.y > o->y - 0.3 && b.y < o->y + o->h + 0.4) { b.t = 0; pegar(*o, 1); break; }
    if (b.t > 0) for (auto& c : cil) if (b.y < c.h && hip(b.x - c.x, b.z - c.z) < c.r) b.t = 0;
  }
  std::erase_if(balas, [](auto& b) { return !(b.t > 0); }); std::erase_if(enem, [](auto& o) { return o->muerto; });
}
void Sim::recoger() {
  double im = s.poder == "iman" ? 5.5 : 0;
  for (size_t i = 0; i < coins.size(); i++) {
    Premio& c = coins[i]; if (c.ya) continue; double dx = p.x - c.x, dy = p.y + 0.7 - c.y, dz = p.z - c.z, d = std::sqrt(dx * dx + dy * dy + dz * dz); if (im && d < im && d > 0) { double v = 11 * DT / d; c.x += dx * v; c.y += dy * v; c.z += dz * v; }
    if (hip(dx, dz) < 0.95 && std::fabs(dy) < 1.25) { c.ya = true; premios++; puntos += 10; ev.push_back({"premio", c.x, c.y + 0.6, c.z}); if (s.tipo == ARENA && c.vida) { vidas = std::min(9, vidas + 1); e("vida"); } if (s.tipo == CARRERA) { p.turbo = std::max(p.turbo, 0.75); bool todas = true; for (auto& q : coins) todas &= q.ya; if (todas) for (auto& q : coins) q.ya = false; } }
  }
}

/* ==================== Crear cada nivel ==================== */
void Sim::crear() {
  vector<Txt> M; for (auto& v : datos()["mundos"][s.mundo]["deco"].l) M.push_back(v.txt()); const int nM = (int)M.size(); auto azarM = [&] { return M[(int)(r() * nM)]; };
  if (s.tipo == EXPLORAR) {
    R = 22 + std::min(10.0, s.premios * 0.4); vector<Usado> us = {{0, 0, 3}};
    for (int k = 0, n = 0; k < 400 && n < 34; k++) {
      double a = r() * 6.283, d = std::sqrt(r()) * (R - 2), x = std::sin(a) * d, z = std::cos(a) * d; if (!lejos(us, x, z, 3)) continue;
      if (n % 6 == 0) { Solido b; b.w = rnd(2.8, 4); b.x = x; b.z = z; b.y = rnd(0.95, 1.35); b.h = 3; b.d = rnd(2.8, 4); b.y0 = 1; solidos.push_back(b); us.push_back({x, z, b.w * 0.7}); }
      else { Txt m = M[n % nM]; double ee = rnd(0.85, 1.25), q = m == "flor" || m == "alga" ? 0 : tamGrande(m) * ee; double ry = r() * 6.283; deco.push_back({m, x, 0, z, ee, ry}); if (q) cil.push_back({x, z, q}); us.push_back({x, z, q + 0.4}); } n++;
    }
    for (int k = 0, n = 0; k < 900 && n < s.premios; k++) { const Solido* c = n < (int)solidos.size() && k < 40 ? &solidos[n] : nullptr; double a = r() * 6.283, d = 4 + std::sqrt(r()) * (R - 6), x = c ? c->x : std::sin(a) * d, z = c ? c->z : std::cos(a) * d; if (!c && (!lejos(us, x, z, 0.8) || !lejosP(coins, x, z, 2.4))) continue; coins.push_back({x, (c ? c->y : 0) + 0.9, z}); n++; }
    for (int k = 0, n = 0; k < 500 && n < s.enemigos; k++) { double a = r() * 6.283, d = rnd(9, R - 2), x = std::sin(a) * d, z = std::cos(a) * d; if (!lejos(cil, x, z, 1) || !lejosC(solidos, 2.4, x, z, 1)) continue; bool pa = s.conducta == "patrulla"; nuevo(x, z, 0, pa ? Zona{x, z, 7, 7} : Zona{0, 0, 2 * R, 2 * R}); n++; }
    total = (int)coins.size();
  } else if (s.tipo == PLATAFORMAS) {
    double alc = vel * 2 * vs / G, alto = vs * vs / 2 / G, k = 0.34 + D * 0.05; int n = 13 + D * 4; solidos.reserve(n + 2); Solido a; a.w = a.d = 6; a.h = 1.4; a.punto = true; solidos.push_back(a); vector<int> con; for (int i = 0; i < s.enemigos; i++) con.push_back(2 + (int)std::floor((i + 0.5) * (n - 3) / std::max(1, s.enemigos) + 0.5));
    for (int i = 1; i <= n; i++) {
      bool f = i == n, cp = i % 6 == 0, malo = std::find(con.begin(), con.end(), i) != con.end() && !f && !cp; double u = r(); int tp = f || cp || malo || i < 3 ? 0 : u < 0.1 + D * 0.045 ? 1 : u < 0.1 + D * 0.09 ? 2 : 0; Solido b; b.tipo = tp;
      b.w = f ? (s.jefe ? 12 : 7) : malo ? 5.4 : cp ? 5 : rnd(2.9, 4.4) - D * 0.12; b.d = f ? (s.jefe ? 12 : 7) : malo ? 4 : cp ? 4.4 : rnd(2.8, 4) - D * 0.1; double g = rnd(1.7, std::max(2.0, alc * k)) * (tp == 1 || a.tipo == 1 ? 0.72 : 1), dy = rnd(-0.9, std::min(1.25, alto * 0.5)) * (f ? 0.3 : 1); b.x = b.x0 = acota(a.x0, -40, 40) + rnd(-1, 1) * std::min(2.5, (a.w + b.w) * 0.36);
      b.y = b.y0 = a.y0 + dy; b.z = a.z - a.d / 2 - g - b.d / 2; b.h = f ? 2 : 1.1 + r() * 0.6; b.punto = cp || f; b.amp = 1.5 + r() * 0.7; b.w1 = 0.9 + D * 0.09; b.f1 = r() * 6.28; b.i = i; solidos.push_back(b);
      if (malo) { Enemigo& o = nuevo(b.x, b.z, b.y, {b.x, b.z, b.w - 0.9, b.d - 0.9}); o.v = 1.5 + D * 0.22; o.eje = false; } a = b;
    }
    fin1 = &solidos.back(); pmeta = {a.x, a.y, a.z - a.d / 2 + 1.4}; meta = true; int nP = (int)solidos.size() - 2; for (int i = 0; i < s.premios; i++) { Solido& q = solidos[1 + (int)((i + 0.5) * nP / s.premios)]; bool m = i % 2; Premio c; c.x = q.x + (m ? 0 : rnd(-0.8, 0.8)); c.y = q.y + (m ? 1.9 : 0.9); c.z = m ? q.z + q.d / 2 + 0.7 : q.z; c.pega = q.tipo == 1 && !m ? &q : nullptr; coins.push_back(c); }
    p.cp = &solidos[0]; minY = 1e9; for (auto& q : solidos) minY = std::min(minY, q.y); total = s.premios;
    for (auto& q : solidos) if (q.w > 4.8 && q.i != n) for (int l : {-1, 1}) if (r() < 0.6) { Txt m = azarM(); double ry = r() * 6; deco.push_back({m, q.x + l * (q.w / 2 - 0.45), q.y, q.z - q.d / 2 + 0.5, 0.55, ry}); }
    for (int i = 0; i < 16; i++) { double z = r() * a.z; int l = i % 2 ? 1 : -1; double x = l * rnd(13, 28) + a.x * z / a.z, y = rnd(-7, 3) + a.y * z / a.z, ee = rnd(1.2, 2.8), ry = r() * 6; deco.push_back({"isla", x, y, z, ee, ry}); }
  } else if (s.tipo == CORREDOR) {
    v0 = 8.6 + s.velocidad * 0.85; double ps = std::max(9.5, 15.5 - D * 1.1); int n = 26 + D * 4, libre = 1; largo = 24 + n * ps + 18; vector<double> fz;
    for (int i = 0; i < n; i++) {
      double z = -24 - i * ps, u = r(); int c[3] = {}; libre = (int)acota(libre + (int)(r() * 3) - 1, 0, 2); for (int q = 0; q < 3; q++) if (q != libre && r() < 0.42 + D * 0.08) c[q] = r() < 0.45 ? 1 : 2; if (r() < 0.12 + D * 0.03) c[libre] = 1; if (u < 0.1 && i > 2) c[0] = c[1] = c[2] = 1; fz.push_back(z);
      for (int q = 0; q < 3; q++) if (c[q]) { obst.push_back({(q - 1) * 2.5, z, c[q] == 1 ? 0.95 : 2.4}); r(); } if (i * s.premios % n < s.premios) coins.push_back({(libre - 1) * 2.5, c[libre] == 1 ? 2.1 : 0.9, z + (c[libre] ? 0 : -ps * 0.4)});
    }
    for (int i = 0; i < s.enemigos; i++) { int k = 3 + (int)((i + 0.5) * (n - 4) / s.enemigos); double z = fz[k] - ps / 2; int c = (int)(r() * 3); Enemigo& o = nuevo((c - 1) * 2.5, z, 0, {(c - 1) * 2.5, z, 0, 99}); o.carril = c; o.viene = true; o.ry = 0; }
    pmeta = {0, 0, -largo}; meta = true; total = (int)coins.size(); for (double z = 6; z > -largo - 40; z -= 5.5) for (int l : {-1, 1}) { Txt m = azarM(); double x = l * rnd(7, 13), zz = z + rnd(-2, 2), ee = rnd(0.9, 1.5), ry = r() * 6; deco.push_back({m, x, 0, zz, ee, ry}); }
  } else if (s.tipo == ARENA) {
    R = 16; for (int k = 0, n = 0; k < 200 && n < 7; k++) { double a = r() * 6.283, d = rnd(5, R - 3), x = std::sin(a) * d, z = std::cos(a) * d; if (!lejos(cil, x, z, 4.5)) continue; Txt m = M[n % nM]; double ee = rnd(0.8, 1.05), ry = r() * 6; deco.push_back({m, x, 0, z, ee, ry}); cil.push_back({x, z, tamGrande(m) * ee}); n++; } sig = 1;
  } else if (s.tipo == NAVE) {
    olas = 4 + (int)std::ceil(D / 2.0); sig = 1.2; p.h = 1; p.r = 0.45; for (int i = 0; i < 40; i++) { Txt m = azarM(); double x = rnd(-32, 32), z = rnd(-70, 14), ee = rnd(1.4, 3), ry = r() * 6; deco.push_back({m, x, -11, z, ee, ry, true}); }
  } else {
    N = 180; double a1 = rnd(4, 8), a2 = rnd(2, 4.5), f1 = r() * 6.28, f2 = r() * 6.28; ancho = 8.4 - D * 0.25; for (int i = 0; i < N; i++) { double a = -(double)i / N * 6.2832, q = 38 + a1 * std::sin(2 * a + f1) + a2 * std::sin(3 * a + f2); pista.push_back({std::sin(a) * q, std::cos(a) * q}); }
    for (int i = 0; i < N; i++) { auto &a = pista[(i + N - 1) % N], &b2 = pista[(i + 1) % N]; double l = hip(b2.x - a.x, b2.z - a.z); pista[i].tx = (b2.x - a.x) / l; pista[i].tz = (b2.z - a.z) / l; }
    vmax = 14.5 + s.velocidad * 1.3; vueltas = D >= 4 ? 4 : 3; int n = (int)acota(s.enemigos, 3, 7); struct Sa { double x, z; int i; double s; Curva q; }; auto sale = [&](int k) { int i = N - 3 - k / 2 * 3; auto& q = pista[i % N]; double l = k % 2 ? 1.7 : -1.7; return Sa{q.x - q.tz * l, q.z + q.tx * l, i, l, q}; };
    for (int k = 0; k < n; k++) { Sa q = sale(k); double vt = vmax * (0.8 + D * 0.028 + r() * 0.055), f = r() * 6; Enemigo& o = nuevo(q.x, q.z, 0, {}); o.rival = true; o.u = q.i - N; o.lat = q.s; o.v = 0; o.vt = vt; o.ry = std::atan2(q.q.tx, q.q.tz); o.r = 0.85; o.h = 1; o.f = f; }
    Sa q = sale(n); p.x = q.x; p.z = q.z; p.ry = std::atan2(q.q.tx, q.q.tz); p.u = q.i - N; p.r = 0.85; p.h = 1; cuenta = 3; pos = n + 1; for (int k = 0; k < s.premios; k++) { auto& c = pista[(int)((k + 0.7) * N / s.premios) % N]; double l = rnd(-0.32, 0.32) * ancho; coins.push_back({c.x - c.tz * l, 0.75, c.z + c.tx * l}); }
    for (int k = 0; k < 90; k++) { double x = rnd(-66, 66), z = rnd(-66, 66); bool ok = true; for (auto& c : pista) if (!(hip(c.x - x, c.z - z) > ancho * 0.5 + 3.4)) { ok = false; break; } if (ok) { double ee = rnd(1, 1.7), ry = r() * 6; deco.push_back({M[k % nM], x, 0, z, ee, ry}); } }
  }
}

/* ==================== Un paso de cada juego ==================== */
void Sim::paso(const Entrada& i) {
  if (estado) return; t += DT; if (p.inv > 0) p.inv -= DT; if (p.fuego > 0) p.fuego -= DT; if (p.turbo > 0) p.turbo -= DT; if (p.enfria > 0) p.enfria -= DT;
  if (s.poder == "escudo" && p.escudo < 1) { p.escudo += DT / 9; if (p.escudo >= 1) p.escudo = 1, e("poder"); } if (s.poder == "turbo" && i.accion && p.turbo <= 0 && p.enfria <= 0 && !tieneTiro(s)) p.turbo = 1.6, p.enfria = 5, e("turbo");
  auto dentro = [&] { double d = hip(p.x, p.z); if (d > R) { p.x *= R / d; p.z *= R / d; } };
  switch (s.tipo) {
    case EXPLORAR: {
      andar(i); saltar(i); fisica(0); if (s.poder == "disparo") disparar(i.accion, 13, 0.32); dentro();
      for (size_t k = 0; k < enem.size(); k++) { Enemigo& o = *enem[k]; moverEnemigo(o); for (auto& c : solidos) { double ax = c.w / 2 + o.r, az = c.d / 2 + o.r, dx = o.x - c.x, dz = o.z - c.z; if (std::fabs(dx) < ax && std::fabs(dz) < az) { if (ax - std::fabs(dx) < az - std::fabs(dz)) o.x = c.x + signo(dx ? dx : 1) * ax; else o.z = c.z + signo(dz ? dz : 1) * az; } } }
      if (premios >= total && !listaS) { listaS = true; double m = -1; salida = {}; for (int k = 0; k < 8; k++) { double x = std::sin(k * 0.785) * (R - 4), z = std::cos(k * 0.785) * (R - 4), d = hip(x - p.x, z - p.z); if (lejos(cil, x, z, 2) && lejosC(solidos, 3, x, z, 1.5) && d > m) m = d, salida = {x, 0, z}; } if (s.jefe) nuevoJefe(salida.x, salida.z, 0, {0, 0, 2 * R, 2 * R}); else aviso = "¡Se abrió el portal!", tAviso = t; }
      if (listaS && !jefe && !meta) meta = true, pmeta = salida; if (meta && hip(p.x - pmeta.x, p.z - pmeta.z) < 1.3 && p.y < 2) fin(true); break;
    }
    case PLATAFORMAS: {
      moverSolidos(); for (auto& c : coins) if (c.pega && !c.ya) c.x += c.pega->dx; andar(i); saltar(i); fisica(-1e30); if (s.poder == "disparo") disparar(i.accion, 12, 0.34); for (size_t k = 0; k < enem.size(); k++) moverEnemigo(*enem[k]);
      if (p.sobre) { p.idx = int(p.sobre - solidos.data()); if (p.sobre->punto && p.sobre != p.cp && p.sobre->z < p.cp->z) { p.cp = p.sobre; e("punto"); puntos += 25; if (p.sobre != fin1) aviso = "Punto de control", tAviso = t; } if (p.sobre == fin1 && s.jefe && !yaJefe) { yaJefe = true; nuevoJefe(fin1->x, fin1->z - 3, fin1->y, {fin1->x, fin1->z, 9, 9}); } }
      double piso = std::min(solidos[p.idx].y0, solidos[std::min((int)solidos.size() - 1, p.idx + 1)].y0) - 8; if (p.y < piso) { vidas--; e("caida"); if (vidas <= 0) { fin(false); break; } p.x = p.cp->x; p.y = p.cp->y + 0.3; p.z = p.cp->z; p.vx = p.vy = p.vz = 0; p.inv = 1.5; p.sobre = nullptr; p.idx = int(p.cp - solidos.data()); }
      if ((!s.jefe || (yaJefe && !jefe)) && hip(p.x - pmeta.x, p.z - pmeta.z) < 1.4 && std::fabs(p.y - pmeta.y) < 2) fin(true); break;
    }
    case CORREDOR: {
      double pr = acota(-p.z / largo, 0, 1); if (std::fabs(i.x) > 0.5) { if (p.libre) { p.carril = (int)acota(p.carril + signo(i.x), 0, 2); p.libre = false; e("cambio"); } } else p.libre = true;
      p.vz = -(v0 * (1 + pr * 0.35) * (p.turbo > 0 ? 1.4 : 1) * (p.inv > 1.1 ? 0.55 : 1)); p.vx = ((p.carril - 1) * 2.5 - p.x) * 11; p.ry = PI - acota(p.vx * 0.05, -0.5, 0.5); saltar(i); fisica(0); if (s.poder == "disparo") disparar(i.accion, 22, 0.34);
      for (auto& o : obst) if (std::fabs(o.z - p.z) < 0.75 && std::fabs(o.x - p.x) < 1.15 && p.y < o.alto - 0.15 && !o.dio) o.dio = true, danar(0, 0);
      for (auto& q : enem) { Enemigo& o = *q; if (o.z < p.z - 34) continue; o.t += DT; o.mov = 3; o.z += (1.2 + D * 0.5) * DT; if (o.modo == "salta") o.y = std::fabs(std::sin(o.t * 3)) * 1.1; else if (o.modo == "persigue" && p.z - o.z > 9 && p.z - o.z < 20) o.x += ((p.carril - 1) * 2.5 - o.x) * 1.4 * DT; if (std::fabs(o.z - p.z) < 0.85 && std::fabs(o.x - p.x) < 1) { if (p.y > o.y + o.h * 0.42 && p.vy < 1) pegar(o, 9), p.vy = 9.2, p.rebote = true; else danar(0, 0); } if (o.z > p.z + 8) o.muerto = true; }
      if (p.z < pmeta.z) fin(true); break;
    }
    case ARENA: {
      andar(i); saltar(i); fisica(0); disparar(i.accion, 15, s.poder == "disparo" ? 0.17 : 0.27); dentro(); if (enem.empty() && !cola && sig <= 0) { if (ola >= olas) { fin(true); break; } sig = 1.6; }
      if (sig > 0) { sig -= DT; if (sig <= 0) { ola++; cola = (int)std::floor((3 + s.enemigos * 0.55) * (0.65 + ola * 0.35) + 0.5); cada = 0; aviso = ola == olas ? Txt("Última oleada") : fmt("Oleada %d de %d", ola, olas); tAviso = t; e("ola"); if (ola == olas && s.jefe) { cola = (cola + 1) / 2; nuevoJefe(0, -R + 2, 0, {0, 0, 2 * R, 2 * R}); } } }
      if (cola) { cada -= DT; if (cada <= 0) { cada = std::max(0.35, 1.05 - D * 0.12); double a; int k = 0; do a = r() * 6.283; while (hip(std::sin(a) * R - p.x, std::cos(a) * R - p.z) < 9 && k++ < 12); double v = D >= 4 ? 2 : 1; Enemigo& o = nuevo(std::sin(a) * R, std::cos(a) * R, 0, {0, 0, 2 * R, 2 * R}); o.modo = s.conducta == "patrulla" ? "persigue" : s.conducta; o.vista = 60; o.v = 1.8 + D * 0.42 + ola * 0.25; o.vida = o.max = v; cola--; } }
      for (size_t k = 0; k < enem.size(); k++) { Enemigo& o = *enem[k]; moverEnemigo(o); for (auto& q : enem) if (q.get() != &o) { double dx = o.x - q->x, dz = o.z - q->z, d = hip(dx, dz), m = o.r + q->r; if (d < m && d > 1e-4) { double f = (m - d) * 0.25 / d; o.x += dx * f; o.z += dz * f; } } } std::erase_if(coins, [&](auto& c) { return c.ya || t - c.t >= 12; });
      for (size_t k = 0; k < ev.size(); k++) if (ev[k].e == "mata" && !ev[k].visto) { ev[k].visto = true; if (r() < 0.12 + s.premios * 0.012) { Premio c; c.x = ev[k].x; c.y = 0.9; c.z = ev[k].z; c.t = t; c.vida = vidas < s.vidas && r() < 0.35; coins.push_back(c); } } break;
    }
    case NAVE: {
      double l = std::max(1.0, hip(i.x, i.y)), v = vel * 1.25 * (p.turbo > 0 ? 1.5 : 1); p.vx += (i.x / l * v - p.vx) * 0.16; p.vz += (-i.y / l * v - p.vz) * 0.16; p.x = acota(p.x + p.vx * DT, -8.5, 8.5); p.z = acota(p.z + p.vz * DT, -9, 4); p.ry = PI; p.rz = acota(p.vx * 0.06, -0.6, 0.6); disparar(i.accion || i.salto, 0, s.poder == "disparo" ? 0.13 : 0.2, true); for (auto& d : deco) { d.z += 9 * DT; if (d.z > 16) d.z -= 86; }
      if (enem.empty() && colaN.empty() && sig <= 0) { if (ola >= olas) { fin(true); break; } sig = 1; }
      if (sig > 0) { sig -= DT; if (sig <= 0) { ola++; int n = (int)std::floor(3 + s.enemigos * 0.45 + ola * 0.4 + 0.5), f = (int)(r() * 4); if (ola == olas && s.jefe) { nuevoJefe(0, -20, 0, {0, -12, 14, 4}); jefe->vida = jefe->max = 14 + D * 5; } else { aviso = fmt("Escuadrón %d de %d", ola, olas); tAviso = t; static const double ca[4] = {0.5, 0.42, 0.62, 0.36}; for (int k = 0; k < n; k++) { double az = rnd(-7, 7), xs[4] = {((double)k / std::max(1, n - 1) - 0.5) * 13, k % 2 ? 6. : -6., az, 0}; colaN.push_back({t + k * ca[f], f, k, xs[f]}); } } } }
      { vector<Cola> q; for (auto& c : colaN) { if (t < c.t) { q.push_back(c); continue; } double px = t + 1 + r() * 2; Enemigo& o = nuevo(c.x, -30, 0, {0, 0, 99, 99}); o.x0 = c.x; o.fila = c.f; o.k = c.k; o.h = 1; o.r = 0.6; o.ry = 0; o.prox = px; o.vida = D >= 4 ? 2 : 1; o.max = 2; } colaN.swap(q); }
      for (size_t k = 0; k < enem.size(); k++) {
        Enemigo& o = *enem[k]; o.t += DT; o.mov = 4; if (o.inv > 0) o.inv -= DT;
        if (o.jefe) { o.z += (-13 - o.z) * 0.02; o.x = std::sin(o.t * 0.8) * 6; if (o.t > o.prox) { o.prox = o.t + 1.9 - D * 0.14; for (int q = -2; q <= 2; q++) { double a = std::atan2(p.x - o.x, p.z - o.z) + q * 0.3; balas.push_back({o.x, 0.5, o.z, std::sin(a) * 7, 0, std::cos(a) * 7, 5, true}); } e("tiroE", &o); } }
        else { double w = 5 + D * 0.7; o.z += w * DT; o.x = o.x0 + (o.fila == 3 ? std::sin(o.z * 0.22) * 6.5 : o.fila == 1 ? -signo(o.x0) * std::max(0.0, (o.z + 24) * 0.42) : o.fila == 2 ? std::sin(o.z * 0.35 + o.k) * 1.6 : 0); if (o.fila == 1) o.x = acota(o.x, -8, 8); if (s.conducta == "persigue" && o.z > -16) o.x0 += acota(p.x - o.x, -1, 1) * 1.7 * DT;
          if (t > o.prox && o.z < p.z - 5) { o.prox = t + 4.2 - D * 0.4; if (s.conducta == "dispara" || r() < 0.12 + D * 0.07) { double a = std::atan2(p.x - o.x, p.z - o.z); balas.push_back({o.x, 0.5, o.z, std::sin(a) * 7.5, 0, std::cos(a) * 7.5 + 2, 5, true}); } } if (o.z > 9) o.muerto = true; }
        if (hip(o.x - p.x, o.z - p.z) < o.r + p.r) { bool j = o.jefe; danar(0, 0); if (!j) pegar(o, 9); }
      }
      int vivos = 0; for (auto& c : coins) vivos += !c.ya; if (t > pm && premios + vivos < s.premios) { pm = t + 2.4; coins.push_back({rnd(-7, 7), 0.7, -28}); } for (auto& c : coins) c.z += 5 * DT; std::erase_if(coins, [](auto& c) { return c.ya || c.z >= 8; }); break;
    }
    default: {
      if (cuenta > 0) { cuenta -= DT; if (cuenta <= 0) aviso = "¡Ya!", tAviso = t, e("ola"); break; } auto mod = [&](int k) { return ((k % N) + N) % N; }; double m = 1e9; int u = p.u; for (int d = -4; d <= 8; d++) { auto& q = pista[mod(p.u + d)]; double h = hip(q.x - p.x, q.z - p.z); if (h < m) m = h, u = p.u + d; } p.u = u; double d = m;
      p.fuera = d > ancho / 2 + 0.3; double tope = vmax * (p.fuera ? 0.5 : 1) * (p.turbo > 0 ? 1.32 : 1) * (i.y < -0.4 ? 0.35 : 1); p.v += (tope - p.v) * DT * (tope < p.v ? 2.6 : 0.95); p.ry -= i.x * 2.35 * std::min(1.0, p.v / 9) * DT; p.gx += (i.x - p.gx) * 0.12; p.rz = -p.gx * 0.09; p.x += std::sin(p.ry) * p.v * DT; p.z += std::cos(p.ry) * p.v * DT;
      if (d > ancho * 1.35) { auto& q = pista[mod(u)]; double k = (d - ancho * 1.35) / d; p.x += (q.x - p.x) * k; p.z += (q.z - p.z) * k; p.v *= 0.97; }
      for (auto& ep : enem) { Enemigo& o = *ep; o.t += DT; int fu = (int)std::floor(o.u); auto &q = pista[mod(fu)], &w = pista[mod(fu + 1)]; double f = o.u - fu, dif = p.u - o.u; o.v += (o.vt * (1 + acota(dif * 0.0016, -0.07, 0.07)) * (1 + std::sin(o.t * 0.6 + o.f) * 0.05) - o.v) * DT * 0.9; double lq = hip(w.x - q.x, w.z - q.z); o.u += o.v * DT / (lq ? lq : 1); double l = o.lat + std::sin(o.t * 0.5 + o.f) * 0.9; o.x = q.x + (w.x - q.x) * f - q.tz * l; o.z = q.z + (w.z - q.z) * f + q.tx * l; o.ry = giraHacia(o.ry, std::atan2(q.tx, q.tz), 0.15); o.mov = o.v; double dx = p.x - o.x, dz = p.z - o.z, g = hip(dx, dz); if (g < 1.6 && g > 1e-4) { p.x += dx / g * (1.6 - g); p.z += dz / g * (1.6 - g); if (p.inv <= 0) p.v *= 0.86, p.inv = 0.5, e("choque"); } if (o.u >= vueltas * N && !o.llego) o.llego = true, llegaron++; }
      pos = 1; for (auto& o : enem) pos += o->u > p.u; int v = (int)acota(std::floor((double)p.u / N) + 1, 1, vueltas); if (v > vuelta) { vuelta = v; aviso = v == vueltas ? Txt("Última vuelta") : fmt("Vuelta %d", v); tAviso = t; e("punto"); } if (p.u >= vueltas * N) { pos = 1 + llegaron; puntos += std::max(0, 600 - pos * 100); fin(pos == 1, pos == 1 ? "" : fmt("Llegaste en el puesto %d.", pos)); }
    }
  }
  moverBalas(); recoger();
}

/* ==================== El jugador automático ==================== */
static const Premio* masCerca(const Sim& S) { const Premio* m = nullptr; double d = 1e18; for (auto& c : S.coins) if (!c.ya) { double q = hip(c.x - S.p.x, c.z - S.p.z); if (q < d) d = q, m = &c; } return m; }
bool Sim::guia(double& x, double& z) const { if (s.tipo == EXPLORAR) { if (meta) return x = pmeta.x, z = pmeta.z, true; if (jefe) return x = jefe->x, z = jefe->z, true; if (auto* c = masCerca(*this)) return x = c->x, z = c->z, true; } return false; }
Entrada Sim::bot() {
  Entrada o; o.accion = true; double vx = 0, vz = 0;
  switch (s.tipo) {
    case EXPLORAR: {
      double mx, mz; if (!guia(mx, mz)) return o; bool esJ = !meta && jefe; double dx = mx - p.x, dz = mz - p.z, d = hip(dx, dz); if (!d) d = 1; o.plan = esJ ? "Le caigo encima al jefe" : meta ? "Voy al portal" : "Voy por el premio más cercano"; if (esJ && (jefe->inv > 0 || p.inv > 0)) dx = -dx, dz = -dz, o.plan = "Tomo distancia del jefe"; vx = dx / d; vz = dz / d;
      for (auto& q : enem) { double ex = q->x - p.x, ez = q->z - p.z, l = hip(ex, ez); if (!l) l = 1; if (l < (q->jefe ? 4.2 : 2.7) && !(q->inv > 0)) { if (p.suelo && l < (q->jefe ? 4 : 2.5)) o.salto = true, o.plan = "Salto sobre el enemigo"; if (!p.suelo) vx = ex / l * std::min(1.0, l), vz = ez / l * std::min(1.0, l), o.salto = p.vy > 0; } }
      for (auto& q : balas) if (q.mala && hip(q.x - p.x, q.z - p.z) < 2.6) { if (p.suelo) o.salto = true; vx += q.vz * 0.12; vz -= q.vx * 0.12; o.plan = "Esquivo un disparo"; }
      for (auto& c : cil) { double cx = c.x - p.x, cz = c.z - p.z, q = hip(cx, cz), al = (cx * vx + cz * vz) / (q ? q : 1); if (q < c.r + 1.7 && al > 0.55) { double l = cx * vz - cz * vx > 0 ? 1 : -1; vx += -cz / q * -l * 1.2; vz += cx / q * -l * 1.2; } }
      for (auto& c : solidos) if (p.y < c.y - 0.3 && std::fabs(c.x - p.x) < c.w / 2 + 1.2 && std::fabs(c.z - p.z) < c.d / 2 + 1.2 && (c.x - p.x) * vx + (c.z - p.z) * vz > 0 && p.suelo) o.salto = true; if (!p.suelo && p.vy > 0) o.salto = true;
      if (t - b.t > 1.2) { b.g = hip(p.x - b.x, p.z - b.z) < 1 ? t + 0.7 : 0; b.x = p.x; b.z = p.z; b.t = t; } if (b.g > t) { std::swap(vx, vz); vz = -vz; if (p.suelo) o.salto = true; } double l = std::max(1.0, hip(vx, vz)); o.x = vx / l; o.y = -vz / l; return o;
    }
    case PLATAFORMAS: {
      o.plan = "Avanzo a la siguiente plataforma"; Solido &A = solidos[p.idx], &B = solidos[std::min((int)solidos.size() - 1, p.idx + 1)]; auto ir = [&](double x, double z, double f = 1.2) { double dx = x - p.x, dz = z - p.z; o.x = acota(dx * f, -1, 1); o.y = acota(-dz * f, -1, 1); };
      if (&A == fin1) { if (jefe) { Enemigo& q = *jefe; double d = hip(q.x - p.x, q.z - p.z); if (q.inv > 0 || p.inv > 0.2) { ir(A.x + (p.x - q.x) * 2, A.z + (p.z - q.z) * 2); o.x = acota(o.x, -0.8, 0.8); if (std::fabs(p.x - A.x) > A.w / 2 - 1.4) o.x = -signo(p.x - A.x); if (std::fabs(p.z - A.z) > A.d / 2 - 1.4) o.y = signo(p.z - A.z); o.plan = "Tomo distancia del jefe"; } else { ir(q.x, q.z); o.salto = p.suelo ? d < 4 : p.vy > 0; o.plan = "Le caigo encima al jefe"; } } else ir(pmeta.x, pmeta.z), o.plan = "¡La meta!"; return o; }
      double bx = B.tipo == 1 ? B.x0 + std::sin((t + (p.suelo ? 0.62 : 0.12)) * B.w1 + B.f1) * B.amp : B.x, borde = A.z - A.d / 2;
      if (p.suelo) {
        Enemigo* q = nullptr; for (auto& k : enem) if (k->zona.z == A.z && std::fabs(k->z - p.z) < 3.4) { q = k.get(); break; } double tx = acota(bx, A.x - A.w / 2 + 0.35, A.x + A.w / 2 - 0.35); if (q && std::fabs(q->x - p.x) < 2.3 && q->z < p.z + 1) { ir(q->x, q->z); o.salto = hip(q->x - p.x, q->z - p.z) < 2.4; o.plan = "Salto sobre el enemigo"; return o; }
        bool li = std::fabs(bx - p.x) < B.w / 2 + 0.7 || std::fabs(tx - p.x) < 0.35; ir(tx, li ? borde - 1 : borde + 0.7, 1.5); if (li && std::fabs(bx - tx) > B.w / 2 + 2.2) ir(tx, borde + 0.6), o.plan = "Espero a que llegue la plataforma"; else if (p.z < borde + 0.42 + std::max(0.0, -p.vz) * 0.03) o.salto = true, o.plan = "¡Salto!"; if (A.tipo == 2) o.plan = "Rápido, que se cae";
      } else { Enemigo* q = nullptr; for (auto& k : enem) if (k->zona.z == B.z) { q = k.get(); break; } ir(q && std::fabs(q->x - bx) < 1.3 ? q->x : bx, B.z + B.d * 0.12, 1.3); double fa = p.z - (B.z + B.d / 2); o.salto = p.vy > 0 && (fa > 0.4 || p.y < B.y + 0.6); if (s.poder == "doble_salto" && p.vy < -2 && p.y < B.y + 0.7 && fa > 0.2 && p.saltos < 1) o.salto = p.soltado; o.plan = "Apunto al centro de la plataforma"; } return o;
    }
    case CORREDOR: {
      o.plan = "Carril libre"; double v = p.vz ? -p.vz : 10, mi = v * 1.35, mal[3] = {}, bajo[3] = {99, 99, 99}; for (auto& q : obst) { double d = p.z - q.z; if (d > -0.6 && d < mi) { int c = (int)std::lround(q.x / 2.5) + 1; mal[c] += q.alto > 1.5 ? 10 : 1; if (q.alto < 1.5) bajo[c] = std::min(bajo[c], d); } } for (auto& q : enem) { double d = p.z - q->z; if (d > -0.6 && d < mi) { int c = (int)acota(std::floor(q->x / 2.5 + 0.5) + 1, 0, 2); mal[c] += 2; bajo[c] = std::min(bajo[c], d); } }
      int c = p.carril, op = c; double me = 1e9; for (int k : {c, c - 1, c + 1, c - 2, c + 2}) if (k >= 0 && k < 3) { double q = mal[k] + std::abs(k - c) * 0.3; if (q < me) me = q, op = k; } if (op != c && mal[c] > mal[op]) o.x = p.libre ? signo(op - c) : 0, o.plan = "Cambio de carril"; if (bajo[c] < v * 0.3 && p.suelo) o.salto = true, o.plan = "Salto el obstáculo"; else if (!p.suelo && p.vy > 0) o.salto = true; return o;
    }
    case ARENA: {
      o.plan = "Disparo y mantengo distancia"; vx = -p.x * 0.05; vz = -p.z * 0.05; double c = 99; for (auto& q : enem) { double dx = p.x - q->x, dz = p.z - q->z, d = hip(dx, dz), Rr = q->jefe ? 9 : 6.5; if (!d) d = 1; c = std::min(c, d); if (d < Rr) { double f = (Rr - d) / Rr * (q->jefe ? 2.2 : 1.6); vx += dx / d * f + dz / d * f * 0.75; vz += dz / d * f - dx / d * f * 0.75; } }
      for (auto& q : balas) if (q.mala) { double dx = p.x - q.x, dz = p.z - q.z; if (hip(dx, dz) < 4) { double l = dx * q.vz - dz * q.vx > 0 ? 1 : -1; vx += q.vz * 0.16 * l; vz -= q.vx * 0.16 * l; o.plan = "Esquivo un disparo"; } } for (auto& q : cil) { double dx = p.x - q.x, dz = p.z - q.z, d = hip(dx, dz); if (d < q.r + 1.6 && d > 0) vx += dx / d, vz += dz / d; }
      const Premio* q = nullptr; for (auto& k : coins) if (!k.ya) { q = &k; break; } if (q && c > 4) { double dx = q->x - p.x, dz = q->z - p.z, d = hip(dx, dz); if (!d) d = 1; vx += dx / d * 0.7; vz += dz / d * 0.7; o.plan = "Aprovecho para recoger un premio"; } double Rr = hip(p.x, p.z); if (Rr > R - 3) vx -= p.x / Rr * 1.6, vz -= p.z / Rr * 1.6; if (c < 1.9 && p.suelo) o.salto = true, o.plan = "Salto para escapar"; double l = std::max(1.0, hip(vx, vz)); o.x = vx / l; o.y = -vz / l; return o;
    }
    case NAVE: {
      o.plan = "Apunto al más cercano"; Enemigo* q = nullptr; for (auto& k : enem) if (k->z < p.z - 1.5 && (!q || k->z > q->z || (k->z == q->z && std::fabs(k->x - p.x) < std::fabs(q->x - p.x)))) q = k.get(); vx = q ? acota((q->x - p.x) * 0.7, -1, 1) : -p.x * 0.2; vz = (2.5 - p.z) * 0.3; if (!q) for (auto& c : coins) if (!c.ya && std::fabs(c.z - p.z) < 6) { vx = acota(c.x - p.x, -1, 1); o.plan = "Recojo un premio"; break; }
      auto ev1 = [&](double bx, double bz, double bvx, double bvz, double m) { double tt = (p.z - bz) / std::max(1.0, bvz); if (tt > -0.1 && tt < 0.75) { double x = bx + bvx * tt - p.x; if (std::fabs(x) < m) { vx += (x > 0 ? -1 : 1) * (1 - tt) * 3 * (std::fabs(p.x) > 7.6 && signo(-x) == signo(p.x) ? -1 : 1); o.plan = "Esquivo"; } } }; for (auto& k : balas) if (k.mala) ev1(k.x, k.z, k.vx, k.vz, 1.15); for (auto& k : enem) if (!k->jefe) ev1(k->x, k->z, 0, 6, 1.5); double l = std::max(1.0, hip(vx, vz)); o.x = vx / l; o.y = -vz / l; return o;
    }
    default: {
      o.plan = "Busco la mejor línea"; o.y = 1; int k = 4 + (int)std::floor(p.v * 0.3 + 0.5); auto& q = pista[((p.u + k) % N + N) % N]; double tx = q.x, tz = q.z; for (auto& m : coins) if (!m.ya && hip(m.x - p.x, m.z - p.z) < 11 && (m.x - p.x) * std::sin(p.ry) + (m.z - p.z) * std::cos(p.ry) > 3) { tx = m.x; tz = m.z; o.plan = "Voy por el turbo"; break; }
      double a = std::atan2(tx - p.x, tz - p.z) - p.ry; while (a > PI) a -= 6.2832; while (a < -PI) a += 6.2832; o.x = acota(-a * 3, -1, 1); if (std::fabs(a) > 0.9) o.y = -1; return o;
    }
  }
}
Prueba probar(const Guion& g, int seg) { Sim S(g); for (int n = seg * 60; n-- && !S.estado;) S.paso(S.bot()), S.ev.clear(); return {S.estado == 1, (int)std::lround(S.t), S.vidas}; }
Guion ajustar(Guion s, const std::function<void(const Txt&)>& av, Prueba* pr, const std::atomic<bool>* parar) {
  Prueba r{}; for (int v = 0; v < 6; v++) {
    r = probar(s); if (parar && *parar) break; if (r.gano) { av(fmt("El jugador automático lo ganó en %d s", r.tiempo) + (s.tipo == CARRERA ? Txt() : fmt(" y le quedaron %d de %d vidas", r.vidas, s.vidas))); break; }
    if (v % 2 == 0) { s.enemigos = std::max(s.tipo == ARENA || s.tipo == NAVE || s.tipo == CARRERA ? 3 : 0, s.enemigos - 2); s.dificultad = std::max(1, s.dificultad - 1); av("Era demasiado difícil: bajo la dificultad y vuelvo a probar"); } else { s.semilla = s.semilla % 999000 + 101; s.vidas = std::min(9, s.vidas + 1); if (s.conducta == "dispara") s.conducta = "patrulla"; av("Rehago el nivel y vuelvo a probar"); }
  } if (pr) *pr = r; return s;
}

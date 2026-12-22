// El mismo dibujo que pincel.inc, hecho por la tarjeta gráfica.
#include "gl.h"
#include "vista.h"
namespace {
const char* VS = R"(#version 330 core
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec4 a0; layout(location=4) in vec4 a1; layout(location=5) in vec4 a2; layout(location=6) in vec4 t;
uniform mat4 vp, lp; out vec3 wp, wn; out vec4 col; out vec3 sp;
void main(){ vec4 P=vec4(p,1.); wp=vec3(dot(a0,P),dot(a1,P),dot(a2,P)); mat3 M=mat3(a0.x,a1.x,a2.x,a0.y,a1.y,a2.y,a0.z,a1.z,a2.z);
  wn=M*(n/max(vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2])),1e-6)); col=vec4(mix(c.rgb,t.rgb,t.a),c.a); vec4 q=lp*vec4(wp,1.); sp=q.xyz*.5+.5; gl_Position=vp*vec4(wp,1.); })";
const char* FS = R"(#version 330 core
in vec3 wp, wn; in vec4 col; in vec3 sp; out vec4 o; uniform vec3 sol, luz, cielo, suelo, niebla, ojo; uniform vec2 fr; uniform float sombra; uniform sampler2DShadow sm;
void main(){ vec3 N=normalize(wn), V=normalize(ojo-wp); float d=max(dot(N,sol),0.), s=1.;
  if(sombra>0. && d>0. && all(greaterThan(sp,vec3(0.))) && all(lessThan(sp,vec3(1.)))){ float b=.0012+.005*(1.-d), e=1./sombra; s=0.; for(int i=0;i<4;i++) s+=texture(sm,vec3(sp.xy+vec2((i&1)*2-1,(i&2)-1)*e*.7,sp.z-b)); s*=.25; }
  vec3 amb=mix(suelo,cielo,N.y*.5+.5), L=col.rgb*(amb+luz*d*s); L+=pow(max(dot(N,normalize(sol+V)),0.),40.)*.16*s*luz; L+=pow(1.-max(dot(N,V),0.),3.)*.22*cielo*(.35+col.rgb); L=mix(L,col.rgb*1.35+.08,col.a);
  L=mix(L,niebla,smoothstep(fr.x,fr.y,distance(ojo,wp))); L=L/(1.+max(max(L.r,L.g),L.b)*.18); o=vec4(pow(L,vec3(1./2.2)),1.); })";
const char* VSS = R"(#version 330 core
layout(location=0) in vec3 p; layout(location=3) in vec4 a0; layout(location=4) in vec4 a1; layout(location=5) in vec4 a2; uniform mat4 lp; void main(){ vec4 P=vec4(p,1.); gl_Position=lp*vec4(dot(a0,P),dot(a1,P),dot(a2,P),1.); })";
const char* FSS = "#version 330 core\nvoid main(){}";
const char* VSC = R"(#version 330 core
out vec2 q; void main(){ q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(q,.9999,1.); })";
const char* FSC = R"(#version 330 core
in vec2 q; out vec4 o; uniform vec3 F,S,U,alto,bajo,sol,luz; uniform vec2 a; uniform float est; float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){ vec3 d=normalize(F+S*q.x*a.x-U*q.y*a.y); float k=pow(clamp(d.y*1.35+.08,0.,1.),.62); vec3 c=mix(bajo,alto,k); float g=max(dot(d,sol),0.); c+=luz*(pow(g,900.)*3.+pow(g,24.)*.14);
  if(est>0.){ float r=h(floor(d*240.)); c+=step(.9975,r)*est*(.4+.6*fract(r*913.))*smoothstep(-.05,.25,d.y+est*.4); } o=vec4(pow(c/(1.+max(max(c.r,c.g),c.b)*.18),vec3(1./2.2)),1.); })";
constexpr int SM = 2048; constexpr GLenum FB = 0x8D40, RB = 0x8D41, T2 = 0x0DE1, AB = 0x8892, PB = 0x88EB;
struct M4 { float m[16]; }; M4 por4(const M4& a, const M4& b) { M4 o; for (int c = 0; c < 4; c++) for (int r = 0; r < 4; r++) { o.m[c * 4 + r] = 0; for (int k = 0; k < 4; k++) o.m[c * 4 + r] += a.m[k * 4 + r] * b.m[c * 4 + k]; } return o; }
struct PintorGL : Pintor {
  Gl g; GLuint P, PS, PC, vacio, tex, fs, fb, fr, rc, rd, tc, pbo; int W = 0, H = 0, ms = 4; struct Sub { GLuint vao, vbo, ibo; size_t cap = 0; vector<float> l; int n; }; std::unordered_map<uint32_t, Sub> mallas; Txt er;
  bool iniciar(Txt& e) {
    if (!g.abrir(3, 3, e)) return false; constexpr GLenum V = 0x8B31, F = 0x8B30; P = g.programa({{V, VS}, {F, FS}}, e); PS = P ? g.programa({{V, VSS}, {F, FSS}}, e) : 0; PC = PS ? g.programa({{V, VSC}, {F, FSC}}, e) : 0; if (!PC) return false; g.GenVertexArrays(1, &vacio); g.GenTextures(1, &tex); g.BindTexture(T2, tex); g.TexImage2D(T2, 0, 0x81A6, SM, SM, 0, 0x1902, 0x1405, nullptr); for (auto [k, v] : {std::pair<GLenum, GLint>{0x2801, 0x2601}, {0x2800, 0x2601}, {0x2802, 0x812F}, {0x2803, 0x812F}, {0x884C, 0x884E}, {0x884D, 0x0203}}) g.TexParameteri(T2, k, v);
    g.GenFramebuffers(1, &fs); g.BindFramebuffer(FB, fs); g.FramebufferTexture2D(FB, 0x8D00, T2, tex, 0); g.DrawBuffer(0); g.ReadBuffer(0); g.GenFramebuffers(1, &fb); g.GenFramebuffers(1, &fr); g.GenRenderbuffers(1, &rc); g.GenRenderbuffers(1, &rd); g.GenRenderbuffers(1, &tc); g.GenBuffers(1, &pbo); GLint mx = 0; g.GetIntegerv(0x8D57, &mx); ms = std::min(4, std::max(1, mx)); g.Enable(0x0B71); g.Enable(0x0B44); return g.GetError() == 0 || true;
  }
  bool medir(int w, int h) {
    if (w == W && h == H) return true; W = w; H = h; g.BindRenderbuffer(RB, rc); g.RenderbufferStorageMultisample(RB, ms, 0x8058, w, h); g.BindRenderbuffer(RB, rd); g.RenderbufferStorageMultisample(RB, ms, 0x81A6, w, h); g.BindRenderbuffer(RB, tc); g.RenderbufferStorageMultisample(RB, 0, 0x8058, w, h);
    g.BindFramebuffer(FB, fb); g.FramebufferRenderbuffer(FB, 0x8CE0, RB, rc); g.FramebufferRenderbuffer(FB, 0x8D00, RB, rd); bool ok = g.CheckFramebufferStatus(FB) == 0x8CD5; g.BindFramebuffer(FB, fr); g.FramebufferRenderbuffer(FB, 0x8CE0, RB, tc); ok = ok && g.CheckFramebufferStatus(FB) == 0x8CD5; g.BindBuffer(PB, pbo); g.BufferData(PB, (GLsizeiptr)w * h * 4, nullptr, 0x88E1); g.BindBuffer(PB, 0); return ok;
  }
  void olvidar() override { g.usar(); for (auto& [i, m] : mallas) g.DeleteVertexArrays(1, &m.vao), g.DeleteBuffers(1, &m.vbo), g.DeleteBuffers(1, &m.ibo); mallas.clear(); }
  Sub& sub(const Malla& m) { auto [it, nuevo] = mallas.try_emplace(m.id); Sub& s = it->second; if (!nuevo) return s; s.n = (int)(m.v.size() / FLOATS); g.GenVertexArrays(1, &s.vao); g.GenBuffers(1, &s.vbo); g.GenBuffers(1, &s.ibo); g.BindVertexArray(s.vao); g.BindBuffer(AB, s.vbo); g.BufferData(AB, m.v.size() * 4, m.v.data(), 0x88E4); int o = 0; for (int i = 0; i < 3; i++) { int n = i < 2 ? 3 : 4; g.EnableVertexAttribArray(i); g.VertexAttribPointer(i, n, 0x1406, 0, FLOATS * 4, (void*)(intptr_t)(o * 4)); o += n; } g.BindBuffer(AB, s.ibo); for (int i = 0; i < 4; i++) { g.EnableVertexAttribArray(3 + i); g.VertexAttribPointer(3 + i, 4, 0x1406, 0, 64, (void*)(intptr_t)(i * 16)); g.VertexAttribDivisor(3 + i, 1); } return s; }
  void dibujar(const Escena& e, uint32_t* px, int w, int h, int paso) override {
    g.usar(); if (!medir(w, h)) return; const Luces& A = *e.amb; Camara C(e, (double)w / h, SM); V3 sol = unidad(A.sol); vector<Sub*> uso; for (auto& c : e.cosas) { Sub& s = sub(*c.m); if (s.l.empty()) uso.push_back(&s); s.l.insert(s.l.end(), c.M, c.M + 16); static_assert(offsetof(Cosa, t) == offsetof(Cosa, M) + 48); }
    for (auto* s : uso) { g.BindBuffer(AB, s->ibo); if (s->l.size() > s->cap) s->cap = std::max<size_t>(64, s->l.size() * 3 / 2); g.BufferData(AB, s->cap * 4, nullptr, 0x88E0); g.BufferSubData(AB, 0, s->l.size() * 4, s->l.data()); }
    auto fila = [](V3 a, double d) { return std::array<float, 4>{(float)a.x, (float)a.y, (float)a.z, (float)d}; }; auto mat = [](std::array<float, 4> a, std::array<float, 4> b, std::array<float, 4> c, std::array<float, 4> d) { M4 o; for (int i = 0; i < 4; i++) o.m[i * 4] = a[i], o.m[i * 4 + 1] = b[i], o.m[i * 4 + 2] = c[i], o.m[i * 4 + 3] = d[i]; return o; };
    M4 v = mat(fila(C.s, -punto3(C.s, e.ojo)), fila(C.u, -punto3(C.u, e.ojo)), fila(C.f * -1, punto3(C.f, e.ojo)), {0, 0, 0, 1}); const float ce = 0.1f, le = 400; M4 pr = {{(float)(1 / C.ax), 0, 0, 0, 0, -(float)(1 / C.ay), 0, 0, 0, 0, (le + ce) / (ce - le), -1, 0, 0, 2 * le * ce / (ce - le), 0}}, vp = por4(pr, v); // boca abajo: así la foto sale derecha al leerla
    double R = C.R; M4 lp = mat(fila(C.lx * (1 / R), -C.cx / R), fila(C.ly * (1 / R), -C.cy / R), fila(C.lz * (-1 / 60.), C.cz / 60), {0, 0, 0, 1}); auto u = [&](GLuint p, const char* n) { return g.GetUniformLocation(p, n); }; auto u3 = [&](GLuint p, const char* n, V3 q) { float f[3] = {(float)q.x, (float)q.y, (float)q.z}; g.Uniform3fv(u(p, n), 1, f); }; auto todas = [&] { for (auto* s : uso) g.BindVertexArray(s->vao), g.DrawArraysInstanced(4, 0, s->n, (int)(s->l.size() / 16)); };
    if (sombra) { g.BindFramebuffer(FB, fs); g.Viewport(0, 0, SM, SM); g.FrontFace(0x0901); g.Clear(0x100); g.UseProgram(PS); g.UniformMatrix4fv(u(PS, "lp"), 1, 0, lp.m); todas(); }
    g.BindFramebuffer(FB, fb); g.Viewport(0, 0, w, h); g.FrontFace(0x0900); g.Clear(0x4100); g.UseProgram(P); g.UniformMatrix4fv(u(P, "vp"), 1, 0, vp.m); g.UniformMatrix4fv(u(P, "lp"), 1, 0, lp.m); u3(P, "sol", sol); u3(P, "luz", A.luz); u3(P, "cielo", A.cielo); u3(P, "suelo", A.suelo); u3(P, "niebla", A.bajo); u3(P, "ojo", e.ojo); g.Uniform2f(u(P, "fr"), (float)A.n0, (float)A.n1); g.Uniform1f(u(P, "sombra"), sombra ? (float)SM : 0); g.ActiveTexture(0x84C0); g.BindTexture(T2, tex); g.Uniform1i(u(P, "sm"), 0); todas();
    g.UseProgram(PC); g.BindVertexArray(vacio); g.DepthFunc(0x0203); g.Disable(0x0B44); u3(PC, "F", C.f); u3(PC, "S", C.s); u3(PC, "U", C.u); g.Uniform2f(u(PC, "a"), (float)C.ax, (float)C.ay); u3(PC, "alto", A.alto); u3(PC, "bajo", A.bajo); u3(PC, "sol", sol); u3(PC, "luz", A.luz); g.Uniform1f(u(PC, "est"), (float)A.estrellas); g.DrawArrays(4, 0, 3); g.DepthFunc(0x0201); g.Enable(0x0B44); g.BindVertexArray(0); for (auto* s : uso) s->l.clear();
    g.BindFramebuffer(0x8CA8, fb); g.BindFramebuffer(0x8CA9, fr); g.BlitFramebuffer(0, 0, w, h, 0, 0, w, h, 0x4000, 0x2600); g.BindFramebuffer(FB, fr); g.BindBuffer(PB, pbo); g.ReadPixels(0, 0, w, h, 0x80E1, 0x8367, nullptr); auto* q = (const uint32_t*)g.MapBufferRange(PB, 0, (GLsizeiptr)w * h * 4, 1); if (q) { for (int y = 0; y < h; y++) memcpy(px + (size_t)y * paso, q + (size_t)y * w, (size_t)w * 4); g.UnmapBuffer(PB); } g.BindBuffer(PB, 0);
  }
};
}
std::unique_ptr<Pintor> pintorTarjeta(Txt& nombre, Txt& error) { auto p = std::make_unique<PintorGL>(); if (!p->iniciar(error)) return nullptr; nombre = p->g.nombre; if (!p->g.buena && !getenv("MILISAV_PRUEBA")) { error = "No encontré una tarjeta gráfica con su controlador."; return nullptr; } return p; }

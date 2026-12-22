// El cerebro sobre la tarjeta gráfica. Los programas de abajo son míos y corren en cualquier tarjeta con OpenGL 4.3,
// integrada o aparte. Los pesos se quedan en la memoria de la tarjeta tal como vienen en el archivo.
#include "tarjeta.h"
#include "cerebro.h"
#include "gl.h"
#include <algorithm>
#include <cmath>
namespace {
const char* CAB = R"(#version 430 core
layout(location=0) uniform uint p[10];
)";
/* y = pesos · x.  p: tiras, grupos, palabras, paso de salida, fila inicial */
const char* POR = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) readonly buffer A{uint w[];};
layout(std430,binding=1) readonly buffer B{vec4 x[];};
layout(std430,binding=2) writeonly buffer C{float y[];};
vec4 U(uint u){return vec4(float(u&255u),float((u>>8)&255u),float((u>>16)&255u),float(u>>24));}
#if TOK==4
#define T vec4
#define M mat4
#define X(k) mat4(x[b0+(k)],x[b1+(k)],x[b2+(k)],x[b3+(k)])
#define SUMA(m) (vec4(1)*(m))
#else
#define T float
#define M vec4
#define X(k) x[b0+(k)]
#define SUMA(m) dot(vec4(1),m)
#endif
#if TOK==4
#define PUNTO(f,m) ((f)*(m))
#else
#define PUNTO(f,m) dot(f,m)
#endif
void main(){
  const uint P=8u/FIL; uint tira=gl_GlobalInvocationID.x/P, f0=(gl_GlobalInvocationID.x%P)*FIL, t0=gl_GlobalInvocationID.y*TOK, G=p[1]; if(tira>=p[0]) return;
  T s[FIL]; for(uint r=0u;r<FIL;r++) s[r]=T(0);
  uint b=tira*G*BLO, paso=G*8u, b0=t0*paso, b1=b0+paso, b2=b1+paso, b3=b2+paso;
  for(uint g=0u;g<G;g++,b+=BLO,b0+=8u,b1+=8u,b2+=8u,b3+=8u){
    T a[FIL]; for(uint r=0u;r<FIL;r++) a[r]=T(0); T sx=T(0);
#if BLO==38u
    for(uint q=0u;q<4u;q++){ M l=X(q), h=X(q+4u); sx+=SUMA(l)+SUMA(h); for(uint r=0u;r<FIL;r++){ uint u=w[b+6u+q*8u+f0+r]; a[r]+=PUNTO(U(u&0x0f0f0f0fu),l)+PUNTO(U((u>>4)&0x0f0f0f0fu),h); } }
#else
    for(uint q=0u;q<8u;q++){ M l=X(q); sx+=SUMA(l); for(uint r=0u;r<FIL;r++) a[r]+=PUNTO(U(w[b+6u+q*8u+f0+r]),l); }
#endif
    for(uint r=0u;r<FIL;r+=2u){ uint f=f0+r; vec2 e=unpackHalf2x16(w[b+f/2u]); uint z=w[b+4u+f/4u]>>((f&3u)*8u); s[r]+=e.x*(a[r]-CERO*float(z&255u)*sx); s[r+1u]+=e.y*(a[r+1u]-CERO*float((z>>8)&255u)*sx); }
  }
  for(uint r=0u;r<FIL;r++){ uint o=t0*p[3]+p[4]+tira*8u+f0+r;
#if TOK==4
    y[o]=s[r].x; y[o+p[3]]=s[r].y; y[o+2u*p[3]]=s[r].z; y[o+3u*p[3]]=s[r].w;
#else
    y[o]=s[r];
#endif
  }
})";
/* x += y (si p[2]) y h = norma(x)·peso.  p: dim/4, primera palabra, sumar */
const char* NORMA = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) buffer A{vec4 x[];};
layout(std430,binding=1) readonly buffer B{vec4 y[];};
layout(std430,binding=2) readonly buffer C{vec4 w[];};
layout(std430,binding=3) writeonly buffer D{vec4 h[];};
shared float s[64];
void main(){ uint t=gl_WorkGroupID.x+p[1], i=gl_LocalInvocationID.x, d=p[0]; float a=0.;
  for(uint j=i;j<d;j+=64u){ vec4 v=x[t*d+j]; if(p[2]!=0u){ v+=y[t*d+j]; x[t*d+j]=v; } a+=dot(v,v); } s[i]=a; barrier(); a=0.; for(uint k=0u;k<64u;k++) a+=s[k];
  float r=inversesqrt(a/float(d*4u)+1e-6); for(uint j=i;j<d;j+=64u) h[gl_WorkGroupID.x*d+j]=x[t*d+j]*r*w[j]; }
)";
const char* MEZCLA = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) buffer A{vec4 g[];};
layout(std430,binding=1) readonly buffer B{vec4 s[];};
void main(){ uint i=gl_GlobalInvocationID.x+gl_GlobalInvocationID.y*p[0]; vec4 v=g[i]; g[i]=v/(1.+exp(-v))*s[i]; }
)";
/* mezcla cada palabra con las 3 anteriores.  p: D/4, comienzo de las anteriores */
const char* CONV = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) readonly buffer A{vec4 x[];};
layout(std430,binding=1) readonly buffer B{vec4 m[];};
layout(std430,binding=2) readonly buffer C{vec4 w[];};
layout(std430,binding=3) writeonly buffer D{vec4 y[];};
vec4 e(int q,uint j){ return q<0? m[p[1]+uint(q+3)*p[0]+j] : x[uint(q)*p[0]+j]; }
void main(){ uint j=gl_GlobalInvocationID.x; int t=int(gl_GlobalInvocationID.y); if(j>=p[0]) return; vec4 v=w[j*4u]*e(t-3,j)+w[j*4u+1u]*e(t-2,j)+w[j*4u+2u]*e(t-1,j)+w[j*4u+3u]*e(t,j); y[uint(t)*p[0]+j]=v/(1.+exp(-v)); }
)";
const char* ANTES = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) readonly buffer A{vec4 x[];};
layout(std430,binding=1) buffer B{vec4 m[];};
vec4 e(int q,uint j){ return q<0? m[p[1]+uint(q+3)*p[0]+j] : x[uint(q)*p[0]+j]; }
void main(){ uint j=gl_GlobalInvocationID.x; if(j>=p[0]) return; int n=int(p[2]); vec4 a=e(n-3,j), b=e(n-2,j), c=e(n-1,j); m[p[1]+j]=a; m[p[1]+p[0]+j]=b; m[p[1]+2u*p[0]+j]=c; }
)";
/* cuánto olvidar y cuánto anotar.  p: dim/4, cabezas */
const char* PUERTAS = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) readonly buffer A{vec4 x[];};
layout(std430,binding=1) readonly buffer B{vec4 w[];};
layout(std430,binding=2) readonly buffer C{float c[];};
layout(std430,binding=3) writeonly buffer D{vec2 y[];};
shared vec2 s[64];
void main(){ uint h=gl_WorkGroupID.x, t=gl_WorkGroupID.y, i=gl_LocalInvocationID.x, d=p[0], n=p[1]; vec2 a=vec2(0);
  for(uint j=i;j<d;j+=64u){ vec4 v=x[t*d+j]; a+=vec2(dot(v,w[h*d+j]),dot(v,w[(n+h)*d+j])); } s[i]=a; barrier(); if(i!=0u) return; a=vec2(0); for(uint k=0u;k<64u;k++) a+=s[k];
  a.x+=c[h]; float sp=a.x>20.?a.x:log(1.+exp(a.x)); y[t*n+h]=vec2(exp(-c[n+h]*sp),1./(1.+exp(-a.y))); }
)";
/* pone q y k a largo 1.  p: D/4, cabezas de q, total (q y k), palabras */
const char* UNIDAD = R"(
layout(local_size_x=32) in;
layout(std430,binding=0) buffer A{vec4 x[];};
void main(){ uint u=gl_GlobalInvocationID.x; if(u>=p[2]*p[3]) return; uint t=u/p[2], h=u%p[2], b=t*p[0]+h*32u; float a=1e-6; for(uint j=0u;j<32u;j++){ vec4 v=x[b+j]; a+=dot(v,v); } float r=inversesqrt(a)*(h<p[1]?0.08838834764831845:1.); for(uint j=0u;j<32u;j++) x[b+j]*=r; }
)";
/* memoria de largo plazo: cada grupo lleva 32 columnas de una cabeza, palabra por palabra.  p: D/4, nk, rep, palabras, dv/4 */
const char* MEMORIA = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) buffer A{vec4 S[];};
layout(std430,binding=1) readonly buffer B{vec4 x[];};
layout(std430,binding=2) readonly buffer C{vec2 g[];};
layout(std430,binding=3) writeonly buffer D{vec4 y[];};
shared vec4 pm[128], pu[128]; shared float pq[16];
void main(){ uint z=gl_WorkGroupID.x, h=z/4u, col=z%4u, l=gl_LocalInvocationID.x, jj=l&7u, ib=l>>3, hk=h/p[2], base=(z*128u+ib*16u)*8u+jj, nv=p[4]/32u; vec4 s[16]; for(uint i=0u;i<16u;i++) s[i]=S[base+i*8u];
  for(uint t=0u;t<p[3];t++){ uint b=t*p[0], qb=b+hk*32u+ib*4u, kb=qb+p[1]*32u, tn=(t&1u)*64u; vec4 m=vec4(0), u=vec4(0), k[4]; float a=0.; vec2 cb=g[t*nv+h];
    for(uint i=0u;i<4u;i++){ vec4 q=x[qb+i], c=x[kb+i]; k[i]=c; a+=dot(q,c); mat4 f=mat4(s[i*4u],s[i*4u+1u],s[i*4u+2u],s[i*4u+3u]); m+=f*c; u+=f*q; }
    pm[tn+l]=m; pu[tn+l]=u; if(jj==0u) pq[(t&1u)*8u+ib]=a; barrier(); m=vec4(0); u=vec4(0); a=0.; for(uint i=0u;i<8u;i++){ m+=pm[tn+i*8u+jj]; u+=pu[tn+i*8u+jj]; a+=pq[(t&1u)*8u+i]; }
    uint c=h*32u+col*8u+jj; m=cb.y*(x[b+p[1]*64u+c]-cb.x*m); if(ib==0u) y[t*p[4]+c]=cb.x*u+a*m;
    for(uint i=0u;i<4u;i++){ s[i*4u]=cb.x*s[i*4u]+k[i].x*m; s[i*4u+1u]=cb.x*s[i*4u+1u]+k[i].y*m; s[i*4u+2u]=cb.x*s[i*4u+2u]+k[i].z*m; s[i*4u+3u]=cb.x*s[i*4u+3u]+k[i].w*m; }
  }
  for(uint i=0u;i<16u;i++) S[base+i*8u]=s[i]; }
)";
/* norma de cada cabeza y puerta de salida.  p: cabezas·palabras */
const char* SALIDA = R"(
layout(local_size_x=32) in;
layout(std430,binding=0) buffer A{vec4 x[];};
layout(std430,binding=1) readonly buffer B{vec4 z[];};
layout(std430,binding=2) readonly buffer C{vec4 w[];};
void main(){ uint u=gl_GlobalInvocationID.x; if(u>=p[0]) return; float a=0.; for(uint j=0u;j<32u;j++){ vec4 v=x[u*32u+j]; a+=dot(v,v); } float r=inversesqrt(a/128.+1e-6); for(uint j=0u;j<32u;j++){ vec4 v=z[u*32u+j]; x[u*32u+j]*=r*w[j]*v/(1.+exp(-v)); } }
)";
/* guarda claves y valores.  p: cabezas, E/4, R/4, posición, palabras */
const char* CLAVES = R"(
layout(local_size_x=32) in;
layout(std430,binding=0) readonly buffer A{vec4 k[];};
layout(std430,binding=1) readonly buffer B{vec4 v[];};
layout(std430,binding=2) readonly buffer C{vec4 w[];};
layout(std430,binding=3) readonly buffer D{vec4 cs[];};
layout(std430,binding=4) writeonly buffer E{uvec2 K[];};
layout(std430,binding=5) writeonly buffer F{uvec2 V[];};
uvec2 H(vec4 a){ return uvec2(packHalf2x16(a.xy),packHalf2x16(a.zw)); }
void main(){ uint u=gl_GlobalInvocationID.x; if(u>=p[0]*p[4]) return; uint t=u/p[0], n=p[1], R=p[2], b=u*n, o=(p[3]*p[0]+u)*n; float a=0.; for(uint j=0u;j<n;j++) a+=dot(k[b+j],k[b+j]); float r=inversesqrt(a/float(n*4u)+1e-6);
  for(uint j=0u;j<R;j++){ vec4 c=cs[t*2u*R+j], s=cs[t*2u*R+R+j], x=k[b+j]*r*w[j], y=k[b+j+R]*r*w[j+R]; K[o+j]=H(x*c-y*s); K[o+j+R]=H(y*c+x*s); } for(uint j=2u*R;j<n;j++) K[o+j]=H(k[b+j]*r*w[j]); for(uint j=0u;j<n;j++) V[o+j]=H(v[b+j]); }
)";
/* prepara las preguntas.  p: cabezas, E/4, R/4, palabras */
const char* CONSULTA = R"(
layout(local_size_x=32) in;
layout(std430,binding=0) buffer A{vec4 q[];};
layout(std430,binding=1) readonly buffer B{vec4 w[];};
layout(std430,binding=2) readonly buffer C{vec4 cs[];};
void main(){ uint u=gl_GlobalInvocationID.x; if(u>=p[0]*p[3]) return; uint t=u/p[0], n=p[1], R=p[2], b=u*n*2u; float a=0.; for(uint j=0u;j<n;j++) a+=dot(q[b+j],q[b+j]); float r=inversesqrt(a/float(n*4u)+1e-6)*inversesqrt(float(n*4u));
  for(uint j=0u;j<R;j++){ vec4 c=cs[t*2u*R+j], s=cs[t*2u*R+R+j], x=q[b+j]*r*w[j], y=q[b+j+R]*r*w[j+R]; q[b+j]=x*c-y*s; q[b+j+R]=y*c+x*s; } for(uint j=2u*R;j<n;j++) q[b+j]*=r*w[j]; }
)";
/* parecido de cada pregunta con cada clave.  p: cabezas, E/4, rep, posición, primera palabra, claves por fila, cabKV */
const char* PUNTAJE = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) readonly buffer A{vec4 q[];};
layout(std430,binding=1) readonly buffer B{uvec2 K[];};
layout(std430,binding=2) writeonly buffer C{float s[];};
void main(){ uint i=gl_GlobalInvocationID.x, f=gl_WorkGroupID.y, t=f/p[0]+p[4], h=f%p[0], n=p[1]; if(i>p[3]+t) return; uint a=(t*p[0]+h)*2u*n, b=(i*p[6]+h/p[2])*n; float r=0.; for(uint j=0u;j<n;j++){ uvec2 u=K[b+j]; r+=dot(q[a+j],vec4(unpackHalf2x16(u.x),unpackHalf2x16(u.y))); } s[f*p[5]+i]=r; }
)";
const char* ATENCION = R"(
layout(local_size_x=64) in;
layout(std430,binding=0) readonly buffer A{vec4 q[];};
layout(std430,binding=1) readonly buffer B{uvec2 V[];};
layout(std430,binding=2) readonly buffer C{float s[];};
layout(std430,binding=3) writeonly buffer D{vec4 y[];};
shared float ma[64], su[64];
void main(){ uint e=gl_LocalInvocationID.x, f=gl_WorkGroupID.x, t=f/p[0]+p[4], h=f%p[0], n=p[1], m=p[3]+t+1u, b=f*p[5]; float a=-1e30; for(uint i=e;i<m;i+=64u) a=max(a,s[b+i]); ma[e]=a; barrier(); for(uint i=0u;i<64u;i++) a=max(a,ma[i]);
  float c=0.; for(uint i=e;i<m;i+=64u) c+=exp(s[b+i]-a); su[e]=c; barrier(); c=0.; for(uint i=0u;i<64u;i++) c+=su[i];
  for(uint z=e;z<n;z+=64u){ vec4 o=vec4(0); uint g=(h/p[2])*n+z, paso=p[6]*n; for(uint i=0u;i<m;i++,g+=paso){ uvec2 u=V[g]; o+=exp(s[b+i]-a)*vec4(unpackHalf2x16(u.x),unpackHalf2x16(u.y)); } uint d=t*p[0]+h; vec4 l=q[(d*2u+1u)*n+z]; y[d*n+z]=o/c/(1.+exp(-l)); } }
)";

struct Foto { std::shared_ptr<vector<GLuint>> basura; vector<GLuint> b; int pos = 0; ~Foto() { basura->insert(basura->end(), b.begin(), b.end()); } };
struct Tarjeta : Acelerador {
  static constexpr int N = 64; enum { P41, P44, P81, P84, NOR, MEZ, CON, ANT, PUE, UNI, MEM, SAL, CLA, CSU, PUN, ATE, CUANTOS };
  Cerebro& c; Gl gl; GLuint pr[CUANTOS] = {}; size_t limite = 0; std::shared_ptr<vector<GLuint>> basura = std::make_shared<vector<GLuint>>();
  struct Peso { int tipo = 0, filas = 0, cols = 0; vector<std::pair<GLuint, int>> b; };                      // trozos y sus filas
  struct CapaT { Peso qkv, z, sal, q, k, v, o, puerta, sube, baja; GLuint n1 = 0, n2 = 0, S = 0, conv = 0, ab = 0, cte = 0, norma = 0, nq = 0, nk = 0, K = 0, V = 0; size_t tS = 0; };
  vector<CapaT> C; Peso tabla; GLuint nF = 0, X = 0, H = 0, Y = 0, T1 = 0, T2 = 0, T3 = 0, T4 = 0, A = 0, B = 0, P = 0, W = 0, CS = 0, L = 0; size_t tW = 0; int cabe = 0; bool falta = false; vector<float> fx, cs;
  explicit Tarjeta(Cerebro& c) : c(c) {}
  Txt nombre() override { return gl.nombre; }
  GLuint nuevo(size_t bytes, const void* d = nullptr, GLenum uso = 0x88EA) { GLuint b; gl.GenBuffers(1, &b); gl.BindBuffer(0x90D2, b); while (gl.GetError()) {} gl.BufferData(0x90D2, (GLsizeiptr)bytes, d, uso); if (gl.GetError()) falta = true; return b; }
  GLuint nuevo(const vector<float>& v) { return nuevo(v.size() * 4, v.data(), 0x88E4); }
  void cero(GLuint b) { gl.BindBuffer(0x90D2, b); gl.ClearBufferData(0x90D2, 0x8236, 0x8D94, 0x1405, nullptr); }
  Peso peso(const Tensor& t, int filas = 0) { Peso r; r.tipo = t.tipo; r.filas = filas ? filas : t.filas; r.cols = t.cols; size_t tira = (size_t)t.cols / 32 * (t.tipo == 8 ? sizeof(Bloque8) : sizeof(Bloque4)); int por = (int)(limite / tira) * 8; for (int f = 0; f < r.filas; f += por) { int m = std::min(por, r.filas - f); r.b.push_back({nuevo(tira * (m / 8), t.p + tira * (f / 8), 0x88E4), m}); } gl.Finish(); return r; }
  bool abrir(Txt& er) {
    if (!gl.abrir(4, 3, er)) return false; if (!gl.buena && !getenv("MILISAV_PRUEBA")) return er = "Este computador no tiene una tarjeta gráfica con su controlador.", false; int64_t lim = 0; gl.GetInteger64v(0x90DE, &lim); limite = (size_t)std::clamp<int64_t>(lim, 1 << 24, 1 << 26);
    auto D = [](const char* t, int fil, int blo, const char* ce) { return fmt("#define TOK %s\n#define FIL %du\n#define BLO %du\n#define CERO %s\n", t, fil, blo, ce); }; Txt por[4] = {D("1", 2, 38, "0.0625"), D("4", 8, 38, "0.0625"), D("1", 2, 70, "0.5"), D("4", 8, 70, "0.5")}; const char* f[CUANTOS] = {POR, POR, POR, POR, NORMA, MEZCLA, CONV, ANTES, PUERTAS, UNIDAD, MEMORIA, SALIDA, CLAVES, CONSULTA, PUNTAJE, ATENCION};
    for (int i = 0; i < CUANTOS; i++) { pr[i] = gl.programa({{0x91B9, Txt(CAB) + (i < 4 ? por[i] : Txt()) + f[i]}}, er); if (!pr[i]) return false; }
    auto& q = c.c; const int d = q.dim, Dl = (2 * q.linK + q.linV) * 128, dv = q.linV * 128, E = q.dimCab; if (q.dimCab % 64 || q.dimCab > 256 * 4) return er = "Este cerebro no sirve en la tarjeta gráfica.", false;
    for (auto& [n, t] : c.tensores) if (t.tipo != 0 && t.tipo != 1 && t.tipo != 4 && t.tipo != 8) return er = "Este cerebro no sirve en la tarjeta gráfica.", false;
    for (int i = 0; i < q.capas; i++) {
      Capa& L = c.capas[i]; for (auto* t : {&L.puerta, &L.sube, &L.baja, L.aten ? &L.q : &L.qkv, L.aten ? &L.k : &L.z, L.aten ? &L.v : &L.sal}) if (t->tipo < 4) return er = "Este cerebro no sirve en la tarjeta gráfica.", false;
      CapaT T; T.puerta = peso(L.puerta); T.sube = peso(L.sube); T.baja = peso(L.baja); T.n1 = nuevo(L.fn1); T.n2 = nuevo(L.fn2);
      if (L.aten) { T.q = peso(L.q); T.k = peso(L.k); T.v = peso(L.v); T.o = peso(L.o); T.nq = nuevo(L.fnq); T.nk = nuevo(L.fnk); }
      else {
        T.qkv = peso(L.qkv); T.z = peso(L.z); T.sal = peso(L.sal); vector<float> w(L.fconv.size()); for (int j = 0; j < Dl; j++) for (int u = 0; u < 4; u++) w[(size_t)(j / 4) * 16 + u * 4 + j % 4] = L.fconv[(size_t)j * 4 + u]; T.conv = nuevo(w);
        w = L.fa; w.insert(w.end(), L.fb.begin(), L.fb.end()); T.ab = nuevo(w); w = L.fdt; for (float x : L.falog) w.push_back(std::exp(x)); T.cte = nuevo(w); T.norma = nuevo(L.fnorma); T.tS = ((size_t)q.linV * 128 * 128 + 3 * (size_t)Dl) * 4; T.S = nuevo(T.tS);
      }
      C.push_back(T); if (falta) return er = "El cerebro no cabe en la memoria de la tarjeta gráfica.", false;
    }
    tabla = peso(c.tabla, q.comunes); nF = nuevo(c.normaF); auto t = [&](size_t n) { return nuevo((size_t)N * n * 4); };
    X = t(d); H = t(d); Y = t(d); T1 = t(std::max(Dl, q.cab * E * 2)); T2 = t(std::max(dv, q.cabKV * E)); T3 = t(std::max(dv, q.cabKV * E)); T4 = t(std::max(Dl, q.cab * E)); A = t(q.ffn); B = t(q.ffn); P = t(q.linV * 2); CS = t(E); L = nuevo((size_t)q.comunes * 4, nullptr, 0x88E9); tW = std::min<size_t>(limite, 1 << 25); W = nuevo(tW);
    if (falta || gl.GetError()) return er = "El cerebro no cabe en la memoria de la tarjeta gráfica.", false; crecer(1024); reiniciar(); gl.Finish(); if (falta) return er = "El cerebro no cabe en la memoria de la tarjeta gráfica.", false; return true;
  }
  void copia(GLuint de, GLuint a, size_t n, size_t dd = 0, size_t da = 0) { gl.BindBuffer(0x8F36, de); gl.BindBuffer(0x8F37, a); gl.CopyBufferSubData(0x8F36, 0x8F37, (GLintptr)dd, (GLintptr)da, (GLsizeiptr)n); }
  size_t pasoKV() const { return (size_t)c.c.cabKV * c.c.dimCab * 2; }
  void crecer(int n) { if (n <= cabe) return; int nueva = std::max(n, std::min(c.limite, cabe * 2)); for (auto& T : C) if (T.q.filas) for (GLuint* b : {&T.K, &T.V}) { GLuint o = nuevo(pasoKV() * nueva); if (*b) copia(*b, o, pasoKV() * cabe), gl.DeleteBuffers(1, b); *b = o; } cabe = nueva; }
  void corre(int prog, std::initializer_list<GLuint> b, std::initializer_list<int> v, int x, int y = 1, bool espera = true) { gl.UseProgram(pr[prog]); GLuint i = 0; for (GLuint q : b) gl.BindBufferBase(0x90D2, i++, q); GLuint u[10] = {}; i = 0; for (int q : v) u[i++] = (GLuint)q; gl.Uniform1uiv(0, 10, u); gl.DispatchCompute((GLuint)x, (GLuint)y, 1); if (espera) gl.MemoryBarrier(0x2000); }
  void por(const Peso& w, GLuint x, GLuint y, int n, bool espera = true) { int f = 0; for (auto& [b, m] : w.b) { int tiras = m / 8; if (n == 1) corre(w.tipo == 8 ? P81 : P41, {b, x, y}, {tiras, w.cols / 32, n, w.filas, f}, (tiras * 4 + 63) / 64, 1, false); else corre(w.tipo == 8 ? P84 : P44, {b, x, y}, {tiras, w.cols / 32, n, w.filas, f}, (tiras + 63) / 64, (n + 3) / 4, false); f += m; } if (espera) gl.MemoryBarrier(0x2000); }
  void reiniciar() override { gl.usar(); limpiar(); for (auto& T : C) if (T.S) cero(T.S); gl.MemoryBarrier(0x2000); }
  void limpiar() { if (!basura->empty()) gl.DeleteBuffers((GLsizei)basura->size(), basura->data()), basura->clear(); }
  std::shared_ptr<void> guardar(int pos) override {
    gl.usar(); limpiar(); gl.MemoryBarrier(0x200); auto f = std::make_shared<Foto>(); f->basura = basura; f->pos = pos; for (auto& T : C) if (T.S) { f->b.push_back(nuevo(T.tS)); copia(T.S, f->b.back(), T.tS); } else for (GLuint k : {T.K, T.V}) { size_t n = std::max<size_t>(4, pasoKV() * pos); f->b.push_back(nuevo(n)); copia(k, f->b.back(), pos ? n : 0); } return f;
  }
  void cargar(const std::shared_ptr<void>& m) override { gl.usar(); auto& f = *(Foto*)m.get(); crecer(f.pos); size_t i = 0; for (auto& T : C) if (T.S) copia(f.b[i++], T.S, T.tS); else for (GLuint k : {T.K, T.V}) copia(f.b[i++], k, pasoKV() * f.pos); gl.MemoryBarrier(0x2000); }
  void avanzar(const int* ids, int n, int pos, float* sale) override { gl.usar(); for (int i = 0; i < n; i += N) { int m = std::min((int)N, n - i); bloque(ids + i, m, pos + i, i + m >= n ? sale : nullptr); } }
  void bloque(const int* ids, int n, int pos, float* sale) {
    auto& q = c.c; const int d4 = q.dim / 4, Dl4 = (2 * q.linK + q.linV) * 32, nv = q.linV, nk = q.linK, E = q.dimCab, R = (int)(E * q.rot) / 2; crecer(pos + n);
    fx.resize((size_t)n * q.dim); for (int t = 0; t < n; t++) c.fila(ids[t], fx.data() + (size_t)t * q.dim); gl.BindBuffer(0x90D2, X); gl.BufferSubData(0x90D2, 0, (GLsizeiptr)fx.size() * 4, fx.data());
    cs.resize((size_t)n * R * 2); for (int t = 0; t < n; t++) for (int j = 0; j < R; j++) { double a = (pos + t) * std::pow((double)q.theta, -(double)j / R); cs[(size_t)t * R * 2 + j] = (float)std::cos(a); cs[(size_t)t * R * 2 + R + j] = (float)std::sin(a); } gl.BindBuffer(0x90D2, CS); gl.BufferSubData(0x90D2, 0, (GLsizeiptr)cs.size() * 4, cs.data());
    for (int i = 0; i < q.capas; i++) {
      CapaT& T = C[i]; corre(NOR, {X, Y, T.n1, H}, {d4, 0, i > 0}, n);
      if (T.S) {
        por(T.qkv, H, T1, n, false); por(T.z, H, T2, n, false); corre(PUE, {H, T.ab, T.cte, P}, {d4, nv}, nv, n); const int an = nv * 128 * 32;
        corre(CON, {T1, T.S, T.conv, T4}, {Dl4, an}, (Dl4 + 63) / 64, n); corre(ANT, {T1, T.S}, {Dl4, an, n}, (Dl4 + 63) / 64, 1, false); corre(UNI, {T4}, {Dl4, nk, nk * 2, n}, (nk * 2 * n + 31) / 32);
        corre(MEM, {T.S, T4, P, T3}, {Dl4, nk, nv / nk, n, nv * 32}, nv * 4); corre(SAL, {T3, T2, T.norma}, {nv * n}, (nv * n + 31) / 32); por(T.sal, T3, Y, n);
      } else {
        const int M = (pos + n + 63) & ~63, HC = q.cab, KV = q.cabKV, rep = HC / KV, cab = std::max(1, (int)(tW / 4 / ((size_t)M * HC)));
        por(T.q, H, T1, n, false); por(T.k, H, T2, n, false); por(T.v, H, T3, n); corre(CLA, {T2, T3, T.nk, CS, T.K, T.V}, {KV, E / 4, R / 4, pos, n}, (KV * n + 31) / 32, 1, false); corre(CSU, {T1, T.nq, CS}, {HC, E / 4, R / 4, n}, (HC * n + 31) / 32);
        for (int t = 0; t < n; t += cab) { int m = std::min(cab, n - t); corre(PUN, {T1, T.K, W}, {HC, E / 4, rep, pos, t, M, KV}, M / 64, HC * m); corre(ATE, {T1, T.V, W, T4}, {HC, E / 4, rep, pos, t, M, KV}, HC * m); } por(T.o, T4, Y, n);
      }
      corre(NOR, {X, Y, T.n2, H}, {d4, 0, 1}, n); por(T.puerta, H, A, n, false); por(T.sube, H, B, n); { int v = q.ffn / 4 * n, g = std::min((v + 63) / 64, 1024); corre(MEZ, {A, B}, {g * 64}, g, ((v + 63) / 64 + g - 1) / g); } por(T.baja, A, Y, n);
      if (n > 4 || i % 6 == 5) gl.Flush();                       // en tandas cortas, para no trabar la pantalla
    }
    corre(NOR, {X, Y, nF, H}, {d4, n - 1, 1}, 1); if (!sale) { gl.Finish(); return; }
    por(tabla, H, L, 1); gl.MemoryBarrier(0x200); gl.BindBuffer(0x90D2, L); if (void* v = gl.MapBufferRange(0x90D2, 0, (GLsizeiptr)q.comunes * 4, 1)) memcpy(sale, v, (size_t)q.comunes * 4), gl.UnmapBuffer(0x90D2); else std::fill(sale, sale + q.comunes, 0.f);
  }
};
}  // namespace
Acelerador* crearAcelerador(Cerebro& c, Txt& e) { auto t = std::make_unique<Tarjeta>(c); return t->abrir(e) ? t.release() : nullptr; }

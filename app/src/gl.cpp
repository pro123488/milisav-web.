#include "gl.h"
#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#undef MemoryBarrier
typedef HGLRC(WINAPI* WCreate)(HDC); typedef BOOL(WINAPI* WMake)(HDC, HGLRC); typedef BOOL(WINAPI* WDel)(HGLRC); typedef PROC(WINAPI* WGet)(LPCSTR); typedef HGLRC(WINAPI* WAttr)(HDC, HGLRC, const int*);
struct Wgl { HMODULE l; WCreate crea; WMake usa; WDel borra; WGet pide; Wgl() { l = LoadLibraryW(L"opengl32.dll"); if (l) crea = (WCreate)(void*)GetProcAddress(l, "wglCreateContext"), usa = (WMake)(void*)GetProcAddress(l, "wglMakeCurrent"), borra = (WDel)(void*)GetProcAddress(l, "wglDeleteContext"), pide = (WGet)(void*)GetProcAddress(l, "wglGetProcAddress"); } }; static Wgl& W() { static Wgl w; return w; }
Gl::~Gl() { if (c) W().usa(nullptr, nullptr), W().borra((HGLRC)c); if (b) ReleaseDC((HWND)a, (HDC)b); if (a) DestroyWindow((HWND)a); }
void Gl::usar() { W().usa((HDC)b, (HGLRC)c); }
bool Gl::abrir(int ma, int me, Txt& er) {
  if (!W().l) return er = "Windows no tiene OpenGL.", false; static const bool reg = [] { WNDCLASSW k{}; k.lpfnWndProc = DefWindowProcW; k.hInstance = GetModuleHandleW(nullptr); k.lpszClassName = L"MilisavGL"; k.style = CS_OWNDC; return RegisterClassW(&k) != 0; }(); (void)reg;
  a = CreateWindowW(L"MilisavGL", L"", WS_POPUP, 0, 0, 8, 8, nullptr, nullptr, GetModuleHandleW(nullptr), nullptr); if (!a) return er = "No se pudo preparar la tarjeta gráfica.", false; b = GetDC((HWND)a); PIXELFORMATDESCRIPTOR p{}; p.nSize = sizeof p; p.nVersion = 1; p.dwFlags = PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER; p.cColorBits = 32; p.cDepthBits = 24; HDC d = (HDC)b; int f = ChoosePixelFormat(d, &p); if (!f || !SetPixelFormat(d, f, &p)) return er = "La tarjeta gráfica no ofrece un formato compatible.", false;
  HGLRC t = W().crea(d); if (!t || !W().usa(d, t)) return er = "Falta el controlador de la tarjeta gráfica.", false; auto at = (WAttr)(void*)W().pide("wglCreateContextAttribsARB"); if (!at) { W().usa(nullptr, nullptr); W().borra(t); return er = "El controlador de la tarjeta gráfica es muy antiguo.", false; } const int q[] = {0x2091, ma, 0x2092, me, 0x9126, 1, 0}; HGLRC n = at(d, nullptr, q); W().usa(nullptr, nullptr); W().borra(t); if (!n) return er = fmt("Esta tarjeta gráfica no tiene OpenGL %d.%d.", ma, me), false; c = n; W().usa(d, n);
  auto pide = [](const char* s) -> void* { void* q = (void*)W().pide(s); if (!q || q == (void*)1 || q == (void*)2 || q == (void*)3 || q == (void*)-1) q = (void*)GetProcAddress(W().l, s); return q; };
#else
#include <dlfcn.h>
Gl::~Gl() {}
void Gl::usar() { ((unsigned (*)(void*, void*, void*, void*))dlsym(lib, "eglMakeCurrent"))(a, nullptr, nullptr, c); }
bool Gl::abrir(int ma, int me, Txt& er) {                         // en Linux solo sirve para las pruebas
  lib = dlopen("libEGL.so.1", RTLD_NOW); if (!lib) return er = "sin EGL", false; auto S = [&](const char* s) { return dlsym(lib, s); }; auto gp = (void* (*)(const char*))S("eglGetProcAddress"); auto gd = (void* (*)(unsigned, void*, const intptr_t*))S("eglGetPlatformDisplay"); a = gd(0x31DD, nullptr, nullptr); int x, y; if (!a || !((unsigned (*)(void*, int*, int*))S("eglInitialize"))(a, &x, &y)) return er = "sin pantalla EGL", false; ((unsigned (*)(unsigned))S("eglBindAPI"))(0x30A2);
  const int q[] = {0x3098, ma, 0x30FB, me, 0x30FD, 1, 0x3038}; c = ((void* (*)(void*, void*, void*, const int*))S("eglCreateContext"))(a, nullptr, nullptr, q); if (!c) return er = "sin contexto", false; usar(); auto pide = [&](const char* s) -> void* { return gp(s); };
#endif
  bool ok = true;
#define F(r, n, ar) n = (r(GLAPI*) ar)pide("gl" #n); ok = ok && n;
  GL_LISTA(F) GL_LISTA2(F) if (ma * 10 + me >= 43) { GL_LISTA3(F) }
#undef F
  if (!ok) return er = "Al controlador de la tarjeta gráfica le faltan funciones.", false; nombre = (const char*)GetString(0x1F01); Txt v = (const char*)GetString(0x1F00); buena = nombre.find("GDI Generic") == Txt::npos && nombre.find("Microsoft Basic") == Txt::npos && nombre.find("llvmpipe") == Txt::npos && nombre.find("SwiftShader") == Txt::npos; return true;
}
GLuint Gl::programa(const vector<std::pair<GLenum, Txt>>& ps, Txt& er) {
  GLuint p = CreateProgram(); GLint ok; char m[4096]; for (auto& [t, s] : ps) { GLuint h = CreateShader(t); const char* q = s.c_str(); ShaderSource(h, 1, &q, nullptr); CompileShader(h); GetShaderiv(h, 0x8B81, &ok); if (!ok) { GetShaderInfoLog(h, sizeof m, nullptr, m); er = Txt("Programa de la tarjeta: ") + m; return 0; } AttachShader(p, h); DeleteShader(h); } LinkProgram(p); GetProgramiv(p, 0x8B82, &ok); if (!ok) { GetProgramInfoLog(p, sizeof m, nullptr, m); er = Txt("Unión: ") + m; return 0; } return p;
}

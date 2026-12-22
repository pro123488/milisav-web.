#include "nucleo.h"
#include <chrono>
#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
static std::wstring ancho(const Txt& s) { int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), nullptr, 0); std::wstring w(n, 0); MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), w.data(), n); return w; }
#else
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#include <fstream>
#include <set>
#endif

double ahora() { using namespace std::chrono; return duration<double>(steady_clock::now().time_since_epoch()).count(); }

FILE* abrir(const Txt& r, const char* m) {
#ifdef _WIN32
  return _wfopen(ancho(r).c_str(), ancho(m).c_str());
#else
  return fopen(r.c_str(), m);
#endif
}
bool leerArchivo(const Txt& r, Txt& s) {
  FILE* f = abrir(r, "rb"); if (!f) return false;
  s.clear(); char b[65536]; size_t k; while ((k = fread(b, 1, sizeof b, f)) > 0) s.append(b, k);
  fclose(f); return true;
}
bool guardarArchivo(const Txt& r, std::string_view d) {
  Txt t = r + ".tmp"; FILE* f = abrir(t, "wb"); if (!f) return false;
  bool ok = fwrite(d.data(), 1, d.size(), f) == d.size(); ok = fclose(f) == 0 && ok; if (!ok) return false;
#ifdef _WIN32
  return MoveFileExW(ancho(t).c_str(), ancho(r).c_str(), MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH);
#else
  return rename(t.c_str(), r.c_str()) == 0;
#endif
}
bool Mapa::abrir(const Txt& r) {
  cerrar();
#ifdef _WIN32
  HANDLE a = CreateFileW(ancho(r).c_str(), GENERIC_READ, FILE_SHARE_READ, nullptr, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, nullptr);
  if (a == INVALID_HANDLE_VALUE) return false;
  LARGE_INTEGER t; GetFileSizeEx(a, &t); HANDLE m = t.QuadPart ? CreateFileMappingW(a, nullptr, PAGE_READONLY, 0, 0, nullptr) : nullptr;
  void* q = m ? MapViewOfFile(m, FILE_MAP_READ, 0, 0, 0) : nullptr;
  if (!q) { if (m) CloseHandle(m); CloseHandle(a); return false; }
  p = (const uint8_t*)q; n = (size_t)t.QuadPart; h1 = a; h2 = m; return true;
#else
  int f = open(r.c_str(), O_RDONLY); if (f < 0) return false; struct stat s; fstat(f, &s);
  void* q = mmap(nullptr, s.st_size, PROT_READ, MAP_SHARED, f, 0); close(f); if (q == MAP_FAILED) return false;
  p = (const uint8_t*)q; n = s.st_size; return true;
#endif
}
void Mapa::cerrar() {
  if (!p) return;
#ifdef _WIN32
  UnmapViewOfFile(p); CloseHandle((HANDLE)h2); CloseHandle((HANDLE)h1);
#else
  munmap((void*)p, n);
#endif
  p = nullptr; n = 0; h1 = h2 = nullptr;
}

/* ---------- Hilos: giran un momento entre tareas seguidas y luego duermen, para no gastar procesador ---------- */
static inline void pausa() {
#if defined(__x86_64__)
  __builtin_ia32_pause();
#endif
}
int Hilos::nucleosFisicos() {
#ifdef _WIN32
  DWORD t = 0; GetLogicalProcessorInformationEx(RelationProcessorCore, nullptr, &t); vector<char> b(t);
  if (GetLogicalProcessorInformationEx(RelationProcessorCore, (PSYSTEM_LOGICAL_PROCESSOR_INFORMATION_EX)b.data(), &t)) {
    int n = 0, mejor = -1, rapidos = 0;                        // en procesadores mixtos solo cuentan los núcleos rápidos
    for (DWORD i = 0; i < t;) { auto* p = (PSYSTEM_LOGICAL_PROCESSOR_INFORMATION_EX)(b.data() + i); int e = p->Processor.EfficiencyClass; if (e > mejor) { mejor = e; rapidos = 0; } if (e == mejor) rapidos++; n++; i += p->Size; }
    int u = rapidos >= 4 ? rapidos : n; return u < 1 ? 1 : u;
  }
#else
  std::set<Txt> v; for (int i = 0; i < 256; i++) { std::ifstream f(fmt("/sys/devices/system/cpu/cpu%d/topology/thread_siblings_list", i)); Txt s; if (!std::getline(f, s)) break; v.insert(s); }
  if (!v.empty()) return (int)v.size();
#endif
  int h = (int)std::thread::hardware_concurrency(); return h < 1 ? 1 : h > 3 ? h / 2 : h;
}
Hilos::Hilos(int k) : n(k < 1 ? 1 : k) { for (int i = 1; i < n; i++) h.emplace_back([this, i] { trabajar(i); }); }
Hilos::~Hilos() { { std::lock_guard<std::mutex> g(m); fin = true; tanda++; } cv.notify_all(); for (auto& t : h) t.join(); }
void Hilos::trabajar(int id) {
#ifdef _WIN32
  SetThreadPriority(GetCurrentThread(), THREAD_PRIORITY_BELOW_NORMAL);
#endif
  uint32_t vista = 0;
  for (;;) {
    int giros = 0;
    while (tanda.load(std::memory_order_acquire) == vista) {
      if (++giros < 6000) { pausa(); continue; }
      std::unique_lock<std::mutex> g(m); dormidos++;
      cv.wait(g, [&] { return tanda.load() != vista; }); dormidos--;
    }
    vista = tanda.load(std::memory_order_acquire);
    if (fin) return;
    for (int i; (i = sig.fetch_add(1)) < total;) (*fn)(i, id);
    listos.fetch_add(1, std::memory_order_release);
  }
}
void Hilos::repartir(int t, const std::function<void(int, int)>& f) {
  if (n == 1 || t <= 1) { for (int i = 0; i < t; i++) f(i, 0); return; }
  fn = &f; total = t; listos = 0; sig = 0;
  tanda.fetch_add(1);
  if (dormidos.load()) { { std::lock_guard<std::mutex> g(m); } cv.notify_all(); }
  for (int i; (i = sig.fetch_add(1)) < t;) f(i, 0);
  for (int g = 0; listos.load(std::memory_order_acquire) < n - 1;) if (++g > 20000) { std::this_thread::yield(); g = 0; } else pausa();
}

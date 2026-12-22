#define PINCEL pincel_simple
#include "pincel.inc"
#include "cuentas.h"
std::unique_ptr<Pintor> pincelAvx2(Hilos& h);
std::unique_ptr<Pintor> pintorProcesador(Hilos& h) { if (mejoresCuentas() != cuentasSimples()) return pincelAvx2(h); return std::make_unique<pincel_simple::Pincel>(h); }

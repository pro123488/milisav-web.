#define PINCEL pincel_avx2
#include "pincel.inc"
std::unique_ptr<Pintor> pincelAvx2(Hilos& h) { return std::make_unique<pincel_avx2::Pincel>(h); }

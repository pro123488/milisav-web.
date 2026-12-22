// El cerebro sobre la tarjeta gráfica.
#pragma once
#include "nucleo.h"
struct Cerebro;
struct Acelerador { virtual ~Acelerador() {} virtual Txt nombre() = 0; virtual void reiniciar() = 0; virtual void avanzar(const int* ids, int n, int pos, float* sale) = 0; virtual std::shared_ptr<void> guardar(int pos) = 0; virtual void cargar(const std::shared_ptr<void>& m) = 0; };
Acelerador* crearAcelerador(Cerebro& c, Txt& error);

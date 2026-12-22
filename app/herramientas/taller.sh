#!/bin/sh
# Compila las herramientas de taller en Linux. Uso: taller.sh carpeta_salida
set -e; cd "$(dirname "$0")/.."; o="$1"; mkdir -p "$o"; X="-std=c++20 -O3 -ffast-math -fno-finite-math-only -mno-avx512f -c"
g++ $X -mavx2 -mfma -mf16c src/cuentas_avx2.cpp -o "$o/c2.o" & g++ $X -mavx2 -mfma -mf16c -mavxvnni src/cuentas_vnni.cpp -o "$o/c3.o" & g++ -std=c++20 -O3 -ffast-math -fno-finite-math-only -c -mavx512f -mavx512bw -mavx512vl -mavx512dq -mavx512vnni -mfma -mf16c src/cuentas_512.cpp -o "$o/c5.o" &
g++ $X src/cuentas_simple.cpp -o "$o/c0.o" & g++ -std=c++20 -O2 -c src/cerebro.cpp -o "$o/cerebro.o" & g++ -std=c++20 -O2 -c src/nucleo.cpp -o "$o/nucleo.o" & g++ -std=c++20 -O2 -c herramientas/examinar.cpp -o "$o/examinar.o" & g++ -std=c++20 -O2 -c src/tarjeta_nula.cpp -o "$o/tn.o" & wait
g++ -o "$o/examinar" "$o"/c?.o "$o/cerebro.o" "$o/nucleo.o" "$o/examinar.o" "$o/tn.o" -lpthread

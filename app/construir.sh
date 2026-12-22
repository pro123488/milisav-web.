#!/bin/bash
# Construye «Milisav IA.exe» para Windows de 64 bits. Uso: construir.sh carpeta_de_trabajo  (ZIG = orden de Zig; solo se usa para compilar)
set -e; cd "$(dirname "$0")"; o="$1"; mkdir -p "$o"; Z="${ZIG:-zig}"; B="-target x86_64-windows-gnu -std=c++20 -DNDEBUG -fno-sanitize=all -c"; F="-O3 -ffast-math -fno-finite-math-only"; H="src/*.h src/*.inc"
hace() { s="$1"; shift; d="$o/$(basename "$s" .cpp).obj"; if [ ! -f "$d" ] || [ -n "$(find "$s" $H -newer "$d" -print -quit)" ]; then echo "$s"; $Z c++ $B "$@" "$s" -o "$d"; fi; }
cuatro() { while [ "$(jobs -r | wc -l)" -ge 4 ]; do sleep 0.1; done; }
[ -f milisav.ico ] || { g++ -std=c++20 -O2 herramientas/icono.cpp src/lienzo.cpp src/nucleo.cpp -Wl,--unresolved-symbols=ignore-all -lpthread -o "$o/icono"; "$o/icono" milisav.ico; }
P="nucleo regla modelos juegos simulacion vista cerebro ${TARJETA:-tarjeta} taller mente lienzo sonido gl pintor_tarjeta app_datos app_escena app_tareas app_ui ventana"
for f in $P; do cuatro; hace src/$f.cpp -O2 & done
cuatro; hace src/cuentas_simple.cpp $F & cuatro; hace src/pincel_simple.cpp $F -Wno-psabi & cuatro; hace src/pincel_avx2.cpp $F -mavx2 -mfma & cuatro; hace src/cuentas_avx2.cpp $F -mavx2 -mfma -mf16c & cuatro; hace src/cuentas_vnni.cpp $F -mavx2 -mfma -mf16c -mavxvnni & cuatro; hace src/cuentas_512.cpp $F -mavx512f -mavx512bw -mavx512vl -mavx512dq -mavx512vnni -mfma -mf16c &
wait; $Z rc -c 65001 recursos.rc "$o/recursos.res" >/dev/null
L=""; for f in $P cuentas_simple pincel_simple pincel_avx2 cuentas_avx2 cuentas_vnni cuentas_512; do L="$L $o/$f.obj"; done
$Z c++ -target x86_64-windows-gnu -municode -Wl,--subsystem,windows -s -O2 $L "$o/recursos.res" -o "$o/Milisav IA.exe" -lgdi32 -luser32 -lcomdlg32 -ldwmapi -lole32 -luuid -lshell32 -luxtheme -lwinhttp -lwinmm -ladvapi32; ls -la "$o/Milisav IA.exe"

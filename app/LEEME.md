# Milisav IA para Windows

Una IA que vive dentro del computador: conversa, hace juegos y hace modelos 3D. No necesita navegador, cuentas ni otros programas.

- **Dos formas de trabajar:** con tarjeta gráfica (OpenGL 4.3) o solo con el procesador. La aplicación mide las dos y piensa con la más rápida.
- **Dos cerebros:** Listo (2,8 GB, piensa mejor) y Rápido (1,2 GB, contesta enseguida). Se descargan una sola vez; después no hace falta internet.
- **Todo propio y sin librerías:** motor de pensamiento, compresión de los cerebros, ventana, letras, dibujo 3D, simulación de los juegos, sonido e instalador.

## Construir

Hace falta [Zig](https://ziglang.org) solo como compilador:

```bash
ZIG=zig bash app/construir.sh carpeta_de_trabajo
```

## Carpetas

- `src/`: el programa. `cerebro.cpp` y `tarjeta.cpp` son el motor que piensa (procesador y tarjeta gráfica); `cuentas_*.cpp`, las cuentas para cada tipo de procesador.
- `herramientas/`: lo que se usó para comprimir, medir y examinar los cerebros. `comparar.cpp` comprueba que la tarjeta y el procesador piensen lo mismo.

## Los cerebros

Parten de los pesos abiertos de Qwen3.5 (2B y 4B, © Alibaba Cloud, licencia Apache 2.0, ver `LICENCIA-CEREBROS.txt`). Cambios hechos aquí: se convirtieron a un formato propio, se comprimieron a 4 y 8 bits cuidando más los pesos que más importan en textos en español y en código, y se dejaron solo las partes de texto.

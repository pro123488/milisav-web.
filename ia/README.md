# Milisav IA

Una IA de chat que **funciona dentro del navegador, en tu propio equipo**: sin cuentas, sin claves de API, sin
suscripciones y sin un servidor que lea lo que escribes. Usa modelos abiertos **Qwen3.5** (licencia Apache 2.0) que
corren en la tarjeta gráfica del dispositivo gracias a WebGPU.

## Cómo abrirla

La carpeta `ia/` es una página web normal. Con GitHub Pages queda en:

**`https://pro123488.github.io/milisav-web./ia/`**

Para activarlo: en GitHub, **Settings → Pages → Build and deployment → Source: Deploy from a branch**, elige la rama
donde esté la carpeta `ia/` (por ejemplo `main`, después de unir estos cambios) y la carpeta `/ (root)`. En uno o dos
minutos queda en línea.

En tu computador también puedes probarla así (abrir el archivo con doble clic no sirve, porque el navegador exige
https o `localhost` para usar la tarjeta gráfica):

```bash
cd ia
python3 -m http.server 8000
# abre http://localhost:8000
```

## Qué necesita el equipo

- **Navegador con WebGPU**: Chrome o Edge actualizados (Windows, Mac, Linux, Android) o Safari 26 o posterior
  (iPhone, iPad, Mac).
- **Espacio** para guardar el modelo que elijas y **memoria gráfica** suficiente:

| Modelo  | Descarga | Memoria gráfica | Para qué equipo                                   |
|---------|----------|-----------------|---------------------------------------------------|
| Ligera  | 420 MB   | ~1,7 GB         | Teléfonos y equipos sencillos                      |
| Rápida  | 1,1 GB   | ~2,3 GB         | Portátiles, gráficos integrados y teléfonos recientes |
| Potente | 2,4 GB   | ~3,9 GB         | Computadores con tarjeta gráfica dedicada o Mac    |
| Máxima  | 5 GB     | ~6,5 GB         | PC con buena tarjeta gráfica o Mac con 16 GB       |

La página revisa el equipo y marca la recomendada. Cada modelo se descarga **una sola vez**; después abre en segundos y
funciona **sin internet** (también en modo avión). Se puede instalar como app desde el menú del navegador.

## Imágenes y videos

Junto a la caja de texto hay cinco botones: **Chat**, **Imagen**, **Video**, **Juego** y **3D**.

- **Imagen**: describe lo que quieres ver y la IA lo dibuja en tu equipo (512 × 512 píxeles), en uno o dos segundos con una
  buena tarjeta gráfica. «Otra versión» dibuja una variante. Cada imagen se descarga en PNG.
- **Video**: describe el tema. La IA de chat escribe 4 a 6 escenas con sus textos, el motor dibuja cada escena y la página
  las anima (acercamientos, transiciones y textos) en un video vertical, cuadrado u horizontal de unos 15 segundos, que se
  descarga en MP4 (o WebM según el navegador). Son videos animados a partir de imágenes, no grabaciones con movimiento
  real.
- La primera vez se descarga el **motor de imágenes** (2,5 GB), que necesita unos 3 GB más de memoria gráfica y una
  tarjeta gráfica con WebGPU (Chrome o Edge actualizados en un computador). En equipos sin eso, la página lo indica y
  no ofrece la descarga.
- Con un modelo de chat cargado, la IA traduce y mejora tu descripción antes de dibujar. Sin él, escribe la descripción
  en inglés para mejores resultados.
- Las imágenes y videos se guardan en el navegador, con sus conversaciones.

El motor es **SD-Turbo** de Stability AI (Powered by Stability AI), bajo la *Stability AI Community License*: el uso
personal es libre, y el uso comercial (por ejemplo, para publicidad de una marca) también, siempre que el negocio facture
menos de 1 millón de dólares al año y se registre gratis en https://stability.ai/community-license. Ver
`lib/STABILITY-AI-NOTICE.txt`.

## Juegos

Elige **Juego** (o pídelo en el chat: «hazme un juego de…») y di el personaje, el lugar y contra quién. **No hay que
descargar nada** y funciona en casi cualquier equipo, porque usa un **motor de videojuegos propio**, escrito para esta app
y sin librerías: gráficos 3D con luces y sombras, física, cámara, enemigos, jefes, efectos, música y sonido.

- **Ves lo que hace**: el mundo se arma en vivo, con la lista de decisiones (género, mundo, héroe, enemigos…). Después un
  jugador automático lo prueba y, si no logra ganarlo, la IA lo suaviza y vuelve a probar. «Ver qué hizo la IA» lo cuenta
  paso a paso y «Ver jugar a la IA» muestra la partida con lo que va pensando.
- **Seis géneros**: aventura, plataformas, carrera sin fin, batalla, vuelo y disparos, y carreras de carros. Diez mundos.
- **Cambios hablando**: «más difícil», «otro mundo», «ponle un sombrero al héroe», «con jefe final»…
- **Descargar juego** da un archivo `.html` que abre con doble clic, sin internet, para compartirlo.
- Se juega con teclado o con controles táctiles en el teléfono.
- Con un modelo de chat cargado, la IA inventa además el título, la historia y lo que no hayas dicho.
- Los juegos son originales. Si pides uno que ya existe, hace uno propio del mismo estilo.

El motor hace juegos cortos de esos seis géneros; no hace mundos abiertos gigantes ni juegos en línea.

## Modelos 3D

Elige **3D** y describe el objeto: «un gato negro con gafas y corona dorada», «un hoodie rojo con cordones blancos». Trae
**100 diseños** (personajes, animales, vehículos, ropa, comida, muebles, objetos), 20 colores y 12 accesorios que se
combinan. Se gira con el dedo o el ratón, se cambia hablando y se descarga en:

- **GLB**, para Blender, Unity, Godot, Unreal o Roblox Studio.
- **STL**, para imprimir en 3D (80 mm en su lado más largo; las piezas se cruzan entre sí y el programa de impresión las une).
- **Foto** en PNG.

«Hacer un juego con esto» convierte el modelo en el héroe de un juego. Si pides algo que no está en la biblioteca, el
modelo de chat lo arma por partes con formas simples: el resultado es básico, y mejora con Potente o Máxima.

## Aprende de ti

La IA recuerda lo que le cuentas de ti (tu nombre, tu negocio, tus gustos, cómo quieres que te responda) y lo usa en
las siguientes conversaciones. Cuando aprende algo, lo dice debajo de la respuesta («Aprendí: …»). En **Ajustes → Lo que
la IA aprendió de ti** puedes ver todo, agregar datos, borrar uno o «Olvidar todo», o apagar el aprendizaje. Se guarda
solo en tu equipo.

No reentrena el modelo (eso necesitaría un centro de datos): guarda datos y se los recuerda al modelo en cada respuesta,
como la memoria de los asistentes grandes. Con el modelo Ligera no aprende, porque es muy pequeño para hacerlo bien.

## Ahorro de memoria

Activado por defecto (Ajustes → Ahorro de memoria). Si usas un modelo de chat grande (Potente o Máxima) y pasas a
**Imagen** o **Video**, la IA cambia sola a Rápida o Ligera (la que tengas descargada) para dejar lugar al motor de
imágenes, y al volver al **Chat** suelta el motor y recarga tu modelo. Así, en equipos con gráficos integrados, se puede
usar Potente para conversar y también crear imágenes sin quedarse sin memoria.

Además, **entra en reposo**: después de 10 minutos sin usarla (4 si está en otra pestaña) suelta el modelo de chat, y lo
vuelve a cargar sola cuando escribes. El motor de imágenes se suelta a los 2 minutos de salir de ese modo. Los juegos y el
3D dejan de dibujar cuando no se están usando, y bajan la calidad solos si el equipo va lento.

## Qué hace

- Hace **juegos** y **modelos 3D** que se pueden descargar.
- **Cuentas exactas**: sumas, porcentajes y raíces las calcula la página, para que el modelo no se equivoque.
- Conversa, escribe, resume, traduce, explica, hace planes y tablas, y programa (con bloques de código y botón Copiar).
- **Pensar a fondo**: la IA razona paso a paso antes de responder (más lenta, mejor en problemas difíciles). Puedes
  ver cómo lo pensó.
- **Adjuntar archivos de texto** (.txt, .md, .csv, .json, código…) para que los lea, resuma o corrija.
- **Leer en voz alta** las respuestas con las voces del propio equipo.
- **Ajustes**: instrucciones personales (cómo quieres que te responda), creatividad y largo de las respuestas.
- Varias conversaciones guardadas en el navegador, descarga de una conversación en `.md` y borrado de modelos para
  liberar espacio.

## Lo que hay que saber

- Es potente para su tamaño, pero **no es igual a ChatGPT o Claude**, que usan modelos cientos de veces más grandes en
  centros de datos. En datos exactos (fechas, cifras, nombres) puede equivocarse: revísalos.
- **No navega por internet** ni sabe noticias recientes; sabe lo que aprendió en su entrenamiento.
- Recuerda unas **6.000 palabras** de la conversación. En charlas muy largas olvida lo más antiguo; abre una nueva.
- La única vez que se conecta a internet es para descargar la página y el modelo (desde Hugging Face, el repositorio
  público de modelos abiertos; no pide cuenta). Las conversaciones no se envían a ningún lado.
- Las conversaciones se guardan **solo en ese navegador**. Si borras los datos del navegador, se pierden.

## Personalizar

- **Nombre**: busca y reemplaza `Milisav IA` en `index.html` y `manifest.webmanifest`.
- **Colores**: al inicio de los estilos de `index.html`, variables `--bg`, `--sky`, `--pink`…
- **Personalidad por defecto**: función `systemPrompt()` en `index.html`.
- **Ideas de inicio**: lista `SUGS` en `index.html`.

## Archivos

```
index.html             La app completa (diseño y código)
crear.js               Juegos y modelos 3D dentro de la conversación
taller.js              Lo que se le pregunta a la IA, visor 3D, descarga de juegos y cuentas exactas
juegos.js              Motor de juegos: reglas, física, jugador automático, sonido y pantalla
modelos3d.js           Biblioteca de diseños, accesorios y descarga en GLB y STL
motor3d.js             Motor gráfico propio (WebGL2): formas, luces y sombras
imagen.js              Motor de imágenes: tokenizador y generación con SD-Turbo
media.js               Descarga del motor, guardado de imágenes y armado de videos
worker.js              Corre el modelo en segundo plano para que la página no se congele
sw.js                  Guarda la página para que abra sin internet
manifest.webmanifest   Datos para instalarla como app
icon*.png, icon.svg    Íconos
lib/web-llm.js         Motor WebLLM 0.2.89 (Apache 2.0), incluido para no depender de otros sitios
lib/ort.*              ONNX Runtime Web 1.31.1 (MIT), para el motor de imágenes
fonts/                 Tipografía Hanken Grotesk (OFL)
```

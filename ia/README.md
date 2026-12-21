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
| Rápida  | 1,1 GB   | ~2,3 GB         | Portátiles y teléfonos recientes                   |
| Potente | 2,4 GB   | ~3,9 GB         | La mayoría de computadores (recomendada)           |
| Máxima  | 5 GB     | ~6,5 GB         | PC con buena tarjeta gráfica o Mac con 16 GB       |

La página revisa el equipo y marca la recomendada. Cada modelo se descarga **una sola vez**; después abre en segundos y
funciona **sin internet** (también en modo avión). Se puede instalar como app desde el menú del navegador.

## Qué hace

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
worker.js              Corre el modelo en segundo plano para que la página no se congele
sw.js                  Guarda la página para que abra sin internet
manifest.webmanifest   Datos para instalarla como app
icon*.png, icon.svg    Íconos
lib/web-llm.js         Motor WebLLM 0.2.89 (Apache 2.0), incluido para no depender de otros sitios
fonts/                 Tipografía Hanken Grotesk (OFL)
```

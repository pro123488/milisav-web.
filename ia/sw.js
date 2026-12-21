// Guarda la página en el equipo para que abra sin internet.
// Los modelos de IA los guarda aparte la propia librería (WebLLM), en el almacenamiento del navegador.
const CACHE = "ia-v4";
const SHELL = ["./", "./index.html", "./worker.js", "./media.js", "./imagen.js", "./crear.js", "./taller.js", "./juegos.js", "./modelos3d.js", "./motor3d.js", "./lib/web-llm.js", "./fonts/hanken-latin.woff2", "./fonts/hanken-latin-ext.woff2", "./icon.svg", "./icon-192.png", "./manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("ia-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero responde con lo guardado (rápido y sin internet) y por detrás trae la versión nueva.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r }).catch(() => hit || Response.error());
    if (hit) { e.waitUntil(net.catch(() => {})); return hit }
    return net;
  }));
});

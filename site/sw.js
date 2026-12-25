// Radar JFlândia: guarda uma cópia para abrir mesmo sem internet.
// Sempre tenta a versão nova primeiro (os dados mudam todo dia); só usa a cópia se estiver offline.
const CACHE = "jflandia-v1";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin || /\.mp4$/.test(new URL(req.url).pathname)) return; // vídeo vai direto, sem guardar cópia
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then(cache => cache.put(req, c)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match("./")))
  );
});

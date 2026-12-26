const CACHE_NAME = "boxing-home-shell-v9";
const APP_BASE = new URL(".", self.location.href).pathname;
const appAsset = (path = "") => `${APP_BASE}${path}`;
const APP_SHELL = [
  appAsset(),
  appAsset("index.html"),
  appAsset("manifest.webmanifest"),
  appAsset("favicon.svg"),
  appAsset("icon-192.png"),
  appAsset("icon-512.png"),
  appAsset("apple-touch-icon.png"),
  appAsset("boxing-home-catalog.js"),
  appAsset("boxing-home-catalog.css"),
  appAsset("boxing-home-catalog.json"),
  appAsset("fundamentos-3d.html"),
  appAsset("bh-cloud.js"),
  appAsset("bh-avancada.js"),
  appAsset("bh-trilha.js"),
  appAsset("bh-evolucao.js"),
  appAsset("bh-cond.js"),
  appAsset("bh-anim.js"),
  appAsset("bh-treinos.js"),
  appAsset("bh-planos.js"),
  appAsset("bh-semana.js"),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() =>
          caches
            .match(event.request)
            .then((cached) => cached || caches.match(appAsset("index.html")) || caches.match(appAsset())),
        ),
    );
    return;
  }

  const isAsset = /\.(js|css|png|svg|woff2?|webmanifest|json)$/i.test(url.pathname);
  if (isAsset) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const fetched = fetch(event.request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || fetched;
      }),
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});

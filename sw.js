// Fresh files when online, the saved copy when offline or on slow wifi.
const CACHE = "boardgen-3";
const FILES = [
  "./", "index.html", "styles/app.css", "fonts/gabarito.woff2", "manifest.webmanifest",
  "js/app.js", "js/board.js", "js/art.js", "js/life.js", "js/water.js", "js/view2d.js", "js/view3d.js", "vendor/three.min.js",
  "images/icons/app-32.png", "images/icons/app-180.png", "images/icons/app-192.png", "images/icons/app-512.png",
  "mini-games/index.html", "mini-games/mini-games.css", "mini-games/shared.js", "mini-games/players.js", "mini-games/faces.js",
  "mini-games/art/glass.svg", "mini-games/art/mug.svg", "mini-games/art/moon.svg", "mini-games/art/stars.svg", "mini-games/art/hills.svg",
  "mini-games/art/imposter-cover.svg", "mini-games/art/mafia-cover.svg",
  "mini-games/imposter/index.html", "mini-games/imposter/app.js", "mini-games/imposter/game.js", "mini-games/imposter/manifest.webmanifest",
  "mini-games/mafia/index.html", "mini-games/mafia/app.js", "mini-games/mafia/game.js", "mini-games/mafia/art.js", "mini-games/mafia/manifest.webmanifest",
  "images/icons/imposter-32.png", "images/icons/imposter-180.png", "images/icons/mafia-32.png", "images/icons/mafia-180.png",
];

addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => skipWaiting()));
});
addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => clients.claim()));
});
addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request).then((r) => { if (r.ok) cache.put(request, r.clone()); return r; });
    if (!saved) return fresh;
    const slow = new Promise((resolve) => setTimeout(resolve, 2500, saved));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});

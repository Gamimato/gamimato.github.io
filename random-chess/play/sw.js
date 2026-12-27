const PREFIX = "random-chess@", CACHE = PREFIX + "dba1415d899c";
const FILES = ["./", "favicon.png", "fonts/body-regular.woff2", "fonts/body-semibold.woff2", "fonts/title-bold.woff2", "icons/icon-192.png", "img/gamimato-button-pressed.svg", "img/gamimato-button.svg", "js/draw.js", "js/game.js", "js/input.js", "js/layout.js", "js/main.js", "js/pieces.js", "js/reader.js", "js/rules.js", "js/scenes/game-scene.js", "js/scenes/story-scene.js", "js/scenes/story-text.js", "js/start-positions.js", "licenses.txt"];
// One file at a time, so an interrupted download carries on at the next visit.
addEventListener("install", e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  for (const f of FILES)
    if (!await cache.match(f)) await cache.add(new Request(f, { cache: "no-cache" }));
  await skipWaiting();
})()));
addEventListener("activate", e => e.waitUntil(caches.keys().then(keys => Promise.all(
  keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))));
addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(registration.scope)) return;
  const key = e.request.mode === "navigate" ? "./" : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }))
    .then(hit => hit || fetch(e.request)));
});

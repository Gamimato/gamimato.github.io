const PREFIX = "year-in-review@", CACHE = PREFIX + "d971a7610c1c";
const FILES = ["./", "emoji.js", "fonts/Anton-400-latin-ext.woff2", "fonts/Anton-400-latin.woff2", "fonts/Anton-400-vietnamese.woff2", "fonts/BeVietnamPro-500-latin-ext.woff2", "fonts/BeVietnamPro-500-latin.woff2", "fonts/BeVietnamPro-500-vietnamese.woff2", "fonts/BeVietnamPro-700-latin-ext.woff2", "fonts/BeVietnamPro-700-latin.woff2", "fonts/BeVietnamPro-700-vietnamese.woff2", "fonts/Fraunces-700-latin-ext.woff2", "fonts/Fraunces-700-latin.woff2", "fonts/Fraunces-700-vietnamese.woff2", "fonts/OFL-anton.txt", "fonts/OFL-bevietnampro.txt", "fonts/OFL-fraunces.txt", "fonts/OFL-phudu.txt", "fonts/Phudu-800-latin-ext.woff2", "fonts/Phudu-800-latin.woff2", "fonts/Phudu-800-vietnamese.woff2", "fonts/fonts.css", "gamimato-pressed.svg", "gamimato.svg", "posters.js"];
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

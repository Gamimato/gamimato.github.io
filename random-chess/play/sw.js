const PREFIX = "random-chess@", CACHE = PREFIX + "84ac9b4851e6";
const FILES = ["./", "assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/assets/fonts/BeVietnamPro-Regular.ttf", "assets/assets/fonts/BeVietnamPro-SemiBold.ttf", "assets/assets/fonts/Merriweather-Bold.ttf", "assets/assets/img/gamimato-button-pressed.png", "assets/assets/img/gamimato-button.png", "assets/FontManifest.json", "assets/fonts/fallback/Roboto-Regular.ttf", "assets/fonts/MaterialIcons-Regular.otf", "assets/packages/material_ui/shaders/ink_sparkle.frag", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "canvaskit/canvaskit.js", "canvaskit/canvaskit.wasm", "favicon.png", "flutter.js", "flutter_bootstrap.js", "icons/Icon-192.png", "icons/Icon-512.png", "icons/Icon-maskable-192.png", "icons/Icon-maskable-512.png", "licenses.txt", "main.dart.js", "version.json"];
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

"""Copy a game's web build into this site.

    python tools/publish.py <slug> <build folder>

The build is any static folder with an index.html that uses relative paths.
This replaces <slug>/play/, points the page at the game's own manifest, and
writes a service worker so the game starts offline. Run it again for every
new build. A game is closed in Vietnam. An item with `kind: app` in the front
matter of <slug>/index.html is open everywhere. Self-check: python tools/publish.py --test
"""
import hashlib, json, re, shutil, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# The site supplies these, so an engine's own copies are left out.
SKIP = {"manifest.json", "index.manifest.json", "flutter_service_worker.js",
        "index.service.worker.js", "index.offline.html", "sw.js"}
SKIP_SUFFIX = (".map", ".symbols")

# Where the games may not be played, a game sends people to its page, which says why
CLOSED = "<script>" + (ROOT / "_includes/closed.js").read_text(encoding="utf-8") + """if (document.documentElement.matches(".closed")) {
  document.documentElement.hidden = true;
  location.replace("../");
}</script>
"""

HEAD = """<!-- site -->
<link rel="manifest" href="../manifest.webmanifest">
<link rel="apple-touch-icon" href="../icons/apple-touch-icon.png">
<script>if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js"));
  // A new version just arrived: show it at once, unless someone is already playing.
  // A page that is still loading always reloads, because the rest of its files are gone.
  let loading = true;
  addEventListener("DOMContentLoaded", () => loading = false);
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (loading || document.querySelector("#loading, #wait") || navigator.userActivation?.hasBeenActive === false) location.reload();
  });
}</script>
<script src="../../stats.js" defer></script>
<!-- /site -->
"""

# Cache Storage is shared by the whole web address, so only this game's caches
# are ever deleted. A new version takes over as soon as it is downloaded: an
# untouched page reloads into it, a game in progress goes on and the next visit
# is new. Waiting for every old tab to close kept people on old versions for days.
# A game that goes on loading after its page is ready needs an element with the id
# `loading` or `wait` on the page until it can be played.
SW = """const PREFIX = %s, CACHE = PREFIX + %s;
const FILES = %s;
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
"""


def is_app(game):
    """Only a page that says so is an app. Anything else, also a missing page, counts as a game."""
    page = game / "index.html"
    front = re.match(r"---\n(.*?)\n---", page.read_text(encoding="utf-8"), re.S) if page.is_file() else None
    return bool(front and re.search(r"^kind:[ \t]*app[ \t]*$", front[1], re.M))


def publish(slug, build, root=ROOT):
    build, game = Path(build).resolve(), root / slug
    if not re.fullmatch(r"[a-z0-9-]+", slug) or not (game / "manifest.webmanifest").is_file():
        sys.exit(f"Unknown game '{slug}': there is no {slug}/manifest.webmanifest")
    if not (build / "index.html").is_file():
        sys.exit(f"No index.html in {build}")

    files = {}
    for path in sorted(p for p in build.rglob("*") if p.is_file()):
        rel = path.relative_to(build)
        if rel.as_posix() in SKIP or path.name.endswith(SKIP_SUFFIX) or path.name.startswith("."):
            continue
        if any(part[0] in "_#~." for part in rel.parts):
            sys.exit(f"GitHub Pages does not serve {rel}: rename it in the build")
        if path.stat().st_size > 100 * 1024 * 1024:
            sys.exit(f"GitHub refuses files over 100 MB: {rel}")
        files[rel.as_posix()] = path.read_bytes()

    html = files["index.html"].decode("utf-8")
    html = re.sub(r"<!-- site -->.*?<!-- /site -->\n", "", html, flags=re.S)  # already published once
    html = re.sub(r"<link\b[^>]*\brel=[\"']?(?:manifest|apple-touch-icon)\b[^>]*>\s*", "", html, flags=re.I)
    html = re.sub(r"<base\b[^>]*>", '<base href="./">', html, flags=re.I)
    absolute = re.search(r"\b(?:src|href)=[\"']/(?!/)[^\"']*", html)
    if absolute:
        sys.exit(f"index.html must use relative paths, found {absolute[0]}")
    # A game that brings its own Umami would count every visit twice
    head = HEAD.replace('<script src="../../stats.js" defer></script>\n', "") if "cloud.umami.is" in html else HEAD
    if not is_app(game):
        head = head.replace("<!-- site -->\n", "<!-- site -->\n" + CLOSED)
    html, n = re.subn(r"</head>", lambda m: head + m[0], html, count=1, flags=re.I)
    if not n:
        sys.exit("index.html has no </head>")
    files["index.html"] = html.encode("utf-8")

    digest = hashlib.sha256()
    for name, data in files.items():
        digest.update(name.encode() + b"\0" + hashlib.sha256(data).digest())
    names = ["./"] + [n for n in files if n != "index.html"]
    files["sw.js"] = (SW % (json.dumps(slug + "@"), json.dumps(digest.hexdigest()[:12]),
                            json.dumps(names, ensure_ascii=False))).encode("utf-8")

    play = game / "play"
    if play.exists():
        shutil.rmtree(play)
    for name, data in files.items():
        (play / name).parent.mkdir(parents=True, exist_ok=True)
        (play / name).write_bytes(data)
    size = sum(map(len, files.values())) / 1e6
    print(f"{slug}/play: {len(files)} files, {size:.1f} MB, {'app, open everywhere' if is_app(game) else 'closed in Vietnam'}")


def test():
    with tempfile.TemporaryDirectory() as tmp:
        root, build = Path(tmp, "site"), Path(tmp, "build")
        (root / "g").mkdir(parents=True), (build / "a").mkdir(parents=True)
        (root / "g/manifest.webmanifest").write_text("{}")
        page = '<head><base href="/"><link rel="manifest" href="manifest.json"></head>'
        (build / "index.html").write_text(page)
        (build / "manifest.json").write_text("{}")
        (build / "a/b.js").write_text("1")
        publish("g", build, root)
        out, first = (root / "g/play/index.html").read_text(), (root / "g/play/sw.js").read_text()
        assert "manifest.json" not in out and '<base href="./">' in out
        assert '["./", "a/b.js"]' in first and not (root / "g/play/manifest.json").exists()
        publish("g", root / "g/play", root)  # publishing a published game changes nothing
        assert (root / "g/play/index.html").read_text() == out and (root / "g/play/sw.js").read_text() == first
        assert "stats.js" in out and "Ho_Chi_Minh" in out
        for front, closed in (("kind: app", False), ("kind: game", True), ("kind: simulator", True), ("title: x", True)):
            (root / "g/index.html").write_text(f"---\nlayout: item\n{front}\n---\nkind: app\n")
            publish("g", root / "g/play", root)  # changing the kind and publishing again is enough
            assert ("Ho_Chi_Minh" in (root / "g/play/index.html").read_text()) == closed, front
        (build / "index.html").write_text(page + "<script src='https://cloud.umami.is/script.js'></script>")
        publish("g", build, root)
        assert "stats.js" not in (root / "g/play/index.html").read_text()
        (build / "a/b.js").write_text("2")
        publish("g", build, root)
        assert (root / "g/play/sw.js").read_text() != first
        for bad in ('<head><script src="/x.js"></script></head>', "<p>no head</p>"):
            (build / "index.html").write_text(bad)
            try:
                publish("g", build, root)
            except SystemExit:
                continue
            raise AssertionError(bad)
        assert (root / "g/play/a/b.js").exists()  # a refused build leaves the old one alone
    print("ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--test"]:
        test()
    elif len(sys.argv) == 3:
        publish(*sys.argv[1:])
    else:
        sys.exit(__doc__)

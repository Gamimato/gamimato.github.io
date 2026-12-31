# Gamimato

The Gamimato website: one place for interactive things to learn from. An item can be a game, a simulator or an app. Each one runs in the browser and installs as its own app.

Three promises hold for everything here: **No Ads, 100% Free. Real Fun, Real Learning. Crafted with Care, Made with Love.** Their wording lives in `_data/promises.yml`.

GitHub Pages builds it from `main`, so a push to `main` publishes it at https://gamimato.com/.

## Where things are

| Address | What it is | Who changes it |
|---|---|---|
| `/` | Home page with every item | site |
| `/<game>/` | The item's page, with Play and Install. `<game>` is the folder of any item, also of a simulator or an app | site, text in `<game>/index.html` |
| `/<game>/manifest.webmanifest`, `/<game>/icons/` | The installed app's name, colours and icons | the game |
| `/<game>/play/` | The game itself. Written by `tools/publish.py`, never by hand | the game |
| `/privacy/` | The one privacy policy, for the site and every item. The app stores link here. Update it before anything new is counted | site |
| `/games-privacy/`, `/zombie-escape/privacy/` | Older policy addresses, linked from games and app stores. They forward to `/privacy/`. Keep them | site |

Items: `zombie-escape`, `random-chess`, `o-an-quan` (games), `product-manager-sim` (simulator) and `year-in-review` (app). An item's Play button appears once its `play/` folder is in the site.

## Publish a build

1. Make a static web build with an `index.html` and relative paths.
2. In your own clone of this repo, on a new branch: `python tools/publish.py <game> <build folder>`
3. Commit only the `<game>/` folder and push your branch. The site's maintainer tests it and merges it into `main`.

Commit as `Gamimato <gamimatovn@gmail.com>`: run `git config user.name Gamimato` and `git config user.email gamimatovn@gmail.com` once in your clone.

The script replaces `play/`, adds the manifest link and app icon to the page, and writes the service worker.

## Rules that keep the games separate

- **Identity.** Each manifest has its own `id` (the folder name), `scope` `./` and `start_url` `./play/`. Never change an `id`. The home page has no manifest, because an app covering `/` would swallow the games.
- **Service worker.** Only the generated `play/sw.js`, which covers `play/`. Turn the engine's own one off. A new version takes over as soon as it is downloaded: an untouched page reloads into it, and a game in progress goes on until the next visit. So a build must load all its code at the start; check that before you publish it. A game that goes on loading after its page is ready needs an element with the id `loading` or `wait` on the page until it can be played.
- **Saved data.** All games share one web address, so they share its storage. Start every key or database name with the folder name. Never call `localStorage.clear()` or delete caches you did not make.
- **Paths.** Relative only. The site must work in a folder and at the root of a domain.
- **No special headers.** GitHub Pages cannot send COOP or COEP, so no `SharedArrayBuffer`: export Godot without thread support.
- **Everything local.** No fonts, engines or scripts from another server except Umami, or the game will not start offline.
- **Size.** 100 MB per file is GitHub's limit. Every build stays in git history, so publish releases, not every test build.
- **Credit.** Each item's menu screen has the shared Gamimato button, with the logo, in the bottom right corner. It opens https://gamimato.com/ in a new window.
- **The three promises** above. No ads and no payments, ever.
- **Two languages.** Every page holds both: put English in class `en` and Vietnamese in class `vi`, or use `{% include t.html en="…" vi="…" %}`.

## Game or app: closed or open in Vietnam

The `kind` in the front matter of an item's `index.html` decides:

| `kind` | In Vietnam |
|---|---|
| `app` | Open, like everywhere else |
| `game`, `simulator`, any other kind, or none | Closed |

Use `app` only for something that is not a game. After changing a `kind`, publish the item again, because its build holds its own copy of the block: `python tools/publish.py <item> <item>/play`.

One person may not release games to the public in Vietnam, so nobody there can play a game from this site. `_includes/closed.js` decides, from the time zone of the device. The website loads it on every page except an app's, and `tools/publish.py` copies it into every game, because a game also opens from its own address and offline. In Vietnam a game sends people to its page, which shows why and an email button (`_includes/invite.html`, address `email` in `_config.yml`).

In Vietnam, a game opens only when its address ends in `?why=tolearn`. Nothing is remembered, so the same address without it is closed again, also for an invited tester. An installed app starts without it, so testers play in the browser. Send the link to testers in person, and never put it on a page.

- **Publish with the latest `tools/publish.py`.** Pull `main` first: an older copy publishes a game without the block.
- **After changing `closed.js`,** publish every game again: `python tools/publish.py <game> <game>/play`.
- To see what people in Vietnam see, set the time zone to Asia/Ho_Chi_Minh in the Sensors panel of Chrome's developer tools.

## Statistics

`stats.js` counts visits with Umami and is added to every page, also to `play/` by the publish script. A game only reports plays, through one function that is safe to call offline:

    window.track?.("game_start", { mode: "one player" })

| Event | When | Data, besides `game` |
|---|---|---|
| `game_start` | A new game or level begins | `mode`, or `level` as a number |
| `level_complete` | A level is won | `level` |
| `game_finish` | A match ends, or the last level is won | `mode` and `result` where they apply |
| `install` | Sent by `stats.js`. Games do not send it | |

`stats.js` adds `game` to every event, so games do not send it. Its value is the game's folder name, such as `o-an-quan`, and it comes from the page address. In Umami, open an event and its `game` property to see the count per game. Never send names, typed text or ids. Umami counts each piece of data as one more event, so keep to these. On localhost nothing is sent and the events show in the console. Open any page with `?track=off` to stop counting your own visits in that browser.

If a game needs events of its own, start their names with `oaq_` (O An Quan), `chess_` (Random Chess) or `zombie_` (Zombie Escape).

Product Manager Simulator sends `game_start` and `game_finish` with `game` set to `product-manager-sim`, and its own events start with `pm_`. It has its own copy of Umami, so the publish script leaves `stats.js` out there.

## Logo

To change it, replace `img/logo.svg` (on white) and `img/logo-white.svg` (on red), both with the name in them, `img/icon.svg`, `img/icon-small.svg` (browser tabs, wider gaps), `img/mark.svg` (the large tomato on the home page), `favicon.ico`, `apple-touch-icon.png` and `img/share.png`. Its width is set at `.brand img` in `style.css`.

## Contact address

Change `email` in `_config.yml`. Every page takes it from there.

## Add an item

Copy an item's folder without `play/`, then change `index.html`, the manifest and the icons. The home page picks it up by its `layout: item`. Its `cover.png` is 1200 x 630. Its screenshots go in `shots/`, 1280 x 720, and are listed with their captions under `shots` in the front matter. For 720 x 900 ones, add `shots_tall: true`. A screenshot with words in it can have a Vietnamese version, named in `file_vi`. In the front matter, `color` is the item's own background and needs white text to read well on it, `who` finishes "Game for …". `title_vi` is its Vietnamese name, if it has one. `tags` lists the labels that fit it, from `_data/tags.yml`. Every item teaches something, so each has `learn`, which finishes "You practise …". Its `kind` is `game`, `simulator` or `app`, and only an `app` is open in Vietnam. For another kind, add a line to `_data/kinds.yml`.

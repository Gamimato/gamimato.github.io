// Starts the game: one canvas, two scenes, and a new picture only when something changes.
import { loadAssets, COLORS } from "./draw.js";
import { Game } from "./game.js";
import { listen } from "./input.js";
import { Reader } from "./reader.js";
import { GameScene } from "./scenes/game-scene.js";
import { StoryScene } from "./scenes/story-scene.js";

const canvas = document.querySelector("canvas"), ctx = canvas.getContext("2d", { alpha: false });
const safeArea = document.querySelector("#safe-area");

const app = {
  canvas,
  items: [],
  pressed: null,
  hover: null,
  focused: null,
  // On a phone or tablet, the players sit on opposite sides of the device. In a
  // browser on a computer, they sit side by side. An iPad calls itself a Mac.
  faceToFace: /Android|iPhone|iPad|iPod/.test(navigator.userAgent)
    || navigator.platform.startsWith("Mac") && navigator.maxTouchPoints > 2,
  invalidate() { changed = true; schedule(0); },
  // The home page is two folders up from the game, whatever the site's address.
  openSite: () => window.open("../../", "_blank", "noopener"),
  // With a place in the browser's history, so that the phone's back button closes the story.
  openStory() { history.pushState({ story: true }, ""); showScene(); },
  closeStory: () => history.back(),
  back() { if (app.scene === story) app.closeStory(); else gameScene.close(); },
};

const gameScene = new GameScene(app, new Game());
let story = null, changed = true, timer = 0, frame = 0;

function showScene() {
  story = history.state?.story ? story ?? new StoryScene(app) : null;
  app.scene = story ?? gameScene;
  app.pressed = app.hover = null;
  app.invalidate();
}

const reader = new Reader(document.querySelector("#reader"), id => { app.focused = id; app.invalidate(); });

function readScreen() {
  const css = getComputedStyle(safeArea), px = side => parseFloat(css[`padding${side}`]) || 0;
  return {
    w: canvas.clientWidth, h: canvas.clientHeight, dpr: devicePixelRatio,
    safe: { top: px("Top"), right: px("Right"), bottom: px("Bottom"), left: px("Left") },
    // How much larger the player has set the text in the browser.
    text: parseFloat(getComputedStyle(document.documentElement).fontSize) / 16,
  };
}

/** Asks for one new picture after `wait` milliseconds, or never. */
function schedule(wait) {
  clearTimeout(timer);
  if (wait === 0) frame ||= requestAnimationFrame(draw);
  else if (wait < Infinity) timer = setTimeout(() => schedule(0), wait);
}

function draw() {
  frame = 0;
  const { scene } = app, now = performance.now();
  if (changed) {
    changed = false;
    const screen = readScreen();
    const width = Math.round(screen.w * screen.dpr), height = Math.round(screen.h * screen.dpr);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    scene.layout(ctx, screen);
    app.items = scene.items();
    reader.show(app.items, scene.language);
  }
  const { w, h } = scene.screen;
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, w, h);
  scene.draw(ctx, now, app);
  drawFocus();
  document.querySelector("#loading")?.remove();
  if (!document.hidden) schedule(scene.wait(performance.now()));
}

/** The ring around the item that has the keyboard. */
function drawFocus() {
  const item = app.items.find(i => i.id === app.focused);
  if (!item) return;
  const { x, y, w, h } = item.rect, square = item.kind === "square", out = square ? -3 : 1;
  const radius = square ? 0 : item.id === "site" ? h / 2 + 4 : 8;
  for (const [color, width] of [["#1d1d1d", 6], ["#fff", 2.5]]) {
    ctx.beginPath();
    ctx.roundRect(x - out, y - out, w + 2 * out, h + 2 * out, radius);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

await loadAssets();
listen(app);
new ResizeObserver(app.invalidate).observe(canvas);
new ResizeObserver(app.invalidate).observe(safeArea);
addEventListener("resize", app.invalidate);
addEventListener("popstate", showScene);
document.addEventListener("visibilitychange", app.invalidate);
showScene();

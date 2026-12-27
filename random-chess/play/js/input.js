// Mouse, touch and keyboard. Finds the item under the finger and tells the scene.
import { inside } from "./layout.js";

/**
 * @param app { canvas, scene, items, pressed, hover, invalidate }: `scene` and `items` change all the time
 */
export function listen(app) {
  const { canvas } = app;
  /** The finger or button that is down: { id, item, x, y, mode: "tap" | "drag" | "scroll" | "none", speed } */
  let press = null, glide = 0;

  // What scrolls under the title bar cannot be tapped there.
  const find = (x, y) => app.items.findLast(item => item.act && !item.disabled && inside(item.rect, x, y)
    && !(item.scrolls && y < app.scene.at.box.y));
  const set = (key, value) => { if (app[key] !== value) { app[key] = value; app.invalidate(); } };

  function scrollBy(distance) {
    const { scene } = app, before = scene.scroll;
    scene.scroll = Math.max(0, Math.min(scene.maxScroll, before + distance));
    if (scene.scroll !== before) app.invalidate();
    return scene.scroll !== before;
  }

  /** After a quick swipe, the page glides on and slows down. */
  function startGlide(speed) {
    let last = performance.now();
    const step = now => {
      const time = now - last;
      last = now;
      speed *= Math.exp(-time / 325);
      if (Math.abs(speed) > 0.02 && scrollBy(speed * time)) glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  }

  canvas.addEventListener("pointerdown", e => {
    if (press || e.button > 0) return;
    cancelAnimationFrame(glide);
    canvas.setPointerCapture(e.pointerId);
    const item = find(e.offsetX, e.offsetY);
    press = { id: e.pointerId, item, x: e.offsetX, y: e.offsetY, mode: "tap", speed: 0, time: e.timeStamp };
    if (item && item.kind !== "square") set("pressed", item.id);
  });

  canvas.addEventListener("pointermove", e => {
    const { offsetX: x, offsetY: y } = e;
    if (!press) {
      const item = e.pointerType === "mouse" ? find(x, y) : null;
      canvas.style.cursor = item?.act ? "pointer" : "";
      set("hover", item && item.kind !== "square" ? item.id : null);
      return;
    }
    if (e.pointerId !== press.id) return;
    if (press.mode === "tap" && Math.hypot(x - press.x, y - press.y) > (e.pointerType === "mouse" ? 3 : 12)) {
      set("pressed", null);
      press.mode = app.scene.startDrag?.(press.item, press.x, press.y) ? "drag" : app.scene.maxScroll > 0 ? "scroll" : "slide";
    }
    if (press.mode === "drag") app.scene.moveDrag(x, y);
    if (press.mode === "scroll") {
      const distance = (press.lastY ?? press.y) - y, time = Math.max(1, e.timeStamp - press.time);
      scrollBy(distance);
      press.speed = 0.6 * press.speed + 0.4 * distance / time;
      press.lastY = y;
      press.time = e.timeStamp;
    }
  });

  const release = (e, cancelled) => {
    if (e.pointerId !== press?.id) return;
    const { mode, item, speed, time } = press;
    press = null;
    set("pressed", null);
    const under = cancelled ? null : find(e.offsetX, e.offsetY);
    if (mode === "drag") app.scene.endDrag(under);
    // A small slip of the finger over the edge of a button is still a tap.
    else if (under?.act && under.id === item?.id && mode !== "scroll") under.act();
    else if (mode === "scroll" && !cancelled && e.timeStamp - time < 60) startGlide(speed);
  };
  canvas.addEventListener("pointerup", e => release(e, false));
  canvas.addEventListener("pointercancel", e => release(e, true));
  canvas.addEventListener("pointerleave", () => set("hover", null));
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("wheel", e => {
    if (e.ctrlKey) return; // Zoom.
    cancelAnimationFrame(glide);
    scrollBy(e.deltaY * [1, 25, app.scene.at.box.h][e.deltaMode]);
  }, { passive: true });

  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") return void app.back();
    const page = app.scene.at.box.h - 120;
    const distance = { ArrowDown: 60, ArrowUp: -60, PageDown: page, PageUp: -page, Home: -1e6, End: 1e6 }[e.key];
    // On the board, the arrow keys go from square to square.
    if (distance && !e.defaultPrevented) scrollBy(distance);
  });
}

// A layer of real buttons and texts over the canvas, that nobody sees. Screen
// readers and the keyboard use it. Fingers and the mouse go through it to the canvas.

const TAGS = { button: "button", square: "button", link: "a", heading: "h2", text: "p", status: "p" };

export class Reader {
  #elements = new Map();
  #square = "e2"; // Tab stops at one square only. The arrow keys go to the others.

  /** @param onFocus tells which item has the keyboard, or null */
  constructor(layer, onFocus) {
    this.layer = layer;
    layer.addEventListener("focusin", e => {
      if (e.target.dataset.kind === "square") this.#tabStop(e.target.id);
      onFocus(e.target.matches(":focus-visible") ? e.target.id : null);
    });
    layer.addEventListener("focusout", () => onFocus(null));
    layer.addEventListener("keydown", e => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!step || e.target.dataset?.kind !== "square") return;
      e.preventDefault();
      const [file, rank] = e.target.id;
      const next = String.fromCharCode(file.charCodeAt(0) + step[0]) + (+rank + step[1]);
      this.#elements.get(next)?.focus();
    });
  }

  #tabStop(id) {
    const old = this.#elements.get(this.#square), now = this.#elements.get(id);
    if (old) old.tabIndex = -1;
    if (now) now.tabIndex = 0;
    this.#square = id;
  }

  /** Makes the layer the same as the picture. */
  show(items, language) {
    this.layer.lang = language;
    const old = this.#elements;
    this.#elements = new Map();
    let place = this.layer.firstChild;
    for (const item of items) {
      if (!TAGS[item.kind]) continue;
      let element = old.get(item.id);
      if (element?.dataset.kind !== item.kind) element = this.#make(item);
      else old.delete(item.id);
      this.#elements.set(item.id, element);
      if (element === place) place = place.nextSibling;
      else this.layer.insertBefore(element, place);
      this.#update(element, item);
    }
    for (const element of old.values()) element.remove();
  }

  #make(item) {
    const element = document.createElement(TAGS[item.kind]);
    element.id = item.id;
    element.dataset.kind = item.kind;
    if (item.kind === "link") Object.assign(element, { href: "../../", target: "_blank", rel: "noopener" });
    else if (item.act) element.addEventListener("click", () => element.item.act());
    if (item.kind === "square") element.tabIndex = item.id === this.#square ? 0 : -1;
    if (item.kind === "status") element.setAttribute("role", "status");
    return element;
  }

  #update(element, item) {
    element.item = item;
    if (item.lang) element.lang = item.lang;
    const { x, y, w, h } = item.rect;
    const style = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    if (element.style.cssText !== style && element.place !== style) element.style.cssText = element.place = style;
    if (element.textContent !== item.label) element.textContent = item.label;
    if (item.kind === "button") element.disabled = !!item.disabled;
    for (const state of ["pressed", "expanded"])
      if (state in item) element.setAttribute(`aria-${state}`, item[state]);
  }
}

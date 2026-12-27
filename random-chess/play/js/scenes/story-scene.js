// Where the game comes from and how each mode works.
import { storyLayout } from "../layout.js";
import * as d from "../draw.js";
import { Chess } from "../rules.js";
import { MODES } from "../start-positions.js";
import { STORY } from "./story-text.js";

const { COLORS } = d;
// The language that the player chose on the site. The site and all its games share this key.
const LANGUAGE_KEY = "gamimato/lang";

function savedLanguage() {
  try { return localStorage.getItem(LANGUAGE_KEY); } catch { return null; }
}

export class StoryScene {
  scroll = 0;
  // A new mix each time, as an example of what the game does.
  chess = new Chess(MODES[0].start());
  language = (savedLanguage() ?? navigator.language).startsWith("vi") ? "vi" : "en";

  /** @param app { invalidate, closeStory, openSite } */
  constructor(app) { this.app = app; }

  get title() { return STORY[this.language].title; }

  #switchLanguage() {
    this.language = this.language === "vi" ? "en" : "vi";
    try { localStorage.setItem(LANGUAGE_KEY, this.language); } catch { /* Storage is blocked: not kept. */ }
    this.app.invalidate();
  }

  layout(ctx, screen) {
    this.screen = screen;
    this.barText = Math.min(screen.text, 1.34);
    const story = STORY[this.language];
    this.at = storyLayout(screen, story, d.measure(ctx, story.other, "button", this.barText) + 24,
      (text, style) => d.measure(ctx, text, style, screen.text));
    this.maxScroll = this.at.maxScroll;
    this.scroll = Math.min(this.scroll, this.maxScroll);
  }

  items() {
    const { at, app } = this, story = STORY[this.language];
    const top = at.view.y - this.scroll;
    return [
      ...at.blocks.filter(b => b.lines).map((b, i) => ({
        id: `text-${i}`, kind: b.kind === "heading" ? "heading" : "text", label: b.text,
        rect: { x: b.x, y: top + b.y, w: b.w, h: b.h },
      })),
      { id: "back", kind: "button", label: story.back, rect: at.back, act: app.closeStory },
      { id: "title", kind: "heading", label: story.title, rect: { ...at.title, w: 160, h: 1 } },
      { id: "language", kind: "button", label: story.other, rect: at.language, act: () => this.#switchLanguage() },
      { id: "site", kind: "link", label: "Gamimato, more games and apps", rect: at.site, act: app.openSite },
    ];
  }

  draw(ctx, now, { pressed, hover }) {
    const { at, screen, barText } = this, story = STORY[this.language], { text } = screen;
    const light = (id, rect, radius) => {
      if (pressed !== id && hover !== id) return;
      d.roundRect(ctx, rect, radius);
      ctx.fillStyle = pressed === id ? "#fff2" : "#ffffff14";
      ctx.fill();
    };

    ctx.save();
    ctx.beginPath();
    ctx.rect(at.view.x, at.view.y, at.view.w, at.view.h);
    ctx.clip();
    for (const b of at.blocks) {
      const y = at.view.y - this.scroll + b.y;
      if (y > at.view.y + at.view.h || y + b.h < at.view.y) continue;
      if (b.kind === "board") d.drawBoard(ctx, this.chess, { x: b.x, y, w: b.w }, {}, screen.dpr);
      else if (b.kind === "divider") {
        ctx.fillStyle = COLORS.divider;
        ctx.fillRect(b.x, y + 7, b.w, 1);
      } else b.lines.forEach((line, i) => d.drawText(ctx, line, b.x, y + (i + 0.5) * b.line, b.kind, { scale: text }));
    }
    if (this.maxScroll > 0) {
      const { x, y, w, h } = at.view, size = Math.max(32, h * h / at.height);
      ctx.fillStyle = "#5b4f4d";
      d.roundRect(ctx, { x: x + w - 6, y: y + (h - size) * this.scroll / this.maxScroll, w: 4, h: size }, 2);
      ctx.fill();
    }
    ctx.restore();

    if (this.scroll > 0) {
      ctx.fillStyle = COLORS.barScrolled;
      ctx.fillRect(at.bar.x, at.bar.y, at.bar.w, at.bar.h);
    }
    light("back", at.back, 24);
    d.drawIcon(ctx, "back", at.back.x + 24, at.back.y + 24, 24, COLORS.text);
    d.drawText(ctx, story.title, at.title.x, at.title.y, "title", { scale: barText, max: at.language.x - at.title.x - 4 });
    light("language", { ...at.language, y: at.language.y + 4, h: 40 }, 20);
    d.drawText(ctx, story.other, at.language.x + 12, at.title.y, "button", { scale: barText });
    d.siteButton(ctx, at.site, pressed === "site");
  }

  wait() { return Infinity; }
}

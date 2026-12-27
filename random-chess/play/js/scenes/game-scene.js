// The board: also the menu, with the modes and the button to the site.
import { gameLayout, menuLayout } from "../layout.js";
import * as d from "../draw.js";
import { drawPiece } from "../pieces.js";
import { nameOf } from "../rules.js";
import { MODES } from "../start-positions.js";
import { STORY, readLanguage } from "./story-text.js";

const { COLORS } = d;
const PULSE = 700, BLINK = 500;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

export class GameScene {
  title = "Random Chess";
  language = "en";
  selected = null;
  /** The piece in the hand: { from, x, y, dx, dy }. */
  drag = null;
  menuOpen = false;
  scroll = 0;
  /** When the dot of the turn row began to blink. */
  turnAt = performance.now();

  /** @param app { invalidate, openStory, openSite, faceToFace } */
  constructor(app, game) {
    this.app = app;
    this.game = game;
  }

  #change(action) {
    action();
    this.turnAt = performance.now();
    this.selected = null;
    this.menuOpen = false;
    this.app.invalidate();
  }

  #newBoard(mode) { this.#change(() => this.game.newBoard(mode)); }

  #tap(i) {
    const { chess } = this.game, piece = chess.board[i];
    if (piece && (piece > "a" ? "b" : "w") === chess.turn) {
      this.selected = this.selected === i ? null : i;
      this.selectedAt = performance.now();
      this.app.invalidate();
    } else if (this.selected !== null) this.#move(this.selected, i);
  }

  #move(from, to) {
    if (this.game.move(nameOf(from), nameOf(to))) this.#change(() => { });
  }

  layout(ctx, screen) {
    const { text } = screen;
    this.barText = Math.min(text, 1.34);
    this.storyLanguage = readLanguage(); // It can change on the story page.
    this.undoText = Math.min(text, 1.34); // More room for whose turn it is.
    const width = (t, style, more) => d.measure(ctx, t, style, text) + more;
    this.widths = {
      modes: MODES.map(m => width(m.name, "mode", 21)),
      newGame: width("NEW GAME", "newGame", 24 * text),
      undo: d.measure(ctx, "UNDO", "button", this.undoText) + 54,
      story: d.measure(ctx, STORY[this.storyLanguage].link, "link", this.barText) + 32,
    };
    this.screen = screen;
    this.at = gameLayout(screen, { playing: this.game.playing, faceToFace: this.app.faceToFace, scroll: this.scroll }, this.widths);
    this.maxScroll = this.at.maxScroll;
    this.scroll = Math.min(this.scroll, this.maxScroll);
    if (!this.at.newGame) this.menuOpen = false;
    this.menu = this.menuOpen
      ? menuLayout(screen, this.at.newGame.rect, Math.max(...MODES.map(m => width(m.name, "menu", 0)))) : null;
  }

  #cell(i) {
    const { x, y, w } = this.at.board, size = w / 8;
    return { x: x + (i & 15) * size, y: y + (i >> 4) * size, w: size, h: size };
  }

  /** What the row of one player says. */
  #turn(side) {
    const { game, app } = this, toMove = side === game.chess.turn;
    const name = app.faceToFace ? "YOU" : side === "b" ? "BLACK" : "WHITE";
    if (game.result === "checkmate")
      return toMove ? { dot: "#f44336", text: `${name} LOSE!` } : { dot: "#4caf50", text: `${name} WON!` };
    if (game.result === "draw") return { dot: "#ffc107", text: "DRAW" };
    if (toMove) return { dot: "#fff", text: app.faceToFace ? "YOUR TURN" : `${name}'S TURN` };
    return { dot: null, text: "-- WAIT --" };
  }

  /** Everything that can be tapped or read, in reading order. The last one at a place is on top. */
  items() {
    const { at, game, app } = this, { chess } = game, items = [];
    items.push({ id: "title", kind: "heading", label: this.title, rect: { ...at.title, w: 160, h: 1 } });
    items.push({ id: "story", kind: "button", label: STORY[this.storyLanguage].link, lang: this.storyLanguage, rect: at.story, act: app.openStory });
    const turnItems = side => {
      if (!game.playing) return;
      const { row, undo } = at.turns[side], who = side === "b" ? "Black" : "White";
      items.push({ id: `turn-${side}`, kind: "status", label: `${who}: ${this.#turn(side).text}`, rect: row });
      items.push({
        id: `undo-${side}`, kind: "button", label: `UNDO, ${who}`, rect: undo, scrolls: true,
        disabled: !chess.history.length, act: () => this.#change(() => game.undo()),
      });
    };
    turnItems("b");
    for (let i = 0; i < 120; i++) {
      if (i & 0x88) continue;
      items.push({
        id: nameOf(i), kind: "square", index: i, label: d.squareLabel(chess, i), rect: this.#cell(i), scrolls: true,
        pressed: this.selected === i, act: () => this.#tap(i),
      });
    }
    turnItems("w");
    if (at.modes) MODES.forEach((mode, i) => items.push({
      id: `mode-${i}`, kind: "button", label: mode.name, rect: at.modes.items[i],
      pressed: game.mode === i, act: () => this.#newBoard(i),
    }));
    if (at.newGame) items.push({
      id: "new-game", kind: "button", label: "NEW GAME", rect: at.newGame.rect, expanded: this.menuOpen,
      act: () => { this.menuOpen = !this.menuOpen; app.invalidate(); },
    });
    if (this.menu) {
      // Everything under an open menu: a tap there only closes it.
      items.push({ id: "close-menu", kind: "button", label: "Close", rect: { x: 0, y: 0, w: this.screen.w, h: this.screen.h }, act: () => this.close() });
      MODES.forEach((mode, i) => items.push({
        id: `menu-${i}`, kind: "button", label: mode.name, rect: this.menu.items[i], act: () => this.#newBoard(i),
      }));
    }
    if (at.site && !this.menu) items.push({ id: "site", kind: "link", label: "Gamimato, more games and apps", rect: at.site, act: app.openSite });
    return items;
  }

  /** Closes the menu. Returns false if there was nothing to close. */
  close() {
    if (!this.menuOpen) return false;
    this.menuOpen = false;
    this.app.invalidate();
    return true;
  }

  /** The player of the side to move can drag a piece. */
  startDrag(item, x, y) {
    const piece = item?.kind === "square" && this.game.chess.board[item.index];
    if (!piece || (piece > "a" ? "b" : "w") !== this.game.chess.turn) return false;
    const { rect } = item;
    this.drag = { from: item.index, dx: rect.x + rect.w / 2 - x, dy: rect.y + rect.h / 2 - y, x, y };
    return true;
  }

  moveDrag(x, y) {
    Object.assign(this.drag, { x, y });
    this.app.invalidate();
  }

  /** @param item where the piece is let go, or null if the drag was broken off */
  endDrag(item) {
    const { from } = this.drag;
    this.drag = null;
    if (item?.kind === "square" && item.index !== from) this.#move(from, item.index);
    this.app.invalidate();
  }

  draw(ctx, now, { pressed, hover }) {
    const { at, game, app, screen } = this, { text } = screen, { chess } = game;
    const light = (id, rect, radius) => {
      if (pressed !== id && hover !== id) return;
      d.roundRect(ctx, rect, radius);
      ctx.fillStyle = pressed === id ? "#fff2" : "#ffffff14";
      ctx.fill();
    };

    const look = {
      turnBlack: app.faceToFace, check: game.check, mate: game.result === "checkmate",
      lifted: this.drag?.from, selected: this.selected,
      selectedSize: calm.matches ? 1.1 : 1 - 0.1 * Math.cos((now - this.selectedAt) / PULSE * 2 * Math.PI),
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, at.box.y, screen.w, screen.h - at.box.y);
    ctx.clip(); // In a small window, the board scrolls under the title.
    d.drawBoard(ctx, chess, at.board, look, screen.dpr);
    if (game.playing) for (const side of ["b", "w"]) this.#drawTurn(ctx, side, now, light);
    if (at.modes) this.#drawModes(ctx, light);
    if (at.newGame) this.#drawNewGame(ctx, light);
    ctx.restore();

    d.drawText(ctx, this.title, at.title.x, at.title.y, "title", { scale: this.barText, max: at.story.x - at.title.x - 8 });
    this.#drawStoryLink(ctx, light);
    if (at.site) d.siteButton(ctx, at.site, pressed === "site");
    if (this.menu) this.#drawMenu(ctx, light);
    if (this.drag) {
      const { from, x, y, dx, dy } = this.drag, piece = chess.board[from];
      drawPiece(ctx, piece, x + dx, y + dy, at.board.w / 8, d.pieceAngle(chess, piece, look));
    }
  }

  #drawStoryLink(ctx, light) {
    const { x, y, w, h } = this.at.story, pill = { x, y: y + 5, w, h: h - 10 };
    light("story", pill, 19);
    d.roundRect(ctx, pill, 19);
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    d.drawText(ctx, STORY[this.storyLanguage].link, x + w / 2, y + h / 2, "link", { scale: this.barText, align: 0.5 });
  }

  #drawTurn(ctx, side, now, light) {
    const { row, undo, turned, textWidth } = this.at.turns[side], { dot, text } = this.#turn(side);
    const scale = this.screen.text;
    light(`undo-${side}`, { ...undo, y: undo.y + 4, h: undo.h - 8 }, 20);
    ctx.save();
    ctx.translate(row.x, row.y);
    if (turned) { ctx.translate(row.w, row.h); ctx.rotate(Math.PI); }
    const middle = row.h / 2;
    if (dot) {
      ctx.globalAlpha = calm.matches || Math.floor((now - this.turnAt) / BLINK) % 2 === 0 ? 1 : 0.2;
      ctx.fillStyle = dot;
      ctx.beginPath();
      ctx.arc(25, middle, 10, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    const before = dot ? 25 : 0;
    d.drawText(ctx, text, 15 + before, middle, "turn", { scale, max: Math.max(1, textWidth - before), color: dot ? undefined : COLORS.muted });
    const color = this.game.chess.history.length ? COLORS.accent : COLORS.disabled;
    const left = row.w - 15 - undo.w;
    d.drawIcon(ctx, "undo", left + 21, middle, 18, color);
    d.drawText(ctx, "UNDO", left + 38, middle, "button", { scale: this.undoText, color });
    ctx.restore();
  }

  #drawModes(ctx, light) {
    const { rect, items, scale, vertical } = this.at.modes;
    ctx.save();
    d.roundRect(ctx, rect, 10 * scale);
    ctx.clip();
    items.forEach((r, i) => {
      const on = this.game.mode === i;
      if (on) { ctx.fillStyle = COLORS.modeOn; ctx.fillRect(r.x, r.y, r.w, r.h); }
      light(`mode-${i}`, r, 0);
      d.drawText(ctx, MODES[i].name, r.x + r.w / 2, r.y + r.h / 2, "mode",
        { scale: scale * this.screen.text, align: 0.5, color: on ? "#000" : undefined });
    });
    ctx.restore();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    d.roundRect(ctx, rect, 10 * scale);
    for (const r of items.slice(1)) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(vertical ? r.x + r.w : r.x, vertical ? r.y : r.y + r.h);
    }
    ctx.stroke();
  }

  #drawNewGame(ctx, light) {
    const { rect: r, scale } = this.at.newGame, s = scale * this.screen.text, y = r.y + r.h / 2;
    light("new-game", { x: r.x - 8, y: r.y, w: r.w + 8, h: r.h }, 8);
    const w = d.drawText(ctx, "NEW GAME", r.x, y, "newGame", { scale: s });
    const x = r.x + w + 12 * s;
    ctx.fillStyle = COLORS.text;
    ctx.beginPath();
    ctx.moveTo(x - 5 * s, y - 2 * s);
    ctx.lineTo(x + 5 * s, y - 2 * s);
    ctx.lineTo(x, y + 3 * s);
    ctx.fill();
  }

  #drawMenu(ctx, light) {
    ctx.save();
    ctx.shadowColor = "#000a";
    ctx.shadowBlur = 12 * this.screen.dpr;
    ctx.fillStyle = COLORS.menu;
    d.roundRect(ctx, this.menu.rect, 4);
    ctx.fill();
    ctx.restore();
    this.menu.items.forEach((r, i) => {
      light(`menu-${i}`, r, 0);
      d.drawText(ctx, MODES[i].name, r.x + 12, r.y + r.h / 2, "menu", { scale: this.screen.text, max: r.w - 24 });
    });
  }

  /** Milliseconds until the picture changes by itself: 0 is the next frame. */
  wait(now) {
    if (calm.matches) return Infinity;
    if (this.selected !== null && this.drag?.from !== this.selected) return 0;
    return this.game.playing ? BLINK - (now - this.turnAt) % BLINK : Infinity;
  }
}

// What both scenes draw with: colors, text, the board and the shared buttons.
import { drawPiece } from "./pieces.js";
import { nameOf } from "./rules.js";

export const COLORS = {
  background: "#1a1110", barScrolled: "#382927", menu: "#271d1c", border: "#302624", divider: "#362a28",
  title: "#fff", text: "#f1dedc", muted: "#bbb8b8", icon: "#d8c2be", accent: "#ffb4a9",
  disabled: "#6c5f5e", modeText: "#d5c3c2", modeOn: "#bbb8b8",
  light: "#d6d6d6", dark: "#c66969", check: "#be012a",
};

const BODY = '"Game Body", sans-serif', TITLE = '"Game Title", serif';
export const STYLES = {
  title: { font: `700 22px ${TITLE}`, color: COLORS.title },
  heading: { font: `700 22px ${TITLE}`, color: COLORS.title },
  paragraph: { font: `400 16px ${BODY}`, color: COLORS.text, spacing: 0.25 },
  note: { font: `400 14px ${BODY}`, color: COLORS.muted, spacing: 0.25 },
  mode: { font: `600 18px ${BODY}`, color: COLORS.modeText },
  turn: { font: `600 18px ${BODY}`, color: COLORS.text, spacing: 0.25 },
  newGame: { font: `600 16px ${BODY}`, color: COLORS.text, spacing: 0.25 },
  menu: { font: `400 14px ${BODY}`, color: COLORS.text, spacing: 0.1 },
  button: { font: `400 14px ${BODY}`, color: COLORS.accent, spacing: 0.1 },
};

/** Fonts and pictures, all needed before the first picture of the game. */
export async function loadAssets() {
  const picture = async name => {
    const image = new Image(209, 48);
    image.src = `img/${name}.svg`;
    await image.decode().catch(() => { });
    return image;
  };
  const fonts = Object.values(STYLES).map(style => document.fonts.load(style.font, "aế").catch(() => { }));
  const [normal, pressed] = await Promise.all([
    picture("gamimato-button"), picture("gamimato-button-pressed"), ...fonts]);
  siteButton.normal = normal;
  siteButton.pressed = pressed;
}

function setStyle(ctx, style) {
  ctx.font = style.font;
  ctx.letterSpacing = `${style.spacing ?? 0}px`;
}

/** The width of a text, `scale` times its normal size. */
export function measure(ctx, text, style, scale = 1) {
  setStyle(ctx, STYLES[style]);
  return ctx.measureText(text).width * scale;
}

/** Draws one line, with its middle at y. It becomes smaller if it is wider than `max`. */
export function drawText(ctx, text, x, y, style, { scale = 1, align = 0, max = Infinity, color } = {}) {
  setStyle(ctx, STYLES[style]);
  const m = ctx.measureText(text);
  const s = Math.min(scale, max / m.width);
  ctx.save();
  ctx.translate(x - m.width * s * align, y);
  ctx.scale(s, s);
  ctx.fillStyle = color ?? STYLES[style].color;
  ctx.fillText(text, 0, (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
  ctx.restore();
  return m.width * s;
}

export function roundRect(ctx, { x, y, w, h }, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

/** Icons on a 24 x 24 square, drawn as lines around (x, y). */
const ICONS = {
  info: [["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v6M12 7v2"], 2],
  back: [["M20 12H5M12 4.7L4.7 12l7.3 7.3"], 2],
  undo: [["M3.5 7.5v7h7M4.5 13.5c4-5.5 13-5 16 2.5"], 2.4],
};
export function drawIcon(ctx, name, x, y, size, color) {
  const [[path], width] = ICONS[name];
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
  ctx.restore();
}

/** The same button in every Gamimato game: the artwork is never changed. */
export function siteButton(ctx, { x, y, w, h }, pressed) {
  const image = pressed ? siteButton.pressed : siteButton.normal;
  if (image.naturalWidth) ctx.drawImage(image, x, y, w, h);
}

/**
 * The board with its pieces.
 * @param look { turnBlack, check, mate, lifted: index of the piece in the hand, selected, selectedSize }
 */
export function drawBoard(ctx, chess, { x, y, w }, look, dpr) {
  // Whole pixels of the screen, so that there are no thin lines between the squares.
  const snap = v => Math.round(v * dpr) / dpr;
  const cell = w / 8;
  for (let i = 0; i < 120; i++) {
    if (i & 0x88) continue;
    const file = i & 15, rank = i >> 4, piece = chess.board[i];
    const left = snap(x + file * cell), top = snap(y + rank * cell);
    const losing = look.check && i === chess.kings[chess.turn];
    ctx.fillStyle = losing ? COLORS.check : (file + rank) % 2 ? COLORS.dark : COLORS.light;
    ctx.fillRect(left, top, snap(x + (file + 1) * cell) - left, snap(y + (rank + 1) * cell) - top);
  }
  for (let i = 0; i < 120; i++) {
    if (i & 0x88 || !chess.board[i] || i === look.lifted) continue;
    const size = i === look.selected ? cell * look.selectedSize : cell;
    drawPiece(ctx, chess.board[i], x + ((i & 15) + 0.5) * cell, y + ((i >> 4) + 0.5) * cell,
      size, pieceAngle(chess, chess.board[i], look));
  }
}

/** At checkmate, the pieces of the losing side fall over. */
export function pieceAngle(chess, piece, { mate, turnBlack }) {
  const black = piece > "a";
  if (mate && black === (chess.turn === "b")) return Math.PI * 0.45;
  return turnBlack && black ? Math.PI : 0;
}

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
/** Like "e2 white pawn", for screen readers. */
export function squareLabel(chess, i) {
  const piece = chess.board[i];
  return nameOf(i) + (piece ? ` ${piece > "a" ? "black" : "white"} ${NAMES[piece.toLowerCase()]}` : "");
}

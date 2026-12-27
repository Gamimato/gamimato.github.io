// Where everything is. These functions only calculate: from the size of the
// screen, its safe area and the player's text size they give every position, in
// CSS pixels. Drawing, input and the layer for screen readers all use the result.

export const BAR = 56, ROW = 48;
const SITE = { w: 209, h: 48 };
/** The free corner that the Gamimato button needs: 16 to the edges, 8 to other controls. */
const CORNER = { w: SITE.w + 16 + 8, h: SITE.h + 16 + 8 };

export const inside = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/** The part of the screen under the title bar. */
function body({ w, h, safe }) {
  const y = safe.top + BAR;
  return { x: safe.left, y, w: w - safe.left - safe.right, h: h - y - safe.bottom };
}

const siteButton = ({ w, h, safe }) =>
  ({ x: w - safe.right - 16 - SITE.w, y: h - safe.bottom - 16 - SITE.h, ...SITE });

/** A row or column of buttons, made smaller if it does not fit in `room`. */
function group(widths, height, vertical, room, alignX, alignY) {
  const w = vertical ? Math.max(...widths) : widths.reduce((a, b) => a + b);
  const h = vertical ? height * widths.length : height;
  const scale = Math.max(0, Math.min(1, room.w / w, room.h / h));
  const rect = {
    x: room.x + (room.w - w * scale) * alignX, y: room.y + (room.h - h * scale) * alignY,
    w: w * scale, h: h * scale,
  };
  let at = 0;
  const items = widths.map(width => {
    const item = vertical
      ? { x: rect.x, y: rect.y + at, w: rect.w, h: height * scale }
      : { x: rect.x + at, y: rect.y, w: width * scale, h: rect.h };
    at += (vertical ? height : width) * scale;
    return item;
  });
  return { rect, items, scale, vertical };
}

/**
 * @param screen { w, h, safe: { top, right, bottom, left }, text }: `text` is 1 for normal text, 2 for double
 * @param widths { modes: [3 numbers], newGame, undo, story }: of the buttons, with the player's text size
 */
export function gameLayout(screen, { playing, faceToFace, scroll = 0 }, widths) {
  const box = body(screen), { text } = screen;
  const modeHeight = Math.max(ROW, 24 * text);
  const buttonRow = 72, side = 240, minBoard = 200;
  const below = Math.min(box.w, box.h - 2 * ROW - buttonRow);
  const beside = Math.min(box.w - side, box.h);
  // Use the layout that gives the larger board. This also covers the almost
  // square screen of an open foldable phone.
  const sideways = beside > below && beside >= minBoard;
  // In a very small window, scroll instead of a board too small to tap.
  const size = Math.max(Math.min(minBoard, box.w), sideways ? beside : below);

  // This screen is the menu too, so the Gamimato button is always in its corner.
  // Where the mode buttons leave no room for it, they move into the empty turn
  // row before the first move. During a game they become one small button.
  let board, black, white, modes = null, newGame = null, site, maxScroll = 0;
  const small = (room, alignX, alignY) =>
    newGame = group([widths.newGame], ROW, false, room, alignX, alignY);

  if (sideways) {
    const x = box.x + (box.w - side - size) / 2, y = box.y + (box.h - size) / 2;
    const reserved = x - box.x >= CORNER.w ? 0 : CORNER.h;
    const room = size - 2 * ROW - reserved, needed = 3 * 48 * text;
    const up = !playing && room < needed;
    board = { x, y, w: size, h: size };
    black = { x: x + size, y, w: side, h: ROW };
    white = { x: x + size, y: y + size - reserved - ROW, w: side, h: ROW };
    site = up ? size - reserved >= 48 : room >= 48;
    const between = { x: x + size + 12, y: y + ROW, w: side - 24, h: Math.max(0, room) };
    if (up) modes = group(widths.modes, modeHeight, true, { ...between, y, h: size - reserved }, 0.5, 1);
    else if (room >= needed) modes = group(widths.modes, modeHeight, true, between, 0.5, 0.5);
    else small(between, 0.5, 0.5);
  } else {
    const free = Math.max(0, box.h - 2 * ROW - buttonRow - size);
    const modesWidth = 380 * text;
    const under = free >= CORNER.h;
    const centered = (box.w - modesWidth) / 2 >= CORNER.w;
    const tight = !under && box.w - modesWidth - 16 < CORNER.w;
    const up = !playing && tight && free + ROW + buttonRow >= 4 + 48 + CORNER.h;
    const last = up ? ROW + buttonRow : tight ? ROW + buttonRow + free / 2 : ROW + buttonRow;
    const bottom = under ? Math.max(free / 2, CORNER.h) : tight && !up ? 0 : free / 2;
    const extra = box.h - bottom - (ROW + size + last);
    maxScroll = Math.max(0, -extra);
    const y = box.y + Math.max(0, extra) - Math.min(scroll, maxScroll);
    const x = box.x + (box.w - size) / 2;
    black = { x, y, w: size, h: ROW };
    board = { x, y: y + ROW, w: size, h: size };
    white = { x, y: y + ROW + size, w: size, h: ROW };
    const row = { x: box.x, y: white.y + ROW, w: box.w, h: buttonRow };
    // Not in a tiny window, where the board scrolls.
    site = box.h >= 2 * ROW + buttonRow + size - 0.01;
    if (up) modes = group(widths.modes, modeHeight, false, { x: box.x + 8, y: white.y + 4, w: box.w - 16, h: 48 }, 0.5, 0);
    else if (tight) {
      // Down to the edge of the screen, in line with the Gamimato button.
      small({ x: box.x + 16, y: row.y + buttonRow + free / 2 - 16 - ROW, w: Math.max(40, box.w - 16 - CORNER.w), h: ROW }, 0, 0.5);
    } else {
      // Keep the corner free.
      const [left, right] = under ? [16, 16] : centered ? [CORNER.w, CORNER.w] : [16, CORNER.w];
      modes = group(widths.modes, modeHeight, false,
        { ...row, x: row.x + left, w: row.w - left - right }, under || centered ? 0.5 : 0, 0.5);
    }
  }

  /** The turn row of one player: dot, text and UNDO. Turned around for the player on the other side. */
  const turn = (row, turned) => {
    const undo = { x: row.x + row.w - 15 - widths.undo, y: row.y, w: widths.undo, h: ROW };
    if (turned) undo.x = 2 * row.x + row.w - undo.x - undo.w;
    return { row, undo, turned, textWidth: Math.max(0, row.w - 30 - widths.undo) };
  };
  return {
    box, board, modes, newGame, maxScroll,
    turns: { b: turn(black, faceToFace), w: turn(white, false) },
    site: site ? siteButton(screen) : null,
    title: { x: screen.safe.left + 16, y: screen.safe.top + BAR / 2 },
    story: { x: screen.w - screen.safe.right - 12 - widths.story, y: screen.safe.top + 4, w: widths.story, h: 48 },
  };
}

/** The three modes over the NEW GAME button. */
export function menuLayout(screen, button, width) {
  const { safe, text } = screen, item = Math.max(48, 32 * text);
  const w = Math.min(Math.max(168, width + 24), screen.w - safe.left - safe.right - 16), h = 3 * item + 16;
  const keep = (at, size, from, to) => Math.max(from + 8, Math.min(at, to - 8 - size));
  const x = keep(button.x, w, safe.left, screen.w - safe.right);
  const y = keep(button.y, h, safe.top, screen.h - safe.bottom);
  return { rect: { x, y, w, h }, items: [0, 1, 2].map(i => ({ x, y: y + 8 + i * item, w, h: item })) };
}

/** Breaks a text into lines at its spaces. */
export function wrap(text, width, measure) {
  const lines = [];
  for (const word of text.split(" ")) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && measure(longer) <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/**
 * The story page. The y of each block is from the top of the scrolling content.
 * @param story { parts: [{ title, text }], notes: [text] }
 * @param measure (text, style) => width, with the player's text size
 */
export function storyLayout(screen, story, languageWidth, measure) {
  const box = body(screen), { safe, text } = screen;
  const site = siteButton(screen);
  const view = { ...box, h: Math.max(0, site.y - 16 - box.y) };
  const width = Math.min(600, box.w - 40), x = box.x + (box.w - width) / 2;
  const blocks = [];
  let y = 8;
  const put = (kind, h, more) => { blocks.push({ kind, x, y, w: width, h, ...more }); y += h; };
  const paragraph = (kind, content, line) => {
    const lines = wrap(content, width, t => measure(t, kind));
    put(kind, lines.length * line * text, { lines, line: line * text, text: content });
  };

  const board = Math.min(240, width);
  put("board", board, { x: box.x + (box.w - board) / 2, w: board });
  for (const part of story.parts) {
    y += 28;
    paragraph("heading", part.title, 29);
    y += 8;
    paragraph("paragraph", part.text, 25.6);
  }
  y += 28;
  put("divider", 16);
  y += 8;
  for (const note of story.notes) paragraph("note", note, 22.4);
  y += 32;
  return {
    box, view, blocks, site, height: y, maxScroll: Math.max(0, y - view.h),
    bar: { x: 0, y: 0, w: screen.w, h: box.y },
    back: { x: safe.left + 4, y: safe.top + 4, w: 48, h: 48 },
    title: { x: safe.left + 72, y: safe.top + BAR / 2 },
    language: { x: screen.w - safe.right - 8 - languageWidth, y: safe.top + 4, w: languageWidth, h: 48 },
  };
}

import { STANDARD } from "./rules.js";

/** In the order of the mode buttons, and of the numbers in saved games. */
export const MODES = [
  { name: "Random Board", event: "random board", start: randomBoard },
  { name: "Chess960", event: "chess960", start: chess960 },
  { name: "Standard", event: "standard", start: () => STANDARD },
];

function shuffle(text, random) {
  const pieces = [...text];
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  return pieces.join("");
}

/** Shuffles until the rules allow it, so each allowed order is equally likely. */
function mix(text, allowed, random) {
  let pieces;
  do pieces = shuffle(text, random); while (!allowed(pieces));
  return pieces;
}

const shade = i => (Math.floor(i / 8) + i % 8) % 2;
const bishopsDiffer = pieces => shade(pieces.indexOf("b")) !== shade(pieces.lastIndexOf("b"));

/** All 16 pieces of each side are mixed. The king is never in the front row. */
function randomBoard(random = Math.random) {
  const side = () => mix("rnbqkbnrpppppppp", p => p.indexOf("k") < 8 && bishopsDiffer(p), random);
  const black = side(), white = [...side()].reverse().join("").toUpperCase();
  const rows = pieces => `${pieces.slice(0, 8)}/${pieces.slice(8)}`;
  return `${rows(black)}/8/8/8/8/${rows(white)} w - - 0 1`;
}

/** The king stands between the rooks. Played without castling. */
function chess960(random = Math.random) {
  const row = mix("rnbqkbnr", p => /r.*k.*r/.test(p) && bishopsDiffer(p), random);
  return `${row}/pppppppp/8/8/8/8/PPPPPPPP/${row.toUpperCase()} w - - 0 1`;
}

// The chess rules. A rewrite of chess.dart by David Kopec (MIT), which is based
// on chess.js by Jeff Hlywa (BSD). See ../licenses.txt.
//
// Two rules are different from chess elsewhere, for the Random Board: a pawn
// that starts on the first rank can move 1 or 2 squares, and so the en passant
// square can also be on rank 2 or 7.
//
// The board has 128 cells, 16 to a row. Half of them are off the board, and
// `square & 0x88` finds those. A piece is its FEN letter: capitals are White.

export const STANDARD = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const CAPTURE = 2, BIG_PAWN = 4, EN_PASSANT = 8, CASTLE_K = 32, CASTLE_Q = 64;
const DIAGONAL = [-17, -15, 17, 15], STRAIGHT = [-16, 1, 16, -1];
const ALL = [-17, -16, -15, 1, 17, 16, 15, -1];
const OFFSETS = { n: [-18, -33, -31, -14, 18, 33, 31, 14], b: DIAGONAL, r: STRAIGHT, q: ALL, k: ALL };
const CORNERS = { w: { 112: "Q", 119: "K" }, b: { 0: "q", 7: "k" } };

export const colorOf = piece => piece < "a" ? "w" : "b";
const other = color => color === "w" ? "b" : "w";
const as = (color, type) => color === "w" ? type.toUpperCase() : type;
export const nameOf = i => "abcdefgh"[i & 15] + (8 - (i >> 4));
export const indexOf = name => (8 - name[1]) * 16 + name.charCodeAt(0) - 97;

export function isValidFen(fen) {
  const parts = fen.split(/\s+/);
  if (parts.length !== 6) return false;
  const [board, turn, castling, enPassant, half, full] = parts;
  if (!/^\d+$/.test(half) || !/^\d+$/.test(full) || +full === 0) return false;
  if (!/^(-|[a-h][2367])$/.test(enPassant) || !/^[wb]$/.test(turn)) return false;
  if (!/^(KQ?k?q?|Qk?q?|kq?|q|-)$/.test(castling)) return false;
  // The game needs exactly one king for each side.
  if (board.split("K").length !== 2 || board.split("k").length !== 2) return false;
  const rows = board.split("/");
  // A pawn on its last rank has nowhere to go.
  if (rows.length !== 8 || rows[0].includes("P") || rows[7].includes("p")) return false;
  return rows.every(row => /^[prnbqkPRNBQK1-8]+$/.test(row) && !/\d\d/.test(row)
    && [...row].reduce((sum, c) => sum + (+c || 1), 0) === 8);
}

export class Chess {
  constructor(fen = STANDARD) { this.load(fen); }

  /** Returns false, and changes nothing, if the FEN is not valid. */
  load(fen) {
    if (!isValidFen(fen)) return false;
    const [rows, turn, castling, enPassant, half, full] = fen.split(/\s+/);
    this.board = Array(128).fill(null);
    this.kings = {};
    let i = 0;
    for (const c of rows) {
      if (c === "/") i += 8;
      else if (+c) i += +c;
      else {
        if (c === "K" || c === "k") this.kings[colorOf(c)] = i;
        this.board[i++] = c;
      }
    }
    this.turn = turn;
    this.castling = castling === "-" ? "" : castling;
    this.enPassant = enPassant === "-" ? null : indexOf(enPassant);
    this.halfMoves = +half;
    this.moveNumber = +full;
    this.history = [];
    return true;
  }

  get fen() { return `${this.#position()} ${this.halfMoves} ${this.moveNumber}`; }

  /** The FEN without the counters: what makes two positions the same. */
  #position() {
    const rows = [];
    for (let r = 0; r < 128; r += 16)
      rows.push(this.board.slice(r, r + 8).map(p => p ?? "1").join("").replace(/1+/g, ones => ones.length));
    return `${rows.join("/")} ${this.turn} ${this.castling || "-"} ${this.enPassant === null ? "-" : nameOf(this.enPassant)}`;
  }

  get(name) { return this.board[indexOf(name)]; }

  /** Can a piece of this color take on this square? */
  attacked(color, square) {
    const { board } = this;
    const pawn = as(color, "p"), back = color === "w" ? 16 : -16;
    for (const side of [-1, 1]) {
      const i = square + back + side;
      if (!(i & 0x88) && board[i] === pawn) return true;
    }
    for (const type of ["n", "k"])
      for (const o of OFFSETS[type])
        if (!((square + o) & 0x88) && board[square + o] === as(color, type)) return true;
    for (const [lines, type] of [[DIAGONAL, "b"], [STRAIGHT, "r"]])
      for (const o of lines) {
        let i = square + o;
        while (!(i & 0x88) && !board[i]) i += o;
        if (!(i & 0x88) && (board[i] === as(color, type) || board[i] === as(color, "q"))) return true;
      }
    return false;
  }

  get inCheck() { return this.attacked(other(this.turn), this.kings[this.turn]); }

  /** Every legal move of the side to move. */
  moves() {
    const { board, turn: us } = this, them = other(us), moves = [];
    const add = (from, to, flags = 0) => {
      const type = board[from].toLowerCase();
      const captured = board[to]?.toLowerCase() ?? (flags & EN_PASSANT ? "p" : null);
      const last = type === "p" && (to < 8 || to >= 112);
      for (const promotion of last ? ["q", "r", "b", "n"] : [null])
        moves.push({ from, to, flags, type, captured, promotion });
    };

    for (let i = 0; i < 120; i++) {
      if (i & 0x88) { i += 7; continue; }
      if (!board[i] || colorOf(board[i]) !== us) continue;
      const type = board[i].toLowerCase();
      if (type === "p") {
        const up = us === "w" ? -16 : 16;
        if (!board[i + up]) {
          add(i, i + up);
          // From the usual second rank, or from the first on a random board.
          const mayJump = us === "w" ? i >= 96 : i < 24;
          if (mayJump && !board[i + 2 * up]) add(i, i + 2 * up, BIG_PAWN);
        }
        for (const to of us === "w" ? [i - 17, i - 15] : [i + 17, i + 15]) {
          if (to & 0x88) continue;
          if (board[to] && colorOf(board[to]) === them) add(i, to, CAPTURE);
          else if (to === this.enPassant) add(i, to, EN_PASSANT);
        }
        continue;
      }
      for (const o of OFFSETS[type]) {
        for (let to = i + o; !(to & 0x88); to += o) {
          if (!board[to]) add(i, to);
          else {
            if (colorOf(board[to]) === them) add(i, to, CAPTURE);
            break;
          }
          if (type === "n" || type === "k") break;
        }
      }
    }

    const king = this.kings[us];
    const free = (...squares) => squares.every(i => !board[i]);
    const safe = (...squares) => squares.every(i => !this.attacked(them, i));
    if (this.castling.includes(as(us, "k")) && free(king + 1, king + 2) && safe(king, king + 1, king + 2))
      add(king, king + 2, CASTLE_K);
    if (this.castling.includes(as(us, "q")) && free(king - 1, king - 2, king - 3) && safe(king, king - 1, king - 2))
      add(king, king - 2, CASTLE_Q);

    return moves.filter(move => {
      this.make(move);
      const legal = !this.attacked(them, this.kings[us]);
      this.undo();
      return legal;
    });
  }

  make(move) {
    const { board, turn: us, kings, castling, enPassant, halfMoves, moveNumber } = this;
    const { from, to, flags, type, promotion } = move, up = us === "w" ? -16 : 16;
    // Kept for undo: everything that the move alone does not tell.
    this.history.push({ move, kings, castling, enPassant, halfMoves, moveNumber });

    board[to] = promotion ? as(us, promotion) : board[from];
    board[from] = null;
    if (flags & EN_PASSANT) board[to - up] = null;
    if (type === "k") {
      this.kings = { ...kings, [us]: to };
      if (flags & CASTLE_K) { board[to - 1] = board[to + 1]; board[to + 1] = null; }
      if (flags & CASTLE_Q) { board[to + 1] = board[to - 2]; board[to - 2] = null; }
      this.castling = this.castling.replace(us === "w" ? /[KQ]/g : /[kq]/g, "");
    }
    // No castling with a rook that has moved or is gone.
    this.castling = this.castling.replace(CORNERS[us][from] ?? "", "").replace(CORNERS[other(us)][to] ?? "", "");

    this.enPassant = flags & BIG_PAWN ? to - up : null;
    this.halfMoves = type === "p" || flags & CAPTURE ? 0 : halfMoves + 1;
    if (us === "b") this.moveNumber++;
    this.turn = other(us);
  }

  /** Takes the last move back. Returns it, or null at the start. */
  undo() {
    const last = this.history.pop();
    if (!last) return null;
    const { move, ...before } = last, { from, to, flags, type, captured } = move;
    const { board } = this, us = other(this.turn), them = this.turn;
    Object.assign(this, before, { turn: us });
    board[from] = as(us, type);
    board[to] = flags & CAPTURE ? as(them, captured) : null;
    if (flags & EN_PASSANT) board[to + (us === "w" ? 16 : -16)] = as(them, "p");
    if (flags & CASTLE_K) { board[to + 1] = board[to - 1]; board[to - 1] = null; }
    if (flags & CASTLE_Q) { board[to - 2] = board[to + 1]; board[to + 1] = null; }
    return move;
  }

  /** Makes the move if it is legal. A pawn always becomes a queen. */
  move(from, to) {
    const move = this.moves().find(m => nameOf(m.from) === from && nameOf(m.to) === to
      && (m.promotion ?? "q") === "q");
    if (move) this.make(move);
    return !!move;
  }

  get insufficientMaterial() {
    const pieces = [];
    this.board.forEach((p, i) => { if (p && !/k/i.test(p)) pieces.push([p.toLowerCase(), (i + (i >> 4)) % 2]); });
    if (pieces.length < 2) return !pieces.length || pieces[0][0] === "b" || pieces[0][0] === "n";
    // Any number of bishops, all on one color.
    return pieces.every(([type, shade]) => type === "b" && shade === pieces[0][1]);
  }

  /** Has any position of this game been on the board three times? */
  get repeated() {
    const undone = [], seen = {};
    for (let move; (move = this.undo());) undone.push(move);
    let repeated = false;
    for (;;) {
      const position = this.#position();
      seen[position] = (seen[position] ?? 0) + 1;
      if (seen[position] >= 3) repeated = true;
      if (!undone.length) return repeated;
      this.make(undone.pop());
    }
  }

  /** "checkmate", "draw" or null while the game goes on. */
  get result() {
    const stuck = !this.moves().length;
    if (stuck && this.inCheck) return "checkmate";
    return stuck || this.halfMoves >= 100 || this.insufficientMaterial || this.repeated ? "draw" : null;
  }
}

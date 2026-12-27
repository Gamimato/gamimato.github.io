// The state of one game: the position, the mode, and what is saved on the device.
import { Chess, STANDARD, isValidFen } from "./rules.js";
import { MODES } from "./start-positions.js";

// Kept from the older versions, so that a game saved there goes on here: the
// key, the three fields, and JSON written twice. All games of the site share one
// storage, so the key starts with this game's name.
const KEY = "random-chess.config";

function load() {
  try {
    const saved = JSON.parse(JSON.parse(localStorage.getItem(KEY)) ?? "{}");
    const mode = saved.lastSelectedMode ?? 0;
    if (!Number.isInteger(mode) || !MODES[mode]) return {};
    const valid = typeof saved.fen === "string" && isValidFen(saved.fen);
    return { mode, fen: valid ? saved.fen : STANDARD, playing: valid && saved.isPlaying === true };
  } catch {
    return {}; // Damaged data or blocked storage must not stop the game.
  }
}

export class Game {
  constructor() {
    const { mode = 0, fen, playing = false } = load();
    this.mode = mode;
    /** From the first move until a new board. */
    this.playing = playing;
    this.chess = new Chess(playing ? fen : MODES[mode].start());
    this.#look();
    // So that undoing and repeating the last move does not count a game twice.
    this.counted = this.result !== null;
  }

  newBoard(mode) {
    this.mode = mode;
    this.playing = this.counted = false;
    this.chess.load(MODES[mode].start());
    this.#look();
    this.#save();
  }

  /** Returns false, and changes nothing, if the move is not legal. */
  move(from, to) {
    if (!this.chess.move(from, to)) return false;
    this.#look();
    const mode = MODES[this.mode].event;
    if (!this.playing) window.track?.("game_start", { mode });
    if (this.result && !this.counted) {
      this.counted = true;
      window.track?.("game_finish", { mode, result: this.result });
    }
    this.playing = true;
    this.#save();
    return true;
  }

  undo() {
    if (!this.chess.undo()) return;
    this.#look();
    this.#save();
  }

  /** Works out the slow answers once for each position, not for each picture. */
  #look() {
    this.result = this.chess.result;
    this.check = this.chess.inCheck;
  }

  #save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(JSON.stringify({
        fen: this.chess.fen, lastSelectedMode: this.mode, isPlaying: this.playing,
      })));
    } catch { /* Storage is blocked: the game is not kept. */ }
  }
}

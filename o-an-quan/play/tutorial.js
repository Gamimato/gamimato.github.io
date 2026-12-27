import { moves, copy, play, score } from './rules.js'
// The opening of the tutorial, from the usual start: you and the computer take turns, [cell, direction].
// It meets the rules one after another. The test checks that it still does.
//   you: sow, move on, capture 6, stop at a mandarin | computer: sows
//   you: a mandarin with 2 citizens is still too small | computer: captures 7
//   you: capture 7 | computer: brings the fifth citizen to that mandarin
//   you: capture him, stop at two empty lands
export const LINE = [[3, 1], [6, -1], [2, -1], [10, 1], [4, 1], [6, -1], [2, 1]]
export const RULES = { citizens: 5, value: 5, small: false, turn: 0 }

// After the opening the computer plays gently: always the move that helps it least
export function gentle(s) {
  const me = s.turn, all = moves(s).map(m => { const t = copy(s); play(t, ...m); return [score(t, me) - score(t, 1 - me), m] })
  return all.reduce((a, b) => b[0] < a[0] ? b : a)[1]
}

// What the coach says about a step: [key, number for the text, lands to mark]
export function lesson(x, p, dir, s, eaten) {
  const back = c => (c - dir + 12) % 12, on = c => (c + dir + 12) % 12
  if (x.t === 'eat') return [x.q ? 'mandarin' : p ? 'eaten' : eaten ? 'chain' : 'eat', x.n, [back(x.c), x.c]]
  if (x.t === 'stop') return [x.why, s.n[on(x.c)], x.why === 'small' || x.why === 'two' ? [x.c, on(x.c)] : [x.c]]
  if (x.t === 'refill') return [x.p ? 'refillThem' : 'refill', 5, []]
  if (x.t === 'end') return ['end', 0, []]
}

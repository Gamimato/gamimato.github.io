// The positions of the guide, the same as in the 2013 game. Cells as in rules.js: you play 0-4.
// The numbers add up to the 50 citizens and 2 mandarins of a real game, the test checks it.
const middle = { n: [2, 0, 0, 1, 0, 0, 0, 7, 1, 0, 0, 2], got: [21, 16], quan: [1, 1] }
export const GUIDE = {
  move: { ...middle, cell: 0, dir: 1 },
  eat: { ...middle, cell: 3, dir: -1 },
  refill: { n: [0, 0, 0, 0, 0, 0, 0, 7, 1, 0, 0, 2], got: [21, 19], quan: [1, 1] },
  end: { n: [1, 1, 1, 1, 1, 0, 0, 7, 1, 0, 0, 0], got: [16, 21], quan: [1, 1] },
}

// All drawings are code: sharp at any size, no image files.
// A face is drawn around 0,0 with a radius of 48.
const INK = '#141414'
const BODY = 'M-4-47C26-50 49-26 48 3C47 31 27 48 0 48C-28 48-48 28-48 0C-48-27-30-45-4-47Z'
export const SKIN = {
  quan: { base: '#ed1c24', dark: '#b30f1b', blush: '#a50d18' },
  dan: { base: '#00a9ec', dark: '#0079bd', blush: '#5b6fc0' },
}
// The page can recolour a farmer with .court in style.css
const FARMER = Object.fromEntries(Object.entries(SKIN.dan).map(([part, colour]) => [part, `var(--${part}, ${colour})`]))
// Needed once per page
export const DEFS = `<clipPath id="body"><path d="${BODY}"/></clipPath>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd0f7"/><stop offset=".62" stop-color="#fff"/><stop offset=".7" stop-color="#f4f8dc"/><stop offset="1" stop-color="#cfe07c"/></linearGradient>`

const line = (d, w = 4) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const ink = d => `<path d="${d}" fill="${INK}"/>`
const dot = (x, y, r, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`

function ball(skin, blush) {
  const s = skin === 'dan' ? FARMER : SKIN[skin]
  return `<path d="${BODY}" fill="${s.base}"/><g clip-path="url(#body)">
<path d="M-60-60H60V60H-60ZM-10-58A52 50 0 1 0-10 42A52 50 0 1 0-10-58Z" fill="${s.dark}" fill-rule="evenodd"/>
${blush.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="6" fill="${s.blush}" opacity=".75"/>`).join('')}</g>
<path d="${BODY}" fill="none" stroke="${INK}" stroke-width="3.5"/>`
}

// Farmers: the cone hat
const FANGS = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-27 9C-10 17 10 17 27 6C26 25 14 34 0 34C-14 34-25 25-27 9Z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-24 11L-18 22-12 14-6 24 0 15 6 24 12 14 18 21 23 9Q0 19-24 11Z" fill="#fff"/><path d="M-17 28L-11 22-5 32ZM5 32L11 22 17 27Z" fill="#fff"/></g>`
const TEAR = (x, y) => `<path d="M${x} ${y}C${x + 6} ${y + 9} ${x + 7} ${y + 12} ${x + 6} ${y + 16}A6.5 6.5 0 0 1 ${x - 6} ${y + 16}C${x - 7} ${y + 12} ${x - 6} ${y + 9} ${x} ${y}Z" fill="#d9f3ff" stroke="${INK}" stroke-width="2"/>`
const GRIN = ink('M-26 9C-10 16 6 18 23 15C21 28 12 35 0 35C-14 34-24 24-26 9Z') + `<path d="M-20 14C-8 18 6 20 18 18L17 22C5 24-8 22-18 18Z" fill="#fff"/>`
// mood: [eyes, mouth]
const DAN = {
  // Blue citizens show five feelings only: normal, happy, scared, determined, angry
  smile: ['open', line('M-14 19C-5 28 9 27 17 16', 4.5)],
  calm: ['open', line('M-12 21Q2 25 15 20', 4.5)],
  happy: ['shut', GRIN],
  cheer: ['open', GRIN],
  nervous: ['afraid', line('M-20 23L-12 17-4 24 4 17 12 24 20 18', 4.5) + TEAR(38, -24)],
  scared: ['afraid', `<ellipse cx="-1" cy="22" rx="11" ry="12" fill="${INK}"/><path d="M-8 29Q-1 23 6 29Q-1 35-8 29Z" fill="#e4404a"/>` + TEAR(38, -20)],
  determined: ['mad', line('M-15 21Q1 17 17 20', 5.5)],
  firm: ['glare', line('M-14 23L16 19', 5.5)],
  angry: ['mad', line('M-17 26C-8 16 8 16 17 25', 6)],
  steam: ['mad', line('M-17 26C-8 16 8 16 17 25', 6) + `<path d="M-55 4C-66 4-66-10-56-10C-55-19-42-18-43-8C-37-3-44 5-55 4ZM55 4C66 4 66-10 56-10C55-19 42-18 43-8C37-3 44 5 55 4Z" fill="#fff" stroke="${INK}" stroke-width="3"/>`],
  oh: ['own', `<ellipse cx="-2" cy="22" rx="8" ry="10" fill="${INK}"/>`], // the Ô of the logo
  // Red citizens, in the mandarin's land: sharp teeth and despicable faces
  roar: ['angry', ink('M-25 12C-12 5 12 5 24 11C27 28 15 39 0 39C-16 39-28 28-25 12Z') + `<path d="M-19 11L-13 21-8 9ZM7 9L12 21 18 10Z" fill="#fff"/><path d="M-13 33C-7 25 8 25 13 32C6 38-6 38-13 33Z" fill="#e4404a"/>`],
  evil: ['angry', `<path d="M-27 9C-10 19 10 19 27 6C26 23 14 32 0 32C-14 32-25 23-27 9Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` + line('M-24 19C-8 27 10 27 24 17M-12 15V30M0 16V32M12 14V30', 2.5)],
  sharp: ['angry', FANGS(0, 0)],
  sneer: ['glare', line('M-18 24L2 20 19 27', 5.5) + `<path d="M4 20L8 29 13 23Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`],
  smirk: ['own', line('M-14 20C-4 28 10 26 18 15', 4.5)],
}
export const REST = ['smile', 'nervous', 'happy', 'calm', 'scared', 'cheer']
export const FIERCE = ['determined', 'angry', 'firm', 'steam']
export const RED = ['evil', 'sharp', 'smirk', 'roar', 'sneer']
export const MOODS = Object.keys(DAN)

const half = (x, y, a, r = 13) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M${-r} 0A${r} ${r} 0 0 0 ${r} 0Z" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>${dot(a > 0 ? 5 : -5, 5, 3.2)}</g>`
const white = (x, y, r) => dot(x, y, r + 1.8) + dot(x, y, r, '#fff')
const round = (x, y, dx = 3, dy = 2, r = 10.2) => white(x, y, r) + dot(x + dx, y + dy, 3.4)
const shut = (x, y, up = 1) => white(x, y, 10.2) + line(`M${x - 6} ${y + 2 * up}Q${x} ${y - 6 * up} ${x + 6} ${y + 2 * up}`, 3)
const brows = (l, r, w = 7) => line(`M-30 ${l}L-4-18`, w) + line(`M4-20L30 ${r}`, w)
const EYES = {
  own: () => half(-14, -17, 20) + half(13, -20, -24),
  open: () => round(-13, -13) + round(13, -15),
  shut: () => shut(-13, -14) + shut(13, -16),
  afraid: () => round(-14, -13, 0, 1, 12) + round(15, -15, 0, 1, 12) + line('M-33-26L-12-38M12-40L34-30', 4.5),
  angry: () => half(-15, -14, 24, 14) + half(15, -16, -26, 14) + brows(-32, -36, 6),
  mad: () => round(-14, -10, 4, 2, 11.5) + round(14, -12, -4, 2, 11.5) + brows(-34, -38, 8),
  glare: () => round(-14, -11, 4, 1, 12.5) + half(15, -13, -18, 12) + brows(-30, -32, 7),
}
export function dan(mood = 'smile', { hat = true } = {}) {
  const [eyes, mouth] = DAN[mood]
  return ball('dan', [[-31, 0], [30, -2]]) + EYES[eyes]() + mouth +
    (hat ? `<path d="M-41-33L-15-71Q-12-74-8-71L47-42Q8-50-41-33Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-32-39L-13-66" stroke="#5a5a5a" stroke-width="2.5" stroke-linecap="round"/>` : '')
}

// The mandarin: the winged hat, the round eyes, the moustache.
const HAT = `<path d="M0-70L25-66 17-45 1-48Z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${line('M-23-57L-24-52 37-43 37-49', 4.5)}<path d="M4-65L5-53" stroke="#5a5a5a" stroke-width="2.5" stroke-linecap="round"/>`
const TACHE = ink('M-34 0C-30-8-24-12-16-13L-15-8C-23-7-29-4-34 0Z') + ink('M18-7C25-4 30 3 31 11C27 5 22 0 16-2Z')
const TACHE_LOW = ink('M-22 30C-24 18-20 10-12 5L-8 8C-15 14-19 21-22 30Z') + ink('M6 4C16 2 26 8 32 17C24 12 14 8 6 9Z')
const TACHE_HIGH = ink('M-36-2C-32-9-24-12-16-12L-14-6C-23-7-29-4-36-2Z') + ink('M18-6C26-4 32 1 34 8C28 3 22 0 16-1Z')
const LAUGH = `<path d="M-10 26C4 26 16 20 22 10C30 26 16 40 4 38C-4 37-8 32-10 26Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
const QUAN = {
  panic: ['open', TACHE + ink('M-36 13C-34 1-22-5-8-4C12-3 27 9 25 22C24 32 18 32 8 27C-4 20-14 20-26 20C-33 20-36 18-36 13Z') + `<path d="M-14 17C-4 11 10 15 17 26C16 28 13 28 8 26C0 21-7 19-14 17Z" fill="#e4404a"/>`, true],
  normal: ['open', TACHE_LOW + dot(2, 27, 4.5)],
  smile: ['open', TACHE_LOW + line('M-8 26C2 32 12 29 18 22', 4)],
  laugh: ['shut', TACHE_LOW + LAUGH],
  sad: ['down', TACHE_LOW + line('M-8 32C0 24 12 24 18 31', 4)],
  evil: ['sly', TACHE_HIGH + FANGS(0, 6)],
  worry: ['open', TACHE_LOW + ink('M-8 28C0 22 14 22 20 28C16 36-2 37-8 28Z'), true],
}
export function quan(mood = 'normal') {
  const [eye, mouth, sweat] = QUAN[mood] || QUAN.normal
  const eyes = white(-7, -31, 11.3) + white(16, -28, 11.3) + (
    eye === 'shut' ? line('M-13-28Q-8-37-1-30', 3) + line('M10-25Q16-34 22-26', 3)
    : eye === 'down' ? dot(-9, -24, 3) + dot(14, -21, 3) + `<path d="M-19-32A12 12 0 0 1 5-31Z M4-29A12 12 0 0 1 28-28Z" fill="${SKIN.quan.dark}"/>`
    : eye === 'sly' ? dot(-3, -26, 3.4) + dot(12, -23, 3.4) + `<path d="M-19-36A12.6 12.6 0 0 1 5-27Z" fill="${SKIN.quan.dark}"/><path d="M4-25A12.6 12.6 0 0 1 28-33Z" fill="${SKIN.quan.dark}"/>` + line('M-21-37L5-26M4-24L30-34', 5)
    : dot(-9, -25, 3) + dot(11, -23, 3))
  return ball('quan', [[-31, -16], [31, -10]]) + eyes + mouth + HAT +
    (sweat ? `<path d="M-34-26C-28-17-26-13-27-9A7 7 0 0 1-41-9C-42-13-38-18-34-26Z" fill="#d9f3ff" stroke="${INK}" stroke-width="2"/>` : '')
}

export function fan(paper = 'dan', hand = 'quan') {
  const n = 7, pt = (r, i) => { const a = (-160 + i * 140 / n) * Math.PI / 180; return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}` }
  let folds = '', ribs = ''
  for (let i = 0; i < n; i++) {
    folds += `<path d="M${pt(24, i)}L${pt(56, i)} ${pt(56, i + 1)} ${pt(24, i + 1)}Z" fill="${SKIN[paper][i % 2 ? 'dark' : 'base']}"/>`
  }
  for (let i = 0; i <= n; i++) ribs += `M0 0L${pt(25, i)}`
  let edge = ''
  for (let i = 0; i <= n; i++) edge += (i ? 'L' : 'M') + pt(56, i)
  for (let i = n; i >= 0; i--) edge += 'L' + pt(24, i)
  return `${line(ribs, 2)}${folds}<path d="${edge}Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle r="9" fill="${SKIN[hand].base}" stroke="${INK}" stroke-width="3"/>`
}

export const shadow = (y = 58, rx = 40) => `<ellipse cx="4" cy="${y}" rx="${rx}" ry="${rx / 6}" fill="#8aa04a" opacity=".55"/>`
export const at = (x, y, s, inner, a = 0) => `<g transform="translate(${x} ${y}) scale(${s})${a ? ` rotate(${a})` : ''}">${inner}</g>`

// Ô = a farmer (his hat is the accent). Q = the mandarin.
const GLYPH = {
  A: 'M0 60L22 0 42-2 62 58 44 62 40 48 22 49 19 62ZM27 34L36 33 31 17Z',
  N: 'M0 58L2 2 18 0 33 30 32 0 50-2 52 56 36 59 19 30 18 60Z',
  U: 'M0 2L19 0 20 34C21 46 34 45 34 33L33 0 53-2 54 34C54 70 2 72 1 36Z',
}
const glyph = (g, x, y, s, a, c) => at(x, y, s, `<path d="${GLYPH[g]}" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" paint-order="stroke" fill-rule="evenodd"/>`, a)
export function logo() {
  let burst = ''
  for (let i = 0; i < 28; i++) { const r = i % 2 ? 42 : 72 + (i * 7 % 5) * 4, a = i * Math.PI / 14; burst += `${i ? 'L' : 'M'}${(118 + r * Math.cos(a)).toFixed(1)} ${(66 + r * Math.sin(a)).toFixed(1)}` }
  let tiles = '<rect width="205" height="32" fill="#ffe600"/>'
  ;[...'MANCALA'].forEach((ch, i) => {
    const x = 8 + i * 27
    tiles += `${i % 2 ? `<rect x="${x}" width="27" height="32" fill="#fff"/>` : ''}<text x="${x + 13.5}" y="24.5" text-anchor="middle" font-family="Merriweather,serif" font-weight="900" font-size="22" fill="${INK}">${ch}</text>${i ? `<path d="M${x} 0V32" stroke="${INK}" stroke-width="2"/>` : ''}`
  })
  return `<path d="${burst}Z" fill="#ffe600"/>` +
    at(52, 86, .98, dan('oh')) +
    `<path d="M112 14Q122 32 135 13" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M112 14Q122 32 135 13" fill="none" stroke="${SKIN.dan.base}" stroke-width="7" stroke-linecap="round"/>` +
    glyph('A', 88, 42, 1.12, -6, SKIN.dan.base) + glyph('N', 143, 44, .9, 8, SKIN.dan.base) +
    `<path d="M262 96L281 88 303 122 284 133Z" fill="${SKIN.quan.base}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + // the tail of the Q
    at(246, 72, 1.12, quan('panic')) +
    glyph('U', 300, 40, 1, -5, SKIN.quan.base) + glyph('A', 346, 44, 1.16, 4, SKIN.quan.base) + glyph('N', 409, 52, .92, 12, SKIN.quan.base) +
    `<g transform="translate(146 141) rotate(-3)"><clipPath id="strip"><rect width="205" height="32" rx="16"/></clipPath><g clip-path="url(#strip)">${tiles}</g><rect width="205" height="32" rx="16" fill="none" stroke="${INK}" stroke-width="3.5"/></g>`
}
export const LOGO_BOX = '-4 -20 468 200'

const cloud = (x, y, s) => at(x, y, s, '<path d="M-70 24C-92 24-92-2-68-4C-66-34-30-52-4-34C14-50 48-38 48-12C76-16 84 22 58 24Z" fill="#fff"/>')
export function scene() {
  let rays = ''
  for (let i = 0; i < 18; i += 2) { const a = Math.PI + i * Math.PI / 17, b = a + Math.PI / 17, R = 1500; rays += `M800 560L${(800 + R * Math.cos(a)).toFixed()} ${(560 + R * Math.sin(a)).toFixed()} ${(800 + R * Math.cos(b)).toFixed()} ${(560 + R * Math.sin(b)).toFixed()}Z` }
  return `<rect width="1600" height="1000" fill="url(#sky)"/><path d="${rays}" fill="#fff" opacity=".42"/>${cloud(150, 130, 1.3)}${cloud(470, 300, .9)}${cloud(1130, 150, 1.2)}${cloud(1450, 300, 1)}`
}

// The mandarin with two fans, for the winner
export const winner = () => shadow() + at(-62, -18, .95, fan('dan'), -28) + at(62, -22, .95, fan('dan'), 28) + quan('laugh')

// Two farmers over a game drawn on the ground, the mandarin peeps in. First help pages.
export function story() {
  let grid = '<path d="M330 330H670A90 45 0 0 1 700 420H300A90 45 0 0 1 330 330Z" fill="#fff" stroke="#8aa04a" stroke-width="5"/>'
  for (let i = 0; i <= 5; i++) grid += `<path d="M${340 + i * 64} 331L${325 + i * 70} 419" stroke="#8aa04a" stroke-width="4"/>`
  grid += '<path d="M333 373H668" stroke="#8aa04a" stroke-width="4"/>'
  for (let i = 0; i < 20; i++) grid += at(352 + (i % 10 >> 1) * 67 + (i % 2) * 22 + (i > 9 ? -4 : 0), i > 9 ? 398 : 353, .17, dan('smile', { hat: false }))
  return at(500, 235, 1.7, quan('smile')) + at(170, 330, 2.1, shadow() + dan('determined')) + at(840, 330, 2.1, shadow() + dan('happy')) + grid
}

import * as art from './art.js'
import { TEXT } from './text.js'
import { QUAN, owner, newGame, play, choose, canPlay, score } from './rules.js'
import { GUIDE } from './guide.js'
import { LINE, RULES, gentle, lesson } from './tutorial.js'

const $ = (q, el = document) => el.querySelector(q)
const app = $('#app'), dialog = $('#ask')
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`)
const wait = ms => new Promise(r => setTimeout(r, ms))
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// ---------- settings
const KEY = 'o-an-quan'
const opt = { music: true, sound: true, lang: navigator.language.startsWith('vi') ? 'vi' : 'en', citizens: 5, value: 5, small: false, speed: 'medium', names: ['', ''], taught: false, since: 5 }
try {
  const saved = JSON.parse(localStorage.getItem(KEY)) || {}
  if (!(saved.since >= 5)) { delete saved.small; saved.since = 5 } // 4.2 to 4.4 allowed small mandarins by default: start from the new default once
  Object.assign(opt, saved)
} catch { /* first visit, or storage is blocked */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(opt)) } catch { /* play on without saving */ } }
// How long the moving stones take, compared to fast
const PACE = { fast: 1, medium: 1.7, slow: 2.6 }
const pace = () => PACE[opt.speed] || PACE.medium
let T = TEXT[opt.lang] || TEXT.en

// ---------- sounds, made in code
let audio
const LOOP = 80 * 60 / 58, LEAD = .5 // seconds: the file has half a second of the loop on both sides, so the seam is never heard
const music = { data: null, source: null, volume: null }
async function playMusic() {
  if (!opt.music) return music.volume?.gain.setTargetAtTime(0, audio.currentTime, .15)
  audio ??= new AudioContext()
  if (!document.hidden) audio.resume()
  if (!music.data) {
    const loading = music.data = fetch('music.mp3').then(r => r.arrayBuffer()).then(b => audio.decodeAudioData(b))
    loading.catch(() => { music.data = null }) // no music now, the next touch tries again
  }
  const buffer = await music.data.catch(() => null)
  if (!buffer) return
  if (!music.source) {
    music.volume = new GainNode(audio, { gain: 0 })
    music.source = new AudioBufferSourceNode(audio, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + LOOP })
    music.source.connect(music.volume).connect(audio.destination)
    music.source.start(0, LEAD)
  }
  music.volume.gain.setTargetAtTime(opt.music ? .5 : 0, audio.currentTime, .6)
}
// Browsers allow sound only after a touch or a key
for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (opt.music && !music.source) playMusic() })
document.addEventListener('visibilitychange', () => audio?.[document.hidden ? 'suspend' : 'resume']())
function tone(from, to, time, delay = 0, type = 'sine', loud = .25) {
  if (!opt.sound) return
  audio ??= new AudioContext()
  if (!document.hidden) audio.resume()
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain()
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + time)
  g.gain.setValueAtTime(loud, t)
  g.gain.exponentialRampToValueAtTime(.001, t + time)
  o.connect(g).connect(audio.destination)
  o.start(t)
  o.stop(t + time)
}
const NOTES = [392, 440, 523, 587, 659, 784, 880, 1047]
const sfx = {
  click: () => tone(600, 300, .07),
  drop: i => tone(NOTES[i % 8], NOTES[i % 8] * .6, .12, 0, 'triangle'),
  eat: () => [0, 2, 4].forEach((n, i) => tone(NOTES[n], NOTES[n], .16, i * .07, 'triangle')),
  cheer: () => [0, 2, 4, 5, 4, 5, 7].forEach((n, i) => tone(NOTES[n], NOTES[n], .22, i * .1, 'triangle')),
}

// ---------- drawings used many times
$('#defs').innerHTML = `<defs>${art.DEFS}${art.MOODS.map(m => `<g id="dan-${m}">${art.dan(m, { hat: false })}</g>`).join('')}</defs>`
$('#scene').innerHTML = art.scene()
const svg = (box, inner, cls = '') => `<svg viewBox="${box}" class="${cls}" aria-hidden="true">${inner}</svg>`
const FACE = '-66 -80 132 148', HEAD = '-52 -52 104 104'
const logo = () => `<h1 class="logo" aria-label="Ô Ăn Quan">${svg(art.LOGO_BOX, art.logo())}</h1>`
const ICON = {
  home: 'M3 11L12 3l9 8M6 9v11h12V9M10 20v-6h4v6', redo: 'M20 11A8 8 0 1 0 18 17M20 4v7h-7', flag: 'M5 21V4M5 4c5-3 8 3 14 0v10c-6 3-9-3-14 0',
  on: 'M4 9v6h4l5 5V4L8 9ZM16 9q3 3 0 6M18.5 6q6 6 0 12', off: 'M4 9v6h4l5 5V4L8 9ZM16 9l6 6M22 9l-6 6', tune: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3M20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3', mute: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3M20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3M3 3l18 18', back: 'M15 4l-8 8 8 8', next: 'M9 4l8 8-8 8', info: 'M12 11v7M12 6v.5',
}
const icon = n => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="${ICON[n]}"/></svg>`
const button = (id, label, cls = '') => `<button data-go="${id}" class="btn ${cls}">${label}</button>`
const tool = (id, name, label) => `<button data-go="${id}" class="tool" aria-label="${label}" title="${label}">${icon(name)}</button>`

// ---------- moving between screens
let actions = {}, game = null
function show(cls, html, handlers) {
  app.className = cls
  app.innerHTML = html
  actions = handlers
  document.documentElement.lang = opt.lang
}
app.addEventListener('click', e => {
  const b = e.target.closest('[data-go]')
  if (b) { sfx.click(); actions[b.dataset.go]?.(b) }
})
// The back button or gesture of the phone
function enter() { if (!history.state) history.pushState(1, '') }
const leave = () => history.state ? history.back() : menu()
addEventListener('popstate', async () => {
  if (dialog.open) { history.pushState(1, ''); return dialog.close('') }
  if (game && !game.s.over) {
    history.pushState(1, '')
    if (await ask(T.leave, [['', T.no], ['yes', T.yes]]) === 'yes') { game = null; leave() }
  } else { game = null; menu() }
})
// side: 1 turns the question to the far player, 'both' gives each player their own answer
function ask(question, answers, side) {
  const part = list => `<h2>${esc(question)}</h2><div>${list.map(([v, l]) => `<button class="btn" value="${v}">${esc(l)}</button>`).join('')}</div>`
  dialog.innerHTML = `<form method="dialog">${side === 'both' ? `<section class="turned">${part([answers[1]])}</section><section>${part([answers[0]])}</section>` : part(answers)}</form>`
  dialog.classList.toggle('turned', side === 1)
  dialog.returnValue = ''
  dialog.showModal()
  return new Promise(r => dialog.addEventListener('close', () => r(dialog.returnValue), { once: true }))
}
dialog.addEventListener('click', e => { if (e.target.closest('button')) sfx.click() })

// ---------- menus
let installer = null
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (app.classList.contains('main')) menu() })
addEventListener('appinstalled', () => { installer = null; if (app.classList.contains('main')) menu() })

const CROWD = [[60, 60, .5, 'smile'], [150, 92, .72, 'scared'], [232, 52, .46, 'calm'], [330, 98, .98, 'cheer'], [452, 84, .74, 'angry'], [520, 52, .56, 'nervous'], [604, 74, .68, 'determined']]
const hero = () => svg('-72 -78 144 140', art.shadow(50, 60) + art.quan('panic'), 'giant') +
  svg('10 0 650 160', [...CROWD].sort((a, b) => a[1] - b[1]).map(([x, y, s, mood]) => art.at(x, y, s, art.shadow() + art.dan(mood))).join(''), 'crowd')
const page = (cls, inner, handlers) => show(`menu ${cls}`, hero() + `<main>${logo()}${inner}</main>`, handlers)

function menu() {
  page('main', `<nav>${button('one', T.one)}${button('two', T.two)}${button('settings', T.settings)}${button('help', T.help)}${installer ? button('install', T.install, 'red') : ''}</nav>
    <p class="langs"><button data-go="vi" lang="vi" aria-pressed="${opt.lang === 'vi'}">Tiếng Việt</button><button data-go="en" lang="en" aria-pressed="${opt.lang === 'en'}">English</button><button data-go="info">${T.info}</button></p>
    <a class="gamimato" href="https://gamimato.com/" target="_blank" rel="noopener" aria-label="Gamimato, more games and apps"><img src="gamimato.svg" alt="" width="209" height="48"><img src="gamimato-pressed.svg" alt="" width="209" height="48"></a>`, {
    one: () => { enter(); levels() }, two: () => { enter(); names() }, settings: () => { enter(); settings() }, help: () => { enter(); help(0) }, info: () => { enter(); info() },
    vi: () => language('vi'), en: () => language('en'), install: () => installer?.prompt(),
  })
}
function language(l) { opt.lang = l; T = TEXT[l]; save(); menu() }
function levels() {
  page('', `<nav><h2>${T.level}</h2>${T.levels.map((l, i) => button(i, l)).join('')}${button('back', T.back, 'plain')}</nav>`,
    { 0: () => start(0), 1: () => start(1), 2: () => start(2), back: leave })
}
function names() {
  page('', `<form><h2>${T.names}</h2>${[0, 1].map(i => `<label>${T.player} ${i + 1}<input maxlength="12" autocomplete="off" value="${esc(opt.names[i])}" placeholder="${T.player} ${i + 1}"></label>`).join('')}
    <button class="btn">${T.play}</button><button type="button" data-go="back" class="btn plain">${T.back}</button></form>`, { back: leave })
  $('form', app).onsubmit = e => {
    e.preventDefault()
    opt.names = [...app.querySelectorAll('input')].map(i => i.value.trim())
    save()
    start(null)
  }
}
function settings() {
  const row = (id, label, value) => `<div class="row"><span id="l-${id}">${label}</span><button data-go="${id}" class="btn" aria-describedby="l-${id}">${value}</button></div>`
  const change = f => () => { f(); save(); settings() }
  page('', `<section><h2>${T.settings}</h2>${row('music', T.music, opt.music ? T.on : T.off)}${row('sound', T.sound, opt.sound ? T.on : T.off)}${row('speed', T.speed, T.speeds[opt.speed] || T.speeds.medium)}${row('citizens', T.citizens, opt.citizens)}${row('value', T.value, opt.value)}${row('small', T.small, opt.small ? T.on : T.off)}${row('learn', T.learn.menu, T.learn.begin)}${button('back', T.back, 'plain')}</section>`, {
    music: change(() => { opt.music = !opt.music; playMusic() }), sound: change(() => { opt.sound = !opt.sound }), speed: change(() => { const all = Object.keys(PACE); opt.speed = all[(all.indexOf(opt.speed) + 1) % 3] }), citizens: change(() => { opt.citizens = opt.citizens === 5 ? 3 : opt.citizens + 1 }),
    value: change(() => { opt.value = 15 - opt.value }), small: change(() => { opt.small = !opt.small }), learn, back: leave,
  })
}
function info() {
  page('', `<section><h2>${T.info}</h2>${T.credits.map(c => `<p>${c}</p>`).join('')}${button('back', T.back, 'plain')}</section>`, { back: leave })
}

// ---------- the board: 12 cells around a ring, upright on narrow screens
// Face to face, everyone's lands lie in a row in front of them, taller when the screen has room
function geometry(box, face) {
  const ratio = box.width / box.height, upright = !face && ratio < 1, tall = face && ratio < 2.4
  const [w, h, q] = upright ? [170, 98, 122] : tall ? [100, Math.max(118, Math.min(240, 350 / ratio - 28)), 92] : [108, 118, 130]
  const W = upright ? 2 * w : 2 * q + 5 * w, H = upright ? 2 * q + 5 * h : 2 * h
  const cells = Array.from({ length: 12 }, (_, c) => {
    const near = c < 6, i = near ? c : 10 - c
    if (c === 5) return upright ? { x: 0, y: 0, w: W, h: q } : { x: W - q, y: 0, w: q, h: H }
    if (c === 11) return upright ? { x: 0, y: H - q, w: W, h: q } : { x: 0, y: 0, w: q, h: H }
    return upright ? { x: near ? w : 0, y: q + (4 - i) * h, w, h } : { x: q + i * w, y: near ? h : 0, w, h }
  })
  return { upright, W, H, cells, edge: tall ? 8 : 22, turned: c => face && c > 4 && c < 11 }
}
const FRAME = '#8aa04a'
function frame(g) {
  let d = ''
  for (const [c, r] of g.cells.entries()) {
    if (QUAN.includes(c)) d += g.upright ? `M0 ${c === 5 ? r.h : r.y}H${g.W}` : `M${c === 5 ? r.x : r.w} 0V${g.H}`
    else if (g.upright ? c < 4 : c < 4) d += g.upright ? `M0 ${r.y}H${g.W}` : `M${r.x + r.w} 0V${g.H}`
  }
  d += g.upright ? `M${g.W / 2} ${g.cells[5].h}V${g.cells[11].y}` : `M${g.cells[11].w} ${g.H / 2}H${g.cells[5].x}`
  return `<rect x="4" y="7" width="${g.W}" height="${g.H}" rx="58" fill="${FRAME}" opacity=".35"/><rect width="${g.W}" height="${g.H}" rx="58" fill="#fffdf4" stroke="${FRAME}" stroke-width="5"/><path d="${d}" stroke="${FRAME}" stroke-width="3.5"/>`
}
// Where n citizens stand in a cell, as large as they fit
function spots(r, c, n, hasQuan) {
  let b = { x: r.x + 8, y: r.y + 8, w: r.w - 16, h: r.h - 20 }
  if (QUAN.includes(c)) {
    const wide = r.w > r.h
    b = wide ? { x: r.x + 26, y: r.y + 10, w: r.w - 52, h: r.h - 20 } : { x: r.x + 16, y: r.y + 24, w: r.w - 32, h: r.h - 48 }
    if (hasQuan) b = wide ? { ...b, x: r.x + 130, w: r.w - 156 } : { ...b, y: r.y + 122, h: r.h - 146 }
  }
  let cols = 1, d = 0
  for (let k = 1; k <= n; k++) { const s = Math.min(b.w / k, b.h / Math.ceil(n / k), 42); if (s > d || (game?.face && s === d)) { d = s; cols = k } }
  const rows = Math.ceil(n / cols)
  return Array.from({ length: n }, (_, i) => {
    const y = i / cols | 0, inRow = y === rows - 1 ? n - y * cols : cols
    return { x: b.x + b.w / 2 + (i % cols - (inRow - 1) / 2) * d, y: b.y + b.h / 2 + (y - (rows - 1) / 2) * d, k: d * .9 / 100, a: (i * 37 + c * 23) % 25 - 12 }
  })
}
const quanSpot = (r, n) => !n ? { x: r.x + r.w / 2, y: r.y + r.h / 2 + 7, k: Math.min(.9, r.w / 125) }
  : r.w > r.h ? { x: r.x + 82, y: r.y + r.h / 2 + 8, k: .78 } : { x: r.x + r.w / 2, y: r.y + 76, k: Math.min(.82, r.w / 125) }
// The far player's half of the board, seen from their side
const turn180 = (r, p) => ({ ...p, x: 2 * r.x + r.w - p.x, y: 2 * r.y + r.h - p.y, a: (p.a || 0) + 180 })
const css = p => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${p.k.toFixed(3)}) rotate(${p.a || 0}deg)`
// The chosen land, and the two arrow buttons beside the board that never cover a stone
const chosen = r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#ffe9a3" stroke="#141414" stroke-width="5"/>`
const marked = r => `<rect class="mark" x="${r.x + 3}" y="${r.y + 3}" width="${r.w - 6}" height="${r.h - 6}" rx="14"/>`
const way = (x, y, size, angle, cls = '', attrs = '') => `<g class="way ${cls}" ${attrs} transform="translate(${x} ${y}) scale(${size / 50})"><rect class="drop" x="-25" y="-21" width="50" height="50" rx="15"/><g class="key"><rect x="-25" y="-25" width="50" height="50" rx="15"/><path d="M-16-7H1V-18L20 0 1 18V7H-16Z" transform="rotate(${angle}) scale(.9)"/></g></g>`
// Room for the buttons: a lane on every side where someone chooses, or the free corners of a phone held sideways
function fit(box, face, both) {
  const short = innerHeight <= 460 && innerWidth > innerHeight, size = Math.max(48, Math.min(64, Math.min(innerWidth, innerHeight) * .075))
  const lanes = short ? 0 : both ? 2 : 1, lane = size + 14, upright = !face && box.width < box.height
  const g = geometry(upright ? { width: box.width - lanes * lane, height: box.height } : { width: box.width, height: box.height - lanes * lane }, face)
  const [x, y] = g.upright ? [2 - lanes, 2] : [2, 2 - lanes] // sides that keep the plain margin
  const k = Math.min((box.width - (2 - x) * lane) / (g.W + x * g.edge), (box.height - (2 - y) * lane) / (g.H + y * 28)), l = lane / k
  const left = g.upright && lanes > 1 ? l : g.edge, top = !g.upright && lanes > 1 ? l : 26
  const view = [-left, -top, g.W + left + (g.upright && lanes ? l : g.edge), g.H + top + (!g.upright && lanes ? l : 30)]
  // where the middle between the two buttons is, for a land
  const spot = c => {
    const r = g.cells[c], far = owner(c) === 1, out = (size / 2 + 7) / k
    if (short) {
      const top = face && far, ox = view[0] + view[2] / 2, oy = view[1] + view[3] / 2 // the drawing sits in the middle of the box
      return { x: ox + (top ? -1 : 1) * (innerWidth / 2 - size - 18) / k, y: oy + ((top ? size / 2 + 5 : innerHeight - size / 2 - 9) - box.top - box.height / 2) / k }
    }
    return g.upright ? { x: far ? -out : g.W + out, y: r.y + r.h / 2 } : { x: r.x + r.w / 2, y: far ? -out : g.H + out }
  }
  return Object.assign(g, { view, size: size / k, spot })
}

// ---------- playing
const mode = level => level === null ? 'two players' : ['easy', 'normal', 'difficult'][level] // for the site's play counts
async function start(level, coach) {
  const names = coach ? [T.learn.you, T.computer] : [0, 1].map(p => p && level !== null ? T.computer : (level === null && opt.names[p]) || `${T.player} ${p + 1}`)
  const face = level === null && matchMedia('(hover: none) and (pointer: coarse)').matches // a phone or tablet between two players
  const me = game = { level, names, face, coach, s: newGame(coach ? RULES : opt), cells: [], shown: { got: [0, 0], quan: [0, 0] }, busy: true, pick: null }
  show(coach ? 'play learn' : face ? 'play face' : 'play', `
    <section class="panel p1"></section><section class="panel p0"></section>
    ${logo()}
    <div class="tools">${tool('home', 'home', T.home)}${tool('redo', 'redo', T.redo)}${face || coach ? '' : tool('flag', 'flag', T.flag)}${tool('music', opt.music ? 'tune' : 'mute', T.music)}${tool('sound', opt.sound ? 'on' : 'off', T.sound)}</div>
    <div class="table"><svg id="board" role="group" aria-label="Ô Ăn Quan"><g class="base"></g><g class="under"></g><g class="stones"></g><g class="hits"></g></svg><div class="shout" role="status"></div></div>${coach ? '<aside class="coach" role="status"></aside>' : ''}`, {
    home: () => history.state ? history.back() : menu(),
    redo: async () => { if (await ask(T.restart, [['', T.no], ['yes', T.yes]]) === 'yes') coach ? learn() : start(level) },
    flag: async () => {
      const p = me.s.turn
      if (await ask(T.resign(names[p]), [['', T.no], ['yes', T.yes]], face && p) === 'yes' && game === me) result(me, 1 - p, false)
    },
    music: b => { opt.music = !opt.music; save(); playMusic(); b.innerHTML = icon(opt.music ? 'tune' : 'mute') },
    sound: b => { opt.sound = !opt.sound; save(); b.innerHTML = icon(opt.sound ? 'on' : 'off') },
    ...coach?.actions,
  })
  $('#board').style.setProperty('--pace', pace())
  const layer = $('.stones')
  for (let c = 0; c < 12; c++) {
    me.cells[c] = []
    if (QUAN.includes(c)) me.cells[c].quan = stone(layer, 'quan')
    for (let i = 0; i < me.s.n[c]; i++) me.cells[c].push(stone(layer, 'dan'))
  }
  layout()
  resized.disconnect()
  resized.observe($('.table'))
  if (coach) return coach.begin(me)
  const first = await ask(T.first, [['0', names[0]], ['1', names[1]]], face && 'both')
  if (game !== me) return
  if (first === '') { game = null; return leave() }
  me.s.turn = +first
  window.track?.('game_start', { mode: mode(level) })
  turn(me)
}
function stone(layer, skin) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  el.setAttribute('class', 'stone')
  layer.append(el)
  const nth = layer.children.length // neighbours get different faces
  const s = { el, skin, rest: art.REST[nth * 5 % art.REST.length], fierce: art.FIERCE[(nth * 2 + (nth / 5 | 0)) % art.FIERCE.length], red: art.RED[nth * 3 % art.RED.length] }
  mood(s, skin === 'quan' ? 'evil' : s.rest)
  return s
}
function mood(s, m) {
  if (s.mood === m) return
  s.mood = m
  s.el.innerHTML = s.skin === 'quan' ? art.quan(m) : `<use href="#dan-${m}"/>`
}
function layout() {
  if (!game || !$('#board')) return
  const box = $('.table').getBoundingClientRect(), g = game.g = fit(box, game.face, game.level === null)
  $('#board').setAttribute('viewBox', g.view.join(' '))
  $('.base').innerHTML = frame(g)
  for (let c = 0; c < 12; c++) arrange(c)
  refresh()
}
const resized = new ResizeObserver(layout) // also when the panels grow
function arrange(c) {
  const list = game.cells[c], r = game.g.cells[c], place = p => css(game.g.turned(c) ? turn180(r, p) : p)
  spots(r, c, list.length, !!list.quan).forEach((p, i) => { list[i].el.style.transform = place(p) })
  if (QUAN.includes(c)) for (const s of list) { s.el.classList.add('court'); mood(s, s.red) }
  if (list.quan) {
    list.quan.el.style.transform = place(quanSpot(r, list.length))
    // Five citizens around him: a prize everyone wants, and never too small to capture
    mood(list.quan, list.length >= 5 ? 'worry' : 'evil')
  }
}
// Everyone in the lands of the side to move gets fierce, the others relax, and the mandarins' people turn nasty
function faces() {
  game.cells.forEach((list, c) => {
    const angry = !QUAN.includes(c) && owner(c) === game.s.turn && !game.s.over
    for (const s of list) { mood(s, QUAN.includes(c) ? s.red : angry ? s.fierce : s.rest); s.el.classList.toggle('angry', angry) }
  })
}
// Panels, playable cells, chosen cell
function refresh() {
  const { s, g, names, level, busy, pick, shown } = game, human = p => level === null || !p
  for (const p of [0, 1]) {
    const now = s.turn === p && !s.over
    const status = !now ? T.waiting : game.paused ? '&nbsp;' : !human(p) ? (busy ? T.moving : T.thinking) : busy ? T.moving : pick === null ? T.pick : T.direction
    const el = $(`.p${p}`)
    el.classList.toggle('now', now)
    el.innerHTML = `${svg(HEAD, `<use href="#dan-${now ? 'determined' : 'smile'}"/>`, 'who')}<b class="name">${esc(names[p])}</b><span class="status">${status}</span>
      <span class="got">${svg(HEAD, '<use href="#dan-smile"/>')}${shown.got[p]} ${svg('-60 -76 120 128', art.quan())}${shown.quan[p]}</span><strong class="score">${shown.got[p] + shown.quan[p] * s.value}</strong>${game.face ? tool('flag', 'flag', T.flag) : ''}`
    if (game.face) $('.tool', el).hidden = !now
  }
  const mine = !busy && human(s.turn), aim = mine && game.aim, may = c => canPlay(s, c) && !(game.only && c !== aim[0])
  let hits = ''
  g.cells.forEach((r, c) => {
    const n = game.cells[c].length, can = mine && may(c)
    hits += `<text x="${r.x + (QUAN.includes(c) ? r.w / 2 : r.w - 7)}" y="${r.y + r.h - 7}" text-anchor="${QUAN.includes(c) ? 'middle' : 'end'}"${g.turned(c) ? ` transform="rotate(180 ${r.x + r.w / 2} ${r.y + r.h / 2})"` : ''}>${n || ''}</text>`
    if (can) hits += `<rect class="cell" data-c="${c}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" tabindex="0" role="button" aria-pressed="${pick === c}" aria-label="${T.land(n)}"/>`
  })
  if (pick !== null) {
    const v = g.upright, at = g.spot(pick), d = g.size * .56, sign = v === (owner(pick) === 0) ? 1 : -1 // +1 is right for the lower player and up for the right one
    for (const i of [-1, 1]) hits += way(at.x + (v ? 0 : i * d), at.y + (v ? i * d : 0), g.size, v ? i * 90 : i < 0 ? 180 : 0, !(aim && aim[0] === pick) ? '' : aim[1] === -i * sign ? 'aim' : game.only ? 'off' : '', `data-d="${-i * sign}" role="button" tabindex="0" aria-label="${v ? i < 0 ? T.up : T.down : i < 0 ? T.left : T.right}"`)
  }
  $('.under').innerHTML = pick !== null ? chosen(g.cells[pick]) : mine ? g.cells.map((r, c) => may(c) ? `<rect class="can ${aim && aim[0] === c ? 'aim' : ''}" x="${r.x + 2}" y="${r.y + 2}" width="${r.w - 4}" height="${r.h - 4}"/>` : '').join('') : (game.marks || []).map(c => marked(g.cells[c])).join('')
  $('.hits').innerHTML = hits
  if (!game.face && !game.coach) $('[data-go=flag]').hidden = !human(s.turn)
}
function tap(el) {
  if (!game || game.busy || !el) return
  if (el.dataset.d) return game.only && +el.dataset.d !== game.aim[1] ? undefined : go(game, game.pick, +el.dataset.d)
  if (!el.dataset.c) { if (game.pick !== null) { game.pick = null; refresh() } return }
  sfx.click()
  game.pick = +el.dataset.c
  refresh()
  $('.way')?.focus({ preventScroll: true })
  game.coach?.picked(game)
}
app.addEventListener('click', e => { if (e.target.closest('#board')) tap(e.target.closest('.cell,.way') || $('#board')) })
addEventListener('keydown', e => {
  if (!game || game.busy || dialog.open) return
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.cell,.way')) { e.preventDefault(); tap(e.target) }
  if (e.key === 'Escape' && game.pick !== null) { game.pick = null; refresh() }
  const way = { ArrowLeft: T.left, ArrowRight: T.right, ArrowUp: T.up, ArrowDown: T.down }[e.key]
  if (way && game.pick !== null) tap([...app.querySelectorAll('.way')].find(w => w.getAttribute('aria-label') === way))
})

async function turn(me) {
  if (game !== me) return
  me.busy = false
  me.pick = null
  faces()
  me.coach?.turn(me)
  refresh()
  if (me.level === null || !me.s.turn) return
  await wait(me.coach ? 1600 : 1000)
  if (game === me) go(me, ...me.coach ? me.coach.answer(me) : choose(me.s, me.level))
}
const flash = async (me, text, ms, to = [me.s.turn]) => { // face to face: to = who should read it
  const el = $('.shout')
  sfx.cheer()
  el.innerHTML = me.face ? [1, 0].map(p => `<div class="${p ? 'turned' : ''}">${to.includes(p) ? `<span>${text}</span>` : ''}</div>`).join('') : `<span>${text}</span>`
  await wait(ms)
  if (game === me) el.innerHTML = ''
}
// Captured pieces fly to the panel of player p one after another, and each one counts when it lands
async function fly(me, stones, p) {
  const m = $('#board').getScreenCTM().inverse(), icons = document.querySelectorAll(`.p${p} .got svg`), gap = Math.min(70, 600 / stones.length)
  const target = skin => {
    let box = icons[skin === 'quan' ? 1 : 0].getBoundingClientRect()
    if (!box.width) box = $(`.p${p} .score`).getBoundingClientRect() // the small panel of the tutorial has only the score
    return new DOMPoint(box.x + box.width / 2, box.y + box.height / 2).matrixTransform(m)
  }
  const goal = { dan: target('dan'), quan: target('quan') }
  await Promise.all(stones.map(async (s, i) => {
    const to = goal[s.skin]
    mood(s, s.skin === 'quan' ? 'panic' : 'scared')
    s.el.parentNode.append(s.el)
    s.el.classList.remove('angry')
    s.el.getBoundingClientRect() // moving it to the top layer stops its transitions, unless it is drawn there first
    s.el.classList.add('fly', 'up')
    s.el.style.transitionDelay = `${i * gap * pace()}ms`
    s.el.style.transform = css({ x: to.x, y: to.y, k: .24 })
    await wait((i * gap + 600) * pace())
    if (game !== me) return
    s.el.remove()
    me.shown[s.skin === 'quan' ? 'quan' : 'got'][p]++
    refresh()
    $(`.p${p}`).animate([{ transform: 'scale(1.05)' }, { transform: 'none' }], 180)
  }))
}
async function go(me, cell, dir) {
  const { s, cells, shown } = me, p = s.turn, before = { got: s.got[p], quan: s.quan[p] }
  me.busy = true
  me.pick = me.aim = me.only = null
  // Show this player as moving until the animation is over
  const real = { ...s, n: [...s.n], q: [...s.q], got: [...s.got], quan: [...s.quan] }
  const steps = play(real, cell, dir)
  const eaten = steps.filter(x => x.t === 'eat').reduce((a, x) => a + x.n, 0)
  let hand = [], i = 0
  refresh()
  for (const [at, x] of steps.entries()) {
    if (me.coach) {
      await me.coach.step(me, x, x.t === 'refill' ? x.p : p, dir, at)
      if (game !== me) return
    }
    if (x.t === 'take') {
      hand = cells[x.c].splice(0)
      for (const h of hand) { mood(h, 'determined'); h.el.classList.remove('angry'); h.el.parentNode.append(h.el); h.el.getBoundingClientRect(); h.el.classList.add('up') }
      const r = me.g.cells[x.c]
      hand.forEach((h, k) => { h.el.style.transform = css({ x: r.x + r.w / 2 + (k - (hand.length - 1) / 2) * Math.min(26, 90 / hand.length), y: r.y + r.h / 2 + (k % 2 ? 7 : -7), k: .42, a: me.face && p ? 180 : 0 }) })
      refresh()
      await wait(380 * pace())
    } else if (x.t === 'drop') {
      const h = hand.shift()
      h.el.classList.remove('up')
      mood(h, owner(x.c) === p && !QUAN.includes(x.c) ? h.fierce : h.rest)
      cells[x.c].push(h)
      arrange(x.c)
      sfx.drop(i++)
      refresh()
      await wait(270 * pace())
    } else if (x.t === 'eat') {
      const taken = cells[x.c].splice(0)
      const all = [...taken]
      if (x.q) { all.push(cells[x.c].quan); cells[x.c].quan = null }
      refresh()
      sfx.eat()
      await fly(me, all, p)
      if (game !== me) return
      await wait(200 * pace())
    }
    if (game !== me) return
  }
  Object.assign(s, real)
  const last = steps.at(-1)
  if (s.over) {
    refresh()
    await Promise.all([flash(me, T.end, 2200, [0, 1]), ...[0, 1].map(o => fly(me, cells.flatMap((list, c) => owner(c) === o ? list.splice(0) : []), o))])
    if (game === me) { shown.got = [...s.got]; result(me, score(s, 0) === score(s, 1) ? null : +(score(s, 1) > score(s, 0)), true) }
    return
  }
  if (s.quan[p] > before.quan) await flash(me, T.mandarin, 1900, [p])
  else if (eaten > 10) await flash(me, T.great, 1700, [p])
  if (game !== me) return
  if (last.t === 'refill') {
    const own = last.p * 6, box = $(`.p${last.p} .got`).getBoundingClientRect(), from = new DOMPoint(box.x + 20, box.y).matrixTransform($('#board').getScreenCTM().inverse())
    for (let c = own; c < own + 5; c++) {
      const n = stone($('.stones'), 'dan')
      n.el.style.transform = css({ x: from.x, y: from.y, k: .2 })
      n.el.getBoundingClientRect() // start the flight from here
      cells[c].push(n)
      arrange(c)
    }
    shown.got[last.p] -= 5
    refresh()
    await wait(600 * pace())
  }
  turn(me)
}
// Now and then someone changes their face
setInterval(() => {
  if (!game || game.busy || calm.matches || document.hidden) return
  const list = game.cells.flat(), s = list[Math.random() * list.length | 0]
  if (!s) return
  const set = s.mood === s.red ? 'red' : s.mood === s.fierce ? 'fierce' : 'rest', faces = art[set.toUpperCase()], next = faces[Math.random() * faces.length | 0]
  s[set] = next
  mood(s, next)
}, 700)

function result(me, winner, counted) {
  const { s, names, level, coach } = me, alone = level !== null, lost = alone && winner === 1
  game = null
  window.track?.('game_finish', { mode: coach ? 'tutorial' : mode(level), ...(alone && { result: winner === null ? 'draw' : lost ? 'lose' : 'win' }) })
  const title = winner === null ? T.draw : !alone ? T.wins(names[winner]) : lost ? T.lose : T.win
  const crowd = m => [[-150, 30, .42], [-112, -48, .32], [152, 24, .42], [118, -56, .32], [-84, 52, .3], [86, 54, .32]].map(([x, y, k], i) => art.at(x, y, k, art.dan(m), (i * 47) % 40 - 20)).join('')
  const pic = winner === null ? art.at(-62, 6, 1, art.shadow() + art.dan('calm')) + art.at(62, 6, 1, art.shadow() + art.dan('calm'))
    : lost ? art.at(0, 0, 1, art.shadow() + art.quan('sad')) + art.at(-112, 22, .7, art.shadow() + art.dan('happy')) + art.at(112, 22, .7, art.shadow() + art.dan('happy'))
    : crowd('happy') + art.winner()
  const head = text => `<h1>${esc(text)}</h1>${counted ? `<p class="scores">${names.map((n, p) => `<span>${esc(n)} <b>${score(s, p)}</b></span>`).join('')}</p>` : ''}`
  const own = p => winner === null ? T.draw : winner === p ? T.win : T.lose // face to face, everyone reads their own result
  show('result', `<main>${me.face ? `<header class="turned">${head(own(1))}</header>` : head(title)}
    ${svg('-185 -92 370 165', pic, 'pic')}${me.face ? `<header>${head(own(0))}</header>` : ''}<nav>${button('again', coach ? T.learn.after : T.again)}${button('back', T.back, 'plain')}</nav></main>`, { again: () => coach ? levels() : start(level), back: leave })
}

// ---------- the tutorial: a real game with a coach, who stops it to explain each rule the first time it happens
function learn() {
  const L = T.learn, seen = new Set(), taught = () => { opt.taught = true; save() }
  let turns = 0, eaten = false, answer
  // Without buttons the text just stays there. With them, the promise waits for one.
  const say = (me, text, buttons = '', marks = [], who = 'dan') => {
    if (game !== me) return
    $('.coach').innerHTML = `${svg(FACE, who === 'quan' ? art.quan('evil') : art.dan('cheer'))}<p>${text}</p>${buttons && `<div>${buttons}</div>`}`
    me.marks = marks
    me.paused = !!buttons && buttons !== hint
    refresh()
    if (!buttons || buttons === hint) return
    $('.coach .go').focus({ preventScroll: true })
    return new Promise(r => { answer = r })
  }
  const go = (id, label) => button(id, label, 'go'), hint = button('hint', L.hint, 'plain'), ok = go('ok', L.ok)
  const speak = l => { opt.lang = l; T = TEXT[l]; save(); learn() }
  start(0, {
    actions: {
      ok: () => { $('.coach div')?.remove(); game.paused = false; answer?.() },
      skip: () => { taught(); game = null; leave() },
      hint: () => { if (!game || game.busy) return; game.aim = choose(game.s, 2); game.pick = null; say(game, L.hinted, hint) },
      vi: () => speak('vi'), en: () => speak('en'),
    },
    async begin(me) {
      const other = opt.lang === 'vi' ? 'en' : 'vi'
      await say(me, L.hello, go('ok', L.begin) + button('skip', L.skip, 'plain') + button(other, TEXT[other].learn.speak, 'plain'))
      if (game !== me) return
      enter()
      taught()
      window.track?.('game_start', { mode: 'tutorial' })
      await say(me, L.goal, ok, [0, 1, 2, 3, 4])
      if (game === me) turn(me)
    },
    turn(me) {
      const plan = LINE[turns]
      me.marks = []
      if (me.s.turn) return seen.has('free') || say(me, L.their)
      me.aim = plan
      me.only = !!plan
      if (plan) return say(me, L.turns[turns / 2])
      say(me, seen.has('free') ? L.your : L.free, hint)
      seen.add('free')
    },
    picked(me) { if (me.only) say(me, L.way) },
    answer: me => LINE[turns] || gentle(me.s),
    async step(me, x, p, dir, at) {
      if (!at) { turns++; eaten = false }
      if (x.t === 'drop' || !at) return seen.has('sow') || (seen.add('sow'), say(me, L.sow))
      // the board on screen is right up to this step, the real one is already further
      const now = { n: me.cells.map(list => list.length) }
      const [key, n, marks] = x.t === 'take' ? ['again', 0, [x.c]] : lesson(x, p, dir, now, eaten)
      eaten ||= x.t === 'eat'
      const text = typeof L[key] === 'function' ? L[key](n) : L[key], who = key === 'small' || key === 'mandarin' ? 'quan' : 'dan'
      if (!seen.has(key)) { seen.add(key); await say(me, text, ok, marks, who); if (game === me) { me.marks = []; refresh() } }
      else if (x.t !== 'take') say(me, text, '', [], who)
    },
  })
}

// ---------- the guide: the pages and positions of the 2013 game, drawn on the same board
const G = geometry({ width: 2, height: 1 })
const DARK = '#1d1d1d', RED = '#bd0129', GREEN = '#2f7d32', MINE = '#ffe3dc', THEIRS = '#eceee2', GOOD = '#dcf0bd'
const mid = c => G.cells[c].x + G.cells[c].w / 2
const low = c => G.cells[c].y + 88 // where the stones that move stand, with room above for the arrows
const narrow = () => innerWidth < innerHeight // an upright phone: closer pictures, larger labels
const NEAR = '122 58 556 258' // only your own row
const face = (x, y, mood, k = .36, cls = '') => `<use href="#dan-${mood}" transform="translate(${x} ${y}) scale(${k})"${cls && ` class="${cls}"`}/>`
const words = (x, y, text, color = DARK, cls = 'word') => `<text x="${x}" y="${y}" text-anchor="middle" class="${cls}" fill="${color}">${text}</text>`
const tint = (c, color) => { const r = G.cells[c]; return QUAN.includes(c) ? '' : `<rect x="${r.x + 2}" y="${r.y + 2}" width="${r.w - 4}" height="${r.h - 4}" fill="${color}"/>` }
const tip = (x, y, a, color) => `<path d="M0 0L-15-9V9Z" transform="translate(${x} ${y}) rotate(${a})" fill="${color}"/>`
// A jump from above one place to above another, with its number at the top
function jump(x1, x2, y, height, label, color = RED, dash = '') {
  const top = y - height / .75, peak = y - height, m = (x1 + x2) / 2
  return `<path d="M${x1} ${y}C${x1} ${top} ${x2} ${top} ${x2} ${y - 11}" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"${dash && ` stroke-dasharray="${dash}"`}/>${tip(x2, y + 3, 90, color)}` +
    (label ? `<circle cx="${m}" cy="${peak}" r="13" fill="${color}"/>${words(m, peak + 5.8, label, '#fff', 'num')}` : '')
}
const arrow = (x1, y1, x2, y2, color) => { const up = y2 < y1 ? -1 : 1; return `<path d="M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2 - 10 * up}" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/>${tip(x2, y2 + 3 * up, 90 * up, color)}` }
// What a player has: name, then signs and sums
function sum(p, parts, at = 400) {
  let x = 16, inner = ''
  const k = narrow() && at === 400 ? 1.3 : 1
  for (const t of [p ? T.guide.them : T.guide.you, ...parts]) {
    if (t === 'dan' || t === 'quan') { inner += art.at(x + 14, t === 'dan' ? 20 : 23, t === 'dan' ? .25 : .23, t === 'dan' ? '<use href="#dan-smile"/>' : art.quan()); x += 34 }
    else { inner += `<text x="${x}" y="27.5" class="sum${t.startsWith('=') ? ' total' : ''}">${t}</text>`; x += t.length * 12 + (x > 16 ? 10 : 16) }
  }
  return `<g transform="translate(${at - x * k / 2} ${p ? -22 - 40 * k : 258}) scale(${k})"><rect width="${x + 4}" height="40" rx="20" fill="#fff" stroke="${DARK}" stroke-width="2.5"/>${inner}</g>`
}
const sign = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="${RED}" stroke="#fff" stroke-width="3"/><path d="M${x - 9} ${y}H${x + 9}" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`
// n: citizens to draw in their usual places, q: mandarins, on: the cells this page is about (the rest is dimmed)
function board({ n = [], q = [0, 0], on, tints = [], under = '', extra = '', box = '-14 -70 828 376' }) {
  let s = frame(G) + tints.map(t => tint(...t)).join('') + under
  G.cells.forEach((r, c) => {
    const quan = QUAN.includes(c) && q[c === 5 ? 0 : 1], k = n[c] || 0
    let cell = spots(r, c, k, quan).map((p, i) => `<use href="#dan-${QUAN.includes(c) ? art.RED[(i * 2 + c) % art.RED.length] : owner(c) ? art.REST[(i * 2 + c) % art.REST.length] : art.FIERCE[(i + c) % art.FIERCE.length]}" transform="translate(${p.x} ${p.y}) scale(${p.k}) rotate(${p.a})"${QUAN.includes(c) ? ' class="court"' : ''}/>`).join('')
    if (quan) { const p = quanSpot(r, k); cell += art.at(p.x, p.y, p.k, art.quan(k > 4 ? 'worry' : 'evil')) }
    s += on && !on.includes(c) ? `<g opacity=".3">${cell}</g>` : cell
  })
  return svg(box, s + extra)
}
const five = from => [0, 1, 2, 3, 4].map(i => from + i)
const rows = [...five(0).map(c => [c, MINE]), ...five(6).map(c => [c, THEIRS])]
const others = (n, own) => n.map((k, c) => own.includes(c) ? 0 : k)
const PICTURES = [
  () => svg('30 60 940 390', art.story()),
  () => svg('30 60 940 390', art.at(320, 262, 2.6, art.shadow() + art.quan('laugh')) + art.at(705, 250, 1, `<path d="M-190-130H190V120H-190Z" fill="#fffdf4" stroke="#141414" stroke-width="7" stroke-linejoin="round"/><text x="0" y="22" text-anchor="middle" class="big">2 − 5 = −3</text>`) + art.at(905, 392, .85, art.dan('cheer'))),
  () => board({ n: newGame().n, q: [1, 1], tints: rows, extra: words(400, -22, T.guide.theirs) + words(400, 284, T.guide.yours, RED) + words(68, 208, T.guide.quan, DARK, 'small') + words(732, 208, T.guide.quan, DARK, 'small') }),
  () => board({ box: narrow() ? NEAR : undefined, n: newGame().n, q: [1, 1], under: chosen(G.cells[2]), extra: way(mid(2) - 29, 271, 50, 180) + way(mid(2) + 29, 271, 50, 0) }),
  () => {
    const { n } = GUIDE.move
    return board({ box: narrow() ? '122 58 556 190' : undefined, n: others(n, five(0)), on: five(0), tints: [[0, MINE], [3, GOOD]], extra:
      face(mid(0) - 21, low(0), 'determined') + face(mid(0) + 21, low(0), 'firm') + face(mid(3), low(3), 'angry') + [1, 2, 4].map(c => face(mid(c), low(c), 'determined', .36, 'ghost')).join('') +
      jump(mid(0) + 21, mid(1), low(0) - 22, 22, 1) + jump(mid(0) - 21, mid(2), low(0) - 22, 52, 2) + jump(mid(3), mid(4), low(0) - 22, 34, 3) })
  },
  () => {
    const { n, got } = GUIDE.eat
    return board({ box: narrow() ? NEAR : undefined, n: others(n, five(0)), on: five(0), tints: [[3, MINE], [0, GOOD]], extra:
      face(mid(0) - 21, low(0), 'scared') + face(mid(0) + 21, low(0), 'scared') + face(mid(3), low(3), 'determined') + face(mid(2), low(2), 'determined', .36, 'ghost') + words(mid(1), low(1) + 6, T.guide.empty, '#6b7340') +
      jump(mid(3), mid(2) + 8, low(0) - 22, 34, 1) + jump(mid(2) - 8, mid(0), low(0) - 22, 48, 2, GREEN, '2 9') +
      arrow(mid(0), 228, mid(0), 254, GREEN) + sum(0, ['dan', `${got[0]} + ${n[0]}`, `= ${got[0] + n[0]}`], mid(0) + (narrow() ? 64 : 40)) })
  },
  () => {
    // Two short pieces of the board: two empty lands ahead, and a mandarin land ahead
    const stack = narrow(), piece = (x, w, inner, text, y = 0) => `<g transform="translate(${x} ${40 + y})">${inner}</g>` + words(x + w / 2, 196 + y, text)
    const line = (w, end) => `<path d="${end ? `M0 0H${w - 58}A58 58 0 0 1 ${w} 58V118H0Z` : `M0 0H${w}V118H0Z`}" fill="#fffdf4" stroke="${FRAME}" stroke-width="5" stroke-linejoin="round"/>`
    const cut = x => `<path d="M${x} 0V118" stroke="${FRAME}" stroke-width="3.5"/>`
    const walk = jump(-34, 54, 64, 40) + face(54, 86, 'angry')
    return svg(stack ? '0 -10 420 450' : '-14 -20 828 236',
      piece(60, 324, line(324) + cut(108) + cut(216) + walk + words(162, 92, T.guide.empty, '#6b7340') + words(270, 92, T.guide.empty, '#6b7340') + sign(108, 40), T.guide.two) +
      piece(stack ? 103 : 500, 238, line(238, true) + cut(108) + walk + art.at(178, 66, .82, art.quan('evil')) + sign(108, 40), T.guide.next, stack ? 226 : 0))
  },
  () => {
    const { n, got } = GUIDE.refill
    return board({ box: narrow() ? NEAR : undefined, n, on: five(0), tints: five(0).map(c => [c, MINE]), extra: five(0).map(c => face(mid(c), 168, 'nervous') + arrow(400 + (c - 2) * 40, 258, mid(c), 196, GREEN)).join('') + sum(0, ['dan', `${got[0]} − 5`, `= ${got[0] - 5}`], 401) })
  },
  () => {
    const { n, got, quan } = GUIDE.end, left = p => n.slice(p * 6, p * 6 + 5).reduce((a, b) => a + b), all = p => got[p] + left(p) + quan[p] * 5
    return board({ n, tints: rows, extra: arrow(400, 226, 400, 254, GREEN) + arrow(400, 10, 400, -18, DARK) + [0, 1].map(p => sum(p, ['dan', `${got[p]} + ${left(p)}`, 'quan', '+ 5', `= ${all(p)}`])).join('') })
  },
]
function help(i) {
  const [title, body] = T.pages[i], last = i === PICTURES.length - 1
  show('help', `<main><figure>${PICTURES[i]()}</figure><article><h1>${title}</h1><p>${body}</p></article>
    <nav>${button('prev', icon('back') + (i ? T.prev : T.back), 'plain')}<span>${i + 1} / ${PICTURES.length}</span>${button('next', last ? T.done : T.next + icon('next'))}</nav></main>`, {
    prev: () => i ? help(i - 1) : leave(), next: () => last ? leave() : help(i + 1),
  })
}

opt.taught ? menu() : learn()

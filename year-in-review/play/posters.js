// Three posters drawn on one canvas, 1080 x 1350 units (4:5). The app draws them at 2x: 2160 x 2700.
// Rules for the drawing: one light source, few colours per picture, far things paler, near things darker, a little grain.
// Rules for the words: one size for every answer whatever its length, one size for the title, two typefaces a poster.
const Posters = (() => {
const W = 1080, H = 1350, SANS = '"Be Vietnam Pro", system-ui, sans-serif', EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const SIZE = 25, LEAD = 30, LINES = 4;            // every answer, on every poster
let g;

/* ---------- small tools ---------- */
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
const rect = (x,y,w,h,f) => { g.fillStyle = f; g.fillRect(x,y,w,h); };
const lin = (x0,y0,x1,y1,c) => { const k = g.createLinearGradient(x0,y0,x1,y1); c.forEach((v,i) => Array.isArray(v) ? k.addColorStop(v[0],v[1]) : k.addColorStop(i/(c.length-1),v)); return k; };
const down = (y0,y1,c) => lin(0,y0,0,y1,c);
const poly = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y)); g.closePath(); g.fill(); };
const disc = (x,y,r,f) => { g.fillStyle = f; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); };
const oval = (x,y,a,b,f,t=0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x,y,a,b,t,0,7); g.fill(); };
const glow = (x,y,r,c,a=1) => { const k = g.createRadialGradient(x,y,0,x,y,r); k.addColorStop(0,c); k.addColorStop(1,c.slice(0,7)+'00'); g.globalAlpha = a; rect(x-r,y-r,2*r,2*r,k); g.globalAlpha = 1; };
const clip = (path, fn) => { g.save(); g.beginPath(); path(); g.clip(); fn(); g.restore(); };
const shade = (blur,dy,c,fn,dx=0) => { const s = g.getTransform().a; g.save(); g.shadowBlur = blur*s; g.shadowOffsetY = dy*s; g.shadowOffsetX = dx*s; g.shadowColor = c; fn(); g.restore(); };
const text = (s,x,y,font,f,al='left') => { g.font = font; g.fillStyle = f; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s,x,y); };
const emoji = (s,x,y,z) => { g.font = `${z}px ${EMO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(s,x,y); };
function wrap(txt, w, font, max = 99) {
  g.font = font; const out = []; let line = '';
  for (let word of String(txt).trim().split(/\s+/)) {
    if (line && g.measureText(line+' '+word).width > w) { out.push(line); line = ''; }
    while (g.measureText(word).width > w) { let n = word.length; while (n > 1 && g.measureText(word.slice(0,n)).width > w) n--; out.push(word.slice(0,n)); word = word.slice(n); }
    line = line ? line+' '+word : word;
  }
  if (line) out.push(line);
  if (out.length > max) { out.length = max; let l = out[max-1]; while (l && g.measureText(l+'…').width > w) l = l.slice(0,-1); out[max-1] = l.trimEnd()+'…'; }
  return out;
}
function title(txt, w, font, max) {           // lines of about equal length, so no word is left alone
  let ls = wrap(txt,w,font,max); for (let k = w-10; k > w*.45; k -= 10) { const t = wrap(txt,k,font); if (t.length > ls.length) break; ls = t; } return ls;
}
const para = (ls,x,y,font,lead,f,al) => ls.forEach((s,i) => text(s,x,y+i*lead,font,f,al));
let grainTile;
function grain(a) {
  if (!grainTile) { grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256; const c = grainTile.getContext('2d'), d = c.createImageData(256,256), r = rnd(7); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i+1] = d.data[i+2] = r()*255; d.data[i+3] = 255; } c.putImageData(d,0,0); }
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; g.setTransform(1,0,0,1,0,0); g.fillStyle = g.createPattern(grainTile,'repeat'); g.fillRect(0,0,g.canvas.width,g.canvas.height); g.restore();
}

/* ---------- the view: sky, light, mountains, lake, the tower on its island ---------- */
// sky top to horizon, light, far to near hills, water, room, room's dark, accent
const MOODS = [
 {sky:['#1d1a4f','#4a2468','#9a3563','#d9604f'], sun:'#ffd08a', hill:['#8d3a68','#5f2c66','#33204f'], water:['#a8445f','#3a2660','#1c1740'], room:'#2a1838', wall:'#3b2147', pale:'#fff0df', accent:'#ffb65c', star:1},
 {sky:['#0b4a7a','#17688f','#2f86a3','#79b7b4'], sun:'#fff0b8', hill:['#3f8794','#1f6377','#0f4056'], water:['#3b8b9b','#17607a','#0b3850'], room:'#0d3247', wall:'#14455e', pale:'#eefaf6', accent:'#ffd65c', star:0},
 {sky:['#1f2f42','#344b60','#54707f','#a59b7f'], sun:'#ffe7ad', hill:['#5f7680','#3a5260','#203441'], water:['#667c80','#33495a','#1a2a38'], room:'#1b2731','wall':'#27363f', pale:'#f3f1e6', accent:'#f1c767', star:0, rain:1},
 {sky:['#070b2b','#141a52','#2b2a78','#57479a'], sun:'#f4efff', hill:['#3e3a86','#25265f','#121539'], water:['#453f90','#1f2058','#0b0d2c'], room:'#0f1030', wall:'#191a45', pale:'#f1efff', accent:'#c3b1ff', star:2},
 {sky:['#4d1748','#8c2752','#cc4a50','#f0925a'], sun:'#ffe0a0', hill:['#a83a56','#6f2450','#3c173e'], water:['#c0504f','#5d2150','#2b1132'], room:'#35122f', wall:'#4a1a3c', pale:'#fff0e2', accent:'#ffc26a', star:0}
];
function ridge(x,w,base,amp,seed,f,step=6) {
  const r = rnd(seed), a = r()*6, b = r()*6, c = r()*6; g.fillStyle = f; g.beginPath(); g.moveTo(x,base+900);
  for (let i = -step; i <= w+step; i += step) { const t = i/170; const v = Math.sin(t+a)*.5 + Math.sin(t*2.3+b)*.28 + Math.abs(Math.sin(t*1.4+c))*.55 + Math.sin(t*7.1+a)*.05; g.lineTo(x+i, base-amp*v); }
  g.lineTo(x+w,base+900); g.closePath(); g.fill();
}
function cloud(x,y,s,f,a) { g.globalAlpha = a; g.fillStyle = f; g.beginPath(); for (const [dx,dy,rx,ry] of [[0,0,120,8],[-50,-7,54,12],[14,-12,58,19],[70,-5,40,10]]) { g.moveTo(x+(dx+rx)*s,y+dy*s); g.ellipse(x+dx*s,y+dy*s,rx*s,ry*s,0,0,Math.PI*2); } g.fill(); g.globalAlpha = 1; }
function tower(x,y,s,c,light) {   // the Turtle Tower
  const b = (w,h,dy) => { rect(x-w*s/2,y-(dy+h)*s,w*s,h*s,c); };
  oval(x,y+2*s,74*s,9*s,c); b(62,26,0); b(70,4,26); b(48,20,30); b(56,4,50); b(30,16,54);
  poly(c,[x-22*s,y-70*s],[x+22*s,y-70*s],[x+9*s,y-84*s],[x-9*s,y-84*s]); b(3,10,84);
  g.fillStyle = light; for (const [n,w,yy,h] of [[3,9,3,17],[2,9,33,13],[1,8,57,9]]) for (let i = 0; i < n; i++) { const cx = x+(i-(n-1)/2)*17*s, t = y-(yy+h)*s; g.beginPath(); g.moveTo(cx-w*s/2,y-yy*s); g.lineTo(cx-w*s/2,t+w*s/2); g.arc(cx,t+w*s/2,w*s/2,Math.PI,0); g.lineTo(cx+w*s/2,y-yy*s); g.fill(); }
}
function view(m,x,y,w,h,{sx=.62,hz=.58,ts=1.1,tx=.3,up=.1,bo=.8}={}) {
  const r = rnd(41), hy = y+h*hz, X = x+w*sx, sunY = hy-h*up;
  rect(x,y,w,h,down(y,hy,m.sky));
  if (m.star) for (let i = 0; i < 90*m.star; i++) { g.globalAlpha = .25+r()*.7; disc(x+r()*w, y+r()*(hy-y)*.75, .8+r()*1.5, '#fff'); } g.globalAlpha = 1;
  glow(X,sunY,h*.55,m.sun,.5); glow(X,sunY,h*.2,m.sun,.55); disc(X,sunY,h*.052,m.sun);
  cloud(x+w*.2,y+h*.14,1.2,m.sun,.2); cloud(x+w*.8,y+h*.24,1.5,m.sun,.17); cloud(x+w*.42,y+h*.34,1.1,m.sun,.24); cloud(x+w*.08,y+h*.4,.9,m.sun,.2);
  ridge(x,w,hy-h*.02,h*.1,5,down(hy-h*.14,hy,[m.hill[0],m.sky[3]]));
  ridge(x,w,hy+h*.012,h*.062,23,down(hy-h*.1,hy+h*.02,[m.hill[1],m.hill[0]]));
  rect(x,hy,w,h,down(hy,y+h,m.water));
  // light on the water
  g.fillStyle = m.sun; for (let i = 0; i < 42; i++) { const t = i/42, yy = hy+4+t*t*(y+h-hy)*.9, ww = (12+t*120)*(.35+r()*.9); g.globalAlpha = .6*(1-t); g.fillRect(X-ww/2+(r()-.5)*t*110, yy, ww, 1.5+t*3); }
  for (let i = 0; i < 60; i++) { const t = r(); g.globalAlpha = .1; g.fillRect(x+r()*w, hy+t*(y+h-hy), 30+r()*90, 1.6); } g.globalAlpha = 1;
  // island, tower and its reflection
  const ix = x+w*tx, iy = hy+h*.05; g.save(); g.globalAlpha = .28; g.translate(0,2*iy+6); g.scale(1,-.8); g.translate(0,-iy*.25-iy); tower(ix,iy,ts,m.hill[2],m.hill[2]); g.restore();
  oval(ix-34*ts,iy-8*ts,26*ts,15*ts,m.hill[2]); oval(ix+42*ts,iy-10*ts,24*ts,18*ts,m.hill[2]); tower(ix,iy,ts,m.hill[2],m.accent);
  // a small boat
  const bx = x+w*bo, by = hy+h*.13; g.fillStyle = m.hill[2]; g.beginPath(); g.moveTo(bx-40,by-5); g.quadraticCurveTo(bx,by+16,bx+40,by-5); g.quadraticCurveTo(bx,by+3,bx-40,by-5); g.fill(); poly(m.hill[2],[bx-3,by],[bx+3,by-24],[bx+11,by]); disc(bx+3,by-26,4.5,m.hill[2]); poly(m.accent,[bx-9,by-27],[bx+15,by-27],[bx+3,by-35]);
  g.strokeStyle = m.hill[2]; g.lineWidth = 2.4; g.lineCap = 'round'; for (const [a,b,s] of [[.5,.42,1],[.545,.39,.8],[.46,.375,.7]]) { const px = x+w*a, py = y+h*hz*b*1.3; g.beginPath(); g.moveTo(px-13*s,py-6*s); g.quadraticCurveTo(px-5*s,py-8*s,px,py); g.quadraticCurveTo(px+5*s,py-8*s,px+13*s,py-6*s); g.stroke(); }
  if (m.rain) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.globalAlpha = .2; g.beginPath(); for (let i = 0; i < 150; i++) { const a = x+r()*w, b = y+r()*h; g.moveTo(a,b); g.lineTo(a-8,b+30); } g.stroke(); g.globalAlpha = 1; }
}
function leaves(x,y,n,s,f,seed,spread=1) { const r = rnd(seed); for (let i = 0; i < n; i++) { const a = -Math.PI*(.08+.84*(i+.5)/n), len = s*(.7+r()*.45), ex = x+Math.cos(a)*len*spread, ey = y+Math.sin(a)*len; g.fillStyle = f[i%f.length]; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+Math.cos(a-.5)*len*.62,y+Math.sin(a-.5)*len*.62,ex,ey); g.quadraticCurveTo(x+Math.cos(a+.5)*len*.62,y+Math.sin(a+.5)*len*.62,x,y); g.fill(); } }
function cat(x,y,s,c,rim) {
  g.save(); g.translate(x,y); g.scale(s,s); const body = f => { g.fillStyle = f; g.beginPath(); g.moveTo(-34,0); g.bezierCurveTo(-42,-40,-22,-62,-14,-72); g.bezierCurveTo(-24,-84,-22,-100,-19,-114); g.lineTo(-6,-103); g.quadraticCurveTo(2,-105,9,-103); g.lineTo(22,-114); g.bezierCurveTo(26,-98,26,-84,16,-72); g.bezierCurveTo(32,-54,38,-30,32,0); g.closePath(); g.fill(); };
  g.save(); g.translate(-3,-2); body(rim); g.restore(); body(c); g.strokeStyle = c; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(26,-6); g.bezierCurveTo(66,2,74,-26,58,-40); g.stroke(); g.restore();
}

/* ---------- words shared by the posters ---------- */
const answer = (d,i) => !d.hide.includes(i) && d.a[i].t.trim();
const T1 = `500 ${SIZE}px ${SANS}`, T1B = `700 ${SIZE}px ${SANS}`, LB = `700 21px ${SANS}`;
const URL_ = 'gamimato.com/year-in-review', site = (y,f) => text(URL_,1006,y,`500 19px ${SANS}`,f,'right');
const byline = d => [d.words.year, d.name.trim()].filter(Boolean).join(' · ');

/* ---------- 1. The view: one big window, seen from inside a quiet room ---------- */
function room(d) {
  const m = MOODS[d.sky], x0 = 74, x1 = 1006, y0 = 282, ph = 174, bar = 14, y1 = y0+4*ph+3*bar+78, mid = 540;
  rect(0,0,W,H,down(0,H,[m.wall,m.room])); glow(540,700,900,m.sky[2],.4);
  const tf = `700 50px Fraunces, Georgia, serif`, tl = title(d.title,932,tf,2), ty = tl.length > 1 ? 66 : 92;
  text(byline(d),74,ty,`700 25px ${SANS}`,m.accent); site(ty,m.pale+'b0'); para(tl,72,ty+58,tf,55,m.pale);
  // frame, its depth, and the view behind it
  shade(50,20,'#00000088',() => rect(x0-22,y0-22,x1-x0+44,y1-y0+30,'#5a3420'));
  rect(x0-22,y0-22,x1-x0+44,y1-y0+30,lin(x0,y0,x1,y1,['#a86a3f','#7c4629','#5a3020']));
  rect(x0-22,y0-22,x1-x0+44,4,'#d69a66');
  clip(() => g.rect(x0,y0,x1-x0,y1-y0), () => {
    view(m,x0,y0,x1-x0,y1-y0,{sx:.5,hz:.9,ts:.72,tx:.64,up:.012,bo:2});
    rect(x0,y0,x1-x0,y1-y0,down(y0,y1,[[0,'#0a062030'],[.5,'#0a062048'],[.85,'#0a062066'],[1,'#0a062010']]));   // glass: keeps the words clear
  });
  // glazing bars, lit from the sun side
  const beam = (x,y,w,h,v) => { shade(8,5,'#00000055',() => rect(x,y,w,h,'#6b3b24')); rect(x,y,w,h,v ? lin(x,0,x+w,0,['#b97a4c','#7c4629','#54301f']) : down(y,y+h,['#bb7d4f','#7c4629','#54301f'])); };
  for (let r = 1; r < 4; r++) beam(x0,y0+r*(ph+bar)-bar,x1-x0,bar,0); beam(mid-11,y0,22,y1-y0,1);
  for (let i = 0; i < 8; i++) { const c = i%2, px = c ? mid+11 : x0, w = mid-11-x0, py = y0+(i>>1)*(ph+bar);
    clip(() => g.rect(px,py,w,ph), () => { poly('#ffffff0d',[px+w*.56,py],[px+w*.8,py],[px+w*.52,py+ph],[px+w*.28,py+ph]); rect(px,py,w,7,'#00000030'); rect(px,py,7,ph,'#00000026'); });
    if (!answer(d,i)) continue;
    emoji(d.a[i].e,px+41,py+31,32); text(d.words.labels[i],px+68,py+39,LB,m.accent);
    g.save(); g.shadowColor = '#0008'; g.shadowBlur = 8*g.getTransform().a; para(wrap(d.a[i].t,w-42,T1,LINES),px+24,py+77,T1,LEAD,'#fff'); g.restore();
  }
  // curtains
  for (const s of [0,1]) { g.save(); if (s) { g.translate(W,0); g.scale(-1,1); } g.beginPath(); g.moveTo(0,y0-60); g.lineTo(62,y0-60); g.bezierCurveTo(70,600,52,800,38,930); g.bezierCurveTo(50,980,60,1040,64,y1+34); g.lineTo(0,y1+34); g.closePath(); g.fillStyle = lin(0,0,66,0,[[0,m.sky[1]],[.18,m.sky[2]],[.34,m.sky[1]],[.55,m.sky[2]],[.74,m.sky[1]],[1,m.sky[3]]]); shade(18,4,'#0007',() => g.fill()); rect(0,918,42,20,m.accent); g.restore(); }
  rect(0,y0-66,W,9,lin(0,y0-66,0,y0-57,['#d69a66','#6b3b24'])); 
  // sill and what stands on it
  shade(26,16,'#0008',() => rect(22,y1+4,W-44,26,'#8a5232')); rect(22,y1+4,W-44,26,down(y1+4,y1+30,['#d0905c','#96592f'])); rect(22,y1+4,W-44,3,'#f0bd88');
  const sy = y1+6, dark = m.room; leaves(146,sy-30,9,46,['#2f7a5c','#1f5c48','#3f9470'],3,1); poly('#c9643f',[124,sy-34],[168,sy-34],[162,sy],[130,sy]); poly('#8f3f29',[149,sy-34],[168,sy-34],[162,sy],[147,sy]); rect(120,sy-39,52,8,'#dd7c52');
  cat(920,sy,.66,dark,m.accent);
  rect(330,sy-11,112,11,'#c8553d'); rect(338,sy-21,96,10,m.pale); rect(334,sy-31,90,10,'#2f7a6c'); 
  nextYear(d,y1+30,m.accent,m.pale);
}
// theme, goal and habit side by side
function nextYear(d,top,acc,ink) {
  const f = `700 46px Fraunces, Georgia, serif`, t = title(d.theme,270,f,3), y = top+(H-top-150)/2+18;
  text(d.words.next,72,y,`700 25px ${SANS}`,acc); para(t,70,y+50,f,44,ink);
  plans(d,372,y,300,46,acc,ink,(x) => rect(x-24,y-18,2,150,acc+'99'));
}
function plans(d,x,y,w,gap,acc,ink,line) {
  const p = [[d.words.goal,d.goal],[d.words.habit,d.habit]].filter(v => v[1] && v[1].trim()), ww = p.length === 1 ? w*2+gap : w;
  p.forEach(([l,v],i) => { const px = x+i*(ww+gap); if (line) line(px); text(l,px,y,LB,acc); para(wrap(v,ww,T1,LINES),px,y+34,T1,LEAD,ink); });
}

/* ---------- 2. The house: eight real windows on a sunlit Hanoi wall ---------- */
const SIGN = 'Phudu, "Be Vietnam Pro", sans-serif';
const GLOW = [['#fff3bf','#ffb63d'],['#ffe0dc','#ef7d86'],['#fdf0c4','#dba14a'],['#6f86b8','#26355f'],['#d8f3ea','#58b3a4'],['#ece0ff','#9c7fd6'],['#d3efff','#5aa7d8'],['#ffe2c6','#e88650']];
function houseWindow(d,i,x,y) {
  const w = 104, h = 146, on = answer(d,i), arch = () => { g.moveTo(x,y+h); g.lineTo(x,y+w/2); g.arc(x+w/2,y+w/2,w/2,Math.PI,0); g.lineTo(x+w,y+h); g.closePath(); }, big = k => { g.beginPath(); g.moveTo(x-k,y+h); g.lineTo(x-k,y+w/2); g.arc(x+w/2,y+w/2,w/2+k,Math.PI,0); g.lineTo(x+w+k,y+h); g.closePath(); };
  big(13); g.fillStyle = '#fff4dc'; shade(12,7,'#7a3a1055',() => g.fill(),5); big(5); g.fillStyle = '#d9b98a'; g.fill();
  clip(arch, () => {
    const c = on ? GLOW[i] : ['#40635a','#24423b']; rect(x,y,w,h,down(y,y+h,c));
    if (on) { glow(x+w/2,y+h*.55,80,'#ffffff',i === 3 ? .25 : .6); emoji(d.a[i].e,x+w/2,y+h*.57,58);
      for (const s of [0,1]) { g.save(); g.translate(x+(s?w:0),y); if (s) g.scale(-1,1); g.beginPath(); g.moveTo(0,0); g.lineTo(46,0); g.bezierCurveTo(40,50,22,84,6,96); g.lineTo(12,h); g.lineTo(0,h); g.closePath(); g.fillStyle = '#ffffffb8'; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; for (const k of [12,24,36]) { g.beginPath(); g.moveTo(k,0); g.quadraticCurveTo(k*.8,58,k*.22,94); g.stroke(); } g.restore(); }
    } else for (let k = 8; k < h; k += 9) rect(x+8,y+k,w-16,4,'#1b332d');
    poly('#00000022',[x,y],[x+w,y],[x+w,y+10],[x+10,y+22],[x+10,y+h],[x,y+h]);
    if (!on) rect(x+w/2-2,y,4,h,'#18302a');
  });
  g.strokeStyle = '#fff4dc'; g.lineWidth = 5; if (on) { g.beginPath(); g.moveTo(x+w/2,y+3); g.lineTo(x+w/2,y+24); g.moveTo(x,y+w/2+1); g.lineTo(x+13,y+w/2+1); g.moveTo(x+w-13,y+w/2+1); g.lineTo(x+w,y+w/2+1); g.stroke(); }
  // open shutters, seen at an angle
  for (const s of [0,1]) { g.save(); g.translate(s ? x+w+5 : x-5,y); if (s) g.scale(-1,1); poly('#7a3a1030',[-20,52],[4,58],[4,h+6],[-16,h+10]); poly(s ? '#1f6b58' : '#2f8a70',[0,46],[-19,38],[-19,h+4],[0,h]); for (let k = 0; k < 10; k++) poly(s ? '#154c3f' : '#1f6b58',[-3,53+k*9],[-16,46+k*9.6],[-16,50+k*9.6],[-3,57+k*9]); g.restore(); }
  // ledge and flower box
  poly('#7a3a1040',[x-14,y+h+12],[x+w+22,y+h+12],[x+w+26,y+h+24],[x-4,y+h+24]); rect(x-18,y+h,w+36,12,'#fff4dc'); rect(x-18,y+h+9,w+36,4,'#d9b98a');
  if (i%3 !== 1) { const r = rnd(i+3); for (let k = 0; k < 15; k++) oval(x+4+k*7,y+h-5-r()*12,8,6,['#2f7a4d','#3f9a5f','#1f5c3d'][k%3],r()*3); for (let k = 0; k < 9; k++) disc(x+8+k*11,y+h-9-r()*13,4.2,['#e8436a','#ff7d95','#c72a55'][(k+i)%3]); }
}
function house(d) {
  const m = MOODS[d.sky], top = 240, bot = 1062;
  rect(0,0,W,H,m.hill[2]); view(m,0,0,W,420,{sx:.86,hz:.95,ts:0,tx:-1}); rect(0,0,W,260,'#0a062022');
  // roofs behind
  for (const [x,w,h,c] of [[-10,150,70,1],[150,120,40,0],[760,140,48,0],[930,170,84,1]]) { rect(x,top-h,w,h+20,m.hill[c+1]); poly(m.hill[c+1],[x-12,top-h],[x+w+12,top-h],[x+w-18,top-h-26],[x+18,top-h-26]); for (let k = 0; k < 3; k++) rect(x+22+k*36,top-h+18,14,18,k%2 ? m.accent : m.hill[0]); }
  const tf = `800 50px ${SIGN}`, tl = title(d.title,940,tf,2), ty = tl.length > 1 ? 62 : 90; text(byline(d),64,ty,`700 25px ${SANS}`,m.accent); site(ty,'#ffffffb0');
  para(tl,62,ty+54,tf,54,'#fff');
  // the wall, light from the upper left
  rect(0,top,W,H-top,lin(0,top,W,H,['#ffcf66','#f7b545','#e2913a']));
  const r = rnd(12); for (let i = 0; i < 46; i++) { g.globalAlpha = .05+r()*.07; oval(60+r()*960,top+40+r()*840,20+r()*70,8+r()*30,r()>.5 ? '#fff2c4' : '#b4571d',r()*3); } g.globalAlpha = 1;
  rect(0,top,W,20,'#8f3f1838'); rect(0,top-26,W,30,down(top-26,top+4,['#fff8e6','#f0d5a5'])); rect(0,top+4,W,9,'#c98a4a'); for (let k = 0; k < 55; k++) rect(k*20,top-5,10,9,'#d9b98a');
  for (let i = 0; i < 8; i++) { const cx = 40+(i%2)*494, y = top+36+(i>>1)*198;
    if (i%2 === 0 && i) { rect(0,y-26,W,7,'#fff1cf'); rect(0,y-19,W,4,'#b4662a55'); }
    houseWindow(d,i,cx+24,y); if (!answer(d,i)) continue;
    text(d.words.labels[i],cx+168,y+20,LB,'#a02a12'); para(wrap(d.a[i].t,312,T1,LINES),cx+168,y+52,T1,LEAD-1,'#3a1a10');
  }
  // bougainvillea over the corner
  const v = rnd(77); g.strokeStyle = '#6b3f22'; g.lineWidth = 6; g.beginPath(); g.moveTo(1066,H); g.bezierCurveTo(1050,1100,1082,800,1064,500); g.bezierCurveTo(1056,400,1066,330,1010,226); g.stroke();
  const bz = (a,b,c,e,t) => a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+e*t**3, stem = t => t < .75 ? [bz(1066,1050,1082,1064,t/.75),bz(H,1100,800,500,t/.75)] : [bz(1064,1056,1066,1010,(t-.75)*4),bz(500,400,330,226,(t-.75)*4)];
  for (let i = 0; i < 250; i++) { const [px,py] = stem(.18+i/250*.82), qx = px+(v()-.5)*46+4, qy = py+(v()-.5)*46; if (v() > .5) oval(qx,qy,9,6,['#2f7a4d','#1f5c3d'][i%2],v()*3); else oval(qx,qy,8,7,['#d92b72','#f0569a','#b01c5c'][i%3],v()*3); }
  rect(0,bot,W,H-bot,down(bot,H,['#a3452a','#7c2f22']));
  shade(18,10,'#3a100a88',() => rect(40,bot+6,W-80,84,'#0f4a44')); rect(40,bot+6,W-80,84,down(bot,bot+90,['#17665c','#0e4640'])); g.strokeStyle = '#ffd98a'; g.lineWidth = 3; g.strokeRect(48,bot+14,W-96,68);
  let z = 50; const nf = `800 36px ${SIGN}`; text(d.words.next,76,bot+61,nf,'#ffd98a'); const nx = 76+g.measureText(d.words.next).width+36; rect(nx-19,bot+30,3,36,'#ffd98a'); g.font = `800 ${z}px ${SIGN}`; while (g.measureText(d.theme).width > 1010-nx && z > 26) g.font = `800 ${--z}px ${SIGN}`; text(d.theme,nx,bot+48+z*.33,g.font,'#fff');
  // the lit doorway
  const dt = bot+104; rect(40,dt,W-80,H-dt,'#4a1712'); rect(54,dt+8,W-108,H-dt,down(dt,H,['#fff3cf','#ffc65e'])); rect(54,dt+8,W-108,9,'#7c2f2233');
  for (const s of [54,W-76]) { rect(s,dt+8,22,H,'#1f6b58'); for (let k = 0; k < 18; k++) rect(s+4,dt+16+k*10,14,4,'#154c3f'); }
  plans(d,100,dt+46,322,30,'#a02a12','#3a1a10'); scooter(878,H-10,.8); leaves(1006,H-40,11,70,['#2f7a4d','#1f5c3d','#4a9a62'],9); poly('#2f6f9a',[976,H-44],[1036,H-44],[1028,H],[984,H]); poly('#1f4f73',[1011,H-44],[1036,H-44],[1028,H],[1007,H]);
}
function scooter(x,y,s) {
  g.save(); g.translate(x,y); g.scale(s,s); oval(0,2,98,7,'#7c2f2255');
  for (const k of [-62,58]) { disc(k,-22,23,'#241a1c'); disc(k,-22,12,'#d8dbe0'); disc(k,-22,5,'#6b7078'); }
  g.fillStyle = '#d93a2b'; g.beginPath(); g.moveTo(-92,-40); g.bezierCurveTo(-88,-78,-30,-80,-18,-66); g.lineTo(-8,-30); g.lineTo(28,-28); g.lineTo(44,-92); g.lineTo(58,-92); g.bezierCurveTo(60,-60,78,-52,84,-34); g.lineTo(60,-40); g.bezierCurveTo(40,-34,38,-16,28,-14); g.lineTo(-30,-14); g.bezierCurveTo(-34,-46,-80,-50,-92,-40); g.fill();
  g.fillStyle = '#ff6a52'; g.beginPath(); g.moveTo(-86,-46); g.bezierCurveTo(-78,-72,-36,-76,-22,-64); g.lineTo(-20,-58); g.bezierCurveTo(-44,-66,-70,-60,-86,-46); g.fill();
  g.fillStyle = '#4a2a20'; g.beginPath(); g.moveTo(-82,-74); g.quadraticCurveTo(-50,-90,-12,-78); g.lineTo(-14,-68); g.lineTo(-78,-66); g.fill();
  g.strokeStyle = '#8f959e'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(50,-92); g.lineTo(46,-108); g.lineTo(30,-112); g.stroke(); disc(58,-98,9,'#ffe9a8'); disc(58,-98,5,'#fff');
  g.restore();
}

/* ---------- 3. The number: the year itself is the window ---------- */
function number(d) {
  const m = MOODS[d.sky], ink = m.room, paper = m.pale, NF = 'Anton, Impact, sans-serif', tf = `700 50px Fraunces, Georgia, serif`;
  rect(0,0,W,H,paper);
  const t = title(d.title,948,tf,2), gridY = 516, rowH = 160, titleY = gridY-30-t.length*56, numB = titleY-14, numH = numB-52;
  // digits cut through the wall: the view behind, a lit edge and a shadow inside
  g.font = `400 100px ${NF}`; const y = String(d.year), mw = g.measureText(y), asc = mw.actualBoundingBoxAscent, sy = numH/asc, sx = 948/mw.width, digits = (dx,dy,f) => { g.save(); g.translate(66+dx,numB+dy); g.scale(sx,sy); g.font = `400 100px ${NF}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = f; g.fillText(y,0,0); g.restore(); };
  const s = g.getTransform().a, layer = document.createElement('canvas'); layer.width = W*s; layer.height = Math.ceil((numB+20)*s);
  const main = g; g = layer.getContext('2d'); g.scale(s,s); digits(0,0,'#000'); g.globalCompositeOperation = 'source-in'; 
  const pic = document.createElement('canvas'); pic.width = layer.width; pic.height = layer.height; const lg = g; g = pic.getContext('2d'); g.scale(s,s); view(m,60,46,960,numB-40,{sx:.36,hz:.66,ts:1.15,tx:.807,bo:.155}); g = lg; g.save(); g.setTransform(1,0,0,1,0,0); g.drawImage(pic,0,0); g.restore();
  // shadow from the top left edge of the opening
  const cut = document.createElement('canvas'); cut.width = layer.width; cut.height = layer.height; g = cut.getContext('2d'); g.scale(s,s); rect(0,0,W,H,'#0a0620'); g.globalCompositeOperation = 'destination-out'; digits(9,11,'#000'); g = lg; g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .55; g.save(); g.setTransform(1,0,0,1,0,0); g.drawImage(cut,0,0); g.restore();
  g = main; digits(-3,-3,'#00000026'); digits(3,4,'#ffffff'); g.drawImage(layer,0,0,W,layer.height/s);
  para(t,66,titleY+44,tf,56,ink);
  for (let i = 0; i < 8; i++) { const x = 66+(i%2)*492, yy = gridY+(i>>1)*rowH; if (i%2 === 0) rect(66,yy,948,2,ink+'55'); 
    if (!answer(d,i)) continue; emoji(d.a[i].e,x+17,yy+30,32); text(d.words.labels[i],x+44,yy+38,LB,m.sky[d.sky === 1 || d.sky === 2 ? 1 : 2]); para(wrap(d.a[i].t,456,T1,3),x,yy+75,T1,LEAD-1,ink); }
  // the year ahead: night, and the same light coming up
  const by = gridY+4*rowH+8; clip(() => g.rect(0,by,W,H-by), () => { rect(0,by,W,H-by,lin(0,by,W,H,[m.room,m.sky[1],m.sky[2]])); glow(1010,H+60,300,m.sun,.6); ridge(0,W,H-2,20,5,m.hill[2]); });
  nextYear(d,by,m.accent,'#fff');
  g.save(); g.translate(1050,by-14); g.rotate(-Math.PI/2); text([d.name.trim(),URL_].filter(Boolean).join(' · '),0,0,`500 19px ${SANS}`,ink+'bb'); g.restore();
}
const ALL = [room,house,number];
return { W, H, count: ALL.length, moods: MOODS,
  draw(ctx, kind, d, scale) { g = ctx; g.setTransform(scale,0,0,scale,0,0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.textAlign = 'left'; g.clearRect(0,0,W,H); ALL[kind](d); grain(.13); },
  fitsTitle(ctx, txt) { g = ctx; g.setTransform(1,0,0,1,0,0); return wrap(txt,932,`700 50px Fraunces, Georgia, serif`).length <= 2 && wrap(txt,940,`800 50px ${SIGN}`).length <= 2; },
  // the part of the poster a small screen shows while question n is open: [x, y, w, h]
  part(kind, n) {
    if (n === 0) return [0,0,W,760]; if (n === 9) return [0,0,W,kind === 2 ? 700 : 620]; if (n === 10) return [0,[1100,1040,1130][kind],W,H-[1100,1040,1130][kind]];
    const r = (n-1)>>1, c = (n-1)%2; return [[c*540,268+r*188,540,216],[c*494+14,250+r*198,532,200],[c*492+36,508+r*160,532,178]][kind];
  },
  // goal and habit have narrower columns
  fitsPlan(ctx, txt) { g = ctx; g.setTransform(1,0,0,1,0,0); return wrap(txt,300,T1).length <= LINES; },
  // true while the answer fits all three posters at the one size
  fits(ctx, txt) { g = ctx; g.setTransform(1,0,0,1,0,0); return wrap(txt,312,T1).length <= LINES && wrap(txt,410,T1).length <= LINES && wrap(txt,456,T1).length <= 3; } };
})();

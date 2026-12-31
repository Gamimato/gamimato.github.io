// The poster, drawn on one canvas, 1080 x 1350 units (4:5). The app draws it at 2x: 2160 x 2700.
// Rules for the drawing: one light source, few colours per picture, far things paler, near things darker, a little grain.
// Rules for the words: one size for every answer whatever its length, one size for the title, two typefaces.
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


/* ---------- parts of landscapes ---------- */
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
function leaves(x,y,n,s,f,seed,spread=1) { const r = rnd(seed); for (let i = 0; i < n; i++) { const a = -Math.PI*(.08+.84*(i+.5)/n), len = s*(.7+r()*.45), ex = x+Math.cos(a)*len*spread, ey = y+Math.sin(a)*len; g.fillStyle = f[i%f.length]; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+Math.cos(a-.5)*len*.62,y+Math.sin(a-.5)*len*.62,ex,ey); g.quadraticCurveTo(x+Math.cos(a+.5)*len*.62,y+Math.sin(a+.5)*len*.62,x,y); g.fill(); } }

const sky = (B,c,end=1) => rect(B.x,B.y,B.w,B.h,down(B.y,B.y+B.h*end,c));
const stars = (B,n,to,seed=41) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.globalAlpha = .3+r()*.7; disc(B.x+r()*B.w, B.y+r()*B.h*to, .8+r()*1.7, '#fff'); } g.globalAlpha = 1; };
const sun = (x,y,r,c) => { glow(x,y,r*7,c,.45); glow(x,y,r*2.6,c,.5); disc(x,y,r,c); };
const shimmer = (B,x,y,c,n=46,wide=1) => { const r = rnd(8), H1 = B.y+B.h-y; g.fillStyle = c; for (let i = 0; i < n; i++) { const t = i/n, ww = (16+t*150)*(.35+r()*.9)*wide; g.globalAlpha = .62*(1-t*.8); g.fillRect(x-ww/2+(r()-.5)*t*130, y+4+t*t*H1*.95, ww, 1.6+t*4); } g.globalAlpha = 1; };
const ripples = (B,y,n,c='#fff',a=.12) => { const r = rnd(5); g.fillStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = a; g.fillRect(B.x+r()*B.w, y+r()*(B.y+B.h-y), 30+r()*100, 1.8); } g.globalAlpha = 1; };
const mist = (B,y,h,c,a) => { g.globalAlpha = a; rect(B.x,y-h,B.w,2*h,lin(0,y-h,0,y+h,[c+'00',c,c+'00'])); g.globalAlpha = 1; };
const birds = (x,y,c,n=4) => { g.strokeStyle = c; g.lineWidth = 2.6; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const s = 1-i*.14, px = x+i*44, py = y-(i%2)*20+i*7; g.beginPath(); g.moveTo(px-15*s,py-7*s); g.quadraticCurveTo(px-5*s,py-9*s,px,py); g.quadraticCurveTo(px+5*s,py-9*s,px+15*s,py-7*s); g.stroke(); } };
function pine(x,y,h,c,lit) { rect(x-h*.025,y-h*.1,h*.05,h*.1,'#2a1a18'); for (let i = 0; i < 5; i++) { const t = y-h*.07-i*h*.17, w = h*.25*(1-i*.17); poly(c,[x-w,t],[x+w,t],[x,t-h*.3]); if (lit) poly(lit,[x-w,t],[x-w*.25,t-h*.02],[x,t-h*.3]); } }
function peak(x,base,w,h,dark,light,snow) {   // the light comes from the left
  poly(dark,[x-w/2,base],[x-w*.2,base-h*.52],[x-w*.1,base-h*.6],[x,base-h],[x+w*.13,base-h*.7],[x+w*.24,base-h*.55],[x+w/2,base]);
  poly(light,[x-w/2,base],[x-w*.2,base-h*.52],[x-w*.1,base-h*.6],[x,base-h],[x+w*.03,base-h*.62],[x-w*.04,base-h*.45],[x+w*.02,base-h*.25],[x-w*.07,base]);
  if (snow) { poly(snow[0],[x,base-h],[x+w*.13,base-h*.7],[x+w*.18,base-h*.62],[x+w*.1,base-h*.6],[x+w*.07,base-h*.66],[x+w*.03,base-h*.58]); poly(snow[1],[x,base-h],[x-w*.1,base-h*.6],[x-w*.17,base-h*.54],[x-w*.08,base-h*.55],[x-w*.05,base-h*.48],[x-w*.02,base-h*.57],[x+w*.03,base-h*.58]); }
}
function karst(x,y,w,h,c,lit) {
  const p = f => { g.fillStyle = f; g.beginPath(); g.moveTo(x-w/2,y); g.bezierCurveTo(x-w*.52,y-h*.4,x-w*.44,y-h*.62,x-w*.3,y-h*.74); g.bezierCurveTo(x-w*.24,y-h*.96,x-w*.06,y-h*1.04,x+w*.06,y-h*.97); g.bezierCurveTo(x+w*.2,y-h*.94,x+w*.22,y-h*.7,x+w*.33,y-h*.6); g.bezierCurveTo(x+w*.48,y-h*.48,x+w*.44,y-h*.2,x+w/2,y); g.closePath(); }; p(c); g.fill();
  if (lit) { g.save(); g.clip(); g.fillStyle = lit; const r = rnd(w|0); for (let i = 0; i < 16; i++) { const a = x-w*.5+r()*w*.62, b = y-h*(.05+r()*.95); g.globalAlpha = .5; g.beginPath(); g.ellipse(a,b,w*.045,h*(.07+r()*.13),.12,0,7); g.fill(); } g.globalAlpha = 1; g.restore(); }
}
const discs = (x,y,s,f,a) => { g.fillStyle = f; g.beginPath(); for (const [dx,dy,r] of a) { g.moveTo(x+(dx+r)*s,y+dy*s); g.arc(x+dx*s,y+dy*s,r*s,0,Math.PI*2); } g.fill(); };
const puff = (x,y,s,c,hi) => { discs(x,y,s,c,[[-92,6,40],[-48,-18,52],[6,-34,64],[62,-14,50],[104,8,36]]); if (hi) { g.globalAlpha = .5; discs(x,y,s,hi,[[-58,-30,34],[-6,-52,42],[52,-28,32]]); g.globalAlpha = 1; } };
const crown = (x,y,s,c,seed) => { const r = rnd(seed); for (let i = 0; i < 34; i++) { const a = r()*6.3, d = Math.sqrt(r()); disc(x+Math.cos(a)*d*s*.8, y+Math.sin(a)*d*s*.62, s*(.16+r()*.16), c[Math.min(c.length-1,Math.floor((Math.sin(a)*d*.5+.5+(r()-.5)*.35)*c.length))] || c[0]); } };
function lantern(x,y,s,c) { glow(x,y,s*3.4,c,.5); g.strokeStyle = '#2a1424'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x,y-s*1.7); g.lineTo(x,y-s); g.stroke(); oval(x,y,s*.92,s,c); oval(x,y,s*.45,s,'#fff3c4aa'); rect(x-s*.38,y-s*1.08,s*.76,s*.2,'#4a1c1c'); rect(x-s*.38,y+s*.88,s*.76,s*.2,'#4a1c1c'); rect(x-1.5,y+s*1.08,3,s*.75,c); }
function palm(x,y,h,lean,c,leaf) {
  const tx = x+lean, ty = y-h; g.fillStyle = c; g.beginPath(); g.moveTo(x-11,y); g.quadraticCurveTo(x-6+lean*.2,y-h*.6,tx-5,ty); g.lineTo(tx+5,ty); g.quadraticCurveTo(x+12+lean*.25,y-h*.55,x+13,y); g.fill();
  [-2.95,-2.5,-2.05,-1.5,-1,-.55,-.1,.25,3].forEach((a,i) => { const L1 = h*.44*(1-(i%3)*.08), ex = tx+Math.cos(a)*L1, ey = ty+Math.sin(a)*L1*.62+L1*.3, mx = tx+Math.cos(a)*L1*.5, my = ty+Math.sin(a)*L1*.75-L1*.08; g.fillStyle = leaf[i%leaf.length]; g.beginPath(); g.moveTo(tx,ty); g.quadraticCurveTo(mx,my-13,ex,ey); g.quadraticCurveTo(mx,my+17,tx,ty); g.fill(); }); disc(tx-7,ty+7,7,'#5a3a22'); disc(tx+7,ty+8,7,'#47301f');
}

/* ---------- twelve landscapes. B is the box of the window; the bottom tenth is never behind words ---------- */
const at = B => [a => B.x+a*B.w, b => B.y+b*B.h];
const VIEWS = [
 {n:['Sword Lake at dusk','Hồ Gươm chiều muộn'], room:'#2a1838', wall:'#3f2349', cur:['#5b2460','#9a3a68'], accent:'#ffb65c', draw(B) { const [X,Y] = at(B), hy = Y(.76);
   sky(B,['#241f5e','#5a2c74','#a83c68','#f0805a'],.78); stars(B,60,.3); sun(X(.36),hy-34,40,'#ffd890'); cloud(X(.2),Y(.13),1.4,'#ffb98a',.3); cloud(X(.8),Y(.24),1.7,'#ffb98a',.26); cloud(X(.52),Y(.4),1.3,'#ffd0a0',.3); cloud(X(.12),Y(.52),1.1,'#ffd0a0',.32);
   ridge(B.x,B.w,hy-10,90,5,down(hy-120,hy,['#97406e','#d9654f'])); ridge(B.x,B.w,hy+6,46,23,'#5f2c66'); rect(B.x,hy,B.w,B.h,down(hy,Y(1),['#c4545a','#5a2d6c','#231a4a'])); shimmer(B,X(.36),hy,'#ffd890'); ripples(B,hy,60);
   const ix = X(.86), iy = hy+54; g.save(); g.globalAlpha = .3; g.translate(0,2*iy+8); g.scale(1,-1); tower(ix,iy,1.6,'#231540','#231540'); g.restore(); oval(ix-58,iy-14,44,26,'#231540'); oval(ix+62,iy-16,40,30,'#231540'); tower(ix,iy,1.6,'#231540','#ffb65c'); birds(X(.54),Y(.3),'#231540');
   g.strokeStyle = '#231540'; g.lineWidth = 3; g.lineCap = 'round'; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(X(-.02)+k*26,Y(-.02)); g.quadraticCurveTo(X(.02)+k*24,Y(.05),X(0)+k*21,Y(.11+(k*37%60)/900)); g.stroke(); for (let j = 1; j < 7; j++) oval(X(0)+k*22+(j%2?5:-5),Y(.015*j),7,2.6,'#231540',j%2?.7:-.7); } }},
 {n:['Rice terraces','Ruộng bậc thang'], room:'#12302b', wall:'#1c463d', cur:['#8a5a1e','#d79a3a'], accent:'#ffd45c', draw(B) { const [X,Y] = at(B);
   sky(B,['#1f6a7d','#4d9a96','#e8c77e'],.5); sun(X(.72),Y(.27),34,'#fff0b0'); cloud(X(.25),Y(.12),1.6,'#fff',.35); cloud(X(.6),Y(.18),1.2,'#fff',.3);
   ridge(B.x,B.w,Y(.4),130,9,down(Y(.2),Y(.42),['#3f8288','#8fb9a0'])); mist(B,Y(.4),34,'#fff3d0',.6); ridge(B.x,B.w,Y(.47),90,31,down(Y(.34),Y(.5),['#246a62','#5f9f77'])); mist(B,Y(.48),26,'#fff3d0',.5);
   const G = [['#8fae3c','#5e8f35'],['#c9b63f','#8a9a35'],['#74a03c','#417a35'],['#dcc04a','#a39a35'],['#5f9440','#2f6a35']];
   for (let i = 0; i < 13; i++) { const t = i/13, yy = Y(.47)+t*t*B.h*.36+t*B.h*.17, a = 20+i*5, f = k => yy+Math.sin(k*3.4+i*.33+1)*a+Math.sin(k*7.5+i*.6)*a*.32; const c = G[i%5]; g.beginPath(); g.moveTo(B.x,Y(1)); for (let k = 0; k <= 1.001; k += .02) g.lineTo(X(k),f(k)); g.lineTo(X(1),Y(1)); g.closePath(); g.fillStyle = down(yy-a,yy+40+t*70,c); g.fill(); g.strokeStyle = '#fff2a8'; g.globalAlpha = .75; g.lineWidth = 1.5+t*2.6; g.beginPath(); for (let k = 0; k <= 1.001; k += .02) k ? g.lineTo(X(k),f(k)) : g.moveTo(X(k),f(k)); g.stroke(); g.globalAlpha = .28; g.strokeStyle = '#173f24'; g.lineWidth = 4+t*7; g.beginPath(); for (let k = 0; k <= 1.001; k += .02) k ? g.lineTo(X(k),f(k)+5+t*6) : g.moveTo(X(k),f(k)+5); g.stroke(); g.globalAlpha = 1; }
   const hx = X(.9), h0 = Y(.67); rect(hx-34,h0-26,68,28,'#6b4428'); rect(hx-34,h0-26,24,28,'#8a5c36'); rect(hx-6,h0-18,14,14,'#ffd45c'); poly('#4a2f1c',[hx-50,h0-24],[hx+50,h0-24],[hx+30,h0-64],[hx-30,h0-64]); poly('#6e4a2a',[hx-50,h0-24],[hx-12,h0-24],[hx-18,h0-64],[hx-30,h0-64]); for (const k of [-28,0,28]) rect(hx+k-2,h0,4,14,'#3a2415'); crown(hx-78,h0-26,36,['#4f9a45','#2f7a3a','#1d5a30'],4); }},
 {n:['Ha Long Bay','Vịnh Hạ Long'], room:'#0d2f3a', wall:'#154654', cur:['#a8452e','#dc7448'], accent:'#ffc96a', draw(B) { const [X,Y] = at(B), hy = Y(.66);
   sky(B,['#14556f','#3b8a98','#a9cdb8','#f5dba2'],.68); sun(X(.5),Y(.42),36,'#fff3c0'); cloud(X(.18),Y(.12),1.7,'#fff',.3); cloud(X(.78),Y(.18),1.4,'#fff',.28); cloud(X(.45),Y(.27),1.1,'#fff',.3);
   for (const [a,w,h] of [[.1,120,150],[.24,90,110],[.4,110,90],[.63,100,130],[.78,140,170],[.95,120,120]]) karst(X(a),hy,w,h,'#7fb0ab'); mist(B,hy-6,34,'#f5e6c0',.7);
   rect(B.x,hy,B.w,B.h,down(hy,Y(1),['#8fc4b4','#2f8590','#0f4a5c'])); shimmer(B,X(.5),hy,'#fff3c0'); 
   for (const [a,w,h] of [[.03,190,300],[.21,130,170],[.92,230,340],[.72,120,150]]) { const by = hy+22+h*.05; g.save(); g.globalAlpha = .22; g.translate(0,2*by); g.scale(1,-.5); g.translate(0,-by*0); karst(X(a),by*0-0+0,w,h,'#0f3f44'); g.restore(); karst(X(a),by,w,h,'#1f5f5a','#5fa078'); oval(X(a),by,w*.54,6,'#0f3f44'); } ripples(B,hy+20,70);
   const bx = X(.42), by = Y(.8); g.save(); g.globalAlpha = .25; oval(bx,by+16,96,10,'#07303c'); g.restore(); g.fillStyle = '#5a2c1c'; g.beginPath(); g.moveTo(bx-92,by-16); g.quadraticCurveTo(bx-60,by+18,bx,by+16); g.quadraticCurveTo(bx+66,by+18,bx+96,by-22); g.lineTo(bx+66,by-10); g.lineTo(bx-66,by-10); g.fill(); rect(bx-40,by-28,76,19,'#8a4a2c'); for (let k = 0; k < 5; k++) rect(bx-34+k*15,by-24,8,9,'#ffd98a');
   for (const [dx,hh,ww] of [[-46,110,52],[6,150,70],[58,104,48]]) { rect(bx+dx-2,by-hh-22,4,hh,'#3f2015'); g.fillStyle = lin(bx+dx-ww/2,0,bx+dx+ww/2,0,['#e88a4c','#b8482c']); g.beginPath(); g.moveTo(bx+dx-ww*.45,by-34); g.quadraticCurveTo(bx+dx-ww*.75,by-hh*.6,bx+dx-ww*.1,by-hh-18); g.quadraticCurveTo(bx+dx+ww*.62,by-hh*.8,bx+dx+ww*.5,by-34); g.fill(); g.strokeStyle = '#7a2c1c'; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(bx+dx-ww*.5,by-34-k*hh*.16); g.lineTo(bx+dx+ww*.5,by-36-k*hh*.15); g.stroke(); } } birds(X(.55),Y(.34),'#1f5f5a',3); }},
 {n:['Lanterns in Hoi An','Đèn lồng Hội An'], room:'#2c1420', wall:'#481f2c', cur:['#7a1c2c','#c03a3a'], accent:'#ffbf4f', draw(B) { const [X,Y] = at(B), hy = Y(.74);
   sky(B,['#16183f','#33235a','#6b2f5e'],.75); stars(B,70,.4); disc(X(.8),Y(.1),26,'#ffeec2'); glow(X(.8),Y(.1),130,'#ffeec2',.35);
   const r = rnd(17); let a = -.02; for (let i = 0; a < 1; i++) { const w = .13+r()*.05, h = 150+r()*70, x = X(a), W1 = w*B.w, c = [['#e8a53a','#b86f22'],['#d98f30','#9c5a1e'],['#efb751','#c27c2a']][i%3], t = hy-h; rect(x,t,W1,h,down(t,hy,c)); poly('#5a2a24',[x-8,t+4],[x+W1+8,t+4],[x+W1-14,t-34],[x+14,t-34]); g.strokeStyle = '#7d3c30'; g.lineWidth = 3; for (let k = 0; k < W1-20; k += 11) { g.beginPath(); g.moveTo(x+14+k*.9,t-32); g.lineTo(x+k*1.05,t+2); g.stroke(); }
     for (let k = 0; k < 3; k++) { const wx = x+W1*(.14+k*.29); rect(wx,t+26,W1*.17,40,'#ffe9a0'); rect(wx-5,t+24,6,44,'#2f6a5c'); rect(wx+W1*.17-1,t+24,6,44,'#2f6a5c'); } poly('#7d3c30',[x-4,t+h*.56],[x+W1+4,t+h*.56],[x+W1-4,t+h*.48],[x+4,t+h*.48]); rect(x+W1*.12,t+h*.62,W1*.32,h*.38,'#ffd070'); rect(x+W1*.56,t+h*.62,W1*.32,h*.38,'#6b2f22'); lantern(x+W1*.5,t+h*.66,13,['#ff5a3c','#ffc23c','#ff7a9a'][i%3]); a += w; }
   rect(B.x,hy,B.w,10,'#3a1c20'); rect(B.x,hy+10,B.w,B.h,down(hy,Y(1),['#5a2c4c','#2a1a48','#120f30'])); const q = rnd(3); for (let i = 0; i < 150; i++) { const xx = X(q()), t = q(); g.globalAlpha = .6*(1-t); rect(xx-14-t*20,hy+14+t*(Y(1)-hy)*.9,28+t*50,2+t*2,['#ffc23c','#ff7a4c','#ffe9a0'][i%3]); } g.globalAlpha = 1;
   for (const [xx,yy] of [[.2,.86],[.33,.93],[.47,.85],[.58,.95],[.12,.95]]) { glow(X(xx),Y(yy),44,'#ffb040',.7); poly('#ff8a5a',[X(xx)-15,Y(yy)-6],[X(xx)+15,Y(yy)-6],[X(xx)+9,Y(yy)+7],[X(xx)-9,Y(yy)+7]); disc(X(xx),Y(yy)-7,5,'#fff3c4'); }
   [[-.02,.02,.5,.17,1.02,.03],[-.02,.22,.45,.42,1.02,.24]].forEach((p,k) => { g.strokeStyle = '#1a0f26'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(X(p[0]),Y(p[1])); g.quadraticCurveTo(X(p[2]),Y(p[3]),X(p[4]),Y(p[5])); g.stroke(); for (let i = 1; i < 10; i++) { const t = i/10, bx = (1-t)**2*p[0]+2*t*(1-t)*p[2]+t*t*p[4], by = (1-t)**2*p[1]+2*t*(1-t)*p[3]+t*t*p[5]; lantern(X(bx),Y(by)+34,20,['#ff5236','#ffb52e','#ff6f9c','#9a7bff','#4fc9a8'][(i+k*2)%5]); } }); }},
 {n:['A quiet beach','Bãi biển yên tĩnh'], room:'#0f3148', wall:'#17496a', cur:['#1f7d8c','#57b9b8'], accent:'#ffd76a', draw(B) { const [X,Y] = at(B), hy = Y(.56);
   sky(B,['#1668a8','#3f9acb','#a9dbe2'],.58); sun(X(.22),Y(.13),34,'#fff6c8'); puff(X(.62),Y(.2),.9,'#ffffffd0'); puff(X(.93),Y(.33),.7,'#ffffffb0'); puff(X(.12),Y(.42),.6,'#ffffffa0');
   ridge(B.x,B.w,hy+2,40,12,'#5b9aa8'); rect(B.x,hy,B.w,B.h,down(hy,Y(.86),['#1f7fae','#2ba5b5','#8fe0cc'])); ripples(B,hy,60,'#fff',.35);
   const s = X(.3), y1 = hy+44; poly('#fff',[s,y1-88],[s,y1-10],[s-44,y1-10]); poly('#ffd76a',[s+5,y1-76],[s+5,y1-10],[s+36,y1-10]); g.fillStyle = '#7a3a26'; g.beginPath(); g.moveTo(s-48,y1-5); g.lineTo(s+44,y1-5); g.quadraticCurveTo(s+26,y1+14,s-26,y1+12); g.fill();
   const shore = (d,c) => { g.fillStyle = c; g.beginPath(); g.moveTo(B.x,Y(1)); g.lineTo(B.x,Y(.9)+d); g.bezierCurveTo(X(.3),Y(.94)+d,X(.55),Y(.8)+d,X(1),Y(.74)+d); g.lineTo(X(1),Y(1)); g.fill(); }; shore(-26,'#ffffffb0'); shore(-14,'#c9efe2'); shore(-6,'#fff'); shore(4,down(Y(.76),Y(1),['#f6dba0','#e0b06c']));
   const r = rnd(6); for (let i = 0; i < 60; i++) { g.globalAlpha = .3; disc(X(.4+r()*.6),Y(.88+r()*.12),1.6,'#a8763c'); } g.globalAlpha = 1; oval(X(.84),Y(.88),110,12,'#a8763c55'); palm(X(.9),Y(.89),B.h*.5,-90,lin(X(.8),0,X(.92),0,['#a87848','#6b4426']),['#2f9a5c','#1f7a4c','#48b46a']); palm(X(.97),Y(.93),B.h*.41,20,'#7a5230',['#2a8a54','#1a6a44','#3fa862']); birds(X(.42),Y(.1),'#fff',3); }},
 {n:['City lights','Thành phố lên đèn'], room:'#141a35', wall:'#202849', cur:['#2c3468','#4a56a0'], accent:'#ffd06a', draw(B) { const [X,Y] = at(B);
   sky(B,['#0c1238','#26286a','#6b3f86','#e07a70'],.75); stars(B,60,.35); disc(X(.46),Y(.13),32,'#fff1cf'); glow(X(.46),Y(.13),160,'#fff1cf',.3); cloud(X(.7),Y(.2),1.6,'#c98ab0',.3); cloud(X(.4),Y(.34),1.3,'#e8a0a0',.3);
   const r = rnd(29); [[.42,.62,'#5a3d7c','#ffc97a',.16,26],[.52,.7,'#332a62','#ffd98a',.34,34],[.64,.84,'#171a44','#ffe3a0',.5,42]].forEach(([t0,b,c,l,p,mw],k) => { let x = B.x-10; while (x < X(1)) { const w = mw*(1.1+r()*1.5), t = Y(t0+(r()-.35)*.2); rect(x,t,w,B.h,c); rect(x,t,4,B.h,'#ffffff14'); if (r() > .6) rect(x+w/2-1.5,t-30,3,30,c); if (r() > .7) poly(c,[x,t],[x+w,t],[x+w/2,t-20]); g.fillStyle = l; for (let yy = t+12; yy < Y(1); yy += 15) for (let xx = x+8; xx < x+w-9; xx += 12) if (r() < p) { g.globalAlpha = .45+r()*.55; g.fillRect(xx,yy,6,8); } g.globalAlpha = 1; x += w+(r() > .7 ? 8 : 0); } mist(B,Y(b),40,['#e07a70','#7a4a90','#7a4a90'][k],.25); });
   const tx = X(.945); rect(tx-15,Y(.2),30,B.h,'#101238'); poly('#101238',[tx-15,Y(.2)],[tx+15,Y(.2)],[tx+4,Y(.1)],[tx-4,Y(.1)]); rect(tx-1.5,Y(.05),3,Y(.1)-Y(.05),'#101238'); disc(tx,Y(.05),4,'#ff6a5a'); glow(tx,Y(.05),30,'#ff6a5a',.8); for (let k = 0; k < 26; k++) rect(tx-10,Y(.22)+k*22,20,5,k%3 ? '#ffd98a' : '#7fd0ff');
   rect(B.x,Y(.93),B.w,B.h,'#0c0f2c'); for (let i = 0; i < 26; i++) { const xx = X(i/26+.01); glow(xx,Y(.95),20,i%2 ? '#ffe9b0' : '#ff6a5a',.9); disc(xx,Y(.95),3.4,i%2 ? '#fff6d8' : '#ff8a7a'); } }},
 {n:['Snow and northern lights','Tuyết và cực quang'], room:'#0c2436', wall:'#14384f', cur:['#23566e','#4a8ea0'], accent:'#8ff0c4', draw(B) { const [X,Y] = at(B), hy = Y(.74);
   sky(B,['#061430','#0c2f52','#1f5a72'],.72); stars(B,130,.5);
   for (const [o,c,a,yy] of [[0,'#4dffb0',.5,.36],[2,'#5ad8ff',.36,.28],[4,'#b07aff',.3,.2]]) for (let i = 0; i < 116; i++) { const t = i/116, b = Y(yy)+Math.sin(t*5+o)*56+Math.sin(t*11+o)*16, h = 170+Math.sin(t*8+o*2)*60; g.globalAlpha = a*(.55+.45*Math.sin(t*23+o)); rect(X(t),b-h,B.w/116+.6,h+16,lin(0,b-h,0,b+16,[c+'00',c+'70',c,c+'00'])); } g.globalAlpha = 1;
   peak(X(.15),hy,430,250,'#29506e','#5b8aa4',['#a9cbdc','#eefaff']); peak(X(.86),hy,460,290,'#29506e','#5b8aa4',['#a9cbdc','#eefaff']); peak(X(.5),hy,560,350,'#1f4460','#4a7c98',['#b9d8e6','#ffffff']); mist(B,hy-4,36,'#bfe6ee',.45);
   const r = rnd(9); for (let i = 0; i < 32; i++) pine(X(i/31),hy+14+r()*12,50+r()*44,'#12384a'); g.fillStyle = down(hy,Y(1),['#d9eef5','#8fb8cc']); g.beginPath(); g.moveTo(B.x,Y(1)); g.lineTo(B.x,hy+14); g.bezierCurveTo(X(.3),hy-16,X(.6),hy+66,X(1),hy+10); g.lineTo(X(1),Y(1)); g.fill();
   const cx = X(.6), cy = Y(.85); glow(cx,cy-10,130,'#ffc56a',.7); rect(cx-46,cy-46,92,50,'#5a3826'); rect(cx-46,cy-46,30,50,'#7a4e34'); poly('#f4fbff',[cx-64,cy-42],[cx+64,cy-42],[cx+30,cy-90],[cx-30,cy-90]); poly('#b9d8e6',[cx+20,cy-42],[cx+64,cy-42],[cx+30,cy-90]); rect(cx-8,cy-34,22,20,'#ffd98a'); rect(cx+24,cy-34,14,38,'#38211a'); rect(cx+18,cy-108,14,28,'#7a4e34');
   for (const [a,b,h] of [[.05,.93,190],[.13,.97,150],[.93,.92,210],[.84,.97,140]]) pine(X(a),Y(b),h,'#0f3444','#e6f6fb'); const q = rnd(4); for (let i = 0; i < 90; i++) { g.globalAlpha = .7; disc(X(q()),Y(q()),1.2+q()*2.2,'#fff'); } g.globalAlpha = 1; }},
 {n:['Peach blossom spring','Mùa xuân hoa đào'], room:'#3a1a30', wall:'#5a2a46', cur:['#a83e66','#e07a94'], accent:'#ffc2cf', draw(B) { const [X,Y] = at(B);
   sky(B,['#5a6fae','#b58ab8','#f7b7a8','#ffe2b8'],.66); sun(X(.3),Y(.44),38,'#fff3cf'); cloud(X(.24),Y(.2),1.7,'#fff',.4); cloud(X(.6),Y(.32),1.4,'#fff',.35);
   ridge(B.x,B.w,Y(.62),130,14,down(Y(.44),Y(.64),['#9a7fb0','#e0a8b4'])); mist(B,Y(.62),30,'#fff0dc',.6); ridge(B.x,B.w,Y(.72),80,27,down(Y(.6),Y(.74),['#7a6a9a','#b98aa8'])); mist(B,Y(.72),24,'#fff0dc',.5); ridge(B.x,B.w,Y(.84),70,6,down(Y(.72),Y(.92),['#5f8a5c','#3a6a50']));
   const r = rnd(33); for (let i = 0; i < 17; i++) { const x = X((i+.5)/17), y = Y(.86)+Math.sin(i*2)*20; rect(x-3,y-26,6,32,'#5a3040'); crown(x,y-48,34+r()*14,['#ffd3dc','#ff9fb6','#e06a90'],i+3); } ridge(B.x,B.w,Y(.96),40,19,down(Y(.88),Y(1),['#4a7a50','#2a5542']));
   const br = (pts,w) => { g.strokeStyle = '#3f2028'; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([a,b],i) => i ? g.lineTo(X(a),Y(b)) : g.moveTo(X(a),Y(b))); g.stroke(); }, P = [[[1.02,.04],[.9,.07],[.8,.05],[.68,.11],[.56,.1],[.47,.15]],[[.8,.05],[.74,.16],[.66,.2]],[[1.02,.2],[.95,.24],[.9,.33],[.86,.36]],[[-.02,.02],[.08,.05],[.16,.03],[.26,.07]],[[.9,.07],[.88,.16],[.83,.21]]];
   P.forEach((p,i) => br(p,[13,7,10,9,6][i])); const fl = (x,y,s) => { for (let k = 0; k < 5; k++) { const a = k*1.257+x; oval(x+Math.cos(a)*s*.62,y+Math.sin(a)*s*.62,s*.58,s*.44,['#ff9fb8','#ffc3d0','#f77a9c'][(k+(x|0))%3],a); } disc(x,y,s*.26,'#ffe08a'); };
   P.forEach(p => { for (let i = 1; i < p.length; i++) for (let k = 0; k < 7; k++) { const t = r(); fl(X(p[i-1][0]+(p[i][0]-p[i-1][0])*t)+(r()-.5)*40, Y(p[i-1][1]+(p[i][1]-p[i-1][1])*t)+(r()-.5)*36, 9+r()*7); } }); for (let i = 0; i < 46; i++) oval(X(r()),Y(.15+r()*.8),5,3,'#ffc3d0',r()*3); }},
 {n:['Autumn forest','Rừng mùa thu'], room:'#331a14', wall:'#50291c', cur:['#8a3a1e','#d0702e'], accent:'#ffc45a', draw(B) { const [X,Y] = at(B), hy = Y(.68), r = rnd(51);
   sky(B,['#3f6a86','#8fa8a0','#f5cf8a'],.6); sun(X(.52),Y(.4),36,'#fff0c0'); cloud(X(.2),Y(.12),1.5,'#fff',.35); cloud(X(.74),Y(.17),1.3,'#fff',.3); ridge(B.x,B.w,Y(.58),130,8,down(Y(.38),Y(.6),['#8a7a80','#dba070'])); ridge(B.x,B.w,Y(.64),70,22,'#a8603c'); mist(B,Y(.64),26,'#ffe2ac',.6);
   for (let i = 0; i < 30; i++) crown(X(i/29),Y(.655)-r()*18,28+r()*14,[['#f2a13a','#d9702a','#a8481f'],['#e8c14a','#c98a2a','#95611f'],['#e0643a','#b8402a','#7f2a20']][i%3],i+2);
   rect(B.x,hy,B.w,B.h,down(hy,Y(1),['#d98a4c','#6f5a5c','#2f3f52'])); shimmer(B,X(.52),hy,'#fff0c0'); ripples(B,hy,70);
   const tree = (x,y,h,c,s) => { g.fillStyle = '#4a2a1e'; g.beginPath(); g.moveTo(x-h*.04,y); g.quadraticCurveTo(x-h*.012,y-h*.3,x-h*.015,y-h*.72); g.lineTo(x+h*.015,y-h*.72); g.quadraticCurveTo(x+h*.012,y-h*.3,x+h*.045,y); g.fill(); g.strokeStyle = '#4a2a1e'; g.lineWidth = h*.018; g.beginPath(); g.moveTo(x,y-h*.4); g.lineTo(x-h*.13,y-h*.58); g.moveTo(x,y-h*.46); g.lineTo(x+h*.14,y-h*.62); g.stroke(); crown(x,y-h*.7,h*.3,c,s); };
   g.fillStyle = down(Y(.8),Y(1),['#a85a2c','#5f2f1c']); g.beginPath(); g.moveTo(B.x,Y(.8)); g.bezierCurveTo(X(.12),Y(.82),X(.22),Y(.9),X(.34),Y(1)); g.lineTo(B.x,Y(1)); g.fill(); g.beginPath(); g.moveTo(X(1),Y(.77)); g.bezierCurveTo(X(.86),Y(.8),X(.76),Y(.9),X(.68),Y(1)); g.lineTo(X(1),Y(1)); g.fill();
   tree(X(.03),Y(.88),560,['#ffb84a','#e88a2e','#b8551f'],8); tree(X(.17),Y(.92),330,['#f0683c','#c8442a','#8a2c20'],9); tree(X(.97),Y(.87),600,['#f58a3c','#d95f2a','#95381f'],14); tree(X(.83),Y(.92),350,['#ffd05a','#e0a032','#a86a20'],15); for (let i = 0; i < 60; i++) oval(X(r()),Y(r()),6,3.4,['#ffb84a','#f0683c','#ffd05a'][i%3],r()*3); }},
 {n:['A rainy day','Một ngày mưa'], room:'#17242e', wall:'#243844', cur:['#3a5666','#64879a'], accent:'#ffcf7a', draw(B) { const [X,Y] = at(B), r = rnd(61);
   sky(B,['#2f4555','#5a7484','#9fb0b0'],.75); puff(X(.2),Y(.08),1.5,'#4a6272','#5f7a8a'); puff(X(.62),Y(.05),1.8,'#435b6b','#5f7a8a'); puff(X(.95),Y(.12),1.3,'#4a6272','#5f7a8a');
   ridge(B.x,B.w,Y(.5),110,3,'#7f969c'); mist(B,Y(.5),40,'#c4d0cc',.6); ridge(B.x,B.w,Y(.6),90,18,'#5c777f'); mist(B,Y(.6),36,'#c4d0cc',.5); for (let i = 0; i < 30; i++) pine(X(i/29),Y(.72)+r()*14,60+r()*70,'#3c5a62'); mist(B,Y(.72),36,'#c4d0cc',.45);
   rect(B.x,Y(.76),B.w,B.h,down(Y(.76),Y(1),['#4a626a','#22343e'])); for (const [a,h] of [[.08,.3],[.93,.36]]) { const x = X(a), y = Y(.9); rect(x-4,y-h*B.h,8,h*B.h,'#1c2a32'); glow(x,y-h*B.h,150,'#ffcf7a',.8); disc(x,y-h*B.h,14,'#fff0c4'); poly('#1c2a32',[x-20,y-h*B.h-12],[x+20,y-h*B.h-12],[x,y-h*B.h-28]); }
   const um = (x,y,s,c,d) => { rect(x-9*s,y-52*s,18*s,44*s,'#22303a'); rect(x-7*s,y-12*s,5*s,16*s,'#22303a'); rect(x+3*s,y-12*s,5*s,16*s,'#22303a'); disc(x,y-60*s,9*s,'#e0b088'); rect(x+8*s,y-96*s,2.5*s,50*s,'#1c2a32'); g.fillStyle = c; g.beginPath(); g.moveTo(x-44*s,y-70*s); g.quadraticCurveTo(x-30*s,y-112*s,x+8*s,y-114*s); g.quadraticCurveTo(x+48*s,y-110*s,x+58*s,y-70*s); g.quadraticCurveTo(x+42*s,y-80*s,x+26*s,y-70*s); g.quadraticCurveTo(x+8*s,y-82*s,x-10*s,y-70*s); g.quadraticCurveTo(x-28*s,y-80*s,x-44*s,y-70*s); g.fill(); g.fillStyle = d; g.beginPath(); g.moveTo(x+8*s,y-114*s); g.quadraticCurveTo(x+48*s,y-110*s,x+58*s,y-70*s); g.quadraticCurveTo(x+42*s,y-80*s,x+26*s,y-70*s); g.fill(); g.globalAlpha = .2; oval(x,y+8*s,34*s,5*s,'#000'); g.globalAlpha = 1; }; um(X(.44),Y(.94),1,'#e2574a','#b83c36'); um(X(.36),Y(.95),.72,'#ffc64a','#d99a2c');
   g.strokeStyle = '#e8f2f4'; g.globalAlpha = .28; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i < 240; i++) { const a = X(r()), b = Y(r()); g.moveTo(a,b); g.lineTo(a-9,b+36); } g.stroke(); g.globalAlpha = 1; for (let i = 0; i < 90; i++) { const a = X(r()), b = Y(r()), s = 2+r()*4; oval(a,b,s,s*1.3,'#ffffff40'); disc(a-s*.3,b-s*.4,s*.35,'#ffffffc0'); } }},
 {n:['Camping under the stars','Cắm trại dưới sao'], room:'#101334', wall:'#1c1f4c', cur:['#33306e','#5b52a4'], accent:'#ffc46b', draw(B) { const [X,Y] = at(B), r = rnd(71);
   sky(B,['#070a2a','#171b56','#3b3488','#7a549c'],.82); g.save(); g.translate(X(.5),Y(.34)); g.rotate(-.62); for (let i = 0; i < 60; i++) { const a = (r()-.5)*1250, b = (r()+r()-1)*105; glow(a,b,60+r()*90,['#8f7be0','#c98ad8','#6fa0e8'][i%3],.17); } for (let i = 0; i < 520; i++) { g.globalAlpha = .3+r()*.7; disc((r()-.5)*1300,(r()+r()+r()-1.5)*120,.7+r()*1.4,'#fff'); } g.globalAlpha = 1; g.restore(); stars(B,190,.75,13);
   g.strokeStyle = lin(X(.72),Y(.1),X(.9),Y(.2),['#ffffff00','#ffffff']); g.lineWidth = 3.4; g.beginPath(); g.moveTo(X(.72),Y(.1)); g.lineTo(X(.9),Y(.2)); g.stroke(); disc(X(.9),Y(.2),4,'#fff');
   peak(X(.12),Y(.82),420,190,'#2a2666','#3f3a86'); peak(X(.85),Y(.82),520,250,'#2a2666','#3f3a86'); peak(X(.45),Y(.82),440,160,'#322d74','#4a4494'); for (let i = 0; i < 34; i++) pine(X(i/33),Y(.86)+r()*8,46+r()*58,'#161840'); ridge(B.x,B.w,Y(.9),26,5,'#0d1030');
   const tx = X(.32), ty = Y(.93); glow(tx,ty-34,240,'#ff9a3c',.55); poly('#ffb04a',[tx-104,ty],[tx+10,ty],[tx-34,ty-104]); poly('#e8722e',[tx+10,ty],[tx+104,ty-14],[tx+30,ty-96],[tx-34,ty-104]); poly('#fff0b8',[tx-66,ty],[tx-20,ty],[tx-36,ty-72]); poly('#8a3a1e',[tx-46,ty],[tx-36,ty-72],[tx-34,ty]); const fx = X(.55); glow(fx,ty-10,150,'#ff8a3c',.8); poly('#ff7a2e',[fx-20,ty],[fx+20,ty],[fx+7,ty-34],[fx,ty-52],[fx-9,ty-28]); poly('#ffe08a',[fx-11,ty],[fx+11,ty],[fx+1,ty-28]); g.strokeStyle = '#5a3424'; g.lineWidth = 8; g.beginPath(); g.moveTo(fx-28,ty+6); g.lineTo(fx+28,ty-4); g.moveTo(fx-28,ty-4); g.lineTo(fx+28,ty+6); g.stroke(); }},
 {n:['Above the clouds','Trên những tầng mây'], room:'#33203f', wall:'#4d305a', cur:['#8a4a86','#d28aa4'], accent:'#ffd08a', draw(B) { const [X,Y] = at(B), r = rnd(83);
   sky(B,['#35498f','#7a6cb0','#eb9f9c','#ffd9a0'],.72); sun(X(.5),Y(.6),46,'#fff4cc'); cloud(X(.24),Y(.1),1.6,'#ffe0d8',.4); cloud(X(.78),Y(.27),1.4,'#ffe0d8',.4);
   const ball = (x,y,s,c) => { g.save(); g.beginPath(); g.moveTo(x-s*.2,y+s*1.25); g.bezierCurveTo(x-s*.55,y+s*.8,x-s,y+s*.5,x-s,y); g.arc(x,y,s,Math.PI,0); g.bezierCurveTo(x+s,y+s*.5,x+s*.55,y+s*.8,x+s*.2,y+s*1.25); g.closePath(); g.clip(); c.forEach((k,i) => { oval(x,y+s*.1,s*(1-i*.24),s*1.5,k); }); rect(x+s*.35,y-s,s,s*2.4,'#3a1a4a22'); g.restore(); g.strokeStyle = '#4a2a3c'; g.lineWidth = s*.03+.8; g.beginPath(); g.moveTo(x-s*.18,y+s*1.25); g.lineTo(x-s*.13,y+s*1.55); g.moveTo(x+s*.18,y+s*1.25); g.lineTo(x+s*.13,y+s*1.55); g.stroke(); rect(x-s*.17,y+s*1.55,s*.34,s*.24,'#7a4a2c'); };
   const bank = (y,s,c,hi,n,seed) => { const q = rnd(seed); for (let i = 0; i < n; i++) puff(X((i+q()*.6)/n),y+(q()-.5)*30,s*(.8+q()*.5),c,hi); rect(B.x,y+10,B.w,B.h,c); }; bank(Y(.7),.7,'#f5b6a8','#ffe0c0',9,3); ball(X(.16),Y(.5),44,['#ffd45c','#f08a4a','#ffd45c','#f08a4a']); bank(Y(.8),.9,'#d995ae','#ffcfc0',7,5); bank(Y(.92),1.1,'#a878ac','#e0a8bc',6,7);
   ball(X(.87),Y(.36),86,['#e2504a','#fff0d8','#e2504a','#fff0d8']); ball(X(.6),Y(.17),36,['#4aa8a0','#fff0d8','#4aa8a0','#fff0d8']); birds(X(.3),Y(.31),'#4a3a78',4); }}
];

/* ---------- the cat asleep on the sill: 290 wide, 100 high; x is its middle, y the sill ---------- */
function cat(x,y) {
  g.save(); g.translate(x,y); const o = '#e8954a', d = '#c26a2c', l = '#f7b56c', w = '#fff1dc', k = '#5a2c1c';
  shade(14,7,'#0006',() => oval(0,-3,142,7,'#3a1c14'));
  // body and haunch
  g.fillStyle = lin(-140,-90,60,0,[l,o,d]); g.beginPath(); g.moveTo(-138,-2); g.bezierCurveTo(-152,-50,-116,-92,-62,-94); g.bezierCurveTo(-10,-98,34,-90,64,-62); g.lineTo(96,-2); g.closePath(); g.fill();
  g.save(); g.clip(); g.strokeStyle = d; g.lineWidth = 9; g.lineCap = 'round'; for (const [a,b] of [[-100,20],[-74,28],[-46,32],[-18,32],[8,28]]) { g.beginPath(); g.moveTo(a,-104); g.quadraticCurveTo(a-13,-88,a-8,-100+b*1.5); g.stroke(); } g.restore();
  g.strokeStyle = d; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-64,-6); g.bezierCurveTo(-120,-10,-122,-62,-76,-64); g.bezierCurveTo(-48,-64,-36,-46,-36,-32); g.stroke();
  // tail round the front, tip over the edge
  g.strokeStyle = o; g.lineWidth = 19; g.beginPath(); g.moveTo(-126,-12); g.bezierCurveTo(-104,4,-60,-4,-34,-8); g.bezierCurveTo(-14,-10,-6,2,-10,22); g.stroke(); g.strokeStyle = w; g.beginPath(); g.moveTo(-9,14); g.lineTo(-10,23); g.stroke(); g.strokeStyle = d; g.lineWidth = 6; g.lineCap = 'butt'; for (const a of [-96,-74,-52]) { g.beginPath(); g.moveTo(a,-13); g.lineTo(a+4,6); g.stroke(); } g.lineCap = 'round';
  // paws, then head
  oval(58,-9,34,10,w); oval(108,-8,30,9,w); g.strokeStyle = '#d9b48c'; g.lineWidth = 2; for (const a of [36,44,124,131]) { g.beginPath(); g.moveTo(a,-13); g.lineTo(a-1,-5); g.stroke(); }
  poly(d,[44,-72],[48,-112],[78,-88]); poly(o,[93,-88],[125,-111],[126,-70]); poly('#f0a08c',[51,-78],[54,-101],[70,-87]); poly('#f0a08c',[101,-86],[119,-100],[120,-76]);
  shade(8,3,'#7a341866',() => { g.fillStyle = lin(40,-94,130,-14,[l,o,d]); g.beginPath(); g.ellipse(85,-52,48,40,0,0,7); g.fill(); });
  g.strokeStyle = d; g.lineWidth = 6; for (const [a,b,c1,c2] of [[85,-90,85,-74],[72,-88,75,-75],[98,-88,95,-75],[40,-54,52,-51],[42,-42,53,-43],[131,-54,119,-51],[129,-42,118,-43]]) { g.beginPath(); g.moveTo(a,b); g.lineTo(c1,c2); g.stroke(); }
  oval(74,-34,16,13,w); oval(96,-34,16,13,w); oval(85,-26,12,8,w); poly('#d9626a',[79,-43],[91,-43],[85,-36]); g.strokeStyle = k; g.lineWidth = 2.6; g.beginPath(); g.moveTo(85,-36); g.quadraticCurveTo(83,-28,75,-30); g.moveTo(85,-36); g.quadraticCurveTo(87,-28,95,-30); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(56,-57); g.quadraticCurveTo(65,-48,74,-56); g.moveTo(96,-56); g.quadraticCurveTo(105,-48,114,-57); g.stroke(); g.strokeStyle = '#fff6e8'; g.lineWidth = 1.7; for (const s of [-1,1]) for (const b of [-6,0,6]) { g.beginPath(); g.moveTo(85+s*26,-36+b*.5); g.lineTo(85+s*62,-38+b*2); g.stroke(); }
  g.restore();
}
function books(x,y) { [['#c8553d','#e07a5c',148,20],['#f3e6cc','#fff6e2',128,17],['#2f7a6c','#48a08c',138,19]].reduce((b,[c,h,w,t],i) => { rect(x-w/2+(i-1)*5,b-t,w,t,c); rect(x-w/2+(i-1)*5,b-t,w,4,h); rect(x-w/2+(i-1)*5+16,b-t,6,t,'#0002'); return b-t; },y); }
function mug(x,y,c) { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(x+25,y-19,11,-1.5,1.6); g.stroke(); rect(x-24,y-40,49,40,lin(x-24,0,x+25,0,['#ffffff',c])); oval(x,y-40,24.5,6,'#6b3b24'); g.strokeStyle = '#ffffff88'; g.lineWidth = 4; g.lineCap = 'round'; for (const k of [-8,8]) { g.beginPath(); g.moveTo(x+k,y-50); g.bezierCurveTo(x+k+12,y-60,x+k-10,y-68,x+k+3,y-80); g.stroke(); } }

/* ---------- a photo as the view ---------- */
function tone(img) {   // the room takes its colour from the photo
  const c = document.createElement('canvas'); c.width = c.height = 12; const q = c.getContext('2d'); q.drawImage(img,0,0,12,12); const d = q.getImageData(0,0,12,12).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i+1]; b += d[i+2]; }
  const mx = Math.max(r,gg,b), mn = Math.min(r,gg,b), D = mx-mn; let hue = !D ? 220 : mx === r ? 60*((gg-b)/D) : mx === gg ? 60*((b-r)/D+2) : 60*((r-gg)/D+4); const s = Math.round(Math.min(42,14+D/(mx||1)*60)), hex = l => { const a = s/100*Math.min(l,1-l), f = n => { const k = (n+hue/30+12)%12; return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0'); }; return '#'+f(0)+f(8)+f(4); };
  return {room:hex(.13), wall:hex(.2), cur:[hex(.3),hex(.48)], accent:'#ffcf7a'};
}
const look = d => d.photo ? (d.photo.tone ||= tone(d.photo)) : VIEWS[d.view] || VIEWS[0];
function outside(d,B) {
  clip(() => g.rect(B.x,B.y,B.w,B.h), () => {
    if (!d.photo) return (VIEWS[d.view] || VIEWS[0]).draw(B);
    const i = d.photo, iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height, k = Math.max(B.w/iw,B.h/ih), p = d.at ?? .5; g.imageSmoothingQuality = 'high'; g.drawImage(i, B.x-(iw*k-B.w)*p, B.y-(ih*k-B.h)*p, iw*k, ih*k);
  });
}
// How strong must the layer on the glass be? Looks at the spot behind the words that is hardest to read (99 of 100 points, small lights included)
// and returns the least strength that gives a contrast of at least 7 to 1 (WCAG AAA): [black glass for white words, white glass for black words, how bright the view is there].
const LABEL = '#ffe9bd', INK = '#120d1a', linear = v => (v /= 255) <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4, lum = (r,gg,b) => .2126*linear(r)+.7152*linear(gg)+.0722*linear(b);
let small;
function glass(x,y,w,h) {
  small ||= document.createElement('canvas').getContext('2d',{willReadFrequently:true}); const s = g.getTransform().a, c = small.canvas; c.width = 416; c.height = 176; small.drawImage(g.canvas,x*s,y*s,w*s,h*s,0,0,416,176);
  const p = small.getImageData(0,0,416,176).data, all = []; for (let i = 0; i < p.length; i += 4) all.push([lum(p[i],p[i+1],p[i+2]),i]); all.sort((a,b) => a[0]-b[0]);
  const need = (at,to,ok) => { const i = all[Math.floor(all.length*at)][1]; let a = 0; while (a < .9 && !ok(lum(...[0,1,2].map(k => p[i+k]*(1-a)+to*a)))) a += .02; return a; };
  return [need(.99,0,l => l <= .076), need(.01,255,l => l >= .4), all[all.length>>1][0]];
}

/* ---------- the poster: one big window, seen from inside a quiet room ---------- */
// Text is 25 high. A text too long for its place shrinks until it fits (never grows, never below 16); smaller text gets more lines.
const MIN = 16, T1 = z => `500 ${z}px ${SANS}`, lead = z => z*1.2, linesA = z => 1+Math.floor((116-z)/lead(z)+.02), linesN = z => 1+Math.floor((115-z)/lead(z)+.02), LB = `700 21px ${SANS}`, TF = z => `700 ${z}px Fraunces, Georgia, serif`;
const X0 = 74, X1 = 1006, Y0 = 300, PH = 174, BAR = 14, Y1 = Y0+4*PH+3*BAR+104, BOX = {x:X0,y:Y0,w:X1-X0,h:Y1-Y0};
const shrink = ok => { let z = SIZE; while (z > MIN && !ok(z)) z--; return z; };
const fitsA = (t,z) => wrap(t,412,T1(z)).length <= linesA(z), fitsN = (list,z) => list.reduce((n,s) => n+wrap(s,PLAN,T1(z)).length,0) <= linesN(z);
const rows = z => z > 72 ? 1 : z > 50 ? 2 : 3, titleSize = (t,z) => { while (z > 36 && title(t,932,TF(z),9).length > rows(z)) z -= 2; return z; };
function room(d) {
  const m = look(d), mid = 540, y0 = Y0, y1 = Y1;
  rect(0,0,W,H,down(0,H,[m.wall,m.room])); glow(540,660,900,m.cur[1],.22);
  // the title: as big as its length allows, 84 on one line, 72 on two, 50 on three
  const z = titleSize(d.title,84), SA = d.a.map(a => shrink(z => fitsA(a.t,z))), SN = shrink(z => fitsN(d.goals,z) && fitsN(d.habits,z));
  const tl = title(d.title,932,TF(z),rows(z)), ty = tl.length > 1 ? 52+Math.max(0,150-tl.length*z)*.4 : 74+(84-z)*.3; text([d.words.year,d.name.trim()].filter(Boolean).join(' · '),74,ty,`700 34px ${SANS}`,m.accent); text('gamimato.com/year-in-review',1006,ty,`500 19px ${SANS}`,'#ffffffb0','right'); para(tl,72,ty+(tl.length > 1 ? z : z*.98)+(tl.length > 1 ? 0 : 2),TF(z),z*.98,'#fff');
  shade(50,20,'#00000088',() => rect(X0-22,y0-22,X1-X0+44,y1-y0+30,'#5a3420'));
  rect(X0-22,y0-22,X1-X0+44,y1-y0+30,lin(X0,y0,X1,y1,['#a86a3f','#7c4629','#5a3020'])); rect(X0-22,y0-22,X1-X0+44,4,'#d69a66');
  outside(d,BOX);
  const pane = i => [i%2 ? mid+11 : X0, y0+(i>>1)*(PH+BAR), mid-11-X0, i > 5 ? PH+104 : PH];
  const seen = [0,1,2,3,4,5,6,7].filter(i => !d.hide.includes(i) && d.a[i].t.trim()), says = i => wrap(d.a[i].t,412,T1(SA[i]),linesA(SA[i]));
  // one layer over each whole pane with words: black over a dark view, white over a bright one, the same for all panes
  const needs = seen.map(i => { const [px,py,w] = pane(i); return glass(px,py,w,PH); }), light = seen.length > 0 && needs.reduce((a,v) => a+v[2],0)/seen.length > .2;
  seen.forEach((i,n) => { const [px,py,w,h] = pane(i); g.globalAlpha = Math.max(light ? .5 : .4, needs[n][+light]); rect(px,py,w,h,light ? '#fff' : '#000'); g.globalAlpha = 1; });
  const beam = (x,y,w,h,v) => { shade(8,5,'#00000055',() => rect(x,y,w,h,'#6b3b24')); rect(x,y,w,h,v ? lin(x,0,x+w,0,['#b97a4c','#7c4629','#54301f']) : down(y,y+h,['#bb7d4f','#7c4629','#54301f'])); };
  for (let r = 1; r < 4; r++) beam(X0,y0+r*(PH+BAR)-BAR,X1-X0,BAR,0); beam(mid-11,y0,22,y1-y0,1);
  for (let i = 0; i < 8; i++) { const [px,py,w,h] = pane(i);
    clip(() => g.rect(px,py,w,h), () => { if (!seen.includes(i)) poly('#ffffff12',[px+w*.56,py],[px+w*.8,py],[px+w*.52,py+h],[px+w*.28,py+h]); rect(px,py,w,7,'#00000030'); rect(px,py,7,h,'#00000026'); });
    if (!seen.includes(i)) continue;
    emoji(d.a[i].e,px+41,py+31,32); g.save(); g.shadowColor = light ? '#fff9' : '#000a'; g.shadowBlur = 7*g.getTransform().a; text(wrap(d.words.labels[i],w-88,LB,1)[0] || '',px+68,py+39,LB,light ? m.room : LABEL); para(says(i),px+24,py+50+SA[i],T1(SA[i]),lead(SA[i]),light ? INK : '#fff'); g.restore();
  }
  // curtains
  for (const s of [0,1]) { g.save(); if (s) { g.translate(W,0); g.scale(-1,1); } g.beginPath(); g.moveTo(0,y0-60); g.lineTo(62,y0-60); g.bezierCurveTo(70,600,52,800,38,930); g.bezierCurveTo(50,980,60,1040,64,y1+34); g.lineTo(0,y1+34); g.closePath(); const [a,b] = m.cur; g.fillStyle = lin(0,0,66,0,[[0,a],[.18,b],[.34,a],[.55,b],[.74,a],[1,b]]); shade(18,4,'#0007',() => g.fill()); rect(0,918,42,20,m.accent); rect(0,934,42,4,'#0003'); g.restore(); }
  rect(0,y0-66,W,9,down(y0-66,y0-57,['#d69a66','#6b3b24']));
  // sill and what stands on it
  shade(26,16,'#0008',() => rect(22,y1+4,W-44,26,'#8a5232')); rect(22,y1+4,W-44,26,down(y1+4,y1+30,['#d0905c','#96592f'])); rect(22,y1+4,W-44,3,'#f0bd88');
  const sy = y1+7; leaves(150,sy-40,11,62,['#2f7a5c','#1f5c48','#3f9470'],3,1.05); poly('#c9643f',[121,sy-46],[179,sy-46],[171,sy],[129,sy]); poly('#8f3f29',[154,sy-46],[179,sy-46],[171,sy],[152,sy]); rect(116,sy-52,68,10,'#dd7c52'); rect(154,sy-52,30,10,'#a84e32');
  books(330,sy); mug(330,sy-56,'#e9dcc8'); cat(846,sy);
  // theme, goal and habit
  const y = y1+61; let q = 52; g.font = F2(q); while (q > 24 && g.measureText(d.theme).width > 220) g.font = F2(--q);
  text(d.words.next,72,y,`700 25px ${SANS}`,m.accent); text(d.theme,70,y+54,F2(q),'#fff');
  [[d.words.goals,d.goals],[d.words.habits,d.habits]].forEach(([l,v],i) => { if (!v.length) return; const px = 324+i*356; rect(px-22,y-18,2,144,m.accent+'99'); text(l,px,y,LB,m.accent);
    let n = 0; for (const s of v) for (const [k,t] of wrap(s,PLAN,T1(SN)).entries()) { if (n >= linesN(SN)) return; const yy = y+9+SN+n++*lead(SN); if (!k) disc(px+5,yy-SN*.32,4,m.accent); text(t,px+20,yy,T1(SN),'#fff'); } });
}
const PLAN = 312, F2 = z => `700 ${z}px Fraunces, Georgia, serif`, fresh = ctx => { g = ctx; g.setTransform(1,0,0,1,0,0); };
return { W, H, views: VIEWS, look,
  draw(ctx, d, scale) { g = ctx; g.setTransform(scale,0,0,scale,0,0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0,0,W,H); room(d); grain(.11); },
  // the view alone, for the small pictures to choose from
  scene(ctx, d) { g = ctx; const c = ctx.canvas, k = Math.max(c.width/BOX.w,c.height/BOX.h); g.setTransform(k,0,0,k,-BOX.x*k,-BOX.y*k); g.globalAlpha = 1; outside(d,BOX); },
  // true while a text can still be shown, at the smallest size if need be
  fits(ctx, txt) { fresh(ctx); return fitsA(txt,MIN); },
  fitsPlan(ctx, list) { fresh(ctx); return fitsN(list,MIN); },
  fitsTitle(ctx, txt) { fresh(ctx); return wrap(txt,932,TF(36)).length <= 3; },
  // the part of the poster a small screen shows while question n is open: [x, y, w, h]
  part(n) { if (n === 0) return [0,0,W,760]; if (n === 9) return [0,0,W,620]; if (n === 10) return [0,1030,W,H-1030]; return [((n-1)%2)*540,286+((n-1)>>1)*188,540,n > 6 ? 300 : 216]; } };
})();

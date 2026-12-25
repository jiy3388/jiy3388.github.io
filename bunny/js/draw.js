'use strict';
const cv = document.getElementById('cv'), cx = cv.getContext('2d');
let LW = 800, LH = 400, SC = 1, PX = 1, ROT = false, INS = {l: 0, r: 0, t: 0, b: 0}, clock = 0;
const GM = 90, GS = 1.35;   // 바닥 여백과 해상도
const FT = "Jua,'Apple SD Gothic Neo','Malgun Gothic',sans-serif", FB = "'Black Han Sans',Jua,'Apple SD Gothic Neo',sans-serif";

// ---------- 바닥 미리 그리기 ----------
let ground = null;
const blob = (g, x, y, r, s, n = 11, sq = .8) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, k = r * (1 + Math.sin(a * 3 + s) * .09 + Math.sin(a * 2 + s * 2) * .07), a2 = (i - .5) / n * TAU, k2 = r * 1.06 * (1 + Math.sin(a2 * 3 + s) * .09 + Math.sin(a2 * 2 + s * 2) * .07); i ? g.quadraticCurveTo(x + Math.cos(a2) * k2, y + Math.sin(a2) * k2 * sq, x + Math.cos(a) * k, y + Math.sin(a) * k * sq) : g.moveTo(x + k, y + Math.sin(a) * k * sq); } g.closePath(); };
function bakeGround(G) {
  const c = ground || document.createElement('canvas'); c.width = (WW + GM * 2) * GS; c.height = (WH + GM * 2) * GS; ground = c;
  const g = c.getContext('2d'); g.scale(GS, GS); g.translate(GM, GM); paintGround(g, G.map, G.patches, WW, WH, 1);
}
function paintGround(g, map, patches, w, h, full) {
  const id = map.id, C = {farm: ['#8fce4e', '#84c445', '#a4db62'], sand: ['#f2c777', '#eabb66', '#f8d793'], snow: ['#dff2fb', '#cfe8f6', '#f4fbff'], lava: ['#54344e', '#4a2c45', '#64405b']}[id], n = w * h / 20000;
  g.fillStyle = map.edge; g.fillRect(-GM, -GM, w + GM * 2, h + GM * 2);
  g.fillStyle = C[0]; g.beginPath(); g.roundRect(0, 10, w, h - 10, 26); g.fill();
  g.save(); g.beginPath(); g.roundRect(0, 10, w, h - 10, 26); g.clip();
  for (let i = 0; i < n * .7; i++) { g.fillStyle = C[i % 2 ? 1 : 2]; blob(g, rnd(w), rnd(h), rnd(40, 130), i, 12, .6); g.fill(); }
  if (id === 'farm') {
    const cols = Math.max(1, w / 420 | 0), rows = Math.max(1, h / 290 | 0); for (let i = 0; i < cols * rows; i++) { if (full && i % 2) continue; const x = (i % cols) * 420 + rnd(10, 180), y = (i / cols | 0) * 290 + rnd(20, 130); for (let r = 0; r < 4; r++) { g.fillStyle = '#a8713c'; g.beginPath(); g.roundRect(x, y + r * 34, 210, 22, 11); g.fill(); g.fillStyle = '#8f5b2c'; g.beginPath(); g.roundRect(x + 4, y + r * 34 + 13, 202, 8, 4); g.fill(); for (let q = 0; q < 8; q++) P(g, `M${x + 15 + q * 26} ${y + r * 34 + 12} q-7 -10 -9 -14 M${x + 15 + q * 26} ${y + r * 34 + 12} q6 -10 9 -13`, '', 3, '#4f9e3a'); } }
    for (let i = 0; i < n * 2.2; i++) { const x = rnd(w), y = rnd(h); if (i % 3) P(g, `M${x} ${y} l-4 -9 M${x} ${y} l1 -11 M${x} ${y} l5 -8`, '', 2.4, '#69a935'); else { for (let k = 0; k < 5; k++) E(g, x + Math.cos(k * 1.257) * 3.6, y + Math.sin(k * 1.257) * 3.6, 2.4, 2.4, i % 2 ? '#fff' : '#ffb3d0', 0); E(g, x, y, 2, 2, '#ffd02e', 0); } }
  } else if (id === 'sand') {
    for (let i = 0; i < n * 1.4; i++) { const x = rnd(w), y = rnd(h), l = rnd(20, 60); P(g, `M${x} ${y} q${l / 2} -9 ${l} 0 q${l / 2} 9 ${l} 0`, '', 2.4, '#dba850'); }
    for (let i = 0; i < n * .9; i++) { E(g, rnd(w), rnd(h), rnd(3, 7), rnd(2, 4), '#c9924a', 0); }
  } else if (id === 'snow') {
    for (let i = 0; i < n * .6; i++) { const x = rnd(w), y = rnd(h); P(g, `M${x} ${y} l${rnd(14, 34)} ${rnd(-14, 14)} l${rnd(8, 22)} ${rnd(-18, 18)} M${x + 12} ${y} l${rnd(-8, 10)} ${rnd(12, 24)}`, '', 2, '#a9d3ea'); }
    for (let i = 0; i < n * 1.5; i++) { const x = rnd(w), y = rnd(h); E(g, x, y + 3, 11, 5, '#bcdcf0', 0); E(g, x, y, 11, 5, '#fff', 0); }
  } else {
    for (let i = 0; i < n * .8; i++) { const x = rnd(w), y = rnd(h), d = `M${x} ${y} l${rnd(14, 40)} ${rnd(-20, 20)} l${rnd(10, 30)} ${rnd(-20, 20)} l${rnd(8, 24)} ${rnd(-14, 14)}`; P(g, d, '', 5, '#2f1a2d'); P(g, d, '', 2, '#ff7a1a'); }
    for (let i = 0; i < n; i++) E(g, rnd(w), rnd(h), rnd(4, 9), rnd(3, 5), '#38203a', 0);
  }
  for (const q of patches) {
    const K = {mire: ['#b77c35', '#d09a4e', '#a86d2a'], ice: ['#8fcdec', '#b9e8fb', '#e9faff'], lava: ['#2f1520', '#ff5a1a', '#ffb52e']}[map.patch];
    g.fillStyle = K[0]; blob(g, q.x, q.y, q.r * 1.1, q.s); g.fill(); g.fillStyle = K[1]; blob(g, q.x, q.y + 3, q.r, q.s); g.fill();
    if (map.patch === 'mire') { g.lineWidth = 3; g.strokeStyle = K[2]; for (const k of [.72, .46, .22]) { blob(g, q.x, q.y + 3, q.r * k, q.s + k); g.stroke(); } }
    if (map.patch === 'ice') { g.save(); blob(g, q.x, q.y + 3, q.r * .96, q.s); g.clip(); g.strokeStyle = K[2]; g.globalAlpha = .8; for (let i = -2; i < 3; i++) { g.lineWidth = i % 2 ? 5 : 12; g.beginPath(); g.moveTo(q.x + i * 38 - 40, q.y + q.r); g.lineTo(q.x + i * 38 + 40, q.y - q.r); g.stroke(); } g.restore(); }
    if (map.patch === 'lava') { g.fillStyle = K[2]; blob(g, q.x, q.y + 6, q.r * .7, q.s + 1); g.fill(); g.fillStyle = '#ffe27a'; blob(g, q.x - q.r * .15, q.y, q.r * .3, q.s + 2); g.fill(); }
  }
  g.restore();
  if (!full) return;
  // 테두리
  const T = {farm: ['#2f7a2c', '#4ea33f', '#6cc04e'], sand: ['#8f5526', '#b8743a', '#d99a5a'], snow: ['#5f97bf', '#a9d6ee', '#ffffff'], lava: ['#1a0a1a', '#3c2038', '#6a3040']}[id], pts = [];
  for (let x = -60; x < w + 90; x += 50) { pts.push([x, -30 + rnd(-14, 10)], [x, h + 52 + rnd(-8, 16)]); } for (let y = 20; y < h + 40; y += 46) { pts.push([-48 + rnd(-10, 8), y], [w + 48 + rnd(-8, 10), y]); }
  pts.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of pts) { const r = rnd(30, 42); if (id === 'farm') { E(g, x, y, r, r * .9, T[0], 3); E(g, x - 3, y - 6, r * .78, r * .66, T[1], 0); E(g, x - 8, y - 14, r * .36, r * .26, T[2], 0); } else { P(g, `M${x - r} ${y + r * .6} L${x - r * .7} ${y - r * .4} L${x - r * .1} ${y - r} L${x + r * .7} ${y - r * .5} L${x + r} ${y + r * .6}Z`, T[1], 3); P(g, `M${x - r * .1} ${y - r} L${x + r * .7} ${y - r * .5} L${x + r * .2} ${y - r * .1} L${x - r * .4} ${y - r * .2}Z`, T[2], 0); } }
}

// ---------- 게임 화면 ----------
const shadow = (x, y, r, a = .22) => { cx.globalAlpha = a; E(cx, x, y, r, r * .42, INK, 0); cx.globalAlpha = 1; };
const amb = Array.from({length: 26}, () => ({x: Math.random(), y: Math.random(), s: rnd(.5, 1), p: rnd(9)}));
function drawGame(dt) {
  const p = G.p, z = LH / VH, vw = LW / z, vh = VH, cam = G.cam, lead = IN.manual ? 38 : 0;
  const tx = clamp(p.x + Math.cos(p.ang) * lead, vw / 2 - 50, WW - vw / 2 + 50), ty = clamp(p.y - 12 + Math.sin(p.ang) * lead * .7, vh / 2 - 70, WH - vh / 2 + 60), f = 1 - Math.exp(-dt * 7);
  cam.x += (tx - cam.x) * f; cam.y += (ty - cam.y) * f; if (vw > WW + 100) cam.x = WW / 2;
  const sx = rnd(-1, 1) * G.shake, sy = rnd(-1, 1) * G.shake, L = cam.x - vw / 2 + sx, T = cam.y - vh / 2 + sy, on = (x, y, m = 90) => x > L - m && x < L + vw + m && y > T - m && y < T + vh + m;
  cx.setTransform(PX, 0, 0, PX, 0, 0); cx.fillStyle = G.map.edge; cx.fillRect(0, 0, LW, LH);
  cx.save(); cx.scale(z, z); cx.translate(-L, -T); cx.drawImage(ground, -GM, -GM, WW + GM * 2, WH + GM * 2);
  if (G.map.patch === 'lava') for (const q of G.patches) for (let i = 0; i < 3; i++) { const k = (G.t * .6 + i / 3 + q.s) % 1; cx.globalAlpha = 1 - k; E(cx, q.x + Math.sin(q.s + i * 2.4) * q.r * .5, q.y + Math.cos(q.s * 2 + i * 2) * q.r * .35, 4 + k * 9, 3 + k * 6, '#ffe27a', 0); cx.globalAlpha = 1; }
  // 바닥 효과
  for (const q of G.zones) {
    const C = {poison: '#8a4fd0', fire: '#ff6a1a', ice: '#5fc4f0', blast: '#ff3b30'}[q.k];
    if (q.d > 0) { const k = 1 - q.d / (q.dm || q.d); cx.globalAlpha = .22; E(cx, q.x, q.y, q.r, q.r * .9, C, 0); cx.globalAlpha = .4; E(cx, q.x, q.y, q.r * k, q.r * .9 * k, C, 0); cx.globalAlpha = 1; cx.lineWidth = 3; cx.strokeStyle = C; cx.beginPath(); cx.ellipse(q.x, q.y, q.r, q.r * .9, 0, 0, TAU); cx.stroke();
      if (q.drop) { const y = q.y - q.d * 420; if (q.d < .8) { E(cx, q.x, y - 20, 9, 24, '#ffb03b', 0); E(cx, q.x, y, 13, 13, G.map.id === 'lava' ? '#ff4a1a' : '#4caf50', 3); } } }
    else { cx.globalAlpha = Math.min(1, q.t * 2) * .62; for (let i = 0; i < 6; i++) { const a = i * 1.05 + G.t * .6; E(cx, q.x + Math.cos(a) * q.r * .5, q.y + Math.sin(a) * q.r * .42, q.r * (.46 + Math.sin(G.t * 3 + i) * .06), q.r * .4, i % 2 ? C : {poison: '#b58af0', fire: '#ffc02e', ice: '#c5f1ff', blast: C}[q.k], 0); } cx.globalAlpha = 1; }
  }
  for (const e of G.foes) if (e.warn) { const l = e.type === 'leek' ? 620 : 300; cx.globalAlpha = e.warn === 2 ? .95 : .45; cx.lineWidth = e.type === 'leek' ? (e.warn === 2 ? 4 : 2) : e.r * 1.6; cx.strokeStyle = '#ff2d3d'; if (e.type !== 'leek') cx.globalAlpha = .22; cx.beginPath(); cx.moveTo(e.x, e.y - 8); cx.lineTo(e.x + Math.cos(e.aim) * l, e.y - 8 + Math.sin(e.aim) * l); cx.stroke(); cx.globalAlpha = 1; }
  for (const r of G.rings) { const k = 1 - r.t / r.l; if (r.fill) { cx.globalAlpha = (1 - k) * .75; E(cx, r.x, r.y, r.r * (.6 + k * .4), r.r * .85 * (.6 + k * .4), r.c, 0); } cx.globalAlpha = 1 - k; cx.lineWidth = 6 * (1 - k) + 1; cx.strokeStyle = r.fill ? '#ff7a1a' : r.c; cx.beginPath(); cx.ellipse(r.x, r.y, r.r * (.4 + k * .6), r.r * .85 * (.4 + k * .6), 0, 0, TAU); cx.stroke(); cx.globalAlpha = 1; }
  // y 정렬
  const ds = []; for (const o of G.obs) if (on(o.x, o.y)) ds.push([o.y, 0, o]); for (const e of G.foes) if (on(e.x, e.y, 200)) ds.push([e.y, 1, e]); for (const l of G.loot) if (on(l.x, l.y, 420)) ds.push([l.y, 2, l]); for (const q of G.pals) ds.push([q.y, 3, q]); if (p.hp > 0) ds.push([p.y, 4, p]);
  ds.sort((a, b) => a[0] - b[0]);
  for (const [, k, o] of ds) {
    cx.save();
    if (k === 0) { shadow(o.x, o.y + 2, o.r * 1.25); cx.translate(o.x, o.y + o.r * .3); if (o.flip) cx.scale(-1, 1); if (o.f > 0) cx.translate(rnd(-2, 2), 0); put(cx, o.k, o.bar && o.f > 0); }
    else if (k === 1) drawFoe(o);
    else if (k === 2) drawLoot(o);
    else if (k === 3) { shadow(o.x, o.y + 1, 9); cx.translate(o.x, o.y); cx.scale(.55, .55); drawBunny(cx, {t: o.t, move: true, ang: o.ang, gun: 'pistol', body: '#ffe3ea', vest: '#ff8fb0'}); }
    else { shadow(p.x, p.y + 2, 15); cx.translate(p.x, p.y); if (p.inv > 0 && p.dashT <= 0 && Math.sin(G.t * 45) > .2) cx.globalAlpha = .45;
      if (p.feverT > 0) { cx.globalAlpha = .5; E(cx, 0, -20, 30 + Math.sin(G.t * 16) * 4, 36, `hsl(${G.t * 400 % 360} 95% 65%)`, 0); cx.globalAlpha = 1; }
      drawBunny(cx, {t: p.t, move: hyp(p.vx, p.vy) > 25, ang: p.ang, gun: cur().id, hurt: p.hurt > 0, kick: p.kick, roll: p.dashT > 0 ? 1 - p.dashT / .26 : 0, dir: p.dx < 0 ? -1 : 1});
      cx.globalAlpha = 1; if (p.shield) { cx.globalAlpha = .35; E(cx, 0, -20, 27, 31, '#8fe9ff', 2); }
      const s = cur(); if (s.rl > 0) { cx.globalAlpha = 1; B(cx, -20, -70, 40, 7, INK, 3, 0); B(cx, -18, -68.5, 36 * (1 - s.rl / s.rlm), 4, '#ffd02e', 2, 0); } }
    cx.restore();
  }
  // 탄
  for (const b of G.bul) if (on(b.x, b.y)) drawBul(b);
  for (const b of G.eb) { if (!on(b.x, b.y, 30)) continue; const y = b.y - 10; if (b.fire) { cx.globalAlpha = .85; E(cx, b.x, y, b.r, b.r, '#ff5a1a', 0); E(cx, b.x, y, b.r * .55, b.r * .55, '#ffd02e', 0); cx.globalAlpha = 1; } else { if (b.snipe) { cx.lineWidth = 5; cx.strokeStyle = '#ff2d5a88'; cx.beginPath(); cx.moveTo(b.x, y); cx.lineTo(b.x - b.vx * .05, y - b.vy * .05); cx.stroke(); } E(cx, b.x, y, b.r + 1, b.r + 1, '#ff2d5a', 2); E(cx, b.x - 1, y - 1, b.r * .45, b.r * .45, '#fff', 0); } }
  for (const b of G.beams) { const y0 = b.y - 14, y1 = b.y2 - 14, path = () => { cx.beginPath(); cx.moveTo(b.x, y0); if (b.zig) for (let i = 1; i < 6; i++) cx.lineTo(b.x + (b.x2 - b.x) * i / 6 + rnd(-9, 9), y0 + (y1 - y0) * i / 6 + rnd(-9, 9)); cx.lineTo(b.x2, y1); }; path(); cx.lineCap = 'round'; cx.globalAlpha = .55; cx.lineWidth = b.zig ? 8 : 14; cx.strokeStyle = b.c; cx.stroke(); cx.globalAlpha = 1; path(); cx.lineWidth = b.zig ? 2.6 : 5; cx.strokeStyle = '#fff'; cx.stroke(); }
  if (G.flash) { const q = G.flash; cx.save(); cx.translate(q.x, q.y - 14); cx.rotate(p.ang); cx.scale(q.s, q.s); P(cx, 'M-6 0 L2 -9 L4 -3 L18 0 L4 3 L2 9Z', '#fff6c0', 0); cx.restore(); }
  for (const q of G.par) { cx.globalAlpha = Math.min(1, q.t / q.l * 1.6); E(cx, q.x, q.y - q.z, q.r, q.r, q.c, 0); } cx.globalAlpha = 1;
  cx.textAlign = 'center'; cx.lineJoin = 'round'; for (const q of G.txt) { cx.globalAlpha = Math.min(1, q.t * 3); cx.font = `${q.sz}px ${FT}`; cx.lineWidth = 3.5; cx.strokeStyle = INK; cx.strokeText(q.s, q.x, q.y); cx.fillStyle = q.c; cx.fillText(q.s, q.x, q.y); } cx.globalAlpha = 1;
  cx.restore();
  ambient(G.map.amb, G.t, cam);
  // 화면 밖 적 화살표
  const left = G.foes.length + G.queue.length; if (left <= 5 || G.boss) for (const e of G.foes) { const X = (e.x - L) * z, Y = (e.y - T) * z; if (X < 0 || Y < 0 || X > LW || Y > LH) { const a = Math.atan2(Y - LH / 2, X - LW / 2), k = Math.min((LW / 2 - 40) / Math.abs(Math.cos(a) || .01), (LH / 2 - 40) / Math.abs(Math.sin(a) || .01)); cx.save(); cx.translate(LW / 2 + Math.cos(a) * k, LH / 2 + Math.sin(a) * k); cx.rotate(a); P(cx, 'M12 0 L-8 -9 L-3 0 L-8 9Z', '#ff3b30', 2.4); cx.restore(); } }
  if (p.hp < p.max * .3 && p.hp > 0 || p.hurt > 0) { const g = cx.createRadialGradient(LW / 2, LH / 2, LH * .45, LW / 2, LH / 2, LW * .62); g.addColorStop(0, '#ff002000'); g.addColorStop(1, `rgba(255,0,32,${.28 + Math.sin(G.t * 7) * .1})`); cx.fillStyle = g; cx.fillRect(0, 0, LW, LH); }
  hud();
}
function ambient(k, t, cam) {
  const C = {leaf: '#5da53a', dust: '#fff0c8', snow: '#fff', ember: '#ffb03b'}[k]; cx.globalAlpha = k === 'dust' ? .4 : .8;
  for (const a of amb) { const vy = k === 'ember' ? -50 : k === 'dust' ? 6 : 42, vx = k === 'dust' ? 90 : Math.sin(t + a.p) * 8 + 14, x = (((a.x * LW + t * vx * a.s - cam.x * .85) % LW) + LW) % LW, y = (((a.y * LH + t * vy * a.s - cam.y * .85) % LH) + LH) % LH; if (k === 'leaf') E(cx, x, y, 4, 2, C, 0, t * 2 + a.p); else E(cx, x, y, 2.6 * a.s, k === 'dust' ? 1.2 : 2.6 * a.s, C, 0); } cx.globalAlpha = 1;
}
function drawFoe(e) {
  const T = e.T;
  if (e.up > 0) { const k = 1 - e.up / (T.boss ? 1.4 : .8); E(cx, e.x, e.y, e.r * (1 + k * .3), e.r * .5, '#7a4a26', 2.6); if (k > .55) { cx.save(); cx.beginPath(); cx.rect(e.x - 100, e.y - 200, 200, 203); cx.clip(); cx.translate(e.x, e.y + (1 - k) * 2.2 * (T.boss ? 100 : 46) * e.sc); cx.scale(e.sc, e.sc); put(cx, e.type); cx.restore(); } else for (let i = 0; i < 3; i++) E(cx, e.x + Math.sin(e.up * 40 + i * 2) * e.r * .7, e.y - 6 - i * 2, 3, 3, '#a8713c', 2); return; }
  if (e.under) { E(cx, e.x, e.y, 20, 10, '#7a4a26', 2.6); E(cx, e.x - 4, e.y - 5, 12, 6, '#a8713c', 0); if (e.pop) { cx.lineWidth = 3; cx.strokeStyle = '#ff3b30'; cx.beginPath(); cx.ellipse(e.x, e.y, 46, 38, 0, 0, TAU); cx.stroke(); } P(cx, `M${e.x} ${e.y - 9} q-9 -6 -9 -14 M${e.x} ${e.y - 9} q8 -6 10 -12`, '', 4, '#43a748'); return; }
  const z = e.z || 0; shadow(e.x, e.y + 2, e.r * 1.15 * (1 - z / 400));
  if (e.elite) { cx.globalAlpha = .55 + Math.sin(e.t * 6) * .2; E(cx, e.x, e.y + 1, e.r * 1.5, e.r * .7, '#ffd02e', 0); cx.globalAlpha = 1; }
  const frz = e.frz > 0, b = frz ? 0 : Math.sin(e.t * (T.boss ? 5 : 9 + T.spd * .03)), hop = T.boss ? Math.abs(b) * 4 : Math.abs(b) * 4.5, wob = e.warn || (e.type === 'chili' && e.st > 0) || (e.type === 'corn' && e.st > 0) ? rnd(-2.5, 2.5) : 0;
  // 발
  if (!z) for (const k of [-1, 1]) E(cx, e.x + k * e.r * .45, e.y - 1 + b * k * 2.4, e.r * .3, e.r * .2, INK, 0);
  cx.save(); cx.translate(e.x + wob, e.y - 3 - hop - z); cx.rotate(b * .06); cx.scale(e.sc * (e.face || 1) * (1 + b * .025), e.sc * (1 - b * .04));
  put(cx, e.type, e.fl > 0 || (e.type === 'chili' && e.st > 0 && Math.sin(e.t * 50) > 0)); if (e.slow > 0 || frz) { cx.globalAlpha = frz ? .7 : .28; E(cx, 0, -e.r * 1.1, e.r * 1.25, e.r * 1.5, '#8fe0ff', frz ? 2.5 : 0); cx.globalAlpha = 1; } cx.restore();
  if (e.type === 'broc') { const x = e.x + Math.cos(e.ang) * 21 * e.sc, y = e.y - 14 + Math.sin(e.ang) * 13 * e.sc; cx.save(); cx.translate(x, y); cx.scale(e.sc * (.45 + Math.abs(Math.sin(e.ang)) * .5), e.sc); E(cx, 0, 0, 16, 16, e.block > 0 ? '#fff' : '#b9c3d6', 2.8); E(cx, 0, 0, 10, 10, '#d9e0ec', 1.6); E(cx, 0, 0, 4, 4, '#e23b2e', 2); cx.restore(); }
  if (e.hp < e.max && !T.boss) { const w = e.r * 2, y = e.y - (e.r * 2.5 + 14) * (e.elite ? 1.15 : 1); B(cx, e.x - w / 2, y, w, 5, INK, 2, 0); B(cx, e.x - w / 2 + 1, y + 1, Math.max(0, (w - 2) * e.hp / e.max), 3, e.elite ? '#ffd02e' : '#ff4a4a', 1, 0); }
}
function drawLoot(l) {
  if (l.t > l.life - 3 && Math.sin(l.t * 20) > 0) return; const y = l.y - l.z - Math.abs(Math.sin(l.t * 4)) * 4;
  shadow(l.x, l.y + 2, l.k === 'crate' ? 18 : 6);
  if (l.k === 'coin') { const s = Math.abs(Math.cos(l.t * 5)) * .8 + .2; E(cx, l.x, y - 6, 6.5 * s, 6.5, '#ffd02e', 2); if (s > .5) E(cx, l.x, y - 6, 2.8 * s, 3.4, '#ff9d1a', 0); }
  else if (l.k === 'heart') { cx.translate(l.x, y - 8); P(cx, 'M0 9 Q-13 0 -10 -7 Q-5 -13 0 -6 Q5 -13 10 -7 Q13 0 0 9Z', '#ff4a6a', 2.4); E(cx, -5, -5, 2, 2, '#fff', 0); }
  else { if (l.z > 0) { cx.lineWidth = 3; cx.strokeStyle = '#ffd02e'; cx.beginPath(); cx.ellipse(l.x, l.y, 24, 12, 0, 0, TAU); cx.stroke(); } else { cx.globalAlpha = .35; cx.fillStyle = '#ffe98a'; cx.beginPath(); cx.moveTo(l.x - 14, l.y); cx.lineTo(l.x - 26, l.y - 120); cx.lineTo(l.x + 26, l.y - 120); cx.lineTo(l.x + 14, l.y); cx.fill(); cx.globalAlpha = 1; } cx.translate(l.x, y); put(cx, 'crate'); }
}
function drawBul(b) {
  const y = b.y - 14;
  if (b.k === 'flame') { const k = b.t / b.life; cx.globalAlpha = 1 - k * .8; E(cx, b.x, y, b.r, b.r, k < .3 ? '#ffe27a' : k < .65 ? '#ff9a1f' : '#e2451a', 0); cx.globalAlpha = 1; }
  else if (b.k === 'saw') { cx.save(); cx.translate(b.x, y); cx.rotate(b.t * 24); g8(cx); cx.restore(); }
  else if (b.k === 'hole') { cx.globalAlpha = .28; E(cx, b.x, b.y, b.aoe * Math.min(1, b.t), b.aoe * .85 * Math.min(1, b.t), '#7a4dff', 0); cx.globalAlpha = 1; const r = 14 + Math.min(1, b.t) * 16; for (let i = 0; i < 3; i++) { cx.lineWidth = 3; cx.strokeStyle = i ? '#b79bff' : '#fff'; cx.beginPath(); cx.arc(b.x, y, r + i * 7, b.t * (7 - i) + i, b.t * (7 - i) + i + 3.6); cx.stroke(); } E(cx, b.x, y, r, r, '#120722', 3); }
  else if (b.k === 'toss' || b.k === 'nade') { const z = b.k === 'toss' ? Math.sin(b.t / b.life * Math.PI) * 60 : Math.abs(Math.sin(b.t * 9)) * 14; shadow(b.x, b.y, 7); E(cx, b.x, b.y - z - 8, 8, 8, b.c, 2.4); B(cx, b.x - 2.5, b.y - z - 20, 5, 5, '#ffd02e', 1, 1.6); }
  else if (b.k === 'rocket') { cx.save(); cx.translate(b.x, y); cx.rotate(b.a); P(cx, 'M-13 0 L-24 -5 L-20 0 L-24 5Z', '#ffd02e', 0); B(cx, -13, -5, 20, 10, '#e8e8f0', 2, 2.4); P(cx, 'M7 -5 L16 0 L7 5Z', b.c, 2.4); cx.restore(); }
  else { const v = Math.hypot(b.vx, b.vy) || 1, l = Math.min(22, v * .024) * (b.r / 4.5), x2 = b.x - b.vx / v * l, y2 = y - b.vy / v * l; cx.lineCap = 'round'; cx.lineWidth = b.r * 2 + 2.5; cx.strokeStyle = INK; cx.beginPath(); cx.moveTo(b.x, y); cx.lineTo(x2, y2); cx.stroke(); cx.lineWidth = b.r * 2 - 1; cx.strokeStyle = b.c; cx.stroke(); E(cx, b.x, y, b.r * .55, b.r * .55, '#fff', 0); }
}
const SAWP = (() => { let d = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 10 : 15; d += (i ? 'L' : 'M') + Math.cos(a) * r + ' ' + Math.sin(a) * r; } return d + 'Z'; })();
const g8 = g => { P(g, SAWP, '#e3e9f2', 2.4); E(g, 0, 0, 4, 4, '#e0912f', 2); };

// ---------- 전투 화면 표시 ----------
const BTN = {}; // 이름 → {x,y,r}
const STK = {l: null, r: null};
function layoutHud() { const R = LW - INS.r, B0 = LH - INS.b; BTN.dash = {x: R - 200, y: B0 - 42, r: 29}; BTN.nade = {x: R - 192, y: B0 - 116, r: 26}; BTN.swap = {x: R - 52, y: B0 - 206, r: 32}; BTN.pause = {x: R - 30, y: 30, r: 19}; }
const T_ = (s, x, y, sz, c, al = 'left', f = FT) => { cx.font = `${sz}px ${f}`; cx.textAlign = al; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = sz * .26; cx.strokeStyle = INK; cx.strokeText(s, x, y); cx.fillStyle = c; cx.fillText(s, x, y); cx.textBaseline = 'alphabetic'; };
function hud() {
  const p = G.p, x0 = 14 + INS.l, s = cur(), W = GUN[s.id];
  // 체력
  B(cx, x0, 12, 184, 22, INK, 9, 0); B(cx, x0 + 3, 15, Math.max(0, 178 * p.hp / p.max), 16, p.hp < p.max * .3 ? '#ff4a4a' : '#4fce58', 6, 0); B(cx, x0 + 5, 17, Math.max(0, 174 * p.hp / p.max), 4, '#ffffff66', 2, 0); T_(`${Math.ceil(p.hp)}/${p.max}`, x0 + 92, 24, 15, '#fff', 'center');
  const fv = p.feverT > 0 ? p.feverT / 6.5 : p.fever / 100; B(cx, x0, 38, 130, 11, INK, 5, 0); B(cx, x0 + 2, 40, Math.max(0, 126 * fv), 7, p.feverT > 0 ? `hsl(${G.t * 400 % 360} 95% 62%)` : '#ff9d1a', 3, 0); T_('피버', x0 + 137, 44, 13, '#ffd02e');
  T_(String(Math.floor(G.coins)), x0 + 20, 65, 17, '#ffd02e'); E(cx, x0 + 8, 64, 7, 7, '#ffd02e', 2);
  const gm = G.gunLv >= GUNMAX, gx = x0 + 66; B(cx, gx, 59, 64, 11, INK, 5, 0); B(cx, gx + 2, 61, 60 * (gm ? 1 : Math.min(1, G.gunXp / gunNeed())), 7, '#ffd02e', 3, 0); T_(gm ? '총 최고 레벨' : `총 레벨 ${G.gunLv}`, gx + 71, 65, 13, '#ffd02e');
  if (G.combo > 2) { T_(`${G.combo}콤보`, x0, 92, 17 + Math.min(9, G.combo * .3), G.combo > 20 ? '#ff6a4a' : '#fff'); }
  // 가운데
  if (G.boss && !G.boss.dead) { const b = G.boss, w = Math.min(330, LW * .4), x = LW / 2 - w / 2; T_(b.T.name, LW / 2, 17, 17, '#ffd02e', 'center'); B(cx, x, 29, w, 14, INK, 6, 0); B(cx, x + 2, 31, Math.max(0, (w - 4) * b.hp / b.max), 10, b.rage ? '#ff3b30' : '#ff7a1a', 4, 0); }
  else { T_(`웨이브 ${G.wave}${G.endless ? '' : '/' + LASTWAVE}`, LW / 2, 20, 20, '#fff', 'center'); T_(`남은 적 ${G.foes.length + G.queue.length}`, LW / 2, 41, 14, '#ffe9b8', 'center'); }
  T_(String(G.score), LW - INS.r - 58, 30, 17, '#fff', 'right');
  const q = BTN.pause; cx.globalAlpha = .85; E(cx, q.x, q.y, q.r, q.r, '#fff3dc', 2.6); B(cx, q.x - 6, q.y - 7, 4, 14, INK, 1, 0); B(cx, q.x + 2, q.y - 7, 4, 14, INK, 1, 0); cx.globalAlpha = 1;
  // 버튼
  const btn = (n, col, frac, art) => { const b = BTN[n]; cx.globalAlpha = .88; E(cx, b.x, b.y, b.r, b.r, frac < 1 ? '#9a8f94' : col, 3); if (frac < 1) { cx.beginPath(); cx.moveTo(b.x, b.y); cx.arc(b.x, b.y, b.r - 2, -Math.PI / 2, -Math.PI / 2 + TAU * frac); cx.fillStyle = col; cx.fill(); } cx.save(); cx.translate(b.x, b.y); art(); cx.restore(); cx.globalAlpha = 1; };
  btn('dash', '#5ec4f5', p.dashCd > 0 ? 1 - p.dashCd / p.dashM : 1, () => T_('구르기', 0, 1, 16, '#fff', 'center'));
  btn('nade', p.nades ? '#8bd45a' : '#9a8f94', 1, () => { E(cx, 0, -1, 10, 10, '#4d7a33', 2.4); B(cx, -3, -16, 6, 5, '#ffd02e', 1, 1.8); T_(String(p.nades), 15, 14, 17, '#fff', 'center'); });
  const w = BTN.swap; cx.globalAlpha = .9; B(cx, w.x - 46, w.y - 26, 92, 52, s.sp ? '#ffd02e' : '#fff3dc', 13, 3); cx.save(); cx.translate(w.x - 9, w.y - 4); GART[s.id](cx); cx.restore(); cx.globalAlpha = 1;
  T_(s.rl > 0 ? '장전 중' : `${s.ammo}/${magOf(s)}`, w.x, w.y + 19, 14, s.ammo < magOf(s) * .25 ? '#ff9d8a' : '#fff', 'center'); const n = p.sp ? 3 : 2; for (let i = 0; i < n; i++) E(cx, w.x + (i - (n - 1) / 2) * 12, w.y - 34, 3.6, 3.6, i === (p.slot === 2 && !p.sp ? 0 : p.slot) ? '#ffd02e' : '#fff', 2);
  if (!IN.touch) { T_('Q', w.x + 38, w.y - 20, 13, '#fff', 'center'); }
  // 조이스틱
  if (IN.touch) { const st = (k, x, y, c) => { const v = STK[k]; cx.globalAlpha = v ? .55 : .3; E(cx, v ? v.x : x, v ? v.y : y, 46, 46, '#ffffff66', 3); const dx = v ? v.dx : 0, dy = v ? v.dy : 0; cx.globalAlpha = v ? .95 : .55; E(cx, (v ? v.x : x) + dx * 46, (v ? v.y : y) + dy * 46, 21, 21, c, 3); cx.globalAlpha = 1; }; st('l', 92 + INS.l, LH - 88 - INS.b, '#fff3dc'); st('r', LW - 92 - INS.r, LH - 88 - INS.b, '#ff7a1a'); }
  if (G.banner) { const b = G.banner, k = Math.min(1, b.t * 4), y = LH * .3; cx.globalAlpha = k; T_(b.a, LW / 2, y, 46, b.boss ? '#ff6a4a' : '#fff3dc', 'center', FB); if (b.b) T_(b.b, LW / 2, y + 38, 20, '#ffd02e', 'center'); cx.globalAlpha = 1; }
}

// ---------- 표지 ----------
function drawMenu(t) {
  cx.setTransform(PX, 0, 0, PX, 0, 0); const H = LH, W = LW, hy = H * .66;
  cx.fillStyle = '#ff7a1a'; cx.fillRect(0, 0, W, H);
  const ox = W * .66, oy = hy; cx.fillStyle = '#ff9433'; for (let i = 0; i < 18; i += 1) { const a = i / 18 * TAU + t * .03; cx.beginPath(); cx.moveTo(ox, oy); cx.arc(ox, oy, W, a, a + TAU / 36); cx.fill(); }
  E(cx, ox, oy, 128, 128, '#ffd02e', 0);
  cx.fillStyle = '#c94d12'; cx.beginPath(); cx.moveTo(0, hy); for (let x = 0; x <= W; x += 20) cx.lineTo(x, hy - 14 - Math.sin(x * .011 + 1) * 18 - Math.sin(x * .031) * 6); cx.lineTo(W, H); cx.lineTo(0, H); cx.fill();
  cx.fillStyle = '#6fbf3f'; cx.fillRect(0, hy, W, H); for (let i = 0; i < 6; i++) { cx.fillStyle = i % 2 ? '#7ecb49' : '#64b338'; const y = hy + i * i * 5; cx.fillRect(0, y, W, i * 5 + 4); }
  // 몰려오는 채소들
  const row = [['bPump', .93, .72, 1.05], ['broc', .74, .7, .9], ['leek', .83, .7, .9], ['corn', .99, .92, 1.35], ['mush', .69, .76, .95], ['potato', .78, .84, 1.3], ['egg', .88, .9, 1.45], ['pea', .71, .9, 1.5], ['pea', .665, .84, 1.2], ['chili', .8, .99, 1.5], ['carrot', .92, 1.04, 1.7]];
  for (const [k, x, y, s] of row) { const b = Math.sin(t * 7 + x * 40); cx.save(); cx.translate(W * x, H * y - Math.abs(b) * 7); shadow(0, Math.abs(b) * 7, (FOES[k].r + 5) * s, .25); cx.scale(-s, s * (1 - b * .03)); cx.rotate(b * .05); if (s > 1.2) ART[k](cx); else put(cx, k); cx.restore(); }
  const kick = Math.max(0, Math.sin(t * 13)) * 4, bx = W * .5, by = H * .93; shadow(bx, by, 44, .28); cx.save(); cx.translate(bx, by); cx.scale(2.75, 2.75); drawBunny(cx, {t, move: false, ang: -.12, gun: 'mini', kick}); cx.restore();
  for (let i = 0; i < 4; i++) { const k = (t * 2.2 + i / 4) % 1, x = bx + 140 + k * W * .3; cx.globalAlpha = 1 - k; cx.lineCap = 'round'; cx.lineWidth = 9; cx.strokeStyle = INK; cx.beginPath(); cx.moveTo(x, by - 58 - k * 30); cx.lineTo(x + 24, by - 61 - k * 30); cx.stroke(); cx.lineWidth = 5; cx.strokeStyle = '#ffe14d'; cx.stroke(); } cx.globalAlpha = 1;
  if (Math.sin(t * 26) > 0) { cx.save(); cx.translate(bx + 142, by - 57); cx.rotate(-.12); cx.scale(2.2, 2.2); P(cx, 'M-6 0 L2 -9 L4 -3 L18 0 L4 3 L2 9Z', '#fff6c0', 1.4); cx.restore(); }
}

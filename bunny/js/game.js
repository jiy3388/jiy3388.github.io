'use strict';
const WW = 1700, WH = 1200, VH = 470, LASTWAVE = 8, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
const adiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
let G = null;            // 진행 중인 판
let mode = 'menu';       // menu | play | perk | pause | over
const IN = {mx: 0, my: 0, ax: 0, ay: 0, fire: false, manual: false, touch: false, keys: {}};

function newGame(mi) {
  const map = MAPS[mi];
  G = {mi, map, t: 0, wave: 0, waveT: 0, queue: [], clearT: 0, foes: [], bul: [], eb: [], par: [], txt: [], zones: [], loot: [], obs: [], patches: [], beams: [], rings: [], pals: [],
    kills: 0, coins: 0, score: 0, combo: 0, comboT: 0, shake: 0, stop: 0, banner: null, meteor: 5, taken: {}, gunLv: 1, gunXp: 0, endless: false, cam: {x: WW / 2, y: WH / 2}, over: 0};
  G.p = {x: WW / 2, y: WH / 2, vx: 0, vy: 0, r: 13, hp: 100, max: 100, ang: 0, t: 0, inv: 0, hurt: 0, dashT: 0, dashCd: 0, dx: 1, dy: 0, nades: 3, fever: 0, feverT: 0, shield: 0, shT: 0, slowT: 0, kick: 0, spin: 0,
    m: {dmg: 1, rate: 1, rl: 1, mag: 1, spd: 1, crit: .05, multi: 0, pierce: 0, bounce: 0, boom: 0, burn: 0, ice: 0, life: 0, dash: 1, shd: 0, pal: 0, nade: 1},
    slot: 0, guns: SAVE.load.map(id => ({id, ammo: GUN[id].mag, rl: 0, cd: 0})), sp: null};
  // 장애물: 서로 떨어뜨려 갇히는 틈이 없게
  const far = (x, y, d) => hyp(x - WW / 2, y - WH / 2) > 150 && G.obs.every(o => hyp(o.x - x, o.y - y) > d);
  for (let i = 0; i < 700 && G.obs.length < 27; i++) {
    const x = rnd(90, WW - 90), y = rnd(90, WH - 70); if (!far(x, y, 145)) continue;
    const bar = G.obs.length % 3 === 2, k = bar ? 'barrel' : pick(map.props);
    G.obs.push({x, y, k, r: bar ? 16 : k === 'cactus' ? 15 : 28, hp: bar ? 30 : 0, bar, flip: Math.random() < .5, f: 0});
  }
  if (map.patch) for (let i = 0; i < 200 && G.patches.length < (map.patch === 'ice' ? 8 : 6); i++) {
    const r = rnd(60, map.patch === 'ice' ? 135 : 95), x = rnd(130, WW - 130), y = rnd(130, WH - 130);
    if (hyp(x - WW / 2, y - WH / 2) > r + 100 && G.patches.every(q => hyp(q.x - x, q.y - y) > q.r + r + 40) && (map.patch !== 'lava' || G.obs.every(o => hyp(o.x - x, o.y - y) > r + 45))) G.patches.push({x, y, r, s: rnd(9)});
  }
  bakeGround(G);
  BGM.root = map.note; BGM.on = true; BGM.hot = false; BGM.step = 0;
  nextWave();
}

// ---------- 웨이브 ----------
function nextWave() {
  const w = ++G.wave, boss = w % LASTWAVE === 0; mode = 'play'; G.clearT = 0; G.queue = [];
  const pool = G.map.pool.filter(e => e[1] <= w), fresh = G.map.pool.filter(e => e[1] === w && w > 1);
  let budget = (boss ? 12 : 11) + w * (boss ? 1 : 6.5);
  fresh.forEach(e => { G.queue.push(e[0]); budget -= FOES[e[0]].cost; });
  while (budget > 0) { const t = pick(pool)[0]; const n = t === 'pea' ? 4 : 1; for (let i = 0; i < n; i++) G.queue.push(t); budget -= FOES[t].cost * n; }
  G.elite = w > 2 && !boss ? 1 + (w > 5) : 0;
  G.waveT = 1.6; G.spawnCd = 0; G.bossDue = boss;
  G.banner = {t: 2.2, a: boss ? '보스 출현' : `웨이브 ${w}`, b: boss ? FOES[G.map.boss].name : w === 1 ? G.map.gim : fresh.length ? `새로운 적: ${FOES[fresh[0][0]].name}` : '', boss};
  G.p.nades = Math.min(9, G.p.nades + (w > 1 ? 1 : 0));
  if (w % 3 === 0) { const a = rnd(TAU), x = clamp(G.p.x + Math.cos(a) * 190, 80, WW - 80), y = clamp(G.p.y + Math.sin(a) * 150, 80, WH - 80); G.loot.push({k: 'crate', x, y, t: 0, z: 400, life: 60}); }
  BGM.hot = boss; sfx(boss ? 'boss' : 'wave');
}
function freeSpot(min, max) {
  for (let i = 0; i < 40; i++) {
    const a = rnd(TAU), d = rnd(min, max), x = G.p.x + Math.cos(a) * d, y = G.p.y + Math.sin(a) * d;
    if (x > 50 && y > 60 && x < WW - 50 && y < WH - 40 && G.obs.every(o => hyp(o.x - x, o.y - y) > o.r + 30)) return {x, y};
  }
  return {x: clamp(WW - G.p.x, 60, WW - 60), y: clamp(WH - G.p.y, 60, WH - 60)};
}
function spawn(type, x, y, opt = {}) {
  const T = FOES[type], w = G.wave, hs = G.map.hard * (1 + (w - 1) * .11) * (w > LASTWAVE ? 1 + (w - LASTWAVE) * .12 : 1), el = opt.elite;
  const hp = T.hp * (T.boss ? 1 + (G.wave / LASTWAVE - 1) * .9 : hs) * (el ? 3.2 : 1);
  const e = {type, T, x, y, r: T.r * (el ? 1.35 : 1), hp, max: hp, sc: el ? 1.4 : 1, elite: el, dmg: T.dmg * (1 + (G.map.hard - 1) * .55), kx: 0, ky: 0, up: opt.now ? 0 : .8, st: 0, cd: rnd(1, 2.4), t: rnd(9), fl: 0, burn: 0, slow: 0, ice: 0, ang: 0, face: 1, dead: false, z: 0, pat: 0};
  if (T.boss) { e.up = 1.4; e.cd = 1.2; e.r = T.r; }
  SAVE.seen[type] = 1; G.foes.push(e); return e;
}

// ---------- 효과 ----------
function puff(x, y, n, col, sp = 160, sz = 4, life = .45, z = 14) {
  for (let i = 0; i < n && G.par.length < 260; i++) { const a = rnd(TAU), v = rnd(sp * .3, sp); G.par.push({x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(20, 130), r: rnd(sz * .5, sz), t: life * rnd(.6, 1.2), l: life, c: Array.isArray(col) ? pick(col) : col}); }
}
const say = (x, y, s, c, sz = 14) => { if (G.txt.length < 40) G.txt.push({x: x + rnd(-7, 7), y, s, c, sz, t: .7}); };
const shake = v => { if (SAVE.shake) G.shake = Math.min(14, Math.max(G.shake, v)); };
function boom(x, y, r, dmg, foe) {     // foe: 적이 일으킨 폭발이면 플레이어도 다친다
  sfx('bang'); shake(r / 14); G.rings.push({x, y, r, t: .3, l: .3, c: '#fff2b0', fill: 1});
  puff(x, y, 14, ['#ffd02e', '#ff7a1a', '#ff4a2a', '#5a3a4a'], r * 3, 9, .5);
  for (const e of G.foes) if (!e.dead && hyp(e.x - x, e.y - y) < r + e.r) hurt(e, dmg * (hyp(e.x - x, e.y - y) < r * .5 ? 1 : .7), Math.atan2(e.y - y, e.x - x), 320, {aoe: 1});
  for (const o of G.obs) if (o.bar && o.hp > 0 && hyp(o.x - x, o.y - y) < r + 16) { o.hp = 0; o.f = .15; }
  if (foe && hyp(G.p.x - x, G.p.y - y) < r + 6) ouch(foe);
}
function ouch(d, x, y) {
  const p = G.p; if (p.inv > 0 || p.dashT > 0 || G.over) return;
  if (p.shield) { p.shield = 0; p.shT = p.m.shd; p.inv = .7; say(p.x, p.y - 50, '막았다!', '#8fe9ff', 17); sfx('clang'); return; }
  p.hp -= d; p.inv = .55; p.hurt = .35; shake(6); sfx('ouch'); say(p.x, p.y - 50, '-' + Math.round(d), '#ff6a6a', 18);
  try { navigator.vibrate && navigator.vibrate(35); } catch (e) {}
  if (p.hp <= 0) { p.hp = 0; G.over = 1.3; G.won = false; puff(p.x, p.y, 26, ['#fff', '#ffb3c4', '#e8332a'], 260, 7, .9); sfx('lose'); BGM.on = false; }
}
function hurt(e, dmg, ang = 0, knock = 60, o = {}) {
  if (e.dead || e.up > .15 || e.under) return false;
  if (e.type === 'broc' && !o.aoe && Math.abs(adiff(ang + Math.PI, e.ang)) < 1.05) { e.block = .12; sfx('clang'); dmg *= .12; knock *= .3; }
  const m = G.p.m, crit = !o.dot && Math.random() < m.crit + (o.crit || 0); if (crit) dmg *= 2;
  e.hp -= dmg; e.fl = .07;
  const k = knock / (e.T.mass || 1) / e.sc; e.kx += Math.cos(ang) * k; e.ky += Math.sin(ang) * k;
  if (o.burn) e.burn = Math.max(e.burn, o.burn);
  if (o.ice && !e.T.boss) { e.ice += o.ice; e.slow = 1.6; if (e.ice > 5) { e.ice = 0; e.frz = 1.5; } } else if (o.ice) e.slow = .6;
  if (dmg >= 1 && (!o.dot || Math.random() < .3)) say(e.x, e.y - 34 * e.sc - (e.T.boss ? 50 : 0), Math.round(dmg) + (crit ? '!' : ''), crit ? '#ffd02e' : '#fff', crit ? 20 : 13);
  if (!o.dot) sfx('hit');
  if (e.hp <= 0) kill(e); return true;
}
function kill(e) {
  if (e.dead) return; e.dead = true; const p = G.p, T = e.T;
  G.kills++; G.combo++; G.comboT = 2.6; G.score += Math.round(10 * T.coin * (1 + G.combo * .05) * (e.elite ? 3 : 1));
  puff(e.x, e.y, T.boss ? 60 : 10, [T.col, T.col, '#fff'], T.boss ? 420 : 210, T.boss ? 12 : 6, T.boss ? 1.1 : .5); sfx('die');
  if (p.m.life) p.hp = Math.min(p.max, p.hp + p.m.life);
  if (!p.feverT) { p.fever += T.boss ? 30 : 2.2 + T.coin * .5; if (p.fever >= 100) { p.fever = 0; p.feverT = 6.5; G.banner = {t: 1.1, a: '피버!', b: '연사 속도 폭발'}; sfx('get'); } }
  const n = T.boss ? 26 : Math.ceil(T.coin * (e.elite ? 4 : 1) / 2), val = T.coin * (e.elite ? 4 : 1) * (1 + (G.map.hard - 1) * .6) / n;
  for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(30, T.boss ? 260 : 100); G.loot.push({k: 'coin', v: val, x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, z: 0, life: 16}); }
  if (Math.random() < (p.hp < p.max * .4 ? .09 : .035)) G.loot.push({k: 'heart', x: e.x, y: e.y, t: 0, z: 0, life: 15});
  if (e.elite && Math.random() < .2) G.loot.push({k: 'crate', x: clamp(e.x, 50, WW - 50), y: clamp(e.y, 50, WH - 50), t: 0, z: 0, life: 40});
  if (e.type === 'onion') for (const k of [-1, 1]) { const s = spawn('onionS', e.x + k * 12, e.y, {now: 1}); s.kx = k * 200; }
  if (e.type === 'chili') setTimeout2(.06, () => boom(e.x, e.y, 72, 60, e.st ? e.dmg : 0));
  if (e.type === 'mush') G.zones.push({k: 'poison', x: e.x, y: e.y, r: 42, d: .1, t: 2.2, dmg: 5});
  if (T.boss) { G.stop = .25; shake(14); G.foes.forEach(f => { if (!f.dead && f !== e) { f.hp = 0; kill(f); } }); G.queue = []; G.eb = []; G.zones = []; }
  else if (e.elite) G.stop = .06;
}
const setTimeout2 = (d, f) => (G.later = G.later || []).push({d, f});

// ---------- 플레이어 사격 ----------
const cur = () => G.p.slot === 2 && G.p.sp ? G.p.sp : G.p.guns[G.p.slot === 2 ? 0 : G.p.slot];
const magOf = s => s.sp ? s.top : Math.round(GUN[s.id].mag * G.p.m.mag);
function swap(to) {
  const p = G.p, n = p.sp ? 3 : 2; p.slot = to === undefined ? (p.slot + 1) % n : to; p.spin = 0; sfx('reload');
}
function reload() { const p = G.p, s = cur(), W = GUN[s.id]; if (!s.sp && s.rl <= 0 && s.ammo < magOf(s)) { s.rl = s.rlm = W.rl * p.m.rl; sfx('reload'); } }
const clearShot = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1; return !G.obs.some(o => { const k = clamp(((o.x - ax) * dx + (o.y - ay) * dy) / L2, 0, 1); return !o.bar && hyp(ax + dx * k - o.x, ay + dy * k - o.y) < o.r; }); };
function nearest(x, y, max = 560, los = true) {
  let b = null, bd = max; for (const e of G.foes) { if (e.dead || e.up > .15 || e.under) continue; let d = hyp(e.x - x, e.y - y) - e.r; if (los && d < bd && !clearShot(x, y, e.x, e.y)) d += 260; if (d < bd) { bd = d; b = e; } } return b;
}
function trigger(dt) {
  const p = G.p, s = cur(), W = GUN[s.id]; s.cd -= dt; if (s.cd < -.05) s.cd = -.05;
  for (const g of p.guns) if (g !== s && g.rl > 0) { g.rl -= dt; if (g.rl <= 0) g.ammo = magOf(g); }
  if (s.rl > 0) { s.rl -= dt; if (s.rl <= 0) { s.rl = 0; s.ammo = magOf(s); } }
  let fire = IN.fire, tgt = null;
  if (!IN.manual) { tgt = nearest(p.x, p.y, W.range ? W.range + 40 : 540); if (SAVE.auto && tgt) fire = true; }
  if (IN.manual) { p.ang = Math.atan2(IN.ay, IN.ax);
    if (IN.touch) { let bd = .24; for (const e of G.foes) { if (e.dead || e.up > .15 || e.under || hyp(e.x - p.x, e.y - p.y) > 520) continue; const a = Math.atan2(e.y - p.y, e.x - p.x), d = Math.abs(adiff(a, p.ang)); if (d < bd) { bd = d; tgt = e; } } if (tgt) p.ang = Math.atan2(tgt.y - p.y, tgt.x - p.x); } }
  else if (tgt) p.ang = Math.atan2(tgt.y - p.y, tgt.x - p.x);
  else if (hyp(p.vx, p.vy) > 30) p.ang = Math.atan2(p.vy, p.vx);
  if (p.brst) { p.brst.t -= dt; if (p.brst.t <= 0) { shot(W, s); p.brst.t = .055; if (--p.brst.n <= 0) p.brst = null; } }
  if (W.spin) p.spin = clamp(p.spin + (fire && s.rl <= 0 ? dt : -dt * 2), 0, W.spin);
  p.firing = fire && s.rl <= 0;
  if (!fire || s.rl > 0 || s.cd > 0 || p.dashT > 0) return;
  if (s.ammo <= 0) return reload();
  if (W.spin && p.spin < W.spin) return;
  s.cd += 1 / (W.rate * p.m.rate * (p.feverT > 0 ? 1.8 : 1)); s.ammo--;
  shot(W, s); if (W.burst) p.brst = {n: W.burst - 1, t: .055};
  if (s.ammo <= 0) { if (s.sp) { p.sp = null; p.slot = p.last || 0; p.brst = null; say(p.x, p.y - 56, '탄약 끝!', '#ffd02e', 16); } else reload(); }
}
function shot(W, s) {
  const p = G.p, m = p.m, lv = s.sp ? 3 : gunLv(W.id), dmg = W.dmg * m.dmg * (1 + (lv - 1) * .13), side = W.dual ? (s.alt = !s.alt) ? 5 : -5 : 0;
  const n = (W.n || 1) + m.multi * (W.n ? 2 : 1), gap = W.gap || .11, dd = !W.n && m.multi ? dmg * (1 - m.multi * .13) : dmg;
  const mx = p.x + Math.cos(p.ang) * 26 - Math.sin(p.ang) * side, my = p.y + Math.sin(p.ang) * 26 + Math.cos(p.ang) * side;
  p.kick = 5; shake(W.shake || .8); sfx(W.snd); G.flash = {x: mx + Math.cos(p.ang) * 14, y: my + Math.sin(p.ang) * 14, t: .05, c: W.col, s: W.shake > 3 ? 1.6 : 1};
  if (W.shake > 3) { p.vx -= Math.cos(p.ang) * 90; p.vy -= Math.sin(p.ang) * 90; }
  const fx = {burn: Math.max(W.burn || 0, m.burn), ice: (W.ice || 0) + m.ice, crit: W.crit || 0};
  for (let i = 0; i < n; i++) {
    const a = p.ang + (i - (n - 1) / 2) * gap + rnd(-W.spread || 0, W.spread || 0);
    if (W.kind === 'zap') { zap(mx, my, a, W, dd, fx); continue; }
    if (W.kind === 'laser') {
      let L = W.range; for (const o of G.obs) { const u = (o.x - mx) * Math.cos(a) + (o.y - my) * Math.sin(a), v = Math.abs(-(o.x - mx) * Math.sin(a) + (o.y - my) * Math.cos(a)); if (u > 0 && v < o.r) { const h = u - Math.sqrt(o.r * o.r - v * v); if (h < L) { L = Math.max(0, h); if (o.bar) hitObs(o, dd); } } }
      for (const e of G.foes) { const u = (e.x - mx) * Math.cos(a) + (e.y - my) * Math.sin(a), v = Math.abs(-(e.x - mx) * Math.sin(a) + (e.y - my) * Math.cos(a)); if (u > -10 && u < L + e.r && v < e.r + 7) hurt(e, dd, a, 18, fx); }
      G.beams.push({x: mx, y: my, x2: mx + Math.cos(a) * L, y2: my + Math.sin(a) * L, t: .08, c: W.col}); puff(mx + Math.cos(a) * L, my + Math.sin(a) * L, 1, W.col, 90, 3, .25); continue;
    }
    const v = W.spd * rnd(.95, 1.05) * (W.kind === 'flame' ? rnd(.8, 1.2) : 1);
    G.bul.push({x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, k: W.kind, r: W.kind === 'saw' ? 13 : W.kind === 'flame' ? 9 : W.kind === 'hole' ? 13 : 4.5 * (W.big || 1), dmg: dd, t: 0, life: W.life, pierce: (W.pierce || 0) + m.pierce, bnc: (W.bounce || 0) + m.bounce, c: W.col, aoe: W.aoe, kn: W.knock || 60, fx, hit: []});
  }
}
function zap(x, y, a, W, dmg, fx) {
  const seen = []; let t = null, bd = W.range; for (const e of G.foes) { if (e.dead || e.up > .15 || e.under) continue; const d = hyp(e.x - x, e.y - y) - e.r; if (d < bd && Math.abs(adiff(Math.atan2(e.y - y, e.x - x), a)) < .45) { bd = d; t = e; } }
  if (!t) { G.beams.push({x, y, x2: x + Math.cos(a) * 130, y2: y + Math.sin(a) * 130, t: .1, c: W.col, zig: 1}); return; }
  for (let i = 0; i <= W.chain && t; i++) {
    G.beams.push({x, y, x2: t.x, y2: t.y, t: .14, c: W.col, zig: 1}); hurt(t, dmg * .87 ** i, Math.atan2(t.y - y, t.x - x), 50, {...fx, aoe: i > 0}); seen.push(t); x = t.x; y = t.y; t = null; let b = 170;
    for (const e of G.foes) { if (e.dead || e.up > .15 || e.under || seen.includes(e)) continue; const d = hyp(e.x - x, e.y - y); if (d < b) { b = d; t = e; } }
  }
}
function hitObs(o, d) { o.f = .08; if (o.bar && o.hp > 0) { o.hp -= d; } }
function throwNade() {
  const p = G.p; if (p.nades < 1 || G.over) return; p.nades--; const t = nearest(p.x, p.y, 330, false), a = IN.manual ? p.ang : t ? Math.atan2(t.y - p.y, t.x - p.x) : p.ang, d = t && !IN.manual ? hyp(t.x - p.x, t.y - p.y) : 210;
  G.bul.push({x: p.x, y: p.y, vx: Math.cos(a) * d / .55, vy: Math.sin(a) * d / .55, a, k: 'toss', r: 8, dmg: 150 * p.m.nade, t: 0, life: .55, pierce: 0, bnc: 0, c: '#5b8a3c', aoe: 125, kn: 0, fx: {}, hit: []}); sfx('roll');
}
function dash() {
  const p = G.p; if (p.dashCd > 0 || p.dashT > 0 || G.over) return; let x = IN.mx, y = IN.my; const l = hyp(x, y);
  if (l < .1) { x = Math.cos(p.ang); y = Math.sin(p.ang); } else { x /= l; y /= l; } p.dx = x; p.dy = y; p.dashT = .26; p.dashCd = 2.2 * p.m.dash; p.dashM = p.dashCd; sfx('roll'); puff(p.x, p.y, 7, '#fff', 110, 6, .35, 2);
}

// ---------- 적 탄/패턴 ----------
const ebul = (x, y, a, v, dmg, r = 6, o = {}) => { if (G.eb.length < 260) G.eb.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, dmg, t: 0, life: 4.5, ...o}); };
const BOSSPAT = {
  slam: {len: 1.9, on(e) { e.sx = e.x; e.sy = e.y; e.tx = clamp(G.p.x + G.p.vx * .3, 80, WW - 80); e.ty = clamp(G.p.y + G.p.vy * .3, 90, WH - 60); G.zones.push({k: 'blast', x: e.tx, y: e.ty, r: 105, d: 1.15, t: 0, dmg: e.dmg, quiet: 1}); },
    up(e, t) { const k = clamp((t - .35) / .8, 0, 1); e.x = e.sx + (e.tx - e.sx) * k; e.y = e.sy + (e.ty - e.sy) * k; e.z = Math.sin(k * Math.PI) * 170; if (k >= 1 && !e.hitG) { e.hitG = 1; const n = e.rage ? 20 : 14; for (let i = 0; i < n; i++) ebul(e.x, e.y, i / n * TAU, 150, e.dmg * .5, 7); } }, off(e) { e.hitG = 0; e.z = 0; }},
  spiral: {len: 3, up(e, t, dt) { e.pc = (e.pc || 0) - dt; if (t > .4 && e.pc <= 0) { e.pc = e.rage ? .085 : .12; const arms = e.type === 'bCabb' ? 4 : 3; for (let i = 0; i < arms; i++) ebul(e.x, e.y, t * 2.1 * (e.pat % 2 ? 1 : -1) + i / arms * TAU, 165, e.dmg * .45, 6); } }},
  ring: {len: 2.4, on(e) { e.k = 0; }, up(e, t) { if (t > .45 + e.k * .55 && e.k < (e.rage ? 4 : 3)) { const n = 18; for (let i = 0; i < n; i++) ebul(e.x, e.y, (i + (e.k % 2) * .5) / n * TAU, 175, e.dmg * .5, 6); e.k++; sfx('shot'); shake(3); } }},
  fan: {len: 2.6, on(e) { e.k = 0; }, up(e, t) { if (t > .4 + e.k * .4 && e.k < 5) { const a = Math.atan2(G.p.y - e.y, G.p.x - e.x); for (let i = -3; i <= 3; i++) ebul(e.x, e.y, a + i * .16, 215, e.dmg * .5, 7); e.k++; sfx('ice'); } }},
  rain: {len: 2.6, on(e) { const n = e.rage ? 13 : 9; for (let i = 0; i < n; i++) { const near = i < 3; G.zones.push({k: 'blast', x: clamp(G.p.x + rnd(-1, 1) * (near ? 60 : 280), 40, WW - 40), y: clamp(G.p.y + rnd(-1, 1) * (near ? 60 : 210), 40, WH - 40), r: 58, d: .9 + i * .13, t: 0, dmg: e.dmg * .8, drop: 1}); } }, up() {}},
  frost: {len: 2.2, on(e) { for (let i = 0; i < (e.rage ? 10 : 7); i++) G.zones.push({k: 'ice', x: clamp(G.p.x + (i ? rnd(-240, 240) : 0), 40, WW - 40), y: clamp(G.p.y + (i ? rnd(-180, 180) : 0), 40, WH - 40), r: 66, d: 1 + i * .08, t: 3, dmg: 9}); }, up() {}},
  charge: {len: 3.1, on(e) { e.k = -1; }, up(e, t, dt) { const c = Math.floor(t / 1), f = t - c; if (c > 2) return; if (e.k !== c) { e.k = c; } if (f < .5) { e.aim = Math.atan2(G.p.y - e.y, G.p.x - e.x); e.warn = 1; } else { e.warn = 0; const v = e.rage ? 620 : 530; e.x += Math.cos(e.aim) * v * dt; e.y += Math.sin(e.aim) * v * dt; if (e.type === 'bDrag' && Math.random() < .25) G.zones.push({k: 'fire', x: e.x, y: e.y, r: 34, d: .15, t: 2.2, dmg: 8}); puff(e.x, e.y, 1, '#fff', 60, 8, .4, 2); } }, off(e) { e.warn = 0; }},
  breath: {len: 2.8, on(e) { e.aim = Math.atan2(G.p.y - e.y, G.p.x - e.x); }, up(e, t, dt) { e.aim += clamp(adiff(Math.atan2(G.p.y - e.y, G.p.x - e.x), e.aim), -1, 1) * dt * 1.25; e.warn = t < .7; e.pc = (e.pc || 0) - dt; if (t > .7 && e.pc <= 0) { e.pc = .05; ebul(e.x + Math.cos(e.aim) * 30, e.y + Math.sin(e.aim) * 30, e.aim + rnd(-.2, .2), rnd(260, 340), e.dmg * .4, 9, {fire: 1, life: 1.3}); sfx('fire'); } }, off(e) { e.warn = 0; }},
  summon: {len: 1.6, on(e) { const n = e.T.kids === 'pea' ? 7 : 3; for (let i = 0; i < n; i++) { const s = freeSpot(160, 320); spawn(e.T.kids, s.x, s.y); } sfx('hole'); }, up() {}},
};
function bossAI(e, dt, d, nx, ny) {
  e.rage = e.hp < e.max * .5; if (e.rage && !e.said) { e.said = 1; G.banner = {t: 1.3, a: '분노!', b: '공격이 거세진다', boss: 1}; shake(9); sfx('boss'); }
  if (e.act) { e.at += dt; const A = BOSSPAT[e.act]; A.up(e, e.at, dt); if (e.at > A.len) { A.off && A.off(e); e.act = null; e.cd = e.rage ? .7 : 1.3; } return; }
  e.cd -= dt; const v = e.T.spd * (e.rage ? 1.35 : 1); if (d > 90) { e.x += nx * v * dt; e.y += ny * v * dt; }
  if (e.cd <= 0) { e.act = e.T.pats[e.pat++ % e.T.pats.length]; e.at = 0; const A = BOSSPAT[e.act]; A.on && A.on(e); }
}
function foeAI(e, dt) {
  const p = G.p, dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy) || 1, nx = dx / d, ny = dy / d; e.d = d;
  if (e.T.boss) return bossAI(e, dt, d, nx, ny);
  let v = e.T.spd * (e.slow > 0 ? .5 : 1) * (1 + G.wave * .012), mx = nx, my = ny; e.cd -= dt * (e.slow > 0 ? .6 : 1);
  const keep = (near, far) => { const s = Math.sin(e.t * .7 + e.r) > 0 ? 1 : -1; if (d < near) { mx = -nx; my = -ny; } else if (d < far) { mx = -ny * s * .6; my = nx * s * .6; } };
  switch (e.type) {
    case 'pea': case 'onionS': { const w = Math.sin(e.t * 6) * .7; mx = nx - ny * w; my = ny + nx * w; break; }
    case 'corn': keep(170, 290); if (e.st > 0) { e.st -= dt; v = 0; if (e.st <= 0) { const a = Math.atan2(dy, dx); for (let i = -1; i <= 1; i++) ebul(e.x, e.y, a + i * .2, 215, e.dmg, 6); sfx('pop'); e.cd = rnd(1.9, 2.8); } } else if (e.cd <= 0 && d < 430) e.st = .4; break;
    case 'chili': if (e.st > 0) { e.st -= dt; v *= .35; if (e.st <= 0) { e.st = 1; e.hp = 0; kill(e); } } else if (d < 58) { e.st = .5; sfx('fire'); } break;
    case 'mush': keep(150, 260); if (e.cd <= 0 && d < 420) { e.cd = rnd(3, 4.2); G.zones.push({k: 'poison', x: p.x + p.vx * .4, y: p.y + p.vy * .4, r: 58, d: .9, t: 3.2, dmg: 7}); sfx('thump'); } break;
    case 'egg': if (e.st === 1) { v = 0; e.tm -= dt; e.warn = 1; if (e.tm > .2) e.aim = Math.atan2(dy, dx); if (e.tm <= 0) { e.st = 2; e.tm = .48; e.warn = 0; sfx('roll'); } } else if (e.st === 2) { e.tm -= dt; mx = Math.cos(e.aim); my = Math.sin(e.aim); v = 600; puff(e.x, e.y, 1, '#fff', 40, 5, .3, 2); if (e.tm <= 0) { e.st = 0; e.cd = 1.7; } } else if (e.cd <= 0 && d < 270) { e.st = 1; e.tm = .75; } break;
    case 'garlic': { keep(230, 330); if (e.cd <= 0) { e.cd = 2.2; let n = 0; for (const f of G.foes) if (!f.dead && f !== e && !f.T.boss && f.hp < f.max && hyp(f.x - e.x, f.y - e.y) < 160) { f.hp = Math.min(f.max, f.hp + f.max * .18); n++; say(f.x, f.y - 40, '+', '#6fe07a', 20); } if (n) G.rings.push({x: e.x, y: e.y, r: 160, t: .5, l: .5, c: '#6fe07a'}); } break; }
    case 'leek': keep(250, 420); if (e.st > 0) { v = 0; e.st -= dt; if (e.st > .28) e.aim = Math.atan2(dy, dx); e.warn = e.st > .28 ? 1 : 2; if (e.st <= 0) { e.warn = 0; ebul(e.x, e.y, e.aim, 720, e.dmg, 6, {snipe: 1}); sfx('heavy'); e.cd = rnd(2.2, 3.2); } } else if (e.cd <= 0 && d < 520) e.st = 1.15; break;
    case 'broc': e.ang += clamp(adiff(Math.atan2(dy, dx), e.ang), -1, 1) * dt * 1.9; break;
    case 'radish': e.tm = (e.tm || 0) - dt; if (e.under) { v *= 1.35; if (Math.random() < .3) puff(e.x, e.y, 1, '#8a5a30', 50, 5, .35, 1); if (d < 34 || e.tm < 0) { if (!e.pop) e.pop = .45; } if (e.pop) { v = 0; e.pop -= dt; if (e.pop <= 0) { e.pop = 0; e.under = false; e.tm = 2.4; puff(e.x, e.y, 10, ['#8a5a30', '#c98f5e'], 200, 7, .5, 2); shake(3); sfx('thump'); if (d < 46) ouch(e.dmg * 1.2); for (let i = 0; i < 6; i++) ebul(e.x, e.y, i / 6 * TAU + rnd(.5), 150, e.dmg * .6, 5); } } } else { v *= .45; if (e.tm < 0) { e.under = true; e.tm = 3; } } break;
  }
  e.x += mx * v * dt; e.y += my * v * dt; if (Math.abs(dx) > 4) e.face = dx < 0 ? -1 : 1;
}

// ---------- 메인 갱신 ----------
function update(dt) {
  if (G.stop > 0) { G.stop -= dt; return; }
  const p = G.p, m = p.m; G.t += dt; p.t += dt;
  if (G.later) for (const l of G.later.splice(0)) (l.d -= dt) <= 0 ? l.f() : G.later.push(l);
  if (G.over) { G.over -= dt; if (G.over <= 0) { G.over = 0; mode = 'over'; endGame(G.won); return; } }
  // 상태 타이머
  for (const k of ['inv', 'hurt', 'dashCd', 'slowT', 'feverT']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
  p.kick *= .8; if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0;
  if (m.shd && !p.shield && (p.shT -= dt) <= 0) p.shield = 1;
  // 이동
  const alive = !(p.hp <= 0); let icy = false, mire = false;
  for (const q of G.patches) if (hyp(p.x - q.x, (p.y - q.y) * 1.25) < q.r) { if (G.map.patch === 'ice') icy = true; if (G.map.patch === 'mire') mire = true; if (G.map.patch === 'lava') { p.lav = (p.lav || 0) + dt; if (p.lav > .12) { ouch(9); p.lav = 0; } } }
  if (alive) {
    if (p.dashT > 0) { p.dashT -= dt; p.vx = p.dx * 560; p.vy = p.dy * 560; if (p.dashT <= 0) { p.vx *= .35; p.vy *= .35; } }
    else { const W = GUN[cur().id], sp = 178 * m.spd * (mire ? .55 : 1) * (p.slowT > 0 ? .5 : 1) * (p.feverT > 0 ? 1.15 : 1) * (W.slow && p.firing ? W.slow : 1), k = 1 - Math.exp(-dt * (icy ? 1.6 : 14)); p.vx += (IN.mx * sp * (icy ? 1.25 : 1) - p.vx) * k; p.vy += (IN.my * sp * (icy ? 1.25 : 1) - p.vy) * k; }
    p.x += p.vx * dt; p.y += p.vy * dt; trigger(dt);
  }
  solid(p, 12);
  // 등장
  if (G.waveT > 0) G.waveT -= dt;
  else {
    if (G.bossDue) { G.bossDue = false; const s = freeSpot(230, 300); G.boss = spawn(G.map.boss, s.x, s.y); }
    const live = G.foes.length; G.spawnCd -= dt;
    if (G.queue.length && G.spawnCd <= 0 && live < Math.min(26, 9 + G.wave * 2)) {
      const t = G.queue.splice(Math.random() * G.queue.length | 0, 1)[0], s = freeSpot(210, 430), el = G.elite > 0 && t !== 'pea' && Math.random() < .3; if (el) G.elite--;
      spawn(t, s.x, s.y, {elite: el}); if (t === 'pea') for (let i = 0; i < 3; i++) { const j = G.queue.indexOf('pea'); if (j < 0) break; G.queue.splice(j, 1); spawn('pea', s.x + rnd(-30, 30), s.y + rnd(-30, 30)); }
      G.spawnCd = Math.max(.16, .75 - G.wave * .06) * (G.boss ? 3 : 1);
    }
    if (!G.queue.length && !G.foes.length && alive && !G.over) { G.clearT += dt; G.loot.forEach(l => { if (l.k !== 'crate') l.pull = 1; }); if (G.clearT > (G.boss ? 2 : 1)) waveDone(); }
  }
  // 적
  for (const e of G.foes) {
    if (e.dead) continue; e.t += dt; if (e.fl > 0) e.fl -= dt; if (e.block > 0) e.block -= dt;
    if (e.up > 0) { e.up -= dt; if (e.up <= 0) puff(e.x, e.y, 6, ['#8a5a30', '#c98f5e'], 110, 5, .35, 2); continue; }
    if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) + dt; if (e.bt > .25) { e.bt = 0; hurt(e, 5 * m.dmg * (1 + G.wave * .08), 0, 0, {dot: 1, aoe: 1}); puff(e.x, e.y, 1, ['#ff7a1a', '#ffd02e'], 40, 5, .4, 20); if (e.dead) continue; } }
    if (e.slow > 0) e.slow -= dt; else e.ice = 0;
    if (e.frz > 0) { e.frz -= dt; e.d = hyp(p.x - e.x, p.y - e.y); } else foeAI(e, dt);
    if (e.dead) continue;
    e.x += e.kx * dt; e.y += e.ky * dt; const f = Math.exp(-dt * 9); e.kx *= f; e.ky *= f;
    if (!e.under && !(e.z > 20)) solid(e, e.T.boss ? 8 : e.r * .7, e.T.boss);
    e.x = clamp(e.x, 20, WW - 20); e.y = clamp(e.y, 30, WH - 10);
    if (alive && !e.under && !(e.z > 40) && !(e.frz > 0) && e.type !== 'chili' && hyp(p.x - e.x, p.y - e.y) < e.r + 9) { ouch(e.dmg); }
  }
  for (let i = 0; i < G.foes.length; i++) { const a = G.foes[i]; if (a.up > 0 || a.under || a.dead) continue; for (let j = i + 1; j < G.foes.length; j++) { const b = G.foes[j]; if (b.up > 0 || b.under || b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, R = (a.r + b.r) * .85, d2 = dx * dx + dy * dy; if (d2 < R * R && d2 > .01) { const d = Math.sqrt(d2), k = (R - d) / d * .25, ma = a.T.mass || 1, mb = b.T.mass || 1, q = 2 / (ma + mb); a.x -= dx * k * mb * q * .5; a.y -= dy * k * mb * q * .5; b.x += dx * k * ma * q * .5; b.y += dy * k * ma * q * .5; } } }
  G.foes = G.foes.filter(e => !e.dead); if (G.boss && G.boss.dead) { G.bossDone = 1; }
  bullets(dt); zones(dt); loot(dt); pals(dt);
  // 드럼통
  for (const o of G.obs) { if (o.f > 0) o.f -= dt; if (o.bar && o.hp <= 0 && !o.gone && o.f <= 0) { o.gone = true; boom(o.x, o.y, 110, 130 * G.map.hard, 16); } }
  G.obs = G.obs.filter(o => !o.gone);
  if (G.map.patch === 'lava' && !G.boss && (G.meteor -= dt) <= 0) { G.meteor = rnd(3, 5.5); G.zones.push({k: 'blast', x: clamp(p.x + rnd(-170, 170), 40, WW - 40), y: clamp(p.y + rnd(-130, 130), 40, WH - 40), r: 62, d: 1.25, t: 0, dmg: 16, drop: 1}); }
  // 입자
  for (const q of G.par) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 380 * dt; if (q.z < 0) { q.z = 0; q.vz *= -.4; } q.vx *= .95; q.vy *= .95; } G.par = G.par.filter(q => q.t > 0);
  for (const q of G.txt) { q.t -= dt; q.y -= 34 * dt; } G.txt = G.txt.filter(q => q.t > 0);
  for (const a of ['beams', 'rings']) { for (const q of G[a]) q.t -= dt; G[a] = G[a].filter(q => q.t > 0); }
  if (G.flash && (G.flash.t -= dt) <= 0) G.flash = null; if (G.banner && (G.banner.t -= dt) <= 0) G.banner = null;
  G.shake *= Math.exp(-dt * 9);
}
function solid(e, r, boss) {
  e.x = clamp(e.x, 22, WW - 22); e.y = clamp(e.y, 34, WH - 14); if (boss) return;
  for (const o of G.obs) { const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy), R = o.r + r; if (d < R) { const k = d || 1; e.x = o.x + (dx || 1) / k * R; e.y = o.y + dy / k * R; if (e !== G.p) { e.x -= dy / k * .9; e.y += dx / k * .9; } } }
}
function bullets(dt) {
  const p = G.p;
  for (const b of G.bul) {
    b.t += dt;
    if (b.k === 'saw') { if (b.t > .5) { if (!b.back) { b.back = 1; b.hit = []; } const a = Math.atan2(p.y - b.y, p.x - b.x), v = 560; b.vx += (Math.cos(a) * v - b.vx) * dt * 7; b.vy += (Math.sin(a) * v - b.vy) * dt * 7; if (hyp(p.x - b.x, p.y - b.y) < 22) b.dead = 1; } b.life = 2.2; }
    if (b.k === 'nade') { const f = Math.exp(-dt * 1.5); b.vx *= f; b.vy *= f; }
    if (b.k === 'hole') { if (b.t > .65) { b.vx = b.vy = 0; } if (b.t > .3) { b.tk = (b.tk || 0) - dt; const tick = b.tk <= 0; if (tick) b.tk = .3; for (const e of G.foes) { const dx = b.x - e.x, dy = b.y - e.y, d = hyp(dx, dy); if (d < b.aoe + e.r && !e.under && !(e.up > 0)) { if (!e.T.boss) { const f = 230 * dt / Math.max(d, 12); if (d > 10) { e.x += dx * f; e.y += dy * f; } } if (tick) hurt(e, b.dmg, 0, 0, {aoe: 1, ...b.fx}); } } } }
    if (b.k === 'rocket' && Math.random() < .7) puff(b.x, b.y, 1, ['#ddd', '#ffb03b'], 30, 5, .35);
    if (b.k === 'flame') { b.r += dt * 26; b.vx *= .97; b.vy *= .97; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    const blow = () => { b.dead = 1; boom(b.x, b.y, b.aoe, b.k === 'hole' ? b.dmg * 5 : b.dmg); };
    if (b.t > b.life) { b.dead = 1; if (b.aoe) blow(); continue; }
    if (b.k === 'toss' || b.k === 'hole') { b.x = clamp(b.x, 10, WW - 10); b.y = clamp(b.y, 10, WH - 10); continue; }
    if (b.x < 8 || b.x > WW - 8 || b.y < 8 || b.y > WH - 4) { if (b.k === 'saw') { b.t = Math.max(b.t, .5); } else if (b.bnc-- > 0 || b.k === 'nade') { if (b.x < 8 || b.x > WW - 8) b.vx *= -1; else b.vy *= -1; b.x = clamp(b.x, 9, WW - 9); b.y = clamp(b.y, 9, WH - 5); b.hit = []; } else if (b.aoe) { blow(); continue; } else { b.dead = 1; continue; } }
    if (b.k !== 'saw') for (const o of G.obs) { const dx = b.x - o.x, dy = b.y - o.y, d = hyp(dx, dy); if (d < o.r + 2 && !o.gone) {
      hitObs(o, b.dmg); if (b.k === 'rocket') { blow(); break; }
      if (b.bnc-- > 0 || b.k === 'nade') { const nx = dx / (d || 1), ny = dy / (d || 1), v = b.vx * nx + b.vy * ny; b.vx -= 2 * v * nx; b.vy -= 2 * v * ny; b.x = o.x + nx * (o.r + 3); b.y = o.y + ny * (o.r + 3); b.hit = []; } else { b.dead = 1; if (b.k === 'b') puff(b.x, b.y, 2, b.c, 90, 3, .2); } break; } }
    if (b.dead) continue;
    for (const e of G.foes) { if (e.dead || e.up > .15 || e.under || e.z > 60 || b.hit.includes(e)) continue; const dx = e.x - b.x, dy = e.y - b.y, R = e.r + b.r + 3; if (dx * dx + dy * dy < R * R) {
      if (b.aoe) { blow(); break; }
      const a = Math.atan2(b.vy, b.vx); hurt(e, b.dmg, a, b.k === 'flame' ? 12 : b.kn, {...b.fx, aoe: b.k === 'flame' || b.k === 'saw'}); if (b.k === 'b') puff(b.x, b.y, 2, [b.c, '#fff'], 110, 3, .2);
      if (p.m.boom && b.k !== 'flame' && Math.random() < p.m.boom) boom(b.x, b.y, 58, b.dmg * .8);
      b.hit.push(e); if (b.pierce-- <= 0) { b.dead = 1; break; } } }
  }
  G.bul = G.bul.filter(b => !b.dead);
  for (const b of G.eb) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.fire) b.r += dt * 9; if (b.t > b.life || b.x < 0 || b.y < 0 || b.x > WW || b.y > WH) b.dead = 1;
    if (!b.dead && hyp(b.x - p.x, b.y - p.y) < b.r + 9 && p.dashT <= 0 && p.hp > 0) { ouch(b.dmg); b.dead = 1; }
    if (!b.dead) for (const o of G.obs) if (hyp(b.x - o.x, b.y - o.y) < o.r) { b.dead = 1; if (o.bar) hitObs(o, 12); puff(b.x, b.y, 2, '#ff5a7a', 70, 3, .2); break; } }
  G.eb = G.eb.filter(b => !b.dead);
}
function zones(dt) {
  const p = G.p;
  for (const z of G.zones) {
    if (z.d > 0) { z.dm = z.dm || z.d; z.d -= dt; if (z.d <= 0 && z.k === 'blast') { boom(z.x, z.y, z.r, z.quiet ? 0 : 25, z.dmg); z.dead = 1; if (z.drop && G.map.patch === 'lava') G.zones.push({k: 'fire', x: z.x, y: z.y, r: 36, d: .05, t: 2.4, dmg: 8}); } else if (z.d <= 0 && z.k === 'ice') sfx('ice'); continue; }
    z.t -= dt; if (z.t <= 0) z.dead = 1;
    if (hyp(p.x - z.x, p.y - z.y) < z.r + 4 && p.hp > 0) { if (z.k === 'ice') p.slowT = .4; ouch(z.dmg); }
  }
  G.zones = G.zones.filter(z => !z.dead);
}
function loot(dt) {
  const p = G.p;
  for (const l of G.loot) {
    l.t += dt; if (l.z > 0) { l.z = Math.max(0, l.z - 520 * dt); if (!l.z) { shake(3); sfx('thump'); puff(l.x, l.y, 8, '#fff', 120, 6, .4, 2); } continue; }
    if (l.vx) { l.x += l.vx * dt; l.y += l.vy * dt; l.vx *= .9; l.vy *= .9; } l.x = clamp(l.x, 20, WW - 20); l.y = clamp(l.y, 30, WH - 15);
    const d = hyp(p.x - l.x, p.y - l.y); if (l.k !== 'crate' && l.t > .35 && (d < 105 || l.pull) && p.hp > 0) { const f = Math.min(1, dt * (l.pull ? 7 : 11)); l.x += (p.x - l.x) * f; l.y += (p.y - l.y) * f; }
    if (d < (l.k === 'crate' ? 32 : 20) && l.t > .2 && p.hp > 0) { l.dead = 1;
      if (l.k === 'coin') { G.coins += l.v; sfx('coin'); gunXp(l.v); }
      if (l.k === 'heart') { p.hp = Math.min(p.max, p.hp + 22); say(p.x, p.y - 50, '+22', '#6fe07a', 18); sfx('get'); }
      if (l.k === 'crate') { const had = SAVE.load.concat(p.sp ? p.sp.id : []), W = pick(GUNS.filter(g => g.price >= 400 && !had.includes(g.id))), n = Math.round(Math.max(W.mag * 1.8, W.rate * 9)); if (p.slot < 2) p.last = p.slot; p.sp = {id: W.id, sp: 1, ammo: n, top: n, rl: 0, cd: 0}; p.slot = 2; p.spin = 0; p.brst = null; G.banner = {t: 1.5, a: W.name, b: '특수 무기 획득'}; sfx('get'); } }
    if (l.t > l.life) l.dead = 1;
  }
  G.loot = G.loot.filter(l => !l.dead);
}
// 판 안에서 모은 코인만큼 총이 저절로 강해진다 (코인은 줄지 않는다)
const GUNMAX = 10, gunNeed = () => 40 + G.gunLv * 25;
function gunXp(v) {
  if (G.gunLv >= GUNMAX) return; G.gunXp += v; if (G.gunXp < gunNeed()) return;
  G.gunXp -= gunNeed(); G.gunLv++; const p = G.p, m = p.m, extra = G.gunLv % 3 === 1; m.dmg *= 1.1; m.rate *= 1.04; if (extra) m.multi++;
  for (const g of p.guns) { g.ammo = magOf(g); g.rl = 0; }
  G.banner = {t: 1.5, a: `총 레벨 ${G.gunLv}!`, b: extra ? '위력과 연사 증가, 탄 +1발' : '위력과 연사 증가'};
  G.rings.push({x: p.x, y: p.y, r: 90, t: .5, l: .5, c: '#ffd02e'}); puff(p.x, p.y, 16, ['#ffd02e', '#fff09a'], 220, 6, .6); sfx('get');
}
function pals(dt) {
  const p = G.p; while (G.pals.length < p.m.pal) G.pals.push({x: p.x, y: p.y, cd: rnd(), ang: 0, t: 0});
  G.pals.forEach((q, i) => { const a = G.t * 1.1 + i / G.pals.length * TAU, tx = p.x + Math.cos(a) * 46, ty = p.y + Math.sin(a) * 34, f = 1 - Math.exp(-dt * 6); q.x += (tx - q.x) * f; q.y += (ty - q.y) * f; q.t += dt; q.cd -= dt;
    const e = nearest(q.x, q.y, 330); if (e) { q.ang = Math.atan2(e.y - q.y, e.x - q.x); if (q.cd <= 0) { q.cd = .55; G.bul.push({x: q.x, y: q.y, vx: Math.cos(q.ang) * 600, vy: Math.sin(q.ang) * 600, a: q.ang, k: 'b', r: 4, dmg: 13 * p.m.dmg, t: 0, life: .7, pierce: 0, bnc: 0, c: '#ffb3c4', kn: 40, fx: {}, hit: []}); } } });
}
function waveDone() {
  G.clearT = 0; if (G.boss) { G.boss = null; if (!G.endless) { G.won = true; mode = 'over'; BGM.on = false; endGame(true); return; } BGM.hot = false; }
  G.p.hp = Math.min(G.p.max, G.p.hp + 12); mode = 'perk'; showPerks();
}

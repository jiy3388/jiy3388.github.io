'use strict';
const $ = s => document.querySelector(s), stage = $('#stage');
let scr = 'home', gsel = SAVE.load[0], fsel = 'pea', armFrom = 'home';

// ---------- 화면 맞춤: 세로로 들고 있어도 가로로 돌려서 보여 준다 ----------
function fit() {
  const w = innerWidth, h = innerHeight, coarse = matchMedia('(pointer:coarse)').matches; ROT = coarse && h > w;
  const W = ROT ? h : w, H = ROT ? w : h; LH = Math.max(400, 700 * H / W); SC = H / LH; LW = W / SC;
  stage.style.width = LW + 'px'; stage.style.height = LH + 'px'; stage.style.transform = ROT ? `translate(${w}px,0) rotate(90deg) scale(${SC})` : `scale(${SC})`;
  const c = getComputedStyle($('#probe')), v = k => (parseFloat(c['padding' + k]) || 0) / SC, S = {t: v('Top'), r: v('Right'), b: v('Bottom'), l: v('Left')};
  INS = ROT ? {l: S.t, r: S.b, t: S.r, b: S.l} : S; for (const k of 'lrb') stage.style.setProperty('--p' + k, INS[k] + 'px');
  let d = Math.min(devicePixelRatio || 1, 2) * SC; const cap = Math.sqrt(2.1e6 / (LW * LH)); d = Math.min(d, cap); PX = d; cv.width = Math.round(LW * d); cv.height = Math.round(LH * d); layoutHud();
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));
const loc = e => ROT ? {x: e.clientY / SC, y: (innerWidth - e.clientX) / SC} : {x: e.clientX / SC, y: e.clientY / SC};
function wide() { // 전체 화면과 가로 고정 (되는 기기에서만)
  if (!matchMedia('(pointer:coarse)').matches) return; const d = document.documentElement;
  try { const r = document.fullscreenElement ? Promise.resolve() : d.requestFullscreen && d.requestFullscreen({navigationUI: 'hide'}); r && r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {}
}

// ---------- 입력 ----------
const inB = (n, q, k = 8) => hyp(q.x - BTN[n].x, q.y - BTN[n].y) < BTN[n].r + k;
cv.addEventListener('pointerdown', e => {
  if (mode !== 'play') return; e.preventDefault(); const q = loc(e); audioOn(); IN.touch = e.pointerType !== 'mouse';
  if (inB('pause', q)) return pause(); if (inB('swap', q, 12)) return swap();
  if (inB('dash', q)) return dash(); if (inB('nade', q)) return throwNade();
  if (!IN.touch) { if (e.button === 2) return throwNade(); mouse(q); IN.fire = true; return; }
  const k = q.x < LW * .45 ? 'l' : 'r'; if (STK[k]) return; STK[k] = {id: e.pointerId, x: q.x, y: q.y, dx: 0, dy: 0}; try { cv.setPointerCapture(e.pointerId); } catch (x) {} sticks();
});
cv.addEventListener('pointermove', e => { const q = loc(e); if (e.pointerType === 'mouse') { if (mode === 'play') { IN.touch = false; mouse(q); } return; } for (const k of 'lr') { const s = STK[k]; if (s && s.id === e.pointerId) { let dx = (q.x - s.x) / 46, dy = (q.y - s.y) / 46; const l = hyp(dx, dy); if (l > 1) { if (k === 'l' && l > 1.5) { s.x += dx / l * (l - 1.5) * 46; s.y += dy / l * (l - 1.5) * 46; } dx /= l; dy /= l; } s.dx = dx; s.dy = dy; sticks(); } } });
const up = e => { if (e.pointerType === 'mouse') { IN.fire = false; return; } for (const k of 'lr') if (STK[k] && STK[k].id === e.pointerId) STK[k] = null; sticks(); };
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
function sticks() { const l = STK.l, r = STK.r, m = l ? hyp(l.dx, l.dy) : 0; IN.mx = m > .16 ? l.dx : 0; IN.my = m > .16 ? l.dy : 0; if (m > .16 && m < .75) { IN.mx *= .75 / m; IN.my *= .75 / m; } IN.fire = !!r; IN.manual = !!r && hyp(r.dx, r.dy) > .3; if (IN.manual) { IN.ax = r.dx; IN.ay = r.dy; } }
let mq = null; function mouse(q) { mq = q; }
function desk() { if (IN.touch) return; const k = IN.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), l = hyp(x, y) || 1; IN.mx = x / l; IN.my = y / l;
  if (mq) { const z = LH / VH; IN.ax = mq.x / z + G.cam.x - LW / z / 2 - G.p.x; IN.ay = mq.y / z + G.cam.y - VH / 2 - (G.p.y - 14); IN.manual = !SAVE.auto || IN.fire; } }
addEventListener('keydown', e => { if (e.repeat) return; IN.keys[e.code] = 1; if (mode === 'play') { if (e.code.startsWith('Arrow') || 'KeyWKeyAKeySKeyDSpace'.includes(e.code)) { IN.touch = false; e.preventDefault(); } if (e.code === 'Space') dash(); if (e.code === 'KeyG') throwNade(); if (e.code === 'KeyQ') swap(); if (e.code === 'KeyR') reload(); if (e.code === 'Escape') pause(); } else if (mode === 'pause' && e.code === 'Escape') resume(); });
addEventListener('keyup', e => { IN.keys[e.code] = 0; });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), {passive: false}); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('blur', () => { IN.keys = {}; pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); AC && AC.suspend(); } else AC && AC.resume().catch(() => {}); });

// ---------- 화면 전환 ----------
function show(id) { scr = id; document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); STK.l = STK.r = null; sticks(); document.querySelectorAll('.coin').forEach(c => c.textContent = `코인 ${SAVE.coin}`); if (id === 'maps') maps(); if (id === 'arm') guns(); if (id === 'dex') foes(); if (id === 'set') opts(); }
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; audioOn(); sfx('ui'); if (b.dataset.go) { if (b.dataset.go === 'arm') armFrom = scr; if (b.dataset.go === 'maps') wide(); show(b.dataset.go); } });
$('#armback').onclick = () => show(armFrom);
const el = (tag, html = '', cls = '') => { const n = document.createElement(tag); n.innerHTML = html; n.className = cls; return n; };
function thumb(m) { const c = document.createElement('canvas'), W = 220, H = 170; c.width = W * 2; c.height = H * 2; const g = c.getContext('2d'); g.scale(2, 2); g.save(); g.translate(0, -10); paintGround(g, m, m.patch ? [{x: 46, y: 130, r: 42, s: 2}, {x: 196, y: 52, r: 34, s: 5}] : [], W, H + 20, 0); g.restore(); g.save(); g.translate(36, 74); g.scale(.8, .8); ART[m.props[0]](g); g.restore(); g.save(); g.translate(192, 152); g.scale(.75, .75); ART[m.props[1]](g); g.restore(); g.save(); g.translate(W / 2, 152); g.globalAlpha = .25; E(g, 0, 0, 52, 14, INK, 0); g.globalAlpha = 1; ART[m.boss](g); g.restore(); return c; }
const thumbs = {};
function maps() {
  const L = $('#maplist'); L.replaceChildren(...MAPS.map((m, i) => { const b = el('button'); b.append(thumbs[m.id] = thumbs[m.id] || thumb(m), el('div', `<b>${m.name}</b><small>${m.gim}</small><em>${m.lv}${SAVE.best[m.id] ? ` · 최고 ${SAVE.best[m.id]}점` : ''}${SAVE.clear[m.id] ? ' · 클리어' : ''}</em>`)); b.onclick = () => { show(''); newGame(i); G.cam.x = G.p.x; G.cam.y = G.p.y; }; return b; }));
  $('#load').replaceChildren(...SAVE.load.map(id => { const s = el('span'); s.append(icon('gun', id, 64, 36), GUN[id].name); return s; }));
}
function guns() {
  $('#guns').replaceChildren(...GUNS.map(w => { const own = SAVE.own.includes(w.id), k = SAVE.load.indexOf(w.id), b = el('button', '', (own ? '' : 'no ') + (gsel === w.id ? 'sel' : '')); b.append(icon('gun', w.id, 76, 44), w.name); if (k >= 0) b.append(el('i', k + 1 + '번')); b.onclick = () => { gsel = w.id; guns(); }; return b; }));
  const w = GUN[gsel], own = SAVE.own.includes(w.id), lv = gunLv(w.id), up = 1 + (lv - 1) * .13, pow = w.dmg * (w.n || 1) * (w.burst || 1), box = $('#gun'), bar = (n, v) => `<div class="bar">${n}<u style="--v:${clamp(v * 100, 4, 100)}%"></u></div>`;
  box.replaceChildren(icon('gun', w.id, 160, 66), el('h3', `${w.name}${own ? ` <small>레벨 ${lv}</small>` : ''}`), el('p', w.desc), el('div', bar('위력', Math.sqrt(pow * up / 230)) + bar('연사', Math.sqrt(w.rate / 22)) + bar('사거리', w.kind === 'saw' ? .5 : w.kind === 'hole' ? .35 : (w.range || w.spd * w.life) / 900) + bar('탄창', Math.sqrt(w.mag / 120))));
  const r = el('div', '', 'row'), btn = (t, f, cls = '', dis = false) => { const b = el('button', t, cls); b.disabled = dis; b.onclick = f; r.append(b); };
  if (!own) btn(`${w.price}코인에 사기`, () => { SAVE.coin -= w.price; SAVE.own.push(w.id); save(); sfx('get'); show('arm'); }, 'go', SAVE.coin < w.price);
  else { const c = 150 * lv; [0, 1].forEach(k => btn(SAVE.load[k] === w.id ? `${k + 1}번 장착됨` : `${k + 1}번에`, () => { const o = SAVE.load.indexOf(w.id); if (o >= 0) SAVE.load[o] = SAVE.load[k]; SAVE.load[k] = w.id; save(); guns(); }, '', SAVE.load[k] === w.id)); if (lv < 5) btn(`강화 ${c}`, () => { SAVE.coin -= c; SAVE.lv[w.id] = lv + 1; save(); sfx('get'); show('arm'); }, 'go', SAVE.coin < c); }
  box.append(r);
}
function foes() {
  const ids = Object.keys(FOES).filter(k => !FOES[k].hide); $('#foes').replaceChildren(...ids.map(k => { const b = el('button', '', fsel === k ? 'sel' : ''); b.append(icon('foe', k, 62, 74)); b.setAttribute('aria-label', FOES[k].name); b.onclick = () => { fsel = k; foes(); }; return b; }));
  const T = FOES[fsel]; $('#foe').replaceChildren(icon('foe', fsel, 180, 130), el('h3', T.name), el('p', T.desc), el('p', '나오는 곳: ' + MAPS.filter(m => m.boss === fsel || m.pool.some(e => e[0] === fsel)).map(m => m.name).join(', ')));
}
function opts() { $('#opts').replaceChildren(...[['sfx', '효과음'], ['bgm', '배경음악'], ['auto', '자동 사격'], ['shake', '화면 흔들림']].map(([k, n]) => { const b = el('button', `${n}<b>${SAVE[k] ? '켜짐' : '꺼짐'}</b>`, SAVE[k] ? 'y' : ''); b.setAttribute('aria-pressed', !!SAVE[k]); b.onclick = () => { SAVE[k] = !SAVE[k]; save(); opts(); }; return b; })); }

// ---------- 판 진행 ----------
function pause() { if (mode !== 'play' || G.over) return; mode = 'pause'; IN.fire = false; BGM.on = false; const t = Object.entries(G.taken); $('#mine').textContent = t.length ? '강화: ' + t.map(([k, n]) => PERKS.find(p => p.id === k).name + (n > 1 ? ` ${n}단계` : '')).join(', ') : '아직 얻은 강화가 없어요'; show('pause'); }
function resume() { show(''); mode = 'play'; BGM.on = true; }
$('#resume').onclick = resume; $('#quit').onclick = () => { bank(); home(); };
function home() { G = null; mode = 'menu'; BGM.on = false; show('home'); }
function bank(x = 0) { const id = G.map.id, c = Math.floor(G.coins) + x; SAVE.coin += c; G.coins = 0; const nb = G.score > (SAVE.best[id] || 0); if (nb) SAVE.best[id] = G.score; save(); return {c, nb}; }
function showPerks() {
  const pool = PERKS.filter(p => !p.max || (G.taken[p.id] || 0) < p.max), three = []; while (three.length < 3) { const q = pick(pool); if (!three.includes(q)) three.push(q); }
  const at = performance.now();  // 전투 중 연타로 잘못 고르는 것 방지
  $('#perks').replaceChildren(...three.map(q => { const n = G.taken[q.id] || 0, b = el('button', `<strong>${q.big}</strong><b>${q.name}</b><small>${q.desc}</small>${n ? `<small>${n}단계 보유</small>` : ''}`); b.style.setProperty('--c', q.c); b.onclick = () => { if (performance.now() - at < 350 || mode !== 'perk') return; G.taken[q.id] = n + 1; q.f(G.p.m, G.p); for (const g of G.p.guns) { g.ammo = magOf(g); g.rl = 0; } sfx('get'); show(''); nextWave(); }; return b; })); show('perk');
}
function endGame(won) {
  if (won) { SAVE.clear[G.map.id] = 1; sfx('win'); } const bonus = won ? Math.round(300 * G.map.hard) : 0, kills = G.kills, score = G.score, w = G.wave, r = bank(bonus), i = G.mi;
  $('#ovt').textContent = won ? `${G.map.name} 클리어!` : '작전 실패'; $('#ovs').innerHTML = [[r.nb ? '새 최고 점수' : '점수', score], ['웨이브', w], ['처치', kills], [won ? '코인 (보너스 포함)' : '코인', '+' + r.c]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
  const box = $('#ovb'), btn = (t, f, c = '') => { const b = el('button', t, c); b.onclick = f; box.append(b); }; box.replaceChildren();
  if (won) btn('무한 모드로 계속', () => { G.endless = true; G.p.hp = G.p.max; BGM.on = true; BGM.hot = false; mode = 'perk'; showPerks(); }, 'go'); else btn('다시 도전', () => { show(''); newGame(i); G.cam.x = G.p.x; G.cam.y = G.p.y; }, 'go');
  btn('무기고', () => { home(); armFrom = 'maps'; show('arm'); }); btn('맵 고르기', () => { home(); show('maps'); }); show('over');
}

// ---------- 반복 ----------
let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.034, (t - last) / 1000 || 0); last = t; clock += dt;
  if (mode === 'menu') { if (scr === 'home') drawMenu(clock); return; }
  if (mode === 'play') { desk(); update(dt); } if (G) drawGame(mode === 'play' ? dt : 0);
}
fit(); requestAnimationFrame(frame);

// 급식실 대소동 화면과 진행. 규칙은 core.js, 그림은 art.js, 접속은 net.js
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id),
    { Game, Bot, DAYS, FRONT, LIMIT, LEVEL, BAND, AMOUNT } = Core,
    A = Art,
    F = A.FOOD,
    INK = A.INK,
    COL = ['#2f7cf6', '#ff8a1f'],
    SHOW = (e, on) => (e.hidden = !on),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    font = (c, s, col = INK, al = 'center') => { c.font = `${s}px 'Do Hyeon','Malgun Gothic',sans-serif`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; };
  // 받침이 있으면 앞의 것, 없으면 뒤의 것
  const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
  const YELL = ['', '빨리!', '최고!', '미안!'];

  let save = { star: {}, best: 0 };
  try { save = { ...save, ...JSON.parse(localStorage.getItem('geupsik.v1') || '{}') }; } catch {}
  const keep = () => { try { localStorage.setItem('geupsik.v1', JSON.stringify(save)); } catch {} };

  let mode = 'demo', // demo solo local net
    G = null, me = 0, mine = [0], bots = [], flip = 0, panels = [], net = null, now = 0, last = 0,
    folk = [], fx = [], conf = [], cutX = null, comboT = -9, waitCard = false, quitAt = 0;

  // ---- 캔버스 ----
  function fit(cv) {
    const r = Math.min(devicePixelRatio || 1, 2.5), w = cv.clientWidth, h = cv.clientHeight, W = Math.round(w * r), H = Math.round(h * r);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0);
    return [c, w, h];
  }

  // ---- 급식실 풍경 ---- 아래 가운데가 (0, 0), 위로 갈수록 멀다
  const spot = (k) => k < 4 ? { x: -135 + k * 90, y: -92, s: 1 } : k < 8 ? { x: 92 - (k - 4) * 86, y: -156, s: 0.74 } : { x: -124 + (k - 8) * 74, y: -203, s: 0.56 };
  const DOOR = { x: 142, y: -213, s: 0.5 };
  const HELLO = { small: ['조금만 주세요', '배가 덜 고파요'], big: ['고봉밥이요!', '팍팍 주세요!'], pe: ['체육은 밥심!'], head: ['수고가 많아요'], home: ['맛있겠다!'], kid: ['배고파요!', '맛있겠다!', '오늘 뭐예요?', '냄새 좋다!', '안녕하세요!'] };
  const BYE = { good: ['잘 먹겠습니다!', '최고예요!', '우와, 딱 좋아!', '감사합니다!'], mid: ['잘 먹을게요', '음, 괜찮아요'], low: ['에계…', '이게 아닌데…', '너무해요…'] };
  const pick = (a, n) => a[Math.abs(n) % a.length];

  let bg = null, bgKey = '';
  function backdrop(w, h, s, day) {
    const key = [w, h, s, day, mode === 'demo'].join();
    if (key === bgKey) return bg;
    bgKey = key;
    bg = document.createElement('canvas');
    const r = Math.min(devicePixelRatio || 1, 2.5);
    bg.width = w * r; bg.height = h * r;
    const c = bg.getContext('2d');
    c.scale(r, r); c.translate(w / 2, h); c.scale(s, s);
    const X = w / 2 / s, T = -h / s, fl = -212;
    // 벽과 타일
    c.fillStyle = '#bfeee0'; c.fillRect(-X, T, X * 2, fl - T);
    c.strokeStyle = '#a4ddcc'; c.lineWidth = 1.6; c.beginPath();
    for (let y = fl; y > T; y -= 22) { c.moveTo(-X, y); c.lineTo(X, y); }
    for (let x = Math.floor(-X / 22) * 22; x < X; x += 22) { c.moveTo(x, fl); c.lineTo(x, T); }
    c.stroke();
    // 창문과 현수막
    if (-T > 320) for (let x = -Math.floor(X / 130) * 130 - 65; x < X; x += 130) {
      if (Math.abs(x - 142) < 60) continue;
      A.rr(c, x - 42, -372, 84, 66, 6); A.fill(c, '#8fd8ff'); c.save(); c.clip();
      for (const [a, b, q] of [[-20, -330, 14], [-4, -336, 18], [16, -329, 13]]) { A.oval(c, x + a, b, q, q * 0.7); A.fill(c, '#fff'); }
      A.oval(c, x, -296, 60, 20); A.fill(c, '#6cc76a'); c.restore();
      A.rr(c, x - 42, -372, 84, 66, 6); A.ink(c, 3); c.beginPath(); c.moveTo(x, -372); c.lineTo(x, -306); A.ink(c, 3);
    }
    // 차림표
    const d = DAYS[day], bx = -150;
    if (mode !== 'demo') {
    A.rr(c, bx - 40, -290, 214, 62, 8); A.fill(c, '#2c5a4a'); A.ink(c, 3.4);
    font(c, 13, '#ffe27a', 'left'); c.fillText(d.endless ? '오늘의 급식' : `${d.name} 급식`, bx - 30, -276);
    font(c, 12.5, '#fff', 'left');
    c.fillText(d.menu.slice(0, 3).map((k) => F[k].n).join(', '), bx - 30, -258); c.fillText(d.menu.slice(3).map((k) => F[k].n).join(', '), bx - 30, -241);
    }
    // 문
    A.rr(c, 108, -296, 70, 86, 5); A.fill(c, '#7a5638'); A.ink(c, 3.4);
    A.rr(c, 115, -289, 56, 79, 3); A.fill(c, '#ffe9a8');
    A.rr(c, 122, -311, 42, 16, 4); A.fill(c, '#f0432e'); A.ink(c, 2.4); font(c, 11, '#fff'); c.fillText('줄 끝', 143, -302.5);
    // 바닥
    c.fillStyle = '#f5c98f'; c.fillRect(-X, fl, X * 2, -fl);
    c.fillStyle = '#eab874';
    for (let i = 0; i < 90; i++) { const x = Math.sin(i * 91.7) * X, y = fl + ((i * 37) % 212); A.oval(c, x, y, 5 + (i % 4), 2); c.fill(); }
    c.fillStyle = '#d99b57'; c.fillRect(-X, fl, X * 2, 5);
    // 줄 서는 길
    c.beginPath(); c.moveTo(142, -205); c.lineTo(-120, -198); c.bezierCurveTo(-185, -196, -185, -152, -110, -152); c.lineTo(140, -152); c.bezierCurveTo(205, -150, 205, -92, 140, -92);
    c.strokeStyle = '#fff'; c.lineWidth = 30; c.lineCap = 'round'; c.globalAlpha = 0.42; c.stroke(); c.globalAlpha = 1; c.setLineDash([9, 12]); c.strokeStyle = '#f0432e'; c.lineWidth = 2.6; c.stroke(); c.setLineDash([]);
    return bg;
  }
  function counter(c, X) {
    c.fillStyle = INK; c.fillRect(-X, -86, X * 2, 90);
    c.fillStyle = '#eef4fb'; c.fillRect(-X, -83, X * 2, 30);
    c.fillStyle = '#c3d0e0'; c.fillRect(-X, -55, X * 2, 5);
    c.fillStyle = '#9db0c8'; c.fillRect(-X, -50, X * 2, 54);
    c.fillStyle = '#b5c5d8'; for (let x = Math.floor(-X / 60) * 60; x < X; x += 60) c.fillRect(x + 6, -44, 46, 60);
  }

  function scene(dt) {
    const [c, w, h] = fit($('scene'));
    if (!w || !h) return;
    const s = Math.min(w / 392, h / (mode === 'demo' ? 330 : 288)), X = w / 2 / s, t = now;
    c.drawImage(backdrop(w, h, s, G.cfg.day), 0, 0, w, h);
    c.save(); c.translate(w / 2, h); c.scale(s, s);
    const here = G.here;
    // 새로 온 사람
    while (folk.length < here) { const i = folk.length, S = G.student(i); folk.push({ i, L: A.looks(S.look, S.kind), kind: S.kind, x: DOOR.x, y: DOOR.y, s: DOOR.s, born: t }); }
    const D = [];
    for (let i = Math.max(0, G.gone - 6); i < folk.length; i++) {
      const f = folk[i];
      if (i < G.gone) {
        if (f.out === undefined) { f.out = 0; f.v = G.sat[i] ?? 0.8; }
        f.out += dt;
        f.x -= dt * (f.out < 0.35 ? 0 : 190);
        f.walk = f.out > 0.35;
        if (f.x > -X - 60) D.push(f);
        continue;
      }
      const g = spot(i - G.gone), dx = g.x - f.x, dy = g.y - f.y, dist = Math.hypot(dx, dy);
      const v = Math.min(1, (dt * (170 + dist * 2.2)) / (dist || 1));
      f.walk = dist > 5; f.x += dx * v; f.y += dy * v; f.s += (g.s - f.s) * Math.min(1, dt * 6);
      if (i - G.gone < FRONT && !f.hi && dist < 6) { f.hi = t; }
      D.push(f);
    }
    D.sort((a, b) => a.y - b.y || a.i - b.i);
    const tired = (i) => 0.62 - G.tired(i) * 0.6;
    for (const f of D) {
      if (f.y > -95 && f.i < G.gone + FRONT) continue;
      A.person(c, f.x, f.y, f.s, f.L, { t, seed: f.i * 1.7, walk: f.walk, mood: tired(f.i) });
    }
    // 새치기
    const cut = G.cutter;
    if (cut >= 0) { cutX = cutX === null ? X + 40 : cutX; const goal = 0; cutX += (goal - cutX) * Math.min(1, dt * 3); }
    else if (cutX !== null) { cutX += dt * 330; if (cutX > X + 60) cutX = null; }
    const cutDraw = () => cutX !== null && A.person(c, cutX, -88, 1.05, { ...A.looks(5), top: '#5b4bd6', hair: 'spike' }, { t, walk: Math.abs(cutX) > 12, mood: 'smirk' });
    const front = D.filter((f) => f.y > -95 && f.i < G.gone + FRONT).sort((a, b) => b.x - a.x);
    for (const f of front) {
      const leaving = f.i < G.gone, st = G.student(f.i);
      A.person(c, f.x, -92, f.s, f.L, { t, seed: f.i * 1.7, walk: f.walk, mood: leaving ? (f.v >= 0.75 ? 1 : f.v > 0.5 ? 0.6 : 0.1) : tired(f.i), shy: !leaving && st.whisper, tray: leaving ? { full: [F[G.d.menu[0]].c, F[G.d.menu[1]].c] } : null });
    }
    cutDraw();
    counter(c, X);
    // 배식대 위의 식판과 다 된 표시
    for (const f of front) {
      if (f.i < G.gone || Math.abs(f.x - spot(f.i - G.gone).x) > 30) continue;
      A.rr(c, f.x - 27, -80, 54, 24, 6); A.fill(c, '#cfdbe8'); A.ink(c, 2.2);
      for (const p of [0, 1]) {
        const ok = G.P[p].done > f.i, x = f.x + (p ? 13 : -13);
        A.oval(c, x, -68, 9, 8); A.fill(c, ok ? COL[p] : '#f4f8fc'); A.ink(c, 1.8);
        if (ok) { c.beginPath(); c.moveTo(x - 4, -68); c.lineTo(x - 1, -65); c.lineTo(x + 4, -71); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.lineCap = 'round'; c.stroke(); }
      }
    }
    // 배식하는 두 사람
    const at = [0, 1].map((p) => spot(clamp(G.P[p].done - G.gone, 0, 3)).x);
    const same = Math.abs(at[0] - at[1]) < 5;
    for (const p of [0, 1]) {
      const q = SV[p], goal = at[p] + (same ? (p ? 26 : -26) : 0);
      q.x += (goal - q.x) * Math.min(1, dt * 9);
      const r = G.P[p], sum = r.a.reduce((a, b) => a + b, 0);
      if (sum !== q.sum) { q.sum = sum; q.act = t; }
      A.server(c, q.x, 16, 0.92, COL[p], { t, seed: p * 2, act: t - q.act < 0.25, hc: p ? '#5a3420' : '#2b2130' });
      const nm = names()[p];
      c.font = "12px 'Do Hyeon','Malgun Gothic',sans-serif"; const nw = c.measureText(nm).width + 14;
      A.rr(c, q.x - nw / 2, -18, nw, 17, 7); A.fill(c, p ? '#d96400' : COL[p]); A.ink(c, 1.8); font(c, 12, '#fff'); c.fillText(nm, q.x, -9.2);
      if (q.say && t - q.sayT < 1.6) A.bubble(c, q.say, q.x, -62, { fs: 16, bg: '#fff3b8', min: -X + 4, max: X - 4 });
    }
    // 말풍선
    for (const f of front) {
      const top = -92 - 88 * f.L.s * f.s, o = { min: -X + 4, max: X - 4 };
      if (f.i < G.gone) { if (f.out < 1.5) A.bubble(c, pick(BYE[f.v >= 0.75 ? 'good' : f.v > 0.5 ? 'mid' : 'low'], f.i * 7), f.x, top, { ...o, bg: f.v >= 0.75 ? '#d9ffe3' : f.v > 0.5 ? '#fff' : '#ffd9d3' }); }
      else if (G.student(f.i).whisper && G.P[2 - G.student(f.i).whisper] && !told(f.i)) A.bubble(c, '소곤소곤', f.x, top, { ...o, bg: '#ffc3de', fs: 13 });
      else if (f.hi && t - f.hi < 1.5 && f.i % 2 === 0) A.bubble(c, pick(HELLO[f.kind], f.i), f.x, top, o);
    }
    if (cut >= 0) A.bubble(c, '새치기! 여기를 눌러요', cutX, -196, { fs: 16, bg: '#f0432e', fg: '#fff', min: -X + 4, max: X - 4 });
    if (t - comboT < 1.4 && G.combo >= 3) { const k = Math.min(1, (t - comboT) * 6); c.save(); c.translate(0, -238 - k * 8); c.scale(0.6 + k * 0.4, 0.6 + k * 0.4); A.bubble(c, `짝꿍 콤보 ${G.combo}!`, 0, 20, { fs: 24, bg: '#ffd338', flat: 1, a: clamp((1.4 - (t - comboT)) * 3, 0, 1) }); c.restore(); }
    // 색종이
    conf = conf.filter((q) => (q.y += q.v * dt) < 10);
    for (const q of conf) { c.save(); c.translate(q.x + Math.sin(t * 3 + q.a) * 8, q.y); c.rotate(t * 4 + q.a); c.fillStyle = q.c; c.fillRect(-4, -2.5, 8, 5); c.restore(); }
    c.restore();
  }
  const SV = [{ x: -40, act: -9, sayT: -9 }, { x: 40, act: -9, sayT: -9 }];
  const told = (i) => [0, 1].every((p) => G.P[p].done > i || G.knows(p, i));
  const names = () => mode === 'net' ? (me ? ['친구', '나'] : ['나', '친구']) : mode === 'local' ? ['왼쪽', '오른쪽'] : mode === 'demo' ? ['밥', '반찬'] : me ? ['영양쌤', '나'] : ['나', '영양쌤'];
  const party = () => { for (let i = 0; i < 70; i++) conf.push({ x: (Math.random() - 0.5) * 420, y: -330 - Math.random() * 260, v: 90 + Math.random() * 90, a: Math.random() * 6, c: ['#ffd338', '#f0432e', '#2f7cf6', '#52cf7b', '#ff8fc0'][i % 5] }); };

  // ---- 손이 가는 판 ----
  const STN = (s) => F[G.d.menu[s]].n;
  class Panel {
    constructor(p, keys) {
      this.p = p; this.el = $('p' + p); this.keys = keys; this.fl = []; this.i = -1; this.slide = 0; this.role = -1; this.shut = false; this.ptr = null;
      this.el.replaceChildren();
      const mk = (t, cl, par = this.el) => { const e = document.createElement(t); e.className = cl; par.append(e); return e; };
      this.tray = mk('canvas', 'tray'); this.hint = mk('div', 'hint'); this.foods = mk('div', 'foods');
      this.help = mk('button', 'help'); this.help.type = 'button'; this.help.innerHTML = '<i></i><span></span>'; this.bind(this.help, 'help');
      SHOW(this.el, true);
    }
    bind(b, st) {
      const go = (e) => {
        e.preventDefault(); Snd.wake();
        if (this.ptr !== null && this.ptr !== e.pointerId) this.end();
        this.ptr = e.pointerId;
        try { b.setPointerCapture(e.pointerId); } catch {}
        this.start(st);
      };
      b.addEventListener('pointerdown', go);
      for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, (e) => e.pointerId === this.ptr && this.end());
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    start(st) { if (!G || !panels.includes(this)) return; if (st !== 'help' && st > 1) Snd.play('tap'); G.down(this.p, st); dirty = true; }
    end() { this.ptr = null; if (G) G.up(this.p); dirty = true; }
    key(code, down) {
      const k = this.keys.indexOf(code);
      if (k < 0) return false;
      const L = G.stations(this.p), st = k === 3 ? 'help' : L[k];
      if (st === undefined) return true;
      if (down) { this.kd = code; this.start(st); } else if (this.kd === code) { this.kd = null; this.end(); }
      return true;
    }
    build() {
      this.role = G.role(this.p);
      this.btn = G.stations(this.p).map((s, k) => {
        const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span');
        b.type = 'button'; b.className = 'food'; n.textContent = STN(s);
        if (PC) { const q = document.createElement('kbd'); q.textContent = this.keys[k].slice(-1); n.append(q); }
        b.append(c, n); this.bind(b, s);
        return { s, b, c };
      });
      this.foods.replaceChildren(...this.btn.map((q) => q.b));
    }
    float(text, bg = '#fff') { this.fl.push({ text, bg, t: now }); if (this.fl.length > 2) this.fl.shift(); }
    draw(dt) {
      const p = this.p, r = G.P[p], i = Math.min(r.done, G.total - 1);
      if (this.role !== G.role(p)) this.build();
      if (i !== this.i) { this.i = i; this.slide = 1; }
      this.slide = Math.max(0, this.slide - dt * 6);
      const can = G.can(p), h = G.help(p), o = 1 - p, onm = names()[o] === '나' ? '친구' : names()[o];
      // 음식 단추
      for (const q of this.btn) {
        const [c, w, hh] = fit(q.c), f = G.fill(q.s), dry = G.stock(q.s) < (q.s < 2 ? 0.02 : 1);
        if (w) A.pot(c, G.d.menu[q.s], w, hh, dry ? 0 : f, now, q.s);
        const done = can && (q.s < 2 ? !!G.ok[p][q.s] : G.knows(p) && r.a[q.s] >= G.student(i).want[q.s]);
        q.b.className = 'food' + (G.press[p] === q.s ? ' on' : dry ? ' nil' : f <= 0.34 ? ' low' : done ? ' done' : '');
        q.dry = dry;
      }
      // 도움 단추
      let cls = '', txt = G.d.refill ? `${onm} 통은 아직 넉넉해요` : '둘 다 담아야 식판이 나가요';
      if (h) {
        cls = ' act ' + h.k;
        if (h.k === 'cut') txt = '새치기 돌려보내기!';
        else if (h.k === 'tell') { const S = G.student(h.i), w = S.want; txt = `귓속말 전하기: ${S.whisper === 1 ? `밥 ${AMOUNT[w[0]]}, 국 ${AMOUNT[w[1]]}` : [2, 3, 4].filter((s) => w[s]).map((s) => `${STN(s)} ${w[s]}`).join(', ')}`; }
        else txt = `${onm} ${STN(h.s)} 채워 주기 (꾹)`;
      }
      if (this.txt !== txt + cls) { this.txt = txt + cls; this.help.className = 'help' + cls; this.help.lastChild.textContent = txt; if (PC) { const k = document.createElement('kbd'); k.textContent = this.keys[3] === 'Space' ? '스페이스' : this.keys[3].slice(-1); this.help.lastChild.append(k); } if (h) Snd.play(h.k === 'cut' ? 'sneak' : h.k === 'tell' ? 'tell' : 'tap'); }
      this.help.firstChild.style.width = G.helpP[p] * 100 + '%';
      // 같이 들기
      if (G.lifting !== !!this.lift) {
        if (this.lift) { this.lift.remove(); this.lift = null; }
        else {
          const b = (this.lift = document.createElement('button')); b.type = 'button'; b.className = 'lift';
          b.innerHTML = '<i></i><span>국통이 왔어요!<br>둘이 같이 꾹!</span><small></small>'; this.bind(b, 0); this.el.append(b);
          this.ptr = null; Snd.play('whistle');
        }
      }
      if (this.lift) {
        this.lift.firstChild.style.height = G.liftP * 100 + '%'; this.lift.className = 'lift' + (r.hold ? ' on' : '');
        this.lift.lastChild.textContent = r.hold && !G.P[o].hold ? `${onm}도 눌러야 들려요` : G.P[o].hold && !r.hold ? `${josa(onm, '이', '가')} 기다려요!` : '';
      }
      // 한 줄 안내
      const st = G.student(i), un = !G.knows(p), dry = this.btn.find((q) => q.dry);
      let hint;
      if (r.done >= G.total) hint = '내 몫은 다 담았어요!';
      else if (un && can) hint = `귓속말 주문이에요. ${onm}에게 물어봐요!`;
      else if (dry) hint = `${josa(STN(dry.s), '이', '가')} 비었어요! ${onm}만 채울 수 있어요`;
      else if (!can) hint = i >= G.gone + FRONT ? `${josa(onm, '이', '가')} 담는 중이에요. 잠깐 기다려요` : '다음 사람이 오고 있어요';
      else if (this.role === 0) hint = r.a[0] || G.ok[p][0] || i > 3 ? (G.ok[p][0] ? '이제 국 차례예요' : G.ok[p][1] ? '이제 밥 차례예요' : '초록 칸에서 손을 떼요') : '밥통을 꾹 누르고, 초록 칸에서 떼요';
      else hint = '점선 개수만큼 톡톡 눌러요';
      if (this.hint.textContent !== hint) this.hint.textContent = hint;
      this.plate(i, st, can, un, dt);
    }
    plate(i, st, can, un) {
      const [c, w, h] = fit(this.tray);
      if (!w || !h) return;
      const s = Math.min(w / 364, h / 216), p = this.p, menu = G.d.menu;
      c.clearRect(0, 0, w, h);
      c.save(); c.translate(w / 2 + this.slide * this.slide * w, h / 2); c.scale(s, s); c.translate(-180, -106);
      const over = G.P[p].done >= G.total;
      if (over || (!can && !G.lifting && !G.pause && !G.over && G.t > 0)) c.globalAlpha = 0.6;
      A.rr(c, 4, 3, 352, 208, 24); A.fill(c, '#e6eef7'); A.ink(c, 4);
      A.rr(c, 10, 9, 340, 196, 19); c.strokeStyle = '#b4c3d6'; c.lineWidth = 3; c.stroke();
      const val = (k) => { const q = k < 2 ? 0 : 1, who = G.role(p, i) === q ? p : 1 - p, r = G.P[who]; return over ? 0 : r.done > i ? (k < 2 ? LEVEL[st.want[k]] : st.want[k]) : r.done === i ? r.a[k] : 0; };
      const mineK = (k) => (k < 2 ? 0 : 1) === G.role(p, i);
      const well = (x, y, a, b, r, on) => { A.rr(c, x, y, a, b, r); A.fill(c, on ? '#fff' : '#cbd7e5'); c.strokeStyle = on ? COL[p] : '#93a6bf'; c.lineWidth = on ? 4 : 2.6; c.stroke(); };
      // 반찬 세 칸
      for (let k = 2; k < 5; k++) {
        const on = mineK(k), x = 20 + (k - 2) * 109, cx = x + 51, n = st.want[k], v = val(k);
        well(x, 17, 102, 70, 14, on);
        c.save(); if (!on) c.globalAlpha *= 0.6;
        if (on && un) { font(c, 40, '#e0559a'); c.fillText('?', cx, 54); if (v) for (let j = 0; j < v; j++) A.piece(c, menu[k], cx - 26 + j * 26, 66, 0.7); }
        else if (!n) { if (on) { font(c, 15, '#6a7590'); c.fillText('안 먹어요', cx, 53); } }
        else {
          const gap = n > 3 ? 23 : n > 2 ? 30 : 36, z = n > 2 ? 0.98 : 1.16;
          for (let j = 0; j < n; j++) {
            const px = cx + (j - (n - 1) / 2) * gap, py = 52 + (n > 2 ? (j % 2 ? 7 : -7) : 0);
            if (j < v) A.piece(c, menu[k], px, py, z, ((j * 7) % 3 - 1) * 0.15);
            else if (on) { A.oval(c, px, py, 14 * z, 13 * z); c.setLineDash([5, 5]); c.strokeStyle = '#5d6b86'; c.lineWidth = 2.2; c.stroke(); c.setLineDash([]); }
          }
        }
        c.restore();
      }
      // 밥 칸
      const gauge = (x, y, hh, k) => {
        const L = LEVEL[st.want[k]], y1 = (v) => y + hh - (Math.min(v, 1.08) / 1.08) * hh, v = val(k);
        A.rr(c, x, y, 17, hh, 7); A.fill(c, '#e3e9f1');
        c.save(); c.clip();
        if (!un) { c.fillStyle = '#7be08f'; c.fillRect(x, y1(L + BAND), 17, y1(L - BAND) - y1(L + BAND)); c.fillStyle = '#28b34d'; c.fillRect(x, y1(L + 0.05), 17, y1(L - 0.05) - y1(L + 0.05)); }
        c.fillStyle = 'rgba(42,36,56,.34)'; c.fillRect(x, y1(v), 17, hh); c.restore();
        A.rr(c, x, y, 17, hh, 7); A.ink(c, 2.4);
        c.beginPath(); c.moveTo(x - 5, y1(v)); c.lineTo(x + 22, y1(v)); A.ink(c, 4);
      };
      const tag = (x, y, k) => { const t = un ? '?' : AMOUNT[st.want[k]]; font(c, 17); const tw = c.measureText(t).width + 16; A.rr(c, x - tw / 2, y - 12, tw, 24, 9); A.fill(c, G.ok[p][k] ? '#7be08f' : un ? '#ffc3de' : '#ffd338'); A.ink(c, 2.2); font(c, 17); c.fillText(t, x, y + 1); };
      {
        const on = mineK(0), v = val(0), cx = 108;
        well(20, 96, 156, 104, 18, on);
        c.save(); A.rr(c, 20, 60, 156, 140, 18); c.clip(); if (!on) c.globalAlpha *= 0.6;
        if (on && !un) { const L = LEVEL[st.want[0]], b = 100 * (0.42 + 0.1 * L), t = A.moundTop(100, L); c.beginPath(); c.moveTo(cx - b, 190); c.bezierCurveTo(cx - b * 1.06, 190 - t * 0.62, cx - b * 0.6, 190 - t, cx, 190 - t); c.bezierCurveTo(cx + b * 0.6, 190 - t, cx + b * 1.06, 190 - t * 0.62, cx + b, 190); c.setLineDash([6, 6]); c.strokeStyle = '#28b34d'; c.lineWidth = 3; c.stroke(); c.setLineDash([]); }
        A.mound(c, menu[0], cx, 188, 100, v); c.restore();
        if (on) { gauge(27, 104, 88, 0); tag(152, 98, 0); }
      }
      {
        const on = mineK(1), v = val(1), cx = 254, a = 60, b = 42;
        well(184, 96, 156, 104, 18, on);
        c.save(); if (!on) c.globalAlpha *= 0.6;
        A.oval(c, cx, 150, a + 3, b + 3); A.fill(c, '#d5deea'); c.strokeStyle = '#93a6bf'; c.lineWidth = 2; c.stroke();
        A.soup(c, menu[1], cx, 150, a, b, v, now);
        if (on && !un) { const q = 0.5 + 0.5 * LEVEL[st.want[1]]; A.oval(c, cx, 150, a * q, b * q); c.setLineDash([6, 6]); c.strokeStyle = '#1f8f3c'; c.lineWidth = 3; c.stroke(); c.setLineDash([]); }
        c.restore();
        if (on) { gauge(318, 104, 88, 1); tag(214, 98, 1); }
      }
      c.globalAlpha = 1;
      c.restore();
      this.fl = this.fl.filter((q) => now - q.t < 1);
      this.fl.forEach((q, n) => A.bubble(c, q.text, w / 2, h * (this.role ? 0.8 : 0.33) - (now - q.t) * 20 - n * 6, { fs: clamp(w * 0.062, 15, 26), bg: q.bg, flat: 1, a: clamp((1 - (now - q.t)) * 4, 0, 1), min: 2, max: w - 2 }));
    }
  }
  const PC = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const KEYS = { one: ['Digit1', 'Digit2', 'Digit3', 'Space'], left: ['KeyA', 'KeyS', 'KeyD', 'KeyW'], right: ['KeyJ', 'KeyK', 'KeyL', 'KeyI'] };

  // ---- 일어난 일 ----
  let dirty = false;
  const pan = (p) => panels.find((q) => q.p === p);
  function on(k, e) {
    if (mode === 'demo') return;
    const v = pan(e.p);
    if (v) {
      if (k === 'put') Snd.play('put', e.b - 2);
      if (k === 'no') { v.float('그건 됐어요!', '#ffd0c8'); Snd.play('bad'); }
      if (k === 'less') v.float('조금 더!', '#fff3b8');
      if (k === 'empty') { v.float('비었어요!', '#ffd0c8'); Snd.play('empty'); if (mode === 'solo') SV[1 - e.p].say = null; }
      if (k === 'scoop') { v.float(e.q === 1 ? '딱 좋아!' : e.q > 0.5 ? '좋아요' : '넘쳤어요!', e.q === 1 ? '#8df0a2' : e.q > 0.5 ? '#d9ffe3' : '#ffd0c8'); Snd.play(e.q === 1 ? 'best' : e.q > 0.5 ? 'good' : 'bad'); if (navigator.vibrate) try { navigator.vibrate(e.q === 1 ? 20 : e.q < 0.5 ? 60 : 8); } catch {} }
      if (k === 'part' && G.role(e.p, e.i) === 1 && !e.far) { Snd.play(e.q === 1 ? 'best' : 'good'); v.float(e.q === 1 ? '딱 좋아!' : '좋아요', '#d9ffe3'); }
      if (k === 'swap') { toast(`자리 바꿔! 이제 ${mode === 'local' ? names()[e.p] + '은 ' : ''}${G.role(e.p) ? '반찬' : '밥과 국'}`); Snd.play('swap'); }
      if (k === 'refill') { v.float('채워 줬어요!', '#d9ffe3'); Snd.play('refill'); say(e.p, '여기 있어!'); }
      if (k === 'cut') Snd.play('whistle');
    } else if (k === 'refilled' || k === 'refill') { say(e.p, '채웠어!'); Snd.play('refill'); }
    if (k === 'told' || k === 'tell') { const S = G.student(e.i), w = S.want; say(e.p, S.whisper === 1 ? `밥 ${AMOUNT[w[0]]}, 국 ${AMOUNT[w[1]]}!` : [2, 3, 4].filter((s) => w[s]).map((s) => `${STN(s)} ${w[s]}`).join(', ')); Snd.play('tell'); }
    if (k === 'em') { say(e.p, YELL[e.e] || ''); Snd.play('tell'); }
    if (k === 'leave') { Snd.play('leave', e.v); if (G.combo >= 3 && e.v >= 0.75) comboT = now; }
    if (k === 'caught') toast('새치기를 돌려보냈어요!');
    if (k === 'escaped') toast('새치기를 놓쳤어요…');
    if (k === 'lifted') { Snd.play('lift'); toast('영차! 같이 들었어요'); }
    if (k === 'end') finish();
    dirty = true;
  }
  const say = (p, t) => { SV[p].say = t; SV[p].sayT = now; };
  let toT = 0;
  function toast(t) { $('toast').textContent = t; SHOW($('toast'), true); clearTimeout(toT); toT = setTimeout(() => SHOW($('toast'), false), 1700); }

  // ---- 시작과 끝 ----
  const pages = ['home', 'room', 'days', 'card', 'wait', 'res'];
  const page = (id) => { for (const q of pages) SHOW($(q), q === id); };
  function reset(cfg) {
    G = new Game(cfg, on); folk = []; conf = []; cutX = null; comboT = -9; bgKey = ''; SV.forEach((q) => (q.say = null)); dirty = true;
    pour(null);
  }
  const pour = (p) => Snd.pour(p, 0);
  function demo() {
    mode = 'demo'; mine = [0, 1]; panels = []; waitCard = false;
    reset({ day: Math.floor(Math.random() * 5), seed: (Math.random() * 2 ** 31) | 0, flip: 0 });
    G.t = 0.5; bots = [new Bot(G, 0, 0.9), new Bot(G, 1, 0.9)];
    SHOW($('p0'), false); SHOW($('p1'), false); SHOW($('hud'), false); SHOW($('yell'), false);
    document.body.className = 'menu'; Snd.music(false);
  }
  function home() { leaveNet(); demo(); page('home'); }
  function begin(cfg) {
    reset(cfg);
    mine = mode === 'local' ? [0, 1] : [me];
    G.master = !(mode === 'net' && !net.room.host);
    bots = mode === 'solo' ? [new Bot(G, 1 - me, G.d.endless ? 0.95 : 0.85)] : [];
    if (mode === 'solo') mine = [0, 1];
    document.body.className = mode === 'local' ? 'local' : '';
    SHOW($('p0'), false); SHOW($('p1'), false);
    panels = mode === 'local' ? [new Panel(0, KEYS.left), new Panel(1, KEYS.right)] : [new Panel(me, KEYS.one)];
    SHOW($('hud'), true); SHOW($('yell'), mode === 'net');
    $('hDay').textContent = G.d.endless ? '끝없는 줄' : G.d.name;
    waitCard = mode !== 'net';
    $('cdT').textContent = G.d.endless ? '끝없는 줄' : `${G.d.name}, ${G.d.title}`;
    menuArt($('cdM'), G.d.menu);
    const ro = (p) => (G.role(p, 0) ? '반찬' : '밥과 국'), el = (p, t) => `${t} <b class="${p ? 'o' : ''}">${ro(p)}</b>`;
    $('cdR').innerHTML = mode === 'local' ? `${el(0, '왼쪽은')} ${el(1, '오른쪽은')}` : el(me, '나는');
    $('cdP').textContent = G.d.tip;
    SHOW($('cdG'), waitCard); $('cdG').textContent = '배식 시작';
    page('card'); Snd.music(true); Snd.speed(1);
  }
  function menuArt(cv, menu, small) {
    const c = cv.getContext('2d'), w = cv.width, h = cv.height, s = small ? h / 40 : 2.6;
    c.clearRect(0, 0, w, h);
    const n = menu.length;
    menu.forEach((k, i) => {
      const x = (w / n) * (i + 0.5), y = small ? h / 2 : h * 0.4;
      if (i === 0) { c.save(); c.translate(x, y + 13 * s); c.scale(s / 3, s / 3); A.mound(c, k, 0, 0, 70, 0.75); c.restore(); }
      else if (i === 1) { c.save(); c.translate(x, y); c.scale(s / 3, s / 3); A.oval(c, 0, 0, 46, 36); A.fill(c, '#dbe5f0'); A.ink(c, 5); A.soup(c, k, 0, 0, 38, 28, 1, 0); c.restore(); }
      else A.piece(c, k, x, y, s * 0.95);
      if (!small) { font(c, 25); c.fillText(F[k].n, x, h - 16); }
    });
  }
  function finish() {
    const o = G.over, d = G.d;
    for (const q of panels) { q.ptr = null; }
    Snd.pour(null); Snd.music(false);
    if (mode === 'net') net.room.long = false;
    const rec = d.endless && o.n > save.best;
    if (d.endless) save.best = Math.max(save.best, o.n);
    else if (o.star > (save.star[d.key] || 0)) save.star[d.key] = o.star;
    keep();
    const good = d.endless || o.win;
    Snd.play(good ? 'bell' : 'lose'); if (good) party();
    $('reT').textContent = d.endless ? `${o.n}명에게 배식했어요!` : o.win ? `${d.name} 배식 끝!` : '줄이 문밖으로 넘쳤어요!';
    $('reS').innerHTML = d.endless ? '' : [1, 2, 3].map((k) => (k <= o.star ? '★' : '<i>★</i>')).join('');
    const nm = o.pct >= 93 ? '환상의 짝꿍' : o.pct >= 85 ? '손발이 척척' : o.pct >= 74 ? '제법 잘 맞는 사이' : o.pct >= 60 ? '티격태격 짝꿍' : '아직은 어색한 사이';
    $('reP').textContent = `${mode === 'solo' ? '영양쌤과 ' : ''}궁합 ${o.pct}점, ${nm}${rec ? '. 새 기록!' : ''}`;
    const row = [['배식한 사람', `${o.n}명`], ['만족한 사람', `${o.happy}명`], ['가장 긴 콤보', `${o.best}명`]];
    [0, 1].forEach((p) => row.push([`${names()[p]}의 딱 좋아`, `${o.perfect[p]}번`]));
    if (d.endless) row.push(['내 최고 기록', `${save.best}명`]);
    $('reD').replaceChildren(...row.flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; }));
    const next = !d.endless && o.win;
    $('reN').textContent = next ? `다음: ${DAYS[G.cfg.day + 1].name}` : '다시 도전';
    $('reN').dataset.day = G.cfg.day + (next ? 1 : 0); SHOW($('reA'), next); $('reA').parentNode.style.gridTemplateColumns = next ? '' : '1fr';
    const g = G;
    setTimeout(() => G === g && G.over && page('res'), 1300);
  }

  // ---- 요일 고르기 ----
  function days(msg = '') {
    if (mode !== 'demo') { const m = mode; demo(); mode = m; } // 뒤에서는 견본이 돌아간다
    pick2 = pick2 || 'solo'; if (net) net.ask = null;
    $('dyS').textContent = msg || (pick2 === 'net' ? '친구와 연결됐어요. 누가 골라도 돼요.' : '');
    const nx = DAYS.findIndex((d) => !d.endless && !save.star[d.key]);
    $('dyL').replaceChildren(...DAYS.map((d, i) => {
      const b = document.createElement('button'), c = document.createElement('canvas'), n = save.star[d.key] || 0;
      b.type = 'button'; if (i === nx) b.className = 'next';
      c.width = 260; c.height = 68; menuArt(c, d.menu, true);
      const s = document.createElement('small'), e = document.createElement('em');
      s.textContent = d.title; e.textContent = d.endless ? (save.best ? `최고 ${save.best}명` : '도전!') : '★'.repeat(n) + '☆'.repeat(3 - n);
      b.append(d.name, s, c, e); b.onclick = () => { Snd.wake(); Snd.play('tap'); choose(i); };
      return b;
    }));
    roleText(); page('days');
  }
  let pick2 = null;
  const roleText = () => { const r = (p) => ((p + flip) % 2 ? '반찬' : '밥과 국'); $('dyF').textContent = pick2 === 'local' ? `왼쪽 ${r(0)}, 오른쪽 ${r(1)} (바꾸기)` : `내 자리: ${r(pick2 === 'net' ? me : 0)} (바꾸기)`; };
  function choose(day) {
    if (pick2 === 'net') {
      if (!net || !net.peer) return days('친구를 기다리는 중이에요');
      if (net.room.host) netStart(day); else { net.ask = day; net.room.hey(); toast('친구에게 알리는 중이에요'); } // 못 들었을 수 있으니 시작할 때까지 인사에 실어 보낸다
      return;
    }
    mode = pick2; me = 0;
    begin({ day, seed: (Math.random() * 2 ** 31) | 0, flip });
  }

  // ---- 두 휴대폰 ----
  const link = (code) => `${location.origin}${location.pathname}?r=${code}`;
  const roomSay = (t) => ($('roS').textContent = t);
  function openRoom(t = '') { leaveNet(); if (mode !== 'demo') demo(); SHOW($('roA'), true); SHOW($('roB'), false); $('roT').textContent = '친구와 하기'; roomSay(t); page('room'); }
  // 손님이 새로고침해도 같은 사람으로 돌아올 수 있게 적어 둔다
  const memo = (v) => { try { v ? sessionStorage.setItem('geupsik.room', JSON.stringify(v)) : sessionStorage.removeItem('geupsik.room'); } catch {} };
  function leaveNet() { memo(null); if (net) { net.room.close(); net = null; } }
  function enter(code, host, id) {
    leaveNet(); Snd.wake();
    me = host ? 0 : 1; pick2 = 'net'; flip = 0;
    SHOW($('roA'), false); SHOW($('roB'), host); $('roT').textContent = host ? '방 번호' : '방에 들어가는 중';
    $('roN').textContent = code.slice(0, 3) + ' ' + code.slice(3);
    SHOW($('roQ'), host && QR.draw($('roQ'), link(code)));
    roomSay('연결하는 중이에요'); page('room');
    const m = (net = { peer: false, n: 0, sq: Math.floor(Date.now() / 10), /* 새로고침해도 번호가 뒤로 가지 않게 */ seen: 0, rx: -1, at: 0, code });
    const H = {
      up: () => !m.peer && roomSay(host ? '친구를 기다리는 중이에요' : '방을 찾는 중이에요'),
      fail: () => !m.peer && openRoom('인터넷에 연결하지 못했어요. 와이파이 대신 데이터로 해 보거나, 「한 기기로 둘이」를 해 보세요.'),
      full: () => openRoom('이미 두 명이 찬 방이에요.'),
      old: () => openRoom('게임이 새로 바뀌었어요. 두 사람 모두 새로고침해 주세요.'),
      peer: (d) => { m.peer = true; m.seen = now; m.rx = -1; Snd.play('good'); H.hey(d); if (!(mode === 'net' && G && !G.over)) days(); },
      hey: (d) => {
        if (!d) return;
        if (host && d.n === m.n && DAYS[d.a] && (mode !== 'net' || !G || G.over)) netStart(d.a);
        if (!host && Number.isInteger(d.f) && d.f !== flip) { flip = d.f ? 1 : 0; roleText(); }
        if (!host && d.n > m.n && d.c && !d.o) join(d.n, d.c);
        if (!host && d.n === m.n && d.o) ended(d.o);
      },
      gone: () => {
        m.peer = false;
        if (mode === 'net' && G && !G.over) helper(true);
        else { openRoom('친구가 나갔어요.'); }
      },
      flip: (q) => host && q.n === m.n && now - (m.fl || -9) > 0.4 && ((m.fl = now), (flip = 1 - flip), roleText(), m.room.hey()),
      s: (q) => {
        if (!Number.isInteger(q.n) || !Array.isArray(q.me)) return;
        if (q.n !== m.n) { if (host || q.n < m.n || !q.c || q.o) return; join(q.n, q.c); }
        if (mode !== 'net' || !G) return;
        if (q.sq <= m.rx) return; // 늦게 오거나 다른 길로 또 온 것
        m.rx = q.sq; m.seen = now;
        if (m.bot) { m.bot = false; bots = []; mine = [me]; toast('친구가 돌아왔어요!'); if (host) G.press[1 - me] = null; }
        if (!host) {
          const d = q.t + 0.1 - G.t;
          G.t += Math.abs(d) > 0.6 ? d : d * 0.08;
          m.hz = !!q.z;
          if (Array.isArray(q.h)) G.unpackHost(q.h);
          if (Array.isArray(q.you) && q.you[0] > G.P[me].done) { G.unpack(me, q.you); G.ok[me] = []; }
        }
        G.unpack(1 - me, q.me);
        if (q.o && !host) ended(q.o);
      },
    };
    const join = (n, c) => {
      if (!DAYS[c.day]) return;
      m.n = n; m.ask = null; m.rx = -1; mode = 'net'; m.bot = false; m.seen = now;
      begin({ day: c.day, seed: c.seed | 0, flip: c.flip ? 1 : 0 }); m.room.long = true;
    };
    const ended = (o) => { if (mode === 'net' && G && !G.over && typeof o.n === 'number') { G.over = o; on('end', o); } };
    m.room = new Net.Room({
      code, host, ...(id && { id }),
      hello: () => ({ host, n: m.n, a: m.ask, f: flip, c: mode === 'net' && G ? G.cfg : null, o: mode === 'net' && G ? G.over : null }),
      on: (k, ...a) => { if (net !== m || !H[k]) return; try { H[k](...a); } catch (e) { console.error(e); } },
    });
  }
  function netStart(day) {
    net.n++; net.rx = -1; net.bot = false; net.seen = now; mode = 'net';
    begin({ day, seed: (Math.random() * 2 ** 31) | 0, flip }); net.room.long = true; net.room.hey();
  }
  // 친구가 나가면 영양쌤이 대신한다. 방장은 방을 열어 두어 친구가 돌아올 수 있다
  function helper(left) {
    bots = [new Bot(G, 1 - me, 0.85)]; mine = [0, 1]; G.pause = false; G.master = true; G.press[1 - me] = null; SHOW($('wait'), false);
    toast(left ? '친구가 나갔어요. 영양쌤이 도와줘요!' : '영양쌤이 도와줘요!');
    if (net.room.host) net.bot = true;
    else { leaveNet(); mode = 'solo'; pick2 = 'solo'; SHOW($('yell'), false); }
  }
  function netTick() {
    const m = net;
    if (!m || mode !== 'net' || !G || !m.room) return;
    if (!m.bot && !G.over) {
      const quiet = now - m.seen > 2.8;
      G.pause = quiet || !!m.hz;
      SHOW($('wait'), quiet && now - m.seen > 3.4);
    }
    if (G.over && !$('wait').hidden) SHOW($('wait'), false);
    if (!m.peer) return;
    if (now - m.at > (dirty ? 0.07 : 0.2)) {
      m.at = now; dirty = false;
      const q = { k: 's', n: m.n, sq: ++m.sq, me: G.pack(me) };
      if (m.room.host) Object.assign(q, { c: G.cfg, t: Math.round(G.t * 1000) / 1000, z: +!!G.pause, h: G.packHost(), you: G.pack(1 - me), o: G.over });
      m.room.fast(q);
    }
  }

  // ---- 되풀이 ----
  function frame(ms) {
    requestAnimationFrame(frame);
    now = ms / 1000;
    const dt = Math.min(0.1, Math.max(0, now - last)); last = now;
    if (!G) return;
    if (!(waitCard && !$('card').hidden)) {
      const n = Math.ceil(dt / 0.034) || 1;
      for (let k = 0; k < n && !G.over; k++) { for (const b of bots) b.tick(dt / n); G.tick(dt / n, mine); }
    }
    if (!$('card').hidden) { if (!waitCard) { SHOW($('cdG'), true); $('cdG').textContent = `곧 시작해요 ${Math.max(1, Math.ceil(-G.t))}`; } if (G.t >= 0) { page(null); Snd.play('whistle'); } }
    if (mode === 'demo' && (G.over || G.t > 90)) demo();
    netTick();
    scene(dt);
    for (const p of panels) p.draw(dt);
    if (panels.length) {
      const b = [0, 1].map((p) => pan(p) && G.press[p]).find((x) => x === 0 || x === 1), p = panels.find((q) => G.press[q.p] === b);
      const fill = b !== undefined && p && G.can(p.p) && !G.ok[p.p][b] && G.role(p.p) === 0 && !G.lifting && !G.pause && !G.over && G.stock(b) > 0;
      Snd.pour(fill ? b : null, fill ? G.P[p.p].a[b] : 0);
      const L = clamp(G.line, 0, LIMIT);
      $('hLeft').textContent = G.d.endless ? `${G.gone}명째` : `남은 ${G.total - G.gone}명`;
      $('hLine').lastChild.textContent = `줄 ${L}/${LIMIT}`;
      $('hLine').firstChild.style.cssText = `width:${(L / LIMIT) * 100}%;background:${L >= 8 ? '#ff7a66' : L >= 6 ? '#ffd338' : '#7fdc9b'}`;
      $('hLine').className = L >= 8 && !G.over ? 'hot' : ''; Snd.speed(L >= 8 ? 1.3 : 1);
    }
  }

  // ---- 단추 ----
  const tap = (id, f) => ($(id).onclick = () => { Snd.wake(); Snd.play('tap'); f(); });
  tap('mNet', () => openRoom()); tap('mLocal', () => { pick2 = 'local'; flip = 0; days(); }); tap('mSolo', () => { pick2 = 'solo'; me = 0; flip = 0; days(); });
  tap('mHow', () => $('how').showModal());
  const sndText = () => ($('mSnd').textContent = Snd.on ? '소리 켜짐' : '소리 꺼짐');
  $('mSnd').onclick = () => { Snd.toggle(); sndText(); }; sndText();
  tap('roNew', () => enter(Net.code(), true));
  $('roF').onsubmit = (e) => { e.preventDefault(); const c = $('roC').value.replace(/\D/g, ''); if (c.length !== 6) return roomSay('방 번호는 숫자 여섯 자리예요'); $('roC').blur(); enter(c, false); };
  tap('roL', async () => {
    const url = link(net.code);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: '급식실 대소동', text: '급식실 대소동 같이 하자!', url });
      else { await navigator.clipboard.writeText(url); roomSay('링크를 복사했어요. 친구에게 붙여 넣어 주세요.'); }
    } catch (e) { if (e.name !== 'AbortError') roomSay('방 번호를 알려 주세요.'); }
  });
  tap('roX', () => ($('roA').hidden ? openRoom() : home()));
  tap('dyF', () => { if (pick2 === 'net' && net && !net.room.host) return net.room.cast({ k: 'flip', n: net.n }); flip = 1 - flip; roleText(); if (pick2 === 'net' && net) net.room.hey(); });
  tap('dyX', home);
  tap('cdG', () => { if (waitCard) { waitCard = false; G.t = -0.01; } });
  tap('waB', () => (net.room.host && net.peer ? net.room.lost() : helper(false)));
  const again = (d) => { if (mode === 'net' && !(net && net.peer)) return openRoom('친구가 나갔어요.'); choose(+d); };
  tap('reN', () => again($('reN').dataset.day)); tap('reA', () => again(G.cfg.day)); tap('reL', () => days());
  $('hQuit').onclick = () => { if (now - quitAt < 2.5) return home(); quitAt = now; toast('한 번 더 누르면 나가요'); };
  for (const b of $('yell').children) b.onclick = () => { const r = G.P[me]; r.em = [r.em[0] + 1, +b.dataset.e]; say(me, YELL[r.em[1]]); Snd.play('tap'); dirty = true; };
  $('scene').addEventListener('pointerdown', (e) => {
    if (!panels.length || G.cutter < 0) return;
    const b = $('scene').getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
    const p = mode === 'local' ? (x < 0.5 ? 0 : 1) : me;
    if (Math.abs(x - 0.5) < 0.3) { G.down(p, 'help'); G.up(p); }
  });
  addEventListener('keydown', (e) => {
    if (!panels.length || e.repeat || !$('res').hidden || !$('card').hidden || !$('days').hidden) return;
    Snd.wake();
    for (const p of panels) if (p.key(e.code, true)) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); }
  });
  addEventListener('keyup', (e) => { for (const p of panels) if (p.key(e.code, false)) e.preventDefault(); });
  addEventListener('blur', () => { for (const p of panels) p.end(); });
  document.addEventListener('visibilitychange', () => Snd.sleep(document.hidden));
  addEventListener('pagehide', () => { const m = net && !net.room.host && net.peer ? { code: net.code, id: net.room.id, at: Date.now() } : null; leaveNet(); memo(m); });
  addEventListener('pageshow', (e) => e.persisted && location.reload());
  addEventListener('contextmenu', (e) => e.target.closest && e.target.closest('#play') && e.preventDefault());

  if (document.fonts) document.fonts.addEventListener('loadingdone', () => (bgKey = '')); // 글꼴이 늦게 오면 차림표를 다시 쓴다
  demo(); page('home'); requestAnimationFrame(frame);
  const r = new URLSearchParams(location.search).get('r');
  if (/^\d{6}$/.test(r || '')) { history.replaceState(null, '', location.pathname); enter(r, false); }
  else {
    let o = null;
    try { o = JSON.parse(sessionStorage.getItem('geupsik.room')); } catch {}
    if (o && Date.now() - o.at < 60000) enter(o.code, false, o.id);
  }
  window.__g = () => ({ G, mode, me, net, panels, mine });
})();

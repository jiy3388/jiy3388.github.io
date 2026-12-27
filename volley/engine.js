// 배구 경기 엔진. 화면을 모르는 순수 계산이라, 나중에 서버에서도 그대로 쓸 수 있다.
// 좌표(미터): x 가로, y 높이, z 세로. 네트는 z=0. 0번 팀은 z>0 쪽, 1번 팀은 z<0 쪽.
(function (root) {
  'use strict';
  const G = 9.8, R = 0.165;                 // 공은 만화처럼 진짜보다 크다
  const W = 4.5, L = 9, NET = 2.24;          // 정규 코트 9×18m, 여자부 네트 높이
  const JUMP = 6.3, PG = 10.5, RISE = JUMP / PG; // 만화 같은 점프: 1.9미터를 0.6초에 솟는다 (PG 는 사람에게만 쓰는 중력)
  const SPIKE = 4.4, TOSS = 5.8, SETY = 2.55, PASS = 5.1;   // 때리는 높이, 토스 꼭대기, 토스하는 높이, 리시브 꼭대기
  // 서브 네 가지: v 빠르기, trick 받기 까다로움, ok 네트를 넘기는 데 필요한 타이밍 정확도
  const BEST = [0.7, 0.84], NEAR = [0.6, 0.92], SERVE = { float: { v: 14, trick: 2.6, ok: 0.5 }, jump: { v: 18.5, trick: 0, ok: 0.8 }, drive: { v: 16, trick: 1.8, ok: 0.5 }, under: { v: 9, trick: 0, ok: 0.3 } };
  // 서브 타이밍 정확도 0~1. 빨간 칸이면 1이고 멀어질수록 준다. 기술마다 ok 보다 낮으면 네트에 걸린다. SAFE 는 넘어가는 구간
  const EARLY = 0.4, LATER = 0.16, acc = (g) => max(0, g < BEST[0] ? 1 - (BEST[0] - g) / EARLY : g > BEST[1] ? 1 - (g - BEST[1]) / LATER : 1), SAFE = (k) => [BEST[0] - (1 - SERVE[k].ok) * EARLY, BEST[1] + (1 - SERVE[k].ok) * LATER];
  // 띄워 치는 서브: 띄운 지 TT 초 뒤에 공이 때리기 좋은 높이로 내려온다. 그때 바늘이 빨간 칸 한가운데다. RUNUP 은 스카이 서브가 물러서는 거리
  const TT = 1.25, SWEEP = TT / 0.77, RUNUP = 2.7;
  const TEAM = 3;                            // 한 팀 인원. 0 왼쪽 뒤, 1 오른쪽 뒤, 2 앞 가운데(세터)
  // 속공은 낮고 빠르게: 꼭대기 QTOSS, 때리는 높이 QH. 그만큼 덜 뛴다 (올라가는 데 QRISE 초)
  const QTOSS = 4.15, QH = 3.7, QRISE = 0.48, riseOf = (pl) => pl && pl.rise || RISE;
  const LEAD = { recv: 0.18, set: 0.18, over: 0.18, attack: RISE }; // 공이 닿기 몇 초 전에 누르면 딱 맞나
  // 판정: 공이 닿기 몇 초 전에 눌렀나. 3 딱 맞음, 2 조금 어긋남, 1 많이 어긋남, 0 너무 이름. [3의 처음, 3의 끝, 2의 끝, 1의 끝]
  const WIN = { touch: [0.06, 0.3, 0.44, 0.62], jump: [RISE - 0.1, RISE + 0.11, RISE + 0.2, RISE + 0.36], air: [0, 0.15, 0.25, 0.42] }, QUAL = [0.1, 0.42, 0.74, 1], LATE = 0.1;
  const judge = (k, t) => { const [a, b, c, d] = WIN[k]; return { g: t > d ? 0 : t > c ? 1 : t > b ? 2 : t >= a ? 3 : t >= a - (k === 'jump' ? 0.08 : 0.06) ? 2 : 1, w: t > b ? 1 : t < a ? -1 : 0 }; };
  // 필살기 게이지가 차는 양: 딱 맞음, 조금 어긋남, 그 밖
  const FILL = [0.11, 0.055, 0.02], ULT = ['ace', 'setter', 'libero', 'middle'];
  const RUN = 5.4;                           // 사람이 끝까지 달릴 때 속도
  const LEVEL = {
    easy: { skill: 0.35, power: 0.82, assist: 2 },
    normal: { skill: 0.48, power: 0.9, assist: 1 },
    hard: { skill: 0.66, power: 1, assist: 0 },
  };
  const { min, max, abs, hypot, sqrt } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));

  class Match {
    constructor(o = {}) {
      this.rnd = o.random || Math.random;
      this.level = LEVEL[o.level] || LEVEL.normal;
      this.target = o.target || 7;
      this.skill = [0.6, this.level.skill];
      this.power = [0.95, this.level.power];
      this.time = 0; this.score = [0, 0]; this.turn = [0, 0]; this.events = [];
      this.stats = { rallies: 0, touches: 0, longest: 0, spike: 0, block: 0, ace: 0, perfect: 0 };
      this.ball = { x: 0, y: 1, z: 8, vx: 0, vy: 0, vz: 0 };
      this.players = Array.from({ length: TEAM * 2 }, (_, id) => {
        const team = id < TEAM ? 0 : 1, s = team ? -1 : 1, pos = id % TEAM;
        return { id, team, s, pos, home: [-2.5, 2.5, 0][pos] * s, base: pos === 2 ? 3 : 6, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, human: false, idle: 0, mx: 0, mz: 0, arm: null, jumpAt: 0, stun: 0, react: 0, held: {} };
      });
      this.winner = -1; this.call = 'open'; this.decoy = this.gift = null; this.pierce = false; this.same = [0, 0]; this.was = ['', '']; // 같은 공격만 되풀이하면 상대가 읽는다
      if (o.drill) { this.drill = { k: o.drill, n: 0, N: 10, sum: 0, log: [], tg: null, tq: 0 }; this.skill = [1, 0.3]; this.level = LEVEL.normal; this.setHuman(0, true); this.feed(); return; }
      this.startServe(this.rnd() < 0.5 ? 0 : 1);
    }
    setHuman(id, on) { const p = this.players[id]; p.human = !!on; p.idle = 0; }
    driven(p) { return p.human && p.idle < 20; }   // 20초 동안 손을 놓으면 컴퓨터가 대신 뛴다
    ev(k, o) { this.events.push(Object.assign({ k }, o)); }
    team(t) { return this.players.slice(t * TEAM, t * TEAM + TEAM); }
    mates(p) { return this.team(p.team).filter((o) => o !== p); }
    // 누구에게 올릴까. 토스는 앞자리가, 강타는 거의 사람이 맡는다
    pickSetter(p) { const M = this.mates(p), me = M.find((o) => this.driven(o)); if (me && me.ult && me.role === 'setter' && me.stun <= 0) return me; const front = M.find((o) => o.pos === 2 && o !== me); return me && this.rnd() < 0.1 ? me : front || M.find((o) => o !== me) || M[0]; }
    pickHitter(p) { const M = this.mates(p), me = M.find((o) => this.driven(o)); if (me && this.rnd() < 0.92) return me; const N = M.filter((o) => o !== me && o.stun <= 0); return N[this.rnd() * N.length | 0] || M[0]; }
    wing(p) { return (abs(p.home) > 0.5 ? Math.sign(p.home) : p.x < 0 ? -1 : 1) * 2.7; }   // 강타를 기다리는 자리
    setX(p) { const h = this.hitter && this.hitter !== p ? this.hitter : this.mates(p)[0]; return abs(p.mx) > 0.3 ? p.mx * 3.4 : clamp(h.x * 0.5 + this.wing(h) * 0.5, -3.3, 3.3); }
    quickX(h, x) { return clamp(x + (h.x < x ? -1.2 : 1.2), -3.4, 3.4); }   // 속공은 세터 바로 옆에서
    // 내가 때릴 차례가 오기 전, 세터에게 공이 가는 동안 공격을 고를 수 있다
    calling(p) { const pl = this.plan; return this.phase === 'rally' && !!pl && pl.type === 'set' && pl.team === p.team && pl.who !== p && this.hitter === p && !pl.low; }
    // 고른 공격은 바꿀 때까지 이어진다. 아무 때나 고를 수 있고, 토스가 뜨기 전이면 이번 공격부터 바뀐다
    setCall(p, c) { if ((p.wish || 'open') !== c) { p.wish = c; this.ev('call', { p: p.id, call: c }); } if (this.calling(p)) { this.call = c; if (c !== 'open') this.decoy = null; } }
    // ---- 필살기 ---- 게이지가 차면 켜고, 자기 기술을 쓸 때 사라진다
    fill(p, v) { if (!p.role || p.ult || this.drill || p.sp >= 1) return; p.sp = min(1, (p.sp || 0) + v); if (p.sp >= 1) this.ev('full', { p: p.id }); }
    useUlt(p) { if (p.ult || !(p.sp >= 1) || this.phase === 'over') return; p.ult = true; this.ev('ult', { p: p.id, role: p.role }); if (this.phase === 'rally' && this.plan && !this.plan.who.arm) this.claim(this.plan); }
    spend(p) { p.ult = false; p.sp = 0; }
    // 리베로는 어떤 공이든 달려가 받고, 미들 블로커는 네트 앞으로 날아간다
    claim(pl) {
      const p = this.team(pl.team).find((o) => o.ult && o.role === 'libero' && this.driven(o)); if (p && pl.n === 0 && this.lastTeam !== p.team && !(this.land && this.land.out)) { pl.who = p; p.stun = 0; }
      const q = this.team(1 - pl.team).find((o) => o.ult && o.role === 'middle' && this.driven(o)); if (q && pl.type === 'attack') { pl.wall = q; pl.block = null; q.stun = 0; }
    }
    noise(a) { return (this.rnd() + this.rnd() - 1) * a; }

    // ---- 입력 ---- x: 오른쪽 +, z: 뒤쪽 + (0번 팀이 네트를 보고 선 기준)
    input(id, i) {
      const p = this.players[id]; if (!p.human) return;
      let x = +i.x || 0, z = +i.z || 0; const m = hypot(x, z); if (m > 1) { x /= m; z /= m; }
      if (m > 0.1 || i.hit || i.jump || i.tip || i.ult) p.idle = 0;
      if (i.ult) this.useUlt(p);
      p.mx = x * p.s; p.mz = z * p.s;
      const h = p.held;
      if (i.hit && !h.hit) this.press(p, false);
      if (i.tip && !h.tip) this.press(p, true);
      if (i.jump && !h.jump) this.jump(p);
      p.held = { hit: !!i.hit, jump: !!i.jump, tip: !!i.tip };
    }
    press(p, tip) {
      if (this.phase === 'serve') {
        if (p !== this.server) return;
        // 한 번 누르면 바늘이 움직이고, 또 누르면 그 힘으로 때린다
        if (this.go || this.back) return; if (this.gauge < 0) this.toss(p); else if (this.time - this.gaugeAt > 0.12) this.launch(p, this.gauge, p.mx * p.s, p.serveType || 'float');
        return;
      }
      const pl = this.plan; if (this.phase !== 'rally' || !pl) return;
      if (pl.team !== p.team) { // 상대가 때리려 할 때 네트 앞에서 누르면 블로킹. 살짝 일러도 때맞춰 뛴다
        const at = pl.tc + 0.18 - RISE; if (this.canBlock(p) && this.time > at - 0.25) p.jumpAt = max(this.time, at); return;
      }
      const lead = pl.tc - this.time;
      if (pl.n === 0 && pl.who !== p && !pl.who.arm && hypot(p.x - pl.x, p.z - pl.z) < 1 + 5 * lead) pl.who = p; // 내가 받겠다고 나선다
      const up = p.arm && p.arm.jump && p.y > 0 ? p.arm : null; // 스파이크로 뛰어올랐다: 떠서 한 번 더 누를 수 있다
      if (pl.who !== p || p.arm && !up || p.stun > 0) return;
      const air = p.y > 0, hit = pl.type === 'attack', j = judge(hit ? air ? 'air' : 'jump' : 'touch', lead + (hit && !air ? RISE - riseOf(pl) : 0));
      if (!j.g && (lead > 0.9 || this.level.assist === 2 || hit && !air)) return this.ev('early', { p: p.id }); // 한참 이르면 다시 누를 수 있다
      if (air && hit && !p.jumpAuto) j.g = min(j.g, (p.jumpG || 2) + 1); // 뛴 때가 어긋났으면 최고가 되지 않는다
      if (up) { p.arm = { g: max(up.g, j.g), q: j.g === 3 ? 1 : up.q, w: j.g === 3 ? 0 : up.w, tip, self: j.g === 3 }; return this.ev('press', { p: p.id, g: j.g, w: j.w, type: pl.type, air, n: 0 }); } // 빨강에 맞추면 더 세고, 어긋나도 손해는 없다
      p.streak = j.g === 3 ? (p.streak || 0) + 1 : 0; // 연속으로 딱 맞춘 횟수. 세 번이면 다음 강타에 불이 붙는다
      p.arm = { g: j.g, q: QUAL[j.g], w: j.w, tip, self: air && hit && !p.jumpAuto, jump: hit && !air }; this.ev('press', { p: p.id, g: j.g, w: j.w, type: pl.type, air, n: p.streak });
      if (hit && !air) { p.jumpAt = max(this.time, pl.tc - riseOf(pl)); p.jumpAuto = true; }
    }
    canBlock(p) { const pl = this.plan; return this.phase === 'rally' && !!pl && pl.team !== p.team && pl.type === 'attack' && p.y <= 0 && abs(p.z) < 2.6; }
    jump(p) { if (p.y > 0 && p.vy < 0) p.again = this.time + 0.16; if (p.y > 0 || p.stun > 0 || this.phase !== 'rally') return; p.jumpAuto = !!p.jumpAt; p.jumpG = 2; if (p.human && !p.jumpAuto && this.plan && this.plan.who === p && this.plan.type === 'attack') { const j = judge('jump', this.plan.tc - this.time + RISE - riseOf(this.plan)); p.jumpG = j.g; this.ev('press', { p: p.id, g: max(1, j.g), w: j.w, type: 'jump' }); } p.vy = this.plan && this.plan.who === p && this.plan.type === 'attack' ? riseOf(this.plan) * PG : JUMP; p.y = 0.001; p.jumpAt = 0; { const pl = this.plan; if (p.human && pl && pl.who === p && pl.type === 'attack') { const t = max(0.3, pl.tc - this.time), x = pl.x - p.x, z = pl.z + p.s * 0.3 - p.z, d = hypot(x, z), v = min(3.2, d / t); if (d > 0.01) { p.vx = x / d * v; p.vz = z / d * v; } } } // 공 쪽으로 날아오른다. 떠 있는 동안 스틱은 방향만 정한다
      this.ev('jump', { p: p.id }); }

    // ---- 서브 ----
    startServe(t) {
      this.phase = 'serve'; this.phaseT = 0; this.serveTeam = t; this.server = this.team(t)[this.turn[t] % TEAM];
      this.gauge = -1; this.go = this.bend = null; this.back = false; this.held = true; this.trick = this.dip = 0; this.plan = this.land = null; this.touches = 0; this.touchTeam = -1; this.lastP = null; this.lastTeam = t; this.kind = ''; this.rally = 0; this.setter = this.hitter = this.decoy = this.gift = null; this.call = 'open'; this.pierce = false;
      for (const p of this.players) { p.arm = null; p.stun = p.react = p.jumpAt = p.restAt = 0; p.slide = null; }
      if (!this.driven(this.server)) { const sk = this.skill[t], k = this.rnd(); this.server.serveType = k < 0.45 - sk * 0.3 ? 'under' : k < 0.75 - sk * 0.2 ? 'float' : k < 0.87 ? 'drive' : 'jump'; }
      this.aiServeAt = 1.2 + this.rnd() * 0.6; this.ev('ready', { team: t, p: this.server.id });
    }
    toss(p) { this.gaugeAt = this.time; this.gauge = 0; this.back = false; this.from = abs(p.z); p.hop = false; if (p.serveType !== 'under') this.ev('toss', { p: p.id }); }
    launch(p, g, aim, type) { // 너무 일찍 눌렀으면 공이 내려올 때까지 기다렸다가 (약하게) 때린다
      if (type === 'under') return this.serve(p, g, aim, type);
      this.gauge = g; this.go = { p, g, aim, type, at: max(this.time, this.gaugeAt + TT - 0.1) };
    }
    tossed(p, b) { // 띄우고 치는 동안의 공과 몸
      const s = p.s, jump = p.serveType === 'jump', rest = jump ? 1.2 : 0.6; let k = this.time - this.gaugeAt;
      if (k >= SWEEP + rest && !this.go) { this.toss(p); k = 0; }
      const y1 = jump ? 3.7 : 2.85, v = (y1 - 1.3 + 4.9 * TT * TT) / TT, up = 1.3 + v * k - 4.9 * k * k, to = L + RUNUP; this.back = k > SWEEP && !this.go; this.tossK = k;
      if (!this.go) this.gauge = this.back ? max(0, 1 - (k - SWEEP) / rest) : k / SWEEP;
      if (jump) { // 달려 나와 끝줄 앞에서 뛴다
        const t1 = TT - 0.43, a = clamp((k - 0.12) / (t1 - 0.12), 0, 1), f = max(0, k - t1), q = this.back ? clamp((k - SWEEP) / rest, 0, 1) : 0, z0 = p.z, z = this.back ? L - 0.6 + (to - L + 0.6) * q : this.from + (L + 0.3 - this.from) * a * (0.55 + 0.45 * a) - min(f, 0.8) * 1.2;
        p.z = s * z; p.vz = s * (this.back ? 1 : k > 0.12 ? -4.4 : 0) * (p.y > 0 ? 0.3 : 1); if (k >= t1 && !p.hop && !this.back) { p.hop = true; p.vy = JUMP * 0.72; p.y = 0.001; p.jumpAt = 0; this.ev('jump', { p: p.id }); }
      }
      this.held = this.back || k > 0.3 && up < 1.3; if (this.held) return; const m = min(1, k / TT);
      b.y = up; b.x = p.x + (0.25 - 0.1 * m) * s; b.z = jump ? s * (this.from - 0.3 + (L - 0.95 - this.from + 0.3) * m) : p.z - s * 0.3;
    }
    // g: 막대 0~1. 0.7~0.84 가 가장 세고, 그 양옆(0.6~0.92)은 조금 약하다. 정확도가 모자라면 네트에 걸린다
    serve(p, g, aim, type = 'float') {
      const b = this.ball, s = p.s, best = g >= BEST[0] && g <= BEST[1], near = !best && g >= NEAR[0] && g <= NEAR[1], S = SERVE[type], sure = acc(g), net = sure < S.ok - 1e-6; this.go = this.bend = null; this.trick = 0;
      this.phase = 'rally'; this.phaseT = 0; b.x = p.x + 0.15 * s; b.y = type === 'under' ? 1.15 : clamp(b.y, 2.2, type === 'jump' ? 3.9 : 3.1); b.z = p.z - s * (type === 'jump' ? 0.7 : type === 'under' ? 0.6 : 0.3);
      const tx = s * (aim * 3.6 + this.noise(best ? 0.4 : 0.9)), td = best ? 7.6 + this.noise(0.8) : near ? 7.1 + this.noise(1) : 4.4 + g * 3.4 + this.noise(0.8);
      if (net) this.arc(b.x * 0.7, 1.5, 0, 3.1);
      else if (type === 'under') this.arc(clamp(tx, -W + 0.6, W - 0.6), 0.85, -s * min(td, 7.4), best ? 8.5 : 6.5);
      else this.drive(clamp(tx, -W + 0.4, W - 0.4), -s * td, S.v * (best ? 1 : near ? 0.88 : 0.56 + g * 0.24));
      if (!net) { this.trick = S.trick * (best ? 1 : near ? 0.55 : 0); if (type === 'float' && this.trick) this.bend = (this.rnd() < 0.5 ? -1 : 1) * (best ? 2.6 : 1.5); } // 플로터는 네트를 넘으며 옆으로 흔들리고, 드라이브는 뚝 떨어진다
      this.dip = type === 'drive' && !net ? best ? 2.2 : near ? 1.2 : 0 : 0;
      if (type !== 'jump') p.restAt = this.time + (type === 'under' ? 0.7 : 0.45);
      this.gauge = -1; this.touched(p, 'serve', best ? 1 : net ? 0 : near ? 0.75 : 0.5, { serve: type, sure });
    }

    // ---- 공 ----
    // 정해진 꼭대기 높이로 (x, y, z) 에 떨어뜨린다
    arc(x, y, z, apex) {
      const b = this.ball; apex = max(apex, b.y + 0.25, y + 0.25); b.vy = sqrt(2 * G * (apex - b.y));
      const t = b.vy / G + sqrt(2 * (apex - y) / G); b.vx = (x - b.x) / t; b.vz = (z - b.z) / t;
    }
    // 빠른 공. 네트를 넘을 때까지 속도를 낮춰 포물선을 만든다
    drive(x, z, v) {
      const b = this.ball, d = hypot(x - b.x, z - b.z) || 1;
      for (let i = 0; i < 40; i++, v *= 0.95) {
        const t = d / v; b.vx = (x - b.x) / t; b.vz = (z - b.z) / t; b.vy = (R - b.y + G * t * t / 2) / t;
        const c = -b.z / b.vz; if (c <= 0 || b.y + b.vy * c - G * c * c / 2 > NET + R + 0.08) break;
      }
    }
    at(h) { // 내려오면서 높이 h 를 지날 때
      const b = this.ball, q = b.vy * b.vy + 2 * G * (b.y - h); if (q < 0) return null;
      const t = (b.vy + sqrt(q)) / G; return t < 0 ? null : { t, x: b.x + b.vx * t, z: b.z + b.vz * t };
    }
    hitsNet() { const b = this.ball; if (!b.vz || b.z * b.vz >= 0) return false; const t = -b.z / b.vz, y = b.y + b.vy * t - G * t * t / 2; return y > 0 && y < NET + R && abs(b.x + b.vx * t) < W + 0.6; }
    isOut(l, m = 0) { return abs(l.x) > W + R + m || abs(l.z) > L + R + m; }

    // 다음에 누가 어디서 공을 만지나
    think(low) {
      this.plan = null; const land = this.at(R); if (!land) { this.land = null; return; }
      // 우리 편이 띄운 공은 그대로 두면 네트에 걸리거나 넘어갈 공이라도, 그 전에 토스하거나 때릴 수 있으면 우리 공이다
      let ours = false; if (!low && this.lastTeam === this.touchTeam && (this.touches === 1 || this.touches === 2) && !this.bend) { const a = this.at(this.touches === 2 ? this.call === 'quick' ? QH : SPIKE : SETY), z = a && a.z * (this.touchTeam ? -1 : 1); ours = !!a && a.t > 0.3 && z > 0.25 && z < 4.5; }
      if (!ours && this.hitsNet()) { this.land = null; return; }
      const team = ours ? this.touchTeam : land.z > 0 ? 0 : 1, s = team ? -1 : 1, n = team === this.touchTeam ? this.touches : 0;
      this.land = { x: land.x, z: land.z, at: this.time + land.t, out: this.isOut(land), team };
      if (n >= 3) return;
      let type = n === 0 ? 'recv' : n === 1 ? 'set' : 'over', c = null;
      if (n === 2 && !low) { c = this.at(this.call === 'quick' ? QH : SPIKE); if (c && c.t > 0.3 && c.z * s > 0.2 && c.z * s < 4.5) type = 'attack'; else c = null; }
      if (n === 1 && !low) { c = this.at(SETY); if (c && (c.t < 0.3 || c.z * s < 0.25)) c = null; }
      if (!c) c = this.at(0.85) || land;
      const D = this.drill; if (D && (team === 1 || D.k === 'serve' || D.k === 'recv' && n > 0)) return; // 연습에서는 상대가 받지 않는다
      let P = this.team(team).filter((p) => n === 0 || p !== this.lastP); if (D) { const mine = { recv: 0, set: 1, spike: 2 }[D.k] === n; P = P.filter((p) => p.human === mine || p.human && low && D.k === 'spike'); }
      const cost = (p) => hypot(p.x - c.x, p.z - c.z) + max(0, p.stun) * 6 - (p.human ? 0.5 : 0) - (n === 1 && p === this.setter ? 3 : 0) - (n === 2 && p === this.hitter ? 3 : 0);
      const who = P.sort((a, b) => cost(a) - cost(b))[0]; if (!who) return;
      const sk = this.skill[team], leave = n === 0 && this.lastTeam !== team && this.isOut(land, this.noise(0.9) * (1.15 - sk) + 0.05);
      this.plan = { team, type, who, x: c.x, z: c.z, tc: this.time + c.t, n, leave, low: !!low, call: this.call, rise: type === 'attack' && n === 2 && this.call === 'quick' ? QRISE : 0 };
      for (const p of this.team(team)) p.arm = null;
      if (type === 'attack' && !D) { // 상대 팀 가운데 한 명이 막으러 갈지 정한다
        const B = this.team(1 - team).filter((p) => !this.driven(p)).sort((a, b) => abs(a.z) - abs(b.z)), fool = this.gift && this.gift.team === team ? 0 : this.call === 'quick' ? 0.3 : this.call === 'back' ? 0.45 : this.decoy ? 0.5 : 1, read = 1 + 0.25 * this.same[team], other = this.team(1 - team).find((p) => this.driven(p));
        if (B[0] && !(other && abs(other.z) < 2.6) && this.rnd() < (0.2 + this.skill[1 - team] * 0.6) * min(1.2, fool * read)) this.plan.block = { p: B[0], x: c.x + this.noise(0.9) * (1.2 - this.skill[1 - team]), at: this.time + c.t + 0.18 - RISE + this.noise(0.16) };
      }
      this.claim(this.plan);
    }
    touched(p, kind, q, extra) {
      if (this.touchTeam !== p.team) this.touches = 0;
      this.touches = kind === 'serve' ? 3 : this.touches + 1; this.touchTeam = this.lastTeam = p.team; this.lastP = p; this.kind = kind; this.rally++; this.pierce = !!(extra && extra.ult && kind === 'spike'); this.lucky = !!(extra && extra.gift);
      if (p.human && kind !== 'serve') this.fill(p, FILL[q > 0.86 ? 0 : q > 0.7 ? 1 : 2]);
      const sharp = q > 0.86; if (sharp && p.human && kind !== 'serve') this.stats.perfect++;
      this.ev('hit', Object.assign({ type: kind, p: p.id, q, x: this.ball.x, y: this.ball.y, z: this.ball.z, n: this.touches }, extra));
      if (kind === 'spike' || kind === 'tip' || kind === 'serve' || kind === 'over') for (const o of this.team(1 - p.team)) {
        const sk = this.skill[o.team]; o.react = (kind === 'spike' ? 0.36 : kind === 'tip' ? 0.62 : 0.3) * (1.25 - 0.75 * sk) * (0.75 + this.rnd() * 0.5) * (extra && (extra.ult || extra.gift) ? 1.7 : extra && extra.call && extra.call !== 'open' ? max(0.85, (extra.call === 'quick' ? 1.25 : 1.3) - 0.12 * this.same[p.team]) : 1);
      }
      p.arm = null; this.think(); if (this.drill) this.marked(p, kind, q, extra || {});
    }

    // ---- 만지는 순간 ----
    resolve() {
      const pl = this.plan, p = pl.who, b = this.ball, d = hypot(p.x - pl.x, p.z - pl.z), me = this.driven(p), sk = this.skill[p.team], inV = hypot(b.vx, b.vy, b.vz);
      let q = -1, dive = false, tip = false, ex0 = false; const save = p.ult && p.role === 'libero' && pl.n === 0 && this.lastTeam !== p.team, ace = p.ult && p.role === 'ace' && pl.type === 'attack';
      const slid = p.slide && p.slide.plan === pl, reach = pl.type === 'attack' ? 1.15 : slid ? 1.9 : 1.05;
      if (save) { q = 1; dive = d > 1; p.x = pl.x; p.z = pl.z; this.spend(p); }
      else if (p.stun <= 0 && !(pl.leave && !me)) {
        if (me) {
          if (p.arm) { q = p.arm.q; tip = p.arm.tip; ex0 = p.arm.self; }
          else if (this.level.assist === 2 && pl.type !== 'attack' && d < 0.9) q = 0.35; // 쉬움에서는 앞에 있으면 저절로 받는다
        } else if (pl.type === 'attack') { q = 0.5 + 0.35 * sk + this.rnd() * 0.25; tip = this.rnd() < 0.12 + 0.1 * sk; }
        else {
          q = 0.45 + 0.4 * sk + this.rnd() * 0.25;
          if (pl.n === 0 && this.rnd() < max(0, inV - 9 + (this.kind === 'serve' ? this.trick : 0)) * (this.pierce ? 0.4 : this.lucky ? 0.15 : 0.095) * (1.5 - sk)) q = this.rnd() * 0.12;
        }
        if (q >= 0 && pl.type === 'attack' && (p.y < 0.2 || d > reach)) q = -1;
        else if (q >= 0 && d > reach) { if (pl.type !== 'attack' && d < 2.3 && pl.dash !== false && (me || this.rnd() < 0.3 + 0.5 * sk)) { dive = true; q *= 0.55; } else q = -1; }
        else if (slid && q >= 0) { dive = true; q *= 0.75; }
      }
      if (q < 0) { // 놓쳤다. 높은 공이면 낮은 데서 한 번 더 기회가 있다
        const arm = p.arm; p.arm = null; if (!pl.low && pl.type !== 'recv' && b.y > 1.4) return this.think(true);
        if (me && (arm || d < 3)) this.ev('miss', { p: p.id, far: d > reach }); this.plan = null; return;
      }
      if (dive) { p.stun = 0.8; }
      const w = p.arm ? p.arm.w : 0, s = p.s, ex = { dive, w, self: ex0, from: this.kind }; if (save) { ex.ult = 'libero'; this.gift = p; } if (ace && !tip) { q = max(q, 0.9); ex.ult = 'ace'; this.spend(p); } if (pl.type === 'attack' && pl.n === 2) { ex.call = this.call; if (this.decoy) ex.decoy = true; if (this.gift && this.gift.team === p.team && q > 0.3) { ex.gift = true; q = me ? max(q, 0.9) : 1; tip = tip && me; } this.gift = null; }
      if (pl.type === 'recv') {
        const wild = this.pierce && !me, e = (1 - q) * 2 + max(0, inV - 11) * 0.07 * (1 - q * 0.6);
        this.setter = this.pickSetter(p); this.hitter = this.pickHitter(this.setter); { const w = this.team(p.team).find((o) => o.wish && o.wish !== 'open' && this.driven(o)); if (w && w !== this.setter) this.hitter = w; } const mate = this.setter; // 때릴 사람을 일찍 정해 미리 다가서게 한다
        this.call = 'open'; this.decoy = null; const h = this.hitter, other = this.team(p.team).find((o) => o !== mate && o !== h); // 컴퓨터도 속공, 백어택, 시간차를 섞는다
        if (this.driven(h)) this.call = h.wish || 'open';
        else if (!dive) { const r = this.rnd(); this.call = r < 0.05 + 0.2 * sk ? 'quick' : r < 0.1 + 0.35 * sk ? 'back' : 'open'; }
        if (this.call === 'open' && other && !this.driven(other) && !dive && this.rnd() < 0.3) this.decoy = other; // 시간차: 한 명이 먼저 뛰어 블로킹을 속인다
        if (q < 0.13) { this.arc(b.x + this.noise(wild ? 9 : 5), R, b.z + s * (wild ? 3 + this.rnd() * 3 : 0.5 + this.rnd() * 2.5), wild ? 2 : 2.6 + this.rnd() * 1.4); this.touched(p, 'recv', q, Object.assign(ex, { bad: 1 })); if (wild && this.rnd() < 0.65) this.plan = null; return; }
        this.arc(clamp(mate.x * 0.55 + this.noise(e * 1.5), -W, W), SETY, s * clamp(2.5 + this.noise(e * 1.3), 0.5, 7), dive ? 5 : PASS);
        this.touched(p, 'recv', q, ex);
      } else if (pl.type === 'set') {
        const e = (1 - q) * 1.3; this.hitter = this.hitter && this.hitter !== p && this.hitter.stun <= 0 ? this.hitter : this.pickHitter(p); const x = me ? this.setX(p) : this.setX({ ...p, mx: 0, id: p.id }) + this.noise(0.6);
        if (me && abs(p.mx) > 0.3) this.hitter = this.mates(p).sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
        if (me && !this.drill) { const v = p.mz * s; this.call = v < -0.6 ? 'quick' : v > 0.6 ? 'back' : p.wish || 'open'; this.decoy = null; }
        if (pl.low) this.call = 'open'; // 리시브가 흔들리면 높이 띄워 살린다
        const h = this.hitter, c = this.call; if (p.ult && p.role === 'setter' && !dive) { this.spend(p); ex.ult = 'setter'; this.gift = p; }
        if (c === 'quick') this.arc(clamp(this.quickX(h, b.x) + this.noise(e * 0.6), -W + 0.3, W - 0.3), QH, s * clamp(1.3 + this.noise(e * 0.6), 0.5, 2.6), QTOSS);
        else if (c === 'back') this.arc(clamp(h.x * 0.8 + this.noise(e), -3.6, 3.6), SPIKE, s * clamp(3.6 + this.noise(e), 3.1, 4.3), TOSS);
        else this.arc(clamp(x + this.noise(e), -W + 0.3, W - 0.3), SPIKE, s * clamp(1.55 + this.noise(e), 0.5, 3.6), TOSS - e * 0.5);
        ex.call = c; ex.to = h.id; ex.low = !!pl.low; { const t = p.team; this.same[t] = this.was[t] === c && c !== 'open' ? min(4, this.same[t] + 1) : 0; this.was[t] = c; } if (this.decoy && abs(this.decoy.z) < 3.4 && this.decoy.stun <= 0) this.decoy.jumpAt = this.time + 0.2; else this.decoy = null;
        this.touched(p, 'set', q, ex);
      } else if (pl.type === 'over') {
        const [x, dp] = this.aim(p, me); this.arc(x, R, -s * dp, 5 + this.rnd() * 0.5);
        if (this.hitsNet()) this.arc(x, R, -s * dp, 6.2); this.touched(p, 'over', q, ex);
      } else this.attack(p, q, tip, me, ex);
    }
    // 노릴 곳. 사람은 스틱 방향, 컴퓨터는 상대가 비운 곳
    aim(p, me) {
      if (me) return [clamp(p.mx * 3.7 + (abs(p.mx) < 0.2 ? this.noise(1.4) : this.noise(0.5)), -W + 0.3, W - 0.3), clamp(6.1 - p.mz * p.s * 2.3 + this.noise(0.7), 2.6, L - 0.3)];
      let best = null, bs = -1; const foes = this.team(1 - p.team);
      for (let i = 0; i < 1 + this.skill[p.team] * 4; i++) { const x = (this.rnd() * 2 - 1) * (W - 0.6), d = 3.4 + this.rnd() * 5, f = min(...foes.map((o) => hypot(o.x - x, o.z + p.s * d))); if (f > bs) { bs = f; best = [x, d]; } }
      const e = 1.3 * (1 - this.skill[p.team]); return [best[0] + this.noise(e), best[1] + this.noise(e)];
    }
    attack(p, q, tip, me, ex) {
      const s = p.s, b = this.ball; let [x, d] = this.aim(p, me);
      if (tip) { this.arc(clamp(x, -W + 0.4, W - 0.4), R, -s * clamp(me ? 2.6 - p.mz * s * 0.8 : 1.8 + this.rnd() * 1.6, 1.5, 3.6), 4.3 + (1 - q) * 0.7); return this.touched(p, 'tip', q, ex); }
      if (q < 0.22 && this.rnd() < 0.65) { // 타이밍이 크게 어긋났다
        if (this.rnd() < 0.6) { this.arc(b.x + this.noise(1), 1.4, 0, b.y + 0.25); b.vz *= 1.5; } else this.drive(x, -s * (L + 1.5), 13);
        return this.touched(p, 'spike', q, Object.assign(ex, { bad: 1 }));
      }
      if (me && p.streak >= 3 && q > 0.7) { ex.fire = true; p.streak = 0; }
      if (ex.ult) d = clamp(d, 4, 7.6);
      this.drive(x + this.noise((1 - q) * 1.2), -s * (d + this.noise((1 - q) * 1.6)), (10.5 + 6.5 * q) * this.power[p.team] * (ex.self ? 1.14 : 1) * (ex.fire ? 1.12 : 1) * (ex.ult ? 1.32 : ex.gift ? 1.22 : ex.call === 'back' ? 1.12 : 1) * (1 + min(0.24, max(0, this.rally - 8) * 0.02))); // 랠리가 길어질수록 스파이크가 매서워진다 // 떠서 딱 맞춰 누르면 더 세다
      this.touched(p, 'spike', q, ex);
    }
    tryBlock() {
      const b = this.ball, t = 1 - this.lastTeam; if (this.kind === 'serve' || this.kind === 'block' || this.pierce) return;
      for (const p of this.team(t)) {
        const wall = p.ult && p.role === 'middle'; if (!wall && (p.y < 0.2 || abs(p.z) > 1.35 || abs(p.x - b.x) > (p.human ? 0.8 : 0.68) || b.y > p.y + 2.75)) continue;
        if (wall && (this.touchTeam === t || p.y < 0.05 || abs(p.z) > 1.8 || abs(p.x - b.x) > 3)) continue;
        const r = wall ? 0 : this.rnd(), s = p.s; if (wall) { this.spend(p); b.y = min(b.y, 3.4); } if (p.human && !wall) this.fill(p, 0.15); this.lastTeam = t; this.lastP = null; this.touchTeam = -1; this.touches = 0; this.kind = 'block'; this.rally++;
        if (r < 0.55) { b.z = -s * 0.03; b.vz = -s * (2.5 + this.rnd() * 2.5); b.vx *= 0.4; b.vy = -2 - this.rnd() * 2; if (wall) { b.vz = -s * 5; b.vy = -9; } }
        else if (r < 0.88) { b.z = s * 0.03; b.vz = s * (1.6 + this.rnd() * 1.6); b.vx *= 0.3; b.vy = 5 + this.rnd(); }
        else { b.z = s * 0.03; b.vz = s * 3; b.vx = (b.x > 0 ? 1 : -1) * (4 + this.rnd() * 3); b.vy = 2.5; }
        this.blocker = p; this.ev('hit', { type: 'block', p: p.id, q: r < 0.55 ? 1 : 0.5, x: b.x, y: b.y, z: b.z, n: 0, ult: wall ? 'middle' : undefined }); this.think(); if (wall) this.plan = null; // 거대한 벽에 막힌 공은 그대로 떨어진다
        return true;
      }
    }

    point(t, why) {
      if (this.drill) return this.scored(why);
      const lp = this.lastP, k = this.kind; let how = why;
      if (this.rally === 1) how = t === this.serveTeam ? 'ace' : 'fault';
      else if (why === 'in' && k === 'block') how = 'block';
      else if (why === 'in' && (k === 'spike' || k === 'tip')) how = k;
      const hero = how === 'block' ? this.blocker : t === this.lastTeam ? lp : null;
      this.score[t]++; this.stats.rallies++; this.stats.touches += this.rally; this.stats.longest = max(this.stats.longest, this.rally);
      if (hero && hero.human && this.stats[how === 'tip' ? 'spike' : how] !== undefined) this.stats[how === 'tip' ? 'spike' : how]++;
      if (t !== this.serveTeam) this.turn[t]++;
      this.phase = 'point'; this.phaseT = 0; this.next = t; this.plan = null; this.land = null;
      const [a, b] = this.score; if (max(a, b) >= this.target && abs(a - b) >= 2) this.winner = t;
      this.ev('point', { team: t, how, p: hero ? hero.id : -1, over: this.winner >= 0, x: this.ball.x, z: this.ball.z });
    }

    // ---- 연습 ---- 공 열 개를 하나씩 보내 준다. 한 개에 10점
    feed() {
      const D = this.drill, S = this.players, b = this.ball, k = D.k, me = S[0], hard = D.n / (D.N - 1); D.n++; D.tq = 0; D.got = false; D.sp = 0;
      const put = (i, x, z) => Object.assign(S[i], { x, z, y: 0, vx: 0, vz: 0, vy: 0, stun: 0, react: 0, arm: null, jumpAt: 0 });
      this.startServe(0); this.server = me; if (k === 'serve' || k === 'spike') D.tg = { x: [-2.4, 2.4, 0][D.n % 3], z: -[6.6, 6.2, 7][D.n % 3], r: 1.9 };
      if (D.n === 1) { put(1, 2.7, 5); put(2, 0, 2.6); put(3, 0, -L - 0.4); put(4, -3.4, -L - 1.4); put(5, 3.4, -L - 1.4); }
      this.ev('feed', { n: D.n }); if (k === 'serve') { put(0, -1.5, L + 0.45); return; }
      this.phase = 'rally'; this.phaseT = 0; this.serveTeam = 1;
      if (k === 'recv') { put(0, -0.6, 6); put(3, (this.rnd() - 0.5) * 4, -L - 0.3); const f = S[3], x = (this.rnd() - 0.5) * (2 + hard * 4), z = 6 + (this.rnd() - 0.5) * (1 + hard * 2.4); Object.assign(b, { x: f.x, y: 2.85, z: f.z + 0.3 }); if (D.n < 4) this.arc(x, 0.85, z, 5.4); else this.drive(x, z, 11 + hard * 5); this.touched(f, 'serve', 0.8, { serve: 'float' }); }
      else { const set = k === 'set', from = S[1]; put(0, set ? 0 : -2.5, set ? 3 : 4); put(1, 2.6, 5.4); put(2, set ? -2.8 : 0, set ? 4 : 2.6); Object.assign(b, { x: from.x, y: 0.95, z: from.z - 0.3 }); this.setter = set ? me : S[2]; this.hitter = set ? S[2] : me; this.call = 'open'; this.touches = 0; this.arc((this.rnd() - 0.5) * (set ? 0.6 + hard * 2.4 : 0.8), SETY, 2.5 + (this.rnd() - 0.5) * (set ? hard * 1.6 : 0), PASS); this.touched(from, 'recv', 0.8); }
    }
    marked(p, kind, q, ex) { // 내가 공을 만졌을 때 타이밍 점수
      const D = this.drill; if (!p.human || D.got) return; const want = { recv: 'recv', set: 'set', spike: 'spike', serve: 'serve' }[D.k]; if (kind !== want && !(D.k === 'spike' && kind === 'tip')) return;
      D.got = true; D.tq = q; const t = kind === 'serve' ? (q === 1 ? 1 : q >= 0.75 ? 0.75 : q > 0 ? 0.4 : 0) : q > 0.86 ? 1 : q > 0.7 ? 0.8 : q > 0.38 ? 0.5 : ex.dive ? 0.5 : 0.2; D.sp = D.tg ? t * 6 : t * 10; if (D.k === 'recv') this.scored('ok');
    }
    scored(why) {
      const D = this.drill; let v = D.got ? D.sp : 0, near = false; const b = this.ball;
      if (D.tg && D.got) { if (why !== 'in' || b.z > 0) v = why === 'out' && this.isOut(b) || b.z > 0 ? 0 : v; else { const d = hypot(b.x - D.tg.x, b.z - D.tg.z); near = d < D.tg.r; v += near ? 4 : d < D.tg.r + 1.2 ? 2 : 0; } }
      v = Math.round(v); D.sum += v; D.log.push(v); this.phase = 'point'; this.phaseT = 0; this.plan = this.land = null; this.ev('drill', { n: D.n, v, sum: D.sum, q: D.tq, near, got: D.got, why });
    }

    // ---- 시간 ----
    step(dt) {
      this.time += dt; this.phaseT += dt; if (this.drill) this.players[0].idle = 0;
      for (const p of this.players) this.move(p, dt);
      if (this.phase === 'serve') {
        const p = this.server, b = this.ball; b.x = p.x + 0.25 * p.s; b.y = 1.15; b.z = p.z - p.s * 0.28; b.vx = b.vy = b.vz = 0;
        this.held = true; if (this.gauge >= 0 && p.serveType === 'under') { const c = ((this.time - this.gaugeAt) / 1.8) % 2; this.gauge = c > 1 ? 2 - c : c; } // 언더핸드는 다시 누를 때까지 바늘이 오간다
        else if (this.gauge >= 0) this.tossed(p, b); // 나머지는 놓치면 공을 받아 다시 띄운다
        if (this.go) { const o = this.go; if (this.time >= o.at) this.serve(p, o.g, o.aim, o.type); return; }
        if (!this.driven(p) && this.gauge < 0 && this.phaseT > this.aiServeAt) { const sk = this.skill[p.team], r = this.rnd(), type = p.serveType || 'float'; p.serveType = type; this.aiG = r < 0.07 ? (this.rnd() < 0.5 ? 0.1 : 0.98) : r < 0.1 + sk * 0.4 ? 0.77 : SAFE(type)[0] + 0.01 + this.rnd() * (0.69 - SAFE(type)[0]); this.toss(p); }
        else if (!this.driven(p) && this.gauge >= 0 && !this.go && !this.back && this.gauge >= this.aiG) this.launch(p, this.gauge, this.rnd() * 2 - 1, p.serveType);
        return;
      }
      this.moveBall(dt);
      if (this.drill) { if (this.phase === 'rally' && this.phaseT > 9) this.scored('late'); if (this.phase === 'point' && this.phaseT > 1.5) { if (this.drill.n < this.drill.N) this.feed(); else { this.phase = 'over'; this.phaseT = 0; this.ev('drillover', {}); } } return; }
      if (this.phase === 'point' && this.phaseT > 2.3) { if (this.winner >= 0) { this.phase = 'over'; this.phaseT = 0; this.ev('over', { team: this.winner }); } else this.startServe(this.next); }
    }
    moveBall(dt) {
      const b = this.ball, z0 = b.z; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt - G * dt * dt / 2; b.vy -= G * dt;
      if (z0 * b.z < 0 || z0 !== 0 && b.z === 0) {
        if (this.phase === 'rally' && this.tryBlock()) return;
        if (this.dip && this.phase === 'rally' && b.y > NET + R) { b.vy -= this.dip; this.dip = 0; this.think(); this.ev('bend', { x: b.x, y: b.y, z: b.z }); }
        if (this.bend && this.phase === 'rally') { const l = this.at(R); if (l && abs(l.x + this.bend * l.t) > W - 0.3) this.bend *= -1; b.vx += this.bend; this.bend = null; const y = b.y; this.think(); this.ev('bend', { x: b.x, y, z: b.z }); }
        if (b.y < NET + R && abs(b.x) < W + 0.6) { b.z = z0 > 0 ? 0.12 : -0.12; b.vz *= -0.12; b.vx *= 0.35; if (b.y > NET - 0.05) b.vy = 1; else b.vy *= 0.4; this.ev('net', { x: b.x, y: b.y }); if (this.phase === 'rally') this.think(); }
      }
      if (this.phase === 'rally' && this.plan) { const pl = this.plan, p = pl.who, wait = this.driven(p) && !p.arm && !pl.leave && !(this.level.assist === 2 && pl.type !== 'attack') ? LATE : 0; if (this.time >= pl.tc + wait) this.resolve(); } // 살짝 늦게 눌러도 받아 준다
      if (b.y < R) {
        b.y = R;
        if (this.phase === 'rally') { const out = this.isOut(b), side = b.z > 0 ? 0 : 1; this.ev('floor', { x: b.x, z: b.z, v: hypot(b.vx, b.vy, b.vz), out }); this.point(out ? 1 - this.lastTeam : 1 - side, out ? 'out' : 'in'); }
        b.vy = abs(b.vy) * 0.55; if (b.vy < 0.6) b.vy = 0; b.vx *= 0.75; b.vz *= 0.75;
      }
      const r = hypot(b.x, b.z); if (r > 14) { b.x *= 14 / r; b.z *= 14 / r; b.vx *= -0.4; b.vz *= -0.4; }
    }
    // 컴퓨터가 서 있고 싶은 곳
    spot(p) {
      const s = p.s, pl = this.plan, base = [p.home, s * p.base];
      if (this.phase === 'serve') return p === this.server ? [p.home * 0.6, s * (L + (p.serveType === 'jump' ? RUNUP : 0.45))] : base;
      if (this.phase !== 'rally' || !pl) return base;
      if (pl.wall === p) return [clamp(pl.x, -3.8, 3.8), s * 0.6];
      if (pl.who === p) return pl.leave && !p.human ? [p.x, p.z] : [pl.x, pl.z + (pl.type === 'attack' ? s * 0.35 : pl.type === 'recv' ? s * 0.25 : 0)];
      if (pl.team === p.team) return pl.n === 0 ? p.pos === 2 ? [clamp(p.x * 0.6, -1.5, 1.5), s * 2.6] : [this.wing(p), s * 4.6] : pl.n === 1 ? p === this.decoy ? [clamp(pl.x + (p.x < pl.x ? -1 : 1), -3.4, 3.4), s * 1.7] : p === this.hitter && this.call === 'quick' ? [this.quickX(p, pl.x), s * 1.7] : p === this.hitter && this.call === 'back' ? [clamp(p.x, -3, 3), s * 5.2] : [this.wing(p), s * (p === this.hitter ? 2.9 : 4.2)] : [pl.x * 0.35 + this.wing(p) * 0.45, s * (p.pos === 2 ? 3.4 : 5.2)];
      if (pl.block && pl.block.p === p) return [pl.block.x, s * 0.6];
      if (pl.block && pl.block.p.team === p.team) return [p.home * 0.9 - pl.x * 0.12, s * (p.pos === 2 ? 5 : 6.4)];
      return base;
    }
    move(p, dt) {
      if (p.human) p.idle += dt; p.stun = max(0, p.stun - dt); p.react = max(0, p.react - dt);
      const me = this.driven(p), sk = this.skill[p.team], pl = this.plan; let vx = 0, vz = 0;
      const stick = hypot(p.mx, p.mz), fly = me && p.ult && pl && (pl.wall === p || p.role === 'libero' && pl.who === p && pl.n === 0), led = me && this.call !== 'open' && (this.calling(p) || pl && pl.who === p && pl.type === 'attack' && p.y <= 0 && !this.drill);
      if (fly || led) { const [tx, tz] = this.spot(p), dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz), v = min(fly ? 13 : RUN, d * 8); if (d > 0.05) { vx = dx / d * v; vz = dz / d * v; } if (fly && pl.wall === p && p.y <= 0 && this.time >= pl.tc + 0.2 - RISE) this.jump(p); }
      else if (me && (stick > 0.12 || this.level.assist === 0 && !(this.phase === 'serve' && p !== this.server) || this.phase === 'serve' && p === this.server && this.phaseT > 0.7)) { vx = p.mx * RUN; vz = p.mz * RUN; }
      else {
        const mine = pl && pl.who === p; let k = me ? (this.level.assist === 2 ? 5 : mine ? 3.8 : 2.6) : 4.7 + 1.5 * sk; if (this.phase === 'serve' || this.phase === 'point') k = 3.6;
        const [tx, tz] = this.spot(p), dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz);
        if (d > 0.06 && !(p.react > 0 && !me)) { const v = min(k, d * 7); vx = dx / d * v; vz = dz / d * v; }
      }
      if (p.stun > 0) { vx *= 0.12; vz *= 0.12; }
      if (this.phase === 'rally' && this.time < p.restAt + 0.9 && !(pl && pl.who === p)) { const k = clamp((this.time - p.restAt) / 0.9, 0, 1); vx *= k; vz *= k; } // 서브 동작을 마친 뒤 천천히 걸어 들어온다
      { // 공이 멀면 몸을 날려 미끄러진다. 사람은 눌렀을 때, 컴퓨터는 솜씨에 따라
        const t = pl && pl.tc - this.time, d = pl ? hypot(pl.x - p.x, pl.z - p.z) : 0;
        if (!p.slide && this.phase === 'rally' && pl && pl.who === p && (pl.type === 'recv' || pl.low) && !pl.leave && !fly && p.y <= 0 && p.stun <= 0 && t > 0.05 && t < 0.42 && d > 1.5 && d < 4.4 && d - (me ? 4.2 : 5.4) * t > 0.75 && (me ? p.arm : pl.dash ?? (pl.dash = this.rnd() < 0.3 + 0.5 * sk && d < 3.4))) {
          const v = min(11, (d - 1.3) / t); p.slide = { x: (pl.x - p.x) / d * v, z: (pl.z - p.z) / d * v, plan: pl, at: pl.tc, end: pl.tc + 0.55 }; this.ev('slide', { p: p.id });
        }
        const q = p.slide; if (q) { const k = this.time > q.at ? Math.exp(-(this.time - q.at) * 5.5) * 0.75 : 1; vx = q.x * k; vz = q.z * k; p.vx = vx; p.vz = vz; if (this.time > q.end || this.phase === 'serve') { p.slide = null; if (p.stun <= 0) p.stun = 0.35; } }
      }
      if (!me && this.phase === 'rally' && pl && p.y <= 0) {
        if (pl.who === p && pl.type === 'attack' && this.time >= pl.tc - riseOf(pl) && hypot(p.x - pl.x, p.z - pl.z) < 1.4) this.jump(p);
        if (pl.block && pl.block.p === p && this.time >= pl.block.at && abs(p.z) < 1.2) this.jump(p);
      }
      if (p.jumpAt && this.time >= p.jumpAt) this.jump(p);
      const near = pl && hypot(pl.x - p.x, pl.z - p.z), left = pl && pl.tc - this.time, ready = me && pl && pl.who === p && p.y <= 0 && (pl.type === 'attack' && left < 0.6 && near < 1.3 || pl.type === 'set' && left < 1 && near < 0.9); // 자리를 잡았으면 스틱은 보낼 곳을 고르는 데 쓰인다
      if (me && pl && pl.who === p && !p.stun && !p.slide && (ready || p.arm && p.y <= 0 && near < 1.5)) { const dx = pl.x - p.x, dz = pl.z + (pl.type === 'attack' ? p.s * 0.35 : 0) - p.z, d = hypot(dx, dz); vx = vz = 0; if (d > 0.05) { const v = min(3.4, d * 8); vx = dx / d * v; vz = dz / d * v; } } // 눌렀으면 공 쪽으로 끌어 준다
      const a = p.y > 0 ? 5 : 13, f = min(1, a * dt); if (!(me && p.y > 0)) { p.vx += (vx - p.vx) * f; p.vz += (vz - p.vz) * f; }
      p.x = clamp(p.x + p.vx * dt, -W - 3, W + 3); p.z = p.s * clamp((p.z + p.vz * dt) * p.s, 0.35, L + 3);
      if (this.phase === 'serve' && p === this.server) { p.x = clamp(p.x, -W + 0.3, W - 0.3); const to = L + (p.serveType === 'jump' ? RUNUP : 0.45), z = abs(p.z); if (this.gauge < 0 && this.phaseT > 0.7) { const d = clamp(to - z, -4 * dt, 4 * dt); p.z = p.s * (z + d); p.vz = abs(d) > dt ? p.s * Math.sign(d) * 3 : 0; } }
      for (const o of this.mates(p)) { const dx = p.x - o.x, dz = p.z - o.z, d = hypot(dx, dz); if (d < 0.8 && d > 0.001) { const k = (0.8 - d) / d / 2; p.x += dx * k; p.z += dz * k; } }
      if (p.y > 0) { p.y += p.vy * dt - PG * dt * dt / 2; p.vy -= PG * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; this.ev('land', { p: p.id }); if (p.again > this.time) { p.again = 0; this.jump(p); } } }
    }
    // 화면에 보여 줄 고리: 0 이 되는 순간이 누를 때
    cue(id) { const pl = this.plan; if (!pl || pl.who.id !== id) return null; const p = pl.who, now = judge(pl.type === 'attack' ? p.y > 0 ? 'air' : 'jump' : 'touch', pl.tc - this.time + (pl.type === 'attack' && p.y <= 0 ? RISE - riseOf(pl) : 0)); const arm = p.arm && !(p.arm.jump && p.y > 0) && p.arm; return { g: arm ? arm.g : now.g, x: pl.x, z: pl.z, type: pl.type, call: pl.call, in: pl.tc - (pl.type === 'attack' ? riseOf(pl) : LEAD[pl.type]) - this.time, n: pl.n, lead: pl.tc - this.time, out: this.land && this.land.out && pl.n === 0 && this.lastTeam !== pl.team, armed: !!arm }; }
  }
  const api = { Match, W, L, NET, R, G, LEVEL, TEAM, RISE, SERVE, BEST, NEAR, SAFE, ULT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);

// 빅발리볼 규칙과 큰 공의 움직임. 화면 코드는 없다. 우리 편(0)은 z>0, 상대(1)는 z<0 에 선다
const BV = (() => {
  'use strict';
  const { abs, min, max, hypot, sign, random: rnd } = Math;
  // 배드민턴 코트(미터): 반 너비, 반 길이. 네트 1.55m, 공 지름 50cm
  const W = 3.05,
    L = 6.7,
    NET = 1.55,
    BR = 0.25,
    G = 8.8,
    DRAG = 0.115, // 크고 가벼운 공이라 공기에 금방 느려진다
    DT = 1 / 120,
    MAX = 5; // 한 팀이 이어 칠 수 있는 횟수
  const clamp = (v, a, b) => max(a, min(b, v));
  const spread = () => rnd() + rnd() + rnd() - 1.5;

  // 상대 실력: 빠르기, 반응, 받는 솜씨, 공격 실수, 빈 곳 보기, 아웃 알아보기, 블로킹 / 도움: 내 선수가 스스로 달리는 정도, 누르는 박자의 너그러움
  const LEVEL = {
    easy: { sp: 2.7, react: 0.42, skill: 0.0, err: 0.75, smart: 0.15, eye: 0.35, block: 0.05, pow: 0.86, assist: 1, win: 1.45, help: true, gauge: 1.9 },
    normal: { sp: 3.2, react: 0.32, skill: 0.11, err: 0.55, smart: 0.5, eye: 0.7, block: 0.18, pow: 0.95, assist: 0.88, win: 1.12, help: true, gauge: 1.55 },
    hard: { sp: 3.8, react: 0.22, skill: 0.22, err: 0.4, smart: 0.8, eye: 0.92, block: 0.26, pow: 1.03, assist: 0.74, win: 0.9, help: false, gauge: 1.3 },
  };
  // 서는 자리 [x, z]. 앞사람부터
  const SLOTS = {
    6: [[0, 1.75], [-2.05, 1.95], [2.05, 1.95], [-1.95, 4.75], [0, 5.25], [1.95, 4.75]],
    4: [[0, 1.75], [-1.85, 3.3], [1.85, 3.3], [0, 5.3]],
  };

  function fly(b, dt) {
    const k = DRAG * hypot(b.vx, b.vy, b.vz) * dt;
    b.vx -= b.vx * k;
    b.vz -= b.vz * k;
    b.vy -= b.vy * k + G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
  }
  // 네트: 아래쪽에 맞으면 떨어지고, 윗줄에 스치면 느려져 넘어간다
  function netting(b, z0) {
    if (abs(z0) < 0.22 || abs(b.z) >= 0.22 || abs(b.x) > W + 0.3) {
      if (z0 * b.z >= 0 || abs(z0) < 0.22) return '';
    }
    if (b.y > NET + 0.2) return '';
    const s = sign(z0);
    if (b.y > NET - 0.02) {
      b.vy = max(b.vy, 0) + 1.7;
      b.vz = -s * max(0.9, abs(b.vz) * 0.35);
      b.z = s * 0.2;
      return 'graze';
    }
    b.z = s * 0.23;
    b.vz = s * abs(b.vz) * 0.22;
    b.vx *= 0.5;
    return 'net';
  }
  // 높이 vy 로 띄웠을 때 to 에 닿는 옆 빠르기를 되풀이해서 찾는다
  function arc(b, to, vy, yT) {
    const dx = to.x - b.x,
      dz = to.z - b.z,
      D = hypot(dx, dz) || 0.01;
    let v = D / 1.1;
    for (let n = 0; n < 9; n++) {
      const q = { x: 0, y: b.y, z: 0, vx: v, vy, vz: 0 };
      for (let i = 0; i < 300; i++) {
        fly(q, 1 / 60);
        if (q.vy < 0 && q.y <= yT) break;
      }
      v *= clamp(D / max(0.05, q.x), 0.5, 2);
    }
    b.vx = (dx / D) * v;
    b.vz = (dz / D) * v;
    b.vy = vy;
  }
  // 꼭대기 높이가 h 가 되는 vy
  const lift = (y, h) => {
    let vy = Math.sqrt(2 * G * max(0.15, h - y));
    for (let n = 0; n < 4; n++) {
      const q = { x: 0, y, z: 0, vx: 1.5, vy, vz: 0 };
      while (q.vy > 0) fly(q, 1 / 60);
      vy *= Math.sqrt(max(0.15, h - y) / max(0.05, q.y - y));
    }
    return vy;
  };
  // 세게: 옆 빠르기를 정해 두고 to 에 떨어지는 vy 를 찾는다. 네트에 걸리면 조금 느리게 다시
  function drive(b, to, speed) {
    const dx = to.x - b.x,
      dz = to.z - b.z,
      D = hypot(dx, dz) || 0.01,
      nz = (abs(b.z) / abs(dz)) * D;
    for (let sp = speed; ; sp *= 0.93) {
      let lo = -9,
        hi = 9,
        clear = 9;
      for (let n = 0; n < 12; n++) {
        const vy = (lo + hi) / 2,
          q = { x: 0, y: b.y, z: 0, vx: sp, vy, vz: 0 };
        clear = 9;
        for (let i = 0; i < 240 && q.y > BR; i++) {
          const x0 = q.x;
          fly(q, 1 / 60);
          if (x0 < nz && q.x >= nz - 0.22) clear = min(clear, q.y - NET);
        }
        if (q.x > D) hi = vy;
        else lo = vy;
      }
      if (clear > 0.24 || sp < 3.5) {
        b.vx = (dx / D) * sp;
        b.vz = (dz / D) * sp;
        b.vy = (lo + hi) / 2;
        return;
      }
    }
  }

  class Match {
    constructor(o = {}) {
      Object.assign(this, { size: 6, target: 7, sets: 1, level: 'normal', auto: false, drill: null }, o);
      this.lv = { ...LEVEL[this.level], ...(o.tune || {}) };
      const slot = SLOTS[this.size];
      this.players = [];
      for (const team of [0, 1])
        slot.forEach(([x, z], i) => {
          const d = team ? -1 : 1;
          this.players.push({ id: this.players.length, team, i, front: z < 2.5, hx: x * d, hz: z * d, x: x * d, z: z * d, y: 0, vy: 0, vx: 0, vz: 0, stop: 0, cool: 0 });
        });
      this.team = [this.players.slice(0, this.size), this.players.slice(this.size)];
      this.score = [0, 0];
      this.won = [0, 0]; // 이긴 세트
      this.setNo = 1;
      this.cap = this.target + 2; // 듀스는 두 점 차, 상한은 목표보다 2점 위 (15점이면 17점)
      this.first = this.serveTeam = o.first ?? 0;
      this.order = [this.size - 2, this.size - 2]; // 팀마다 서브할 사람
      this.ball = { x: 0, y: 1, z: L, vx: 0, vy: 0, vz: 0 };
      this.stick = { x: 0, y: 0 };
      this.time = this.hitAt = 0;
      this.ev = [];
      this.stat = { hits: 0, perfect: 0, five: 0, block: 0, longest: 0, faults: {} };
      this.begin(true);
    }
    emit(k, d = {}) {
      this.ev.push({ k, ...d });
    }
    mine(p) {
      return p.team === 0 && !this.auto;
    }
    begin(snap) {
      this.phase = 'ready';
      this.phaseT = 0;
      this.hits = 0; // 랠리 전체
      this.touch = 0; // 이 팀이 이어 친 횟수
      this.hands = new Set(); // 이번에 공을 만진 사람
      this.last = this.plan = this.want = this.wall = this.blk = this.result = this.pick = null;
      this.netted = false;
      this.gauge = 0;
      this.power = 0;
      this.served = true;
      this.server = this.team[this.serveTeam][this.order[this.serveTeam] % this.size];
      this.lastTeam = this.serveTeam;
      const s = this.server,
        d = s.team ? -1 : 1;
      s.sx = clamp(s.hx, -1.4, 1.4);
      for (const p of this.players) {
        p.stop = p.cool = 0;
        if (snap) [p.x, p.z] = p === s ? [s.sx, d * 6.4] : [p.hx, p.hz];
      }
      this.emit('begin');
    }
    predict() {
      const b = { ...this.ball },
        out = [];
      let net = false;
      for (let t = 0; t < 5; t += 1 / 60) {
        const z0 = b.z;
        fly(b, 1 / 60);
        if (netting(b, z0) === 'net') net = true;
        if (b.y < BR) break;
        out.push({ t: this.time + t, x: b.x, y: b.y, z: b.z, vy: b.vy, v: hypot(b.vx, b.vy, b.vz) });
      }
      return { pts: out, land: { x: b.x, z: b.z, t: this.time + out.length / 60 }, net };
    }
    inside(q) {
      return abs(q.x) <= W + 0.06 && abs(q.z) <= L + 0.06;
    }
    speed(p) {
      return p.team ? this.lv.sp : 3.7;
    }
    // 누가, 언제, 어떤 자세로 공을 만날지
    makePlan() {
      const P = this.predict(),
        land = P.land,
        team = land.z > 0 ? 0 : 1,
        d = team ? -1 : 1,
        same = team === this.lastTeam;
      this.path = P;
      this.plan = null;
      this.blk = null;
      if (same && (this.touch >= MAX || this.served)) return;
      if (this.drill && team) return;
      const tc = same ? this.touch : 0,
        only = this.drill && this.drill.kind;
      let best = null;
      for (const p of this.team[team]) {
        if (same && p === this.last) continue;
        const sp = this.speed(p),
          rt = same ? (this.wild ? 0.5 : 0.05) : p.team ? this.lv.react : 0.18;
        for (let i = 4; i < P.pts.length; i += 2) {
          const q = P.pts[i],
            t = q.t - this.time;
          if (q.vy > 0 || q.z * d < 0.3 || q.y > 2.24) continue;
          const near = abs(q.z) < 2.9 && tc > 0;
          const kind = q.y > (near ? 2.06 : 1.9) && q.y < (near ? 2.22 : 2.06) ? 'over' : q.y > 0.82 && q.y < 1.02 ? 'under' : q.y > 0.42 && q.y < 0.58 ? 'dive' : '';
          if (!kind || (only && only !== kind)) continue;
          const back = kind === 'over' ? 0.24 : kind === 'under' ? 0.5 : 0.95,
            body = { x: q.x, z: d * max(0.55, abs(q.z) + back) },
            run = hypot(body.x - p.x, body.z - p.z),
            need = max(0, run - 0.12) / sp + rt,
            fast = q.v > 6.6;
          let c = t * 0.35 + run * 0.12 + (kind === 'dive' ? 1.1 : kind === 'over' ? (fast ? 0.75 : 0) : fast ? 0 : 0.35);
          if (need > t) c += 1.6 + (need - t) * 7;
          if (p === this.pick) c -= 0.5;
          if (same && this.hands.has(p.id)) c += 0.12;
          if (!best || c < best.c) best = { c, who: p, kind, t: q.t, x: q.x, y: q.y, z: q.z, v: q.v, body, late: need - t };
        }
      }
      if (!best) return;
      best.team = team;
      best.tc = tc;
      best.same = same;
      if (!same && !this.inside(land)) {
        best.out = true;
        if (!this.mine(best.who) && rnd() < this.lv.eye) best.leave = true;
      }
      if (!this.mine(best.who) && !best.leave) best.act = this.think(best);
      this.plan = best;
      // 상대가 네트 앞에서 때리려 하면 앞사람이 막으러 간다
      if (best.act && best.act.type === 'spike' && best.kind === 'over' && abs(best.z) < 2.9) {
        const foe = this.team[1 - team].filter((p) => p.front || this.size === 4);
        const w = foe.reduce((a, p) => (abs(p.x - best.x) + abs(p.z) * 0.3 < abs(a.x - best.x) + abs(a.z) * 0.3 ? p : a));
        this.blk = { who: w, t: best.t, x: best.x, z: -d * 0.5 };
      }
    }
    // 컴퓨터의 선택: 몇 번 이어 주고, 언제 넘길까
    think(pl) {
      const p = pl.who,
        near = abs(pl.z) < 2.9,
        n = pl.tc + 1; // 이번이 몇 번째
      let type = 'pass';
      if (n >= MAX) type = 'spike';
      else if (n >= 3 && near && pl.kind === 'over') type = rnd() < 0.62 ? 'spike' : 'pass';
      else if (n === 4) type = rnd() < 0.3 ? 'spike' : 'pass';
      if (this.served && n === 1) type = 'pass';
      return { type, soft: rnd() < 0.27, aim: this.gap(p, p.team ? this.lv.smart : 0.6) };
    }
    gap(p, smart) {
      const foes = this.team[1 - p.team],
        d = p.team ? 1 : -1;
      let to = { x: (rnd() - 0.5) * 4.4, z: d * (2.8 + rnd() * 3) };
      if (rnd() < smart) {
        let far = -1;
        for (const x of [-2.3, -1, 1, 2.3])
          for (const z of [3.3, 5.8]) {
            const f = min(...foes.map((q) => hypot(q.x - x, q.z - d * z))) + rnd() * 0.5;
            if (f > far) (far = f), (to = { x, z: d * z });
          }
      }
      return to;
    }
    // 이어 줄 짝: 막대를 기울인 쪽. 그냥 두면 아직 안 만진 앞사람에게
    mate(p, sx = 0, sy = 0, n = this.touch) {
      const d = p.team ? -1 : 1,
        ai = p.team || this.auto, // n 은 이번이 몇 번째인지
        aim = hypot(sx, sy) > 0.3;
      let best = null,
        bs = -99;
      for (const q of this.team[p.team]) {
        if (q === p) continue;
        const dx = q.hx * 0.7 + q.x * 0.3 - p.x,
          dz = q.hz * 0.7 + q.z * 0.3 - p.z,
          D = hypot(dx, dz) || 1;
        let s = 0;
        if (aim) s = ((dx * sx - dz * sy) / D) * 2 - D * 0.08;
        else {
          s = (this.hands.has(q.id) ? 0 : 1.7) - D * 0.1 + (ai ? rnd() * 0.8 : 0);
          if (n > 1 || ai) s += q.front ? 1.4 : 0;
          else s += q.front ? 0 : 0.6; // 첫 번째는 뒷사람끼리, 그다음부터 앞으로
        }
        if (s > bs) (bs = s), (best = q);
      }
      return best;
    }
    spotOf(q, high) {
      const d = q.team ? -1 : 1,
        z = clamp(abs(q.hz) * 0.75 + abs(q.z) * 0.25, 1.15, 5.4);
      return { x: clamp(q.hx * 0.75 + q.x * 0.25, -2.4, 2.4), z: d * (z - (high && z < 2.6 ? 0.45 : 0.15)) };
    }

    // ---- 치기 ----
    strike(p, type, q, o = {}) {
      const b = this.ball,
        d = p.team ? -1 : 1,
        human = this.mine(p),
        pl = this.plan || { kind: 'under', tc: 0 },
        first = this.served && p.team !== this.lastTeam,
        inV = hypot(b.vx, b.vy, b.vz);
      if (p.team !== this.lastTeam) {
        this.touch = 0;
        this.hands = new Set();
      }
      this.touch++;
      this.hits++;
      this.hands.add(p.id);
      const n = this.touch,
        charge = this.hands.size,
        E = [1.9, 0.75, 0.32, 0.1][q];
      let kind = pl.kind,
        bad = '';
      if (type === 'pass' && n >= MAX && (this.lv.help || !human)) {
        type = 'spike'; // 다섯 번째는 꼭 넘긴다
        if (human) this.emit('note', { why: 'five' });
      }
      if (type === 'spike' && first && kind === 'over') {
        if (this.lv.help || !human) {
          type = 'pass';
          this.emit('note', { why: 'recv' });
        } else bad = 'recv';
      }
      let power = 0;
      if (type === 'pass') {
        const m = o.mate || this.mate(p, o.sx, o.sy),
          to = this.spotOf(m, n >= 1);
        this.pick = m;
        if (q === 0) {
          // 빗맞은 공은 엉뚱한 데로 튄다. 그래도 크고 느려서 따라가 살릴 수 있다
          to.x = clamp(b.x + spread() * 6.5, -5.4, 5.4);
          to.z = d * clamp(abs(b.z) + spread() * 4.6 + 0.8, 0.5, 9);
          this.pick = null;
        } else {
          to.x = clamp(to.x + spread() * E, -2.7, 2.7);
          to.z = d * clamp(abs(to.z) + spread() * E, 0.75, 6);
        }
        arc(b, to, lift(b.y, q === 0 ? max(b.y + 0.25, 0.95 + rnd() * 1.5) : q === 1 ? 3.35 : 3.1), q === 0 ? 0.6 : 2.15);
      } else {
        const near = abs(b.z) < 4,
          to = { ...(o.aim || this.gap(p, 0.7)) },
          e = human ? E : this.lv.err * (0.7 + charge * 0.08);
        to.x += spread() * e;
        to.z += spread() * e * 1.15 - d * (human && q === 1 ? rnd() * 0.5 : 0);
        if (kind === 'over' && near && !o.soft) {
          kind = 'spike';
          power = (human ? [0.7, 0.86, 1, 1.12][q] : p.team ? this.lv.pow : 1) * (8.2 + charge * 1.45) * (abs(b.z) > 2.9 ? 0.92 : 1);
          if (q === 0) {
            if (human && abs(b.z) < 1.5 && rnd() < 0.5) bad = 'touch';
            else if (rnd() < 0.5) to.z = -d * (L + 0.6 + rnd());
          }
          drive(b, to, power);
          if (q === 0 && !bad && rnd() < 0.5) b.vy -= 2.2;
          if (human && charge >= min(MAX, this.size)) this.stat.five++;
        } else {
          kind = kind === 'over' ? 'send' : 'bumpover';
          const deep = clamp(abs(to.z), 2, 7.2);
          arc(b, { x: to.x, z: -d * (o.soft ? min(deep, 2.4) : deep) }, lift(b.y, max(b.y + 0.4, o.soft ? 2.6 : 3.2)), BR);
          if (q === 0) b.vz *= 0.7;
        }
        this.pick = null;
      }
      if (abs(b.z) < 0.24) b.z = d * 0.24;
      this.power = power;
      this.charge = charge;
      this.edge = human ? [0, 0, 0.05, 0.14][q] : 0;
      this.wild = type === 'pass' && q === 0;
      this.lastType = type;
      this.served = false;
      this.netted = false;
      this.lastTeam = p.team;
      this.last = p;
      this.hitAt = this.time;
      p.stop = kind === 'dive' ? 0.75 : 0.22;
      p.cool = 0.3;
      if (kind === 'spike') p.vy = max(p.vy, 0.6);
      if (human) {
        this.stat.hits++;
        if (q === 3) this.stat.perfect++;
      }
      this.wall = null;
      this.emit('hit', { p, kind, type, q, n, charge, power, inV, x: b.x, y: b.y, z: b.z });
      if (bad) return this.end(1 - p.team, bad, p);
      if (kind === 'spike') this.blockTry(p, charge);
      this.makePlan();
    }
    // 블로킹: 상대가 때리는 순간에 맞춰 뛰면 공이 네트 위에서 막힌다
    blockTry(p, charge) {
      const B = this.blockAt,
        team = 1 - p.team,
        human = team === 0 && !this.auto;
      this.blockAt = null;
      if (human) {
        if (!B) return;
        const e = abs(B.at - this.time) / this.lv.win,
          q = e < 0.09 ? 3 : e < 0.19 ? 2 : e < 0.32 ? 1 : 0;
        this.emit('timing', { q, early: B.at < this.time, block: true });
        if (q && abs(B.who.x - this.ball.x) < 1.1) this.wall = { who: B.who, q };
      } else {
        const w = this.team[team].filter((q) => abs(q.z) < 2.4).sort((a, c) => abs(a.x - this.ball.x) - abs(c.x - this.ball.x))[0];
        if (!w || abs(w.x - this.ball.x) > 1.3 || rnd() > (team ? this.lv.block : 0.2) * (1.25 - charge * 0.13) * (this.drill ? 0 : 1)) return;
        this.wall = { who: w, q: rnd() < 0.45 ? 3 : 2 };
        w.vy = 2.6;
        this.emit('jump', { p: w });
      }
    }
    blocked() {
      const { who: p, q } = this.wall,
        b = this.ball,
        d = p.team ? -1 : 1;
      this.wall = null;
      this.touch = 1; // 블로킹도 한 번으로 센다
      this.hits++;
      this.hands = new Set([p.id]);
      this.last = p;
      this.lastTeam = p.team;
      this.hitAt = this.time;
      this.pick = null;
      p.stop = 0.4;
      const kill = (q === 3 && rnd() < 0.75) || (q === 2 && rnd() < 0.45);
      b.z = d * 0.24 * (kill ? -1 : 1);
      if (kill) Object.assign(b, { vx: b.vx * 0.3 + spread(), vz: -d * (2.6 + rnd() * 2), vy: -0.6 });
      else Object.assign(b, { vx: b.vx * 0.35, vz: d * (1.2 + rnd() * 1.8), vy: 4.6 });
      if (this.mine(p)) this.stat.block++;
      this.power = 0;
      this.wild = false;
      this.lastType = 'block';
      this.emit('block', { p, q, kill, x: b.x, y: b.y, z: b.z });
      this.makePlan();
    }
    serve(p, q, aim, over = 0) {
      const d = p.team ? -1 : 1,
        b = this.ball;
      this.phase = 'rally';
      this.hits = this.touch = 1;
      this.lastTeam = p.team;
      this.last = p;
      this.hitAt = this.time;
      this.served = true;
      this.wild = false;
      this.lastType = 'serve';
      Object.assign(b, { x: p.x - d * 0.1, y: 1.0, z: p.z - d * 0.5 });
      const depth = over ? 7.4 + over * 1.6 : [1, 3.4, 4.7, 5.6][q],
        e = this.mine(p) ? 0.12 : p.team ? this.lv.err * 0.7 : 0.4;
      arc(b, { x: clamp(aim * 2.3 + spread() * e, -2.75, 2.75), z: -d * (depth + spread() * e) }, lift(1, q === 0 && !over ? 2.0 : 3.3), BR);
      if (q === 0 && !over) b.vz *= 0.8;
      p.stop = 0.3;
      this.emit('hit', { p, kind: 'serve', type: 'serve', q, n: 1, charge: 0, power: 0, inV: 0, x: b.x, y: b.y, z: b.z });
      this.makePlan();
    }

    // 교실: 연습 공을 하나 띄워 준다
    feed(id) {
      this.begin(true);
      const foe = this.team[1][0],
        b = this.ball;
      this.phase = 'rally';
      this.served = false;
      this.hits = 3;
      this.touch = 1;
      this.hitAt = this.time;
      const toss = (p, from, to, h, yT) => {
        this.lastTeam = p.team;
        this.last = p;
        Object.assign(b, from);
        arc(b, to, lift(b.y, h), yT);
        this.emit('hit', { p, kind: 'over', type: 'pass', q: 2, n: 1, charge: 1, power: 0, inV: 0, ...from });
        this.makePlan();
      };
      if (id === 'attack') {
        const s = this.team[0][0],
          x = rnd() < 0.5 ? -1 : 1;
        this.hands = new Set([s.id, 3, 4].slice(0, this.size > 4 ? 3 : 2));
        this.touch = 2;
        this.pick = this.team[0][x < 0 ? 1 : 2];
        toss(s, { x: 0, y: 2.1, z: 1.6 }, { x: x * 1.75, z: 1.35 }, 3.3, 2.25);
        this.touch = 2;
      } else if (id === 'block') {
        const s = this.team[1][0],
          x = (rnd() - 0.5) * 2.4;
        this.drill.foe = true;
        const dr = this.drill;
        this.drill = null;
        this.touch = 3;
        toss(s, { x: 0.8, y: 2.1, z: -1.8 }, { x, z: -1.2 }, 3.5, 2.25);
        this.touch = 3;
        this.drill = dr;
        if (this.plan) {
          this.plan.act = { type: 'spike', aim: { x: x * 0.8, z: 4.6 } };
          const w = this.team[0].slice(0, 3).reduce((a, p) => (abs(p.x - x) < abs(a.x - x) ? p : a));
          this.blk = { who: w, t: this.plan.t, x: this.plan.x, z: 0.5 };
        }
      } else {
        const p = this.team[0][id === 'under' ? this.size - 2 : 0],
          to = { x: p.hx + (rnd() - 0.5) * 1.1, z: id === 'under' ? 4.5 : id === 'five' ? 4.4 : 2.6 };
        toss(foe, { x: foe.x, y: 1.9, z: foe.z }, to, id === 'over' ? 3.7 : 3.1, id === 'under' ? 0.95 : 2);
      }
    }

    // 사람이 단추를 눌렀다. pass 이어 주기, spike 넘기기·때리기·블로킹
    press(type) {
      if (this.auto) return false;
      if (this.phase === 'serve' && this.server.team === 0) {
        const g = this.gauge,
          z = this.zone(),
          over = g > z[3] ? (g - z[3]) * 2.5 : 0,
          q = over ? 1 : g >= z[1] && g <= z[2] ? 3 : g >= z[0] ? 2 : g > z[0] - 0.2 ? 1 : 0;
        this.emit('timing', { q: over ? 0 : q, serve: true, over: !!over });
        this.serve(this.server, q, this.stick.x, over);
        return true;
      }
      if (this.phase !== 'rally') return false;
      const k = this.blk;
      if (k && k.who.team === 0 && type === 'spike' && !this.blockAt) {
        this.blockAt = { who: k.who, at: this.time };
        k.who.vy = 2.6;
        k.who.stop = 0.45;
        this.emit('jump', { p: k.who });
        return true;
      }
      const pl = this.plan;
      if (!pl || pl.team !== 0 || pl.who.cool > 0) return false;
      this.want = { type, at: this.time, told: false };
      return true;
    }
    zone() {
      const w = this.level === 'easy' ? 0.06 : this.level === 'hard' ? -0.03 : 0;
      return [0.5 - w, 0.66 - w / 2, 0.8 + w / 2, 0.9 + w / 3];
    }
    aimOf(p) {
      const s = this.stick;
      if (hypot(s.x, s.y) < 0.3) return this.gap(p, 0.75);
      return { x: s.x * 2.5, z: -(4.5 + s.y * 1.5) };
    }
    human() {
      const w = this.want,
        pl = this.plan,
        b = this.ball;
      if (!pl || pl.team !== 0) {
        this.want = null;
        return;
      }
      const p = pl.who;
      if (!w) {
        // 못 누르고 지나갔으면 더 낮은 곳에서 한 번 더 기회가 있다
        if (this.time > pl.t + 0.2 * this.lv.win && !pl.out) this.makePlan();
        else if (this.time > pl.t + 0.3) this.makePlan();
        return;
      }
      const k = this.lv.win * (1 - min(0.3, max(0, pl.v - 6) * 0.06)),
        early = pl.t - w.at;
      if (abs(early) < 0.42 * k) {
        const e = abs(early);
        let q = e < 0.09 * k ? 3 : e < 0.2 * k ? 2 : e < 0.32 * k ? 1 : 0;
        const far = hypot(pl.body.x - p.x, pl.body.z - p.z);
        if (far > 0.55) q = min(q, far > 1 ? 0 : 1);
        if (!w.told) {
          w.told = true;
          this.emit('timing', { q, early: early > 0 });
        }
        if (this.time < pl.t - DT) return;
        this.want = null;
        if (far < 1.35) return this.strike(p, w.type, q, { sx: this.stick.x, sy: this.stick.y, aim: this.aimOf(p) });
        this.emit('whiff', { p, far: true });
        p.cool = 0.25;
        return this.makePlan();
      }
      if (this.time - w.at > 0.1) {
        this.want = null;
        p.cool = 0.22;
        this.emit('whiff', { p, early: early > 0 });
      }
    }

    end(win, why, by) {
      if (this.phase !== 'rally') return;
      this.phase = 'dead';
      this.phaseT = 0;
      this.stat.longest = max(this.stat.longest, this.hits);
      this.plan = this.want = this.blk = this.wall = this.blockAt = null;
      if (by && by.team === 0) this.stat.faults[why] = (this.stat.faults[why] || 0) + 1;
      const swap = win !== this.serveTeam;
      this.winner = null;
      let setWin = null;
      if (!this.drill) {
        this.score[win]++;
        if (swap) {
          // 서브권을 가져온 팀은 다음 사람이 서브한다. 자리는 돌지 않는다
          this.serveTeam = win;
          this.order[win]++;
        }
        const [a, c] = this.score;
        if ((max(a, c) >= this.target && abs(a - c) >= 2) || max(a, c) >= this.cap) {
          setWin = a > c ? 0 : 1;
          this.won[setWin]++;
          if (this.won[setWin] > this.sets / 2) this.winner = setWin;
        }
      }
      this.result = { win, why, by, swap, setWin, n: this.touch, hits: this.hits, power: this.power, over: this.winner !== null };
      this.emit('end', this.result);
    }
    land() {
      const b = this.ball,
        side = b.z > 0 ? 0 : 1,
        l = this.lastTeam;
      this.emit('bounce', { x: b.x, z: b.z, v: -b.vy });
      if (this.phase !== 'rally') return;
      const srv = this.served;
      if (!this.inside(b)) return this.end(1 - l, srv ? 'serveOut' : this.lastType === 'pass' ? 'shank' : 'out', this.last);
      if (side === l) return this.end(1 - l, srv ? 'serveNet' : this.touch >= MAX ? 'five' : this.netted ? 'net' : 'drop', this.last);
      this.end(l, srv ? 'ace' : this.power ? 'spike' : 'score', null);
    }
    update(dt) {
      this.acc = (this.acc || 0) + min(dt, 0.1);
      while (this.acc >= DT) {
        this.acc -= DT;
        this.tick(DT);
      }
    }
    tick(dt) {
      const b = this.ball,
        s = this.server;
      this.time += dt;
      this.phaseT += dt;
      if (this.phase === 'ready' || this.phase === 'serve') {
        const d = s.team ? -1 : 1;
        Object.assign(b, { x: s.x + d * 0.12, y: 1, z: s.z - d * 0.4, vx: 0, vy: 0, vz: 0 });
        if (this.phase === 'ready' && this.phaseT > (this.wait ?? 1.3) && abs(s.z) > 6) {
          this.phase = 'serve';
          this.phaseT = 0;
          this.emit('serve');
        } else if (this.phase === 'serve') {
          if (this.mine(s)) {
            const c = (this.phaseT / this.lv.gauge) % 2;
            this.gauge = c < 1 ? c : 2 - c;
          } else if (this.phaseT > 0.8) this.serve(s, rnd() < 0.5 ? 2 : 3, (rnd() - 0.5) * 1.8);
        }
      } else {
        const z0 = b.z;
        fly(b, dt);
        if (this.wall && z0 * b.z <= 0.06 && this.phase === 'rally') this.blocked();
        const n = netting(b, z0);
        if (n) {
          this.emit('net', { x: b.x, y: b.y, v: z0 > 0 ? -3 : 3, graze: n === 'graze' });
          this.netted = n === 'net';
          this.wall = null;
          if (this.phase === 'rally') this.makePlan();
        }
        if (b.y < BR && b.vy < 0) {
          this.land();
          b.y = BR;
          b.vy = -b.vy * 0.62;
          b.vx *= 0.75;
          b.vz *= 0.75;
          if (b.vy < 0.5) b.vy = 0;
        }
        if (this.phase === 'rally') {
          const pl = this.plan,
            w = pl && (pl.act || (this.want && this.want.told !== undefined ? this.want : null));
          // 네트 앞에서 때릴 때는 미리 뛰어오른다
          if (w && !pl.jump && w.type === 'spike' && !w.soft && pl.kind === 'over' && abs(pl.z) < 4 && pl.t - this.time < 0.26 && !(this.served && !pl.same)) {
            pl.jump = true;
            pl.who.vy = 2.2;
            this.emit('jump', { p: pl.who });
          }
          if (pl && !pl.leave && pl.act && this.time >= pl.t && !pl.tried) {
            pl.tried = true;
            const p = pl.who,
              far = hypot(pl.body.x - p.x, pl.body.z - p.z);
            if (far < 1.05) {
              const skill = p.team ? this.lv.skill : 0.2,
                miss = max(0, (pl.v - 5) * 0.27) + (pl.kind === 'dive' ? 0.3 : 0) + far * 0.35 + max(0, this.hits - 8) * 0.045 + (this.size > 4 ? 0.26 : 0.12) + (this.power ? max(0, this.charge - 2) * 0.06 + this.edge : 0) - skill,
                q = rnd() > (pl.same ? (pl.kind === 'over' ? 0.012 : 0.06) + (pl.kind === 'dive' ? 0.25 : 0) + max(0, this.hits - 12) * 0.006 : miss) ? (rnd() < 0.5 ? 3 : 2) : 0;
              this.strike(p, pl.act.type, pl.same && rnd() < 0.05 - skill * 0.1 ? 1 : q, pl.act);
            } else {
              this.emit('whiff', { p, far: true });
              p.cool = 0.25;
              this.makePlan();
            }
          }
          if (this.phase === 'rally' && !this.auto) this.human();
        }
      }
      if (this.phase === 'dead' && this.phaseT > (this.pause ?? 2.7)) {
        if (this.winner !== null && !this.drill) {
          this.phase = 'over';
          this.phaseT = 0;
          this.emit('over', { win: this.winner });
        } else if (!this.hold) {
          if (this.result.setWin !== null) {
            this.setNo++;
            this.score = [0, 0];
            this.serveTeam = this.first = 1 - this.first;
            this.emit('set', { no: this.setNo });
          }
          this.begin();
        }
      }
      this.move(dt);
    }
    // 공이 없을 때 설 자리
    home(p) {
      const b = this.ball,
        d = p.team ? -1 : 1,
        ours = this.plan ? this.plan.team === p.team : b.z * d > 0;
      let x = p.hx + clamp(b.x * 0.16, -0.4, 0.4),
        z = abs(p.hz);
      if (ours && this.plan && this.plan.tc > 0) z -= p.front ? 0.2 : 0.55; // 우리 공격일 때는 뒷사람도 따라 올라온다
      else if (!ours && p.front) z += 0.25;
      return { x, z: d * z };
    }
    move(dt) {
      const st = this.stick,
        slow = this.time - this.hitAt < this.lv.react;
      for (const p of this.players) {
        p.cool = max(0, p.cool - dt);
        p.stop = max(0, p.stop - dt);
        if (p.vy || p.y > 0) {
          p.y += p.vy * dt;
          p.vy -= 8.5 * dt;
          if (p.y <= 0) p.y = p.vy = 0;
        }
        const pl = this.plan,
          go = pl && pl.who === p && !pl.leave && !(this.mine(p) && pl.out),
          bk = this.blk && this.blk.who === p;
        let sp = this.speed(p),
          to = null;
        if (this.phase === 'ready' || this.phase === 'serve') to = p === this.server ? { x: p.sx, z: (p.team ? -1 : 1) * 6.4 } : { x: p.hx, z: p.hz };
        else if (this.phase === 'rally') to = go ? pl.body : bk ? { x: this.blk.x, z: this.blk.z } : this.home(p);
        else if (this.phase === 'dead' && this.phaseT > 1.5) to = { x: p.hx, z: p.hz };
        let vx = 0,
          vz = 0;
        if (to) {
          const dx = to.x - p.x,
            dz = to.z - p.z,
            D = hypot(dx, dz);
          if (go && this.mine(p)) {
            // 막대를 달릴 쪽으로 밀면 더 빨리 뛴다
            const push = D > 0.05 ? (dx * st.x - dz * st.y) / D : 0;
            sp *= this.lv.assist + max(0, push) * 0.38;
          } else if (!go && !bk) sp *= 0.62;
          const v = min(sp, D * 7);
          if (D > 0.02) [vx, vz] = [(dx / D) * v, (dz / D) * v];
        }
        if (p.team && slow && go && !pl.same) [vx, vz] = [vx * 0.2, vz * 0.2];
        if (p.stop > 0 && this.phase === 'rally') [vx, vz] = [vx * 0.12, vz * 0.12];
        const a = 1 - Math.exp(-dt * 11);
        p.vx += (vx - p.vx) * a;
        p.vz += (vz - p.vz) * a;
        p.x = clamp(p.x + p.vx * dt, -5.5, 5.5);
        const d = p.team ? -1 : 1;
        p.z = d * clamp((p.z + p.vz * dt) * d, 0.42, 9);
      }
      // 같은 편끼리 겹치지 않게. 공을 칠 사람은 비켜서지 않는다
      for (const T of this.team)
        for (let i = 0; i < T.length; i++)
          for (let j = i + 1; j < T.length; j++) {
            const a = T[i],
              c = T[j],
              dx = c.x - a.x,
              dz = c.z - a.z,
              D = hypot(dx, dz) || 0.01;
            if (D > 0.8) continue;
            const k = ((0.8 - D) / D) * 0.25,
              w = this.plan && this.plan.who,
              ka = w === a ? 0 : w === c ? 2 : 1;
            a.x -= dx * k * ka;
            a.z -= dz * k * ka;
            c.x += dx * k * (2 - ka);
            c.z += dz * k * (2 - ka);
          }
    }
  }
  return { W, L, NET, BR, MAX, Match, LEVEL };
})();
if (typeof module !== 'undefined') module.exports = BV;

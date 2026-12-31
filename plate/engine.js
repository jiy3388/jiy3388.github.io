// 플레이트 야구 규칙과 공, 주자, 수비의 움직임. 화면 코드는 없다.
// 홈은 (0,0), 외야는 z<0, 1루는 x>0. 우리 팀은 0, 상대 팀은 1. 투수는 공격하는 팀의 선수다
const BB = (() => {
  'use strict';
  const { abs, min, max, hypot, sin, cos, atan2, PI, sqrt, random: rnd } = Math;
  const D = 12.6, // 베이스 사이(미터)
    S = D / Math.SQRT2,
    BR = 0.055,
    G = 9.8,
    DT = 1 / 120,
    FENCE = 27,
    WALL = 1.5,
    PZ = -8.2, // 투수가 굴리는 자리
    PLATE = { z0: -0.62, z1: -0.1, w: 0.36 },
    POP = 0.41, // 판에 맞고 떠서 치기 좋은 높이까지 걸리는 시간
    LEAD = 0.09; // 누른 뒤 배트가 공에 닿기까지
  // 수비용(흰색) 베이스와 주자용(주황색) 베이스. 0 은 홈
  const DEF = [[1.05, 0.25], [S, -S], [0, -2 * S], [-S, -S]],
    RUN = [[-1.75, 0.2], [S + 0.95, -S - 0.1], [0.1, -2 * S - 0.95], [-S - 0.95, -S - 0.1]],
    SPOT = [[2.7, 1.9], [S - 1.4, -S - 1.9], [3.1, -15], [-S + 1.7, -S - 2.3], [-7.6, -21.6], [7.4, -22]],
    ROLE = ['본루수', '1루수', '2루수', '3루수', '좌익수', '우익수'],
    BOX = [-0.98, 0.25];
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.86;
  const clamp = (v, a, b) => max(a, min(b, v));
  const dist = (a, x, z) => hypot(a.x - x, a.z - z);

  // win 치는 박자의 너그러움, sig 상대 타자의 박자 실수, pow 상대 타구의 힘, run 상대 주자 빠르기, fs 상대 수비 빠르기, react 반응, hand 던지기까지, err 실수
  const LEVEL = {
    easy: { win: 1.55, sig: 0.225, pow: 0.78, run: 3.5, fs: 3.8, react: 0.7, hand: 0.85, err: 0.15, grab: 0.55, help: true, mine: 6 },
    normal: { win: 1.3, sig: 0.17, pow: 0.87, run: 4.05, fs: 3.8, react: 0.62, hand: 0.78, err: 0.11, grab: 0.42, help: true, mine: 5.9 },
    hard: { win: 1.1, sig: 0.14, pow: 0.94, run: 4.25, fs: 4.05, react: 0.54, hand: 0.62, err: 0.06, grab: 0.32, help: false, mine: 5.8 },
  };

  function fly(b, dt) {
    if (b.roll) {
      const v = hypot(b.vx, b.vz),
        n = max(0, v - b.mu * dt);
      if (v > 0) (b.vx *= n / v), (b.vz *= n / v);
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y = BR;
      return 0;
    }
    b.vy -= G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    let hit = 0;
    if (b.y < BR && b.vy < 0) {
      hit = -b.vy;
      b.y = BR;
      b.vy *= -0.46;
      b.vx *= 0.8;
      b.vz *= 0.8;
      if (b.vy < 0.7) (b.vy = 0), (b.roll = true);
    }
    return hit;
  }
  // 외야 울타리: 튀기 전에 넘으면 홈런, 아니면 튕겨 나온다
  function wall(b, n) {
    const r = hypot(b.x, b.z);
    if (r < FENCE || b.z > 0) return 0;
    if (n === 0 && b.y > WALL) return 2;
    const nx = b.x / r,
      nz = b.z / r,
      v = b.vx * nx + b.vz * nz;
    if (v > 0) {
      b.vx -= nx * v * 1.35;
      b.vz -= nz * v * 1.35;
      b.x = nx * (FENCE - 0.02);
      b.z = nz * (FENCE - 0.02);
      return 1;
    }
    return 0;
  }

  class Match {
    constructor(o = {}) {
      Object.assign(this, { level: 'easy', innings: 3, auto: false, drill: null }, o);
      this.lv = { ...LEVEL[this.level], ...(o.tune || {}) };
      this.teams = [0, 1].map((t) => [0, 1, 2, 3, 4, 5].map((i) => ({ id: t * 6 + i, team: t, i, x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, sp: 4, role: '' })));
      this.all = this.teams.flat();
      this.score = [0, 0];
      this.line = [[], []];
      this.order = [0, 0];
      this.inning = 1;
      this.half = 0; // 0 초(우리 공격), 1 말
      this.outs = 0;
      this.on = []; // 베이스에 있는 주자 { p, base }
      this.ball = { x: 0, y: 1, z: PZ, vx: 0, vy: 0, vz: 0, mu: 0.4 };
      this.stick = { x: 0, y: 0 };
      this.time = 0;
      this.ev = [];
      this.stat = { hits: 0, homer: 0, outs: 0, fly: 0, dp: 0, perfect: 0 };
      this.setSide();
      if (!this.drill) this.next(true);
    }
    emit(k, d = {}) {
      this.ev.push({ k, ...d });
    }
    get bat() {
      return this.half;
    }
    get myBat() {
      return this.half === 0;
    }
    setSide() {
      this.off = this.teams[this.half];
      this.def = this.teams[1 - this.half];
      this.line[this.half][this.inning - 1] ??= 0;
      this.def.forEach((p, i) => {
        p.role = ROLE[i];
        [p.x, p.z] = SPOT[i];
      });
    }
    // 다음 타자
    next(fresh) {
      this.batter = this.off[this.order[this.half] % 6];
      this.pitches = 0;
      const busy = (p) => p === this.batter || this.on.some((r) => r.p === p);
      this.pitcher = [5, 4, 3, 2, 1, 0].map((i) => this.off[i]).find((p) => !busy(p));
      this.runners = this.on.map((r) => ({ ...r, s: 0, goal: r.base, live: true }));
      this.place(fresh);
      this.ready(true);
      this.emit('batter', { p: this.batter });
    }
    place() {
      let w = 0;
      for (const p of this.off) {
        const r = this.on.find((q) => q.p === p);
        p.role = p === this.batter ? '타자' : p === this.pitcher ? '투수' : r ? '주자' : '대기';
        if (p === this.batter) [p.x, p.z] = BOX;
        else if (p === this.pitcher) [p.x, p.z] = [0.25, PZ - 0.35];
        else if (r) [p.x, p.z] = RUN[r.base];
        else [p.x, p.z] = [-6.1 - (w % 2) * 0.5, 1.2 + w++ * 1.15];
        [p.tx, p.tz] = [p.x, p.z];
        p.vx = p.vz = 0;
        p.sp = this.half ? this.lv.run : this.lv.mine * 0.97;
      }
      this.def.forEach((p, i) => {
        [p.tx, p.tz] = SPOT[i];
        if (dist(p, p.tx, p.tz) > 7) [p.x, p.z] = SPOT[i];
        p.sp = this.half ? this.lv.mine : this.lv.fs;
      });
    }
    ready(first) {
      this.phase = 'ready';
      this.phaseT = 0;
      this.wait = first ? 1.7 : 0.9;
      this.swing = this.plan = this.holder = this.throw = this.want = this.out3 = null;
      this.pressT = -9;
      this.ai = null;
      this.caughtAll = false;
      this.go = 0;
      this.playRuns = 0;
      this.playOuts = 0;
      this.live = false;
      this.fair = this.caught = this.gone = false;
      this.bounces = 0;
      this.path = null;
      this.chaser = null;
      this.first = this.pitcher; // 공을 든 사람
      const b = this.ball;
      Object.assign(b, { x: 0, y: 0.9, z: PZ, vx: 0, vy: 0, vz: 0, roll: false });
    }
    // 굴리기. q 는 정확도(없으면 저절로), v 는 빠르기
    pitch(aim, v, mu = 0.35) {
      const b = this.ball,
        L = this.lv,
        wild = this.drill ? 0 : 0.04;
      const tx = aim ?? (rnd() < wild ? (rnd() < 0.5 ? -1 : 1) * (0.62 + rnd() * 0.3) : gauss() * 0.13);
      v = v ?? 5.3 + rnd() * (this.level === 'easy' ? 0.7 : 1.7) + (L.fast || 0);
      Object.assign(b, { x: 0, y: BR, z: PZ, roll: true, mu, vy: 0, vx: (tx * v) / -PZ, vz: v });
      this.phase = 'roll';
      this.phaseT = 0;
      this.miss = abs(tx) > PLATE.w;
      // 판에 닿는 때를 미리 안다
      let q = { ...b },
        t = 0;
      while (q.z < PLATE.z0 && t < 5) (fly(q, DT), (t += DT));
      this.popAt = this.time + t;
      this.best = this.popAt + POP;
      this.emit('roll', { v });
      if (this.half === 1 || this.auto || (this.drill && /run|roll/.test(this.drill.kind))) {
        const s = this.drill ? 0.03 : L.sig * (this.auto && !this.half ? 0.7 : 1);
        this.ai = this.miss ? 99 : this.best - LEAD + gauss() * s;
        this.aiKind = rnd() < 0.5 ? 'hard' : 'soft';
        this.aiAim = rnd() * 1.6 - 0.8;
      }
    }
    // 단추: 타격 hard/soft, 달리기 run, 잡기 catch, 던지기 {base}
    press(k) {
      if (this.phase === 'wind' && this.drill && this.drill.kind === 'roll') {
        const g = this.gauge,
          far = g > 0.74,
          slow = g < 0.36;
        this.pitch(clamp(this.stick.x * 0.9 + (far ? 0.7 * (rnd() < 0.5 ? -1 : 1) : gauss() * 0.08), -1.2, 1.2), 3.6 + g * 5, slow ? 1.9 : 0.35);
        if (slow) this.miss = true;
        this.rolled = far ? 'fast' : slow ? 'slow' : abs(this.stick.x) > 0.35 ? 'side' : 'good';
        this.ai = this.miss ? 99 : this.ai;
      } else if (k === 'hard' || k === 'soft') {
        if ((this.phase === 'roll' || this.phase === 'pop') && !this.swing && this.myBat && !this.auto) this.doSwing(k, this.stick.x);
        else if (this.live && this.myBat) this.press('run');
      } else if (k === 'run') {
        if (this.live && this.myBat && this.fair) this.advance();
      } else if (k === 'catch') {
        this.pressT = this.time;
        this.emit('try');
      } else if (typeof k === 'number' && this.live && !this.myBat) {
        this.want = k;
        this.emit('want', { base: k });
      }
    }
    doSwing(kind, aim) {
      const d = this.time + LEAD - this.best;
      this.swing = { kind, aim, d, at: this.time + LEAD, t: this.time, done: false };
      this.emit('swing', { kind });
    }
    contact() {
      const s = this.swing,
        w = this.half || this.auto ? 1.25 : this.lv.win,
        d = s.d,
        e = abs(d),
        q = this.phase !== 'pop' || this.miss ? 0 : e < 0.045 * w ? 3 : e < 0.095 * w ? 2 : e < 0.16 * w ? 1 : 0;
      s.done = true;
      s.q = q;
      if (!q) {
        this.emit('whiff', { early: d < 0, q });
        return;
      }
      const b = this.ball,
        hard = s.kind === 'hard',
        pow = this.half ? this.lv.pow : 1,
        r = rnd();
      let v, up; // 빠르기, 띄우는 각도(도)
      if (hard) {
        if (q === 3) (v = 15.4 + r * 2.7), (up = 21 + rnd() * 16);
        else if (q === 2) (v = 12.6 + r * 2.6), (up = 12 + rnd() * 30);
        else (v = 8.5 + r * 3), (up = rnd() < 0.5 ? -4 + rnd() * 10 : 48 + rnd() * 16);
      } else {
        if (q === 3) (v = 13.2 + r * 2), (up = 7 + rnd() * 9);
        else if (q === 2) (v = 11.2 + r * 2.4), (up = -3 + rnd() * 11);
        else (v = 6.5 + r * 3), (up = -5 + rnd() * 10);
      }
      if (this.drill && this.drill.kind === 'run') (v = 16.2), (up = 13), (s.aim = -0.02);
      v *= pow;
      const ang = s.aim * 30 + (d / (0.16 * w)) * 38 + gauss() * (q === 3 ? 3 : 7),
        a = (ang * PI) / 180,
        u = (up * PI) / 180;
      Object.assign(b, { roll: false, mu: 1.9, vx: sin(a) * cos(u) * v, vz: -cos(a) * cos(u) * v, vy: sin(u) * v });
      this.fair = abs(ang) < 45;
      this.phase = 'live';
      this.live = true;
      this.phaseT = 0;
      this.hitT = this.time;
      this.bounces = 0;
      this.pitches++;
      if (q === 3 && this.myBat) this.stat.perfect++;
      this.emit('hit', { q, kind: s.kind, early: d < 0, v, up, fair: this.fair, p: this.batter });
      this.predict();
      if (this.fair) this.startPlay();
    }
    predict() {
      const b = { ...this.ball },
        P = [];
      let n = this.bounces,
        homer = false;
      for (let t = 0; t < 7; t += DT) {
        if (fly(b, DT)) n++;
        if (b.roll && !n) n = 1;
        if (wall(b, n) === 2) {
          homer = true;
          break;
        }
        P.push({ t: this.time + t, x: b.x, y: b.y, z: b.z, n });
        if (b.roll && hypot(b.vx, b.vz) < 0.05) break;
      }
      this.path = { P, homer, land: P.find((q) => q.n > 0) };
    }
    // 그 수비수가 공을 잡을 수 있는 가장 이른 자리
    reach(p, late = 0) {
      const P = this.path.P;
      for (let i = 0; i < P.length; i += 3) {
        const q = P[i];
        if (q.y > (q.n ? 1.1 : 2.0) || (q.z > 1.6 && q.n)) continue;
        if (!q.n && q.y < 0.5 && q.t > this.time + 0.25) continue;
        if (max(0, dist(p, q.x, q.z) - 0.55) / p.sp + late <= q.t - this.time) return q;
      }
      return P.length ? { ...P[P.length - 1], t: P[P.length - 1].t + max(0, dist(p, P[P.length - 1].x, P[P.length - 1].z) / p.sp) } : null;
    }
    startPlay() {
      const late = this.half ? 0.25 : this.lv.react;
      if (this.path.homer) {
        this.chaser = null;
      } else this.pick(late);
      const flyOut = this.chaser && this.plan.n === 0;
      this.runners = this.on.map((r) => ({ p: r.p, base: r.base, s: 0, goal: r.base + 1, hold: flyOut, live: true, t0: this.time + 0.12 }));
      this.runners.push({ p: this.batter, base: 0, s: 0, goal: 1, hold: false, live: true, t0: this.time + 0.42, bat: true });
      for (const r of this.runners) [r.fx, r.fz] = [r.p.x, r.p.z];
      this.cover();
      this.emit('play', { fly: flyOut, chaser: this.chaser, homer: this.path.homer });
    }
    pick(late = 0) {
      let best = null;
      for (const p of this.def) {
        const q = this.reach(p, late);
        if (q && (!best || q.t < best.q.t - (p === this.chaser ? -0.35 : 0))) best = { p, q };
      }
      if (best) {
        if (this.chaser !== best.p) this.pressT = -9;
        this.chaser = best.p;
        this.plan = best.q;
      }
    }
    // 베이스마다 받을 사람을 정한다
    cover() {
      const busy = new Set([this.holder || this.chaser].filter(Boolean));
      this.cov = [];
      for (const b of [1, 0, 2, 3]) {
        const stand = this.def[b];
        const c = !busy.has(stand)
          ? stand
          : this.def.filter((p) => !busy.has(p) && (p.i > 3 || p.i === 2)).sort((x, y) => dist(x, ...DEF[b]) - dist(y, ...DEF[b]))[0] || stand;
        this.cov[b] = c;
        busy.add(c);
      }
    }
    legLen(b) {
      const a = RUN[b],
        c = RUN[(b + 1) % 4];
      return hypot(a[0] - c[0], a[1] - c[1]);
    }
    // 주자가 다음 베이스에 닿을 때까지 남은 시간
    eta(r) {
      return (1 - r.s) * (r.len || this.legLen(r.base)) / r.p.sp + max(0, r.t0 - this.time);
    }
    // 수비가 공을 그 베이스에 보내는 데 걸리는 시간
    ballTo(b) {
      const [x, z] = DEF[b];
      if (this.throw) return this.throw.end - this.time + (this.throw.base === b ? 0 : 0.45 + hypot(DEF[this.throw.base][0] - x, DEF[this.throw.base][1] - z) / 16);
      const h = this.holder;
      if (h) return min(dist(h, x, z) / h.sp, 0.3 + dist(h, x, z) / 16);
      const q = this.plan;
      if (!q) return 9;
      return q.t - this.time + 0.5 + hypot(q.x - x, q.z - z) / 16;
    }
    // 한 베이스 더 가도 살 수 있는가
    canGo(margin = 0.35) {
      const L = this.runners.filter((r) => r.live && r.base < 4);
      if (!L.length || L.some((r) => r.hold) || this.gone) return false;
      return L.every((r) => {
        const g = r.goal;
        if (g >= 4) return true;
        const t = (r.base < g ? this.eta(r) : 0) + ((g - r.base - 1 > 0 ? g - r.base - 1 : 0) + 1) * (D / r.p.sp);
        return this.ballTo((g + 1) % 4) - t > margin;
      }) && L.some((r) => r.goal < 4);
    }
    advance() {
      const L = this.runners.filter((r) => r.live && r.base < 4);
      if (!L.some((r) => r.goal < 4) || L.some((r) => r.goal > r.base + 1 && r.goal < 4)) return false;
      for (const r of L) {
        r.goal = min(4, r.goal + 1);
        r.hold = false;
      }
      this.go++;
      this.emit('go', { n: this.go });
      return true;
    }
    putOut(r, why, by, base) {
      r.live = false;
      this.outs++;
      this.playOuts++;
      if (!this.myBat) {
        this.stat.outs++;
        if (this.playOuts === 2) this.stat.dp++;
      }
      this.emit('out', { p: r.p, why, by, base, n: this.outs, dp: this.playOuts > 1 });
      if (this.outs >= 3) this.finish('three');
    }
    finish(why) {
      if (this.phase === 'dead') return;
      this.phase = 'dead';
      this.phaseT = 0;
      this.live = false;
      this.why = why;
      // 세 번째 아웃이 나온 플레이의 득점은 없다
      const lost = this.outs >= 3 ? this.playRuns : 0,
        runs = lost ? 0 : this.playRuns;
      if (runs) {
        this.score[this.half] += runs;
        this.line[this.half][this.inning - 1] += runs;
      }
      if (this.outs < 3) {
        if (why === 'play' || why === 'homer') this.on = this.runners.filter((r) => r.live && r.base > 0 && r.base < 4).map((r) => ({ p: r.p, base: r.base }));
      }
      const b = this.runners.find((r) => r.bat);
      this.result = { why, runs, lost, outs: this.playOuts, base: b && b.live ? b.base : 0 };
      if (this.myBat && b && b.live && b.base > 0) this.stat.hits++;
      if (this.myBat && why === 'homer') this.stat.homer++;
      this.emit('dead', this.result);
    }
    // 이번 공이 끝났다(헛스윙, 빠진 공, 파울)
    ballDone(kind) {
      if (kind !== 'foul') this.pitches++;
      const last = this.pitches >= 3;
      this.emit('count', { kind, n: this.pitches, last });
      if (this.drill) return this.finish(kind);
      if (last) {
        this.outs++;
        this.playOuts = 1;
        this.emit('out', { p: this.batter, why: kind, n: this.outs });
        this.runners = this.on.map((r) => ({ ...r, s: 0, goal: r.base, live: true }));
        this.finish(kind);
      } else {
        this.phase = 'again';
        this.phaseT = 0;
      }
    }
    after() {
      if (this.drill) return;
      this.order[this.half]++;
      const lastInn = this.inning >= this.innings,
        [a, h] = this.score;
      if (this.half === 1 && lastInn && h > a) return this.over();
      if (this.outs >= 3) {
        if (this.half === 0 && lastInn && h > a) return this.over();
        if (this.half === 1 && lastInn && (a !== h || this.inning > this.innings)) return this.over();
        this.half = 1 - this.half;
        if (this.half === 0) this.inning++;
        this.outs = 0;
        this.on = [];
        this.setSide();
        this.phase = 'change';
        this.phaseT = 0;
        this.next(true);
        this.phase = 'change';
        this.emit('change', { half: this.half, inning: this.inning });
        return;
      }
      this.next();
    }
    over() {
      this.phase = 'over';
      this.phaseT = 0;
      this.winner = this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1;
      this.emit('over');
    }

    // ---- 한 칸 ----
    update(dt) {
      let left = dt;
      while (left > 1e-6) {
        const h = min(left, DT);
        this.tick(h);
        left -= h;
      }
    }
    tick(dt) {
      this.time += dt;
      this.phaseT += dt;
      const b = this.ball,
        T = this.time;
      if (this.phase === 'change') {
        if (this.phaseT > 3) this.ready(true);
      } else if (this.phase === 'ready') {
        if (this.phaseT > this.wait) {
          this.phase = 'wind';
          this.phaseT = 0;
          this.emit('wind');
        }
      } else if (this.phase === 'wind') {
        if (this.drill && this.drill.kind === 'roll') {
          this.gauge = 0.5 - 0.5 * cos(this.phaseT * 2.1);
        } else if (this.feed) {
          if (this.phaseT > 0.5) this.toss();
        } else if (this.phaseT > 0.75) this.pitch();
      } else if (this.phase === 'roll' || this.phase === 'pop') {
        fly(b, dt);
        if (this.phase === 'roll' && !this.miss && b.z >= PLATE.z0) {
          this.phase = 'pop';
          Object.assign(b, { roll: false, y: 0.1, vy: 3.75, vz: 1.15, vx: b.vx * 0.2 });
          this.emit('pop');
        }
        if (this.ai && T >= this.ai && !this.swing) this.doSwing(this.aiKind, this.aiAim);
        const s = this.swing;
        if (s && !s.done && T >= s.at) this.contact();
        if (this.phase !== 'live' && (this.phaseT > 5 || (this.phase === 'pop' && b.vy < 0 && b.y < 0.12) || b.z > 2.2 || (b.roll && b.z > 1.2))) this.ballDone(s ? 'strike' : this.miss ? 'wild' : 'look');
      } else if (this.phase === 'again') {
        fly(b, dt);
        if (this.phaseT > 1.25) this.ready(false);
      } else if (this.phase === 'live') this.play(dt);
      else if (this.phase === 'dead') {
        if (!this.holder && !this.throw && !this.gone) {
          fly(b, dt);
          wall(b, 1);
        } else if (this.gone) fly(b, dt);
        this.moveRunners(dt);
        if (this.phaseT > (this.result.runs > 1 || this.why === 'homer' ? 3.2 : 2.3)) this.after();
      }
      this.move(dt);
      if (this.holder && !this.throw) [b.x, b.y, b.z] = [this.holder.x, 1, this.holder.z];
    }
    play(dt) {
      const b = this.ball,
        T = this.time;
      // 공
      if (this.throw) {
        const q = this.throw,
          k = clamp((T - q.t0) / (q.end - q.t0), 0, 1);
        if (T >= q.t0) {
          b.x = q.x + (q.to[0] - q.x) * k;
          b.z = q.z + (q.to[1] - q.z) * k;
          b.y = 1.35 + (1.25 - 1.35) * k + q.h * 4 * k * (1 - k);
          if (!q.sent) (q.sent = true), this.emit('throw', { p: q.p, base: q.base });
        } else [b.x, b.y, b.z] = [q.p.x, 1, q.p.z];
        if (k >= 1) {
          this.holder = q.who;
          this.throw = null;
          this.heldT = T;
          this.want = null;
          this.emit('take', { p: q.who, base: q.base });
          this.think = T + (this.half ? 0.2 : this.lv.hand * 0.6);
        }
      } else if (!this.holder) {
        const v = fly(b, dt);
        if (v && !this.bounces++) {
          this.emit('land', { x: b.x, z: b.z, fair: this.fair });
          if (this.fair) for (const r of this.runners) if (r.hold) (r.hold = false), (r.t0 = T + 0.15);
        } else if (v > 1) this.emit('bounce', { x: b.x, z: b.z, v });
        if (b.roll && !this.bounces) this.bounces = 1;
        if (!this.gone) {
          const w = wall(b, this.bounces);
          if (w === 2 && this.fair) {
            this.gone = true;
            this.emit('homer', { p: this.batter });
            for (const r of this.runners) (r.goal = 4), (r.hold = false);
          } else if (w === 1) this.emit('wall', { x: b.x, z: b.z }), this.predict();
        }
      }
      if (!this.fair) {
        if (T - this.hitT > 1.3) this.ballDone('foul');
        return;
      }
      if (!this.gone && !this.holder && !this.throw) this.field();
      if (this.phase !== 'live') return;
      if (this.holder) this.hold();
      if (this.phase !== 'live') return;
      this.moveRunners(dt);
      if (this.phase !== 'live') return;
      // 상대 주자(또는 저절로 하는 경기)의 판단
      if ((this.half || this.auto) && T > (this.goT || 0) && !this.gone) {
        this.goT = T + 0.12;
        if (this.canGo({ easy: 0.75, normal: 0.4, hard: 0.15 }[this.level])) this.advance();
      }
      const moving = this.runners.some((r) => r.live && r.base < min(4, r.goal));
      if (moving || !(this.holder || this.gone)) this.stillT = T;
      if (T - this.stillT > (this.gone ? 0.2 : this.myBat && !this.auto ? 0.95 : 0.55)) this.finish(this.gone ? 'homer' : this.caughtAll ? 'fly' : 'play');
      if (T - this.hitT > 22) this.finish('play');
    }
    field() {
      const b = this.ball,
        T = this.time,
        mine = this.half === 1 && !this.auto;
      if (T > (this.repick || 0)) {
        this.repick = T + 0.15;
        const was = this.chaser;
        this.pick(T - this.hitT < (mine ? 0.25 : this.lv.react) ? 0.15 : 0);
        if (was !== this.chaser) this.cover();
      }
      const p = this.chaser;
      if (!p) return;
      const d = dist(p, b.x, b.z);
      if (T < (p.fum || 0)) return;
      if (this.bounces === 0 ? d < 0.85 && b.y < 1.75 && b.vy < 0 : d < 0.7 && b.y < 1.25) {
        const fly0 = this.bounces === 0,
          quick = T - this.pressT < this.lv.grab,
          ok = fly0 ? (mine ? quick : rnd() > this.lv.err * 1.4) : mine || rnd() > this.lv.err;
        if (!ok) {
          p.fum = T + 0.85;
          Object.assign(b, { vx: b.vx * 0.18 + gauss(), vz: b.vz * 0.18 + gauss(), vy: 2.2, roll: false });
          this.predict();
          this.emit('drop', { p, fly: fly0 });
          return;
        }
        this.holder = p;
        this.heldT = T;
        this.think = T + (mine ? (quick ? 0.1 : 0.32) : this.lv.hand);
        this.emit('grab', { p, fly: fly0, quick });
        if (fly0) {
          this.caught = true;
          if (!this.myBat) this.stat.fly++;
          const r = this.runners.find((q) => q.bat);
          for (const q of this.runners) if (q.hold) (q.hold = false), (q.goal = q.base);
          this.caughtAll = true;
          this.putOut(r, 'fly', p);
          if (this.phase !== 'live') return;
        } else this.caughtAll = false;
        this.cover();
      }
    }
    // 공을 든 수비수
    hold() {
      const h = this.holder,
        T = this.time;
      for (let X = 0; X < 4; X++) {
        if (dist(h, ...DEF[X]) > 0.62) continue;
        for (const r of this.runners)
          if (r.live && r.base < 4 && (r.base + 1) % 4 === X && r.goal > r.base && !r.hold) {
            this.putOut(r, 'force', h, X);
            if (this.phase !== 'live') return;
            this.want = null;
          }
      }
      if (T < this.think || this.throw) return;
      const mine = this.half === 1 && !this.auto;
      if (!mine && this.want === null) {
        // 앞선 주자부터, 잡을 수 있는 곳을 고른다
        let pick = null;
        for (const r of this.runners)
          if (r.live && r.base < 4 && r.goal > r.base) {
            const X = (r.base + 1) % 4,
              m = this.eta(r) - this.ballTo(X);
            if (m > 0.05 && (!pick || (this.outs === 2 ? m > pick.m : r.base > pick.b))) pick = { X, m, b: r.base };
          }
        if (pick) this.want = pick.X;
        else if (h.i > 3 && !this.caughtAll) this.want = this.runners.some((r) => r.live && r.base === 2) ? 0 : 2; // 외야수는 내야로 돌려준다
      }
      if (this.want === null || this.want === undefined) return;
      const X = this.want,
        [x, z] = DEF[X],
        d = dist(h, x, z);
      if (d < 0.62) return (this.want = null);
      if (d < 3 || this.cov[X] === h) return; // 가까우면 직접 뛰어가 밟는다(move 에서)
      const who = this.cov[X],
        spd = mine ? 17 : 15.5,
        t = max(d / spd, max(0, dist(who, x, z) - 0.4) / who.sp);
      this.throw = { p: h, who, base: X, x: h.x, z: h.z, to: [x, z], t0: T + 0.14, end: T + 0.14 + t, h: clamp(t * t * 0.9, 0.15, 3) };
      this.holder = null;
      this.chaser = null;
      this.emit('wind2', { p: h, base: X });
    }
    moveRunners(dt) {
      for (const r of this.runners) {
        if (!r.live || r.hold || r.base >= 4 || r.goal <= r.base || this.time < r.t0) {
          if (r.live && r.hold && this.phase === 'live') {
            // 뜬공: 조금 나와서 지켜본다
            const a = RUN[r.base],
              c = RUN[(r.base + 1) % 4];
            [r.p.tx, r.p.tz] = [a[0] + (c[0] - a[0]) * 0.14, a[1] + (c[1] - a[1]) * 0.14];
          } else if (r.live && r.base > 0 && r.base < 4) [r.p.tx, r.p.tz] = RUN[r.base];
          continue;
        }
        const c = RUN[(r.base + 1) % 4];
        if (r.s === 0) {
          [r.fx, r.fz] = [r.p.x, r.p.z];
          r.len = hypot(c[0] - r.fx, c[1] - r.fz);
        }
        r.s += (dt * r.p.sp * min(1, 0.45 + r.s * 6)) / r.len;
        const k = min(1, r.s);
        r.p.x = r.p.tx = r.fx + (c[0] - r.fx) * k;
        r.p.z = r.p.tz = r.fz + (c[1] - r.fz) * k;
        r.p.vx = ((c[0] - r.fx) / r.len) * r.p.sp;
        r.p.vz = ((c[1] - r.fz) / r.len) * r.p.sp;
        r.p.auto = this.time;
        if (r.s >= 1) {
          r.base++;
          r.s = 0;
          r.t0 = 0;
          if (r.base === 4) {
            if (this.live) this.playRuns++;
            this.emit('home', { p: r.p, n: this.playRuns });
            [r.p.tx, r.p.tz] = [-4.2 - rnd(), 1.4 + rnd() * 1.6];
          } else this.emit('safe', { p: r.p, base: r.base, bat: r.bat, goal: r.goal });
        }
      }
    }
    move(dt) {
      const T = this.time,
        mine = this.half === 1 && !this.auto,
        live = this.phase === 'live' && this.fair;
      if (live) {
        for (const p of this.def) {
          const X = this.cov ? this.cov.indexOf(p) : -1;
          if (p === this.holder) {
            const w = this.want;
            if (w !== null && w !== undefined && T >= this.think && (dist(p, ...DEF[w]) < 3 || this.cov[w] === p)) [p.tx, p.tz] = DEF[w];
            else [p.tx, p.tz] = [p.x, p.z];
          } else if (p === this.chaser && this.plan && !this.throw) {
            [p.tx, p.tz] = [this.plan.x, this.plan.z];
            if (T - this.hitT < (mine ? 0.1 : this.lv.react)) [p.tx, p.tz] = [p.x, p.z];
          } else if (this.throw && this.throw.p === p) [p.tx, p.tz] = [p.x, p.z];
          else if (X >= 0 && T - this.hitT > 0.25) [p.tx, p.tz] = DEF[X];
          else if (!this.gone) [p.tx, p.tz] = [p.x + (this.ball.x - p.x) * 0.1, p.z + (this.ball.z - p.z) * 0.1];
        }
      } else if (this.phase === 'dead' && this.fair) for (const p of this.def) [p.tx, p.tz] = [p.x, p.z];
      for (const r of this.runners || []) if (!r.live && this.phase !== 'ready') [r.p.tx, r.p.tz] = [-5.8, 1.6]; // 아웃된 주자는 걸어 나간다
      for (const p of this.all) {
        if (p.auto === T) continue;
        let dx = p.tx - p.x,
          dz = p.tz - p.z,
          d = hypot(dx, dz),
          sp = live || p.team !== this.half ? p.sp : 3;
        if ((this.runners || []).some((r) => r.p === p && !r.live)) sp = 1.7;
        let wx = d > 0.04 ? (dx / d) * min(sp, d * 9) : 0,
          wz = d > 0.04 ? (dz / d) * min(sp, d * 9) : 0;
        // 내가 움직이는 수비수: 스틱을 밀면 그쪽으로
        if (mine && live && p === (this.holder || this.chaser) && !this.throw && hypot(this.stick.x, this.stick.y) > 0.2 && !this.holder) {
          wx = this.stick.x * sp;
          wz = -this.stick.y * sp;
        }
        const k = 1 - Math.exp(-dt * 9);
        p.vx += (wx - p.vx) * k;
        p.vz += (wz - p.vz) * k;
        p.x += p.vx * dt;
        p.z += p.vz * dt;
      }
    }

    // ---- 교실 연습 ----
    scene(kind, n = 0) {
      this.on = [];
      this.outs = 0;
      this.half = /catch|throw/.test(kind) ? 1 : 0;
      this.setSide();
      this.order[this.half] = kind === 'roll' ? 1 : 0;
      if (kind === 'throw' && n > 0) this.on = [{ p: this.off[3], base: 1 }];
      if (kind === 'throw' && n > 1) this.on.push({ p: this.off[2], base: 2 });
      this.next(true);
      if (kind === 'roll') {
        this.pitcher = this.off[0];
        this.place();
      }
      this.wait = 0.9;
      this.ai = null;
      this.runners = [];
      this.feed = null;
      if (kind === 'catch' || kind === 'throw') {
        this.wait = 1.1;
        this.feed = kind;
      } else this.feed = null;
      this.feedN = n;
    }
    // 상대 타자가 정해진 공을 친 것으로 친다
    toss() {
      const n = this.feedN,
        b = this.ball;
      this.live = this.fair = true;
      this.phase = 'live';
      this.phaseT = 0;
      this.hitT = this.time;
      this.bounces = 0;
      const a = this.feed === 'catch' ? [-0.3, 0.32, 0.08][n % 3] : [0.5, -0.42, 0.1][n % 3],
        u = this.feed === 'catch' ? 1.02 : -0.02,
        v = this.feed === 'catch' ? 13.4 : 11.5;
      Object.assign(b, { x: 0, y: 0.8, z: 0, roll: false, mu: 1.9, vx: sin(a) * cos(u) * v, vz: -cos(a) * cos(u) * v, vy: sin(u) * v });
      this.swing = { kind: 'hard', t: this.time - LEAD, at: this.time, done: true, q: 2 };
      this.emit('hit', { q: 2, kind: 'hard', v, up: u * 57, fair: true, p: this.batter });
      this.predict();
      this.startPlay();
    }
  }
  return { Match, LEVEL, D, S, BR, G, FENCE, WALL, PZ, PLATE, POP, LEAD, DEF, RUN, SPOT, ROLE, BOX, gauss, clamp };
})();
if (typeof module !== 'undefined') module.exports = BB;

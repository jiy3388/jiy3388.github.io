// 친구와 하는 경기를 두 휴대폰에서 똑같이 맞춘다. 화면도 인터넷도 모르는 계산이라 따로 시험할 수 있다.
// 방장(Host)이 진짜 경기를 돌리고 모습을 보낸다. 친구(Guest)는 같은 계산을 조금 앞서 돌려 바로 반응하고, 방장의 모습이 오면 거기서부터 다시 맞춘다.
(function (root) {
  'use strict';
  const { Match, TEAM } = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.VEngine;
  const { min, max, hypot, round } = Math;
  const HZ = 60,
    FAR = 78, // 친구가 앞서 갈 수 있는 가장 먼 칸(1.3초)
    HOLD = 168; // 처음 2.8초는 선수 소개

  // ---- 경기의 모습을 짧은 글로 ----
  const M =
      'time score turn stats ball wary caller winner call decoy pierce same lens dumps habit was phase phaseT serveTeam server gauge bend go eager back held dip trick land plan touches touchTeam lastP lastTeam kind rally hitter setter aiServeAt gaugeAt from tossK next aiG shot blocker far seed'.split(
        ' ',
      ),
    P =
      'x y z vx vz vy human idle mx mz arm jumpAt stun react held guard wing far pre restAt slide serveType role steerAt hop wish streak boost qj jumpAuto jumpG upAt runup sp st ult again'.split(
        ' ',
      );
  const isP = (v) => v && typeof v === 'object' && v.home !== undefined && v.id !== undefined;
  const enc = (v, m, top) =>
    typeof v === 'number'
      ? round(v * 1e4) / 1e4
      : !v || typeof v !== 'object'
        ? v
        : isP(v)
          ? '@' + v.id
          : v === m.plan && !top
            ? '@plan'
            : Array.isArray(v)
              ? v.map((o) => enc(o, m))
              : Object.fromEntries(Object.entries(v).map(([k, o]) => [k, enc(o, m)]));
  const dec = (v, m) => {
    if (typeof v === 'string') return v[0] !== '@' ? v : v === '@plan' ? m.plan : m.players[+v[1]];
    if (!v || typeof v !== 'object') return v === null ? null : v;
    if (Array.isArray(v)) return v.map((o) => dec(o, m));
    for (const k in v) v[k] = dec(v[k], m);
    return v;
  };
  // 없는 칸은 0 으로 채우면 뜻이 달라지므로 따로 적는다
  const pack = (m) => [
    M.map((k) => (m[k] === undefined ? '~' : enc(m[k], m, true))),
    m.players.map((p) => P.map((k) => (p[k] === undefined ? '~' : enc(p[k], m)))),
  ];
  const unpack = (m, [a, b]) => {
    const set = (o, k, v) => {
      if (v === '~') delete o[k];
      else o[k] = dec(v, m);
    };
    set(m, 'plan', a[M.indexOf('plan')]);
    M.forEach((k, i) => k !== 'plan' && set(m, k, a[i]));
    m.players.forEach((p, n) => P.forEach((k, i) => set(p, k, b[n][i])));
  };

  // ---- 한 칸(1/60초) ---- 사람이 떠 있거나 막으러 갈 때는 두 쪽 모두 똑같이 느려진다
  function pace(m) {
    let k = 0.86;
    const pl = m.plan;
    if (m.phase !== 'rally' || !pl || pl.type !== 'attack') return k;
    if (m.driven(pl.who) && pl.who.y > 0.05) k *= pl.who.arm && !pl.who.arm.jump ? 0.75 : pl.call === 'quick' ? 0.8 : 0.6;
    if (pl.course && pl.tc - m.time < 1.2) {
      const H = m.team(1 - pl.team).filter((p) => m.driven(p));
      if (H.some((p) => p.guard)) k *= 0.52;
      else if (H.some((p) => m.canBlock(p))) k *= 0.75;
    }
    return k;
  }
  const tickOf = (m, t) => {
    if (t >= HOLD && m.phase !== 'over') m.step(pace(m) / HZ);
  };
  // 누른 것 하나: 스틱, 버튼, 고른 공격과 서브
  function act(m, id, i) {
    const p = m.players[id];
    if (!p.human) return;
    p.serveType = i.s;
    if (m.phase === 'serve' && m.gauge < 0 && m.boss() === p) m.server.serveType = i.s;
    if ((p.wish || 'open') !== i.c) m.setCall(p, i.c);
    m.input(id, { x: i.x, z: i.z, hit: i.b & 1, tip: i.b & 2 });
  }
  const make = (o) => {
    const vs = o.mode === 'vs',
      // 사람의 스파이크는 바닥까지 0.3초라 받을 수 없다. 컴퓨터의 것과 비슷한 0.6초쯤으로 늦춘다
      m = new Match({ level: o.level, target: o.target, seed: o.seed, vs, duo: !vs, calm: vs ? 0.55 : 0.8 });
    [0, vs ? TEAM : 1].forEach((id, i) => {
      m.setHuman(id, true);
      Object.assign(m.players[id], { role: o.role[i], sp: 0, wish: 'open', serveType: 'float' });
    });
    m.startServe(m.serveTeam);
    m.events.length = 0;
    return m;
  };
  const CALL = ['open', 'quick', 'back'],
    SERVE = ['float', 'jump', 'drive', 'under'];
  const shut = (i) => [round(i.x * 100), round(i.z * 100), i.b, CALL.indexOf(i.c), SERVE.indexOf(i.s)],
    open = (a) => ({ x: a[0] / 100, z: a[1] / 100, b: a[2] & 3, c: CALL[a[3]] || 'open', s: SERVE[a[4]] || 'float' });

  // 1/60초 칸 사이를 이어 그린다. 화면이 1초에 60번 딱 맞춰 그려지지 않아도 고르게 움직인다
  const spots = (m) => [...m.players, m.ball].map((o) => [o.x, o.y, o.z]),
    mix = (a, b, f) =>
      a.map((p, n) => {
        const q = b[n];
        return hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > 1.2 ? q : [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * f);
      }),
    place = (m, s) =>
      [...m.players, m.ball].forEach((o, n) => {
        [o.x, o.y, o.z] = s[n];
      });
  class Host {
    constructor(o) {
      this.m = make(o);
      this.gid = o.mode === 'vs' ? TEAM : 1;
      this.tick = 0;
      this.acc = 0;
      this.seq = 0;
      this.log = []; // 아직 친구가 받았다고 하지 않은 사건
      this.box = [];
      this.when = []; // 칸마다의 경기 시간. 느린 장면에서는 한 칸이 짧다
      this.gap = []; // 친구의 입력이 얼마나 여유 있게 오는가(칸). 모자라면 친구가 더 앞서 가야 한다
      this.seen = -1;
      this.old = this.now = spots(this.m);
    }
    // 계산할 때는 진짜 자리, 그릴 때는 칸 사이의 자리
    real() {
      place(this.m, this.now);
    }
    soft() {
      place(this.m, mix(this.old, this.now, min(1, this.acc)));
    }
    got(q) {
      this.log = this.log.filter((e) => e[0] > q.a);
      if (this.seen >= 0 && q.i.length && q.i[q.i.length - 1][0] > this.seen) {
        this.gap.push([this.tick, this.seen - this.tick]);
        this.gap = this.gap.filter((g) => this.tick - g[0] < 100);
      }
      for (const [k, ...a] of q.i)
        if (k > this.seen && a.every(Number.isFinite)) {
          this.box.push([k, open(a)]);
          this.seen = k;
        }
    }
    frame(dt, i) {
      this.acc = min(this.acc + dt * HZ, 8);
      const m = this.m,
        out = [];
      this.real();
      for (; this.acc >= 1; this.acc--) {
        this.old = spots(m);
        this.when[this.tick % 64] = m.time;
        if (this.tick >= HOLD) act(m, 0, i);
        while (this.box.length && this.box[0][0] <= this.tick) {
          const [k, g] = this.box.shift();
          m.lag = this.tick - k < 64 ? max(0, min(0.25, m.time - (this.when[k % 64] ?? m.time))) : 0.25; // 늦게 온 만큼 거슬러 판정한다
          if (this.tick >= HOLD) act(m, this.gid, g);
          m.lag = 0;
        }
        tickOf(m, this.tick);
        this.tick++;
        for (const e of m.events.splice(0)) {
          out.push(e);
          this.log.push([++this.seq, enc(e, m), this.tick]);
        }
      }
      this.now = spots(m);
      this.soft();
      if (this.log.length > 150) this.log.splice(0, this.log.length - 150);
      return out;
    }
    get intro() {
      return max(0, (HOLD - this.tick) / HZ);
    }
    pack() {
      this.real();
      const s = pack(this.m);
      this.soft();
      return s;
    }
    // 친구에게 보낼 것. l: 다섯에 하나쯤이 이보다 빠듯한 여유. 잠깐 멈칫한 것에 끌려가면 친구가 너무 앞서 가서 짐작이 자꾸 빗나간다
    post() {
      const g = this.gap.map((g) => g[1]).sort((a, b) => a - b),
        l = g[Math.floor(g.length * 0.2)];
      return { t: this.tick, s: this.pack(), e: this.log, l };
    }
    // 새로고침해도 이어 하도록 적어 두고 되살린다
    save() {
      return { t: this.tick, s: this.pack(), q: this.seq };
    }
    load(o) {
      unpack(this.m, o.s);
      this.m.events.length = 0;
      this.old = this.now = spots(this.m);
      this.tick = o.t;
      this.seq = o.q + 1;
    }
  }

  // 친구가 보는 모습: 언제나 내가 0번, 내 팀이 가까운 쪽이 되도록 자리를 바꾸고 코트를 돌린다
  const FLIP = new Set(['x', 'z', 'vx', 'vz', 'mx', 'mz', 'home', 'dir', 'tell', 'bend']),
    SIDE = new Set(['team', 'serveTeam', 'touchTeam', 'lastTeam', 'winner', 'next']),
    PAIR = new Set(['score', 'turn', 'skill', 'power', 'same', 'lens', 'dumps', 'habit', 'was']);
  function mirror(vs) {
    const id = (i) => (i < 0 ? i : vs ? (i + TEAM) % (TEAM * 2) : i === 0 ? 1 : i === 1 ? 0 : i),
      val = (k, v, V, src) => {
        if (typeof v === 'number') return !vs ? v : FLIP.has(k) ? -v : SIDE.has(k) && v >= 0 ? 1 - v : v;
        if (!v || typeof v !== 'object') return v;
        if (isP(v)) return V.players[id(v.id)];
        if (Array.isArray(v)) return vs && PAIR.has(k) ? [v[1], v[0]] : v.slice();
        if (k === 'plan' && v === src.plan && V.plan0 === v) return V.plan;
        const o = {};
        for (const q in v) o[q] = q === 'g' && k === 'guard' && vs ? -v[q] : val(q, v[q], V, src);
        return o;
      };
    return {
      id,
      event(e) {
        const o = { ...e };
        for (const k of ['p', 'to']) if (typeof o[k] === 'number') o[k] = id(o[k]);
        if (vs) {
          if (typeof o.team === 'number') o.team = 1 - o.team;
          for (const k of ['x', 'z']) if (typeof o[k] === 'number') o[k] = -o[k];
        }
        return o;
      },
      copy(src, V) {
        V.plan0 = null;
        for (const p of src.players) {
          const q = V.players[id(p.id)];
          for (const k of P) if (k !== 'slide') q[k] = val(k, p[k], V, src);
          q.slide = p.slide ? { x: vs ? -p.slide.x : p.slide.x, z: vs ? -p.slide.z : p.slide.z } : null;
          q.pos = p.pos;
          q.base = p.base;
          q.home = vs ? -p.home : p.home;
        }
        V.plan = val('plan', src.plan, V, src);
        for (const k of M) if (k !== 'plan') V[k] = val(k, src[k], V, src);
        V.skill = val('skill', src.skill, V, src);
        V.power = val('power', src.power, V, src);
      },
    };
  }

  const OWN = /^(press|early|jump|guard|take|call|toss|whiff|slide|hit|land)$/;
  class Guest {
    constructor(o) {
      this.core = make(o);
      this.vs = o.mode === 'vs';
      this.gid = this.vs ? TEAM : 1;
      this.map = mirror(this.vs);
      this.m = make(o);
      this.m.input = this.m.step = () => {};
      this.wish = 'open';
      this.m.setCall = (p, c) => {
        if (this.wish !== c) {
          this.wish = c;
          this.m.events.push({ k: 'call', p: 0, call: c });
        }
      };
      this.tick = 0;
      this.off = null; // 방장 시계와의 차이. 가장 빨리 온 소식을 기준으로 삼아 늦게 온 소식에 흔들리지 않는다
      this.seen = [];
      this.lead = 0; // 오가는 시간보다 더 앞서 갈 칸
      this.leadAt = 0;
      this.f = 0;
      this.rtt = 100;
      this.last = -1;
      this.ack = 0;
      this.hist = new Map();
      this.mine = []; // 먼저 보여 준 내 동작. 방장에게서 같은 것이 오면 건너뛴다
      this.inbox = [];
      this.err = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0]);
      this.old = spots(this.core);
      this.map.copy(this.core, this.m);
    }
    spots() {
      return mix(this.old, spots(this.core), this.f);
    }
    run(t) {
      this.old = spots(this.core);
      const i = this.hist.get(t);
      if (i && t >= HOLD) act(this.core, this.gid, i);
      if (t > this.last) {
        // 방장이 계속 같은 쪽으로 달린다고 믿으면 방향을 바꿀 때 크게 어긋난다. 조금씩 멈춘다고 본다
        const p = this.core.players[0];
        p.mx *= 0.9;
        p.mz *= 0.9;
      }
      tickOf(this.core, t);
    }
    got(q, now) {
      for (const [n, e, t] of q.e)
        if (n > this.ack) {
          this.ack = n;
          if (q.t - t < 90 || e.k === 'over') this.inbox.push([n, dec(e, this.core), t]); // 자리를 비운 사이의 일은 건너뛴다
        }
      if (q.t <= this.last) return;
      this.last = q.t;
      this.seen = this.seen.filter((e) => now - e[0] < 1600);
      this.seen.push([now, q.t - (now / 1000) * HZ]);
      // 내 버튼이 방장에게 늦게 닿으면 조금 더 앞서 가고, 여유가 남으면 천천히 줄인다
      if (Number.isFinite(q.l) && now > this.leadAt) {
        if (q.l < 1) this.lead += min(6, 1 - q.l);
        else if (q.l > 7) this.lead -= 2;
        else return this.redo(q);
        this.lead = max(0, min(FAR, this.lead));
        this.leadAt = now + this.rtt + 1900;
      }
      this.redo(q);
    }
    redo(q) {
      const was = this.spots();
      unpack(this.core, q.s);
      this.old = spots(this.core);
      if (this.tick < q.t) this.tick = q.t;
      for (let t = q.t; t < this.tick; t++) this.run(t);
      this.core.events.length = 0;
      this.spots().forEach((a, n) => {
        const e = this.err[n];
        for (let k = 0; k < 3; k++) e[k] += was[n][k] - a[k];
        if (hypot(...e) > 3.5 || (n === 6 && this.core.phase === 'serve')) e.fill(0);
      });
      for (const t of this.hist.keys()) if (t < q.t - 30) this.hist.delete(t);
    }
    frame(dt, i, now) {
      const out = [];
      let goal = 0;
      if (this.seen.length) {
        const want = max(...this.seen.map((e) => e[1])) + min(FAR, (this.rtt / 1000) * HZ + 2 + this.lead),
          d = want - this.off,
          k = dt * HZ * (this.tick < HOLD ? 0.3 : 0.06); // 시계는 아주 조금씩만 빠르게, 느리게 해서 맞춘다
        this.off = this.off === null || Math.abs(d) > 24 ? want : this.off + max(-k, min(k, d));
        goal = (now / 1000) * HZ + this.off;
      }
      goal = min(goal, this.last + (this.hold ? 0 : FAR + 30)); // 소식이 끊기면 조금만 앞서 가고 기다린다
      if (goal - this.tick > 40) this.tick = Math.floor(goal) - 40; // 칸은 늘 정수
      i = { ...i, c: this.wish };
      this.f = goal < this.tick ? this.f : goal - Math.floor(goal);
      goal = Math.floor(goal) + 1;
      while (this.tick < goal) {
        this.hist.set(this.tick, open(shut(i)));
        this.run(this.tick);
        for (const e of this.core.events.splice(0))
          if (e.p === this.gid && OWN.test(e.k) && !(e.k === 'hit' && e.type === 'block')) {
            this.mine.push([this.tick, e.k + (e.type || '')]);
            out.push(this.map.event(e));
          }
        this.tick++;
      }
      for (const [, e, t] of this.inbox.splice(0)) {
        const n = e.p === this.gid ? this.mine.findIndex((q) => q[1] === e.k + (e.type || '') && Math.abs(q[0] - t) < 70) : -1;
        if (n >= 0) this.mine.splice(n, 1);
        else if (e.k !== 'call' || e.p !== this.gid) out.push(this.map.event(e));
      }
      this.mine = this.mine.filter((q) => q[0] > this.tick - 150);
      out.push(...this.m.events.splice(0));
      this.map.copy(this.core, this.m);
      const f = Math.exp(-dt * 11),
        slow = Math.exp(-dt * 6), // 다른 선수는 더 천천히 제자리로
        s = this.vs ? -1 : 1,
        now0 = this.spots();
      this.err.forEach((e, n) => {
        for (let k = 0; k < 3; k++) e[k] *= n === 6 || n === this.gid ? f : slow;
        const o = n < 6 ? this.m.players[this.map.id(n)] : this.m.ball,
          c = n < 6 ? this.core.players[n] : this.core.ball;
        o.x += (now0[n][0] - c.x) * s;
        o.y += now0[n][1] - c.y;
        o.z += (now0[n][2] - c.z) * s;
        o.x += e[0] * s;
        o.y = max(0, o.y + (n < 6 && o.y <= 0 && e[1] < 0.05 ? 0 : e[1]));
        o.z += e[2] * s;
      });
      return out;
    }
    get intro() {
      return max(0, (HOLD - this.tick) / HZ);
    }
    post(n = 12) {
      const i = [];
      for (let t = max(0, this.tick - n); t < this.tick; t++) if (this.hist.has(t)) i.push([t, ...shut(this.hist.get(t))]);
      return { a: this.ack, i };
    }
  }
  const api = { Host, Guest, HOLD, pack, unpack, M, P };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sync = api;
})(typeof window !== 'undefined' ? window : globalThis);

// 친구와 하는 경기를 두 휴대폰에서 똑같이 맞춘다. 화면도 인터넷도 모르는 계산이라 따로 시험할 수 있다.
// 방장(Host)이 진짜 경기를 돌리고 모습을 보낸다. 친구(Guest)는 같은 계산을 조금 앞서 돌려 바로 반응하고, 방장의 모습이 오면 거기서부터 다시 맞춘다.
(function (root) {
  'use strict';
  const { Match, TEAM } = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.VEngine;
  const { min, max, hypot, round } = Math;
  const HZ = 60,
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
    const m = new Match({ level: o.level, target: o.target, seed: o.seed, vs: o.mode === 'vs', duo: o.mode === 'duo' });
    [0, o.mode === 'vs' ? TEAM : 1].forEach((id, i) => {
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

  class Host {
    constructor(o) {
      this.m = make(o);
      this.gid = o.mode === 'vs' ? TEAM : 1;
      this.tick = 0;
      this.acc = 0;
      this.seq = 0;
      this.log = []; // 아직 친구가 받았다고 하지 않은 사건
      this.box = [];
      this.seen = -1;
      this.sent = 0;
    }
    got(q) {
      this.log = this.log.filter((e) => e[0] > q.a);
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
      for (; this.acc >= 1; this.acc--) {
        if (this.tick >= HOLD) act(m, 0, i);
        while (this.box.length && this.box[0][0] <= this.tick) {
          const [k, g] = this.box.shift();
          m.lag = min(0.25, ((this.tick - k) / HZ) * 0.86); // 늦게 온 만큼 거슬러 판정한다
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
      if (this.log.length > 150) this.log.splice(0, this.log.length - 150);
      return out;
    }
    get intro() {
      return max(0, (HOLD - this.tick) / HZ);
    }
    // 친구에게 보낼 것
    post() {
      return { t: this.tick, s: pack(this.m), e: this.log };
    }
    // 새로고침해도 이어 하도록 적어 두고 되살린다
    save() {
      return { t: this.tick, s: pack(this.m), q: this.seq };
    }
    load(o) {
      unpack(this.m, o.s);
      this.m.events.length = 0;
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
      this.off = null;
      this.rtt = 100;
      this.last = -1;
      this.ack = 0;
      this.hist = new Map();
      this.mine = []; // 먼저 보여 준 내 동작. 방장에게서 같은 것이 오면 건너뛴다
      this.inbox = [];
      this.err = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0]);
      this.map.copy(this.core, this.m);
    }
    spots() {
      return [...this.core.players, this.core.ball].map((o) => [o.x, o.y, o.z]);
    }
    run(t) {
      const i = this.hist.get(t);
      if (i && t >= HOLD) act(this.core, this.gid, i);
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
      const want = q.t + (min(this.rtt, 300) / 1000) * HZ + 3 - (now / 1000) * HZ;
      this.off = this.off === null || Math.abs(want - this.off) > 20 ? want : this.off + (want - this.off) * 0.08;
      const was = this.spots();
      unpack(this.core, q.s);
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
      let goal = this.off === null ? 0 : round((now / 1000) * HZ + this.off);
      goal = min(goal, this.last + (this.hold ? 0 : 75)); // 소식이 끊기면 조금만 앞서 가고 기다린다
      if (goal - this.tick > 40) this.tick = goal - 40;
      i = { ...i, c: this.wish };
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
        s = this.vs ? -1 : 1;
      this.err.forEach((e, n) => {
        for (let k = 0; k < 3; k++) e[k] *= f;
        const o = n < 6 ? this.m.players[this.map.id(n)] : this.m.ball;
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

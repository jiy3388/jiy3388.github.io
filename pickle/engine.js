// 피클볼 규칙과 공의 움직임. 화면 코드는 없다. 우리 편(0)은 z>0, 상대(1)는 z<0 에 선다
const PB = (() => {
  'use strict';
  const { abs, min, max, hypot, sign, sqrt, random: rnd } = Math;
  // 코트 크기(미터): 반 너비, 반 길이, 키친(논발리존) 깊이
  const W = 3.05,
    L = 6.705,
    K = 2.134,
    BR = 0.045,
    G = 9.8,
    DT = 1 / 120;
  const netH = (x) => 0.864 + 0.05 * min(1, abs(x) / W);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.86;
  const clamp = (v, a, b) => max(a, min(b, v));

  // 상대 실력: 빠르기, 실수, 빈 곳을 노릴 확률, 아웃 볼을 알아볼 확률, 반응 / 도움: 내 선수가 스스로 공 쪽으로 가는 정도, 누르는 박자의 너그러움
  const LEVEL = {
    easy: { sp: 2.9, react: 0.34, err: 0.085, smart: 0.15, eye: 0.35, pace: 0.82, assist: 1, win: 1.45, help: true, gauge: 1.9 },
    normal: { sp: 3.5, react: 0.24, err: 0.064, smart: 0.5, eye: 0.7, pace: 0.93, assist: 0.92, win: 1.1, help: true, gauge: 1.55 },
    hard: { sp: 4.2, react: 0.15, err: 0.046, smart: 0.8, eye: 0.93, pace: 1.03, assist: 0.75, win: 0.9, help: false, gauge: 1.3 },
  };

  function fly(b, dt) {
    b.vy -= b.g * dt;
    b.x += b.vx * dt;
    b.y += (b.vy + (b.g * dt) / 2) * dt;
    b.z += b.vz * dt;
  }
  function bounce(b) {
    b.y = BR;
    b.vy = -b.vy * (b.g > 12 ? 0.56 : 0.66); // 플라스틱 공은 테니스공보다 덜 튄다
    b.vx *= 0.74;
    b.vz *= 0.74;
    b.g = G;
  }

  class Match {
    constructor(o = {}) {
      Object.assign(this, { doubles: true, target: 7, level: 'normal', auto: false, drill: null, net: false }, o);
      this.lv = { ...LEVEL[this.level], ...(o.tune || {}) };
      const mk = (id) => ({ id, team: id < 2 ? 0 : 1, x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, stop: 0, face: 1, cool: 0 });
      this.all = [0, 1, 2, 3].map(mk);
      this.players = this.doubles ? this.all : [this.all[0], this.all[2]];
      this.score = [0, 0];
      // 랠리 득점제: 서브와 상관없이 랠리를 이긴 팀이 1점. 듀스는 두 점 차, 최대 목표 점수 + 2점
      this.cap = this.target + 2;
      this.change = this.target === 11 ? 6 : 0;
      this.serveTeam = o.first ?? 0;
      this.right = [0, 2]; // 팀마다 오른쪽 코트에 선 사람
      this.server = this.all[this.right[this.serveTeam]];
      this.ball = { x: 0, y: 0.8, z: L, vx: 0, vy: 0, vz: 0, g: G };
      this.stick = { x: 0, y: 0 };
      this.time = 0;
      this.ev = [];
      // 친구와 할 때: 1번 자리(all[2])는 친구 휴대폰이 정한다. 내가 한 일은 out 에 쌓아 보낸다
      this.out = [];
      this.far = null;
      this.rate = 1; // 친구 쪽으로 가는 공은 오가는 시간만큼 조금 천천히 난다
      this.lag = 0;
      this.pop = { x: 0, y: 0, z: 0 }; // 친구가 친 자리로 공을 옮길 때 생기는 어긋남. 그릴 때만 쓴다
      this.rally = this.hitAt = this.inSpeed = 0;
      this.stat = { hits: 0, perfect: 0, dink: 0, longest: 0, faults: {} };
      this.begin(true);
    }
    emit(k, d = {}) {
      this.ev.push({ k, ...d });
    }
    // 그 팀이 네트를 볼 때 오른쪽(1)이나 왼쪽(-1) 코트의 x 방향
    static sideX(team, right) {
      return (team ? -1 : 1) * (right ? 1 : -1);
    }
    isRight(p) {
      return this.doubles ? this.right[p.team] === p.id : this.score[p.team] % 2 === 0;
    }
    get call() {
      const s = this.serveTeam;
      return [this.score[s], this.score[1 - s]];
    }
    begin(snap) {
      const s = this.server,
        dir = (t) => (t ? -1 : 1);
      this.phase = 'ready';
      this.phaseT = 0;
      this.hits = this.bounces = 0;
      this.netted = this.plan = this.result = this.want = null;
      this.gauge = 0;
      this.rate = 1;
      this.lastTeam = s.team;
      this.last = null;
      const r = this.isRight(s);
      this.court = -Match.sideX(s.team, r) * -1; // 서브하는 사람의 x 방향
      this.goal = -this.court; // 대각선 코트의 x 방향
      const rt = 1 - s.team;
      this.receiver = this.doubles
        ? this.all[r ? this.right[rt] : this.all[rt * 2].id === this.right[rt] ? rt * 2 + 1 : rt * 2]
        : this.all[rt * 2];
      for (const p of this.players) {
        if (p === s) [p.tx, p.tz] = [this.court * 1.35, dir(p.team) * (L + 0.42)];
        else if (p === this.receiver) [p.tx, p.tz] = [this.goal * 1.55, dir(p.team) * (L + 0.55)];
        else if (p.team === s.team) [p.tx, p.tz] = [-this.court * 1.6, dir(p.team) * (L + 0.2)];
        else [p.tx, p.tz] = [-this.goal * 1.5, dir(p.team) * (K + 0.45)];
        if (snap) [p.x, p.z] = [p.tx, p.tz];
        p.stop = p.cool = 0;
      }
      this.emit('begin');
    }
    // 앞으로 날아갈 길: 두 번째로 튈 때까지
    predict() {
      const b = { ...this.ball },
        out = [];
      let n = this.bounces,
        first = null,
        net = !!this.netted;
      for (let t = 0; t < 5; t += DT) {
        const z0 = b.z;
        fly(b, DT);
        if (!net && z0 * b.z <= 0 && z0 !== 0 && b.y < netH(b.x) && abs(b.x) < W + 0.25) {
          net = true;
          b.vz *= -0.12;
          b.vx *= 0.3;
        }
        if (b.y < BR && b.vy < 0) {
          n++;
          if (!first) first = { x: b.x, z: b.z, t };
          if (n >= 2) break;
          bounce(b);
        }
        out.push({ t: this.time + t, x: b.x, y: b.y, z: b.z, n });
      }
      return { pts: out, first, net, end: this.time + (out.length ? out.length * DT : 0) };
    }
    inside(q) {
      return abs(q.x) <= W + BR * 0.6 && abs(q.z) <= L + BR * 0.6;
    }
    // 받는 팀에서 누가, 언제, 어디서 칠지
    makePlan() {
      const team = 1 - this.lastTeam,
        d = team ? -1 : 1,
        P = this.predict();
      this.path = P;
      this.plan = null;
      this.rate = 1;
      if (P.net || !P.first || (this.drill && team)) return;
      const land = P.first,
        out = this.bounces === 0 && !this.inside(land),
        must = this.hits <= 2; // 서브와 리턴은 반드시 한 번 튄 뒤에
      const serveBad = this.hits === 1 && (out || land.x * this.goal < -0.03 || abs(land.z) <= K + 0.03);
      let best = null;
      const who = this.players.filter((p) => p.team === team && (this.hits !== 1 || p === this.receiver));
      for (const p of who) {
        const sp = this.speed(p);
        for (let i = 6; i < P.pts.length; i += 5) {
          const q = P.pts[i],
            t = q.t - this.time;
          if (q.z * d < 0.12) continue;
          if (q.n === 0 && (must || q.y > 2.15 || q.y < 0.3)) continue;
          if (q.n === 1 && (q.y > 1.7 || q.y < 0.2 || t < land.t + 0.09)) continue;
          const side = this.sideOf(p, q.x),
            body = { x: q.x - side * d * 0.48, z: q.z + d * 0.3 };
          if (q.n === 0) body.z = d * max(K + 0.2, abs(body.z));
          else body.z = d * max(0.5, abs(body.z));
          if (hypot(q.x - body.x, q.z - body.z) > 1.15) continue;
          const run = hypot(body.x - p.x, body.z - p.z),
            need = max(0, run - 0.3) / sp + (p.team && !this.net ? this.lv.react : 0.16);
          let c = abs(q.y - (q.n ? 0.86 : 1.15)) * 0.7 + t * 0.16 + min(1, need / t) * 0.35;
          if (need > t) c += 2 + (need - t) * 6;
          if (q.n === 0) c += (abs(p.z) < 3.7 ? -0.12 : 0.45) - (q.y > 1.3 ? 0.3 : 0);
          if (p.id === 0 && !this.auto) c -= 0.16; // 헷갈리는 공은 내가 치게
          if (!best || c < best.c) best = { c, who: p, t: q.t, x: q.x, y: q.y, z: q.z, body, side, volley: q.n === 0, late: need > t };
        }
      }
      if (!best) return;
      const human = best.who.id === 0 && !this.auto;
      if (out || serveBad) {
        best.out = true;
        if (!human && !(this.net && team) && rnd() < (best.who.team ? this.lv.eye : 0.85)) best.leave = true;
        if (this.hits === 1) best.leave = true;
      }
      if (this.net && team && !best.leave) {
        // 친구가 친 소식이 돌아올 때쯤 공이 닿게 한다
        const T = max(0.12, best.t - this.time);
        this.rate = max(0.6, T / (T + min(0.5, this.lag)));
        best.t = this.time + T / this.rate;
      }
      best.team = team;
      this.plan = best;
    }
    sideOf(p, x) {
      const d = p.team ? -1 : 1,
        o = (x - p.x) * d;
      return o > -0.18 ? 1 : -1; // 1 포핸드, -1 백핸드 (모두 오른손잡이)
    }
    speed(p) {
      return p.team ? (this.net ? 4.3 : this.lv.sp) : p.id === 0 && !this.auto ? 4.3 : 3.8;
    }
    // 공이 없을 때 설 자리. 서브 팀은 세 번째 공까지 뒤에서 기다리고, 그 뒤에는 모두 키친 앞으로 간다
    home(p) {
      const d = p.team ? -1 : 1,
        b = this.ball,
        srv = p.team === this.server.team,
        back = this.hits <= 1 ? p !== this.partnerUp() : srv && this.hits <= 2;
      const lob = this.path && this.path.first && this.lastTeam !== p.team && abs(this.path.first.z) > 4.6 ? 0.5 : 0;
      const z = back ? L + 0.25 : K + 0.35 + lob;
      if (!this.doubles) return { x: clamp(b.x * 0.35, -1.1, 1.1), z: d * (back ? z : z + 0.9) };
      const mate = this.all[p.id ^ 1],
        s = p.x === mate.x ? (p.id % 2 ? 1 : -1) : sign(p.x - mate.x);
      return { x: s * 1.45 + clamp(b.x * 0.22, -0.55, 0.55), z: d * z };
    }
    partnerUp() {
      return this.doubles ? this.all[this.receiver.id ^ 1] : null;
    }

    // ---- 치기 ----
    launch(p, at, to, o) {
      const b = this.ball;
      Object.assign(b, at);
      const dx = to.x - b.x,
        dz = to.z - b.z,
        g = o.g || G;
      let T = o.T || hypot(dx, dz) / o.speed;
      for (let i = 0; i < 80; i++) {
        const vy = (BR - b.y + 0.5 * g * T * T) / T,
          tn = (-b.z / dz) * T,
          y = b.y + vy * tn - 0.5 * g * tn * tn,
          xn = b.x + (dx * tn) / T;
        if (tn <= 0 || y >= netH(xn) + BR + o.clear) break;
        T += 0.025;
      }
      const e = o.err || 0;
      b.vx = (dx / T) * (1 + gauss() * e) + gauss() * e * 5;
      b.vz = (dz / T) * (1 + gauss() * e * 1.5);
      b.vy = ((BR - b.y + 0.5 * g * T * T) / T) * (1 + gauss() * e * 1.2) + gauss() * e * 1.6;
      b.g = g;
    }
    strike(p, type, aim, q, side) {
      const b = this.ball,
        d = p.team ? -1 : 1,
        human = p.id === 0 && !this.auto,
        vol = this.bounces === 0,
        near = abs(b.z),
        y = b.y;
      let bad = '';
      if (this.hits <= 2 && vol) bad = 'two';
      else if (vol && abs(p.z) < K + 0.1) bad = 'kitchen';
      let kind = type;
      if (type === 'drive') kind = y > 1.38 && near < 5.2 ? 'smash' : vol ? 'punch' : 'drive';
      if (type === 'dink') kind = near > 3.8 ? 'drop' : 'dink';
      this.inSpeed = hypot(b.vx, b.vz);
      const S = {
        drive: { depth: 5.3, speed: 12.2, g: 13.5, clear: 0.13 },
        punch: { depth: 4.9, speed: 12.2, g: 11, clear: 0.13 },
        smash: { depth: 4.7, speed: 17, g: 11, clear: 0.07 },
        dink: { depth: 1.3, speed: 4.6, clear: 0.16 },
        drop: { depth: 1.45, T: 1.12, clear: 0.2 },
        lob: { depth: 5.5, T: 1.7, clear: 1.1 },
        deep: { depth: 5.5, T: 1.18, g: 11, clear: 0.35 },
      }[kind];
      const o = { ...S },
        pace = p.team ? this.lv.pace : human ? [0.72, 0.8, 0.94, 1.08][q] : 0.92;
      if (o.speed && kind !== 'dink') o.speed *= pace * (this.net ? (kind === 'smash' ? 0.84 : 0.92) : 1); // 사람끼리는 받을 수 있을 만큼 늦춘다
      o.err = human ? [0.085, 0.055, 0.02, 0.006][q] : p.team ? this.lv.err : 0.05;
      // 빠른 공, 뛰어가서 친 공, 길어진 랠리일수록 실수가 는다
      // 친구와 할 때도 랠리가 길어지면 실수가 늘어 끝이 난다
      if (this.net) o.err = (o.err + 0.012) * (0.8 + this.inSpeed / 22) * (1 + max(0, this.hits - 6) * 0.17);
      if (!human) o.err *= (0.55 + (1 - q) * 1.5 + this.inSpeed / 16) * (1 + max(0, this.hits - 4) * 0.13);
      const to = { x: clamp(aim.x, -2.75, 2.75), z: -d * clamp(o.depth + (aim.y || 0) * 0.8, 0.8, 6.2) };
      if (abs(b.z) < 0.3) b.z = d * 0.3;
      this.launch(p, {}, to, o);
      this.hits++;
      this.rally = this.hits;
      this.bounces = 0;
      this.lastTeam = p.team;
      this.last = p;
      this.hitAt = this.time;
      p.stop = vol ? 0.34 : 0.12;
      p.cool = 0.3;
      if (p.id === 0) {
        this.stat.hits++;
        if (human && q === 3) this.stat.perfect++;
        if (kind === 'dink' || kind === 'drop') this.stat.dink++;
      }
      this.emit('hit', { p, kind, q, side, vol, x: b.x, y, z: b.z });
      this.tell(kind, q, side, vol, bad);
      if (bad) return this.end(1 - p.team, bad, p);
      this.makePlan();
    }
    serve(p, q, aim, over = 0) {
      const d = p.team ? -1 : 1;
      this.phase = 'rally';
      this.hits = 1;
      this.rally = 1;
      this.bounces = 0;
      this.lastTeam = p.team;
      this.last = p;
      this.hitAt = this.time;
      const depth = over ? 7.35 + over : [2.6, 3.7, 4.9, 5.6][q],
        short = q === 0 && !over;
      this.launch(
        p,
        { x: p.x + d * 0.42, y: 0.72, z: p.z - d * 0.42 },
        { x: clamp(this.goal * 1.5 + aim * 1.05, this.goal > 0 ? 0.35 : -2.8, this.goal > 0 ? 2.8 : -0.35), z: -d * (short ? 1.75 : depth) },
        { T: q === 3 ? 1.02 : 1.16, g: 10.5, clear: 0.28, err: p.id === 0 && !this.auto ? 0.008 : p.team ? this.lv.err * 0.55 : 0.012 },
      );
      p.stop = 0.25;
      this.emit('hit', { p, kind: 'serve', q, side: 1, vol: false, x: this.ball.x, y: this.ball.y, z: this.ball.z });
      this.tell('serve', q, 1, false, '');
      this.makePlan();
    }
    // ---- 친구와 하기 ---- 친 사람의 휴대폰이 그 공을, 받을 사람의 휴대폰이 랠리의 끝을 정한다. 그래서 두 화면의 판정이 갈리지 않는다
    tell(kind, q, side, vol, bad) {
      if (!this.net) return;
      const b = this.ball,
        p = this.all[0];
      this.out.push(['h', kind, q, side, +vol, bad ? 1 : 0, ...[b.x, b.y, b.z, b.vx, b.vy, b.vz, b.g, p.x, p.z].map((v) => Math.round(v * 1e4) / 1e4)]);
    }
    hear(e) {
      if (e[0] === 'h') {
        const [, kind, q, side, vol, bad, x, y, z, vx, vy, vz, g, px, pz] = e,
          p = this.all[2],
          b = this.ball,
          was = { x: b.x, y: b.y, z: b.z };
        if (this.phase === 'dead') this.begin();
        if (kind === 'serve') this.hits = 0;
        else this.pop = { x: was.x + x, y: was.y - y, z: was.z + z };
        this.phase = 'rally';
        this.netted = null;
        Object.assign(b, { x: -x, y, z: -z, vx: -vx, vy, vz: -vz, g });
        this.far = { x: -px, z: -pz };
        this.hits++;
        this.rally = this.hits;
        this.bounces = 0;
        this.lastTeam = 1;
        this.last = p;
        this.hitAt = this.time;
        this.emit('hit', { p, kind, q, side, vol: !!vol, x: b.x, y: b.y, z: b.z });
        this.plan = null;
        this.rate = 1;
        if (!bad) this.makePlan();
      } else if (e[0] === 'e') {
        if (this.phase !== 'rally') return;
        this.heard = true;
        this.end(1 - e[1], e[2], e[3] < 0 ? null : this.all[e[3] ? 0 : 2]);
        this.heard = false;
      }
    }
    aiShot(p) {
      const b = this.ball,
        near = abs(b.z),
        foes = this.players.filter((f) => f.team !== p.team),
        up = foes.every((f) => abs(f.z) < 3.6),
        smart = p.team ? this.lv.smart : 0.5,
        plan = this.plan;
      let type;
      const r = rnd();
      if (this.hits === 1) type = 'deep';
      else if (this.hits === 2) type = r < 0.3 + smart * 0.4 ? 'dink' : 'drive';
      else if (b.y > 1.12 && near < 4.6) type = 'drive';
      else if (near < 3.8) type = r < 0.76 ? 'dink' : r < 0.88 ? 'drive' : 'lob';
      else type = up ? (r < 0.4 ? 'dink' : r < 0.86 ? 'drive' : 'lob') : r < 0.8 ? 'drive' : 'deep';
      // 빈 곳: 여러 자리 가운데 상대에게서 가장 먼 곳
      let x = (rnd() - 0.5) * 4.4;
      if (rnd() < smart) {
        const c = [-2.4, -1.2, 0, 1.2, 2.4];
        x = c.reduce((a, v) => (min(...foes.map((f) => abs(f.x - v))) > min(...foes.map((f) => abs(f.x - a))) ? v : a), 0);
        x += (rnd() - 0.5) * 0.6;
      }
      const far = hypot(p.x - plan.body.x, p.z - plan.body.z),
        q = clamp(1.1 - far * 1.4, 0, 1);
      return [type, { x }, q];
    }

    // 교실: 상대가 연습 공을 하나 넘겨 준다
    feed(kind) {
      this.begin();
      const p = this.all[2],
        me = this.all[0],
        x = (rnd() - 0.5) * 1.2;
      Object.assign(p, { x: x * 0.5, z: -(K + 0.4), vx: 0, vz: 0 });
      Object.assign(me, { x: 0.2, z: K + 0.45, vx: 0, vz: 0 });
      this.phase = 'rally';
      this.hits = 5;
      this.lastTeam = 1;
      this.last = p;
      this.hitAt = this.time;
      this.launch(
        p,
        { x: p.x, y: kind === 'dink' ? 0.6 : 1.1, z: p.z + 0.4 },
        kind === 'dink' ? { x, z: 1.35 } : { x: x + 0.3, z: 6.1 },
        kind === 'dink' ? { T: 0.95, clear: 0.22 } : kind === 'smash' ? { T: 1.35, clear: 0.9 } : { T: 1.12, clear: 0.42 },
      );
      this.emit('hit', { p, kind: kind === 'dink' ? 'dink' : 'punch', q: 2, side: 1, vol: false, x: this.ball.x, y: this.ball.y, z: this.ball.z });
      this.makePlan();
    }

    // 사람이 단추를 눌렀다
    press(type) {
      const p = this.all[0];
      if (this.phase === 'serve' && this.server === p && !this.auto) {
        const g = this.gauge,
          z = this.zone();
        const over = g > z[3] ? (g - z[3]) * 2.5 : 0,
          q = over ? 1 : g >= z[1] && g <= z[2] ? 3 : g >= z[0] ? 2 : g > z[0] - 0.22 ? 1 : 0;
        this.emit('timing', { q: over ? 0 : q, serve: true, over: !!over });
        this.serve(p, q, this.stick.x, over);
        return true;
      }
      if (this.phase !== 'rally' || p.cool > 0 || this.lastTeam === 0) return false;
      this.want = { type, at: this.time };
      return true;
    }
    zone() {
      const w = this.level === 'easy' ? 0.06 : this.level === 'hard' ? -0.03 : 0;
      return [0.5 - w, 0.66 - w / 2, 0.8 + w / 2, 0.9 + w / 3];
    }
    human(dt) {
      const p = this.all[0],
        w = this.want,
        b = this.ball,
        pl = this.plan;
      if (!w) return;
      const k = this.lv.win,
        mine = pl && pl.who === p,
        early = mine ? pl.t - w.at : 9,
        reach = hypot(b.x - p.x, b.z - p.z);
      const aim = () => ({ x: this.stick.x ? this.stick.x * 2.45 : this.easyAim(), y: this.stick.y });
      const go = (q) => {
        this.want = null;
        if (!w.told) this.emit('timing', { q, early: early > 0 });
        this.strike(p, w.type, aim(), q, this.sideOf(p, b.x));
      };
      // 제때 눌렀으면 가장 좋은 자리까지 기다렸다가 친다
      if (mine && early > -0.42 * k && early < 0.42 * k) {
        const e = abs(early),
          q = e < 0.1 * k ? 3 : e < 0.22 * k ? 2 : 1;
        if (!w.told) {
          w.told = true;
          this.emit('timing', { q, early: early > 0 });
        }
        if (this.time < pl.t - DT) return;
        if (reach < 1.5 && b.y < 2.5) return go(q);
        this.want = null;
        this.emit('whiff', { p, far: true });
        p.cool = 0.3;
        return;
      }
      // 미리 눌렀는데 공이 손 닿는 곳에 있다: 그대로 친다. 규칙에 걸리는 공이면 쉬움과 보통에서는 말려 준다
      if (reach < 1.05 && b.y < 2.3 && b.z > 0.1) {
        const bad = this.bounces === 0 && (this.hits <= 2 ? 'two' : abs(p.z) < K + 0.1 ? 'kitchen' : '');
        if (bad && this.lv.help) {
          this.want = null;
          this.emit('wait', { why: bad });
          return;
        }
        return go(early > 0 && early < 1 ? 1 : 2);
      }
      if (this.time - w.at > 0.12) {
        this.want = null;
        if (mine && this.hits <= 2 && this.bounces === 0 && this.lv.help) this.emit('wait', { why: 'two' });
        else {
          p.cool = 0.25;
          this.emit('whiff', { p, early: true });
        }
      }
    }
    easyAim() {
      const f = this.players.filter((q) => q.team),
        a = f.reduce((s, q) => s + q.x, 0) / f.length;
      return clamp(-a * 0.8, -1.4, 1.4);
    }

    end(win, why, by) {
      if (this.phase !== 'rally') return;
      if (this.net && !this.heard) this.out.push(['e', win, why, by ? by.team : -1]);
      const s = this.serveTeam;
      this.phase = 'dead';
      this.phaseT = 0;
      this.plan = this.want = null;
      this.stat.longest = max(this.stat.longest, this.hits);
      if (by && by.id === 0) this.stat.faults[why] = (this.stat.faults[why] || 0) + 1;
      let kind;
      if (this.drill) kind = 'drill';
      else if (win === s) {
        kind = 'point';
        this.score[s]++;
        // 서브한 팀이 이기면 짝과 자리를 바꾸고, 같은 사람이 계속 서브한다
        if (this.doubles) this.right[s] = this.right[s] ^ 1;
      } else {
        kind = 'sideout';
        this.serveTeam = win;
        this.score[win]++;
        // 자리는 그대로. 점수가 짝수면 오른쪽, 홀수면 왼쪽에 선 사람이 서브한다
        this.server = this.all[this.doubles ? this.right[win] ^ (this.score[win] % 2) : win * 2];
      }
      const [a, b] = this.score;
      this.winner = !this.drill && ((max(a, b) >= this.target && abs(a - b) >= 2) || max(a, b) >= this.cap) ? (a > b ? 0 : 1) : null;
      const change = !this.drill && this.change > 0 && max(a, b) >= this.change;
      if (change) this.change = 0; // 한 경기에 한 번
      this.result = { win, why, by, kind, change, hits: this.hits, over: this.winner !== null };
      this.emit('end', this.result);
    }
    land() {
      const b = this.ball,
        team = b.z > 0 ? 0 : 1,
        l = this.lastTeam;
      this.bounces++;
      this.emit('bounce', { x: b.x, z: b.z, n: this.bounces, v: -b.vy });
      if (this.phase !== 'rally' || (this.net && l === 0)) return; // 내가 친 공은 친구 쪽에서 판정한다
      if (this.bounces === 1) {
        if (this.netted || team === l) return this.end(1 - l, 'net', this.last);
        if (!this.inside(b)) return this.end(1 - l, this.hits === 1 ? 'serveOut' : 'out', this.last);
        if (this.hits === 1) {
          if (abs(b.z) <= K + 0.03) return this.end(1 - l, 'serveShort', this.last);
          if (b.x * this.goal < -0.03) return this.end(1 - l, 'serveWrong', this.last);
        }
      } else this.end(l, 'twice', this.last);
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
      if (this.net) for (const k of ['x', 'y', 'z']) this.pop[k] *= 1 - min(1, dt * 14);
      if (this.phase === 'ready' || this.phase === 'serve') {
        const d = s.team ? -1 : 1;
        Object.assign(b, { x: s.x - d * 0.12, y: 0.95, z: s.z - d * 0.34, vx: 0, vy: 0, vz: 0, g: G });
        if (this.phase === 'ready' && this.phaseT > (this.wait ?? 1.25)) {
          this.phase = 'serve';
          this.phaseT = 0;
          this.emit('serve');
        } else if (this.phase === 'serve') {
          if (s.id === 0 && !this.auto) {
            const c = (this.phaseT / this.lv.gauge) % 2;
            this.gauge = c < 1 ? c : 2 - c;
          } else if (this.phaseT > 0.75 && !(this.net && s.team)) this.serve(s, rnd() < 0.5 ? 2 : 3, (rnd() - 0.5) * 1.4);
        }
      } else {
        const z0 = b.z;
        fly(b, dt * this.rate);
        if (!this.netted && z0 * b.z <= 0 && z0 !== 0 && abs(b.x) < W + 0.25 && b.y < netH(b.x)) {
          this.netted = true;
          b.z = sign(z0) * 0.03;
          this.emit('net', { x: b.x, y: b.y, v: b.vz });
          b.vz *= -0.12;
          b.vx *= 0.3;
          if (this.phase === 'rally') this.makePlan();
        }
        if (b.y < BR && b.vy < 0) {
          this.land();
          bounce(b);
          if (abs(b.vy) < 0.4) b.vy = 0;
          if (this.phase === 'dead') {
            b.vx *= 0.8;
            b.vz *= 0.8;
          }
        }
        if (this.phase === 'rally') {
          const pl = this.plan;
          if (pl && !pl.leave && !(this.net && pl.who.team) && (pl.who.id !== 0 || this.auto) && this.time >= pl.t && !pl.tried) {
            pl.tried = true;
            const p = pl.who;
            if (hypot(b.x - p.x, b.z - p.z) < 1.2 && b.y < 2.4) {
              const [t, a, q] = this.aiShot(p);
              this.strike(p, t, a, q, this.sideOf(p, b.x));
            } else this.emit('whiff', { p, far: true });
          }
          if (this.phase === 'rally' && !this.auto) this.human(dt);
        }
      }
      if (this.phase === 'dead' && this.phaseT > (this.pause ?? 2.8)) {
        if (this.winner !== null && this.winner !== undefined && !this.drill) {
          this.phase = 'over';
          this.phaseT = 0;
          this.emit('over', { win: this.winner });
        } else if (!this.hold) this.begin();
      }
      this.move(dt);
    }
    move(dt) {
      const st = this.stick,
        slow = this.time - this.hitAt < this.lv.react,
        moving = hypot(st.x, st.y) > 0.15;
      for (const p of this.players) {
        p.cool = max(0, p.cool - dt);
        p.stop = max(0, p.stop - dt);
        if (this.net && p.team) {
          // 친구가 보내 준 자리로 부드럽게 간다
          const f = this.far || { x: p.tx, z: p.tz },
            k = 1 - Math.exp(-dt * 13),
            mx = (f.x - p.x) * k,
            mz = (f.z - p.z) * k,
            s = 1 - Math.exp(-dt * 14);
          p.x += mx;
          p.z += mz;
          p.vx += (mx / dt - p.vx) * s;
          p.vz += (mz / dt - p.vz) * s;
          continue;
        }
        const me = p.id === 0 && !this.auto,
          mine = this.plan && this.plan.who === p && !this.plan.leave;
        let sp = this.speed(p),
          vx = 0,
          vz = 0;
        let to = null;
        if (this.phase === 'ready' || this.phase === 'serve') to = { x: p.tx, z: p.tz };
        else if (this.phase === 'rally') to = mine && !(me && this.plan.out) ? this.plan.body : this.home(p);
        if (me && this.phase === 'rally' && moving && !this.want) {
          vx = st.x * sp;
          vz = -st.y * sp;
          to = null;
          p.free = 0.35;
        } else if (me && this.phase === 'rally') {
          p.free = max(0, (p.free || 0) - dt);
          sp *= mine ? this.lv.assist : p.free > 0 ? 0 : 0.8;
        }
        if (to && this.phase !== 'dead') {
          const dx = to.x - p.x,
            dz = to.z - p.z,
            d = hypot(dx, dz),
            v = min(sp * (this.phase === 'rally' ? 1 : 0.85), d * 7);
          if (d > 0.02) [vx, vz] = [(dx / d) * v, (dz / d) * v];
        }
        if (p.team && slow && this.phase === 'rally') [vx, vz] = [vx * 0.2, vz * 0.2];
        if (p.stop > 0 && this.phase === 'rally') [vx, vz] = [vx * 0.15, vz * 0.15];
        const a = 1 - Math.exp(-dt * 11);
        p.vx += (vx - p.vx) * a;
        p.vz += (vz - p.vz) * a;
        p.x = clamp(p.x + p.vx * dt, -5, 5);
        const nz = p.z + p.vz * dt,
          d = p.team ? -1 : 1;
        p.z = d * clamp(nz * d, 0.4, 9.2);
        if (p.stop > 0 && abs(p.z) < K + 0.12 && abs(nz) < K + 0.12 && this.last === p && p.vol) p.z = d * (K + 0.12);
      }
      // 같은 편끼리 겹치지 않게
      if (this.doubles)
        for (const [i, j] of [
          [0, 1],
          [2, 3],
        ]) {
          const a = this.all[i],
            c = this.all[j],
            dx = c.x - a.x,
            dz = c.z - a.z,
            d = hypot(dx, dz) || 0.01;
          if (d < 0.85) {
            const k = ((0.85 - d) / d) * 0.5;
            a.x -= dx * k;
            a.z -= dz * k;
            c.x += dx * k;
            c.z += dz * k;
          }
        }
    }
  }
  return { W, L, K, BR, G, netH, Match, LEVEL };
})();
if (typeof module !== 'undefined') module.exports = PB;

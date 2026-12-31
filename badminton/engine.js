// 배드민턴 규칙과 셔틀콕의 움직임. 화면 코드는 없다. 우리 편(0)은 z>0, 상대(1)는 z<0 에 선다
const BM = (() => {
  'use strict';
  const { abs, min, max, hypot, sign, sin, cos, sqrt, random: rnd } = Math;
  // 코트(미터): 복식 반 너비, 단식 반 너비, 반 길이, 쇼트 서비스 라인, 복식 롱 서비스 라인
  const W = 3.05,
    WS = 2.59,
    L = 6.7,
    S = 1.98,
    LD = 5.94,
    FLOOR = 0.03,
    G = 9.8,
    KD = 0.218, // 깃털의 공기 저항. 다 떨어질 무렵 빠르기는 초속 6.7미터쯤
    DT = 1 / 120;
  const netH = (x) => 1.524 + 0.026 * min(1, abs(x) / W);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.86;
  const clamp = (v, a, b) => max(a, min(b, v));

  // slow: 경기 시간의 빠르기 / 상대: sp 발, react 반응, err 실수, smart 빈 곳 노리기, eye 아웃 볼 보기, pace 스매시 세기, hit 스매시를 고를 확률
  // 도움: assist 내 선수가 스스로 셔틀콕 쪽으로 가는 정도, win 박자의 너그러움, gauge 서브 바늘이 가는 시간
  const LEVEL = {
    easy: { slow: 0.68, sp: 2.9, react: 0.36, err: 0.12, smart: 0.12, eye: 0.35, pace: 0.7, hit: 0.14, assist: 1, win: 1.6, help: true, gauge: 1.7 },
    normal: { slow: 0.8, sp: 4, react: 0.25, err: 0.074, smart: 0.45, eye: 0.7, pace: 0.85, hit: 0.32, assist: 0.95, win: 1.35, help: true, gauge: 1.45 },
    hard: { slow: 0.94, sp: 4.9, react: 0.16, err: 0.042, smart: 0.8, eye: 0.93, pace: 1, hit: 0.46, assist: 0.8, win: 1.05, help: false, gauge: 1.25 },
  };
  // 목표 점수마다 듀스가 끝나는 점수. 25/31 은 학교스포츠클럽대회(중·고등부), 15/21 은 2027년부터의 국제 규칙
  const CAP = { 7: 9, 11: 15, 15: 21, 25: 31 };

  function fly(b, dt) {
    const k = KD * hypot(b.vx, b.vy, b.vz) * dt;
    b.vx -= b.vx * k;
    b.vz -= b.vz * k;
    b.vy -= b.vy * k + G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
  }
  // 네트를 지나는 순간: '' 넘어감, 'cord' 테이프를 스치고 넘어감, 'net' 걸림
  function cross(b, z0) {
    if (z0 * b.z > 0 || z0 === 0 || abs(b.x) > W + 0.04) return '';
    const h = netH(b.x);
    if (b.y > h + 0.02) return '';
    if (b.y > h - 0.045) {
      b.vz *= 0.3;
      b.vx *= 0.4;
      b.vy = 0.7;
      b.y = h + 0.03;
      return 'cord';
    }
    b.z = sign(z0) * 0.04;
    b.vz *= -0.06;
    b.vx *= 0.2;
    b.vy *= 0.2;
    return 'net';
  }
  // 날아갈 길을 옆에서 본 셈: 떨어질 거리, 네트 위 높이
  function arc(v, a, y, dn) {
    let vx = v * cos(a),
      vy = v * sin(a),
      x = 0,
      yn = -9,
      t = 0;
    while (y > FLOOR && t < 6) {
      const k = KD * hypot(vx, vy) * DT;
      vx -= vx * k;
      vy -= vy * k + G * DT;
      if (x < dn && x + vx * DT >= dn) yn = y;
      x += vx * DT;
      y += vy * DT;
      t += DT;
    }
    return { x, yn, t };
  }

  const SHOT = {
    smash: { name: '스매시', v: 46, depth: 4.3, clear: 0.06 },
    kill: { name: '푸시', v: 29, depth: 4.2, clear: 0.06 },
    drive: { name: '드라이브', ang: 0.02, vmax: 36, depth: 5.2, clear: 0.12 },
    clear: { name: '하이클리어', ang: 0.62, vmax: 70, depth: 6.05, clear: 1 },
    lift: { name: '언더클리어', ang: 0.92, vmax: 70, depth: 5.95, clear: 1 },
    drop: { name: '드롭', ang: -0.08, vmax: 20, depth: 1.75, clear: 0.12 },
    hair: { name: '헤어핀', ang: 0.95, vmax: 12, depth: 0.85, clear: 0.09 },
    block: { name: '블로킹', ang: 0.2, vmax: 14, depth: 1.5, clear: 0.13 },
    short: { name: '쇼트 서브', ang: 0.25, vmax: 14, depth: 2.5, clear: 0.09 },
    long: { name: '롱 서브', ang: 0.98, vmax: 60, depth: 6.1, clear: 1 },
  };
  const DOWN = /smash|kill|drive|drop|hair|block|short/;

  class Match {
    constructor(o = {}) {
      Object.assign(this, { doubles: true, target: 11, level: 'normal', auto: false, drill: null }, o);
      this.lv = { ...LEVEL[this.level], ...(o.tune || {}) };
      if (!this.doubles && this.level !== 'hard') (this.lv.sp *= 0.93), (this.lv.err *= 1.15); // 혼자 다 뛰어야 하는 단식은 조금 너그럽게
      const mk = (id) => ({ id, team: id < 2 ? 0 : 1, x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, stop: 0, cool: 0 });
      this.all = [0, 1, 2, 3].map(mk);
      this.players = this.doubles ? this.all : [this.all[0], this.all[2]];
      this.hw = this.doubles ? W : WS;
      this.score = [0, 0];
      this.cap = CAP[this.target] || this.target + 4;
      this.serveTeam = o.first ?? 0;
      this.right = [0, 2]; // 팀마다 오른쪽 코트에 선 사람
      this.server = this.all[this.right[this.serveTeam]];
      this.ball = { x: 0, y: 1, z: 3, vx: 0, vy: 0, vz: 0 };
      this.stick = { x: 0, y: 0 };
      this.time = 0;
      this.ev = [];
      this.hitAt = this.speedOut = 0;
      this.stat = { hits: 0, perfect: 0, smash: 0, fast: 0, longest: 0, faults: {} };
      this.begin(true);
    }
    emit(k, d = {}) {
      this.ev.push({ k, ...d });
    }
    // 그 팀이 네트를 볼 때 오른쪽(true)이나 왼쪽 코트의 x 방향
    static sideX(team, right) {
      return (team ? -1 : 1) * (right ? 1 : -1);
    }
    // 서브하는 팀 점수가 짝수면 오른쪽, 홀수면 왼쪽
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
      this.hits = 0;
      this.netted = this.cord = false;
      this.plan = this.path = this.result = this.want = this.last = null;
      this.gauge = 0;
      this.lastTeam = s.team;
      this.form = [
        { k: 'att', back: 1 },
        { k: 'att', back: 3 },
      ];
      const r = this.isRight(s);
      this.court = Match.sideX(s.team, r); // 서브하는 사람의 x 방향
      this.goal = -this.court; // 대각선 코트의 x 방향
      const rt = 1 - s.team;
      this.receiver = this.all[this.doubles ? (r ? this.right[rt] : this.right[rt] ^ 1) : rt * 2];
      this.form[s.team].back = s.id ^ 1;
      this.form[rt].back = this.receiver.id ^ 1;
      for (const p of this.players) {
        const d = dir(p.team);
        if (p === s) [p.tx, p.tz] = this.doubles ? [this.court * 0.5, d * (S + 0.4)] : [this.court * 0.55, d * (S + 0.95)];
        else if (p === this.receiver) [p.tx, p.tz] = this.doubles ? [this.goal * 1.15, d * (S + 0.95)] : [this.goal * 1.1, d * (S + 1.75)];
        else if (p.team === s.team) [p.tx, p.tz] = [-this.court * 0.15, d * 4.7];
        else [p.tx, p.tz] = [-this.goal * 0.9, d * 4.6];
        if (snap) [p.x, p.z] = [p.tx, p.tz];
        p.stop = p.cool = 0;
      }
      this.emit('begin');
    }
    // 앞으로 날아갈 길: 바닥에 닿을 때까지
    predict() {
      const b = { ...this.ball },
        out = [];
      let net = this.netted;
      for (let t = 0; t < 6; t += DT) {
        const z0 = b.z;
        fly(b, DT);
        if (!net && cross(b, z0) === 'net') net = true;
        if (b.y < FLOOR) break;
        out.push({ t: this.time + t, x: b.x, y: b.y, z: b.z });
      }
      return { pts: out, land: { x: b.x, z: b.z, t: this.time + out.length * DT }, net };
    }
    inside(q) {
      return abs(q.x) <= this.hw + 0.02 && abs(q.z) <= L + 0.02;
    }
    serveBad(q) {
      if (abs(q.z) < S - 0.02) return 'serveShort';
      if (q.x * this.goal < -0.02) return 'serveWrong';
      if (abs(q.x) > this.hw + 0.02 || abs(q.z) > (this.doubles ? LD : L) + 0.02) return 'serveOut';
      return '';
    }
    // 받는 팀에서 누가, 언제, 어디서 칠지
    makePlan() {
      const team = 1 - this.lastTeam,
        d = team ? -1 : 1,
        P = this.predict();
      this.path = P;
      this.plan = null;
      if (P.net || (this.drill && team) || P.land.z * d < 0) return;
      const out = this.hits === 1 ? !!this.serveBad(P.land) : !this.inside(P.land);
      let best = null;
      for (const p of this.players) {
        if (p.team !== team || (this.hits === 1 && p !== this.receiver)) continue;
        const sp = this.speed(p),
          me = p.id === 0 && !this.auto;
        for (let i = 8; i < P.pts.length; i += 4) {
          const q = P.pts[i],
            t = q.t - this.time;
          if (q.z * d < 0.14 || q.y > 2.72 || q.y < 0.24) continue;
          const side = this.sideOf(p, q),
            over = q.y > 1.75,
            body = { x: q.x - side * d * (over ? 0.26 : 0.6), z: q.z + d * (over ? 0.24 : 0.42) };
          body.z = d * max(0.5, abs(body.z));
          const run = hypot(body.x - p.x, body.z - p.z),
            need = max(0, run - 0.3) / sp + (p.team ? this.lv.react : 0.14);
          let c = t * 0.55 + min(1, need / t) * 0.35 + (q.y < 1 ? 0.3 : 0) + (q.y < 0.5 ? 0.25 : 0) + (q.y > 2.5 ? (q.y - 2.5) * 0.8 : 0);
          if (need > t) c += 2 + (need - t) * 6;
          if (me) c += max(0, 0.45 - t) * 1.1; // 누를 틈을 조금 더 준다
          if (me && this.doubles) c -= 0.12; // 헷갈리는 공은 내가 치게
          if (!best || c < best.c) best = { c, who: p, t: q.t, x: q.x, y: q.y, z: q.z, body, side, late: need > t };
        }
      }
      if (!best) return;
      const human = best.who.id === 0 && !this.auto;
      if (out) {
        best.out = true;
        if (!human && rnd() < (best.who.team ? this.lv.eye : 0.85)) best.leave = true;
      }
      best.team = team;
      this.plan = best;
    }
    sideOf(p, q) {
      const o = (q.x - p.x) * (p.team ? -1 : 1);
      return o > (q.y > 1.75 ? -0.95 : -0.2) ? 1 : -1; // 1 포핸드, -1 백핸드 (모두 오른손잡이)
    }
    speed(p) {
      return p.team ? this.lv.sp : p.id === 0 && !this.auto ? 4.5 : 4.1;
    }
    // 셔틀콕이 없을 때 설 자리. 복식은 공격할 때 앞뒤로, 수비할 때 나란히
    home(p) {
      const d = p.team ? -1 : 1,
        b = this.ball;
      if (!this.doubles) {
        const k = this.last && this.last.team === p.team ? this.lastKind : '';
        return { x: clamp(b.x * 0.22, -0.55, 0.55), z: d * (/hair|block/.test(k) ? 2.9 : /lift|clear|long/.test(k) ? 4 : 3.6) };
      }
      const f = this.form[p.team];
      if (f.k === 'att') return f.back === p.id ? { x: clamp(b.x * 0.35, -1, 1), z: d * 4.9 } : { x: clamp(b.x * 0.4, -1.1, 1.1), z: d * 2.35 };
      const mate = this.all[p.id ^ 1],
        s = abs(p.x - mate.x) < 0.05 ? (p.id % 2 ? 1 : -1) : sign(p.x - mate.x);
      return { x: s * 1.4 + clamp(b.x * 0.15, -0.35, 0.35), z: d * 4 };
    }

    // ---- 치기 ----
    // 목표 지점에 떨어지면서 네트를 넘는, 가장 낮은 길을 찾는다
    launch(to, o) {
      const b = this.ball,
        e = o.err || 0,
        dx = to.x + gauss() * e * 5 - b.x,
        dz = to.z + sign(to.z) * gauss() * e * 11 - b.z,
        D = hypot(dx, dz) || 0.1,
        dn = (abs(b.z) / (abs(dz) || 0.1)) * D,
        h = netH(b.x + (dx * dn) / D) + o.clear + e * 0.45;
      let a, v, r;
      if (o.v) {
        v = o.v;
        let lo = -1.3,
          hi = 0.35;
        for (let i = 0; i < 16; i++) {
          a = (lo + hi) / 2;
          if (arc(v, a, b.y, dn).x < D) lo = a;
          else hi = a;
        }
        for (let i = 0; i < 90 && arc(v, a, b.y, dn).yn < h; i++) a += 0.014;
      } else {
        let bv = 999,
          ba = 0.8;
        for (a = o.ang; a < 1.42; a += 0.05) {
          let lo = 0.5,
            hi = 95;
          for (let i = 0; i < 16; i++) {
            v = (lo + hi) / 2;
            r = arc(v, a, b.y, dn);
            if (r.x < D) lo = v;
            else hi = v;
          }
          if (r.yn >= h && v < bv) [bv, ba] = [v, a];
          if (bv <= o.vmax) break;
        }
        [v, a] = [min(bv, 80), ba];
      }
      v *= 1 + gauss() * e * (o.v ? 0.3 : 0.5);
      a += gauss() * e * 0.3;
      const z = gauss() * e * 0.3,
        ux = (dx * cos(z) - dz * sin(z)) / D,
        uz = (dx * sin(z) + dz * cos(z)) / D;
      b.vx = ux * v * cos(a);
      b.vz = uz * v * cos(a);
      b.vy = v * sin(a);
      this.speedOut = v;
    }
    // 단추와 셔틀콕 높이에 따라 기술이 정해진다
    static kindOf(type, y, near) {
      if (type === 'drive') return y > 1.62 && near < 2.3 ? 'kill' : y > 1.95 ? 'smash' : y > 1.02 ? 'drive' : 'lift';
      if (type === 'drop') return y > 1.8 && near > 2.3 ? 'drop' : near < 2.7 ? 'hair' : 'block';
      return y > 1.62 ? 'clear' : 'lift';
    }
    strike(p, type, aim, q, side) {
      const b = this.ball,
        d = p.team ? -1 : 1,
        human = p.id === 0 && !this.auto,
        kind = Match.kindOf(type, b.y, abs(b.z));
      const hard = /smash|kill/.test(this.lastKind) ? 1 : 0;
      const o = { ...SHOT[kind] };
      if (kind === 'smash') o.v *= p.team ? this.lv.pace : human ? [0.62, 0.74, 0.9, 1.06][q] : 0.88;
      if (kind === 'kill') o.v *= p.team ? this.lv.pace : human ? [0.7, 0.8, 0.95, 1.1][q] : 0.9;
      o.err = human ? [0.12, 0.085, 0.035, 0.008][q] : p.team ? this.lv.err : 0.045;
      // 빠른 공, 뛰어가서 친 공, 길어진 랠리일수록 실수가 는다
      if (!human) o.err *= (0.62 + (1 - q) * 1.4 + hard * 1.1) * (1 + max(0, this.hits - 5) * 0.13);
      const lim = this.hw - 0.32;
      if (abs(b.z) < 0.2) b.z = d * 0.2;
      this.launch({ x: clamp(aim.x, -lim, lim), z: -d * clamp(o.depth + (aim.y || 0) * 0.45, 0.6, 6.3) }, o);
      this.touch(p, kind);
      p.stop = kind === 'smash' ? 0.3 : 0.16;
      p.cool = 0.3;
      const km = this.speedOut * 3.6;
      if (p.id === 0) {
        this.stat.hits++;
        if (human && q === 3) this.stat.perfect++;
        if (kind === 'smash') {
          this.stat.smash++;
          this.stat.fast = max(this.stat.fast, km);
        }
      }
      this.emit('hit', { p, kind, q, side, km, x: b.x, y: b.y, z: b.z });
      this.makePlan();
    }
    touch(p, kind) {
      this.hits++;
      this.netted = this.cord = false;
      this.lastTeam = p.team;
      this.last = p;
      this.lastKind = kind;
      this.hitAt = this.time;
      this.want = null;
      // 내려 꽂거나 짧게 놓으면 공격(앞뒤), 띄우면 수비(나란히)
      const deep = abs(p.z) > 3.3;
      this.form[p.team] = DOWN.test(kind) ? { k: 'att', back: deep ? p.id : p.id ^ 1 } : { k: 'def', back: p.id };
    }
    serve(p, type, q, aim, over = 0) {
      const d = p.team ? -1 : 1,
        human = p.id === 0 && !this.auto,
        kind = type === 'drop' ? 'short' : 'long',
        o = { ...SHOT[kind] },
        hw = this.hw;
      // 라켓에 맞는 순간 셔틀콕은 바닥에서 1.15미터 아래
      Object.assign(this.ball, { x: p.x + d * (kind === 'long' ? 0.34 : 0.06), y: kind === 'long' ? 0.78 : 1.02, z: p.z - d * 0.5 });
      let depth = kind === 'long' ? (this.doubles ? 5.45 : 6.1) : 2.42;
      if (over) depth += kind === 'long' ? 0.5 + over * 2 : 1.1 + over * 3;
      else depth -= [kind === 'long' ? 4.6 : 0.95, kind === 'long' ? 1.3 : -0.55, kind === 'long' ? 0.4 : -0.2, 0][q];
      if (!human) o.err = (p.team ? this.lv.err : 0.04) * (kind === 'long' ? 0.5 : 0.62);
      else o.err = 0.006;
      this.phase = 'rally';
      this.hits = 0;
      this.launch({ x: this.goal * clamp(hw * 0.44 + aim * this.goal * hw * 0.42, 0.18, hw - 0.2), z: -d * depth }, o);
      this.touch(p, kind);
      p.stop = 0.25;
      this.emit('hit', { p, kind, q, side: kind === 'long' ? 1 : -1, km: this.speedOut * 3.6, x: this.ball.x, y: this.ball.y, z: this.ball.z });
      this.makePlan();
    }
    aiShot(p) {
      const b = this.ball,
        near = abs(b.z),
        y = b.y,
        foes = this.players.filter((f) => f.team !== p.team),
        smart = p.team ? this.lv.smart : 0.5,
        hit = p.team ? this.lv.hit : 0.34,
        r = rnd();
      let type;
      if (y > 1.62 && near < 2.3) type = r < 0.55 + smart * 0.4 ? 'drive' : 'drop';
      else if (y > 1.95) type = r < hit * (near > 5.6 ? 0.55 : near < 4.4 ? 1.6 : 1) ? 'drive' : r < hit + 0.24 ? 'drop' : 'clear';
      else if (y > 1.02) type = r < 0.42 ? 'drive' : r < 0.68 ? 'drop' : 'clear';
      else if (near < 2.7) type = r < 0.42 ? 'drop' : 'clear';
      else type = r < 0.3 ? 'drop' : 'clear';
      // 빈 곳: 여러 자리 가운데 상대에게서 가장 먼 곳
      const w = this.hw - 0.4;
      let x = (rnd() - 0.5) * w * 1.7;
      if (rnd() < smart) {
        const far = (v) => min(...foes.map((f) => abs(f.x - v)));
        x = [-w, -w / 2, 0, w / 2, w].reduce((a, v) => (far(v) > far(a) ? v : a), 0) + (rnd() - 0.5) * 0.5;
      }
      const pl = this.plan,
        off = hypot(p.x - pl.body.x, p.z - pl.body.z);
      return [type, { x, y: 0 }, clamp(1.1 - off * 1.3, 0, 1)];
    }

    // 교실: 상대가 연습 공을 하나 넘겨 준다. clear 높고 깊게, net 네트 앞에 짧게, smash 가운데에 높이
    feed(kind) {
      this.begin();
      const p = this.all[2],
        me = this.all[0],
        x = (rnd() - 0.5) * 1.3;
      Object.assign(p, { x: x * 0.4, z: kind === 'net' ? -2.3 : -4, vx: 0, vz: 0 });
      Object.assign(me, { x: 0, z: kind === 'net' ? 3 : 3.9, vx: 0, vz: 0 });
      this.phase = 'rally';
      this.hits = 4;
      Object.assign(this.ball, { x: p.x - 0.3, y: 1, z: p.z + 0.4 });
      this.launch({ x, z: { clear: 5.7, net: 1.15, smash: 4.3 }[kind] }, { ...SHOT[kind === 'net' ? 'hair' : 'lift'], err: 0 });
      this.touch(p, kind === 'net' ? 'hair' : 'lift');
      this.emit('hit', { p, kind: this.lastKind, q: 2, side: 1, km: 0, x: this.ball.x, y: this.ball.y, z: this.ball.z });
      this.makePlan();
    }

    // 사람이 단추를 눌렀다: drive 강하게, drop 살살, clear 높이
    press(type) {
      const p = this.all[0];
      if (this.phase === 'serve' && this.server === p && !this.auto) {
        const g = this.gauge,
          z = this.zone(),
          over = g > z[3] ? (g - z[3]) * 2.5 : 0,
          q = over ? 1 : g >= z[1] && g <= z[2] ? 3 : g >= z[0] ? 2 : g > z[0] - 0.22 ? 1 : 0;
        this.emit('timing', { q: over ? 0 : q, serve: true, over: !!over });
        this.serve(p, type, q, this.stick.x, over);
        return true;
      }
      if (this.phase !== 'rally' || p.cool > 0 || this.lastTeam === 0) return false;
      this.want = { type, at: this.time };
      return true;
    }
    zone() {
      const w = this.level === 'easy' ? 0.06 : this.level === 'hard' ? -0.03 : 0;
      return [0.5 - w, 0.64 - w / 2, 0.8 + w / 2, 0.9 + w / 3];
    }
    human() {
      const p = this.all[0],
        w = this.want,
        b = this.ball,
        pl = this.plan;
      if (!w) return;
      const k = this.lv.win,
        mine = pl && pl.who === p,
        early = mine ? pl.t - w.at : 9,
        reach = hypot(b.x - p.x, b.z - p.z);
      const go = (q) => {
        if (!w.told) this.emit('timing', { q, early: early > 0 });
        this.strike(p, w.type, { x: this.stick.x ? this.stick.x * (this.hw - 0.4) : this.easyAim(), y: this.stick.y }, q, this.sideOf(p, b));
      };
      // 제때 눌렀으면 가장 좋은 자리까지 기다렸다가 친다
      if (mine && early > -0.34 * k && early < 0.38 * k) {
        const e = abs(early),
          q = e < 0.085 * k ? 3 : e < 0.19 * k ? 2 : 1;
        if (!w.told) {
          w.told = true;
          this.emit('timing', { q, early: early > 0 });
        }
        if (this.time < pl.t - DT) return;
        if (reach < 1.45 && b.y < 2.9 && b.z > 0.08) return go(q);
        this.want = null;
        this.emit('whiff', { p, far: true });
        p.cool = 0.3;
        return;
      }
      if (reach < 1.1 && b.y < 2.6 && b.z > 0.1 && !(mine && early > 0)) return go(1);
      if (this.time - w.at > 0.1) {
        this.want = null;
        p.cool = 0.22;
        this.emit('whiff', { p, early: true });
      }
    }
    // 방향을 정하지 않으면 상대가 없는 쪽으로 조금
    easyAim() {
      const f = this.players.filter((q) => q.team),
        a = f.reduce((s, q) => s + q.x, 0) / f.length;
      return clamp(-a * 0.8, -1.3, 1.3);
    }

    end(win, why, by) {
      if (this.phase !== 'rally') return;
      const s = this.serveTeam;
      this.phase = 'dead';
      this.phaseT = 0;
      this.plan = this.want = null;
      this.stat.longest = max(this.stat.longest, this.hits);
      if (by && by.id === 0) this.stat.faults[why] = (this.stat.faults[why] || 0) + 1;
      let kind = 'drill';
      if (!this.drill) {
        // 랠리 포인트: 서브와 상관없이 랠리를 이긴 팀이 1점
        this.score[win]++;
        if (win === s) {
          kind = 'point';
          if (this.doubles) this.right[s] ^= 1; // 서브한 팀이 이기면 짝과 자리를 바꾸고 같은 사람이 계속 서브
        } else {
          kind = 'sideout';
          this.serveTeam = win; // 자리는 그대로. 점수가 짝수면 오른쪽, 홀수면 왼쪽 사람이 서브
          this.server = this.all[this.doubles ? this.right[win] ^ (this.score[win] % 2) : win * 2];
        }
      }
      const [a, b] = this.score;
      this.winner = !this.drill && ((max(a, b) >= this.target && abs(a - b) >= 2) || max(a, b) >= this.cap) ? (a > b ? 0 : 1) : null;
      this.result = { win, why, by, kind, hits: this.hits, over: this.winner !== null, shot: this.lastKind, x: this.ball.x, z: this.ball.z };
      this.emit('end', this.result);
    }
    land() {
      const b = this.ball,
        l = this.lastTeam,
        team = b.z > 0 ? 0 : 1;
      this.emit('floor', { x: b.x, z: b.z, v: -b.vy });
      if (this.phase !== 'rally') return;
      if (this.netted || team === l) return this.end(1 - l, 'net', this.last);
      const bad = this.hits === 1 ? this.serveBad(b) : this.inside(b) ? '' : 'out';
      if (bad) return this.end(1 - l, bad, this.last);
      this.end(l, 'floor', this.last);
    }
    update(dt) {
      this.acc = (this.acc || 0) + min(dt, 0.1) * this.lv.slow;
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
        Object.assign(b, { x: s.x, y: 1, z: s.z - d * 0.45, vx: 0, vy: 0, vz: 0 });
        if (this.phase === 'ready' && this.phaseT > (this.wait ?? 1.1)) {
          this.phase = 'serve';
          this.phaseT = 0;
          this.emit('serve');
        } else if (this.phase === 'serve') {
          if (s.id === 0 && !this.auto) {
            const c = (this.phaseT / this.lv.slow / this.lv.gauge) % 2;
            this.gauge = c < 1 ? c : 2 - c;
          } else if (this.phaseT > 0.7) this.serve(s, this.svType(s), 3, (rnd() - 0.5) * 1.5);
        }
      } else {
        const z0 = b.z;
        if (b.y > FLOOR || b.vy > 0) fly(b, dt);
        if (!this.netted) {
          const c = cross(b, z0);
          if (c) {
            this.netted = c === 'net';
            this.cord = true;
            this.emit(c, { x: b.x, y: b.y, v: b.vz });
            if (this.phase === 'rally') this.makePlan();
          }
        }
        if (b.y <= FLOOR && b.vy < 0) {
          b.y = FLOOR;
          const v = -b.vy;
          this.land();
          b.vy = v > 1.2 ? v * 0.16 : 0;
          b.vx *= 0.3;
          b.vz *= 0.3;
          if (!b.vy) b.vx = b.vz = 0;
        }
        if (this.phase === 'rally') {
          const pl = this.plan;
          if (pl && !pl.leave && (pl.who.id !== 0 || this.auto) && this.time >= pl.t && !pl.tried) {
            pl.tried = true;
            const p = pl.who;
            if (hypot(b.x - p.x, b.z - p.z) < 1.3) this.strike(p, ...this.aiShot(p), this.sideOf(p, b));
            else this.emit('whiff', { p, far: true });
          }
          if (this.phase === 'rally' && !this.auto) this.human();
        }
      }
      if (this.phase === 'dead' && this.phaseT > (this.pause ?? 2.6) * this.lv.slow) {
        if (this.winner !== null && this.winner !== undefined && !this.drill) {
          this.phase = 'over';
          this.phaseT = 0;
          this.emit('over', { win: this.winner });
        } else if (!this.hold) this.begin();
      }
      this.move(dt);
    }
    svType() {
      return rnd() < (this.doubles ? 0.75 : 0.3) ? 'drop' : 'clear';
    }
    move(dt) {
      const st = this.stick,
        slow = this.time - this.hitAt < this.lv.react,
        moving = hypot(st.x, st.y) > 0.15;
      for (const p of this.players) {
        p.cool = max(0, p.cool - dt);
        p.stop = max(0, p.stop - dt);
        const me = p.id === 0 && !this.auto,
          mine = this.plan && this.plan.who === p && !this.plan.leave,
          rally = this.phase === 'rally';
        let sp = this.speed(p),
          vx = 0,
          vz = 0,
          to = null;
        if (this.phase === 'ready' || this.phase === 'serve') to = { x: p.tx, z: p.tz };
        else if (rally) to = mine && !(me && this.plan.out) ? this.plan.body : this.home(p);
        if (rally && !mine) sp *= 0.78;
        if (me && rally && moving && !this.want && this.lastTeam !== 0) {
          vx = st.x * sp;
          vz = -st.y * sp;
          to = null;
          p.free = 0.3;
        } else if (me && rally) {
          p.free = max(0, (p.free || 0) - dt);
          sp *= mine ? this.lv.assist : p.free > 0 ? 0 : 1;
        }
        if (to) {
          const dx = to.x - p.x,
            dz = to.z - p.z,
            d = hypot(dx, dz),
            v = min(sp * (rally ? 1 : 0.8), d * 8);
          if (d > 0.02) [vx, vz] = [(dx / d) * v, (dz / d) * v];
        }
        if (p.team && slow && rally) [vx, vz] = [vx * 0.2, vz * 0.2];
        if (p.stop > 0 && rally) [vx, vz] = [vx * 0.15, vz * 0.15];
        const a = 1 - Math.exp(-dt * 12);
        p.vx += (vx - p.vx) * a;
        p.vz += (vz - p.vz) * a;
        p.x = clamp(p.x + p.vx * dt, -3.9, 3.9);
        const d = p.team ? -1 : 1;
        p.z = d * clamp((p.z + p.vz * dt) * d, 0.45, 7.7);
      }
      // 같은 편끼리 겹치지 않게
      if (this.doubles)
        for (const i of [0, 2]) {
          const a = this.all[i],
            c = this.all[i + 1],
            dx = c.x - a.x,
            dz = c.z - a.z,
            d = hypot(dx, dz) || 0.01;
          if (d < 0.8) {
            const k = ((0.8 - d) / d) * 0.5;
            a.x -= dx * k;
            a.z -= dz * k;
            c.x += dx * k;
            c.z += dz * k;
          }
        }
    }
  }
  return { W, WS, L, S, LD, G, CAP, SHOT, netH, Match, LEVEL };
})();
if (typeof module !== 'undefined') module.exports = BM;

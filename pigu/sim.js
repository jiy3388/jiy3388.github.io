// 피구 규칙과 움직임. 화면이나 접속은 모른다. step(dt)를 부르면 경기가 흐르고, 일어난 일은 events에 쌓인다.
(function (root) {
  'use strict';
  const W = 1600, H = 800, MID = W / 2, SIDE = 130, // 양 끝 SIDE만큼이 외야
    BALL = 13, HOLD = 7, CATCH = 0.55, REST = 1.05, LAST = 60, GOLD = 30;
  const rnd = (a, b) => a + Math.random() * (b - a),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  class Match {
    constructor({ players, time = 180 }) {
      this.phase = 'count';
      this.t = 5;
      this.time = time;
      this.events = [];
      this.players = [];
      this.balls = [];
      this.R = players.length <= 8 ? 33 : players.length <= 16 ? 28 : 23;
      this.late = false;
      players.forEach((p) => this.add(p));
      for (const team of [0, 1]) {
        const mine = this.players.filter((p) => p.team === team), rows = Math.ceil(Math.sqrt(mine.length * 1.3));
        mine.forEach((p, i) => {
          const c = Math.floor(i / rows), inRow = Math.min(rows, mine.length - c * rows), d = 130 + c * 105;
          p.x = team ? W - SIDE - d + 60 : SIDE + d - 60;
          p.y = (H * ((i % rows) + 1)) / (inRow + 1);
        });
      }
      const n = clamp(Math.round(players.length / 8), 1, 4);
      for (let i = 0; i < n; i++) this.drop(MID, (H * (i + 1)) / (n + 1), 0);
    }
    add(o, out) {
      const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, face: o.team ? Math.PI : 0, zone: 'in', ball: null, dir: null, wind: 0, windT: 0,
        catchT: 0, rest: 0, safe: 0, lag: 0, fly: null, run: 0, act: 0, hits: 0, catches: 0, backs: 0, ai: { t: rnd(0, 1), seen: null } }, o);
      if (out) {
        p.zone = 'out';
        const b = this.box(p);
        p.x = (b[0] + b[1]) / 2;
        p.y = rnd(100, H - 100);
        p.outAt = this.clock || 0;
      }
      this.players.push(p);
      return p;
    }
    remove(p) {
      if (p.ball) this.free(p.ball);
      this.players = this.players.filter((q) => q !== p);
    }
    drop(x, y, z) {
      const b = { x, y, z, vx: 0, vy: 0, vz: 0, live: false, by: null, holder: null, hold: 0, roll: 0, shot: 0, idle: 0, strong: false };
      this.balls.push(b);
      return b;
    }
    // 서 있을 수 있는 곳. 위쪽은 머리와 이름표가 점수판에 가리지 않게 비워 둔다. 내야는 자기 코트, 외야는 상대 코트 뒤
    box(p) {
      const r = this.R, right = (p.team === 1) === (p.zone === 'in');
      const [a, b] = p.zone === 'in' ? [SIDE, MID] : [0, SIDE];
      return right ? [W - b + r * 0.8, W - a - r * 0.8, r * 5 - 41, H - 8] : [a + r * 0.8, b - r * 0.8, r * 5 - 41, H - 8];
    }
    reach(p, b) {
      const x = this.box(p), m = this.R;
      return b.x > x[0] - m && b.x < x[1] + m;
    }
    alive(team) {
      return this.players.filter((p) => p.team === team && p.zone === 'in').length;
    }
    say(k, o) {
      this.events.push({ k, ...o });
    }
    // 던질 곳을 고른다. 미는 쪽에 있는 상대를 먼저, 안 밀면 가장 가까운 상대
    target(p) {
      let best = null, low = 1e9;
      for (const q of this.players) {
        if (q.team === p.team || q.zone !== 'in' || q.fly) continue;
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
        let s = d;
        if (p.dir !== null) {
          const off = Math.abs(turn(Math.atan2(dy, dx) - p.dir));
          if (off > 0.62) continue;
          s = d * 0.5 + off * 900;
        }
        if (s < low) (low = s), (best = q);
      }
      return best;
    }
    throwBall(p, power = 0, wobble = 0) {
      const b = p.ball;
      if (!b || p.fly || !(this.phase === 'play' || this.phase === 'gold')) return false;
      const strong = power >= 1, v = 640 + 300 * clamp(power, 0, 1), q = this.target(p);
      let a;
      if (q) {
        const d = Math.hypot(q.x - p.x, q.y - p.y) / v;
        a = Math.atan2(q.y + q.vy * d * 0.55 - p.y, q.x + q.vx * d * 0.55 - p.x);
      } else a = p.dir !== null ? p.dir : (p.team === 1) === (p.zone === 'in') ? Math.PI : 0;
      a += rnd(-wobble, wobble);
      p.ball = null;
      Object.assign(b, { holder: null, live: true, by: p, from: p.zone, strong, x: p.x + Math.cos(a) * 12, y: p.y + Math.sin(a) * 12, z: 34,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 95, shot: b.shot + 1, idle: 0 });
      p.face = a;
      p.lag = 0.35;
      p.act = 0.3;
      p.wind = 0;
      this.say('throw', { p, strong });
      return true;
    }
    grab(p) {
      if (p.ball || p.rest > 0 || p.fly) return false;
      p.catchT = CATCH;
      p.rest = REST;
      return true;
    }
    free(b) {
      if (b.holder) b.holder.ball = null;
      Object.assign(b, { holder: null, live: false, z: 30, vx: rnd(-60, 60), vy: rnd(-60, 60), vz: 60 });
    }
    take(p, b) {
      Object.assign(b, { holder: p, live: false, hold: 0, vx: 0, vy: 0, vz: 0 });
      p.ball = b;
      p.catchT = 0;
      p.wind = 0;
      p.ai.t = rnd(0.5, 1.6);
    }
    move(p, zone) {
      if (p.ball) this.free(p.ball);
      p.zone = zone;
      const b = this.box(p);
      p.fly = { t: 0, x0: p.x, y0: p.y, x1: zone === 'in' ? clamp(p.x, b[0] + 90, b[1] - 150) : (b[0] + b[1]) / 2, y1: clamp(p.y, this.R * 5 - 39, H - 60) };
      if (zone === 'in') p.fly.x1 = p.team ? W - SIDE - 170 : SIDE + 170;
      p.catchT = 0;
      p.vx = p.vy = 0;
      if (zone === 'out') p.outAt = this.clock;
      else {
        p.safe = 2.6;
        p.backs++;
      }
    }
    hit(p, b) {
      const s = b.by;
      this.say('out', { p, s, strong: b.strong });
      s.hits++;
      Object.assign(b, { live: false, vx: -b.vx * 0.22, vy: b.vy * 0.2 + rnd(-90, 90), vz: 230 });
      this.move(p, 'out');
      if (this.phase === 'gold') return this.end(s.team);
      if (s.zone === 'out' && this.players.includes(s) && !s.fly) {
        this.move(s, 'in');
        this.say('back', { p: s, why: 'hit' });
      }
      const n = this.alive(p.team);
      if (!n) this.end(1 - p.team);
      else if (n === 1) this.say('last', { p: this.players.find((q) => q.team === p.team && q.zone === 'in') });
    }
    end(win) {
      if (this.phase === 'end') return;
      this.phase = 'end';
      this.win = win;
      this.say('end', { win });
    }
    step(dt) {
      this.clock = (this.clock || 0) + dt;
      if (this.phase === 'end') return this.flow(dt * 0.35);
      const was = Math.ceil(this.t);
      this.t -= dt;
      if (this.phase === 'count') {
        if (this.t <= 0) {
          this.phase = 'play';
          this.t = this.time;
          this.say('go');
        } else if (Math.ceil(this.t) < was && this.t < 3) this.say('tick', { n: Math.ceil(this.t) });
      } else if (this.phase === 'play') {
        if (!this.late && this.t <= LAST) {
          this.late = true;
          const n = Math.max(1, Math.round(this.balls.length * 0.7));
          for (let i = 0; i < n; i++) {
            const b = this.drop(MID + (i % 2 ? 160 : -160), (H * (i + 1)) / (n + 1), 420 + i * 60);
            if (n === 1) b.x = MID;
          }
          this.say('more', { n });
        }
        if (this.t <= 10 && Math.ceil(this.t) < was && this.t > 0) this.say('tick', { n: Math.ceil(this.t) });
        if (this.t <= 0) {
          const a = this.alive(0), b = this.alive(1);
          if (a !== b) this.end(a > b ? 0 : 1);
          else {
            this.phase = 'gold';
            this.t = GOLD;
            this.say('gold');
          }
        }
      } else if (this.t <= 0) this.end(-1);
      this.flow(dt);
    }
    flow(dt) {
      const R = this.R, on = this.phase === 'play' || this.phase === 'gold';
      for (const p of this.players) {
        for (const k of ['catchT', 'rest', 'safe', 'lag', 'act']) p[k] = Math.max(0, p[k] - dt);
        if (p.fly) {
          const f = p.fly;
          f.t += dt / 0.95;
          const e = Math.min(1, f.t), s = e * e * (3 - 2 * e);
          p.x = f.x0 + (f.x1 - f.x0) * s;
          p.y = f.y0 + (f.y1 - f.y0) * s;
          if (e >= 1) p.fly = null;
          continue;
        }
        if (p.bot && this.phase !== 'end') this.think(p, dt, on);
        const v = this.phase === 'end' ? 0 : p.wind ? 130 : p.catchT > 0 ? 110 : p.ball ? 215 : 250,
          tx = p.dir === null ? 0 : Math.cos(p.dir) * v, ty = p.dir === null ? 0 : Math.sin(p.dir) * v, k = Math.min(1, dt * 13);
        p.vx += (tx - p.vx) * k;
        p.vy += (ty - p.vy) * k;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.windT = p.wind ? p.windT + dt : 0;
        if (p.dir !== null) p.face = p.dir;
        p.run += Math.hypot(p.vx, p.vy) * dt;
      }
      const P = this.players;
      for (let i = 0; i < P.length; i++)
        for (let j = i + 1; j < P.length; j++) {
          const a = P[i], b = P[j];
          if (a.fly || b.fly) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = R * 1.7 - d;
          if (over > 0) {
            const s = (over * 0.25) / d;
            a.x -= dx * s; a.y -= dy * s; b.x += dx * s; b.y += dy * s;
          }
        }
      for (const p of P) {
        if (p.fly) continue;
        const b = this.box(p);
        p.x = clamp(p.x, b[0], b[1]);
        p.y = clamp(p.y, b[2], b[3]);
      }
      for (const b of this.balls) this.ball(b, dt, on);
    }
    ball(b, dt, on) {
      const R = this.R, p = b.holder;
      if (p) {
        b.x = p.x + Math.cos(p.face) * R * 0.75;
        b.y = p.y + Math.sin(p.face) * R * 0.45 + 1;
        b.z = p.wind ? 50 : 26;
        if (on && (b.hold += dt) > HOLD) this.throwBall(p, 0, 0.35);
        return;
      }
      // 빠른 공이 사람을 건너뛰지 않게 나눠서 움직인다
      const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 14));
      for (let i = 0; i < n && !b.holder; i++) {
        const h = dt / n;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.z += b.vz * h;
        b.vz -= (b.live ? 150 : 900) * h;
        if (b.z < 0) {
          b.z = 0;
          b.live = false;
          if (b.vz < -70) this.say('bounce', { b, v: -b.vz });
          b.vz = b.vz < -70 ? -b.vz * 0.55 : 0;
          b.vx *= 0.7;
          b.vy *= 0.7;
        }
        if (b.x < BALL || b.x > W - BALL) (b.x = clamp(b.x, BALL, W - BALL)), (b.vx *= -0.5), (b.live = false);
        if (b.y < R * 5 - 62 || b.y > H - BALL) (b.y = clamp(b.y, R * 5 - 62, H - BALL)), (b.vy *= -0.5), (b.live = false);
        if (on) this.touch(b);
      }
      if (b.holder) return;
      if (b.z === 0) {
        const f = Math.exp(-1.5 * dt);
        b.vx *= f;
        b.vy *= f;
        // 주울 사람이 없는 곳에 멈춘 공은 코트로 굴려 보낸다
        if (Math.hypot(b.vx, b.vy) < 40) {
          b.idle += dt;
          const can = this.players.some((q) => this.reach(q, b));
          if (b.idle > (can ? 5 : 0.7)) {
            b.vx = can ? (b.x < MID ? 1 : -1) * 260 : b.x < MID ? 330 : -330;
            b.vy = (H / 2 - b.y) * 0.4;
            b.idle = 0;
          }
        } else b.idle = 0;
      }
      b.roll += Math.hypot(b.vx, b.vy) * dt;
    }
    touch(b) {
      const R = this.R;
      for (const p of this.players) {
        if (p.fly) continue;
        const d = Math.hypot(p.x - b.x, p.y - 6 - b.y);
        if (b.live) {
          if (p === b.by || d > R + BALL) continue;
          if (p.team === b.by.team) {
            // 내야와 외야 사이의 패스
            if (p.zone !== b.from && !p.ball && d < R + 6) return this.take(p, b), this.say('pass', { p });
          } else if (p.zone === 'in' && !(p.safe > 0)) {
            if (p.catchT > (b.strong ? 0.17 : 0) && !p.ball) {
              p.catches++;
              this.take(p, b);
              // 사람이 많으면 한 번 받을 때 두 명이 돌아온다
              const back = this.players.filter((q) => q.team === p.team && q.zone === 'out' && !q.fly).sort((x, y) => x.outAt - y.outAt).slice(0, this.players.length >= 20 ? 2 : 1);
              this.say('catch', { p, back: back.length });
              for (const q of back) this.move(q, 'in'), this.say('back', { p: q, why: 'catch' });
              return;
            }
            return this.hit(p, b);
          }
        } else if (d < R + BALL + 5 && b.z < 45 && !p.ball && p.lag <= 0) {
          this.take(p, b);
          return this.say('pick', { p });
        }
      }
    }
    // 컴퓨터 친구
    think(p, dt, on) {
      const a = p.ai, R = this.R, box = this.box(p);
      a.t -= dt;
      if (!on) return void (p.dir = null);
      const go = (x, y) => (Math.hypot(x - p.x, y - p.y) < 14 ? (p.dir = null) : (p.dir = Math.atan2(y - p.y, x - p.x)));
      if (p.ball) {
        const q = this.target({ ...p, dir: null });
        if (a.t < 0.45 && !p.wind && Math.random() < 0.4) p.wind = 1;
        if (a.t <= 0 && q) {
          p.dir = Math.atan2(q.y - p.y, q.x - p.x);
          const w = p.wind;
          this.throwBall(p, w ? 1 : 0.3, 0.13);
          p.dir = null;
        } else if (p.zone === 'in') go(p.team ? MID + 60 : MID - 60, p.y);
        else p.dir = null;
        return;
      }
      if (p.zone === 'in')
        for (const b of this.balls) {
          if (!b.live || b.by.team === p.team) continue;
          const v2 = b.vx * b.vx + b.vy * b.vy, t = ((p.x - b.x) * b.vx + (p.y - b.y) * b.vy) / v2;
          if (t < 0 || t > 0.55) continue;
          const mx = b.x + b.vx * t - p.x, my = b.y + b.vy * t - p.y;
          if (Math.hypot(mx, my) > R + BALL + 14) continue;
          if (a.seen !== b || a.shot !== b.shot) {
            a.seen = b;
            a.shot = b.shot;
            const r = Math.random();
            a.plan = r < 0.2 ? 'catch' : r < 0.6 ? 'dodge' : 'miss';
          }
          if (a.plan === 'catch' && t < 0.22) this.grab(p);
          if (a.plan === 'dodge') {
            const side = b.vx * (p.y - b.y) - b.vy * (p.x - b.x) > 0 ? 1 : -1;
            p.dir = Math.atan2(b.vy, b.vx) + (side * Math.PI) / 2;
          }
          return;
        }
      let near = null, low = 1e9;
      for (const b of this.balls) {
        if (b.holder || b.live || !this.reach(p, b)) continue;
        const d = Math.hypot(b.x - p.x, b.y - p.y),
          ahead = this.players.filter((q) => q !== p && !q.fly && !q.ball && q.team === p.team && q.zone === p.zone && Math.hypot(b.x - q.x, b.y - q.y) < d).length;
        if (ahead < 2 && d < low) (low = d), (near = b);
      }
      if (near) return go(near.x, near.y);
      if (a.t <= 0 || !a.to) {
        a.t = rnd(0.7, 2);
        const back = p.team ? [W - SIDE - 380, box[1]] : [box[0], SIDE + 380];
        a.to = p.zone === 'in' ? [rnd(...back), rnd(box[2], box[3])] : [rnd(box[0], box[1]), rnd(box[2], box[3])];
      }
      go(...a.to);
    }
  }
  root.Pigu = { Match, W, H, MID, SIDE, BALL, HOLD, CATCH, REST };
})(typeof window === 'undefined' ? globalThis : window);

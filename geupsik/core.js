// 급식실 대소동 규칙. 화면 없이 돌아가며, 두 휴대폰이 같은 seed 로 같은 줄을 만든다.
// 사람마다 자기 기록(rec)만 고치고 서로 통째로 보내므로, 늦게 오거나 빠져도 어긋나지 않는다.
(function (root) {
  'use strict';
  const FRONT = 4, // 배식대 앞에 서는 사람 수
    LIMIT = 11, // 줄이 이만큼 되면 끝
    LEVEL = [0.32, 0.58, 0.86], // 조금, 보통, 많이
    BAND = 0.1, // 초록 칸의 절반
    PERFECT = 0.05,
    RATE = [0.72, 0.86], // 밥, 국이 1초에 차는 양
    CUT_T = 7; // 새치기가 달아나기까지
  const AMOUNT = ['조금', '보통', '많이'];

  // 통에 담긴 양. 밥과 국은 사람 수, 반찬은 개수
  const CAP = [6, 6, 9, 9, 9];
  // gap: 사람이 오는 간격(초). refill 통이 빔, whisper 귓속말, swap 자리 바꾸기, cut 새치기, lift 같이 들기
  const DAYS = [
    { key: '월', name: '월요일', title: '첫 배식', menu: ['rice', 'miyeok', 'kimchi', 'egg', 'tomato'], total: 15, gap: 3.8, tip: '밥과 국은 꾹 눌렀다가 초록 칸에서 떼요. 반찬은 점선 개수만큼 톡톡 눌러요.' },
    { key: '화', name: '화요일', title: '통이 비었어요', menu: ['grain', 'doenjang', 'kkakdugi', 'sausage', 'mandarin'], total: 17, gap: 3.7, refill: 1, tip: '내 통이 비면 친구만 채워 줄 수 있어요. 도움 단추가 반짝이면 꾹 눌러 친구 통을 채워 줘요.' },
    { key: '수', name: '수요일', title: '수다날', menu: ['fried', 'corn', 'danmuji', 'donkatsu', 'yogurt'], total: 19, gap: 3.7, refill: 1, whisper: 0.34, tip: '부끄러운 친구는 내 주문을 짝꿍에게 귓속말로 해요. 말로 알려 주거나 도움 단추로 전해 줘요.' },
    { key: '목', name: '목요일', title: '자리 바꿔!', menu: ['rice', 'yukgae', 'kimchi', 'gangjeong', 'tteok'], total: 21, gap: 3.6, refill: 1, whisper: 0.2, swap: 7, cut: 1, tip: '배식하다가 둘이 자리를 바꿔요. 새치기가 끼어들면 도움 단추로 돌려보내요.' },
    { key: '금', name: '금요일', title: '전교생이 몰려온다', menu: ['black', 'kongnamul', 'kimchi', 'mandu', 'pudding'], total: 24, gap: 3.4, refill: 1, whisper: 0.22, swap: 9, cut: 1, lift: 7, tip: '무거운 국통이 오면 둘이 같은 때에 단추를 꾹 눌러 함께 들어요.' },
    { key: '끝', name: '끝없는 줄', title: '몇 명까지 될까?', menu: ['rice', 'yukgae', 'kimchi', 'donkatsu', 'pudding'], total: 9999, gap: 3.8, endless: 1, refill: 1, whisper: 0.2, swap: 10, cut: 1, lift: 12, tip: '줄이 점점 빨라져요. 줄이 문밖으로 넘칠 때까지 몇 명이나 먹일 수 있을까요?' },
  ];

  const rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const newRec = () => ({ done: 0, q: [], used: [0, 0, 0, 0, 0], ref: [0, 0, 0, 0, 0], told: [], cut: 0, a: [0, 0, 0, 0, 0], miss: 0, hold: false, em: [0, 0], perfect: 0 });

  class Game {
    // cfg: { day, seed, flip }. flip 이 0 이면 0번(방장)이 밥과 국
    constructor(cfg, on = () => {}) {
      this.cfg = cfg;
      this.d = DAYS[cfg.day];
      this.on = on;
      this.t = -7; // 0 이 되기 전에는 오늘의 규칙을 보여 준다
      this.P = [newRec(), newRec()];
      this.S = [];
      this.rnd = rng(cfg.seed);
      this.master = true; // 줄 넘침, 점수, 같이 들기를 정하는 쪽
      this.gone = 0; // 배식을 마치고 떠난 사람
      this.sum = this.happy = this.combo = this.best = this.lifts = this.liftP = this.esc = this.caught = 0;
      this.cutSeen = 0;
      this.over = null;
      this.sat = [];
      this.press = [null, null]; // 지금 누르고 있는 것
      this.lock = [0, 0];
      this.helpP = [0, 0];
      this.pour = [-1, -1];
      this.ok = [[], []]; // 밥, 국을 다 담았는지
    }
    student(i) {
      while (this.S.length <= i) {
        const n = this.S.length,
          r = this.rnd,
          d = this.d,
          prev = n ? this.S[n - 1].at : 0;
        const gap = d.endless ? Math.max(1.9, d.gap - n * 0.036) : d.gap * (n > d.total * 0.6 ? 0.9 : 1);
        // 셋은 이미 와 있고, 가끔 두셋이 몰려온다
        const at = n < 3 ? n * 0.35 : prev + gap * (n % 5 === 4 ? 0.35 : n % 5 === 0 ? 1.55 : 0.8 + r() * 0.5);
        let kind = 'kid';
        const big = r();
        if (n > 4 && (d.key === '금' || d.endless || d.key === '수') && n % 8 === 6) kind = ['pe', 'head', 'home'][Math.floor(r() * 3)];
        else if (big < 0.16) kind = 'small';
        else if (big > 0.84) kind = 'big';
        const lv = () => (kind === 'pe' || kind === 'big' ? 2 : kind === 'small' ? 0 : [0, 1, 1, 2][Math.floor(r() * 4)]);
        const want = [lv(), kind === 'big' ? 1 + Math.floor(r() * 2) : lv(), 0, 0, 0];
        const max = kind === 'pe' ? 5 : kind === 'big' ? 4 : 2 + Math.floor(r() * 2) + (this.cfg.day > 1 ? 1 : 0);
        for (let k = 0; k < (kind === 'small' ? 2 : max); k++) {
          let s = 2 + Math.floor(r() * 3);
          if (want[s] >= 3) s = 2 + ((s - 1) % 3);
          want[s]++;
        }
        const wr = r(),
          ww = r();
        const whisper = d.whisper && n > 1 && kind !== 'pe' && kind !== 'head' && wr < d.whisper ? (ww < 0.5 ? 1 : 2) : 0; // 1 밥과 국, 2 반찬
        this.S.push({ n, at, kind, want, whisper, look: Math.floor(r() * 1e6) });
      }
      return this.S[i];
    }
    get total() { return this.d.total; }
    arrived(i, late = 0) { return i < this.total && this.student(i).at + late <= this.t; }
    get here() { // 지금까지 온 사람
      let n = this.S.length ? Math.min(this.cnt || 0, this.total) : 0;
      while (this.arrived(n)) n++;
      return (this.cnt = n);
    }
    get line() { return this.here - this.gone; }
    // 0 밥과 국, 1 반찬
    role(p, i = this.P[p].done) {
      const sw = this.d.swap ? Math.floor(Math.min(i, this.total - 1) / this.d.swap) : 0;
      return (p + (this.cfg.flip ? 1 : 0) + sw) % 2;
    }
    stations(p) { return this.role(p) ? [2, 3, 4] : [0, 1]; }
    stock(s) {
      if (!this.d.refill) return 1e9;
      const [a, b] = this.P;
      return Math.max(0, CAP[s] * (1 + a.ref[s] + b.ref[s]) - a.used[s] - b.used[s]);
    }
    fill(s) { return this.d.refill ? Math.min(1, this.stock(s) / CAP[s]) : 1; }
    get lifting() { return !!this.d.lift && this.gone < this.total && this.lifts < Math.floor(this.gone / this.d.lift); }
    // 끼어든 새치기 번호. 없으면 -1
    get cutter() {
      if (!this.d.cut || this.t < 0) return -1;
      const j = Math.floor((this.t - 14) / 23),
        s = this.t - 14 - j * 23;
      return j >= 0 && s < CUT_T && j >= Math.max(this.P[0].cut, this.P[1].cut) ? j : -1;
    }
    get cutAge() { return (this.t - 14) % 23; }
    can(p) {
      const i = this.P[p].done;
      return !this.over && !this.pause && this.t > 0 && i < this.total && i < this.gone + FRONT && this.arrived(i, 0.5) && !this.lifting;
    }
    // 내 주문을 아는지
    knows(p, i = this.P[p].done) {
      const w = i < this.total && this.student(i).whisper;
      return !w || w - 1 !== this.role(p, i) || this.P[1 - p].told.includes(i);
    }
    // 도움 단추가 지금 하는 일
    help(p) {
      if (this.over || this.lifting) return null;
      const cut = this.cutter;
      if (cut >= 0) return { k: 'cut', j: cut };
      const o = 1 - p;
      for (let i = this.P[o].done; i < Math.min(this.total, this.gone + FRONT); i++)
        if (this.arrived(i, 0.5) && !this.knows(o, i)) return { k: 'tell', i };
      if (!this.d.refill) return null;
      const s = this.stations(o).sort((a, b) => this.fill(a) - this.fill(b))[0];
      return this.fill(s) <= 0.5 ? { k: 'refill', s } : null;
    }
    // b: 0~4 음식, 'help'
    down(p, b) {
      if (this.over || this.pause) return;
      const r = this.P[p];
      if (this.press[p] !== null) this.up(p);
      this.press[p] = b;
      if (this.lifting) { r.hold = true; return; }
      if (b === 'help') {
        const h = this.help(p);
        this.pour[p] = -1;
        if (!h) return;
        if (h.k === 'cut') { r.cut = h.j + 1; this.on('cut', { p }); this.press[p] = null; }
        else if (h.k === 'tell') { r.told.push(h.i); this.on('tell', { p, i: h.i }); this.press[p] = null; }
        else { this.helpP[p] = 0; this.pour[p] = h.s; } // 누르고 있는 동안은 할 일이 바뀌지 않는다
        return;
      }
      if (!this.can(p) || this.lock[p] > this.t) return;
      if (b < 2) {
        if (this.ok[p][b]) this.on('already', { p, b });
        else if (this.stock(b) <= 0) this.on('empty', { p, b });
        return;
      }
      if (this.stock(b) < 1) return this.on('empty', { p, b });
      const st = this.student(r.done);
      if (r.a[b] >= st.want[b]) {
        r.miss++;
        this.lock[p] = this.t + 0.45;
        return this.on('no', { p, b });
      }
      r.a[b]++;
      r.used[b]++;
      this.on('put', { p, b, i: r.done });
      if ([2, 3, 4].every((s) => r.a[s] === st.want[s])) this.finish(p, Math.max(0.2, 1 - 0.35 * r.miss));
    }
    up(p) {
      const b = this.press[p],
        r = this.P[p];
      this.press[p] = null;
      this.helpP[p] = 0;
      r.hold = false;
      if ((b === 0 || b === 1) && r.a[b] > 0 && !this.ok[p][b] && this.role(p) === 0) this.settle(p, b);
    }
    settle(p, b) {
      const r = this.P[p],
        x = r.a[b] - LEVEL[this.student(r.done).want[b]];
      if (x < -BAND) return this.on('less', { p, b }); // 모자라면 더 담을 수 있다
      const q = x > BAND ? 0.3 : Math.abs(x) <= PERFECT ? 1 : 0.8;
      this.ok[p][b] = q;
      this.on('scoop', { p, b, q });
      if (this.ok[p][0] && this.ok[p][1]) this.finish(p, (this.ok[p][0] + this.ok[p][1]) / 2);
    }
    finish(p, q) {
      const r = this.P[p],
        was = this.role(p);
      r.q[r.done] = q;
      if (q === 1) r.perfect++;
      this.on('part', { p, i: r.done, q });
      r.done++;
      r.a = [0, 0, 0, 0, 0];
      r.miss = 0;
      this.ok[p] = [];
      this.lock[p] = this.t + 0.15;
      if (r.done < this.total && this.role(p) !== was) {
        this.lock[p] = this.t + 1;
        this.press[p] = null;
        this.on('swap', { p });
      }
    }
    // mine: 이 기기에서 움직이는 사람들
    tick(dt, mine = [0, 1]) {
      if (this.over || this.pause) return;
      this.t += dt;
      for (const p of mine) {
        const b = this.press[p],
          r = this.P[p];
        if (b === null || this.lifting) continue;
        if (b === 'help') {
          const s = this.pour[p];
          if (s >= 0) {
            this.helpP[p] += dt / 0.9;
            if (this.helpP[p] >= 1) {
              r.ref[s]++;
              this.helpP[p] = 0;
              this.press[p] = null;
              this.on('refill', { p, s });
            }
          }
        } else if (b < 2 && this.role(p) === 0 && this.can(p) && !this.ok[p][b] && this.lock[p] <= this.t) {
          if (this.stock(b) <= 0) {
            this.press[p] = null;
            this.on('empty', { p, b });
            if (r.a[b] > 0) this.settle(p, b);
            continue;
          }
          r.a[b] += RATE[b] * dt;
          r.used[b] += (RATE[b] * dt) / 0.58;
          if (r.a[b] >= 1.08) {
            this.settle(p, b);
            this.press[p] = null;
          }
        }
      }
      if (this.lifting) {
        if (this.master) {
          const both = this.P[0].hold && this.P[1].hold;
          this.liftP = Math.max(0, this.liftP + (both ? dt / 1.3 : -dt * 0.8));
          if (this.liftP >= 1) { this.lifts++; this.liftP = 0; }
        }
      } else for (const p of mine) this.P[p].hold = false;
      if (this.liftSeen === undefined) this.liftSeen = 0;
      if (this.lifts > this.liftSeen) {
        this.liftSeen = this.lifts;
        for (const p of mine) { this.press[p] = null; this.P[p].hold = false; }
        this.on('lifted', {});
      }
      // 새치기를 돌려보냈는지
      if (this.d.cut && this.t > 14) {
        const caught = Math.max(this.P[0].cut, this.P[1].cut),
          j = Math.floor((this.t - 14) / 23);
        while (this.cutSeen <= j) {
          if (caught > this.cutSeen) { this.caught++; this.cutSeen++; this.on('caught', {}); }
          else if (this.cutSeen < j || this.cutAge >= CUT_T) {
            this.cutSeen++;
            if (this.master) { this.esc++; this.combo = 0; }
            this.on('escaped', {});
          } else break;
        }
      }
      while (this.gone < Math.min(this.P[0].done, this.P[1].done)) this.leave();
      if (this.master) {
        if (this.gone >= this.total) this.end(true);
        else if (this.line >= LIMIT) this.end(false);
      }
    }
    leave() {
      const i = this.gone++,
        s = this.student(i),
        wait = this.t - s.at;
      const v = Math.max(0, Math.min(1, ((this.P[0].q[i] ?? 0.8) + (this.P[1].q[i] ?? 0.8)) / 2 - Math.max(0, Math.min(0.35, (wait - 20) / 60))));
      this.sat[i] = v;
      if (this.master) {
        this.sum += v;
        if (v >= 0.75) { this.happy++; this.combo++; this.best = Math.max(this.best, this.combo); }
        else this.combo = 0;
      }
      this.on('leave', { i, v });
    }
    // 기다리다 지친 정도 0~1
    tired(i) { return Math.max(0, Math.min(1, (this.t - this.student(i).at - 10) / 25)); }
    end(win) {
      const pct = this.gone ? Math.max(0, Math.round((this.sum / this.gone) * 100 - this.esc * 3)) : 0;
      this.over = { win, n: this.gone, pct, best: this.best, happy: this.happy, caught: this.caught, esc: this.esc, star: win ? (pct >= 90 ? 3 : pct >= 74 ? 2 : 1) : 0, perfect: this.P.map((r) => r.perfect) };
      this.on('end', this.over);
    }
    // ---- 주고받기 ----
    pack(p) {
      const r = this.P[p],
        f = (x) => Math.round(x * 100) / 100;
      return [r.done, r.q.slice(-8), r.used.map(f), r.ref, r.told.slice(-6), r.cut, r.a.map(f), r.miss, +r.hold, r.em, r.perfect];
    }
    unpack(p, m) {
      const r = this.P[p],
        was = { done: r.done, a: r.a, told: r.told.length, cut: r.cut, ref: r.ref, em: r.em[0] };
      if (!Array.isArray(m) || m[0] < r.done) return;
      m[1].forEach((q, k) => (r.q[m[0] - m[1].length + k] = q));
      const told = m[4].filter((i) => !r.told.includes(i));
      Object.assign(r, { done: Math.min(m[0], this.total), used: m[2], ref: m[3], told: [...r.told, ...told], cut: Math.max(r.cut, m[5]), a: m[6], miss: m[7], hold: !!m[8], em: m[9], perfect: m[10] });
      if (told.length) this.on('told', { p, i: told[0] });
      r.ref.forEach((n, s) => n > was.ref[s] && this.on('refilled', { p, s }));
      if (r.em[0] !== was.em) this.on('em', { p, e: r.em[1] });
      if (r.done > was.done) this.on('part', { p, i: r.done - 1, q: r.q[r.done - 1], far: true });
    }
    packHost() { return [Math.round(this.sum * 100) / 100, this.happy, this.combo, this.best, this.lifts, Math.round(this.liftP * 100) / 100, this.esc]; }
    unpackHost(m) { if (m[4] >= this.lifts) [this.sum, this.happy, this.combo, this.best, this.lifts, this.liftP, this.esc] = m; }
  }

  // 혼자 할 때의 짝꿍, 또는 나간 친구 대신. sp 는 빠르기
  class Bot {
    constructor(g, p, sp = 1, miss = 0.06) {
      Object.assign(this, { g, p, sp, miss, wait: 0.6, aim: null, i: -1 });
    }
    tick(dt) {
      const { g, p } = this,
        r = g.P[p];
      if (g.over || g.pause) return;
      if (g.lifting) {
        if ((this.lt = (this.lt || 0) + dt) > 0.7 && !r.hold) g.down(p, 0);
        return;
      }
      this.lt = 0;
      if (g.press[p] === 'help') { if (g.pour[p] < 0) g.up(p); return; }
      if (g.press[p] !== null) {
        const b = g.press[p];
        if (!g.can(p) || r.a[b] >= this.aim || g.ok[p][b]) { g.up(p); this.wait = 0.32 / this.sp; }
        return;
      }
      if ((this.wait -= dt) > 0) return;
      const h = g.help(p);
      if (h && h.k === 'cut') {
        if (g.cutAge > 5.2) { g.down(p, 'help'); this.wait = 0.3; return; } // 사람이 먼저 막을 틈을 준다
      } else if (h && (h.k === 'tell' || g.fill(h.s) < 0.24 || !g.can(p))) {
        if ((this.ht = (this.ht || 0) + dt) > 0.7) { this.ht = 0; g.down(p, 'help'); this.wait = 0.3; }
        if (h.k === 'tell' || this.ht) return;
      }
      if (!g.can(p)) return;
      const i = r.done,
        w = g.student(i).want;
      if (i !== this.i) { this.i = i; this.wait = 0.4 / this.sp; this.un = 0; return; }
      if (!g.knows(p) && (this.un += dt) < 9) return; // 끝내 안 알려 주면 눈치로 담는다
      if (g.role(p) === 0) {
        const b = g.ok[p][0] ? 1 : 0;
        if (g.stock(b) <= 0) return;
        this.aim = LEVEL[w[b]] + (Math.random() < this.miss ? 0.14 : (Math.random() - 0.5) * 0.13) - 0.01;
        g.down(p, b);
      } else {
        const b = [2, 3, 4].find((s) => r.a[s] < w[s] && g.stock(s) >= 1);
        if (b === undefined) return;
        g.down(p, b);
        g.up(p);
        this.wait = (0.3 + Math.random() * 0.12) / this.sp;
      }
    }
  }
  const api = { Game, Bot, DAYS, FRONT, LIMIT, LEVEL, BAND, PERFECT, AMOUNT, CAP, CUT_T };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);

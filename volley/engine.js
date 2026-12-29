// 배구 경기 엔진. 화면을 모르는 순수 계산이라, 나중에 서버에서도 그대로 쓸 수 있다.
// 좌표(미터): x 가로, y 높이, z 세로. 네트는 z=0. 0번 팀은 z>0 쪽, 1번 팀은 z<0 쪽.
(function (root) {
  'use strict';
  const G = 9.8,
    R = 0.165; // 공은 만화처럼 진짜보다 크다
  const W = 4.5,
    L = 9,
    NET = 2.24; // 정규 코트 9×18m, 여자부 네트 높이
  const JUMP = 5.02,
    PG = 10.5,
    RISE = JUMP / PG; // 1.2미터를 0.48초에 솟는다 (PG 는 사람에게만 쓰는 중력)
  const SPIKE = 3.7,
    TOSS = 4.7,
    SETY = 2.55,
    PASS = 5.1; // 때리는 높이, 토스 꼭대기, 토스하는 높이, 리시브 꼭대기
  // 서브 네 가지: v 빠르기, trick 받기 까다로움, ok 네트를 넘기는 데 필요한 타이밍 정확도
  const BEST = [0.7, 0.84],
    NEAR = [0.6, 0.92],
    SERVE = {
      float: { v: 14, trick: 2.6, ok: 0.5 },
      jump: { v: 18.5, trick: 0, ok: 0.8 },
      drive: { v: 16, trick: 1.8, ok: 0.5 },
      under: { v: 9, trick: 0, ok: 0.3 },
    };
  // 서브 타이밍 정확도 0~1. 빨간 칸이면 1이고 멀어질수록 준다. 기술마다 ok 보다 낮으면 네트에 걸린다. SAFE 는 넘어가는 구간
  const EARLY = 0.4,
    LATER = 0.16,
    acc = (g) => max(0, g < BEST[0] ? 1 - (BEST[0] - g) / EARLY : g > BEST[1] ? 1 - (g - BEST[1]) / LATER : 1),
    SAFE = (k) => [BEST[0] - (1 - SERVE[k].ok) * EARLY, BEST[1] + (1 - SERVE[k].ok) * LATER];
  // 띄워 치는 서브: 띄운 지 TT 초 뒤에 공이 때리기 좋은 높이로 내려온다. 그때 바늘이 빨간 칸 한가운데다. RUNUP 은 스카이 서브가 물러서는 거리
  const TT = 1.25,
    SWEEP = TT / 0.77,
    RUNUP = 3.1,
    POST = 0.95,
    HOP = 1.25; /* 끝줄에서 서브 자리까지, 스카이 서브가 뛰는 곳까지. 모두 줄 밖이다 */
  const TEAM = 3; // 한 팀 인원. 0 왼쪽 뒤, 1 오른쪽 뒤, 2 앞 가운데(세터)
  // 속공(1번 템포)은 공이 센 것이 아니라 박자다. 세터 손에 공이 닿을 때 공격수는 이미 뛰고 있고, 세터는 그 손에 짧게 얹어 준다. 공이 떠 있는 시간은 0.4초 남짓이라 블로커가 늦는다.
  // 꼭대기 QTOSS, 때리는 높이 QH. 그만큼 덜 뛴다 (올라가는 데 QRISE 초). B속공은 조금 높게(QTOSS+0.06) 떠서 반 박자 늦다. 뛰는 때가 맞아야 통한다: qg 3 딱 맞음, 2 조금 어긋남, 1 많이 어긋남
  const QTOSS = 3.17,
    QH = 3.16,
    QRISE = 0.39,
    QFLY = [0.4, 0.49],
    QPRE = 0.27,
    riseOf = (pl) => (pl && pl.rise) || RISE;
  const qg = (o, w = 1) => {
    const off = (o + 0.035) / w - 0.035;
    return off >= -0.13 && off <= 0.06 ? 3 : off >= -0.2 && off <= 0.12 ? 2 : 1;
  };
  const LEAD = { recv: 0.18, set: 0.18, over: 0.18, attack: RISE }; // 공이 닿기 몇 초 전에 누르면 딱 맞나
  // 판정: 공이 닿기 몇 초 전에 눌렀나. 3 딱 맞음, 2 조금 어긋남, 1 많이 어긋남, 0 너무 이름. [3의 처음, 3의 끝, 2의 끝, 1의 끝]
  const WIN = {
      touch: [0.06, 0.3, 0.44, 0.62],
      jump: [RISE - 0.12, RISE + 0.13, RISE + 0.23, RISE + 0.36],
      air: [0, 0.15, 0.25, 0.42],
    },
    QUAL = [0.1, 0.42, 0.74, 1],
    LATE = 0.1;
  // ease: 스파이크 타이밍을 이만큼 넓게 봐준다. 단, 0.8초보다 일찍 뛰면 공이 오기 전에 내려오므로 아직 이르다고 본다
  const judge = (k, t0, ease = 1) => {
    const [a, b, c, d] = WIN[k],
      t = k === 'touch' ? t0 : k === 'jump' && t0 > 0.8 ? 9 : (a + b) / 2 + (t0 - (a + b) / 2) / ease;
    return {
      g: t > d ? 0 : t > c ? 1 : t > b ? 2 : t >= a ? 3 : t >= a - (k === 'jump' ? 0.08 : 0.06) ? 2 : 1,
      w: t > b ? 1 : t < a ? -1 : 0,
    };
  };
  // 필살기 게이지가 차는 양: 딱 맞음, 조금 어긋남, 그 밖
  const FILL = [0.11, 0.055, 0.02],
    ULT = ['ace', 'setter', 'libero', 'middle'];
  // 필살기는 모두 스파이크. 블로킹을 뚫고, 네트를 넘은 뒤가 다르다: 천둥은 가장 빠르고, 유성은 뚝 떨어지고, 회오리는 옆으로 휘고, 대포는 받아도 튕겨 나간다
  const ULTV = { ace: 1.4, setter: 1.28, libero: 1.28, middle: 1.28 };
  // 뛰는 순간 공까지 이 거리(미터) 안이면 어느 쪽으로 달리던 중이라도 손이 닿는다. [어려움, 보통, 쉬움]
  const DIG = 1.2; // 리시브가 팔에 맞는 높이. 뻗은 팔뚝 높이와 같다
  const HIT = [2.5, 3.2, 3.9];
  const GAP = 1.9; // 빈 곳을 노리면 상대가 그만큼 늦게 움직인다
  // 블로킹 수 싸움: 누르면 네트로 가서 때맞춰 뜨고, 스틱으로 왼쪽(-1), 가운데(0), 오른쪽(1)을 고른다. [어려움, 보통, 쉬움]
  // LOCK 공이 맞기 몇 초 전까지 고를 수 있나, FAKE 상대가 몸을 엉뚱한 쪽으로 돌려 속이는 비율, STUFF 읽었을 때 바로 떨어뜨리는 비율
  const LOCK = [0.12, 0.04, 0],
    FAKE = [0.25, 0.15, 0.05],
    STUFF = [0.4, 0.45, 0.55];
  // 두 명 블로킹: 내가 막으러 가면 동료 한 명이 안쪽 옆에 붙어 함께 뜬다. PAIR 따라오는 비율. 동료 쪽으로 온 공은 동료 손에 맞는다
  const PAIR = [0.55, 0.65, 0.8];
  // 강한 공을 잘 못 받으면 네트를 넘어간다(OVER). 넘어온 공은 바로 때릴 수 있다: 다이렉트 스파이크
  const OVER = { foe: 0.1, mate: 0.02, me: 0.12 };
  const DUMP = 0.12; // 컴퓨터 세터가 2단 공격을 하는 정도 (솜씨에 곱한다)
  const RUN = 5.4; // 사람이 끝까지 달릴 때 속도
  // 상대 팀: skill 솜씨, power 힘, block 블로킹을 뜨는 정도(1이면 솜씨대로). assist 는 사람을 돕는 정도
  // ease 스파이크 타이밍을 넓게 봐주는 정도, give 내 스파이크를 건드리고도 놓치는 비율
  // wild 우리 동료가 받은 공이 엉뚱하게 튀는 정도, wake 우리 동료가 스파이크에 늦게 움직이는 정도 (1이면 솜씨대로)
  const LEVEL = {
    easy: { skill: 0.16, power: 0.68, block: 0.35, assist: 2, ease: 1.9, give: 0.3, wild: 0.3, wake: 0.6 },
    normal: { skill: 0.26, power: 0.76, block: 0.45, assist: 1, ease: 1.6, give: 0.32, wild: 0.35, wake: 0.65 },
    hard: { skill: 0.46, power: 0.9, block: 0.75, assist: 0, ease: 1.15, give: 0.12, wild: 0.55, wake: 0.8 },
  };
  const { min, max, abs, hypot, sqrt } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));

  const me0 = (m, p) => p && p.human && m.driven(p) && !m.drill;
  class Match {
    constructor(o = {}) {
      this.vs = !!o.vs; // 친구가 상대 팀이다. 두 팀의 조건이 똑같다
      this.calm = o.calm || 1; // 스파이크 빠르기에 곱한다. 대결은 두 팀, 아니면 상대 팀만
      this.duo = !!o.duo; // 친구가 우리 팀이다
      if (o.seed != null) {
        // 두 휴대폰에서 똑같이 이어지는 난수
        this.seed = o.seed | 0;
        this.rnd = () => {
          this.seed = (this.seed + 0x6d2b79f5) | 0;
          let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      } else this.rnd = o.random || Math.random;
      this.level = LEVEL[o.level] || LEVEL.normal;
      this.target = o.target || 7;
      this.skill = [0.6, this.level.skill];
      this.power = [0.95, this.level.power];
      if (this.vs) {
        this.skill = [0.5, 0.5];
        this.power = [0.95, 0.95];
      }
      this.time = 0;
      this.score = [0, 0];
      this.turn = [0, 0];
      this.events = [];
      this.stats = { rallies: 0, touches: 0, longest: 0, spike: 0, block: 0, ace: 0, perfect: 0 };
      this.ball = { x: 0, y: 1, z: 8, vx: 0, vy: 0, vz: 0 };
      this.players = Array.from({ length: TEAM * 2 }, (_, id) => {
        const team = id < TEAM ? 0 : 1,
          s = team ? -1 : 1,
          pos = id % TEAM;
        return {
          id,
          team,
          s,
          pos,
          home: [-2.5, 2.5, 0][pos] * s,
          base: pos === 2 ? 3 : 6,
          x: 0,
          y: 0,
          z: 0,
          vx: 0,
          vz: 0,
          vy: 0,
          human: false,
          idle: 0,
          mx: 0,
          mz: 0,
          arm: null,
          jumpAt: 0,
          stun: 0,
          react: 0,
          held: {},
          guard: null,
        };
      });
      this.style = [{}, o.foe || {}];
      this.wary = 0; // 내 블로킹에 막힌 상대가 속임수와 페인트를 늘리는 정도
      this.caller = null;
      // style: 상대 팀의 색깔
      {
        const f = this.style[1];
        this.skill[1] = clamp(this.skill[1] + (f.skill || 0), 0.1, 0.9);
        this.power[1] *= f.power || 1;
        if (f.ult) this.players[TEAM].role = f.ult;
      }
      this.winner = -1;
      this.call = 'open';
      this.decoy = null;
      this.pierce = false;
      this.same = [0, 0];
      this.lag = 0; // 친구의 누름이 인터넷 때문에 늦게 온 만큼
      this.lens = [0, 0]; // 지난 서브의 길이
      this.dumps = [0, 0]; // 2단 공격을 되풀이하면 상대가 읽는다
      this.habit = [0.3, 0.3];
      // 속공을 얼마나 자주 쓰나: 상대 블로커가 이것을 보고 미리 뛸지 정한다
      this.was = ['', '']; // 같은 공격만 되풀이하면 상대가 읽는다
      if (o.drill) {
        // teach 배구 교실: 점수 대신 됐나 안 됐나만 본다. 그만하라고 할 때(N)까지 쉬운 공을 보낸다. hard 0~1 공이 흩어지는 정도
        this.drill = {
          k: o.drill,
          n: 0,
          N: o.teach ? Infinity : 10,
          sum: 0,
          log: [],
          tg: null,
          tq: 0,
          teach: !!o.teach,
          hard: 0,
        };
        this.skill = [1, 0.3];
        this.level = o.teach ? LEVEL.easy : LEVEL.normal;
        this.setHuman(0, true);
        this.feed();
        return;
      }
      this.startServe(this.rnd() < 0.5 ? 0 : 1);
    }
    setHuman(id, on) {
      const p = this.players[id];
      p.human = !!on;
      p.idle = 0;
    }
    // 20초 동안 손을 놓으면 컴퓨터가 대신 뛴다. 우리 팀 서브는 차례가 누구든 사람이 넣는다
    driven(p) {
      return p.human ? p.idle < 20 : this.phase === 'serve' && p === this.server && !!this.hand(p.team);
    }
    // 지금 서브를 넣을 사람. 친구와 같은 팀이면 사람은 자기 서브를, 컴퓨터 동료의 서브는 앞사람이 넣는다
    boss() {
      const s = this.server;
      return s && (s.human && s.idle < 20 ? s : this.hand(s.team));
    }
    // 팀에서 공을 맡을 만한 사람. 둘이면 번갈아 맡긴다
    pal(M) {
      const H = M.filter((o) => this.driven(o));
      return H.length > 1 ? H[(this.rnd() * H.length) | 0] : H[0];
    }
    hand(t) {
      return this.team(t).find((o) => o.human && o.idle < 20);
    }
    ev(k, o) {
      this.events.push(Object.assign({ k }, o));
    }
    team(t) {
      return this.players.slice(t * TEAM, t * TEAM + TEAM);
    }
    mates(p) {
      return this.team(p.team).filter((o) => o !== p);
    }
    // 누구에게 올릴까. 토스는 앞자리가, 강타는 거의 사람이 맡는다
    pickSetter(p) {
      const M = this.mates(p),
        me = this.pal(M);
      const front = M.find((o) => o.pos === 2 && o !== me);
      return me && !me.ult && this.rnd() < 0.2 ? me : front || M.find((o) => o !== me) || M[0];
    }
    pickHitter(p) {
      const M = this.mates(p),
        hot = M.find((o) => o.ult && !o.human);
      if (hot && hot.stun <= 0) return hot;
      const me = this.pal(M);
      if (me && this.rnd() < 0.92) return me;
      const N = M.filter((o) => o !== me && o.stun <= 0);
      return N[(this.rnd() * N.length) | 0] || M[0];
    }
    wing(p) {
      return (abs(p.home) > 0.5 ? Math.sign(p.home) : p.x < 0 ? -1 : 1) * 2.7;
    } // 강타를 기다리는 자리
    setX(p) {
      const h = this.hitter && this.hitter !== p ? this.hitter : this.mates(p)[0];
      return abs(p.mx) > 0.3 ? p.mx * 3.4 : clamp(h.x * 0.5 + this.wing(h) * 0.5, -3.3, 3.3);
    }
    quickX(h, x) {
      const d = h.x < x ? -1 : 1;
      return clamp(x + d * (h.far ? 1.9 : 0.9), -3.6, 3.6);
    } // A속공은 세터 1m 안, B속공은 2m 쯤. 사람은 스틱을 바깥으로 밀면 B속공
    // 내가 때릴 차례가 오기 전, 세터에게 공이 가는 동안 공격을 고를 수 있다
    calling(p) {
      const pl = this.plan;
      return (
        this.phase === 'rally' && !!pl && pl.type === 'set' && pl.team === p.team && pl.who !== p && this.hitter === p && !pl.low
      );
    }
    // 동료가 토스하려는 공 가까이에 먼저 와 있나. 누르면 내가 토스한다 (속공을 약속했거나 필살기를 칠 차례면 아니다)
    canTake(p) {
      const pl = this.plan;
      return (
        me0(this, p) &&
        this.phase === 'rally' &&
        !!pl &&
        pl.type === 'set' &&
        pl.team === p.team &&
        pl.who !== p &&
        !this.driven(pl.who) &&
        this.lastP !== p &&
        p.y <= 0 &&
        p.stun <= 0 &&
        !p.ult &&
        !(this.call === 'quick' && this.calling(p)) &&
        hypot(p.x - pl.x, p.z - pl.z) < 1.7
      );
    }
    // 내가 토스할 차례면 동료 한 명이 '나 줘!' 하고 부른다
    askFor(p) {
      const M = this.mates(p).filter((o) => o.stun <= 0);
      if (M.length < 2) return;
      this.caller = M[(this.rnd() * M.length) | 0];
      this.hitter = M.find((o) => o !== this.caller);
      this.call = 'open';
      this.decoy = null;
      this.ev('mine', { p: this.caller.id });
    }
    // 속공은 리시브가 네트 앞 세터에게 잘 갔을 때만 된다
    canQuick(pl) {
      return !pl.low && abs(pl.z) < 4 && abs(pl.x) < 3.4;
    }
    meet(p) {
      const pl = this.plan;
      if (!pl || pl.team !== p.team) return null;
      if (pl.who === p && pl.type === 'attack') return { x: pl.x, z: pl.z, tc: pl.tc, rise: riseOf(pl) };
      return pl.type === 'set' && this.call === 'quick' && this.hitter === p && pl.who !== p
        ? { x: this.quickX(p, pl.x), z: p.s * 1.2, tc: pl.tc + QFLY[+!!p.far], rise: QRISE, pre: true }
        : null;
    }
    // 고른 공격은 바꿀 때까지 이어진다. 아무 때나 고를 수 있고, 토스가 뜨기 전이면 이번 공격부터 바뀐다
    setCall(p, c) {
      if ((p.wish || 'open') !== c) {
        p.wish = c;
        this.ev('call', { p: p.id, call: c });
      }
      if (this.calling(p) && !p.pre) {
        this.call = c;
        if (c !== 'open') this.decoy = null;
      }
    }
    // ---- 필살기 ---- 게이지가 차면 켜고, 자기 기술을 쓸 때 사라진다
    fill(p, v) {
      if (!p.role || p.ult || this.drill || p.sp >= 1) return;
      p.sp = min(1, (p.sp || 0) + v);
      if (p.sp >= 1) this.arouse(p);
    }
    arouse(p) {
      p.ult = true;
      this.ev('full', { p: p.id });
      {
        const pl = this.plan;
        if (this.phase === 'rally' && pl && pl.type === 'set' && pl.team === p.team && pl.who !== p) this.hitter = p;
      }
    } // 게이지가 차면 다음 토스는 나에게 오고, 그 스파이크가 필살기가 된다
    spend(p) {
      p.ult = false;
      p.sp = 0;
    }
    // 한 사람 한 사람의 기록
    mine(p, k) {
      (p.st ||= { spike: 0, block: 0, ace: 0, perfect: 0 })[k]++;
    }
    noise(a) {
      return (this.rnd() + this.rnd() - 1) * a;
    }

    // ---- 입력 ---- x: 오른쪽 +, z: 뒤쪽 + (0번 팀이 네트를 보고 선 기준)
    input(id, i) {
      const p = this.players[id];
      if (!p.human) return;
      let x = +i.x || 0,
        z = +i.z || 0;
      const m = hypot(x, z);
      if (m > 1) {
        x /= m;
        z /= m;
      }
      if (m > 0.1 || i.hit || i.jump || i.tip) p.idle = 0;
      const a = this.phase === 'serve' && this.boss() === p ? this.server : p;
      p.mx = p.mz = 0;
      a.mx = x * p.s;
      a.mz = z * p.s;
      const h = p.held;
      if (i.hit && !h.hit) this.press(a, false);
      if (i.tip && !h.tip) this.press(a, true);
      if (i.jump && !h.jump) this.jump(p);
      p.held = { hit: !!i.hit, jump: !!i.jump, tip: !!i.tip };
    }
    press(p, tip) {
      if (this.phase === 'serve') {
        if (p !== this.server) return;
        // 한 번 누르면 바늘이 움직이고, 또 누르면 그 힘으로 때린다
        if (this.go || this.back) return;
        if (this.gauge < 0) {
          if (this.behind(p)) this.toss(p);
          else this.eager = true;
        } else if (this.time - this.gaugeAt > 0.12) this.launch(p, this.gauge, p.mx * p.s, p.serveType || 'float', p.mz * p.s);
        return;
      }
      const pl = this.plan;
      if (this.phase !== 'rally' || !pl) return;
      if (pl.team !== p.team) {
        // 상대가 때리려 할 때 누르면 네트로 가서 때맞춰 뛴다
        if (this.canBlock(p)) {
          p.guard = { g: 0, tc: pl.tc, at: pl.tc + 0.18 - RISE, x: pl.x, up: false };
          if (pl.block && pl.block.p.team === p.team) pl.block = null;
          this.pair(p);
          this.ev('guard', { p: p.id });
        }
        return;
      }
      if (this.quickNow(p)) {
        if (!p.pre) {
          const off = -this.quickIn(p);
          p.pre = true;
          p.qj = qg(off, this.level.ease);
          p.jumpAt = p.qj === 3 ? this.time + max(0, -0.05 - off) : this.time;
          p.jumpAuto = true;
          this.ev('press', { p: p.id, g: p.qj, w: off < 0 ? 1 : -1, type: 'jump' });
        }
        return;
      } // 속공: 세터가 토스하기 직전에 먼저 뛴다. 누른 때에 그대로 뛴다
      if (this.quickIn(p) !== null && this.quickIn(p) < 0.8) return this.ev('early', { p: p.id });
      const lead = pl.tc - this.time + this.lag;
      if (pl.n === 0 && pl.who !== p && !pl.who.arm && hypot(p.x - pl.x, p.z - pl.z) < 1 + 5 * lead) pl.who = p; // 내가 받겠다고 나선다
      if (this.canTake(p)) {
        pl.who.arm = null;
        pl.who = this.setter = p;
        if (this.hitter === p) this.hitter = this.pickHitter(p);
        this.call = 'open';
        this.decoy = null;
        this.askFor(p);
        this.ev('take', { p: p.id });
        if (judge('touch', lead, this.level.ease).g < 2) return; // 공이 아직 높다. 빨강일 때 한 번 더 누르면 된다
      } // 동료보다 먼저 와서 누르면 내가 토스한다
      const up = p.arm && p.arm.jump && p.y > 0 ? p.arm : null; // 스파이크로 뛰어올랐다: 떠서 한 번 더 누를 수 있다
      if (pl.who !== p || (p.arm && !up) || p.stun > 0) return;
      const air = p.y > 0,
        hit = pl.type === 'attack',
        j = judge(hit ? (air ? 'air' : 'jump') : 'touch', hit ? lead + (air ? 0 : RISE - riseOf(pl)) : lead, this.level.ease);
      if (hit && !air && pl.call === 'quick' && !pl.low && pl.n === 2) {
        const off = QRISE - lead;
        p.qj = j.g = qg(off, this.level.ease);
        j.w = off < 0 ? 1 : -1;
      }
      if (!j.g && (lead > 0.9 || this.level.assist === 2 || (hit && !air))) return this.ev('early', { p: p.id }); // 한참 이르면 다시 누를 수 있다
      if (air && hit && !p.jumpAuto) j.g = min(j.g, (p.jumpG || 2) + 1); // 뛴 때가 어긋났으면 최고가 되지 않는다
      if (up) {
        if (!j.g || this.time - p.upAt < 0.08) return this.ev('early', { p: p.id });
        {
          let L = 3 - j.g + 3 - (p.qj || 3);
          if (this.level.assist === 2 && L > 1) L--;
          p.arm = { g: j.g, q: [1, 0.72, 0.45, 0.24, 0.24][L], w: j.w, tip, L, self: L === 0 };
          if (L > 1) p.streak = 0; // 많이 어긋났으면 연속 기록도 끊긴다
        } // 뛴 때와 때린 때가 어긋난 만큼(L) 약해진다
        return this.ev('press', { p: p.id, g: j.g, w: j.w, type: pl.type, air, n: 0 });
      } // 두 번째가 진짜 때리기다. 누르지 않으면 헛친다
      p.streak = j.g === 3 ? (p.streak || 0) + 1 : 0; // 연속으로 딱 맞춘 횟수. 세 번이면 다음 강타에 불이 붙는다
      p.arm = { g: j.g, q: QUAL[j.g], w: j.w, tip, self: air && hit && !p.jumpAuto, jump: hit && !air };
      this.ev('press', { p: p.id, g: j.g, w: j.w, type: pl.type, air, n: p.streak });
      if (hit && !air) {
        p.qj = j.g;
        p.jumpAt = j.g === 3 ? max(this.time, pl.tc - riseOf(pl) - 0.04) : this.time;
        p.jumpAuto = true;
      } // 빨강이면 살짝 맞춰 주고, 어긋나면 누른 그 순간 뛴다
    }
    // 속공으로 뛸 가장 좋은 때까지 남은 시간
    quickIn(p) {
      const pl = this.plan;
      return this.calling(p) && this.call === 'quick' && this.canQuick(pl) && p.y <= 0 && p.stun <= 0
        ? pl.tc + QFLY[+!!p.far] - QRISE - this.time
        : null;
    }
    quickNow(p) {
      return this.quickIn(p) !== null && this.quickIn(p) < QPRE;
    }
    canBlock(p) {
      const pl = this.plan;
      if (this.phase !== 'rally' || !pl || pl.team === p.team || pl.type !== 'attack' || (this.drill && this.drill.k !== 'block'))
        return false;
      if (p.y > 0 || p.stun > 0 || p.slide || p.guard || pl.who.ult) return false;
      const left = pl.tc + 0.18 - RISE - this.time; // 뛸 때까지 네트 앞에 닿을 수 있나
      return left > -0.2 && hypot(p.x - pl.x, abs(p.z) - 0.6) < 1 + 5.5 * max(0, left);
    }
    // 가장 가까운 동료가 안쪽 옆에 붙어 함께 뜬다. 나머지 한 명은 뒤를 지킨다
    pair(p) {
      if (this.drill) return;
      const g = p.guard,
        side = g.x > 0.3 ? -1 : g.x < -0.3 ? 1 : this.rnd() < 0.5 ? -1 : 1,
        x = g.x + side * 0.85,
        z = p.s * 0.6,
        far = (o) => hypot(o.x - x, o.z - z),
        o = this.mates(p).sort((a, b) => far(a) - far(b))[0];
      if (o.y > 0 || o.stun > 0 || far(o) > 0.5 + 5 * max(0, g.at - this.time) || this.rnd() > PAIR[this.level.assist]) return;
      o.wing = { x, z, dir: side };
      o.jumpAt = g.at;
      this.ev('pair', { p: o.id });
    }
    // 지금 누르면 2단 공격을 할 수 있나: 내가 토스할 차례고, 공이 네트 가까이 높게 왔을 때
    canDump(p) {
      const pl = this.plan;
      return (
        this.phase === 'rally' &&
        (!this.drill || this.drill.k === 'dump') &&
        !!pl &&
        pl.who === p &&
        pl.type === 'set' &&
        !pl.low &&
        abs(pl.z) < 3.8
      );
    }
    // 막으러 가는 동안: 스틱은 막을 쪽을 고르는 데만 쓰인다
    guarding(p) {
      const g = p.guard,
        pl = this.plan;
      if (this.phase !== 'rally' || (g.up ? p.y <= 0 : !pl || pl.type !== 'attack' || pl.team === p.team)) {
        p.guard = null;
        return;
      }
      if (this.time < g.tc - LOCK[this.level.assist]) g.g = abs(p.mx) < 0.35 ? 0 : Math.sign(p.mx);
      if (!g.up && this.time >= g.at) {
        g.up = true;
        p.vx *= 0.4;
        this.jump(p);
      }
    }
    // 스파이크로 떴을 때 보여 줄 빈 곳: 받을 사람들에게서 먼 데. 늘 같은 데가 나오지 않게 조금 섞는다
    hole(p) {
      const B = this.plan.block,
        foes = this.team(1 - p.team).filter((o) => o.y <= 0 && !(B && B.p === o));
      let best = null,
        bs = -1;
      for (const [x, d] of [
        [-2.8, 4.4],
        [2.8, 4.4],
        [-2.8, 7.7],
        [2.8, 7.7],
        [0, 3.9],
        [0, 8.2],
      ]) {
        const v = min(...foes.map((o) => hypot(o.x - x, o.z + p.s * d))) + this.rnd();
        if (v > bs) {
          bs = v;
          best = { x, d, z: -p.s * d };
        }
      }
      return best;
    }
    // 스틱이 빈 곳을 가리키고 있나
    atHole(p, tip) {
      const h = this.plan && this.plan.gap;
      if (!h || abs(clamp(p.mx * 3.7, -W + 0.3, W - 0.3) - h.x) > 1.6) return false;
      return tip ? h.d < 5 : abs(6.1 - p.mz * p.s * 2.3 - h.d) < 1.6;
    }
    jump(p) {
      if (p.y > 0 && p.vy < 0) p.again = this.time + 0.16;
      if (p.y > 0 || p.stun > 0 || this.phase !== 'rally') return;
      p.jumpAuto = !!p.jumpAt;
      p.jumpG = 2;
      if (p.human && !p.jumpAuto && this.plan && this.plan.who === p && this.plan.type === 'attack') {
        const j = judge('jump', this.plan.tc - this.time + RISE - riseOf(this.plan), this.level.ease);
        p.jumpG = j.g;
        this.ev('press', { p: p.id, g: max(1, j.g), w: j.w, type: 'jump' });
      }
      const mt = this.meet(p);
      p.vy = mt ? mt.rise * PG : JUMP;
      p.y = 0.001;
      p.jumpAt = 0;
      p.upAt = this.time;
      {
        // 달려온 빠르기와 방향이 점프에 실린다. 닿을 거리(HIT)면 몸이 공 쪽으로 따라가고, 그보다 멀면 조금만 도와준다. 떠 있는 동안에는 방향을 못 바꾼다
        const pl = mt;
        if (p.human && pl) {
          const v0 = hypot(p.vx, p.vz),
            k = v0 > 4.8 ? 4.8 / v0 : 1;
          p.vx *= k;
          p.vz *= k;
          p.runup = max(0, -p.vz * p.s) + abs(p.vx) * 0.4;
          if (!pl.pre) p.vy *= 0.93 + 0.028 * min(4.8, v0); // 달려오면 더 높이 뜬다
          const t = max(0.25, pl.tc - this.time),
            x = (pl.x - p.x) / t - p.vx,
            z = (pl.z + p.s * 0.3 - p.z) / t - p.vz,
            d = hypot(x, z),
            H = [2.4, 3.3, 4][this.level.assist],
            far = d > 0.01 ? (min(H, d) / d) * 0.7 : 0,
            near = d > 0.01 ? 1 - min(0.3, 0.7 / (d * t)) : 0, // 어긋난 채 뛰면 공에서 70cm 까지 비껴서 때린다
            k1 = pl.pre ? 0 : clamp((HIT[this.level.assist] + 0.6 - hypot(pl.x - p.x, pl.z - p.z)) / 0.6, 0, 1),
            c = far + max(0, near - far) * k1;
          p.vx += x * c;
          p.vz += z * c;
          const v1 = hypot(p.vx, p.vz);
          if (v1 > 7) {
            p.vx *= 7 / v1;
            p.vz *= 7 / v1;
          }
        }
      }
      this.ev('jump', { p: p.id });
    }

    // ---- 서브 ----
    startServe(t) {
      this.phase = 'serve';
      this.phaseT = 0;
      for (const p of this.players) p.pre = p.far = p.guard = p.wing = false;
      this.serveTeam = t;
      this.server = this.team(t)[this.turn[t] % TEAM];
      this.gauge = -1;
      this.go = this.bend = null;
      this.back = this.eager = false;
      this.held = true;
      this.trick = this.dip = 0;
      this.plan = this.land = null;
      this.touches = 0;
      this.touchTeam = -1;
      this.lastP = null;
      this.lastTeam = t;
      this.kind = '';
      this.rally = 0;
      this.setter = this.hitter = this.decoy = null;
      this.call = 'open';
      this.pierce = false;
      for (const p of this.players) {
        p.arm = null;
        p.stun = p.react = p.jumpAt = p.restAt = 0;
        p.slide = null;
      }
      if (this.driven(this.server)) this.server.serveType = (this.boss() || this.server).serveType || 'float';
      else {
        const sk = this.skill[t],
          k = this.rnd();
        const f = this.style[t].serve || 0;
        this.server.serveType =
          this.rnd() < f
            ? this.rnd() < 0.6
              ? 'jump'
              : 'drive'
            : k < 0.45 - sk * 0.3
              ? 'under'
              : k < 0.75 - sk * 0.2
                ? 'float'
                : k < 0.87
                  ? 'drive'
                  : 'jump';
      }
      this.aiServeAt = 1.2 + this.rnd() * 0.6;
      this.ev('ready', { team: t, p: this.server.id });
    }
    // 끝줄 밖 서브 자리에 섰나. 걸어가는 동안 누르면 기억해 두었다가 자리에 서면 띄운다
    post(p) {
      return L + (p.serveType === 'jump' ? RUNUP : POST);
    }
    behind(p) {
      return abs(p.z) >= this.post(p) - 0.06;
    }
    toss(p) {
      this.eager = false;
      this.gaugeAt = this.time;
      this.gauge = 0;
      this.back = false;
      this.from = abs(p.z);
      p.hop = false;
      if (p.serveType !== 'under') this.ev('toss', { p: p.id });
    }
    launch(p, g, aim, type, len = 0) {
      // 너무 일찍 눌렀으면 공이 내려올 때까지 기다렸다가 (약하게) 때린다
      if (type === 'under') return this.serve(p, g, aim, type, len);
      this.gauge = g;
      this.go = { p, g, aim, type, len, at: max(this.time, this.gaugeAt + TT - 0.1) };
    }
    tossed(p, b) {
      // 띄우고 치는 동안의 공과 몸
      const s = p.s,
        jump = p.serveType === 'jump',
        rest = jump ? 1.2 : 0.6;
      let k = this.time - this.gaugeAt;
      if (k >= SWEEP + rest && !this.go) {
        this.toss(p);
        k = 0;
      }
      const y1 = jump ? 3.45 : 2.85,
        v = (y1 - 1.3 + 4.9 * TT * TT) / TT,
        up = 1.3 + v * k - 4.9 * k * k,
        to = L + RUNUP;
      this.back = k > SWEEP && !this.go;
      this.tossK = k;
      if (!this.go) this.gauge = this.back ? max(0, 1 - (k - SWEEP) / rest) : k / SWEEP;
      if (jump) {
        // 달려 나와 끝줄 앞에서 뛴다
        const t1 = TT - 0.38,
          a = clamp((k - 0.12) / (t1 - 0.12), 0, 1),
          f = max(0, k - t1),
          q = this.back ? clamp((k - SWEEP) / rest, 0, 1) : 0,
          z1 = L + HOP - (SWEEP - t1) * 0.7,
          z = this.back ? z1 + (to - z1) * q : this.from + (L + HOP - this.from) * a * (0.55 + 0.45 * a) - min(f, 0.8) * 0.7;
        p.z = s * z;
        p.vz = s * (this.back ? 1 : k > 0.12 ? -4.4 : 0) * (p.y > 0 ? 0.3 : 1);
        if (k >= t1 && !p.hop && !this.back) {
          p.hop = true;
          p.vy = 4;
          p.y = 0.001;
          p.jumpAt = 0;
          this.ev('jump', { p: p.id });
        }
      }
      this.held = this.back || (k > 0.3 && up < 1.3);
      if (this.held) return;
      const m = min(1, k / TT);
      b.y = up;
      b.x = p.x + (0.25 - 0.1 * m) * s;
      b.z = jump ? s * (this.from - 0.3 + (L + HOP - 0.97 - this.from + 0.3) * m) : p.z - s * 0.3;
    }
    // g: 막대 0~1. 0.7~0.84 가 가장 세고, 그 양옆(0.6~0.92)은 조금 약하다. 정확도가 모자라면 네트에 걸린다
    // 서브 길이: 스틱을 앞으로 밀면(-1) 네트 바로 뒤에 짧게, 뒤로 당기면(1) 끝줄 가까이 길게
    depth(td, len) {
      return len < 0 ? td + len * max(0, td - 3.7) : min(8.9, td + len * 0.9);
    }
    serve(p, g, aim, type = 'float', len = 0) {
      const b = this.ball,
        s = p.s,
        best = g >= BEST[0] && g <= BEST[1],
        near = !best && g >= NEAR[0] && g <= NEAR[1],
        S = SERVE[type],
        sure = acc(g),
        net = sure < S.ok - 1e-6;
      this.go = this.bend = null;
      this.trick = 0;
      this.phase = 'rally';
      this.phaseT = 0;
      b.x = p.x + 0.15 * s;
      b.y = type === 'under' ? 1.15 : clamp(b.y, 2.2, type === 'jump' ? 3.6 : 3.1);
      b.z = p.z - s * (type === 'jump' ? 0.7 : type === 'under' ? 0.6 : 0.3);
      const tx = s * (aim * 3.6 + this.noise(best ? 0.4 : 0.9)),
        td = this.depth(best ? 7.6 + this.noise(0.8) : near ? 7.1 + this.noise(1) : 4.4 + g * 3.4 + this.noise(0.8), len),
        mix = !net && abs(len - this.lens[p.team]) > 0.8; // 지난번과 길이가 다르면 상대가 늦게 움직인다
      this.lens[p.team] = len;
      if (net) this.arc(b.x * 0.7, 1.5, 0, 3.1);
      else if (type === 'under')
        this.arc(clamp(tx, -W + 0.6, W - 0.6), 0.85, -s * min(td, len > 0.3 ? 8.6 : 7.4), best ? 8.5 : 6.5);
      else this.drive(clamp(tx, -W + 0.4, W - 0.4), -s * td, S.v * (best ? 1 : near ? 0.88 : 0.56 + g * 0.24));
      if (!net) {
        this.trick = S.trick * (best ? 1 : near ? 0.55 : 0);
        if (type === 'float' && this.trick) this.bend = (this.rnd() < 0.5 ? -1 : 1) * (best ? 2.6 : 1.5);
      } // 플로터는 네트를 넘으며 옆으로 흔들리고, 드라이브는 뚝 떨어진다
      if (mix && this.trick + best + near) this.trick += 3; // 길이를 바꿔 넣으면 받기도 까다롭다
      this.dip = type === 'drive' && !net ? (best ? 2.2 : near ? 1.2 : 0) : 0;
      if (type !== 'jump') p.restAt = this.time + (type === 'under' ? 0.7 : 0.45);
      this.gauge = -1;
      this.touched(p, 'serve', best ? 1 : net ? 0 : near ? 0.75 : 0.5, {
        serve: type,
        sure,
        len: len < -0.45 ? -1 : len > 0.45 ? 1 : 0,
        mix,
      });
    }

    // ---- 공 ----
    // 정해진 꼭대기 높이로 (x, y, z) 에 떨어뜨린다
    arc(x, y, z, apex, gap = 0.25) {
      const b = this.ball;
      apex = max(apex, b.y + gap, y + gap);
      b.vy = sqrt(2 * G * (apex - b.y));
      const t = b.vy / G + sqrt((2 * (apex - y)) / G);
      b.vx = (x - b.x) / t;
      b.vz = (z - b.z) / t;
    }
    // 빠른 공. 네트를 넘을 때까지 속도를 낮춰 포물선을 만든다
    drive(x, z, v) {
      const b = this.ball,
        d = hypot(x - b.x, z - b.z) || 1;
      for (let i = 0; i < 40; i++, v *= 0.95) {
        const t = d / v;
        b.vx = (x - b.x) / t;
        b.vz = (z - b.z) / t;
        b.vy = (R - b.y + (G * t * t) / 2) / t;
        const c = -b.z / b.vz;
        if (c <= 0 || b.y + b.vy * c - (G * c * c) / 2 > NET + R + 0.08) break;
      }
    }
    at(h) {
      // 내려오면서 높이 h 를 지날 때
      const b = this.ball,
        q = b.vy * b.vy + 2 * G * (b.y - h);
      if (q < 0) return null;
      const t = (b.vy + sqrt(q)) / G;
      return t < 0 ? null : { t, x: b.x + b.vx * t, z: b.z + b.vz * t };
    }
    hitsNet() {
      const b = this.ball;
      if (!b.vz || b.z * b.vz >= 0) return false;
      const t = -b.z / b.vz,
        y = b.y + b.vy * t - (G * t * t) / 2;
      return y > 0 && y < NET + R && abs(b.x + b.vx * t) < W + 0.6;
    }
    isOut(l, m = 0) {
      return abs(l.x) > W + R + m || abs(l.z) > L + R + m;
    }

    // 사람과 한 팀인 컴퓨터 동료인가
    helped(p) {
      return !p.human && this.team(p.team).some((o) => o.human);
    }
    // 사람이 가려는 길(공을 다룰 차례면 공까지, 아니면 달리는 쪽)에 서 있으면 어느 옆으로 비킬지
    giveWay(p) {
      const o = this.mates(p).find((q) => this.driven(q)),
        pl = this.plan;
      if (!o) return null;
      const to = pl && pl.who === o;
      let x = to ? pl.x - o.x : o.vx * 0.6,
        z = to ? pl.z - o.z : o.vz * 0.6;
      const far = hypot(x, z),
        rx = p.x - o.x,
        rz = p.z - o.z;
      if (far < 0.3) return to && hypot(rx, rz) < 1 ? [rx / (hypot(rx, rz) || 1), rz / (hypot(rx, rz) || 1)] : null;
      x /= far;
      z /= far;
      const on = rx * x + rz * z,
        off = rx * z - rz * x;
      if (on < -0.2 || on > far + 0.9 || abs(off) > 1.1) return null;
      const k = off < 0 ? -1 : 1;
      return [z * k, -x * k];
    }
    // 다음에 누가 어디서 공을 만지나
    think(low) {
      this.plan = null;
      const land = this.at(R);
      if (!land) {
        this.land = null;
        return;
      }
      for (const p of this.players) if (p.wing && p.y <= 0) p.wing = false;
      // 우리 편이 띄운 공은 그대로 두면 네트에 걸리거나 넘어갈 공이라도, 그 전에 토스하거나 때릴 수 있으면 우리 공이다
      let ours = false;
      if (
        !low &&
        this.kind !== 'tip' &&
        this.lastTeam === this.touchTeam &&
        (this.touches === 1 || this.touches === 2) &&
        !this.bend
      ) {
        const a = this.at(this.touches === 2 ? (this.call === 'quick' ? QH : SPIKE) : SETY),
          z = a && a.z * (this.touchTeam ? -1 : 1);
        ours = !!a && a.t > 0.3 && z > 0.25 && z < 4.5;
      }
      if (!ours && this.hitsNet()) {
        this.land = null;
        return;
      }
      const team = ours ? this.touchTeam : land.z > 0 ? 0 : 1,
        s = team ? -1 : 1,
        n = team === this.touchTeam ? this.touches : 0;
      this.land = { x: land.x, z: land.z, at: this.time + land.t, out: this.isOut(land), team };
      if (n >= 3) return;
      let type = n === 0 ? 'recv' : n === 1 ? 'set' : 'over',
        c = null;
      if (n === 2 && !low) {
        c = this.at(this.call === 'quick' ? QH : SPIKE);
        if (c && c.t > 0.3 && c.z * s > 0.2 && c.z * s < 4.5) type = 'attack';
        else c = null;
      }
      const direct =
        n === 0 &&
        !low &&
        this.kind === 'recv' &&
        this.lastTeam !== team &&
        (!this.drill || this.drill.k === 'direct') &&
        this.at(SPIKE);
      if (direct && direct.t > 0.6 && direct.z * s > 0.2 && direct.z * s < 3) {
        c = direct;
        type = 'attack';
        this.call = 'open';
        this.decoy = null;
      } // 상대가 잘못 받아 네트를 넘어온 공: 바로 때린다
      if (n === 1 && !low) {
        c = this.at(SETY);
        if (c && (c.t < 0.3 || c.z * s < 0.25)) c = null;
      }
      if (!c) c = this.at(DIG) || this.at(0.85) || land;
      const D = this.drill;
      const foe = D && D.k === 'block' && team === 1 && n === 2; // 블로킹 연습에서는 상대가 때려 준다
      if (D && !foe && (team === 1 || /serve|block/.test(D.k) || (/recv|direct/.test(D.k) && n > 0) || (D.k === 'dump' && n > 1)))
        return; // 연습에서는 상대가 받지 않는다
      let P = this.team(team).filter((p) => n === 0 || p !== this.lastP);
      if (D && !foe) {
        const mine = D.k === 'flow' ? n !== 1 : { recv: 0, direct: 0, set: 1, dump: 1, spike: 2 }[D.k] === n;
        P = P.filter((p) => p.human === mine || (p.human && low && /spike|flow/.test(D.k)));
      }
      const cost = (p) =>
        hypot(p.x - c.x, p.z - c.z) +
        max(0, p.stun) * 6 +
        (p.wing ? 3 : 0) -
        (p.human ? (type === 'attack' && n === 0 ? 3.5 : 0.5) : 0) -
        (n === 1 && p === this.setter ? 3 : 0) -
        (n === 2 && p === this.hitter ? 3 : 0);
      const who = P.sort((a, b) => cost(a) - cost(b))[0];
      if (!who) return;
      const sk = this.skill[team],
        leave = n === 0 && type !== 'attack' && this.lastTeam !== team && this.isOut(land, this.noise(0.9) * (1.15 - sk) + 0.05);
      this.plan = {
        team,
        type,
        who,
        x: c.x,
        z: c.z,
        tc: this.time + c.t,
        n,
        leave,
        low: !!low,
        direct: type === 'attack' && n === 0,
        call: this.call,
        rise: type === 'attack' && n === 2 && this.call === 'quick' ? QRISE : 0,
      };
      if (this.plan.direct) this.ev('direct', { team, p: who.id });
      for (const p of this.team(team)) {
        p.arm = null;
        if (n === 2) {
          if (p.pre && p === who && type === 'attack' && this.call === 'quick') {
            p.arm = { g: p.qj, q: QUAL[p.qj], w: 0, jump: true };
            p.jumpAuto = true;
            if (p.y <= 0) p.jumpAt = this.time;
          }
          p.pre = false;
        }
      }
      if (type === 'attack' && (!D || foe) && !who.human && this.team(1 - team).some((p) => this.driven(p))) {
        // 상대는 때릴 곳을 미리 정하고 그쪽으로 몸을 돌린다. 자주 막히면 거꾸로 돌려 속인다
        const [x, d] = foe ? [D.teach ? [-2.8, 2.8][D.n % 2] : [-2.8, 0, 2.8][(this.rnd() * 3) | 0], 6] : this.aim(who, false),
          dir = x < -1.4 ? -1 : x > 1.4 ? 1 : 0,
          fake = this.rnd() < (foe ? (D.n > 6 && !D.teach ? 0.35 : 0) : FAKE[this.level.assist] + this.wary * 0.35); // 연습에서는 일곱째부터 속인다
        this.plan.course = { x, d, dir, fake, tell: fake ? (dir ? -dir : this.rnd() < 0.5 ? -1 : 1) : dir };
      }
      if (type === 'attack' && !D) {
        // 상대 팀 가운데 한 명이 막으러 갈지 정한다
        const B = this.team(1 - team)
            .filter((p) => !this.driven(p))
            .sort((a, b) => abs(a.z) - abs(b.z)),
          H = this.habit[team],
          fool =
            this.call === 'quick'
              ? 0.04 + max(0, H - 0.3) * 1.5 + (who.human && who.pre ? (3 - who.qj) * 0.35 : 0)
              : this.call === 'back'
                ? 0.45
                : this.decoy
                  ? 0.5
                  : 1,
          read = this.call === 'quick' ? 1 : 1 + 0.25 * this.same[team],
          other = this.team(1 - team).find((p) => this.driven(p));
        if (B[0] && n === 2 && this.call !== 'quick' && this.rnd() < H * 0.75 - 0.1 && abs(B[0].z) < 4) {
          this.plan.fooled = true;
          B[0].jumpAt = this.time + 0.12;
          this.ev('fooled', { p: B[0].id, team });
        } // 속공을 자주 보여 주면 블로커가 미리 뛴다. 그때 오픈이나 백어택이면 앞이 빈다
        else if (
          B[0] &&
          n === 2 &&
          !(other && abs(other.z) < 2.6) &&
          this.rnd() <
            (0.2 + this.skill[1 - team] * 0.6) *
              min(1.2, fool * read) *
              (this.style[1 - team].block || 1) *
              (team && !this.vs ? 1 : this.level.block)
        )
          this.plan.block = {
            p: B[0],
            x: c.x + this.noise(0.9) * (1.2 - this.skill[1 - team]),
            at: this.time + c.t + 0.18 - RISE + this.noise(0.16),
          };
      }
    }
    touched(p, kind, q, extra) {
      if (this.touchTeam !== p.team) this.touches = 0;
      this.touches = kind === 'serve' ? 3 : this.touches + 1;
      this.touchTeam = this.lastTeam = p.team;
      this.lastP = p;
      this.kind = kind;
      this.rally++;
      this.pierce = (extra && extra.ult) || false;
      if ((p.human || p.role) && kind !== 'serve') this.fill(p, FILL[q > 0.86 ? 0 : q > 0.7 ? 1 : 2] * (p.human ? 1 : 1.6));
      const sharp = q > 0.86;
      if (sharp && p.human && kind !== 'serve') {
        this.stats.perfect++;
        this.mine(p, 'perfect');
      }
      this.ev(
        'hit',
        Object.assign({ type: kind, p: p.id, q, x: this.ball.x, y: this.ball.y, z: this.ball.z, n: this.touches }, extra),
      );
      if (kind === 'spike' || kind === 'tip' || kind === 'serve' || kind === 'over')
        for (const o of this.team(1 - p.team)) {
          const sk = this.skill[o.team];
          o.react =
            (this.helped(o) ? this.level.wake : 1) *
            (this.style[o.team].dig || 1) *
            (p.boost ? 1.6 : 1) *
            (extra && extra.gap ? GAP : 1) *
            (kind === 'spike' ? 0.36 : kind === 'tip' ? 0.62 : 0.3) *
            (extra && extra.mix ? 1.8 : 1) *
            (extra && extra.dump ? 1.7 * (1 - 0.22 * min(3, this.dumps[p.team])) : 1) *
            (1.25 - 0.75 * sk) *
            (0.75 + this.rnd() * 0.5) *
            (extra && extra.L >= 0 && !extra.ult && extra.call !== 'quick' && kind === 'spike'
              ? [1.8, 0.75, 0.4, 0.2, 0.2][extra.L]
              : 1) *
            (extra && extra.ult
              ? 2.3
              : extra && extra.call && extra.call !== 'open'
                ? max(
                    0.85,
                    extra.call === 'quick'
                      ? p.human
                        ? 1 + [0, -0.35, 0.1, 3.4][p.qj || 3] * (1 - 0.85 * this.habit[p.team])
                        : 1.5 - 0.4 * this.habit[p.team]
                      : 1.3 - 0.12 * this.same[p.team],
                  )
                : 1);
        }
      p.arm = null;
      this.think();
      if (this.drill) this.marked(p, kind, q, extra || {});
    }

    // ---- 만지는 순간 ----
    resolve() {
      const pl = this.plan,
        p = pl.who,
        b = this.ball,
        me = this.driven(p),
        late = me && pl.type === 'attack' && p.y > 0 ? max(0, this.time - pl.tc) : 0, // 살짝 늦게 눌러도 공이 손에 온 순간의 거리로 잰다
        d = hypot(p.x - p.vx * late - pl.x, p.z - p.vz * late - pl.z),
        sk = this.skill[p.team],
        inV = hypot(b.vx, b.vy, b.vz);
      let q = -1,
        dive = false,
        tip = false,
        ex0 = false,
        give = false,
        L = 0;
      const ult = p.ult && pl.type === 'attack',
        slid = p.slide && p.slide.plan === pl,
        reach =
          pl.type === 'attack'
            ? me
              ? [1.3, 1.5, 1.7][this.level.assist]
              : 1.15
            : slid
              ? 1.9
              : me && this.level.assist
                ? 1.25
                : 1.05;
      if (p.stun <= 0 && !(pl.leave && !me)) {
        if (me) {
          if (p.arm && p.arm.jump) {
            p.arm = this.plan = null;
            p.streak = 0;
            return this.ev('whiff', { p: p.id });
          } // 뛰기만 하고 때리지 않았다: 공은 그대로 떨어진다
          if (p.arm) {
            q = p.arm.q;
            tip = p.arm.tip;
            ex0 = p.arm.self;
            L = p.arm.L || 0;
          } else if (this.level.assist === 2 && pl.type !== 'attack' && d < 0.9)
            q = 0.35; // 쉬움에서는 앞에 있으면 저절로 받는다
          else if (this.level.assist === 1 && pl.type === 'recv' && this.kind === 'spike' && !this.drill && d < 0.8) q = 0.2; // 보통에서는 스파이크 앞에 서 있으면 약하게라도 받는다
        } else if (pl.type === 'attack') {
          q = p.boost ? 0.95 : 0.5 + 0.35 * sk + this.rnd() * 0.25;
          tip = !this.drill && !p.boost && !p.ult && this.rnd() < 0.12 + 0.1 * sk + (pl.course ? this.wary * 0.25 : 0);
        } else {
          q = 0.45 + 0.4 * sk + this.rnd() * 0.25;
          if (
            pl.n === 0 &&
            this.rnd() <
              max(0, inV - 9 + (this.kind === 'serve' ? this.trick : 0)) *
                (this.pierce ? (this.pierce === 'middle' ? 0.8 : 0.6) : 0.095) *
                (this.helped(p) ? this.level.wild : 1) *
                (1.5 - sk)
          )
            q = this.rnd() * 0.12;
          if (
            pl.n === 0 &&
            this.kind === 'spike' &&
            (this.vs ? this.lastP && this.lastP.human : p.team && this.players[0].human) &&
            this.rnd() < this.level.give
          ) {
            give = true;
            q = 0.05;
          } // 우리 스파이크를 건드리기만 하고 놓친다
        }
        if (q >= 0 && pl.type === 'attack' && (p.y < 0.2 || d > reach)) q = -1;
        else if (q >= 0 && d > reach) {
          if (pl.type !== 'attack' && d < 2.3 && pl.dash !== false && (me || this.rnd() < 0.3 + 0.5 * sk)) {
            dive = true;
            q *= 0.55;
          } else q = -1;
        } else if (slid && q >= 0) {
          dive = true;
          q *= 0.75;
        }
      }
      if (q < 0) {
        // 놓쳤다. 높은 공이면 낮은 데서 한 번 더 기회가 있다
        const arm = p.arm;
        p.arm = null;
        if (!pl.low && pl.type !== 'recv' && b.y > 1.4) {
          if (me && arm && pl.type === 'attack') this.ev('miss', { p: p.id, far: d > reach });
          return this.think(true);
        }
        if (me && (arm || d < 3)) this.ev('miss', { p: p.id, far: d > reach });
        this.plan = null;
        return;
      }
      if (dive) {
        p.stun = 0.8;
      }
      const w = p.arm ? p.arm.w : 0,
        s = p.s,
        ex = { dive, w, self: ex0, from: this.kind };
      if (me && pl.type === 'attack') ex.L = L;
      if (ult && !tip) {
        q = max(q, 0.9);
        ex.ult = p.role;
        this.spend(p);
      }
      if (pl.direct) ex.direct = true;
      if (pl.type === 'attack' && pl.n === 2) {
        ex.call = this.call;
        if (this.call === 'quick') ex.far = this.far;
        if (this.decoy) ex.decoy = true;
      }
      if (pl.type === 'recv') {
        if (!dive) b.y = max(b.y, 0.95); // 조금 늦게 눌러도 발치가 아니라 팔에서 튄다
        const wild = this.pierce && !me,
          e = (1 - q) * 2 + max(0, inV - 11) * 0.07 * (1 - q * 0.6);
        this.setter = this.pickSetter(p);
        this.hitter = this.pickHitter(this.setter);
        {
          const w = this.team(p.team).find((o) => (o.ult || (!this.duo && o.wish && o.wish !== 'open')) && this.driven(o));
          if (w && w !== this.setter) this.hitter = w;
        }
        const mate = this.setter; // 때릴 사람을 일찍 정해 미리 다가서게 한다
        this.call = 'open';
        this.decoy = null;
        const h = this.hitter,
          other = this.team(p.team).find((o) => o !== mate && o !== h); // 컴퓨터도 속공, 백어택, 시간차를 섞는다
        if (this.driven(h)) this.call = h.wish || 'open';
        else if (!dive) {
          const r = this.rnd();
          const f = this.style[p.team],
            a = f.quick ?? 0.05 + 0.2 * sk,
            k = f.back ?? 0.05 + 0.15 * sk;
          this.call = r < a ? 'quick' : r < a + k ? 'back' : 'open';
        }
        this.caller = null;
        if (me0(this, mate) && !dive) this.askFor(mate);
        if (this.call === 'open' && other && !this.driven(other) && !dive && this.rnd() < 0.3) this.decoy = other; // 시간차: 한 명이 먼저 뛰어 블로킹을 속인다
        const over = this.kind !== 'block' && inV > 11 && !this.drill && !give && q < (me ? 0.5 : 0.75);
        if (over && (q >= 0.13 || p.team || this.vs) && this.rnd() < OVER[me ? 'me' : p.team || this.vs ? 'foe' : 'mate']) {
          // 강한 공에 밀려 네트를 넘어간다. 상대에게는 바로 때릴 기회다
          this.arc(clamp(b.x * 0.5 + this.noise(1.5), -3.2, 3.2), SPIKE, -s * (1.1 + this.rnd() * 0.7), PASS + 0.3);
          return this.touched(p, 'recv', q, Object.assign(ex, { gone: 1 }));
        }
        if (q < 0.13) {
          this.arc(
            b.x + this.noise(wild ? 9 : 5),
            R,
            b.z + s * (wild ? 3 + this.rnd() * 3 : 0.5 + this.rnd() * 2.5),
            wild ? 2 : 2.6 + this.rnd() * 1.4,
          );
          this.touched(p, 'recv', q, Object.assign(ex, { bad: 1, give }));
          if ((wild && this.rnd() < 0.65) || give) this.plan = null;
          return;
        }
        this.arc(
          clamp(mate.x * 0.55 + this.noise(e * 1.5), -W, W),
          SETY,
          s * clamp(2.5 + this.noise(e * 1.3), 0.5, 7),
          dive ? 5 : PASS,
        );
        this.touched(p, 'recv', q, ex);
      } else if (
        pl.type === 'set' &&
        this.canDump(p) &&
        q > 0.2 &&
        (me ? tip : p.team && !this.vs && q > 0.6 && this.rnd() < sk * DUMP)
      ) {
        // 2단 공격: 토스하는 척하다가 두 번째에 바로 네트 너머 빈 곳으로 밀어 넣는다. 어긋날수록 높이 떠서 상대가 받기 쉽다
        const [x] = this.aim(p, me),
          far = me ? clamp(2.7 - p.mz * s * 1.3, 1.5, 4) : 1.8 + this.rnd() * 2,
          to = clamp(x, -W + 0.5, W - 0.5);
        for (let up = b.y + 0.35 + (1 - q) * 2.2; up < 6; up += 0.2) {
          this.arc(to, R, -s * far, up);
          if (!this.hitsNet()) break;
        }
        p.y = 0.001;
        p.vy = 1.9;
        this.caller = null;
        this.call = 'open';
        this.decoy = null;
        this.touched(p, 'tip', q, Object.assign(ex, { dump: true }));
        this.dumps[p.team]++;
      } else if (pl.type === 'set') {
        this.dumps[p.team] = max(0, this.dumps[p.team] - 0.34);
        const e = (1 - q) * 1.3;
        this.hitter = this.hitter && this.hitter !== p && this.hitter.stun <= 0 ? this.hitter : this.pickHitter(p);
        const x = me ? this.setX(p) : this.setX({ ...p, mx: 0, id: p.id }) + this.noise(0.6);
        if (me && abs(p.mx) > 0.3) this.hitter = this.mates(p).sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
        if (me && !this.drill) {
          const v = p.mz * s;
          this.call = v < -0.6 ? 'quick' : v > 0.6 ? 'back' : p.wish || 'open';
          this.decoy = null;
        }
        const wasQ = this.call === 'quick';
        if (pl.low || (wasQ && !this.canQuick(pl))) this.call = 'open'; // 리시브가 흔들리면 높이 띄워 살린다
        const h = this.hitter,
          c = this.call;
        if (c === 'quick') {
          const up = h.y > 0,
            x1 = up ? clamp(h.x + h.vx * QFLY[+!!h.far], b.x - 2.6, b.x + 2.6) : this.quickX(h, b.x),
            z1 = up ? h.z + h.vz * QFLY[+!!h.far] - s * 0.3 : s * 1.2;
          this.arc(
            clamp(x1 + this.noise(e * 0.5), -W + 0.3, W - 0.3),
            QH,
            s * clamp(z1 * s + this.noise(e * 0.5), 0.5, 2.6),
            QTOSS + (h.far ? 0.06 : 0),
            0.01,
          );
          ex.far = this.far = abs(x1 - b.x) > 1.4;
        } // 떠 있는 공격수의 손에 맞춰 준다
        else if (c === 'back')
          this.arc(clamp(h.x * 0.8 + this.noise(e), -3.6, 3.6), SPIKE, s * clamp(3.6 + this.noise(e), 3.1, 4.3), TOSS - 0.3);
        else
          this.arc(clamp(x + this.noise(e), -W + 0.3, W - 0.3), SPIKE, s * clamp(1.55 + this.noise(e), 0.5, 3.6), TOSS - e * 0.5);
        for (const o of this.team(p.team)) o.boost = false;
        if (me && this.caller) {
          if (h === this.caller && q > 0.7) {
            h.boost = true;
          }
          this.caller = null;
        }
        ex.call = c;
        ex.to = h.id;
        ex.low = !!pl.low || (wasQ && c !== 'quick');
        this.habit[p.team] += ((c === 'quick' ? 1 : 0) - this.habit[p.team]) * 0.3;
        {
          const t = p.team;
          this.same[t] = this.was[t] === c && c !== 'open' ? min(4, this.same[t] + 1) : 0;
          this.was[t] = c;
        }
        if (this.decoy && abs(this.decoy.z) < 3.4 && this.decoy.stun <= 0) this.decoy.jumpAt = this.time + 0.2;
        else this.decoy = null;
        this.touched(p, 'set', q, ex);
      } else if (pl.type === 'over') {
        const [x, dp] = this.aim(p, me);
        this.arc(x, R, -s * dp, 5 + this.rnd() * 0.5);
        if (this.hitsNet()) this.arc(x, R, -s * dp, 6.2);
        this.touched(p, 'over', q, ex);
      } else this.attack(p, q, tip, me, ex);
    }
    // 노릴 곳. 사람은 스틱 방향, 컴퓨터는 상대가 비운 곳
    aim(p, me) {
      if (me)
        return [
          clamp(p.mx * 3.7 + (abs(p.mx) < 0.2 ? this.noise(1.4) : this.noise(0.5)), -W + 0.3, W - 0.3),
          clamp(6.1 - p.mz * p.s * 2.3 + this.noise(0.7), 2.6, L - 0.3),
        ];
      let best = null,
        bs = -1;
      const foes = this.team(1 - p.team);
      for (let i = 0; i < 1 + this.skill[p.team] * 4; i++) {
        const x = (this.rnd() * 2 - 1) * (W - 0.6),
          d = 3.4 + this.rnd() * 5,
          f = min(...foes.map((o) => hypot(o.x - x, o.z + p.s * d)));
        if (f > bs) {
          bs = f;
          best = [x, d];
        }
      }
      const e = 1.3 * (1 - this.skill[p.team]);
      return [best[0] + this.noise(e), best[1] + this.noise(e)];
    }
    // 몸에 실린 힘: 도움닫기가 빠르고, 높이 떴을 때 때릴수록 세다. 제자리 점프는 약하다
    body(p) {
      const v = p.vy,
        top = p.y + (v > 0 ? (v * v) / (2 * PG) : 0),
        h = v > 0 ? p.y / top : clamp(1 - ((v * v) / (2 * PG)) * 0.9, 0, 1);
      return (0.82 + 0.07 * min(4.6, p.runup || 0)) * (0.88 + 0.12 * h);
    }
    attack(p, q, tip, me, ex) {
      const s = p.s,
        b = this.ball;
      const plan = this.plan,
        course = !me && plan && plan.course;
      let [x, d] = course ? [course.x, course.d] : this.aim(p, me);
      this.shot = course || (this.vs && me ? { x, d, dir: x < -1.4 ? -1 : x > 1.4 ? 1 : 0 } : null);
      if (me && plan && plan.gap && !(ex.L > 1) && this.atHole(p, tip)) ex.gap = true;
      if (tip) {
        this.arc(
          clamp(x, -W + 0.4, W - 0.4),
          R,
          -s * clamp(me ? 2.6 - p.mz * s * 0.8 : 1.8 + this.rnd() * 1.6, 1.5, 3.6),
          4.3 + (1 - q) * 0.7,
        );
        return this.touched(p, 'tip', q, ex);
      }
      if (q < 0.22 && this.rnd() < 0.65) {
        // 타이밍이 크게 어긋났다
        if (this.rnd() < 0.6) {
          this.arc(b.x + this.noise(1), 1.4, 0, b.y + 0.25);
          b.vz *= 1.5;
        } else this.drive(x, -s * (L + 1.5), 13);
        return this.touched(p, 'spike', q, Object.assign(ex, { bad: 1 }));
      }
      if (me && ex.call === 'quick' && !ex.ult && p.qj < 3) {
        // 속공은 박자가 어긋나면 손 위치가 맞지 않는다: 헛치거나, 네트에 걸리거나, 힘없이 넘어간다
        const r = this.rnd();
        ex.off = p.qj;
        if (p.qj === 1 && r < 0.4) {
          this.plan = null;
          return this.ev('whiff', { p: p.id, quick: true });
        }
        if (r < (p.qj === 1 ? 0.6 : 0.16)) {
          this.arc(b.x + this.noise(1), 1.5, 0, b.y + 0.25);
          b.vz *= 1.4;
          return this.touched(p, 'spike', q, Object.assign(ex, { bad: 1 }));
        }
        if (p.qj === 1 || r < 0.6) {
          this.arc(clamp(x, -W + 0.6, W - 0.6), R, -s * clamp(d, 4, 7.5), b.y + (p.qj === 1 ? 1.3 : 0.55));
          ex.kmh = Math.round(hypot(b.vx, b.vy, b.vz) * 3.6);
          return this.touched(p, 'spike', min(q, 0.6), ex);
        }
      }
      if (me && ex.call !== 'quick' && !ex.ult && ex.L > 1) {
        // 오픈과 백어택: 많이 어긋나면 네트에 걸리거나 힘없이 넘어간다
        const r = this.rnd(),
          far = ex.L > 2;
        ex.off = 1;
        if (r < (far ? 0.4 : 0.12)) {
          this.arc(b.x + this.noise(1), 1.5, 0, b.y + 0.25);
          b.vz *= 1.4;
          return this.touched(p, 'spike', q, Object.assign(ex, { bad: 1 }));
        }
        if (far || r < 0.55) {
          this.arc(clamp(x, -W + 0.6, W - 0.6), R, -s * clamp(d, 4, 7.5), b.y + (far ? 1.2 : 0.5));
          ex.kmh = Math.round(hypot(b.vx, b.vy, b.vz) * 3.6);
          return this.touched(p, 'spike', q, ex);
        }
      }
      if (me && p.streak >= 3 && q > 0.7) {
        ex.fire = true;
        p.streak = 0;
      }
      if (ex.ult) d = clamp(d, 4, 7.6);
      this.drive(
        clamp(x + (me ? p.vx * 0.22 : 0), -W + 0.25, W - 0.25) + this.noise((1 - q) * 1.2),
        -s * (d + this.noise((1 - q) * 1.6)),
        (10.5 + 6.5 * q) *
          (this.vs || p.team ? this.calm : 1) *
          this.power[p.team] *
          (me ? this.body(p) : 1) *
          (ex.self ? 1.14 : 1) *
          (ex.fire ? 1.12 : 1) *
          (p.boost ? 1.15 : 1) *
          (ex.ult
            ? ULTV[ex.ult] * (me ? 1.16 : 1)
            : ex.call === 'back'
              ? me
                ? 1.28
                : 1.12
              : me && ex.call === 'open'
                ? 1.13
                : 1) *
          (1 + min(0.24, max(0, this.rally - 8) * 0.02)),
      );
      ex.kmh = Math.round(hypot(b.vx, b.vy, b.vz) * 3.6);
      if (ex.ult === 'setter') this.dip = 3.2;
      if (ex.ult === 'libero') this.bend = (this.rnd() < 0.5 ? -1 : 1) * 4.2; // 랠리가 길어질수록 스파이크가 매서워진다 // 떠서 딱 맞춰 누르면 더 세다
      this.touched(p, 'spike', q, ex);
    }
    tryBlock() {
      const b = this.ball,
        t = 1 - this.lastTeam;
      if (this.kind === 'serve' || this.kind === 'block' || this.pierce) return;
      const hi = this.lastP;
      if (hi && hi.team !== t && hi.boost && !this.team(t).some((o) => o.guard) && this.rnd() < 0.6) return; // 좋은 토스를 받은 동료는 손 위로 때린다
      for (const p of this.team(t)) {
        const gd = p.guard,
          shot = this.shot;
        let both = false;
        if (p.wing) {
          // 함께 뜬 동료: 내가 고르지 않은 쪽으로 온 공만 막아 준다
          const main = this.team(t).find((o) => o.guard);
          if (p.y < 0.05 || !main || !shot || shot.dir !== p.wing.dir || main.guard.g === shot.dir || abs(p.x - b.x) > 1.7)
            continue;
          both = true;
        } else if (gd && shot) {
          if (p.y < 0.05 || abs(p.x - b.x) > 1.5) continue;
          if (gd.g !== shot.dir) {
            if (this.team(t).some((o) => o.wing && o.y > 0.05 && o.wing.dir === shot.dir)) continue;
            this.wary *= 0.75;
            if (this.drill) Object.assign(this.drill, { got: true, sp: 3 });
            this.ev('misread', { p: p.id, fake: shot.fake && gd.g === shot.tell });
            continue;
          }
          this.wary = min(1, this.wary + 0.3);
        } else if (p.y < 0.2 || abs(p.z) > 1.35 || abs(p.x - b.x) > (p.human ? 0.8 : 0.68) || b.y > p.y + 2.75) continue;
        if (this.drill) Object.assign(this.drill, { got: true, sp: 10, tq: 1 });
        const r = this.drill ? 0 : this.rnd(),
          s = p.s,
          stuff =
            t && !this.vs
              ? 0.55 * this.level.block
              : both
                ? 0.3
                : gd && shot
                  ? STUFF[this.level.assist]
                  : this.vs
                    ? 0.55 * this.level.block
                    : 0.55; // 우리 코트로 바로 떨어뜨리는 비율. 나머지는 손에 맞고 튀어 다시 이을 수 있다
        if (p.human) this.fill(p, 0.15);
        this.lastTeam = t;
        this.lastP = null;
        this.touchTeam = -1;
        this.touches = 0;
        this.kind = 'block';
        this.rally++;
        if (r < stuff) {
          b.z = -s * 0.03;
          b.vz = -s * (2.5 + this.rnd() * 2.5);
          b.vx *= 0.4;
          b.vy = -2 - this.rnd() * 2;
        } else if (r < 0.88) {
          b.z = s * 0.03;
          b.vz = s * (1.6 + this.rnd() * 1.6);
          b.vx *= 0.3;
          b.vy = 5 + this.rnd();
        } else {
          b.z = s * 0.03;
          b.vz = s * 3;
          b.vx = (b.x > 0 ? 1 : -1) * (4 + this.rnd() * 3);
          b.vy = 2.5;
        }
        this.blocker = p;
        this.ev('hit', {
          type: 'block',
          p: p.id,
          read: !!(gd && shot),
          both,
          q: r < stuff ? 1 : 0.5,
          x: b.x,
          y: b.y,
          z: b.z,
          n: 0,
        });
        this.think();
        return true;
      }
    }

    point(t, why) {
      if (this.drill) return this.scored(why);
      const lp = this.lastP,
        k = this.kind;
      let how = why;
      // 상대가 건드렸어도 첫 리시브에서 끝나면 서브 에이스다
      const ace = t === this.serveTeam && (this.rally === 1 || (this.rally === 2 && k === 'recv'));
      if (this.rally === 1 || ace) how = ace ? 'ace' : 'fault';
      else if (why === 'in' && k === 'block') how = 'block';
      else if (why === 'in' && (k === 'spike' || k === 'tip')) how = k;
      const hero = ace ? this.server : how === 'block' ? this.blocker : t === this.lastTeam ? lp : null;
      this.score[t]++;
      this.stats.rallies++;
      this.stats.touches += this.rally;
      this.stats.longest = max(this.stats.longest, this.rally);
      if (hero && (hero.human || (how === 'ace' && this.hand(hero.team)))) {
        const k = how === 'tip' ? 'spike' : how;
        if (this.stats[k] !== undefined) {
          this.stats[k]++;
          this.mine(hero.human ? hero : this.hand(hero.team), k);
        }
      }
      if (t !== this.serveTeam) this.turn[t]++;
      this.phase = 'point';
      this.phaseT = 0;
      this.next = t;
      this.plan = null;
      this.land = null;
      const [a, b] = this.score;
      if (max(a, b) >= this.target && abs(a - b) >= 2) this.winner = t;
      this.ev('point', { team: t, how, why, p: hero ? hero.id : -1, over: this.winner >= 0, x: this.ball.x, z: this.ball.z });
    }

    // ---- 연습 ---- 공 열 개를 하나씩 보내 준다. 한 개에 10점
    feed() {
      const D = this.drill,
        S = this.players,
        b = this.ball,
        k = D.k,
        me = S[0],
        hard = D.teach ? D.hard : D.n / (D.N - 1);
      D.n++;
      D.tq = 0;
      D.got = false;
      D.sp = 0;
      const put = (i, x, z) => Object.assign(S[i], { x, z, y: 0, vx: 0, vz: 0, vy: 0, stun: 0, react: 0, arm: null, jumpAt: 0 });
      this.startServe(0);
      this.server = me;
      if (k === 'serve' || k === 'spike' || k === 'direct')
        D.tg = { x: [-2.4, 2.4, 0][D.n % 3], z: -[6.6, 6.2, 7][D.n % 3], r: 1.9 };
      if (k === 'dump') D.tg = { x: [-2.4, 2.4, 0][D.n % 3], z: -2.8, r: 1.6 };
      if (D.teach) D.tg = null;
      else if (k === 'serve' && D.n > 4) D.tg.z = D.n % 2 ? -4 : -8; // 넷까지는 가운데, 그다음은 짧게와 길게
      if (D.n === 1) {
        put(1, 2.7, 5);
        put(2, 0, 2.6);
        put(3, 0, -L - 0.4);
        put(4, -3.4, -L - 1.4);
        put(5, 3.4, -L - 1.4);
      }
      this.ev('feed', { n: D.n });
      if (k === 'serve') {
        put(0, -1.5, L + POST);
        return;
      }
      this.phase = 'rally';
      this.phaseT = 0;
      this.serveTeam = 1;
      if (k === 'recv' || k === 'flow') {
        put(0, -0.6, 6);
        if (k === 'flow') {
          // 세 번 안에 넘기기: 내가 받고, 세터가 띄우고, 내가 때린다
          put(1, 2.7, 5);
          put(2, 0, 2.6);
          this.setter = S[2];
          this.hitter = me;
        }
        put(3, (this.rnd() - 0.5) * 4, -L - 0.3);
        const f = S[3],
          x = (this.rnd() - 0.5) * (2 + hard * 4),
          z = 6 + (this.rnd() - 0.5) * (1 + hard * 2.4);
        Object.assign(b, { x: f.x, y: 2.85, z: f.z + 0.3 });
        if (D.n < 4 || D.teach) this.arc(x, 0.85, z, 5.4);
        else this.drive(x, z, 11 + hard * 5);
        this.touched(f, 'serve', 0.8, { serve: 'float' });
      } else if (k === 'direct') {
        // 상대가 잘못 받은 공이 네트를 넘어온다
        put(0, (this.rnd() - 0.5) * 3, 5);
        put(1, 3.4, 6.5);
        put(2, -3.4, 6.5);
        put(4, 0, -6);
        Object.assign(b, { x: 0, y: 1, z: -5.7 });
        this.touches = 0;
        this.arc((this.rnd() - 0.5) * (2 + hard * 4), SPIKE, 1.2 + this.rnd() * 0.6, PASS + 0.3);
        this.touched(S[4], 'recv', 0.4);
      } else if (k === 'block') {
        // 상대 세터가 올리고, 옆 선수가 때리러 온다
        const x = [-2.4, 2.4, 0.8][D.n % 3];
        put(0, 0, 3.4);
        put(1, 3.4, 7);
        put(2, -3.4, 7);
        put(5, x > 0 ? -1.4 : 1.4, -1.6);
        put(3, x, -4);
        Object.assign(b, { x: S[5].x, y: SETY, z: -1.6 });
        this.setter = S[5];
        this.hitter = S[3];
        this.call = 'open';
        this.touchTeam = this.lastTeam = 1;
        this.touches = 1;
        this.arc(x, SPIKE, -1.4, PASS + 0.5);
        this.touched(S[5], 'set', 0.8);
      } else {
        const set = k === 'set' || k === 'dump',
          from = S[1];
        put(0, set ? 0 : -2.5, set ? 3 : 4);
        put(1, 2.6, 5.4);
        put(2, set ? -2.8 : 0, set ? 4 : 2.6);
        Object.assign(b, { x: from.x, y: 0.95, z: from.z - 0.3 });
        this.setter = set ? me : S[2];
        this.hitter = set ? S[2] : me;
        this.call = 'open';
        this.touches = 0;
        this.arc(
          (this.rnd() - 0.5) * (set ? 0.6 + hard * 2.4 : 0.8),
          SETY,
          2.5 + (this.rnd() - 0.5) * (set ? hard * 1.6 : 0),
          PASS,
        );
        this.touched(from, 'recv', 0.8);
      }
    }
    marked(p, kind, q, ex) {
      // 내가 공을 만졌을 때 타이밍 점수
      const D = this.drill;
      if (!p.human || D.got) return;
      if (D.k === 'dump' && kind === 'set') return this.scored('toss'); // 큰 버튼을 눌러 토스가 되었다
      const want = { direct: 'spike', dump: 'tip', flow: 'spike' }[D.k] || D.k;
      if (kind !== want && !(want === 'spike' && kind === 'tip')) return;
      D.got = true;
      D.tq = q;
      const t =
        kind === 'serve'
          ? q === 1
            ? 1
            : q >= 0.75
              ? 0.75
              : q > 0
                ? 0.4
                : 0
          : q > 0.86
            ? 1
            : q > 0.7
              ? 0.8
              : q > 0.38
                ? 0.5
                : ex.dive
                  ? 0.5
                  : 0.2;
      D.sp = D.tg ? t * 6 : t * 10;
      if (D.k === 'recv') this.scored('ok');
    }
    scored(why) {
      const D = this.drill;
      let v = D.got ? D.sp : 0,
        near = false;
      const b = this.ball;
      if (D.tg && D.got) {
        if (why !== 'in' || b.z > 0) v = (why === 'out' && this.isOut(b)) || b.z > 0 ? 0 : v;
        else {
          const d = hypot(b.x - D.tg.x, b.z - D.tg.z);
          near = d < D.tg.r;
          v += near ? 4 : d < D.tg.r + 1.2 ? 2 : 0;
        }
      }
      v = Math.round(v);
      D.sum += v;
      D.log.push(v);
      this.phase = 'point';
      this.phaseT = 0;
      this.plan = this.land = null;
      const ok = D.got && (/recv|set|block/.test(D.k) ? D.sp >= 8 : why === 'in' && b.z < 0);
      this.ev('drill', { n: D.n, v, sum: D.sum, q: D.tq, near, got: D.got, why, ok, net: why === 'in' && b.z > 0 });
    }

    // ---- 시간 ----
    step(dt) {
      this.time += dt;
      this.phaseT += dt;
      if (this.drill) this.players[0].idle = 0;
      for (const p of this.players) this.move(p, dt);
      if (this.phase === 'serve') {
        const p = this.server,
          b = this.ball;
        b.x = p.x + 0.25 * p.s;
        b.y = 1.15;
        b.z = p.z - p.s * 0.28;
        b.vx = b.vy = b.vz = 0;
        this.held = true;
        if (this.gauge >= 0 && p.serveType === 'under') {
          const c = ((this.time - this.gaugeAt) / 1.8) % 2;
          this.gauge = c > 1 ? 2 - c : c;
        } // 언더핸드는 다시 누를 때까지 바늘이 오간다
        else if (this.gauge >= 0) this.tossed(p, b); // 나머지는 놓치면 공을 받아 다시 띄운다
        if (this.go) {
          const o = this.go;
          if (this.time >= o.at) this.serve(p, o.g, o.aim, o.type, o.len);
          return;
        }
        if (!this.driven(p) && this.gauge < 0 && this.phaseT > this.aiServeAt && this.behind(p)) {
          const sk = this.skill[p.team],
            r = this.rnd(),
            type = p.serveType || 'float';
          p.serveType = type;
          this.aiG =
            r < 0.07
              ? this.rnd() < 0.5
                ? 0.1
                : 0.98
              : r < 0.1 + sk * 0.4
                ? 0.77
                : SAFE(type)[0] + 0.01 + this.rnd() * (0.69 - SAFE(type)[0]);
          this.toss(p);
        } else if (!this.driven(p) && this.gauge >= 0 && !this.go && !this.back && this.gauge >= this.aiG)
          this.launch(p, this.gauge, this.rnd() * 2 - 1, p.serveType);
        return;
      }
      this.moveBall(dt);
      if (this.drill) {
        if (this.phase === 'rally' && this.phaseT > 9) this.scored('late');
        if (this.phase === 'point' && this.phaseT > 1.5) {
          if (this.drill.n < this.drill.N) this.feed();
          else {
            this.phase = 'over';
            this.phaseT = 0;
            this.ev('drillover', {});
          }
        }
        return;
      }
      if (this.phase === 'point' && this.phaseT > 2.3) {
        if (this.winner >= 0) {
          this.phase = 'over';
          this.phaseT = 0;
          this.ev('over', { team: this.winner });
        } else this.startServe(this.next);
      }
    }
    moveBall(dt) {
      const b = this.ball,
        z0 = b.z;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y += b.vy * dt - (G * dt * dt) / 2;
      b.vy -= G * dt;
      if (z0 * b.z < 0 || (z0 !== 0 && b.z === 0)) {
        if (this.phase === 'rally' && this.tryBlock()) return;
        if (this.dip && this.phase === 'rally' && b.y > NET + R) {
          b.vy -= this.dip;
          this.dip = 0;
          this.think();
          this.ev('bend', { x: b.x, y: b.y, z: b.z });
        }
        if (this.bend && this.phase === 'rally') {
          const l = this.at(R);
          if (l && abs(l.x + this.bend * l.t) > W - 0.3) this.bend *= -1;
          b.vx += this.bend;
          this.bend = null;
          const y = b.y;
          this.think();
          this.ev('bend', { x: b.x, y, z: b.z });
        }
        if (b.y < NET + R && abs(b.x) < W + 0.6) {
          b.z = z0 > 0 ? 0.12 : -0.12;
          b.vz *= -0.12;
          b.vx *= 0.35;
          if (b.y > NET - 0.05) b.vy = 1;
          else b.vy *= 0.4;
          this.ev('net', { x: b.x, y: b.y });
          if (this.phase === 'rally') this.think();
        }
      }
      if (this.phase === 'rally' && this.plan) {
        const pl = this.plan,
          p = pl.who,
          wait =
            this.driven(p) && (!p.arm || p.arm.jump) && !pl.leave && !(this.level.assist === 2 && pl.type !== 'attack')
              ? p.arm
                ? [0.14, 0.26, 0.3][this.level.assist]
                : LATE
              : 0;
        // 몸을 날려 받는 공은 팔이 낮으니 더 내려왔을 때 닿는다
        const low =
          pl.type === 'recv' &&
          b.y > 0.7 &&
          ((p.slide && p.slide.plan === pl) || hypot(p.x - pl.x, p.z - pl.z) > 1.05) &&
          this.time < pl.tc + 0.3;
        if (this.time >= pl.tc + wait && !low) this.resolve();
      } // 살짝 늦게 눌러도 받아 준다
      if (b.y < R) {
        b.y = R;
        if (this.phase === 'rally') {
          const out = this.isOut(b),
            side = b.z > 0 ? 0 : 1;
          this.ev('floor', { x: b.x, z: b.z, v: hypot(b.vx, b.vy, b.vz), out });
          this.point(out ? 1 - this.lastTeam : 1 - side, out ? 'out' : 'in');
        }
        b.vy = abs(b.vy) * 0.55;
        if (b.vy < 0.6) b.vy = 0;
        b.vx *= 0.75;
        b.vz *= 0.75;
      }
      const r = hypot(b.x, b.z);
      if (r > 14) {
        b.x *= 14 / r;
        b.z *= 14 / r;
        b.vx *= -0.4;
        b.vz *= -0.4;
      }
    }
    // 컴퓨터가 서 있고 싶은 곳
    spot(p) {
      const s = p.s,
        pl = this.plan,
        base = [p.home, s * p.base];
      if (this.phase === 'serve') return p === this.server ? [p.home * 0.6, s * this.post(p)] : base;
      if (this.phase !== 'rally' || !pl) return base;
      if (pl.who === p)
        return pl.leave && !p.human
          ? [p.x, p.z]
          : [pl.x, pl.z + (pl.type === 'attack' ? s * 0.35 : pl.type === 'recv' ? s * 0.42 : 0)];
      if (pl.team === p.team)
        return pl.n === 0
          ? p.pos === 2
            ? [clamp(p.x * 0.6, -1.5, 1.5), s * 2.6]
            : [this.wing(p), s * 4.6]
          : pl.n === 1
            ? p === this.decoy
              ? [clamp(pl.x + (p.x < pl.x ? -1 : 1), -3.4, 3.4), s * 1.7]
              : p === this.hitter && this.call === 'quick'
                ? [this.quickX(p, pl.x), s * (pl.tc + (p.far ? 0.09 : 0) - this.time > 0.42 ? 4.1 : 1)]
                : p === this.hitter && this.call === 'back'
                  ? [clamp(p.x, -3, 3), s * 6.4]
                  : [this.wing(p), s * (p === this.hitter ? (this.driven(p) ? 4.6 : 3.4) : 4.2)]
            : [pl.x * 0.35 + this.wing(p) * 0.45, s * (p.pos === 2 ? 3.4 : 5.2)];
      if (pl.type === 'set' && p.pos === 2 && this.habit[pl.team] > 0.55 && pl.tc - this.time < 0.9) {
        const h = this.hitter;
        return [h && h.team === pl.team ? this.quickX(h, pl.x) : pl.x, s * 0.7];
      } // 속공을 자주 쓰는 팀 앞에서는 미들블로커가 세터 앞에 붙어 기다린다. 그만큼 옆이 빈다
      if (p.wing) return [p.wing.x, p.wing.z];
      if (pl.block && pl.block.p === p) return [pl.block.x, s * 0.6];
      if (pl.block && pl.block.p.team === p.team) return [p.home * 0.9 - pl.x * 0.12, s * (p.pos === 2 ? 5 : 6.4)];
      return base;
    }
    move(p, dt) {
      if (p.human) p.idle += dt;
      p.stun = max(0, p.stun - dt);
      p.react = max(0, p.react - dt);
      if (p.guard) this.guarding(p);
      const me = this.driven(p),
        sk = this.skill[p.team],
        pl = this.plan;
      let vx = 0,
        vz = 0;
      const stick = hypot(p.mx, p.mz);
      if (stick > 0.12) p.steerAt = this.time;
      const led =
        me &&
        this.call !== 'open' &&
        (this.calling(p) || (pl && pl.who === p && pl.type === 'attack' && p.y <= 0 && !this.drill));
      if (led) {
        const [tx, tz] = this.spot(p),
          dx = tx - p.x,
          dz = tz - p.z,
          d = hypot(dx, dz),
          v = min(RUN, d * 8);
        if (d > 0.05) {
          vx = (dx / d) * v;
          vz = (dz / d) * v;
        }
      } else if (
        me &&
        (stick > 0.12 ||
          (this.level.assist === 0 && !(this.phase === 'serve' && p !== this.server)) ||
          (this.phase === 'serve' && p === this.server && this.phaseT > 0.7))
      ) {
        vx = p.mx * RUN;
        vz = this.phase === 'serve' && p === this.server ? 0 : p.mz * RUN; // 서브할 때 앞뒤는 길이를 고르는 데 쓴다
      } else {
        const mine = pl && pl.who === p,
          stay = me && this.time - (p.steerAt ?? -9) < 0.8 && this.canTake(p); // 토스하려고 공 앞에 막 와 섰다. 자리로 돌아가지 않는다
        let k = me
          ? this.level.assist === 2 || (mine && pl.type === 'recv' && this.level.assist)
            ? 5
            : mine
              ? 3.8
              : 2.6
          : 4.7 + 1.5 * sk;
        if (this.phase === 'serve' || this.phase === 'point') k = 3.6;
        const [tx, tz] = this.spot(p),
          dx = tx - p.x,
          dz = tz - p.z,
          d = hypot(dx, dz);
        if (d > 0.06 && !stay && !(p.react > 0 && !me)) {
          const v = min(k, d * 7);
          vx = (dx / d) * v;
          vz = (dz / d) * v;
        }
      }
      if (me && pl && pl.who === p && pl.type === 'attack' && p.y <= 0) {
        // 스파이크 도움닫기. 스틱을 쥐면 그 방향으로, 놓으면 뒤에서 기다렸다가 때맞춰 달려 들어간다
        const to = pl.tc - riseOf(pl) - this.time,
          dx = pl.x - p.x,
          back = to > 0.42 && !p.arm && pl.call !== 'quick' ? 3.2 : 0,
          dz = pl.z + p.s * back - p.z,
          d = hypot(dx, dz),
          own = stick > 0.12 && !led;
        if (own) {
          const k = hypot(dx, pl.z - p.z) < 1.4 ? 0.8 : 1;
          vx = p.mx * RUN * k;
          vz = p.mz * RUN * k;
        } else if (this.level.assist || led || p.arm || d < 1.8) {
          const v = d < 0.15 ? 0 : back ? min(4.2, d * 7) : 4.1;
          vx = d ? (dx / d) * v : 0;
          vz = d ? (dz / d) * v : 0;
          if (led && stick > 0.12) vx += p.mx * 1.4;
        }
      }
      if (!me && this.phase === 'rally' && p.y <= 0 && !(pl && (pl.who === p || p.wing || (pl.block && pl.block.p === p)))) {
        const side = this.giveWay(p);
        if (side) {
          vx = side[0] * 4.6;
          vz = side[1] * 4.6;
        }
      } // 사람이 지나갈 길이면 옆으로 비켜선다
      if (p.stun > 0) {
        vx *= 0.12;
        vz *= 0.12;
      }
      if (this.phase === 'rally' && this.time < p.restAt + 0.9 && !(pl && pl.who === p)) {
        const k = clamp((this.time - p.restAt) / 0.9, 0, 1);
        vx *= k;
        vz *= k;
      } // 서브 동작을 마친 뒤 천천히 걸어 들어온다
      {
        // 공이 멀면 몸을 날려 미끄러진다. 사람은 눌렀을 때, 컴퓨터는 솜씨에 따라
        const t = pl && pl.tc - this.time,
          d = pl ? hypot(pl.x - p.x, pl.z - p.z) : 0;
        if (
          !p.slide &&
          this.phase === 'rally' &&
          pl &&
          pl.who === p &&
          (pl.type === 'recv' || pl.low) &&
          !pl.leave &&
          p.y <= 0 &&
          p.stun <= 0 &&
          t > 0.05 &&
          t < 0.42 &&
          d > 1.5 &&
          d < 4.4 &&
          d - (me ? 4.2 : 5.4) * t > 0.75 &&
          (me ? p.arm : (pl.dash ?? (pl.dash = this.rnd() < 0.3 + 0.5 * sk && d < 3.4)))
        ) {
          const v = min(11, (d - 1.3) / t);
          p.slide = { x: ((pl.x - p.x) / d) * v, z: ((pl.z - p.z) / d) * v, plan: pl, at: pl.tc, end: pl.tc + 0.55 };
          this.ev('slide', { p: p.id });
        }
        const q = p.slide;
        if (q) {
          const k = this.time > q.at ? Math.exp(-(this.time - q.at) * 5.5) * 0.75 : 1;
          vx = q.x * k;
          vz = q.z * k;
          p.vx = vx;
          p.vz = vz;
          if (this.time > q.end || this.phase === 'serve') {
            p.slide = null;
            if (p.stun <= 0) p.stun = 0.35;
          }
        }
      }
      if (!me && this.phase === 'rally' && pl && p.y <= 0) {
        if (pl.who === p && pl.type === 'attack' && this.time >= pl.tc - riseOf(pl) && hypot(p.x - pl.x, p.z - pl.z) < 1.4)
          this.jump(p);
        if (pl.block && pl.block.p === p && this.time >= pl.block.at && abs(p.z) < 1.2) this.jump(p);
      }
      if (
        !me &&
        p.y <= 0 &&
        this.phase === 'rally' &&
        this.call === 'quick' &&
        pl &&
        pl.type === 'set' &&
        this.hitter === p &&
        pl.who !== p &&
        pl.team === p.team &&
        !this.driven(pl.who) &&
        this.canQuick(pl) &&
        this.time >= pl.tc - 0.03 &&
        abs(p.x - this.quickX(p, pl.x)) < 1.2
      )
        this.jump(p); // 컴퓨터도 토스와 함께 뛴다
      if (me && this.calling(p) && this.call === 'quick' && !p.pre) p.far = p.mx * (p.x < pl.x ? -1 : 1) > 0.45;
      else if (!me) p.far = false;
      if (p.wing && p.jumpAt && this.time >= p.jumpAt && (abs(p.z) > 1.3 || abs(p.x - p.wing.x) > 0.8)) {
        p.wing = false;
        p.jumpAt = 0;
      } // 늦었으면 뛰지 않는다
      if (p.jumpAt && this.time >= p.jumpAt) this.jump(p);
      const near = pl && hypot(pl.x - p.x, pl.z - p.z),
        left = pl && pl.tc - this.time,
        ready = me && pl && pl.who === p && p.y <= 0 && pl.type === 'set' && left < 1 && near < 0.9; // 자리를 잡았으면 스틱은 보낼 곳을 고르는 데 쓰인다
      if (
        me &&
        pl &&
        pl.who === p &&
        pl.type !== 'attack' &&
        !p.stun &&
        !p.slide &&
        (ready || (p.arm && p.y <= 0 && near < 1.5))
      ) {
        const dx = pl.x - p.x,
          dz = pl.z - p.z,
          d = hypot(dx, dz);
        vx = vz = 0;
        if (d > 0.05) {
          const v = min(3.4, d * 8);
          vx = (dx / d) * v;
          vz = (dz / d) * v;
        }
      } // 눌렀으면 공 쪽으로 끌어 준다
      if (me && p.guard && p.y <= 0) {
        // 블로킹하러 네트 앞으로
        const dx = p.guard.x - p.x,
          dz = p.s * 0.6 - p.z,
          d = hypot(dx, dz),
          v = min(RUN * 1.15, d * 8);
        vx = d > 0.04 ? (dx / d) * v : 0;
        vz = d > 0.04 ? (dz / d) * v : 0;
      }
      if (me && pl && pl.who === p && pl.type === 'attack' && (pl.n === 2 || pl.direct) && p.y > 0 && !pl.gap && !this.drill)
        pl.gap = this.hole(p);
      const a = p.y > 0 ? 5 : 13,
        f = min(1, a * dt);
      if (!(me && p.y > 0)) {
        p.vx += (vx - p.vx) * f;
        p.vz += (vz - p.vz) * f;
      }
      p.x = clamp(p.x + p.vx * dt, -W - 3, W + 3);
      p.z = p.s * clamp((p.z + p.vz * dt) * p.s, 0.35, L + 3.6);
      if (this.phase === 'serve' && p === this.server) {
        p.x = clamp(p.x, -W + 0.3, W - 0.3);
        const to = this.post(p),
          z = abs(p.z);
        if (this.gauge < 0 && this.phaseT > 0.5) {
          const v = clamp(abs(to - z) * 3, 3.5, 5.4) * dt,
            d = clamp(to - z, -v, v);
          p.z = p.s * (z + d);
          p.vz = abs(d) > dt ? p.s * Math.sign(d) * 3 : 0;
          if (this.eager && this.behind(p)) this.toss(p);
        } else if (this.gauge >= 0 && p.serveType !== 'jump' && z < L + POST - 0.3) {
          p.z = p.s * (L + POST - 0.3);
          p.vz = 0;
        }
      } // 스틱을 밀어도 끝줄을 밟지 않는다
      for (const o of this.mates(p)) {
        const dx = p.x - o.x,
          dz = p.z - o.z,
          d = hypot(dx, dz);
        if (d < 0.8 && d > 0.001) {
          const busy = this.phase === 'rally' && pl && pl.who === p,
            mine = this.driven(o); // 사람은 동료에게 밀리지 않는다. 동료가 비키고, 동료가 공을 다루는 중이면 그냥 스쳐 지나간다
          if (me && (stick > 0.12 || busy || hypot(p.vx, p.vz) > 0.5)) continue;
          if (mine && (busy || p.slide)) continue;
          const k = ((0.8 - d) / d) * (mine ? min(1, dt * 12) : 0.5);
          p.x += dx * k;
          p.z += dz * k;
        }
      }
      if (p.y > 0) {
        p.y += p.vy * dt - (PG * dt * dt) / 2;
        p.vy -= PG * dt;
        if (p.y <= 0) {
          p.y = 0;
          p.vy = 0;
          p.pre = p.wing = false;
          this.ev('land', { p: p.id });
          if (p.again > this.time) {
            p.again = 0;
            this.jump(p);
          }
        }
      }
    }
    // 화면에 보여 줄 고리: 0 이 되는 순간이 누를 때
    cue(id) {
      const pl = this.plan,
        P = this.players[id],
        qi = this.quickIn(P);
      if (qi !== null && qi < 1)
        return {
          g: P.pre ? P.qj : qi < QPRE ? qg(-qi, this.level.ease) : 0,
          x: this.quickX(P, pl.x),
          z: P.s * 2.4,
          type: 'attack',
          call: 'quick',
          in: qi,
          n: 2,
          lead: qi + QRISE,
          out: false,
          armed: !!P.pre,
          pre: true,
        };
      if (!pl || pl.who.id !== id) return null;
      const p = pl.who,
        now = judge(
          pl.type === 'attack' ? (p.y > 0 ? 'air' : 'jump') : 'touch',
          pl.tc - this.time + (pl.type === 'attack' && p.y <= 0 ? RISE - riseOf(pl) : 0),
          this.level.ease,
        );
      const arm = p.arm && !(p.arm.jump && p.y > 0) && p.arm;
      if (pl.type === 'attack' && p.y <= 0 && pl.call === 'quick' && pl.n === 2 && !pl.low)
        now.g = qg(this.time + QRISE - pl.tc, this.level.ease);
      return {
        g: arm ? arm.g : now.g,
        x: pl.x,
        z: pl.z + (pl.type === 'attack' && p.y <= 0 && pl.call !== 'quick' ? p.s * 0.9 : 0),
        type: pl.type,
        call: pl.call,
        in: pl.tc - (pl.type === 'attack' ? riseOf(pl) : LEAD[pl.type]) - this.time,
        n: pl.n,
        lead: pl.tc - this.time,
        out: this.land && this.land.out && pl.n === 0 && this.lastTeam !== pl.team,
        armed: !!arm,
      };
    }
  }
  const api = { Match, W, L, NET, R, G, LEVEL, TEAM, RISE, SERVE, BEST, NEAR, SAFE, ULT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);

// 체육관과 아이들 그리기. 그림은 img/에 있다. 휴대폰은 얼굴(heads)만 받고, 나머지는 큰 화면이 받는다.
window.Draw = (() => {
  'use strict';
  const { W, H, MID, SIDE, HOLD } = Pigu, TAU = Math.PI * 2, INK = '#14213d', FONT = "'Do Hyeon','Malgun Gothic',sans-serif";
  const KIT = [
    { pill: '#1d4ed8', text: '#ffffff' },
    { pill: '#ffffff', text: '#14213d' },
  ];
  const pics = {};
  const pic = (n) => {
    if (!pics[n]) (pics[n] = new Image()), (pics[n].src = 'img/' + n + '.webp');
    return pics[n];
  };
  const ready = (n) => pics[n] && pics[n].complete && pics[n].naturalWidth > 0;
  const wait = (...names) => Promise.all(names.map((n) => pic(n).decode().catch(() => {})));
  // 경기에 쓰는 것을 모두 받는다
  const load = () => wait('k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'fx', 'floor', 'crowd', 'faces');
  const line = (g, w, c, ...p) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  };
  const STAND = 0, RUN = 1, WIND = 3, TOSS = 4, GRAB = 5, FALL = 6, JOY = 7, BACK = 8;
  const who = (team, look) => team * 4 + (look % 4);
  // 발끝이 (0,0). 그림 한 칸은 256, 키는 232쯤이고 발은 바닥에서 6 위
  function kid(g, team, look, pose, tall) {
    const n = 'k' + who(team, look), k = tall / 232;
    if (ready(n)) return g.drawImage(pics[n], (pose % 3) * 256, Math.floor(pose / 3) * 256, 256, 256, -128 * k, -250 * k, 256 * k, 256 * k);
    pic(n);
    g.beginPath();
    g.arc(0, -tall / 2, tall / 3, 0, TAU);
    g.fillStyle = KIT[team].pill;
    g.fill();
  }
  // 효과 그림: 0 공, 1 불공, 2 충격, 3 반짝임, 4 부활 고리, 5 먼지, 6 우승컵, 7 메달, 8 호루라기
  const fx = (g, i, x, y, w) => ready('fx') && g.drawImage(pics.fx, (i % 3) * 192, Math.floor(i / 3) * 192, 192, 192, x, y, w, w);
  function ball(g, x, y, r, a, fire) {
    g.save();
    g.translate(x, y);
    if (fire !== undefined) {
      const w = r / 0.236;
      g.rotate(fire - Math.PI * 0.75); // 불꽃이 날아가는 반대쪽으로
      fx(g, 1, -0.437 * w, -0.636 * w, w);
    } else {
      const w = r / 0.3;
      g.rotate(a);
      fx(g, 0, -0.537 * w, -0.542 * w, w);
    }
    g.restore();
  }
  // 얼굴 카드. mode: 0 보통, 1 놀람, 2 기쁨. face면 얼굴만 크게
  function avatar(c, team, look, mode = 0, face) {
    const n = face ? 'heads' : 'faces', put = () => {
      const g = c.getContext('2d'), w = who(team, look), k = Math.min(c.width, c.height);
      g.clearRect(0, 0, c.width, c.height);
      if (!ready(n)) return;
      if (face) g.drawImage(pics[n], w * 96, mode * 96, 96, 96, 0, 0, c.width, c.height);
      else g.drawImage(pics[n], w * 192, mode * 192, 192, 192, (c.width - k) / 2, c.height - k, k, k);
    };
    pic(n);
    c.job = put; // 그림이 늦게 와도 마지막 모습만 그린다
    if (ready(n)) put();
    else pics[n].addEventListener('load', () => c.job === put && put(), { once: true });
  }

  // 관중석, 바닥, 코트 선은 한 번만 그려 둔다. 코트 둘레로 X0, Y0만큼 더 넓다
  const X0 = 700, Y0 = 440, BW = W + X0 * 2, BH = H + Y0 + 420;
  let floor;
  function makeFloor() {
    const c = document.createElement('canvas');
    c.width = BW;
    c.height = BH;
    const g = c.getContext('2d');
    g.fillStyle = '#c98f4e';
    g.fillRect(0, 0, BW, BH);
    g.translate(X0, Y0);
    if (ready('floor'))
      for (let y = 0; y < H + 420; y += 400) for (let x = -800; x < W + X0; x += 800) g.drawImage(pics.floor, x, y, 800, 400);
    g.fillStyle = 'rgba(82,40,12,.45)'; // 코트 밖은 어둡게
    g.fillRect(-X0, -30, BW, H + 460);
    if (ready('floor')) for (let y = 0; y < H; y += 400) for (let x = 0; x < W; x += 800) g.drawImage(pics.floor, x, y, 800, 400);
    if (ready('crowd'))
      for (let i = -1; i <= 1; i++) {
        g.save();
        g.translate(MID + i * 1000, -Y0);
        if (i) g.scale(-1, 1);
        g.drawImage(pics.crowd, -501, 0, 1002, 416);
        g.restore();
      }
    g.fillStyle = 'rgba(20,33,61,.3)';
    g.fillRect(-X0, -Y0, BW, 416);
    g.fillStyle = INK;
    g.fillRect(-X0, -34, BW, 24);
    g.fillStyle = '#2563eb';
    g.fillRect(-X0, -30, X0 + MID, 14);
    g.fillStyle = '#fff';
    g.fillRect(MID, -30, X0 + MID, 14);
    const blue = 'rgba(74,144,255,.72)', white = 'rgba(255,255,255,.42)';
    for (const [x, w, col] of [[0, SIDE, white], [SIDE, MID - SIDE, blue], [MID, MID - SIDE, white], [W - SIDE, SIDE, blue]]) (g.fillStyle = col), g.fillRect(x, 0, w, H);
    g.strokeStyle = '#fff';
    g.lineWidth = 8;
    g.strokeRect(4, 4, W - 8, H - 8);
    for (const x of [SIDE, MID, W - SIDE]) line(g, x === MID ? 10 : 8, '#fff', x, 0, x, H);
    g.beginPath();
    g.arc(MID, H / 2, 95, 0, TAU);
    g.lineWidth = 8;
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `210px ${FONT}`;
    g.fillStyle = 'rgba(20,48,111,.2)';
    g.fillText('청', (SIDE + MID) / 2 - 30, H / 2);
    g.fillStyle = 'rgba(20,33,61,.1)';
    g.fillText('백', (W - SIDE + MID) / 2 + 30, H / 2);
    g.font = `34px ${FONT}`;
    for (const [x, s, a, col] of [[SIDE / 2, '백팀 외야', -1, 'rgba(20,33,61,.45)'], [W - SIDE / 2, '청팀 외야', 1, 'rgba(20,48,111,.6)']]) {
      g.save();
      g.translate(x, H / 2);
      g.rotate((a * Math.PI) / 2);
      g.fillStyle = col;
      g.fillText(s, 0, 0);
      g.restore();
    }
    return c;
  }

  class Stage {
    constructor(canvas) {
      this.c = canvas;
      this.g = canvas.getContext('2d');
      this.fx = [];
      this.shake = 0;
      this.t = 0;
      this.trails = new Map();
    }
    size() {
      const d = Math.min(2, window.devicePixelRatio || 1), w = this.c.clientWidth, h = this.c.clientHeight;
      if (this.c.width !== Math.round(w * d) || this.c.height !== Math.round(h * d)) {
        this.c.width = Math.round(w * d);
        this.c.height = Math.round(h * d);
      }
      this.w = w;
      this.h = h;
      this.d = d;
    }
    text(s, x, y, c, big, life = 1.1) {
      this.fx.push({ k: 'text', s, x, y, c, big, t: 0, life });
    }
    // 효과 그림 한 장이 커지며 사라진다
    flash(i, x, y, w, life = 0.45) {
      this.fx.push({ k: 'pic', i, x, y, w, t: 0, life });
    }
    burst(x, y, c, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = 80 + Math.random() * 260;
        this.fx.push({ k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, c, r: 3 + Math.random() * 5, t: 0, life: 0.5 + Math.random() * 0.3 });
      }
    }
    paper() {
      for (let i = 0; i < 150; i++)
        this.fx.push({ k: 'paper', x: Math.random() * W, y: -60 - Math.random() * 700, vx: (Math.random() - 0.5) * 60, vy: 150 + Math.random() * 170, c: ['#2563eb', '#fff', '#ff6a3d', '#ffcb2e'][i % 4], r: 7, t: Math.random() * 6, life: 12 });
    }
    draw(m, dt, me) {
      this.size();
      const { g, w, h, d } = this;
      this.t += dt;
      this.shake = Math.max(0, this.shake - dt * 3);
      // 위에는 점수판, 아래에는 단추 줄이 겹치므로 그만큼 비워 둔다
      const top = this.top || 0, foot = this.foot || 0, room = h - top - foot;
      let k = Math.min(w / (W + 20), room / (H + 50));
      const least = me ? Math.min(0.46, room / (H * 0.62)) : 0;
      let ox, oy;
      if (k < least) {
        k = least; // 작은 화면에서는 나를 따라다닌다
        const px = (this.px = this.px === undefined ? me.x * 0.65 + MID * 0.35 : this.px + (me.x * 0.65 + MID * 0.35 - this.px) * Math.min(1, dt * 5)),
          py = (this.py = this.py === undefined ? me.y : this.py + (me.y - this.py) * Math.min(1, dt * 5)),
          fit = (p, size, all) => (all * k <= size ? (size - all * k) / 2 : Math.min(8, Math.max(size - all * k - 8, size / 2 - p * k)));
        ox = fit(px, w, W);
        oy = H * k <= room ? top + (room - H * k) / 2 + 20 * k : Math.min(top + 80 * k, Math.max(h - foot - H * k - 8, top + room / 2 - py * k));
      } else {
        ox = (w - W * k) / 2;
        oy = top + (room - H * k) / 2 + 22 * k;
      }
      const s = this.shake * 9;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = '#7c5a35';
      g.fillRect(0, 0, w, h);
      g.setTransform(k * d, 0, 0, k * d, (ox + Math.sin(this.t * 71) * s) * d, (oy + Math.cos(this.t * 83) * s) * d);
      if (!floor || (floor.half && ready('floor') && ready('crowd'))) (floor = makeFloor()), (floor.half = !(ready('floor') && ready('crowd')));
      // 관중석은 신이 나면 들썩인다
      const cheer = this.shake > 0 ? Math.abs(Math.sin(this.t * 16)) * 7 * Math.min(1, this.shake * 2) : 0;
      if (cheer) g.drawImage(floor, 0, 0, BW, Y0 - 40, -X0, -Y0 - cheer, BW, Y0 - 40 + cheer);
      g.drawImage(floor, 0, cheer ? Y0 - 40 : 0, BW, cheer ? BH - Y0 + 40 : BH, -X0, cheer ? -40 : -Y0, BW, cheer ? BH - Y0 + 40 : BH);
      const R = m.R, z = R / 23, TALL = 98 * z, many = m.players.length > 24;
      // 그림자, 공을 든 사람이 노리는 곳
      g.fillStyle = 'rgba(60,30,8,.28)';
      for (const p of m.players) g.beginPath(), g.ellipse(p.x, p.y, R * 0.95, R * 0.42, 0, 0, TAU), g.fill();
      for (const b of m.balls) if (!b.holder) g.beginPath(), g.ellipse(b.x, b.y + 4, 13, 6, 0, 0, TAU), g.fill();
      if (me && !me.fly) {
        g.beginPath();
        g.ellipse(me.x, me.y, R * 1.4, R * 0.7, 0, 0, TAU);
        g.lineWidth = 5;
        g.strokeStyle = '#ffcb2e';
        g.stroke();
      }
      if (m.phase === 'play' || m.phase === 'gold')
        for (const p of m.players) {
          if (!p.ball || p.bot || p.fly) continue;
          const q = m.target(p);
          if (!q) continue;
          g.save();
          g.setLineDash([12, 12]);
          g.lineDashOffset = -this.t * 60;
          line(g, 4, p.team ? 'rgba(226,72,61,.75)' : 'rgba(29,78,216,.75)', p.x, p.y, q.x, q.y);
          g.setLineDash([]);
          g.beginPath();
          g.ellipse(q.x, q.y, R * 1.35, R * 0.68, 0, 0, TAU);
          g.lineWidth = 5;
          g.strokeStyle = p.team ? '#e2483d' : '#1d4ed8';
          g.stroke();
          g.restore();
        }
      // 움직이는 쪽을 보고, 서 있으면 상대를 본다
      for (const p of m.players) {
        const c = Math.cos(p.face);
        if (p.act > 0 || p.wind || Math.hypot(p.vx, p.vy) > 25) p.flip = Math.abs(c) > 0.2 ? Math.sign(c) : p.flip || 1;
        else p.flip = (p.team === 0) === (p.zone === 'in') ? 1 : -1;
      }
      const list = [...m.players.map((p) => ({ y: p.y, p })), ...m.balls.map((b) => ({ y: b.holder ? b.holder.y + (Math.sin(b.holder.face) < -0.75 && Math.hypot(b.holder.vx, b.holder.vy) > 25 ? -1 : 1) : b.y, b }))].sort((a, b) => a.y - b.y);
      for (const { p, b } of list) {
        if (b) {
          const p = b.holder, wind = p && p.wind ? Math.min(1, p.windT / 0.7) : 0;
          let x = b.x, y = b.y - b.z;
          if (p) (x = p.x + p.flip * (p.wind ? -30 : 20) * z + (wind ? Math.sin(this.t * 60) * wind * 2 : 0)), (y = p.y - (p.wind ? 58 : 30) * z);
          const flying = b.live && !p;
          if (flying && !b.strong) {
            const v = Math.hypot(b.vx, b.vy);
            for (let i = 5; i > 0; i--) {
              g.globalAlpha = 0.34 * (1 - i / 6);
              g.beginPath();
              g.arc(x - (b.vx / v) * i * 14, y - (b.vy / v) * i * 14, 15 - i * 0.8, 0, TAU);
              g.fillStyle = '#ff9a6b';
              g.fill();
            }
            g.globalAlpha = 1;
          }
          if (flying && b.strong) ball(g, x, y, 19, 0, Math.atan2(b.vy, b.vx) + Math.sin(this.t * 50) * 0.06);
          else if (wind >= 1) ball(g, x, y, 17, 0, Math.PI / 2 + Math.sin(this.t * 40) * 0.1);
          else ball(g, x, y, 15, b.roll / 15);
          if (b.holder && b.hold > HOLD - 3 && !b.holder.bot) {
            g.beginPath();
            g.arc(x, y, 23, -Math.PI / 2, -Math.PI / 2 + (TAU * (HOLD - b.hold)) / 3);
            g.lineWidth = 5;
            g.strokeStyle = '#e2483d';
            g.stroke();
          }
          continue;
        }
        const f = p.fly, lift = f ? Math.sin(Math.min(1, f.t) * Math.PI) * 120 : 0;
        g.save();
        g.translate(p.x, p.y - lift);
        if (p.safe > 0 && !f) g.globalAlpha = 0.55 + 0.45 * Math.sin(this.t * 22);
        if (p.catchT > 0) {
          g.beginPath();
          g.arc(0, -45 * z, 52 * z + Math.sin(this.t * 40) * 2, 0, TAU);
          g.lineWidth = 5;
          g.strokeStyle = '#ffcb2e';
          g.stroke();
        }
        const speed = Math.hypot(p.vx, p.vy), moving = speed > 25 && !f, win = m.phase === 'end' && m.win === p.team, step = p.run / 34;
        let pose = STAND, hop = Math.sin(this.t * 2.6 + p.look) * 0.8, tilt = 0;
        if (f && p.zone === 'out') (pose = FALL), (tilt = -p.flip * Math.sin(Math.min(1, f.t) * Math.PI) * 0.5);
        else if (f || win) (pose = JOY), (hop = win ? Math.abs(Math.sin(this.t * 7 + p.look)) * 16 : 0);
        else if (p.catchT > 0) pose = GRAB;
        else if (p.wind) pose = WIND;
        else if (p.act > 0) pose = TOSS;
        else if (moving) {
          pose = Math.sin(p.face) < -0.75 ? BACK : RUN + (Math.floor(step / Math.PI) % 2);
          hop = Math.abs(Math.sin(step)) * 9 * z;
          tilt = Math.sin(step * 2) * 0.05 * p.flip;
        }
        g.translate(0, -hop);
        g.rotate(tilt);
        g.scale(p.flip, 1);
        g.save();
        kid(g, p.team, p.look, pose, TALL);
        g.restore();
        g.restore();
      }
      // 이름표는 사람들 위에
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const p of m.players) {
        if (p.fly || (p.comp && (many || me))) continue;
        const mine = p === me, big = m.phase === 'count' && !p.comp, fs = p.comp ? 15 : big ? 27 : many ? 20 : 23, K = KIT[p.team], y = p.y - TALL - 13;
        g.font = `${fs}px ${FONT}`;
        const tw = g.measureText(p.name).width + 14;
        g.globalAlpha = p.comp ? 0.7 : p.away ? 0.55 : 1;
        g.beginPath();
        g.roundRect(p.x - tw / 2, y - fs * 0.62, tw, fs * 1.24, 6);
        g.fillStyle = mine ? '#ffcb2e' : K.pill;
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = INK;
        g.stroke();
        g.fillStyle = mine ? INK : K.text;
        g.fillText(p.name, p.x, y + 1);
        g.globalAlpha = 1;
      }
      for (const f of this.fx) {
        f.t += dt;
        const e = f.t / f.life;
        if (f.k === 'text') {
          const pop = Math.min(1, f.t * 9), size = (f.big ? 62 : 42) * (0.6 + 0.4 * pop) * (1 + 0.25 * Math.max(0, 1 - f.t * 7));
          g.globalAlpha = Math.min(1, (1 - e) * 4);
          g.font = `${size}px ${FONT}`;
          g.lineJoin = 'round';
          g.lineWidth = 10;
          g.strokeStyle = INK;
          const tx = Math.max(90, Math.min(W - 90, f.x)), ty = Math.max(46, f.y - f.t * 34);
          g.strokeText(f.s, tx, ty);
          g.fillStyle = f.c;
          g.fillText(f.s, tx, ty);
        } else if (f.k === 'pic') {
          const size = f.w * (0.6 + 0.5 * Math.min(1, e * 2.2));
          g.globalAlpha = Math.min(1, (1 - e) * 2);
          fx(g, f.i, f.x - size / 2, f.y - size / 2, size);
        } else {
          f.x += (f.vx + (f.k === 'paper' ? Math.sin(f.t * 3) * 60 : 0)) * dt;
          f.y += f.vy * dt;
          if (f.k === 'bit') f.vy += 620 * dt;
          g.globalAlpha = f.k === 'bit' ? 1 - e : 1;
          g.fillStyle = f.c;
          if (f.k === 'paper') g.fillRect(f.x, f.y, 9, 14 * Math.abs(Math.cos(f.t * 5)) + 2);
          else g.beginPath(), g.arc(f.x, f.y, Math.max(0, f.r * (1 - e * 0.6)), 0, TAU), g.fill();
        }
        g.globalAlpha = 1;
      }
      this.fx = this.fx.filter((f) => f.t < f.life && f.y < H + 100);
    }
  }
  return { Stage, avatar, load, pic, wait };
})();

// 체육관과 아이들 그리기
window.Draw = (() => {
  'use strict';
  const { W, H, MID, SIDE, HOLD } = Pigu, TAU = Math.PI * 2, INK = '#14213d', FONT = "'Do Hyeon','Malgun Gothic',sans-serif";
  const KIT = [
      { main: '#2563eb', dark: '#173f9e', trim: '#ffffff', pill: '#1d4ed8', text: '#ffffff' },
      { main: '#ffffff', dark: '#cfd6e4', trim: '#e2483d', pill: '#ffffff', text: '#14213d' },
    ],
    SKIN = ['#ffdcbd', '#f3c39b', '#d99e70'],
    HAIR = ['#231a1c', '#3d2620', '#5b3a26', '#1c2435'];
  const line = (g, w, c, ...p) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  };
  const limb = (g, w, c, ...p) => (line(g, w + 5, INK, ...p), line(g, w, c, ...p));
  const egg = (g, x, y, rx, ry, c, edge = 2.5) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fillStyle = c;
    g.fill();
    if (edge) (g.lineWidth = edge), (g.strokeStyle = INK), g.stroke();
  };
  // 발끝이 (0,0), 키는 74쯤. s: { team, look, face, run, moving, wind, ball, grab, act, sad, joy, t }
  function kid(g, s) {
    const K = KIT[s.team], hair = HAIR[s.look % 4], skin = SKIN[(s.look >> 2) % 3], style = s.look % 7,
      fx = Math.cos(s.face || 0), fy = Math.sin(s.face || 0), flip = fx < 0 ? -1 : 1, up = fy < -0.75,
      step = s.moving ? Math.sin(s.run / 11) : 0, hop = s.joy ? Math.abs(Math.sin(s.t * 7 + s.look)) * 14 : s.moving ? Math.abs(Math.cos(s.run / 11)) * 3 : Math.sin(s.t * 2.6 + s.look) * 0.8;
    g.save();
    g.lineCap = g.lineJoin = 'round';
    g.translate(0, -hop);
    g.scale(flip, 1);
    // 다리
    limb(g, 7, skin, -6, -20, -6 + step * 9, -4 - Math.max(0, step) * 4);
    limb(g, 7, skin, 6, -20, 6 - step * 9, -4 - Math.max(0, -step) * 4);
    egg(g, -4 + step * 9, -3 - Math.max(0, step) * 4, 6.5, 4, '#fff', 2);
    egg(g, 8 - step * 9, -3 - Math.max(0, -step) * 4, 6.5, 4, '#fff', 2);
    const arms = (front) => {
      let a;
      if (s.joy) a = front ? [11, -34, 19, -56] : [-11, -34, -19, -56];
      else if (s.grab) a = front ? [9, -33, 25, -34] : [-6, -33, 22, -25];
      else if (s.wind) a = front ? [10, -34, 20, -30] : [-10, -34, -21, -51];
      else if (s.act > 0) a = front ? [9, -34, 26, -40] : [-10, -34, -18, -24];
      else if (s.ball) a = front ? [10, -32, 19, -25] : [-9, -32, 13, -20];
      else a = front ? [11, -33, 15 - step * 7, -20] : [-11, -33, -15 + step * 7, -20];
      limb(g, 6.5, skin, ...a);
    };
    arms(false);
    // 몸
    g.beginPath();
    g.roundRect(-13, -26, 26, 11, 4);
    g.fillStyle = s.team ? '#33415f' : '#12306f';
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = INK;
    g.stroke();
    g.beginPath();
    g.roundRect(-14, -41, 28, 21, 8);
    g.fillStyle = K.main;
    g.fill();
    g.stroke();
    line(g, 3, K.trim, -11, -27, 11, -27);
    if (!up) arms(true);
    // 머리
    if (style === 1) egg(g, -17, -50, 6, 10, hair);
    if (style === 2) egg(g, -17, -52, 6, 9, hair), egg(g, 17, -52, 6, 9, hair);
    if (style === 5) egg(g, 0, -75, 8, 7, hair);
    if (style === 6) {
      // 단발: 볼 옆에서 끝나고 턱 밑으로는 내려오지 않는다
      g.beginPath();
      g.roundRect(-21, -70, 42, 26, [16, 16, 5, 5]);
      g.fillStyle = hair;
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = INK;
      g.stroke();
    }
    egg(g, 0, -55, 17, 16, skin);
    g.save();
    g.beginPath();
    g.ellipse(0, -55, 17, 16, 0, 0, TAU);
    g.clip();
    g.fillStyle = hair;
    if (up) g.fillRect(-20, -75, 40, 33);
    else {
      g.beginPath();
      if (style === 0) g.ellipse(-3, -69, 20, 10, -0.2, 0, TAU);
      else if (style === 3) g.rect(-20, -75, 40, 13);
      else if (style === 4) (g.ellipse(-9, -68, 13, 9, -0.4, 0, TAU), g.ellipse(10, -69, 11, 8, 0.4, 0, TAU));
      else g.ellipse(-2, -70, 20, 12, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = s.team ? '#e2483d' : '#2563eb'; // 머리띠
    g.fillRect(-20, -65, 40, 5.5);
    g.restore();
    if (!up) {
      g.fillStyle = INK;
      if (s.sad) (line(g, 2.4, INK, 1, -55, 5, -51), line(g, 2.4, INK, 5, -55, 1, -51), line(g, 2.4, INK, 9, -55, 13, -51), line(g, 2.4, INK, 13, -55, 9, -51));
      else if (s.joy) (line(g, 2.4, INK, 0, -52, 3, -55, 6, -52), line(g, 2.4, INK, 9, -52, 12, -55, 15, -52));
      else (egg(g, 3, -53, 2.1, 3, INK, 0), egg(g, 11, -53, 2.1, 3, INK, 0));
      egg(g, -2, -47, 3, 1.8, 'rgba(240,110,90,.45)', 0);
      g.beginPath();
      if (s.sad) g.ellipse(7, -45, 2.6, 2, 0, 0, TAU);
      else if (s.joy || s.grab) g.ellipse(7, -47, 3.6, 3.6, 0, 0, Math.PI);
      else g.arc(7, -48, 3, 0.2, Math.PI - 0.2);
      if (s.sad || s.joy || s.grab) (g.fillStyle = '#8c2f2f'), g.fill();
      else (g.lineWidth = 1.8), (g.strokeStyle = INK), g.stroke();
    } else arms(true);
    g.restore();
  }
  function ball(g, x, y, r, a, glow) {
    g.save();
    g.translate(x, y);
    if (glow) (g.shadowColor = '#ff4d1f'), (g.shadowBlur = 22);
    egg(g, 0, 0, r, r, '#ff6a3d');
    g.shadowBlur = 0;
    g.rotate(a);
    g.beginPath();
    g.arc(-r * 0.9, 0, r * 1.05, -0.9, 0.9);
    g.moveTo(r * 0.4, -r * 0.9);
    g.arc(r * 0.9, 0, r * 1.05, Math.PI - 0.9, Math.PI + 0.9);
    g.lineWidth = 2;
    g.strokeStyle = '#9c2f12';
    g.stroke();
    g.rotate(-a);
    egg(g, -r * 0.3, -r * 0.38, r * 0.28, r * 0.18, 'rgba(255,255,255,.65)', 0);
    g.restore();
  }
  // 바닥은 한 번만 그려 둔다
  let floor;
  function makeFloor() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#dca765';
    g.fillRect(0, 0, W, H);
    for (let y = 0, r = 0; y < H; y += 20, r++)
      for (let x = -((r * 97) % 210); x < W; x += 210) {
        const v = (Math.sin(x * 12.98 + y * 78.2) * 43758.5) % 1;
        g.fillStyle = v > 0 ? `rgba(255,236,190,${v * 0.16})` : `rgba(120,66,20,${-v * 0.13})`;
        g.fillRect(x, y, 209, 19);
      }
    g.fillStyle = 'rgba(120,170,245,.78)';
    g.fillRect(SIDE, 0, MID - SIDE, H);
    g.fillStyle = 'rgba(255,250,238,.5)';
    g.fillRect(MID, 0, MID - SIDE, H);
    g.fillStyle = 'rgba(255,250,238,.5)'; // 외야는 상대 팀 색
    g.fillRect(0, 0, SIDE, H);
    g.fillStyle = 'rgba(120,170,245,.78)';
    g.fillRect(W - SIDE, 0, SIDE, H);
    g.strokeStyle = '#fff';
    g.lineWidth = 7;
    g.strokeRect(4, 4, W - 8, H - 8);
    for (const x of [SIDE, MID, W - SIDE]) line(g, x === MID ? 9 : 7, '#fff', x, 0, x, H);
    g.beginPath();
    g.arc(MID, H / 2, 95, 0, TAU);
    g.lineWidth = 7;
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `210px ${FONT}`;
    g.fillStyle = 'rgba(29,78,216,.2)';
    g.fillText('청', (SIDE + MID) / 2 - 30, H / 2);
    g.fillStyle = 'rgba(20,33,61,.12)';
    g.fillText('백', (W - SIDE + MID) / 2 + 30, H / 2);
    g.font = `34px ${FONT}`;
    for (const [x, s, a, col] of [[SIDE / 2, '백팀 외야', -1, 'rgba(20,33,61,.4)'], [W - SIDE / 2, '청팀 외야', 1, 'rgba(29,78,216,.55)']]) {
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
      let k = Math.min(w / (W + 20), h / (H + 100));
      const least = me ? Math.min(0.46, h / (H * 0.62)) : 0;
      let ox, oy;
      if (k < least) {
        k = least; // 작은 화면에서는 나를 따라다닌다
        const px = (this.px = this.px === undefined ? me.x * 0.65 + MID * 0.35 : this.px + (me.x * 0.65 + MID * 0.35 - this.px) * Math.min(1, dt * 5)),
          py = (this.py = this.py === undefined ? me.y : this.py + (me.y - this.py) * Math.min(1, dt * 5)),
          fit = (p, size, all) => (all * k <= size ? (size - all * k) / 2 : Math.min(all === H ? 80 * k : 8, Math.max(size - all * k - 8, size / 2 - p * k)));
        ox = fit(px, w, W);
        oy = fit(py - 35, h, H) + 0;
      } else {
        ox = (w - W * k) / 2;
        oy = (h - H * k) / 2 + 40 * k;
      }
      const s = this.shake * 9;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = '#7d4f28';
      g.fillRect(0, 0, w, h);
      g.setTransform(k * d, 0, 0, k * d, (ox + Math.sin(this.t * 71) * s) * d, (oy + Math.cos(this.t * 83) * s) * d);
      floor = floor || makeFloor();
      g.drawImage(floor, 0, 0);
      const R = m.R, z = R / 23, many = m.players.length > 24;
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
      const list = [...m.players.map((p) => ({ y: p.y, p })), ...m.balls.map((b) => ({ y: b.holder ? b.holder.y + (Math.sin(b.holder.face) < -0.75 ? -1 : 1) : b.y, b }))].sort((a, b) => a.y - b.y);
      for (const { p, b } of list) {
        if (b) {
          const y = b.y - b.z;
          if (b.live && !b.holder) {
            const v = Math.hypot(b.vx, b.vy), n = b.strong ? 9 : 5;
            for (let i = n; i > 0; i--) {
              g.globalAlpha = 0.34 * (1 - i / (n + 1));
              egg(g, b.x - (b.vx / v) * i * 14, y - (b.vy / v) * i * 14, 13 - i * 0.8, 13 - i * 0.8, b.strong ? '#ff3b1f' : '#ff9a6b', 0);
            }
            g.globalAlpha = 1;
          }
          const wind = b.holder && b.holder.wind ? Math.min(1, b.holder.windT / 0.7) : 0;
          ball(g, b.x + (wind ? Math.sin(this.t * 60) * wind * 2 : 0), y, 13, b.roll / 13, b.strong && b.live ? 1 : wind >= 1);
          if (b.holder && b.hold > HOLD - 3 && !b.holder.bot) {
            g.beginPath();
            g.arc(b.x, y, 20, -Math.PI / 2, -Math.PI / 2 + (TAU * (HOLD - b.hold)) / 3);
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
          g.arc(0, -30 * z, 38 * z + Math.sin(this.t * 40) * 2, 0, TAU);
          g.lineWidth = 5;
          g.strokeStyle = '#ffcb2e';
          g.stroke();
        }
        g.save();
        g.scale(z, z);
        if (f && p.zone === 'out') g.translate(0, -34), g.rotate(f.t * TAU * (p.team ? 1 : -1)), g.translate(0, 34);
        kid(g, { ...p, moving: Math.hypot(p.vx, p.vy) > 25, grab: p.catchT > 0, sad: f && p.zone === 'out', joy: (f && p.zone === 'in') || (m.phase === 'end' && m.win === p.team), t: this.t });
        g.restore();
        g.restore();
      }
      // 이름표는 사람들 위에
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const p of m.players) {
        if (p.fly || (p.comp && (many || me))) continue;
        const mine = p === me, big = m.phase === 'count' && !p.comp, fs = p.comp ? 15 : big ? 27 : many ? 20 : 23, K = KIT[p.team], y = p.y - 84 * z;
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
  return { Stage, kid, ball, KIT };
})();

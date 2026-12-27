// 얼굴 그림: 교과서 삽화처럼 동글동글하고 부드럽게 그린다. 단위는 mm, 가운데가 x=0, 위가 y=0 (모형 높이 1.625m)
window.Face = (() => {
  'use strict';
  const W = 160, H = 128, PX = 4, COLS = 3, ROWS = 2; // 한 칸 크기와 칸 수
  const MOOD = { calm: 0, blink: 1, grit: 2, joy: 3, sad: 4, smile: 5 };
  // 눈: 폭, 높이, 짙은 색과 아래쪽 밝은 색
  const EYES = [{ w: 9.6, h: 15.2, c: ['#2a1611', '#7a4527'] }, { w: 9.8, h: 14.8, c: ['#33190f', '#94582c'] }, { w: 9.2, h: 14.4, c: ['#1d1518', '#5b4038'] }, { w: 10, h: 15.4, c: ['#3a1e12', '#a0632f'] }];
  const INK = '#3a211a', EX = 34, EY = 55;
  const curve = (g, a) => { g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 6) g.bezierCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]); };
  const line = (g, w, c, a) => { curve(g, a); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  function eye(g, s, st, o) {
    const w = st.w, h = st.h * o;
    g.save(); g.beginPath(); g.ellipse(0.8, 0, w + 4.2, h + 0.4, 0, 0, 7); g.clip(); g.fillStyle = '#fffdfb'; g.fillRect(-20, -20, 40, 40);
    const q = g.createLinearGradient(0, -h, 0, h); q.addColorStop(0, st.c[0]); q.addColorStop(0.55, st.c[0]); q.addColorStop(1, st.c[1]); oval(g, -0.6, 0.4, w, h, q);
    oval(g, -0.6 - s * 3, -h * 0.42, 3.5, 4.5, '#fff', s * 0.2); oval(g, -0.6 + s * 3.4, h * 0.46, 1.7, 2.1, 'rgba(255,255,255,.85)'); g.restore();
    curve(g, [-w - 3.4, -h * 0.34, -w * 0.7, -h * 1.22, w * 0.8, -h * 1.26, w + 5.2, -h * 0.30, w * 0.8, -h * 0.98, -w * 0.6, -h * 0.98, -w - 3.4, -h * 0.34]); g.fillStyle = INK; g.fill(); line(g, 1.5, INK, [-w - 3.4, -h * 0.34, -w * 0.7, -h * 1.2, w * 0.8, -h * 1.22, w + 5, -h * 0.32]);
    line(g, 1.9, INK, [w + 3.2, -h * 0.56, w + 4.6, -h * 0.66, w + 6, -h * 0.76, w + 7, -h * 0.92]); // 눈꼬리 속눈썹 한 올
  }
  const shut = (g, joy) => line(g, 3, INK, joy ? [-12.5, 4.5, -7, -7.5, 7, -7.5, 12.5, 4.5] : [-12.5, 0, -7, 8.5, 7, 8.5, 12.5, 0]);
  function brow(g, k, c) { const [a, b, u] = k === 2 ? [-21, -28, 1] : k === 4 ? [-29, -22, 1] : k === 3 ? [-27, -26, 5] : [-25, -24.5, 3.6]; g.globalAlpha = 0.86; line(g, 2.7, c, [-9.5, a, -4, a - u, 5, b - u, 12, b + 0.8]); g.globalAlpha = 1; }
  function mouth(g, k) {
    const y = 98, ink = '#a4483c';
    if (k === 0 || k === 1) line(g, 2, ink, [-5.5, y, -2.4, y + 3.4, 2.4, y + 3.4, 5.5, y]);
    else if (k === 4) line(g, 2, ink, [-5.5, y + 3.4, -2.4, y - 0.4, 2.4, y - 0.4, 5.5, y + 3.4]);
    else { // 벌린 입은 둥글고 작게
      const a = k === 3 ? [-10, y - 4, -4, y - 2, 4, y - 2, 10, y - 4, 10, y + 4, 5.4, y + 10.6, 0, y + 10.6, -5.4, y + 10.6, -10, y + 4, -10, y - 4] : k === 5 ? [-7.6, y - 2.4, -3, y - 1, 3, y - 1, 7.6, y - 2.4, 7.4, y + 3.4, 4, y + 7, 0, y + 7, -4, y + 7, -7.4, y + 3.4, -7.6, y - 2.4] : [-6.5, y + 0.6, -6.5, y - 5.6, 6.5, y - 5.6, 6.5, y + 0.6, 6.5, y + 8, -6.5, y + 8, -6.5, y + 0.6];
      g.save(); curve(g, a); g.fillStyle = '#c4453f'; g.fill(); g.clip(); oval(g, 0, y + (k === 3 ? 10 : 7), 6, k === 3 ? 5 : 3.2, '#ff9d92'); g.restore(); line(g, 1.7, ink, a);
    }
  }
  function cell(g, k, st, hair) {
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * EX, EY); g.scale(s, 1);
      { const q = g.createRadialGradient(10, 25, 1, 10, 25, 17), a = k === 3 ? 0.62 : 0.46; q.addColorStop(0, `rgba(255,138,122,${a})`); q.addColorStop(0.55, `rgba(255,146,128,${a * 0.62})`); q.addColorStop(1, 'rgba(255,150,132,0)'); g.fillStyle = q; g.fillRect(-10, 6, 42, 40); } // 발그레한 볼
      if (k === 1 || k === 3) shut(g, k === 3); else eye(g, s, st, k === 2 ? 0.9 : k === 4 ? 0.88 : 1);
      brow(g, k, hair); g.restore();
    }
    line(g, 1.7, 'rgba(214,118,92,.75)', [-2, 79.5, -0.8, 81.2, 1, 81.2, 2.2, 79.6]); mouth(g, k); // 작은 코
  }
  function draw(g, eye, hair) { const st = EYES[eye % EYES.length]; for (let k = 0; k < 6; k++) { g.save(); g.translate((k % COLS + 0.5) * W * PX, (k / COLS | 0) * H * PX); g.beginPath(); g.rect(-W / 2 * PX, 0, W * PX, H * PX); g.clip(); g.scale(PX, PX); g.lineCap = g.lineJoin = 'round'; cell(g, k, st, hair); g.restore(); } }
  return { draw, cell, EYES, MOOD, size: [W * COLS * PX, H * ROWS * PX] };
})();

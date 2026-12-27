// 얼굴 그림: 네 선수의 눈매와 반창고를 설정화에 맞춰 직접 그린다. 단위는 mm, 가운데가 x=0, 위가 y=0 (모형 높이 1.625m)
window.Face = (() => {
  'use strict';
  const W = 160, H = 128, PX = 4, COLS = 3, ROWS = 2; // 한 칸 크기와 칸 수
  const MOOD = { calm: 0, blink: 1, grit: 2, joy: 3, sad: 4, smile: 5 };
  // 눈매: 폭, 높이, 꼬리 올라감, 눈썹 기울기, 눈꺼풀 내려옴
  const EYES = [
    { w: 1.0, h: 12.2, tilt: 3.2, brow: 4.4, bw: 1.15, iris: ['#2c1a14', '#6d4a35', '#b58a66'], mark: 'cheek' },   // 에이스: 날카롭게 올라간 눈썹
    { w: 1.0, h: 12.8, tilt: 1.2, brow: -1.0, bw: 0.72, iris: ['#33230f', '#86632f', '#d2ab62'] },   // 세터: 차분한 호박빛
    { w: 0.98, h: 14.6, tilt: 0.8, brow: -1.4, bw: 0.78, iris: ['#5b3a0d', '#b98426', '#f3cf6c'], mark: 'nose', happy: 1 },   // 리베로: 둥글고 밝은 금빛
    { w: 1.03, h: 9.8, tilt: 3.4, brow: 1.9, bw: 0.74, iris: ['#2b201c', '#6a5244', '#ab8e78'], lip: 1 },   // 미들 블로커: 가늘고 침착한 눈
  ];
  const INK = '#24121a';
  const curve = (g, a) => { g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 6) g.bezierCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]); };
  const line = (g, w, c, a) => { curve(g, a); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };

  function openEye(g, s, st, o, look, wide) {
    const h = st.h * o, t = st.tilt, IX = -16, IY = 4.5, OX = 17, OY = -1.5 - t, low = (st.h < 11 ? 10.6 : 12.4) * (o < 1 ? 0.94 : 1);
    g.save(); curve(g, [IX, IY, -12.5, -h * 1.02, 5, -h * 1.24, OX, OY, 17.6, 8 - t * 0.4, 11, low, 1, low, -8, low, -14, 11, IX, IY]); g.clip();
    g.fillStyle = '#fffdfc'; g.fillRect(-25, -30, 50, 50);
    // 눈동자
    const cx = 0.2 + look * s, cy = 0.8 + (o < 1 ? 0.6 : 0), rx = wide ? 8.6 : 9.6, ry = wide ? 11 : 12.4;
    const q = g.createLinearGradient(0, cy - ry, 0, cy + ry); q.addColorStop(0, '#1a0a14'); q.addColorStop(0.2, st.iris[0]); q.addColorStop(0.62, st.iris[1]); q.addColorStop(1, st.iris[2]); oval(g, cx, cy, rx, ry, q);
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.clip();
    g.lineWidth = 0.5; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + 0.1, k = i % 3 ? 0.62 : 0.78; g.strokeStyle = i % 2 ? 'rgba(255,255,255,.26)' : 'rgba(20,5,20,.25)'; g.beginPath(); g.moveTo(cx + Math.cos(a) * 4, cy + Math.sin(a) * 6); g.lineTo(cx + Math.cos(a) * rx * k * 1.15, cy + Math.sin(a) * ry * k * 1.15); g.stroke(); } // 홍채 결
    oval(g, cx, cy + ry * 0.66, rx * 0.66, ry * 0.26, st.iris[2]); g.globalAlpha = 0.55; oval(g, cx, cy + ry * 0.72, rx * 0.4, ry * 0.13, '#fff'); g.globalAlpha = 1;
    oval(g, cx, cy - 0.4, 3.9, 5.4, '#16080f'); g.fillStyle = 'rgba(22,6,22,.42)'; g.fillRect(-25, -40, 50, 40 + cy - ry * 0.42); g.restore();
    g.beginPath(); g.ellipse(cx, cy, rx - 0.4, ry - 0.4, 0, 0, 7); g.lineWidth = 1.3; g.strokeStyle = '#1c0b14'; g.stroke();
    // 윗눈꺼풀이 흰자에 드리운 그늘
    curve(g, [IX, IY, -12.5, -h * 1.02, 5, -h * 1.24, OX, OY, OX, OY, OX, OY + 4, OX, OY + 4, 5, -h * 1.24 + 5.4, -12, -h * 1.02 + 6, IX, IY + 1]); g.fillStyle = 'rgba(110,80,100,.34)'; g.fill();
    // 반짝임은 두 눈 모두 같은 쪽
    oval(g, cx - s * 3.6, cy - 4.6, 2.7, 3.5, '#fff', s * 0.25); oval(g, cx + s * 3.8, cy + 5, 1.4, 1.8, 'rgba(255,255,255,.9)'); g.restore();
    // 굵은 속눈썹 선: 안쪽은 가늘고 눈꼬리로 갈수록 굵어진다
    const lash = g.createLinearGradient(-17, 0, 22, 0); lash.addColorStop(0, '#5b2a2c'); lash.addColorStop(0.25, INK); lash.addColorStop(1, INK);
    curve(g, [IX - 1, IY + 1.6, -14, -h * 1.18, 6, -h * 1.46, 22, OY - 3.4, 20.6, OY - 1.6, 18.6, OY + 0.6, OX + 0.7, OY + 3.4, 15, OY - 1.6, 8, -h * 1.02 , 0, -h * 0.955 , -8, -h * 0.9 , -13, -h * 0.35, IX - 1, IY + 1.6]); g.fillStyle = lash; g.fill();
    curve(g, [14, OY - 5, 18, OY - 7, 21, OY - 8.2, 24, OY - 10.2, 22, OY - 6, 19, OY - 3, 16, OY - 2]); g.fill(); // 눈꼬리 속눈썹
    line(g, 0.9, 'rgba(120,58,50,.85)', [-11.5, -h * 0.98 - 1.6, -5, -h * 1.34 - 1.8, 6, -h * 1.4 - 2, 15.5, OY - 9]); // 쌍꺼풀
    line(g, 1.25, '#5a2c30', [16.6, 5.5 - t * 0.4, 15, 10, 11, low + 0.3, 5, low + 0.5]); line(g, 0.7, 'rgba(120,58,50,.6)', [5, low + 0.5, 1, low + 0.8, -5, low + 0.4, -8, low - 0.8]);
    g.fillStyle = '#5a2c30'; for (const [x, y] of [[15.2, 9.2], [12.4, 12.4]]) { g.beginPath(); g.moveTo(x - 1, y + 0.6); g.lineTo(x + 2.6, y + 2.6); g.lineTo(x + 0.6, y - 0.8); g.fill(); }
  }
  function shutEye(g, joy) {
    const a = joy ? [-16, 6, -10, -9.5, 7, -11, 18, 3] : [-16, 4, -8, 11, 8, 11.5, 18, 2], b = joy ? [18, 3, 8, -6.6, -8, -5.4, -16, 6] : [18, 2, 8, 7.6, -8, 7.4, -16, 4];
    curve(g, [...a, ...b.slice(2)]); g.fillStyle = INK; g.fill(); line(g, 1.5, INK, a); g.fillStyle = INK; g.beginPath(); if (joy) { g.moveTo(15, 0); g.lineTo(22.5, 0.5); g.lineTo(17, 4.6); } else { g.moveTo(14, 5); g.lineTo(21.5, 7.4); g.lineTo(18.4, 1.6); } g.fill(); if (!joy) line(g, 0.8, 'rgba(120,58,50,.7)', [-10, -1.5, -4, 2, 6, 2, 14, -3]);
  }
  function brow(g, k, st, c) { // 안쪽이 굵고 끝이 뾰족한 눈썹
    const b = st.brow, [y0, y1, up] = k === 2 ? [-15.5, -27.5, 3] : k === 4 ? [-25.5, -18.5, 1.5] : k === 3 ? [-24, -23, 6.5] : k === 5 ? [-22 + b * 0.35, -24 - b * 0.55, 4.2] : [-19.5 + b * 0.8, -22 - b * 0.8, 3.0];
    const w = st.bw; curve(g, [-15, y0, -6, y0 - up, 6, y1 - up * 0.9, 19.5, y1 + 2.4, 8, y1 - up * 0.9 + (up * 0.8 + 1.4) * w, -4, y0 - up + (up + 1) * w, -14, y0 + 4.2 * w, -16, y0 + 3.4 * w, -16.4, y0 + 1 * w, -15, y0]); g.fillStyle = c; g.fill();
  }
  function mouth(g, k, st) {
    const y = 104, ink = '#7c2b2c';
    if (k === 0 || k === 1) { if (st.lip) { oval(g, 0, y + 2.6, 6.2, 2.6, 'rgba(226,130,116,.55)'); oval(g, 0, y - 1.2, 6.6, 1.8, 'rgba(214,112,102,.5)'); } line(g, 1.5, ink, st.happy ? [-9, y - 2, -4, y + 2.6, 4, y + 2.6, 9, y - 2] : [-7.5, y - 0.3, -3, y + 0.9, 3.5, y + 0.9, 8, y - (st.mark ? 1.6 : 0.6)]); line(g, 0.9, 'rgba(190,96,84,.5)', [-2.6, y + 6.2, -1, y + 7, 1, y + 7, 2.6, y + 6.2]); }
    else if (k === 4) { line(g, 1.6, ink, [-7, y + 3, -3, y - 1.4, 3, y - 1.4, 7, y + 3]); line(g, 0.9, 'rgba(190,96,84,.6)', [-2.6, y + 7, -1, y + 7.6, 1, y + 7.6, 2.6, y + 7]); }
    else {
      const a = k === 3 ? [-13, y - 6, -5, y - 3, 5, y - 3, 13, y - 6, 12.4, y + 6, 6, y + 13, 0, y + 13, -6, y + 13, -12.4, y + 6, -13, y - 6] : k === 5 ? [-10.5, y - 3.4, -4, y - 0.6, 4, y - 0.8, 11.5, y - 4.6, 11, y + 3, 5, y + 7.6, 0, y + 7.6, -5, y + 7.6, -9.6, y + 2, -10.5, y - 3.4] : [-10, y - 4, -4, y - 7.4, 4, y - 7.4, 10, y - 4, 13, y + 2, 11, y + 8, 7, y + 8.5, 3, y + 6.8, -3, y + 6.8, -7, y + 8.5, -11, y + 8, -13, y + 2, -10, y - 4];
      g.save(); curve(g, a); g.fillStyle = '#6d1420'; g.fill(); g.clip(); oval(g, 0, y + (k === 3 ? 12 : k === 5 ? 8.4 : 8), 7.5, k === 3 ? 6.4 : 4, '#ff7f7c'); g.fillStyle = '#fffaf6'; curve(g, k === 3 ? [-13, y - 7, -5, y + 0.6, 5, y + 0.6, 13, y - 7] : k === 5 ? [-11, y - 5, -4, y + 2.6, 4, y + 2.4, 12, y - 6] : [-12, y - 8, -5, y - 2.4, 5, y - 2.4, 12, y - 8]); g.fill(); g.restore();
      line(g, 1.5, ink, a); if (k === 5) line(g, 1.2, ink, [11, y - 4.4, 12, y - 5.4, 12.6, y - 5.8, 13, y - 6.6]);
    }
  }
  function plaster(g, x, y, w, h, a) { // 반창고
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); const q = h / 2; g.moveTo(-w / 2 + q, -q); g.lineTo(w / 2 - q, -q); g.arc(w / 2 - q, 0, q, -1.571, 1.571); g.lineTo(-w / 2 + q, q); g.arc(-w / 2 + q, 0, q, 1.571, 4.712); g.fillStyle = '#ecd2b4'; g.fill(); g.lineWidth = 0.9; g.strokeStyle = '#9a6b52'; g.stroke(); g.fillStyle = '#f7e6cf'; g.fillRect(-w * 0.17, -q + 0.5, w * 0.34, h - 1); g.fillStyle = 'rgba(154,107,82,.7)'; for (const i of [-1, 1]) for (const j of [-1, 1]) { g.beginPath(); g.arc(i * w * 0.31, j * h * 0.17, 0.55, 0, 7); g.fill(); } g.restore();
  }
  const marks = (g, st) => { if (st.mark === 'cheek') plaster(g, 48, 78, 21, 8.4, -0.32); if (st.mark === 'nose') plaster(g, 0, 72, 24, 7.6, 0); };
  function cell(g, k, st, hair) {
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * 36.5, 52); g.scale(s, 1);
      { const q = g.createRadialGradient(7, 27, 1, 7, 27, 15), a = k === 3 ? 0.42 : 0.22; q.addColorStop(0, `rgba(255,96,84,${a})`); q.addColorStop(1, 'rgba(255,96,84,0)'); g.fillStyle = q; g.fillRect(-12, 9, 36, 36); } // 발그레한 볼과 빗금
      g.translate(0, -1.5); g.scale(st.w * 1.14, 1.14); if (k === 1 || k === 3) shutEye(g, k === 3); else openEye(g, s, st, k === 2 ? 0.86 : k === 4 ? 0.82 : 1, 0, k === 2);
      brow(g, k, st, hair); g.restore();
    }
    // 코는 작은 그늘 하나로
    g.fillStyle = 'rgba(206,104,84,.62)'; g.beginPath(); g.moveTo(0.4, 79); g.lineTo(3.8, 84.2); g.quadraticCurveTo(1.6, 85.6, -0.8, 84.6); g.fill(); mouth(g, k, st); marks(g, st);
  }
  function draw(g, eye, hair) { const st = EYES[eye % EYES.length]; for (let k = 0; k < 6; k++) { g.save(); g.translate((k % COLS + 0.5) * W * PX, (k / COLS | 0) * H * PX); g.beginPath(); g.rect(-W / 2 * PX, 0, W * PX, H * PX); g.clip(); g.scale(PX, PX); g.lineCap = g.lineJoin = 'round'; cell(g, k, st, hair); g.restore(); } }
  return { draw, cell, EYES, MOOD, size: [W * COLS * PX, H * ROWS * PX] };
})();

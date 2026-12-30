// 급식실 그림. 모두 캔버스로 그린다. 사진이나 그림 파일이 없다
window.Art = (() => {
  'use strict';
  const INK = '#2a2438',
    TAU = Math.PI * 2;
  const FOOD = {
    rice: { n: '쌀밥', c: '#ffffff', s: '#dfe6f0' },
    grain: { n: '잡곡밥', c: '#d9b7c4', s: '#a8788e', dot: '#6b3d56' },
    fried: { n: '볶음밥', c: '#ffc95c', s: '#e39a2b', dot: '#e2512f', dot2: '#4caf50' },
    black: { n: '흑미밥', c: '#9c84b0', s: '#6d5684', dot: '#3b2c4d' },
    miyeok: { n: '미역국', c: '#c9d69a', s: '#9fb36a', bit: 'weed' },
    doenjang: { n: '된장국', c: '#dba75c', s: '#b98038', bit: 'tofu' },
    corn: { n: '옥수수수프', c: '#ffe27a', s: '#efbd3e', bit: 'corn' },
    yukgae: { n: '육개장', c: '#e8532f', s: '#b93418', bit: 'leek' },
    kongnamul: { n: '콩나물국', c: '#f2e9b8', s: '#d3c57f', bit: 'sprout' },
    kimchi: { n: '김치' }, egg: { n: '계란말이' }, tomato: { n: '방울토마토' },
    kkakdugi: { n: '깍두기' }, sausage: { n: '소시지' }, mandarin: { n: '귤' },
    danmuji: { n: '단무지' }, donkatsu: { n: '돈가스' }, yogurt: { n: '요구르트' },
    gangjeong: { n: '닭강정' }, tteok: { n: '꿀떡' }, mandu: { n: '만두' }, pudding: { n: '푸딩' },
  };
  const ink = (c, w = 2.4) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
  const oval = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const fill = (c, s) => { c.fillStyle = s; c.fill(); };

  // 반찬 한 개. 반지름 14쯤
  function piece(c, k, x, y, s = 1, rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    if (k === 'kimchi') {
      c.beginPath(); c.moveTo(-14, 4); c.quadraticCurveTo(-13, -10, -4, -9); c.quadraticCurveTo(2, -14, 8, -9); c.quadraticCurveTo(16, -5, 13, 5); c.quadraticCurveTo(9, 12, 1, 9); c.quadraticCurveTo(-9, 13, -14, 4); fill(c, '#e63a22'); ink(c);
      c.beginPath(); c.moveTo(-10, 4); c.quadraticCurveTo(-2, -4, 9, -4); c.moveTo(-3, 6); c.quadraticCurveTo(3, 2, 10, 2); c.strokeStyle = '#ffd9b0'; c.lineWidth = 2.6; c.stroke();
      oval(c, -5, -4, 1.6, 1.6); fill(c, '#8e1408'); oval(c, 5, 6, 1.4, 1.4); fill(c, '#8e1408');
    } else if (k === 'egg') {
      rr(c, -14, -10, 28, 20, 8); fill(c, '#ffd84a'); ink(c);
      c.beginPath(); c.moveTo(7, 0); c.bezierCurveTo(7, -7, -8, -7, -8, 0); c.bezierCurveTo(-8, 6, 3, 6, 3, 1); c.bezierCurveTo(3, -2, -3, -2, -3, 1); c.strokeStyle = '#e29b16'; c.lineWidth = 2.4; c.stroke();
      oval(c, -9, 5, 1.3, 1.3); fill(c, '#ff6a3a'); oval(c, 9, -5, 1.3, 1.3); fill(c, '#3fa34d');
    } else if (k === 'tomato') {
      oval(c, 0, 1, 11.5, 11.5); fill(c, '#f2382c'); ink(c);
      oval(c, -4, -3, 3, 2, -0.6); fill(c, '#ffb3a6');
      c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; c.moveTo(0, -8); c.lineTo(Math.cos(a) * 7, -8 + Math.sin(a) * 4); } c.strokeStyle = '#2f9a45'; c.lineWidth = 3; c.stroke();
    } else if (k === 'kkakdugi') {
      c.beginPath(); c.moveTo(-10, -5); c.lineTo(1, -11); c.lineTo(11, -6); c.lineTo(11, 6); c.lineTo(0, 12); c.lineTo(-10, 6); c.closePath(); fill(c, '#ff7a55'); ink(c);
      c.beginPath(); c.moveTo(-10, -5); c.lineTo(0, 0); c.lineTo(11, -6); c.moveTo(0, 0); c.lineTo(0, 12); ink(c, 1.8);
      for (const [a, b] of [[-5, 4], [5, 3], [1, -6]]) { oval(c, a, b, 1.6, 1.6); fill(c, '#b3200c'); }
    } else if (k === 'sausage') {
      rr(c, -15, -7, 30, 14, 7); fill(c, '#e8694a'); ink(c);
      c.beginPath(); for (const a of [-7, 0, 7]) { c.moveTo(a - 2, -3); c.lineTo(a + 2, 4); } c.strokeStyle = '#8d2d1c'; c.lineWidth = 2.2; c.stroke();
      c.beginPath(); c.moveTo(-9, -4); c.lineTo(5, -4); c.strokeStyle = '#ffb79c'; c.lineWidth = 1.6; c.stroke();
    } else if (k === 'mandarin') {
      oval(c, 0, 1, 13, 11); fill(c, '#ff9b1f'); ink(c);
      oval(c, 4, -8, 5, 2.6, -0.4); fill(c, '#3fae4f'); ink(c, 1.6);
      oval(c, -5, -2, 3, 2, -0.5); fill(c, '#ffd08a');
      for (const [a, b] of [[2, 5], [7, 1], [-3, 6]]) { oval(c, a, b, 0.9, 0.9); fill(c, '#d86f00'); }
    } else if (k === 'danmuji') {
      c.beginPath(); c.arc(0, -5, 14, 0, Math.PI); c.closePath(); fill(c, '#ffe23d'); ink(c);
      c.beginPath(); c.arc(0, -5, 9, 0.3, Math.PI - 0.3); c.strokeStyle = '#f0b800'; c.lineWidth = 2; c.stroke();
    } else if (k === 'donkatsu') {
      c.beginPath(); c.moveTo(-14, -3); c.quadraticCurveTo(-13, -11, -3, -10); c.quadraticCurveTo(8, -13, 14, -5); c.quadraticCurveTo(17, 5, 8, 9); c.quadraticCurveTo(-4, 13, -12, 7); c.quadraticCurveTo(-17, 3, -14, -3); fill(c, '#d98a34'); ink(c);
      c.beginPath(); c.moveTo(-9, -4); c.quadraticCurveTo(-3, 2, 2, -3); c.quadraticCurveTo(6, -7, 10, -1); c.quadraticCurveTo(6, 6, -1, 5); c.quadraticCurveTo(-7, 6, -9, -4); fill(c, '#7a2c12');
      for (const [a, b] of [[-10, 3], [9, 5], [0, -8], [-6, 8]]) { oval(c, a, b, 1.2, 1.2); fill(c, '#ffd189'); }
    } else if (k === 'yogurt') {
      c.beginPath(); c.moveTo(-7, -9); c.lineTo(7, -9); c.quadraticCurveTo(5, -4, 9, 0); c.lineTo(8, 13); c.lineTo(-8, 13); c.lineTo(-9, 0); c.quadraticCurveTo(-5, -4, -7, -9); c.closePath(); fill(c, '#f6cf9d'); ink(c);
      rr(c, -8.5, 1, 17, 7, 1); fill(c, '#e8432e'); rr(c, -8, -13, 16, 5, 2); fill(c, '#41b36b'); ink(c, 2);
    } else if (k === 'gangjeong') {
      c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-13, -10, -3, -9); c.quadraticCurveTo(6, -14, 11, -5); c.quadraticCurveTo(16, 4, 7, 9); c.quadraticCurveTo(-3, 13, -9, 8); c.quadraticCurveTo(-14, 6, -12, 0); fill(c, '#c23a16'); ink(c);
      c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(-1, -7, 4, -6); c.strokeStyle = '#ff9d6b'; c.lineWidth = 2.6; c.stroke();
      for (const [a, b] of [[-4, 3], [3, 0], [6, 4], [0, 6]]) { oval(c, a, b, 1.9, 1.1, a); fill(c, '#fff0c4'); }
    } else if (k === 'tteok') {
      oval(c, 0, 1, 12.5, 10.5); fill(c, '#ff9cc0'); ink(c);
      oval(c, -4, -3, 4, 2.2, -0.4); fill(c, '#ffe0ec');
      for (const [a, b] of [[3, 4], [6, -1], [-2, 5]]) { oval(c, a, b, 1.3, 0.9); fill(c, '#fff'); }
    } else if (k === 'mandu') {
      c.beginPath(); c.moveTo(-15, 6); c.quadraticCurveTo(-13, -11, 0, -11); c.quadraticCurveTo(13, -11, 15, 6); c.quadraticCurveTo(0, 13, -15, 6); fill(c, '#fbe6bd'); ink(c);
      c.beginPath(); for (const a of [-7, -2.5, 2.5, 7]) { c.moveTo(a, -8 + Math.abs(a) * 0.35); c.lineTo(a * 1.25, -2); } c.strokeStyle = '#c9975a'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(0, 10, 10, 6); c.strokeStyle = '#d58a3c'; c.lineWidth = 3; c.stroke();
    } else if (k === 'pudding') {
      c.beginPath(); c.moveTo(-9, -8); c.lineTo(9, -8); c.lineTo(13, 9); c.quadraticCurveTo(0, 14, -13, 9); c.closePath(); fill(c, '#ffd765'); ink(c);
      c.beginPath(); c.moveTo(-9, -8); c.quadraticCurveTo(0, -13, 9, -8); c.lineTo(10, -2); c.quadraticCurveTo(6, 2, 4, -3); c.quadraticCurveTo(0, 3, -4, -3); c.quadraticCurveTo(-7, 2, -10, -3); c.closePath(); fill(c, '#8a4413'); ink(c, 1.8);
    }
    c.restore();
  }
  // 밥 더미. v 0~1, 아래 가운데가 (x, y)
  function mound(c, k, x, y, w, v) {
    if (v <= 0.01) return;
    const f = FOOD[k], b = w * (0.42 + 0.1 * Math.min(1, v)), h = w * (0.1 + 0.78 * v);
    const path = () => { c.beginPath(); c.moveTo(x - b, y); c.bezierCurveTo(x - b * 1.06, y - h * 0.62, x - b * 0.6, y - h, x, y - h); c.bezierCurveTo(x + b * 0.6, y - h, x + b * 1.06, y - h * 0.62, x + b, y); c.quadraticCurveTo(x, y + w * 0.15, x - b, y); };
    path(); fill(c, f.c);
    c.save(); path(); c.clip();
    c.beginPath(); c.ellipse(x + b * 0.5, y + 2, b * 0.95, h * 0.75, 0.3, 0, TAU); fill(c, f.s);
    c.beginPath(); c.ellipse(x - b * 0.1, y - h * 0.32, b * 0.86, h * 0.72, 0, 0, TAU); fill(c, f.c);
    for (let i = 0; i < 26; i++) {
      const a = Math.sin(i * 12.9) * b * 0.9, d = y - Math.abs(Math.sin(i * 78.2)) * h * 0.95 + 2;
      oval(c, x + a, d, w * 0.028, w * 0.016, i); fill(c, f.dot ? (i % 3 === 0 && f.dot2 ? f.dot2 : f.dot) : f.s);
    }
    c.restore();
    path(); ink(c, 2.6);
  }
  const moundTop = (w, v) => w * (0.1 + 0.78 * v);
  // 국그릇 칸 속의 국. v 0~1
  function soup(c, k, x, y, a, b, v, t) {
    const f = FOOD[k], s = 0.5 + 0.5 * Math.min(1, v);
    if (v <= 0.01) return;
    const wob = Math.sin(t * 5) * 0.6;
    oval(c, x, y, a * s, b * s + wob); fill(c, f.s);
    oval(c, x, y - 2, a * s * 0.93, b * s * 0.9 + wob); fill(c, f.c);
    const n = Math.round(3 + v * 7);
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt((i + 0.5) / 11), q = i * 2.4 + Math.sin(t + i) * 0.08, px = x + Math.cos(q) * a * s * 0.78 * r, py = y - 2 + Math.sin(q) * b * s * 0.72 * r;
      c.save(); c.translate(px, py); c.rotate(i * 1.7);
      if (f.bit === 'weed') { c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(-3, -5, 0, 0); c.quadraticCurveTo(3, 5, 7, 0); c.strokeStyle = '#23573a'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke(); }
      else if (f.bit === 'tofu') { rr(c, -5, -4, 10, 8, 1.5); fill(c, '#fff6df'); ink(c, 1.4); }
      else if (f.bit === 'corn') { oval(c, 0, 0, 3.4, 2.6); fill(c, '#f59f00'); }
      else if (f.bit === 'leek') { c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 1); c.strokeStyle = i % 2 ? '#7fbf4d' : '#7a1c0c'; c.lineWidth = 3.4; c.lineCap = 'round'; c.stroke(); }
      else { c.beginPath(); c.moveTo(-6, 2); c.quadraticCurveTo(0, -4, 5, 0); c.strokeStyle = '#fffdf0'; c.lineWidth = 2.4; c.stroke(); oval(c, 6, 0, 3, 2.2); fill(c, '#f0c419'); }
      c.restore();
    }
    oval(c, x, y, a * s, b * s + wob); ink(c, 1.8);
  }

  // 통. 담긴 양 v 에 따라 비어 보인다
  function pot(c, k, w, h, v, t, st) {
    const cx = w / 2, big = st < 2, bw = w * 0.84, x0 = cx - bw / 2, top = h * 0.4, ry = h * 0.17;
    c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(x0, 0, x0 + bw, 0);
    g.addColorStop(0, '#9fb0c6'); g.addColorStop(0.25, '#eef4fb'); g.addColorStop(0.6, '#c3d0e0'); g.addColorStop(1, '#8497b0');
    c.beginPath(); c.moveTo(x0, top); c.lineTo(x0 + bw * 0.05, h * 0.86); c.quadraticCurveTo(cx, h * 1.05, x0 + bw * 0.95, h * 0.86); c.lineTo(x0 + bw, top); c.closePath(); c.fillStyle = g; c.fill(); ink(c);
    oval(c, cx, top, bw / 2, ry); fill(c, '#7687a0'); ink(c);
    c.save(); oval(c, cx, top, bw / 2 - 2, ry - 1.5); c.clip();
    oval(c, cx, top + ry * 0.7, bw / 2, ry); fill(c, '#5a6a84');
    c.restore();
    if (v > 0) {
      const lift = (1 - v) * ry * 0.9;
      if (st === 0) { c.save(); c.beginPath(); c.rect(0, 0, w, top); c.ellipse(cx, top, bw / 2 - 2, ry - 1.5, 0, 0, Math.PI); c.clip(); mound(c, k, cx, top + lift + ry * 0.3, bw * 0.84, Math.min(v * 0.3, (top * 0.86) / (bw * 0.84) / 0.78 - 0.1)); c.restore(); }
      else if (st === 1) { c.save(); oval(c, cx, top, bw / 2 - 2, ry - 1.5); c.clip(); soup(c, k, cx, top + lift, bw / 2, ry * 1.05, 1, t); c.restore(); }
      else {
        const n = Math.max(1, Math.round(v * 9)), ps = Math.min(bw / 74, h / 74);
        c.save(); c.beginPath(); c.rect(0, 0, w, top); c.ellipse(cx, top, bw / 2 - 2, ry - 1.5, 0, 0, Math.PI); c.clip();
        const at = [[-22, 2], [22, 2], [0, 5], [-12, -4], [12, -4], [-23, -8], [23, -8], [0, -10], [0, -3]];
        const L = at.slice(0, n).sort((a, b) => a[1] - b[1]);
        for (const [a, b] of L) piece(c, k, cx + a * ps, top + b * ps + lift * 0.4, ps * 1.02, a * 0.02);
        c.restore();
      }
    }
    c.beginPath(); c.ellipse(cx, top, bw / 2, ry, 0, 0.05, Math.PI - 0.05); ink(c, 3);
    if (big) { c.beginPath(); c.arc(x0 + 1, h * 0.58, h * 0.07, Math.PI * 0.5, Math.PI * 1.5); c.moveTo(x0 + bw - 1, h * 0.65); c.arc(x0 + bw - 1, h * 0.58, h * 0.07, Math.PI * 0.5, -Math.PI * 0.5, true); ink(c, 3); }
    if (big && v > 0) { c.globalAlpha = 0.5; for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; c.globalAlpha = 0.55 * (1 - q); c.beginPath(); const sx = cx + (i - 1) * bw * 0.22, sy = top - h * 0.1 - q * h * 0.22; c.moveTo(sx, sy); c.quadraticCurveTo(sx + 5, sy - 5, sx, sy - 10); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke(); } c.globalAlpha = 1; }
  }

  // ---- 사람 ----
  const HC = ['#2b2130', '#3b2a22', '#5a3420', '#1f2536', '#6e4427'],
    SKIN = ['#ffd9bd', '#f7c7a3', '#ffe2cc', '#eab38b'],
    TOP = ['#2f6df0', '#ff6b4a', '#18a999', '#f7b32b', '#8a5cf0', '#ef5d9c'];
  const looks = (n, kind) => {
    const r = (k) => Math.floor(n / k);
    if (kind === 'pe') return { hair: 'cap', hc: HC[0], skin: SKIN[1], top: '#e5342b', s: 1.16, ty: 'pe' };
    if (kind === 'head') return { hair: 'gray', hc: '#c9cfd8', skin: SKIN[0], top: '#39415c', s: 1.1, ty: 'suit', glasses: 1 };
    if (kind === 'home') return { hair: 'bun', hc: HC[1], skin: SKIN[2], top: '#7fb069', s: 1.1, ty: 'shirt', glasses: 1 };
    return { hair: ['bangs', 'bob', 'pony', 'twin', 'curl', 'spike', 'long', 'band', 'bowl'][n % 9], hc: HC[r(9) % 5], skin: SKIN[r(45) % 4], top: TOP[r(180) % 6], glasses: r(1080) % 6 === 0, s: kind === 'big' ? 1.1 : kind === 'small' ? 0.92 : 1, ty: 'kid' };
  };
  // mood: 0 화남 … 1 행복, 특별: 'smirk'
  function person(c, x, y, s, L, o = {}) {
    const { mood = 0.6, t = 0, seed = 0, tray, eat, shy, back } = o;
    const bob = Math.sin(t * (o.walk ? 13 : 2.4) + seed) * (o.walk ? 2.2 : 0.8);
    c.save(); c.translate(x, y + bob * s); c.scale(s * L.s, s * L.s);
    if (o.walk) c.rotate(Math.sin(t * 13 + seed) * 0.04);
    const hy = -58;
    // 뒷머리
    c.fillStyle = L.hc;
    if (L.hair === 'long') { c.beginPath(); c.moveTo(-27, hy - 4); c.quadraticCurveTo(-32, -22, -24, -16); c.lineTo(24, -16); c.quadraticCurveTo(32, -22, 27, hy - 4); c.closePath(); c.fill(); ink(c); }
    if (L.hair === 'bob') { c.beginPath(); c.moveTo(-27, hy - 6); c.quadraticCurveTo(-34, hy + 24, -24, hy + 22); c.lineTo(24, hy + 22); c.quadraticCurveTo(34, hy + 24, 27, hy - 6); c.closePath(); c.fill(); ink(c); }
    if (L.hair === 'pony') { c.beginPath(); c.moveTo(16, hy - 20); c.quadraticCurveTo(44, hy - 26 + bob, 36, hy + 14); c.quadraticCurveTo(30, hy + 2, 20, hy - 8); c.closePath(); c.fill(); ink(c); }
    if (L.hair === 'twin') for (const q of [-1, 1]) { oval(c, q * 31, hy + 6 + bob, 8, 15, q * -0.25); fill(c, L.hc); ink(c); }
    if (L.hair === 'bun') { oval(c, 0, hy - 29, 11, 10); fill(c, L.hc); ink(c); }
    // 몸
    c.beginPath(); c.moveTo(-14, -36); c.quadraticCurveTo(-25, -33, -26, -4); c.lineTo(-26, 14); c.lineTo(26, 14); c.lineTo(26, -4); c.quadraticCurveTo(25, -33, 14, -36); c.closePath(); fill(c, L.top); ink(c);
    if (!back) {
      if (L.ty === 'kid') { c.beginPath(); c.moveTo(-9, -36); c.quadraticCurveTo(0, -26, 9, -36); c.closePath(); fill(c, '#fff'); ink(c, 1.8); c.beginPath(); c.moveTo(-19, -28); c.lineTo(-20, 10); c.moveTo(19, -28); c.lineTo(20, 10); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3.4; c.stroke(); }
      if (L.ty === 'pe') { c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 12); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.moveTo(-8, -36); c.lineTo(0, -16); c.lineTo(8, -36); ink(c, 2); oval(c, 1, -13, 5, 4); fill(c, '#ffd23f'); ink(c, 1.8); }
      if (L.ty === 'suit') { c.beginPath(); c.moveTo(-9, -36); c.lineTo(0, -12); c.lineTo(9, -36); c.closePath(); fill(c, '#fff'); ink(c, 1.8); c.beginPath(); c.moveTo(-3, -33); c.lineTo(3, -33); c.lineTo(2, -18); c.lineTo(0, -14); c.lineTo(-2, -18); c.closePath(); fill(c, '#d63031'); }
      if (L.ty === 'shirt') { c.beginPath(); c.moveTo(-10, -36); c.lineTo(0, -22); c.lineTo(10, -36); c.closePath(); fill(c, '#fff7e8'); ink(c, 1.8); }
    }
    // 머리
    for (const q of [-1, 1]) { oval(c, q * 25, hy + 3, 5, 6); fill(c, L.skin); ink(c, 2); }
    rr(c, -25, hy - 24, 50, 46, 22); fill(c, L.skin); ink(c);
    // 앞머리
    c.fillStyle = L.hc; c.beginPath();
    const cap = (pts) => { c.moveTo(-27, hy + 1); c.bezierCurveTo(-30, hy - 36, 30, hy - 36, 27, hy + 1); pts(); c.closePath(); c.fill(); ink(c); };
    if (L.hair === 'spike') { c.moveTo(-27, hy); c.lineTo(-31, hy - 14); c.lineTo(-22, hy - 17); c.lineTo(-22, hy - 31); c.lineTo(-9, hy - 24); c.lineTo(-2, hy - 37); c.lineTo(6, hy - 25); c.lineTo(20, hy - 32); c.lineTo(20, hy - 18); c.lineTo(31, hy - 14); c.lineTo(27, hy); c.lineTo(20, hy - 9); c.lineTo(10, hy - 6); c.lineTo(4, hy - 13); c.lineTo(-6, hy - 6); c.lineTo(-14, hy - 12); c.lineTo(-22, hy - 6); c.closePath(); c.fill(); ink(c); }
    else if (L.hair === 'curl') { for (const [a, b, r] of [[-22, -8, 9], [-19, -20, 10], [-7, -26, 11], [8, -26, 11], [20, -20, 10], [23, -8, 9]]) { oval(c, a, hy + b, r, r); fill(c, L.hc); ink(c); } rr(c, -20, hy - 25, 40, 15, 8); fill(c, L.hc); }
    else if (L.hair === 'cap') { c.beginPath(); c.moveTo(-26, hy - 7); c.bezierCurveTo(-27, hy - 36, 27, hy - 36, 26, hy - 7); c.closePath(); fill(c, L.top); ink(c); c.beginPath(); c.moveTo(-29, hy - 8); c.quadraticCurveTo(0, hy - 18, 29, hy - 8); c.quadraticCurveTo(0, hy - 2, -29, hy - 8); fill(c, '#fff'); ink(c); }
    else if (L.hair === 'gray') { c.moveTo(-27, hy); c.bezierCurveTo(-30, hy - 34, 24, hy - 38, 27, hy); c.lineTo(22, hy - 12); c.quadraticCurveTo(-2, hy - 10, -14, hy - 19); c.lineTo(-22, hy - 8); c.closePath(); c.fill(); ink(c); }
    else if (L.hair === 'bowl') cap(() => c.quadraticCurveTo(0, hy - 7, -27, hy + 1));
    else if (L.hair === 'long' || L.hair === 'bob') cap(() => { c.lineTo(21, hy - 5); c.quadraticCurveTo(2, hy - 6, -4, hy - 17); c.quadraticCurveTo(-10, hy - 7, -21, hy - 4); });
    else if (L.hair === 'pony' || L.hair === 'bun') cap(() => { c.quadraticCurveTo(20, hy - 14, 6, hy - 16); c.quadraticCurveTo(-14, hy - 14, -27, hy + 1); });
    else cap(() => { c.lineTo(20, hy - 8); c.lineTo(12, hy - 13); c.lineTo(6, hy - 5); c.lineTo(-3, hy - 13); c.lineTo(-10, hy - 5); c.lineTo(-18, hy - 12); });
    if (L.hair === 'band') { c.beginPath(); c.moveTo(-28, hy - 12); c.quadraticCurveTo(0, hy - 20, 28, hy - 12); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#ff4d5e'; c.lineWidth = 5; c.stroke(); }
    if (L.hair === 'twin') for (const q of [-1, 1]) { oval(c, q * 26, hy - 6, 4, 4); fill(c, '#ff5a7d'); ink(c, 1.6); }
    // 얼굴
    const ex = 10, ey = hy + 3, blink = (t * 0.7 + seed) % 3 < 0.09;
    const sm = mood === 'smirk';
    c.strokeStyle = INK; c.lineWidth = 2.8; c.lineCap = 'round';
    if (sm) { rr(c, -19, ey - 7, 16, 11, 4); fill(c, INK); rr(c, 3, ey - 7, 16, 11, 4); fill(c, INK); c.beginPath(); c.moveTo(-4, ey - 4); c.lineTo(4, ey - 4); c.stroke(); c.beginPath(); c.moveTo(-14, ey - 4); c.lineTo(-10, ey - 4); c.moveTo(8, ey - 4); c.lineTo(12, ey - 4); c.strokeStyle = '#8fd3ff'; c.lineWidth = 2; c.stroke(); }
    else if (mood > 0.85) { for (const q of [-1, 1]) { c.beginPath(); c.arc(q * ex, ey + 2, 4.6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
    else if (blink) { for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * ex - 4, ey); c.lineTo(q * ex + 4, ey); c.stroke(); } }
    else for (const q of [-1, 1]) { oval(c, q * ex, ey, 3.7, 4.9); fill(c, INK); oval(c, q * ex + 1.2, ey - 1.8, 1.4, 1.6); fill(c, '#fff'); }
    c.strokeStyle = INK; c.lineWidth = 2.6;
    if (!sm && mood < 0.35) { c.beginPath(); c.moveTo(-15, ey - 11); c.lineTo(-6, ey - 7); c.moveTo(15, ey - 11); c.lineTo(6, ey - 7); c.stroke(); }
    if (L.glasses && !sm) { for (const q of [-1, 1]) { oval(c, q * ex, ey, 8, 7.4); ink(c, 2); } c.beginPath(); c.moveTo(-2, ey); c.lineTo(2, ey); ink(c, 2); }
    const my = hy + 13;
    c.beginPath();
    if (sm) { c.moveTo(-3, my); c.quadraticCurveTo(5, my + 4, 9, my - 3); ink(c); }
    else if (eat) { oval(c, 0, my, 4 + Math.sin(t * 18) * 1.5, 3); fill(c, '#8e2430'); ink(c, 2); }
    else if (shy) { c.moveTo(-4, my); c.quadraticCurveTo(-2, my - 2, 0, my); c.quadraticCurveTo(2, my + 2, 4, my); ink(c); }
    else if (mood > 0.85) { c.moveTo(-8, my - 3); c.quadraticCurveTo(0, my - 1, 8, my - 3); c.quadraticCurveTo(5, my + 8, 0, my + 7); c.quadraticCurveTo(-5, my + 8, -8, my - 3); fill(c, '#a3202f'); ink(c, 2.2); }
    else if (mood > 0.5) { c.moveTo(-6, my - 1); c.quadraticCurveTo(0, my + 5, 6, my - 1); ink(c); }
    else if (mood > 0.3) { c.moveTo(-5, my + 1); c.lineTo(5, my + 1); ink(c); }
    else { c.moveTo(-6, my + 4); c.quadraticCurveTo(0, my - 3, 6, my + 4); ink(c); }
    c.globalAlpha = shy ? 0.75 : 0.4;
    for (const q of [-1, 1]) { oval(c, q * 17, ey + 8, 4.6, 3); fill(c, '#ff6f6f'); }
    c.globalAlpha = 1;
    if (!sm && mood < 0.2) { c.beginPath(); c.moveTo(24, hy - 24); c.lineTo(31, hy - 31); c.moveTo(20, hy - 28); c.lineTo(23, hy - 37); c.moveTo(29, hy - 19); c.lineTo(38, hy - 21); c.strokeStyle = '#e5342b'; c.lineWidth = 3; c.stroke(); }
    if (shy) { oval(c, -19, my + 3, 6, 5, 0.5); fill(c, L.skin); ink(c, 2); }
    if (tray) {
      rr(c, -29, -12, 58, 12, 4); fill(c, '#dfe8f2'); ink(c);
      if (tray.full) { oval(c, -14, -13, 9, 7); fill(c, tray.full[0]); ink(c, 2); oval(c, 10, -12, 10, 4); fill(c, tray.full[1]); ink(c, 2); c.beginPath(); c.moveTo(-29, -8); c.lineTo(29, -8); }
      for (const q of [-1, 1]) { oval(c, q * 28, -6, 6, 6); fill(c, L.skin); ink(c, 2); }
    }
    c.restore();
  }
  // 배식하는 두 사람의 뒷모습
  function server(c, x, y, s, col, o = {}) {
    const { t = 0, act = 0, seed = 0 } = o;
    c.save(); c.translate(x, y + Math.sin(t * 3 + seed) * 0.8); c.scale(s, s);
    // 팔과 국자
    c.save(); c.translate(17, -24); c.rotate(-0.25 + (act ? Math.sin(t * 16) * 0.28 : 0));
    c.beginPath(); c.moveTo(0, 6); c.lineTo(17, -14); c.strokeStyle = INK; c.lineWidth = 15; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 10; c.stroke();
    c.beginPath(); c.moveTo(18, -15); c.lineTo(24, -36); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#dbe5f0'; c.lineWidth = 2.6; c.stroke();
    oval(c, 25, -39, 8, 6, -0.3); fill(c, '#dbe5f0'); ink(c, 2); oval(c, 18, -15, 6, 6); fill(c, col); ink(c, 2);
    c.restore();
    c.beginPath(); c.moveTo(-14, -34); c.quadraticCurveTo(-28, -30, -30, 10); c.lineTo(30, 10); c.quadraticCurveTo(28, -30, 14, -34); c.closePath(); fill(c, '#fff'); ink(c);
    c.beginPath(); c.moveTo(-13, -33); c.lineTo(10, 10); c.moveTo(13, -33); c.lineTo(-10, 10); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
    oval(c, 0, -44, 21, 19); fill(c, o.hc || '#2b2130'); ink(c);
    c.beginPath(); c.moveTo(-22, -47); c.bezierCurveTo(-32, -74, 32, -74, 22, -47); c.closePath(); fill(c, '#fff'); ink(c);
    rr(c, -24, -53, 48, 10, 4); fill(c, col); ink(c);
    c.restore();
  }
  function bubble(c, text, x, y, o = {}) {
    const fs = o.fs || 14;
    c.save();
    c.font = `${fs}px 'Do Hyeon','Malgun Gothic',sans-serif`;
    const w = c.measureText(text).width + fs * 1.2, h = fs * 1.75;
    const bx = Math.max(o.min ?? -1e9, Math.min((o.max ?? 1e9) - w, x - w / 2));
    c.globalAlpha = o.a ?? 1;
    rr(c, bx, y - h - 7, w, h, h / 2.4); fill(c, o.bg || '#fff'); ink(c, 2.2);
    if (!o.flat) { c.beginPath(); c.moveTo(x - 5, y - 8.2); c.lineTo(x, y); c.lineTo(x + 5, y - 8.2); fill(c, o.bg || '#fff'); c.beginPath(); c.moveTo(x - 5, y - 7); c.lineTo(x, y); c.lineTo(x + 5, y - 7); ink(c, 2.2); }
    c.fillStyle = o.fg || INK; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, bx + w / 2, y - h / 2 - 6);
    c.restore();
  }
  return { FOOD, INK, TAU, ink, oval, rr, fill, piece, mound, moundTop, soup, pot, looks, person, server, bubble };
})();

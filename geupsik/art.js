// 급식실 그림. img/ 의 그림을 잘라 캔버스에 그린다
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

  // ---- 그림 파일 ---- 한 장에 모아 둔 것을 [x, y, 너비, 높이]로 잘라 쓴다. 다 받기 전에는 그리지 않는다
  const IMG = {};
  let left = 0, ready;
  const loaded = new Promise((r) => (ready = r));
  for (const n of ['kid0', 'kid1', 'kid2', 'kid3', 'adult', 'server', 'side', 'rice', 'pot', 'room']) {
    const i = (IMG[n] = new Image());
    left++;
    i.onload = i.onerror = () => --left || ready();
    i.src = `img/${n}.webp`;
  }
  const put = (c, n, [sx, sy, sw, sh], x, y, w, h) => IMG[n].naturalWidth && c.drawImage(IMG[n], sx, sy, sw, sh, x, y, w, h);
  const SIDE = { kimchi: [32, 52, 199, 165], egg: [288, 55, 195, 157], tomato: [569, 54, 142, 151], kkakdugi: [809, 52, 172, 162], sausage: [45, 286, 172, 200], mandarin: [299, 306, 173, 158], danmuji: [547, 317, 183, 142], donkatsu: [791, 307, 210, 161], yogurt: [76, 538, 109, 206], gangjeong: [295, 557, 180, 167], tteok: [561, 574, 158, 133], mandu: [796, 567, 200, 147], pudding: [47, 822, 168, 149] },
    RICE = { rice: [42, 83, 262, 203], grain: [381, 83, 262, 203], fried: [721, 83, 262, 203], black: [42, 417, 262, 203], miyeok: [379, 431, 266, 162], doenjang: [718, 431, 267, 163], corn: [39, 763, 267, 162], yukgae: [379, 763, 266, 162], kongnamul: [718, 763, 267, 162] };

  // 반찬 한 개. 긴 쪽이 32쯤
  function piece(c, k, x, y, s = 1, rot = 0) {
    const q = SIDE[k], f = (33 * s) / Math.sqrt(q[2] * q[3] * 1.15);
    c.save(); c.translate(x, y); c.rotate(rot);
    put(c, 'side', q, (-q[2] * f) / 2, (-q[3] * f) / 2, q[2] * f, q[3] * f);
    c.restore();
  }
  // 밥 더미. v 0~1, 아래 가운데가 (x, y)
  function mound(c, k, x, y, w, v) {
    if (v <= 0.01) return;
    const b = w * (0.42 + 0.1 * Math.min(1, v)), h = moundTop(w, v);
    put(c, 'rice', RICE[k], x - b, y - h, b * 2, h + w * 0.05);
  }
  const moundTop = (w, v) => w * (0.1 + 0.78 * v);
  // 국. v 0~1 이면 반에서 다 찬 크기까지 넓어진다
  function soup(c, k, x, y, a, b, v, t) {
    if (v <= 0.01) return;
    const s = 0.5 + 0.5 * Math.min(1, v), w = Math.sin(t * 5) * 0.6;
    put(c, 'rice', RICE[k], x - a * s, y - b * s - w, a * s * 2, b * s * 2 + w * 2);
  }
  // 통. 담긴 양 v 에 따라 비어 보인다
  const POT = [21, 93, 470, 362], TUB = [534, 107, 467, 336];
  function pot(c, k, w, h, v, t, st) {
    c.clearRect(0, 0, w, h);
    const R = st < 2 ? POT : TUB, up = st < 2 ? 40 : 34, f = Math.min((w * 0.96) / R[2], (h * 0.98) / (R[3] + up));
    c.save(); c.translate(w / 2 - (R[0] + R[2] / 2) * f, h - (R[1] + R[3] + 4) * f); c.scale(f, f); // 이제부터 원본 그림의 자리로 그린다
    const pic = () => put(c, 'pot', R, ...R);
    pic();
    if (v > 0) {
      c.save();
      if (st < 2) {
        // 안쪽 둥근 벽보다 아래로는 나가지 않게
        c.beginPath(); c.moveTo(0, -200); c.lineTo(520, -200); c.lineTo(431, 208); c.ellipse(256, 208, 175, 97, 0, 0, Math.PI); c.closePath(); c.clip();
        if (st === 0) put(c, 'rice', RICE[k], 90, 268 - 215 * (0.35 + v * 0.65), 332, 70 + 215 * (0.35 + v * 0.65));
        else { const y = 262 - v * 48, q = 0.86 + v * 0.13; put(c, 'rice', RICE[k], 256 - 172 * q, y - 88 * q, 344 * q, 176 * q); }
      } else {
        c.beginPath(); c.moveTo(500, -200); c.lineTo(1030, -200); c.lineTo(962, 196); c.lineTo(960, 206); c.lineTo(738, 326); c.lineTo(712, 326); c.lineTo(574, 230); c.lineTo(500, 180); c.closePath(); c.clip();
        const n = Math.max(1, Math.round(v * 9)), at = [];
        for (let i = 0; i < 9; i++) { const a = 0.2 + (i % 3) * 0.3, b = 0.2 + Math.floor(i / 3) * 0.3; at.push([572 + 228 * a + 152 * b, 222 - 100 * a + 108 * b, (i * 5) % 9]); }
        for (const [x, y, r] of at.filter((q) => q[2] < n).sort((p, q) => p[1] - q[1])) piece(c, k, x, y + (1 - v) * 30 - 6, 4.3, ((r % 3) - 1) * 0.2);
      }
      c.restore();
      if (st < 2) for (let i = 0; i < 3; i++) { // 김
        const q = (t * 0.45 + i / 3) % 1, x = 256 + (i - 1) * 90, y = 130 - q * 90;
        c.globalAlpha = 0.6 * (1 - q); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 22, x, y - 44); c.quadraticCurveTo(x - 18, y - 62, x, y - 80); c.strokeStyle = '#fff'; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
      }
    }
    c.restore();
  }

  // ---- 사람 ----
  // 학생 아홉: 가운데 x, 맨 위 y, 바지 색
  const KID = [[171, 0, '#2450a4'], [512, 0, '#e8781c'], [853, 0, '#f0c81e'], [171, 1, '#ef6f9f'], [512, 1, '#6f3aa0'], [853, 1, '#c92a2a'], [171, 2, '#2f93d6'], [512, 2, '#24325c'], [853, 2, '#e8e8ec']],
    KY = [[14, 341], [356, 683], [698, 1024]],
    ADULT = { pe: [193, '#c93030'], head: [448, '#2c3a5c'], home: [703, '#5a4a6a'], cut: [958, '#2a2a30'] },
    AY = [[24, 288], [308, 577], [600, 864]];
  const looks = (n, kind) => (ADULT[kind] ? { who: kind, s: kind === 'cut' ? 1.02 : 1.12 } : { kid: n % 9, s: kind === 'big' ? 1.1 : kind === 'small' ? 0.92 : 1 });
  // mood: 0 화남 … 1 행복. 식판을 들면 머리는 기분대로, 몸은 식판 든 그림을 쓴다
  function person(c, x, y, s, L, o = {}) {
    const { mood = 0.6, t = 0, seed = 0, tray, shy, walk } = o,
      bob = Math.sin(t * (walk ? 13 : 2.4) + seed) * (walk ? 2 : 0.7), kid = L.kid !== undefined, S = s * L.s;
    const face = shy && kid ? 3 : mood > 0.85 ? 1 : mood < 0.35 ? 2 : 0;
    c.save(); c.translate(x, y + 14 * s); c.scale(S, S);
    const pants = kid ? KID[L.kid][2] : ADULT[L.who][1];
    if (o.legs) for (const q of [-1, 1]) {
      const st = walk ? Math.max(0, Math.sin(t * 13 + seed + (q > 0 ? Math.PI : 0))) * 6 : 0;
      rr(c, q * 9 - 7.5, -8, 15, 24 - st, 3); fill(c, pants); ink(c, 1.8);
      rr(c, q * 9 - 8.5 + q * 1.5, 13 - st, 17, 9, 4); fill(c, '#fff'); ink(c, 1.8);
    }
    c.translate(0, bob); if (walk) c.rotate(Math.sin(t * 13 + seed) * 0.03);
    const f = kid ? 108 / 327 : 108 / 264;
    const cut = (sheet, x0, w, y0, y1, a, b) => put(c, sheet, [x0, y0 + a, w, b - a], (-w / 2) * f, (a - (y1 - y0)) * f, w * f, (b - a) * f);
    const draw = (m, a, b) => {
      if (kid) { const [cx, r] = KID[L.kid], [y0, y1] = KY[r]; cut('kid' + m, cx - 132, 264, y0, y1, a * (y1 - y0), b * (y1 - y0)); }
      else { const [y0, y1] = AY[Math.min(m, 2)]; cut('adult', ADULT[L.who][0] - 88, 176, y0, y1, a * (y1 - y0), b * (y1 - y0)); }
    };
    if (tray && face !== 1) { draw(1, 0.62, 1); draw(face, 0, 0.625); } else draw(face, 0, 1);
    if (face === 2 && !tray) { const k = 1 + Math.sin(t * 9) * 0.12; c.beginPath(); for (const [a, b, d, e] of [[25, -97, 32, -105], [20, -102, 22, -112], [29, -90, 38, -93]]) { c.moveTo(a, b); c.lineTo(a + (d - a) * k, b + (e - b) * k); } c.strokeStyle = '#e5342b'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke(); }
    c.restore();
  }
  // 배식하는 두 사람의 뒷모습. act 이면 국자로 푼다. 왼쪽 줄은 파랑, 오른쪽 줄은 주황
  function server(c, x, y, s, p, o = {}) {
    const { t = 0, act = 0, seed = 0 } = o, q = p ? 512 : 0, f = 0.235 * s;
    c.save(); c.translate(x, y + Math.sin(t * 3 + seed) * 0.8 + (act ? Math.sin(t * 22) * 1.6 : 0));
    if (act) put(c, 'server', [130 + q, 565, 322, 425], -150 * f, 0, 322 * f, 425 * f);
    else put(c, 'server', [130 + q, 48, 322, 466], -126 * f, 0, 322 * f, 466 * f);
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
  return { FOOD, INK, TAU, ink, oval, rr, fill, piece, mound, moundTop, put, IMG, loaded, soup, pot, looks, person, server, bubble };
})();

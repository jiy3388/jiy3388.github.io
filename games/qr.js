// 게임 주소를 QR 로 그린다(volley/qr.js 와 같은 코드). 53글자까지 담는 크기(3-L, 29칸) 하나만 만든다. 넘치면 null
(function (root) {
  'use strict';
  const N = 29,
    DATA = 55,
    EC = 15;
  function make(text) {
    const s = new TextEncoder().encode(text);
    if (s.length > 53) return null;
    // ---- 글자를 비트로 ----
    const bits = [];
    const put = (v, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1);
    };
    put(4, 4);
    put(s.length, 8);
    s.forEach((b) => put(b, 8));
    put(0, Math.min(4, DATA * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    for (let k = 0; bits.length < DATA * 8; k++) put(k % 2 ? 0x11 : 0xec, 8);
    const d = [];
    for (let i = 0; i < DATA; i++) d.push(parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
    // ---- 오류를 고치는 덧붙임 ----
    const exp = [],
      log = [];
    for (let i = 0, x = 1; i < 255; i++) {
      exp[i] = x;
      log[x] = i;
      x = x & 128 ? (x << 1) ^ 0x11d : x << 1;
    }
    const mul = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
    let g = [1];
    for (let i = 0; i < EC; i++) {
      const n = [...g, 0];
      g.forEach((c, j) => (n[j + 1] ^= mul(c, exp[i])));
      g = n;
    }
    const r = [...d, ...Array(EC).fill(0)];
    for (let i = 0; i < DATA; i++) {
      const c = r[i];
      if (c) g.forEach((q, j) => (r[i + j] ^= mul(q, c)));
    }
    const all = [...d, ...r.slice(DATA)].flatMap((b) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (b >> i) & 1));
    // ---- 칸 ----
    const M = Array.from({ length: N }, () => Array(N).fill(null)),
      set = (y, x, v) => {
        if (y >= 0 && x >= 0 && y < N && x < N) M[y][x] = v ? 1 : 0;
      };
    for (const [oy, ox] of [
      [0, 0],
      [0, N - 7],
      [N - 7, 0],
    ])
      for (let y = -1; y < 8; y++)
        for (let x = -1; x < 8; x++) {
          const q = Math.max(Math.abs(y - 3), Math.abs(x - 3));
          set(oy + y, ox + x, q !== 2 && q !== 4);
        }
    for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(22 + y, 22 + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    for (let i = 8; i < N - 8; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    // 오류 단계 L, 무늬 0
    let f = 1 << 13,
      e = f;
    for (let i = 14; i >= 10; i--) if ((e >> i) & 1) e ^= 0x537 << (i - 10);
    f = (f | e) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const v = (f >> i) & 1;
      if (i < 6) set(i, 8, v);
      else if (i < 8) set(i + 1, 8, v);
      else set(N - 15 + i, 8, v);
      if (i < 8) set(8, N - 1 - i, v);
      else if (i < 9) set(8, 7, v);
      else set(8, 14 - i, v);
    }
    set(N - 8, 8, 1);
    let k = 0;
    for (let x = N - 1, up = true; x > 0; x -= 2, up = !up) {
      if (x === 6) x--;
      for (let i = 0; i < N; i++) {
        const y = up ? N - 1 - i : i;
        for (const c of [x, x - 1]) if (M[y][c] === null) M[y][c] = (all[k++] || 0) ^ ((y + c) % 2 === 0 ? 1 : 0);
      }
    }
    return M;
  }
  // 흰 테두리까지 그린다
  function draw(canvas, text) {
    const M = make(text);
    if (!M) return false;
    const k = 8,
      g = canvas.getContext('2d');
    canvas.width = canvas.height = (N + 8) * k;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.width);
    g.fillStyle = '#000';
    M.forEach((r, y) => r.forEach((v, x) => v && g.fillRect((x + 4) * k, (y + 4) * k, k, k)));
    return true;
  }
  const api = { make, draw };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QR = api;
})(typeof window !== 'undefined' ? window : globalThis);

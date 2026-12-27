// 선수 모형과 동작. 도형을 이어 붙여 만들고, 관절 각도만 바꿔 움직인다. 모형의 앞은 +z
window.Player = (() => {
  'use strict';
  const T = THREE, mats = {}, mat = (c) => mats[c] = mats[c] || new T.MeshLambertMaterial({ color: c });
  const cap = (r, l) => new T.CapsuleGeometry(r, l, 4, 12), ball = (r, a = 18, b = 14) => new T.SphereGeometry(r, a, b);
  const LOOK = [
    { hair: '#2a1c18', skin: '#f3c9a8', style: 'pony', band: '#ffd21f' }, { hair: '#4a2c1d', skin: '#eebf9b', style: 'bob' },
    { hair: '#191a22', skin: '#f5d0b2', style: 'bun', band: '#ffffff' }, { hair: '#5b3420', skin: '#eab893', style: 'twin', band: '#ff7a59' },
  ];
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  function face(skin, hair) { // 구의 앞쪽(+z)은 그림의 1/4 자리
    return canvas(1024, 512, (g) => {
      g.fillStyle = skin; g.fillRect(0, 0, 1024, 512); const x = 256, y = 268;
      for (const s of [-1, 1]) {
        g.fillStyle = 'rgba(240,110,100,.28)'; g.beginPath(); g.ellipse(x + s * 92, y + 52, 30, 18, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + s * 56, y, 26, 31, 0, 0, 7); g.fill(); g.fillStyle = '#35211b'; g.beginPath(); g.ellipse(x + s * 53, y + 3, 19, 25, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + s * 53 + 7, y - 8, 7, 0, 7); g.fill(); g.strokeStyle = '#231512'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(x + s * 56, y + 8, 37, Math.PI * 1.17, Math.PI * 1.83); g.stroke();
        g.strokeStyle = hair; g.lineWidth = 9; g.beginPath(); g.moveTo(x + s * 32, y - 52); g.quadraticCurveTo(x + s * 58, y - 65, x + s * 84, y - 52); g.stroke();
      }
      g.strokeStyle = '#a4453c'; g.lineWidth = 8; g.beginPath(); g.arc(x, y + 48, 24, 0.35, Math.PI - 0.35); g.stroke();
    });
  }
  const shirt = (c, trim, num) => canvas(1024, 256, (g) => {
    g.fillStyle = c; g.fillRect(0, 0, 1024, 256); g.fillStyle = trim; g.fillRect(0, 0, 1024, 20); for (const x of [0, 512]) { g.fillRect(x - 26, 0, 52, 256); } g.fillRect(998, 0, 26, 256);
    g.font = '150px "Do Hyeon",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; for (const x of [256, 768]) g.fillText(num, x, 142);
  });
  const P = { // 어깨 sh [앞뒤, 벌림], 팔꿈치 el, 엉덩이 hp, 무릎 kn, 윗몸 to, 고개 hd. L, R 순서
    stand: { to: 0.04, sh: [[-0.1, 0.12], [-0.1, 0.12]], el: [-0.25, -0.25], hp: [0, 0], kn: [0.05, 0.05], hd: 0 },
    ready: { to: 0.42, sh: [[-0.75, 0.22], [-0.75, 0.22]], el: [-0.8, -0.8], hp: [-0.62, -0.62], kn: [0.95, 0.95], hd: -0.35 },
    bump: { to: 0.42, sh: [[-1.35, -0.3], [-1.35, -0.3]], el: [0, 0], hp: [-0.78, -0.78], kn: [1.2, 1.2], hd: -0.35 },
    bumpUp: { to: 0.15, sh: [[-1.75, -0.3], [-1.75, -0.3]], el: [0, 0], hp: [-0.25, -0.25], kn: [0.4, 0.4], hd: -0.4 },
    set: { to: 0.02, sh: [[-2.65, 0.3], [-2.65, 0.3]], el: [-1.1, -1.1], hp: [-0.35, -0.35], kn: [0.6, 0.6], hd: -0.6 },
    setUp: { to: -0.05, sh: [[-2.95, 0.12], [-2.95, 0.12]], el: [-0.15, -0.15], hp: [0, 0], kn: [0.05, 0.05], hd: -0.6 },
    wind: { to: -0.3, sh: [[-2.6, 0.15], [-3.5, 0.5]], el: [-0.2, -1.7], hp: [0.35, 0.2], kn: [1.2, 1.35], hd: -0.35 },
    smash: { to: 0.5, sh: [[-0.4, 0.3], [-1.5, 0.05]], el: [-0.9, -0.1], hp: [-0.35, -0.2], kn: [0.4, 0.5], hd: 0 },
    tip: { to: 0, sh: [[-1, 0.3], [-2.75, 0.05]], el: [-0.6, -0.1], hp: [0, 0], kn: [0.7, 0.8], hd: -0.3 },
    block: { to: 0.02, sh: [[-2.95, 0.1], [-2.95, 0.1]], el: [0, 0], hp: [0, 0], kn: [0.25, 0.25], hd: -0.25 },
    dive: { to: 0.1, sh: [[-2.8, -0.1], [-2.8, -0.1]], el: [0, 0], hp: [0.1, 0.15], kn: [0.35, 0.6], hd: -0.7 },
    hold: { to: 0.08, sh: [[-1.2, -0.05], [-0.4, 0.2]], el: [-0.35, -0.5], hp: [0, 0], kn: [0.06, 0.06], hd: 0 },
    cheer: { to: -0.08, sh: [[-2.9, 0.35], [-2.9, 0.35]], el: [-0.35, -0.35], hp: [0, 0], kn: [0.1, 0.1], hd: -0.3 },
    sad: { to: 0.35, sh: [[-0.15, 0.05], [-0.15, 0.05]], el: [-0.1, -0.1], hp: [-0.1, -0.1], kn: [0.2, 0.2], hd: 0.5 },
  };
  function make(id, num, color, trim) {
    const L = LOOK[id], skin = mat(L.skin), hair = mat(L.hair), white = mat('#ffffff'), pants = mat('#1c2530'), g = new T.Group(), body = new T.Group(); g.add(body);
    const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; }, joint = (p, x, y, z = 0) => { const j = new T.Group(); j.position.set(x, y, z); p.add(j); return j; };
    const hips = joint(body, 0, 0.8); add(hips, ball(0.165), pants, 0, 0.02).scale.set(1.08, 0.8, 0.85);
    const torso = joint(hips, 0, 0.05), jersey = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.155, 0], [0.15, 0.12], [0.175, 0.3], [0.165, 0.4], [0.1, 0.46], [0.06, 0.475]].map((a) => new T.Vector2(...a)), 24, 0), new T.MeshLambertMaterial({ map: shirt(color, trim, num) }));
    jersey.geometry.rotateY(-Math.PI / 2); jersey.scale.z = 0.76; torso.add(jersey); add(torso, cap(0.052, 0.06), skin, 0, 0.5);
    const head = joint(torso, 0, 0.54), skull = add(head, ball(0.185, 28, 20), new T.MeshLambertMaterial({ map: face(L.skin, L.hair) }), 0, 0.14); skull.scale.set(0.96, 1.04, 0.95);
    // 머리카락: 뒤통수를 덮는 껍질과 앞머리
    const shell = add(head, new T.SphereGeometry(0.203, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 0.155, -0.012); shell.rotation.x = -0.62;
    for (const [x, r] of [[-0.085, 0.5], [0.015, 0.05], [0.1, -0.5]]) { const f = add(head, ball(0.075, 12, 10), hair, x, 0.262, 0.125); f.scale.set(1, 0.62, 0.6); f.rotation.z = r; }
    for (const s of [-1, 1]) add(head, cap(0.022, 0.08), hair, s * 0.172, 0.12, 0.05);
    const tail = joint(head, 0, 0.24, -0.17), band = L.band && mat(L.band);
    if (L.style === 'pony') { add(tail, ball(0.045), band); const m = add(tail, cap(0.052, 0.22), hair, 0, -0.13, -0.05); m.rotation.x = 0.35; }
    if (L.style === 'bob') { const m = add(head, ball(0.19), hair, 0, 0.085, -0.045); m.scale.set(1.06, 0.86, 0.85); }
    if (L.style === 'bun') { add(tail, ball(0.085), hair, 0, 0.07, 0.02); add(tail, new T.TorusGeometry(0.055, 0.018, 8, 16), band, 0, 0.02, 0.03).rotation.x = 1; }
    if (L.style === 'twin') for (const s of [-1, 1]) { add(tail, ball(0.036), band, s * 0.16, -0.06, 0.06); add(tail, cap(0.045, 0.16), hair, s * 0.19, -0.17, 0.04).rotation.z = s * 0.25; }
    const A = [-1, 1].map((s) => { const sh = joint(torso, s * -0.185, 0.385), sl = add(sh, cap(0.062, 0.07), mat(color), 0, -0.045); add(sh, cap(0.043, 0.2), skin, 0, -0.14); const el = joint(sh, 0, -0.27); add(el, cap(0.038, 0.18), skin, 0, -0.12); add(el, ball(0.052, 12, 10), skin, 0, -0.26); sh.s = -s; return { sh, el }; }); // 0 왼팔, 1 오른팔
    const H = [-1, 1].map((s) => { const hp = joint(hips, s * -0.088, -0.02); add(hp, cap(0.085, 0.12), pants, 0, -0.08); add(hp, cap(0.066, 0.26), skin, 0, -0.2); const kn = joint(hp, 0, -0.38); add(kn, ball(0.078, 14, 10), white, 0, 0, 0.012); add(kn, cap(0.052, 0.22), skin, 0, -0.15); add(kn, cap(0.056, 0.1), white, 0, -0.25); const ft = add(kn, cap(0.052, 0.12), mat(trim), 0, -0.365, 0.045); ft.rotation.x = Math.PI / 2; return { hp, kn }; });
    const cur = { to: 0, hd: 0, a: [0, 0, 0, 0, 0, 0], l: [0, 0, 0, 0], roll: 0 }; let run = 0, sway = 0;
    return {
      g, color,
      // pose: 자세 이름, sp: 달리는 빠르기, fwd/side: 몸 기준 달리는 방향, tilt: 몸 날리기 0~1
      update(dt, pose, sp, fwd, side, air, tilt, quick, t) {
        const q = P[pose] || P.ready, k = 1 - Math.exp(-dt * (quick ? 26 : 13)), mv = Math.min(1, sp / 4), mix = (a, b) => a + (b - a) * k; run += dt * (5 + sp * 2.3);
        const a = air > 0.02 ? 0 : mv, sw = Math.sin(run) * a, arm = pose === 'ready' || pose === 'stand' || pose === 'hold' ? 0.7 : 0.1;
        const L6 = [q.sh[0][0] - sw * arm * fwd, q.sh[0][1], q.el[0], q.sh[1][0] + sw * arm * fwd, q.sh[1][1], q.el[1]]; for (let i = 0; i < 6; i++) cur.a[i] = mix(cur.a[i], L6[i]);
        const c2 = Math.cos(run) * a, L4 = [q.hp[0] * (1 - a * 0.4) + sw * 0.75 * (fwd || 0.4), q.kn[0] * (1 - a * 0.3) + Math.max(0, c2) * 0.9, q.hp[1] * (1 - a * 0.4) - sw * 0.75 * (fwd || 0.4), q.kn[1] * (1 - a * 0.3) + Math.max(0, -c2) * 0.9]; for (let i = 0; i < 4; i++) cur.l[i] = mix(cur.l[i], L4[i]);
        cur.to = mix(cur.to, q.to + a * 0.12 * fwd); cur.hd = mix(cur.hd, q.hd); cur.roll = mix(cur.roll, -side * a * 0.1);
        const breathe = pose === 'ready' ? Math.sin(t * 5 + id * 2) * 0.03 : 0; torso.rotation.set(cur.to + breathe, 0, cur.roll); head.rotation.x = cur.hd;
        A.forEach((o, i) => { o.sh.rotation.set(cur.a[i * 3], 0, cur.a[i * 3 + 1] * o.sh.s); o.el.rotation.x = cur.a[i * 3 + 2]; }); H.forEach((o, i) => { o.hp.rotation.set(cur.l[i * 2], 0, 0.07 * (i ? -1 : 1)); o.kn.rotation.x = cur.l[i * 2 + 1]; });
        const leg = (h, n) => 0.38 * Math.cos(h) + 0.42 * Math.cos(h + n), ht = Math.max(leg(cur.l[0], cur.l[1]), leg(cur.l[2], cur.l[3])) + 0.02; hips.position.y = air > 0.02 ? mix(hips.position.y, 0.8) : ht;
        body.rotation.x = tilt * 1.35; body.position.y = tilt * 0.12; body.position.z = -tilt * 0.35; sway += (sp * 0.09 + air * 0.3 - sway) * k; tail.rotation.x = 0.15 + sway + Math.sin(run * 2) * a * 0.14;
      },
    };
  }
  return { make, canvas };
})();

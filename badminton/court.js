// 경기장: 가을 햇살이 드는 학교 체육관. 창밖 은행나무, 무대, 만국기, 바닥까지 그림 파일 없이 그 자리에서 그린다
const Court = (() => {
  'use strict';
  const T = THREE,
    PI = Math.PI,
    { W, WS, L, S: SL, LD } = BM;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mix = (a, b, t) => a + (b - a) * t;
  const RX = 10.4, // 체육관 크기
    ZB = -14.6,
    ZF = 15,
    H = 8.6;

  // 시간대: 오후, 저녁(결승)
  const TIME = {
    day: { tint: [1, 1, 1], sun: [0.62, 0.74, 0.42], beam: 1, sky: ['#5fb4ee', '#cfeaf6'], leaf: ['#d98a12', '#f7b51c', '#ffd84a', '#fff0a0'], lamp: 0.55 },
    dusk: { tint: [0.84, 0.8, 0.98], sun: [0.3, 0.88, 0.42], beam: 0, sky: ['#262a63', '#d8728c'], leaf: ['#5a3a50', '#8d5648', '#c07c3e', '#e0a050'], lamp: 1 },
  };

  // 바닥 그림. 1미터 = S 점
  function floor(R, small) {
    seed = 5;
    const S = small ? 64 : 84,
      w = Math.round(RX * 2 * S),
      h = Math.round((ZF - ZB) * S);
    const t = Player.canvas(w, h, (g) => {
      const X = (x) => (x + RX) * S,
        Z = (z) => (z - ZB) * S,
        box = (c, x0, z0, x1, z1) => {
          g.fillStyle = c;
          g.fillRect(X(x0), Z(z0), (x1 - x0) * S, (z1 - z0) * S);
        };
      // 단풍나무 마루: 좁고 긴 널
      box('#dca45f', -RX, ZB, RX, ZF);
      const pw = 0.115;
      for (let i = 0; i * pw < RX * 2; i++) {
        let z = ZB - rnd() * 2;
        while (z < ZF) {
          const l = 1.1 + rnd() * 1.6,
            k = rnd();
          g.fillStyle = k < 0.33 ? `rgba(120,62,14,${0.05 + rnd() * 0.12})` : `rgba(255,226,166,${rnd() * 0.24})`;
          g.fillRect(X(i * pw - RX), Z(z), pw * S, l * S);
          g.fillStyle = 'rgba(92,46,10,.38)';
          g.fillRect(X(i * pw - RX), Z(z), pw * S, 1.4);
          z += l;
        }
        g.fillStyle = 'rgba(92,46,10,.24)';
        g.fillRect(X(i * pw - RX), 0, 1.2, h);
      }
      // 오래된 농구 코트 선
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 0.05 * S;
      g.strokeRect(X(-8.4), Z(-12.4), 16.8 * S, 25.6 * S);
      g.strokeStyle = 'rgba(214,72,40,.55)';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(X(0), Z(s < 0 ? -12.4 : 13.2), 6.4 * S, s < 0 ? 0 : PI, s < 0 ? PI : 2 * PI);
        g.stroke();
      }
      // 배드민턴 매트
      const mx = W + 1.25,
        mz = L + 1.7;
      g.fillStyle = 'rgba(50,20,0,.35)';
      g.fillRect(X(-mx) - 3, Z(-mz) - 2, mx * 2 * S + 8, mz * 2 * S + 9);
      box('#0c7a66', -mx, -mz, mx, mz);
      box('#12967b', -W, -L, W, L);
      for (let i = 0; i < 17000; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,30,30,.06)';
        g.fillRect(X((rnd() * 2 - 1) * mx), Z((rnd() * 2 - 1) * mz), 1 + rnd() * 2.4, 1 + rnd() * 2.4);
      }
      g.fillStyle = 'rgba(0,30,30,.2)';
      for (const x of [-1.45, 1.45]) g.fillRect(X(x), Z(-mz), 1.4, mz * 2 * S); // 매트 이음매
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,.62)';
      g.font = `${0.62 * S}px "Black Han Sans",sans-serif`;
      for (const s of [1, -1]) {
        g.save();
        g.translate(X(0), Z(s * (L + 0.95)));
        if (s < 0) g.rotate(PI);
        g.fillText('배 드 민 턴  한 판', 0, 0);
        g.restore();
      }
      const q = 0.045,
        ln = (x0, z0, x1, z1) => box('#ffffff', x0, z0, x1, z1);
      for (const s of [-1, 1]) {
        const a = (v) => (s > 0 ? v : -v);
        const hz = (z) => ln(-W, Math.min(a(z), a(z - q)), W, Math.max(a(z), a(z - q)));
        hz(L);
        hz(LD);
        ln(-W, Math.min(a(SL), a(SL + q)), W, Math.max(a(SL), a(SL + q)));
        for (const x of [W, WS]) ln(Math.min(a(x), a(x - q)), -L, Math.max(a(x), a(x - q)), L);
        ln(-q / 2, Math.min(a(SL), a(L)), q / 2, Math.max(a(SL), a(L)));
      }
      const v = g.createRadialGradient(X(0), Z(0), 5 * S, X(0), Z(0), 16 * S);
      v.addColorStop(0, 'rgba(60,24,0,0)');
      v.addColorStop(1, 'rgba(60,24,0,.38)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    return t;
  }

  // 옆 벽: 아래는 보호 매트, 위는 창과 은행나무
  const WN = 6; // 창 개수
  function side(t) {
    seed = 31;
    const w = 2048,
      h = 600,
      y = (m) => h - (m / H) * h;
    return Player.canvas(w, h, (g) => {
      const wall = g.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#d8c4a2');
      wall.addColorStop(1, '#f3e4c8');
      g.fillStyle = wall;
      g.fillRect(0, 0, w, h);
      // 벽돌 결
      g.fillStyle = 'rgba(140,96,50,.09)';
      for (let j = 0; j < 46; j++) for (let i = 0; i < 60; i++) if (rnd() < 0.5) g.fillRect(i * 36 + (j % 2) * 18, j * 13, 34, 11);
      const cw = w / WN;
      for (let i = 0; i < WN; i++) {
        const x0 = i * cw + 34,
          ww = cw - 68,
          y0 = y(7.5),
          hh = y(3.5) - y0;
        g.fillStyle = '#8a6a45';
        g.fillRect(x0 - 12, y0 - 12, ww + 24, hh + 30);
        g.save();
        g.beginPath();
        g.rect(x0, y0, ww, hh);
        g.clip();
        const s = g.createLinearGradient(0, y0, 0, y0 + hh);
        s.addColorStop(0, t.sky[0]);
        s.addColorStop(1, t.sky[1]);
        g.fillStyle = s;
        g.fillRect(x0, y0, ww, hh);
        // 은행나무: 줄기 위에 노란 잎 뭉치를 어두운 것부터 겹친다
        const cx = x0 + ww * (0.3 + rnd() * 0.4);
        g.strokeStyle = '#5b4030';
        g.lineCap = 'round';
        for (const [dx, lw] of [
          [0, 17],
          [-55, 9],
          [60, 9],
        ]) {
          g.lineWidth = lw;
          g.beginPath();
          g.moveTo(cx, y0 + hh + 10);
          g.quadraticCurveTo(cx, y0 + hh * 0.6, cx + dx, y0 + hh * 0.2);
          g.stroke();
        }
        for (let k = 0; k < 4; k++)
          for (let n = 0; n < 150; n++) {
            const a = rnd() * 7,
              d = Math.sqrt(rnd());
            g.fillStyle = t.leaf[k];
            g.globalAlpha = 0.9;
            g.beginPath();
            g.ellipse(cx + Math.cos(a) * d * ww * 0.56 - k * 5, y0 + hh * 0.36 + Math.sin(a) * d * hh * 0.46 - k * 9, 5 + rnd() * 9, 4 + rnd() * 6, a, 0, 7);
            g.fill();
          }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(255,255,255,.16)';
        g.beginPath();
        g.moveTo(x0 + ww * 0.1, y0 + hh);
        g.lineTo(x0 + ww * 0.42, y0);
        g.lineTo(x0 + ww * 0.6, y0);
        g.lineTo(x0 + ww * 0.28, y0 + hh);
        g.fill();
        g.restore();
        g.fillStyle = '#fbf6ea';
        for (const k of [0, 1 / 3, 2 / 3, 1]) g.fillRect(x0 + k * ww - 4, y0, 8, hh);
        for (const k of [0, 0.36, 1]) g.fillRect(x0, y0 + k * hh - 4, ww, 8);
        g.fillStyle = '#c9a877';
        g.fillRect(x0 - 16, y0 + hh + 4, ww + 32, 12);
      }
      // 보호 매트
      for (let i = 0; i < 24; i++) {
        const x = (i * w) / 24,
          k = i % 2;
        g.fillStyle = k ? '#1c6b8c' : '#175a78';
        g.fillRect(x, y(2.1), w / 24 - 2, h);
        g.fillStyle = 'rgba(255,255,255,.12)';
        g.fillRect(x + 4, y(2.1) + 4, 5, h);
      }
      g.fillStyle = '#ffd84a';
      g.fillRect(0, y(2.1) - 5, w, 7);
      const sh = g.createLinearGradient(0, y(0.9), 0, h);
      sh.addColorStop(0, 'rgba(0,20,40,0)');
      sh.addColorStop(1, 'rgba(0,20,40,.42)');
      g.fillStyle = sh;
      g.fillRect(0, y(0.9), w, h);
    });
  }

  // 뒷벽: 무대와 막
  function stage() {
    seed = 3;
    const S = 96,
      w = Math.round(RX * 2 * S),
      h = Math.round(H * S);
    return Player.canvas(w, h, (g) => {
      const X = (x) => (x + RX) * S,
        Y = (y) => h - y * S,
        box = (c, x0, y0, x1, y1) => {
          g.fillStyle = c;
          g.fillRect(X(x0), Y(y1), (x1 - x0) * S, (y1 - y0) * S);
        };
      const wall = g.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#dcc8a6');
      wall.addColorStop(1, '#f5e7cc');
      g.fillStyle = wall;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(140,96,50,.08)';
      for (let j = 0; j < 60; j++) for (let i = 0; i < 70; i++) if (rnd() < 0.5) g.fillRect(i * 30 + (j % 2) * 15, j * 14, 28, 12);
      box('#9c6b3c', -6.6, 0, 6.6, 6.55);
      box('#c08a50', -6.45, 0, 6.45, 6.4);
      // 막: 주름마다 밝기가 다르다
      const n = 58;
      for (let i = 0; i < n; i++) {
        const x0 = -6.2 + (i * 12.4) / n,
          s = g.createLinearGradient(X(x0), 0, X(x0 + 12.4 / n), 0),
          k = 0.85 + rnd() * 0.25,
          c = (r, gr, b) => `rgb(${(r * k) | 0},${(gr * k) | 0},${(b * k) | 0})`;
        s.addColorStop(0, c(98, 14, 34));
        s.addColorStop(0.45, c(206, 44, 62));
        s.addColorStop(0.62, c(178, 32, 52));
        s.addColorStop(1, c(92, 12, 32));
        g.fillStyle = s;
        g.fillRect(X(x0), Y(6.2), (12.4 / n) * S + 1, 5.2 * S);
      }
      for (let i = 0; i < 9; i++) {
        const x = X(-6.2 + (i * 12.4) / 9),
          ww = (12.4 / 9) * S;
        const s = g.createLinearGradient(0, Y(6.2), 0, Y(5));
        s.addColorStop(0, '#8c1530');
        s.addColorStop(1, '#d8384c');
        g.fillStyle = s;
        g.beginPath();
        g.moveTo(x, Y(6.2));
        g.lineTo(x + ww, Y(6.2));
        g.lineTo(x + ww, Y(5.55));
        g.quadraticCurveTo(x + ww / 2, Y(4.75), x, Y(5.55));
        g.fill();
        g.strokeStyle = '#ffc93c';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(x + ww, Y(5.55));
        g.quadraticCurveTo(x + ww / 2, Y(4.75), x, Y(5.55));
        g.stroke();
      }
      // 양옆: 문과 시계
      for (const s of [-1, 1]) {
        const c = s * 8.5;
        box('#6b4a2e', c - 0.85, 0, c + 0.85, 2.5);
        box('#a8764a', c - 0.76, 0, c - 0.03, 2.4);
        box('#a8764a', c + 0.03, 0, c + 0.76, 2.4);
        for (const q of [-0.4, 0.4]) box('#cfe9f2', c + q - 0.18, 1.45, c + q + 0.18, 2.15);
      }
      g.save();
      g.translate(X(8.5), Y(4.4));
      g.fillStyle = '#6b4a2e';
      g.beginPath();
      g.arc(0, 0, 58, 0, 7);
      g.fill();
      g.fillStyle = '#fffdf4';
      g.beginPath();
      g.arc(0, 0, 50, 0, 7);
      g.fill();
      g.strokeStyle = '#2b3350';
      g.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        g.lineWidth = i % 3 ? 3 : 6;
        g.beginPath();
        g.moveTo(0, -44);
        g.lineTo(0, -36);
        g.stroke();
        g.rotate(PI / 6);
      }
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(-20, -12);
      g.lineTo(0, 0);
      g.lineTo(18, -28);
      g.stroke();
      g.restore();
    });
  }

  function build(scene, R, small) {
    const U = { t: { value: 0 }, tint: { value: new T.Vector3(1, 1, 1) } };
    const flat = (w, d, m, x, z, y) => {
      const o = new T.Mesh(new T.PlaneGeometry(w, d), m);
      o.rotation.x = -PI / 2;
      o.position.set(x, y, z);
      scene.add(o);
      return o;
    };
    // 모든 배경은 빛 계산 없이 색에 시간대 색만 곱한다
    const mats = [],
      basic = (o) => {
        const m = new T.MeshBasicMaterial(o);
        m.own = m.color.clone();
        mats.push(m);
        return m;
      },
      box = (w, h, d, c, x, y, z, cast = true) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, d), typeof c === 'string' ? basic({ color: c }) : c);
        o.position.set(x, y, z);
        o.castShadow = cast;
        scene.add(o);
        return o;
      };
    const LZ = ZF - ZB,
      MZ = (ZF + ZB) / 2;
    const slab = flat(RX * 2, LZ, basic({ map: floor(R, small) }), 0, MZ, 0);
    slab.renderOrder = -7;
    const sh = flat(RX * 2, LZ, new T.ShadowMaterial({ color: '#06262e', opacity: 0.4, depthWrite: false }), 0, MZ, 0.006);
    sh.receiveShadow = true;
    sh.renderOrder = -5;

    // 벽
    const sideM = [basic({})];
    for (const s of [-1, 1]) {
      const o = new T.Mesh(new T.PlaneGeometry(LZ, H), sideM[0]);
      o.position.set(s * RX, H / 2, MZ);
      o.rotation.y = (-s * PI) / 2;
      scene.add(o);
    }
    const back = new T.Mesh(new T.PlaneGeometry(RX * 2, H), basic({ map: stage() }));
    back.position.set(0, H / 2, ZB);
    scene.add(back);
    const front = new T.Mesh(new T.PlaneGeometry(RX * 2, H), basic({ color: '#e6d3b0' }));
    front.position.set(0, H / 2, ZF);
    front.rotation.y = PI;
    scene.add(front);
    // 무대 앞턱
    box(12.9, 1.02, 1.5, '#b98247', 0, 0.51, ZB + 0.75, false);
    box(13, 0.07, 1.56, '#e3b06e', 0, 1.05, ZB + 0.76, false);
    for (let i = -5; i <= 5; i++) box(0.05, 0.98, 0.02, '#94622f', i * 1.17, 0.5, ZB + 1.51, false);

    // 천장, 트러스, 조명
    {
      const c = flat(RX * 2, LZ, basic({ color: '#a98d66', side: T.DoubleSide }), 0, MZ, H);
      c.material.side = T.DoubleSide;
      const steel = basic({ color: '#f1ead9' }),
        dk = basic({ color: '#cbbfa4' });
      for (let z = ZB + 2; z < ZF; z += 4.1) {
        box(RX * 2, 0.14, 0.16, steel, 0, H - 0.95, z, false);
        box(RX * 2, 0.12, 0.14, dk, 0, H - 0.15, z, false);
        for (let i = 0; i < 14; i++) {
          const o = box(0.07, 1.12, 0.07, dk, -RX + 0.75 + i * 1.5, H - 0.55, z, false);
          o.rotation.z = i % 2 ? 0.75 : -0.75;
        }
      }
    }
    const lamp = new T.MeshBasicMaterial({ color: '#fff6dc' }),
      glowT = Player.canvas(64, 64, (g) => {
        const r = g.createRadialGradient(32, 32, 1, 32, 32, 32);
        r.addColorStop(0, 'rgba(255,238,190,.85)');
        r.addColorStop(0.25, 'rgba(255,226,160,.28)');
        r.addColorStop(1, 'rgba(255,214,130,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 64, 64);
      }),
      glowM = new T.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    for (const x of [-6.4, 0, 6.4])
      for (const z of [-10.4, -4.2, 2, 8.2]) {
        box(1.5, 0.1, 0.5, lamp, x, H - 1.35, z, false);
        const s = new T.Sprite(glowM);
        s.position.set(x, H - 1.42, z);
        s.scale.set(4, 2.4, 1);
        scene.add(s);
      }

    // 만국기처럼 매단 삼각 깃발
    {
      const n = 5,
        k = 34,
        geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0], 3));
      const m = new T.InstancedMesh(geo, basic({ side: T.DoubleSide }), n * k),
        o = new T.Object3D(),
        c = new T.Color(),
        cs = ['#ff5b57', '#ffd84a', '#ffffff', '#2f86e0', '#ff9d3c', '#19a98b'],
        rope = [];
      for (let j = 0; j < n; j++) {
        const z0 = -12.9 + j * 2.9,
          z1 = z0 + (j % 2 ? 1.6 : -1.2);
        for (let i = 0; i < k; i++) {
          const u = (i + 0.5) / k,
            y = 6.9 - Math.sin(u * PI) * (1 + (j % 2) * 0.25);
          o.position.set(mix(-RX, RX, u), y, mix(z0, z1, u));
          o.rotation.set((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.4, -Math.cos(u * PI) * 0.16);
          o.updateMatrix();
          m.setMatrixAt(j * k + i, o.matrix);
          m.setColorAt(j * k + i, c.set(cs[(i + j) % cs.length]).convertSRGBToLinear());
          rope.push(...o.position.toArray());
          if (i && i < k - 1) rope.push(...o.position.toArray());
        }
      }
      m.frustumCulled = false;
      scene.add(m);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(rope, 3));
      scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#fff8e6' })));
    }

    // 현수막
    const sign = (s, bg, fg, w, x, y, z, ry, h = 1) => {
      const o = new T.Mesh(
        new T.PlaneGeometry(w, h),
        basic({
          map: Player.canvas((w * 150) | 0, (h * 150) | 0, (g) => {
            const X = w * 150,
              Y = h * 150;
            g.fillStyle = bg;
            g.fillRect(0, 0, X, Y);
            g.fillStyle = fg;
            g.globalAlpha = 0.13;
            for (let i = -2; i < w * 2; i += 2) {
              g.beginPath();
              g.moveTo(i * 75, Y);
              g.lineTo(i * 75 + 75, Y);
              g.lineTo(i * 75 + 75 + Y * 0.6, 0);
              g.lineTo(i * 75 + Y * 0.6, 0);
              g.fill();
            }
            g.globalAlpha = 1;
            g.font = `${Y * 0.62}px "Black Han Sans",sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(s, X / 2, Y * 0.54, X - 50);
          }),
        }),
      );
      o.position.set(x, y, z);
      o.rotation.y = ry;
      scene.add(o);
    };
    sign('우리들의 배드민턴 한판', '#ffd84a', '#1d2754', 8.4, 0, 3.85, ZB + 0.12, 0, 1.25);
    sign('짝수는 오른쪽, 홀수는 왼쪽', '#1c6b8c', '#ffffff', 5, -RX + 0.05, 2.75, -7.4, PI / 2, 0.8);
    sign('선에 닿으면 인!', '#ff5b57', '#ffffff', 4, -RX + 0.05, 2.75, -1.4, PI / 2, 0.8);
    sign('내 공은 크게 “마이!”', '#ffffff', '#12866e', 4.6, RX - 0.05, 2.75, -7.4, -PI / 2, 0.8);
    sign('끝나면 악수', '#ff9d3c', '#1d2754', 3.4, RX - 0.05, 2.75, -1.4, -PI / 2, 0.8);

    // 창으로 드는 햇살: 비스듬한 빛기둥과 바닥에 비친 창
    const beams = new T.Group();
    {
      const bm = (alpha, tex) => new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, opacity: alpha, fog: false }),
        ray = Player.canvas(128, 256, (g) => {
          const a = g.createLinearGradient(0, 0, 0, 256);
          a.addColorStop(0, 'rgba(255,222,150,.62)');
          a.addColorStop(1, 'rgba(255,206,120,0)');
          g.fillStyle = a;
          g.fillRect(0, 0, 128, 256);
          g.globalCompositeOperation = 'destination-in';
          const b = g.createLinearGradient(0, 0, 128, 0);
          b.addColorStop(0, 'rgba(0,0,0,0)');
          b.addColorStop(0.25, '#000');
          b.addColorStop(0.75, '#000');
          b.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = b;
          g.fillRect(0, 0, 128, 256);
        }),
        pane = Player.canvas(256, 256, (g) => {
          g.filter = 'blur(5px)';
          g.fillStyle = 'rgba(255,214,130,.9)';
          for (let i = 0; i < 3; i++)
            for (const [y, h] of [
              [16, 72],
              [98, 140],
            ])
              g.fillRect(18 + i * 76, y, 66, h);
          g.filter = 'none';
          g.globalCompositeOperation = 'destination-out';
          seed = 8;
          for (let i = 0; i < 90; i++) {
            g.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.35})`;
            g.beginPath();
            g.ellipse(rnd() * 256, rnd() * 256, 6 + rnd() * 15, 5 + rnd() * 9, rnd() * 7, 0, 7);
            g.fill();
          }
        }),
        quad = (p, m, o) => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3));
          g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
          g.setIndex([0, 1, 2, 0, 2, 3]);
          const q = new T.Mesh(g, m);
          q.renderOrder = o;
          beams.add(q);
        };
      const rm = bm(0.3, ray),
        pm = bm(0.3, pane),
        cw = LZ / WN;
      for (let i = 0; i < WN; i++) {
        const z0 = ZB + i * cw + 0.5,
          z1 = z0 + cw - 1,
          k = 0.93, // 빛이 1미터 내려올 때 안으로 드는 거리
          dz = -0.5,
          at = (y0, y, z) => [RX - (y0 - y) * k - 0.02, y, z + (y0 - y) * dz];
        quad([at(7.4, 7.4, z0), at(7.4, 7.4, z1), at(7.4, 0.3, z1), at(7.4, 0.3, z0)], rm, 6);
        quad([at(5.4, 5.4, z0), at(5.4, 5.4, z1), at(5.4, 0.3, z1), at(5.4, 0.3, z0)], rm, 6);
        quad([at(7.5, 0.02, z0), at(7.5, 0.02, z1), at(3.5, 0.02, z1), at(3.5, 0.02, z0)], pm, -6);
      }
      scene.add(beams);
    }

    // 햇살 속에 떠다니는 먼지
    const dust = { value: 1 };
    {
      const n = small ? 90 : 170,
        a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set([rnd() * 18 - 9, rnd() * 6, rnd() * 24 - 14, rnd()], i * 4);
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('at', new T.InstancedBufferAttribute(a, 4));
      g.instanceCount = n;
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          uniforms: { ...U, on: dust },
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          vertexShader: `attribute vec4 at;uniform float t;varying vec2 V;varying float D;void main(){V=position.xy;float s=at.w*6.28;vec3 p=at.xyz;p.y=mod(p.y+t*(.03+at.w*.05),6.);p.x+=sin(t*.2+s)*.6;p.z+=cos(t*.16+s*2.)*.6;D=.35+.65*pow(.5+.5*sin(t*(.5+at.w)+s),3.);vec4 q=viewMatrix*vec4(p,1.);q.xy+=position.xy*(.012+at.w*.018);gl_Position=projectionMatrix*q;}`,
          fragmentShader: 'uniform float on;varying vec2 V;varying float D;void main(){gl_FragColor=vec4(vec3(1.,.86,.55)*smoothstep(1.,.0,length(V))*D*on,1.);}',
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 7;
      scene.add(m);
    }

    // 네트: 위 76센티미터만 그물이고 아래는 뚫려 있다. 가운데가 조금 처진다
    const netU = { hit: { value: new T.Vector3(0, 0, 0) } };
    {
      const top = (x) => BM.netH(x),
        strip = (y0, y1, m) => {
          const g = new T.PlaneGeometry(W * 2, 1, 40, 6),
            p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i);
            p.setY(i, mix(y0(x), y1(x), p.getY(i) + 0.5));
          }
          const o = new T.Mesh(g, m);
          scene.add(o);
          return o;
        };
      const t = Player.canvas(64, 64, (g) => {
        g.strokeStyle = 'rgba(44,20,12,.95)';
        g.lineWidth = 10;
        g.strokeRect(0, 0, 64, 64);
      });
      t.wrapS = t.wrapT = T.RepeatWrapping;
      const V =
          'uniform vec3 hit;varying vec2 V;void main(){V=uv;vec3 p=position;p.z+=hit.z*exp(-pow((p.x-hit.x)*1.2,2.))*(.35+.65*sin(uv.y*3.1416));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        net = strip(
          (x) => top(x) - 0.76,
          (x) => top(x) - 0.072,
          new T.ShaderMaterial({
            uniforms: { ...netU, map: { value: t } },
            transparent: true,
            side: T.DoubleSide,
            depthWrite: false,
            vertexShader: V,
            fragmentShader: 'uniform sampler2D map;varying vec2 V;void main(){vec4 c=texture2D(map,V*vec2(150.,19.));gl_FragColor=vec4(.13,.06,.05,max(c.a*.85,.12));}',
          }),
        );
      net.renderOrder = 3;
      const tape = strip(
        (x) => top(x) - 0.075,
        top,
        new T.ShaderMaterial({
          uniforms: netU,
          side: T.DoubleSide,
          vertexShader: V,
          fragmentShader: 'varying vec2 V;void main(){gl_FragColor=vec4(pow(vec3(1.)*(.8+.2*V.y),vec3(1./2.2)),1.);}',
        }),
      );
      tape.renderOrder = 4;
      tape.castShadow = true;
      for (const s of [-1, 1]) {
        const x = s * (W + 0.03),
          add = (g, c, y, z = 0) => {
            const o = new T.Mesh(g, basic({ color: c }));
            o.position.set(x, y, z);
            o.castShadow = true;
            scene.add(o);
          };
        add(new T.CylinderGeometry(0.034, 0.034, 1.56, 14), '#ffd84a', 0.78);
        add(new T.SphereGeometry(0.045, 14, 10), '#1d2754', 1.57);
        add(new T.BoxGeometry(0.34, 0.14, 0.66), '#1d2754', 0.07);
        add(new T.CylinderGeometry(0.055, 0.055, 0.12, 14), '#1d2754', 0.8);
      }
    }

    // 벤치, 물병, 셔틀콕 통, 점수판
    for (const s of [-1, 1])
      for (const z of [-4.4, 4.4]) {
        const x = s * 6.1;
        for (const i of [-0.16, 0, 0.16]) box(0.13, 0.05, 2.3, '#e8a860', x + i, 0.46, z);
        for (const q of [-0.9, 0.9]) box(0.42, 0.44, 0.07, '#39424a', x, 0.22, z + q);
        for (const [q, c, h] of [
          [-0.7, '#59c8ff', 0.2],
          [-0.5, '#ff8fb4', 0.2],
          [0.45, '#ffffff', 0.34],
          [0.58, '#ff5b57', 0.34],
        ]) {
          const o = new T.Mesh(new T.CylinderGeometry(0.04, 0.042, h, 12), basic({ color: c }));
          o.position.set(x, 0.49 + h / 2, z + q);
          o.castShadow = true;
          scene.add(o);
        }
      }

    // 응원단: 선수 모형을 찍어 종이 인형처럼 세운다
    const makeCrowd = () => {
      const N = small ? 5 : 8,
        cw = 160,
        ch = 320,
        rt = new T.WebGLRenderTarget(cw * N, ch * 3, { minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, samples: 4 }),
        S = new T.Scene(),
        c = new T.PerspectiveCamera(17, 0.5, 1, 20);
      c.position.set(0, 1.45, 7.9);
      c.lookAt(0, 1.13, 0);
      const bake = () => {
        const cc = R.getClearColor(new T.Color()),
          ca = R.getClearAlpha();
        R.setClearColor('#2a1a18', 0);
        rt.scissorTest = true;
        const kit = [
          ['#ffffff', '#ff5b57', '#23305c'],
          ['#ffd84a', '#23305c', '#23305c'],
          ['#8fe0c8', '#ffffff', '#1c5a4c'],
          ['#ff9db8', '#ffffff', '#4a3a5c'],
          ['#ffffff', '#7a4fd0', '#3b2a72'],
          ['#8cc6ff', '#ffffff', '#23305c'],
          ['#ffffff', '#1f9a83', '#1c4a40'],
          ['#c9b4f4', '#ffffff', '#3b2a72'],
        ];
        const made = [];
        for (let i = 0; i < N; i++) {
          const k = kit[i],
            d = Player.make(
              { hair: (i * 3 + 1) % 4, hc: (i * 5 + 1) % 6, skin: i % 3, num: '', cap: 0 },
              { base: k[0], trim: k[1], short: k[2], pat: 0 },
            );
          d.gear.paddle.visible = false;
          S.add(d.g);
          d.g.rotation.y = 0.5;
          ['watch', 'cheer', 'fist'].forEach((p, r) => {
            for (let n = 0; n < 24; n++)
              d.update(1 / 12, r ? p : 'stand', { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: i, mood: r ? 'joy' : 'smile' });
            rt.viewport.set(i * cw, r * ch, cw, ch);
            rt.scissor.copy(rt.viewport);
            R.setRenderTarget(rt);
            R.clear();
            R.render(S, c);
          });
          S.remove(d.g);
          made.push(d);
        }
        for (const d of made) d.free();
        R.setRenderTarget(null);
        R.setClearColor(cc, ca);
      };
      bake();
      const at = [];
      seed = 9;
      const put = (side, x, z) => at.push([x, 0, z, (rnd() * N) | 0, side, rnd()]);
      for (let z = -10.4; z < 5; z += 0.8) {
        put(0, -7.7 + (rnd() - 0.5) * 0.3, z + rnd() * 0.25);
        put(1, 7.7 + (rnd() - 0.5) * 0.3, z + rnd() * 0.25);
      }
      for (let x = -6.6; x < 6.9; x += 0.88) put(x < 0 ? 0 : 1, x + rnd() * 0.25, -11.9 - rnd() * 0.35);
      at.sort((a, b) => a[2] - b[2]);
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(at.flatMap((a) => a.slice(0, 3))), 3));
      g.setAttribute('io', new T.InstancedBufferAttribute(new Float32Array(at.flatMap((a) => a.slice(3))), 3));
      g.instanceCount = at.length;
      const Q = { ...U, map: { value: rt.texture }, hype: { value: new T.Vector2() } },
        m = new T.Mesh(
          g,
          new T.ShaderMaterial({
            uniforms: Q,
            side: T.DoubleSide,
            vertexShader: `attribute vec3 at,io;uniform float t;uniform vec2 hype;varying vec2 V;varying float D;void main(){float h=io.y<.5?hype.x:hype.y,f=t*(5.+io.z*2.)+io.z*40.;float on=step(io.z,h),row=on*(1.+step(.62,fract(io.z*7.+t*.35)));vec3 w=at;w.y+=on*abs(sin(f))*(.05+.2*h);
      vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-at));vec2 p=position.xy;w+=r*(p.x*1.18+sin(f*.5)*.03*p.y)+vec3(0.,p.y*2.36-.05,0.);float u=at.x<0.?p.x+.5:.5-p.x;V=vec2((io.x+u)/${N}.,(row+p.y)/3.);D=.84+.16*io.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
            fragmentShader:
              'uniform sampler2D map;uniform vec3 tint;varying vec2 V;varying float D;void main(){vec4 c=texture2D(map,V);if(c.a<.45)discard;gl_FragColor=vec4(c.rgb/max(c.a,.01)*D*mix(vec3(1.),tint,.6),1.);}',
          }),
        );
      m.frustumCulled = false;
      scene.add(m);
      const soft = Player.canvas(32, 32, (g) => {
        const r = g.createRadialGradient(16, 16, 1, 16, 16, 16);
        r.addColorStop(0, 'rgba(10,20,70,.5)');
        r.addColorStop(1, 'rgba(10,20,70,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 32, 32);
      });
      const bl = new T.InstancedMesh(new T.PlaneGeometry(0.9, 0.6).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }), at.length),
        o = new T.Object3D();
      at.forEach((a, i) => {
        o.position.set(a[0], 0.012, a[2]);
        o.updateMatrix();
        bl.setMatrixAt(i, o.matrix);
      });
      bl.renderOrder = -4;
      scene.add(bl);
      return {
        bake,
        mesh: m,
        hype: [0, 0],
        update(dt) {
          for (const i of [0, 1]) this.hype[i] *= Math.exp(-dt * 0.55);
          Q.hype.value.set(this.hype[0], this.hype[1]);
        },
      };
    };

    const walls = {},
      time = (k) => {
        const t = TIME[k];
        sideM[0].map = walls[k] ||= side(t);
        sideM[0].needsUpdate = true;
        U.tint.value.set(...t.tint);
        for (const m of mats) m.color.copy(m.own).multiply(new T.Color(...t.tint));
        beams.visible = t.beam > 0;
        dust.value = 0.25 + t.beam * 0.6;
        glowM.opacity = t.lamp;
        glowM.needsUpdate = true;
        Player.LIGHT.sun.value.set(...t.sun).normalize();
      };
    time('day');
    return { U, netU, flat, makeCrowd, time };
  }
  return { build };
})();

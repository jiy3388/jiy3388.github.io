// 경기장: 은행잎 지는 가을 운동장의 야구장. 하늘, 나무, 건물, 바닥 그림을 모두 그 자리에서 그린다
const Field = (() => {
  'use strict';
  const T = THREE,
    PI = Math.PI,
    { S, FENCE, WALL, DEF, RUN, PZ, PLATE } = BB;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mix = (a, b, t) => a + (b - a) * t;
  const ARC = 0.93, // 외야 울타리가 벌어진 각(라디안)
    SIDE = [[Math.sin(ARC) * FENCE, -Math.cos(ARC) * FENCE], [12.2, 6.5]];

  // 시간대: 맑은 가을 낮, 밤(결승)
  const TIME = {
    day: { top: '#1f74d6', mid: '#69b6f0', low: '#e6f4f8', cloud: '#ffffff', under: '#b9cfee', hill: ['#a9c4d8', '#c9a878', '#c98a4a'], tint: [1, 1, 1], lit: [1, 1, 1], sun: [0.5, 0.78, 0.46] },
    night: { top: '#0b1038', mid: '#2b2f78', low: '#8a5a92', cloud: '#5a5596', under: '#38386f', hill: ['#34396f', '#2a2f5f', '#20254f'], stars: true, tint: [0.42, 0.4, 0.66], lit: [0.74, 0.77, 0.98], sun: [-0.4, 0.86, 0.5] },
  };

  function sky(t) {
    seed = 77;
    return Player.canvas(2048, 1024, (g) => {
      const w = 2048,
        hz = 660, // 지평선
        r = g.createLinearGradient(0, 0, 0, hz);
      r.addColorStop(0, t.top);
      r.addColorStop(0.62, t.mid);
      r.addColorStop(1, t.low);
      g.fillStyle = r;
      g.fillRect(0, 0, w, 1024);
      if (t.stars) {
        for (let i = 0; i < 260; i++) {
          g.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.65})`;
          g.beginPath();
          g.arc(rnd() * w, rnd() * hz * 0.72, 0.7 + rnd() * 1.4, 0, 7);
          g.fill();
        }
      }
      // 뭉게구름: 아래는 그늘, 위는 햇빛
      const puff = (cx, cy, s, n) => {
        const b = [];
        for (let i = 0; i < n; i++) {
          const u = rnd() * 2 - 1,
            h = (1 - u * u) * rnd();
          b.push([cx + u * s * 1.7, cy - h * s * 0.95, s * (0.12 + 0.24 * (1 - Math.abs(u)) * (0.5 + rnd() * 0.6))]);
        }
        for (const [k, dx, dy, c] of [
          [1, 0, 0, t.under],
          [0.93, -0.03, -0.12, t.cloud],
        ])
          for (const [x, y, q] of b)
            for (const o of [0, -w, w]) {
              g.fillStyle = c;
              g.beginPath();
              g.arc(x + o + dx * q, Math.min(y + dy * q * 1.6, cy + 2), q * k, 0, 7);
              g.fill();
            }
        g.fillStyle = c0(t.low, 0.0);
      };
      const c0 = (c, a) => c + Math.round(a * 255).toString(16).padStart(2, '0');
      for (let i = 0; i < 17; i++) puff(rnd() * w, hz - 84 - rnd() * 50, 24 + rnd() * 26, 40);
      for (const [x, y, s] of [
        [1020, 520, 88],
        [560, 470, 70],
        [1480, 460, 80],
        [80, 500, 96],
        [1790, 540, 74],
        [1250, 400, 46],
        [330, 390, 52],
      ])
        puff(x, y, s, 46);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = 'rgba(255,255,255,.16)';
        g.beginPath();
        g.ellipse(rnd() * w, 90 + rnd() * 170, 90 + rnd() * 190, 4 + rnd() * 8, -0.06, 0, 7);
        g.fill();
      }
      // 안개와 먼 산
      const f = g.createLinearGradient(0, hz - 170, 0, hz);
      f.addColorStop(0, c0(t.low, 0));
      f.addColorStop(1, c0(t.low, 0.95));
      g.fillStyle = f;
      g.fillRect(0, hz - 170, w, 400);
      for (const [h, c, o] of [
        [74, t.hill[0], 1],
        [48, t.hill[1], 5],
        [26, t.hill[2], 9],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(0, 1024);
        for (let x = 0; x <= w; x += 8) {
          const a = (x / w) * PI * 2;
          g.lineTo(x, hz + 8 - h * (0.55 + 0.25 * Math.sin(a * 3 + o) + 0.2 * Math.sin(a * 7 + o * 2) + 0.06 * Math.sin(a * 23 + o)));
        }
        g.lineTo(w, 1024);
        g.fill();
      }
    });
  }

  // 바닥 그림: 줄무늬 잔디, 흙 내야, 하얀 줄. 1미터 = q 점
  const GX = 34,
    Z0 = -36,
    Z1 = 14;
  function paint(g, q, ox, oz, w, h, fine) {
    const X = (x) => (x - ox) * q,
      Z = (z) => (z - oz) * q,
      arc = (x, z, r) => (g.beginPath(), g.arc(X(x), Z(z), r * q, 0, 7));
    // 잔디: 깎은 결이 번갈아 보인다
    g.fillStyle = '#5da83c';
    g.fillRect(0, 0, w, h);
    g.save();
    for (let i = 0; i < 24; i++) {
      if (i % 2) continue;
      g.strokeStyle = '#71bb48';
      g.lineWidth = 2.2 * q;
      g.beginPath();
      g.arc(X(0), Z(0), (9.9 + i * 2.2) * q, 0, 7);
      g.stroke();
    }
    g.restore();
    // 울타리 앞 흙길
    g.strokeStyle = '#c98a55';
    g.lineWidth = 2.6 * q;
    g.beginPath();
    g.arc(X(0), Z(0), (FENCE - 0.9) * q, 0, 7);
    g.stroke();
    // 내야 흙: 둥근 부채꼴
    const dirt = g.createRadialGradient(X(0), Z(-9), 2 * q, X(0), Z(-9), 16 * q);
    dirt.addColorStop(0, '#d79a62');
    dirt.addColorStop(1, '#c78650');
    g.fillStyle = dirt;
    g.save();
    g.beginPath();
    g.moveTo(X(0), Z(3.2));
    g.lineTo(X(-26), Z(-22.6));
    g.lineTo(X(26), Z(-22.6));
    g.closePath();
    g.clip();
    arc(0, -10.4, 11.6);
    g.fill();
    g.restore();
    arc(0, 0.1, 3.5);
    g.fill();
    // 안쪽 잔디
    g.fillStyle = '#68b243';
    g.save();
    g.translate(X(0), Z(-S));
    g.rotate(PI / 4);
    const a = 9.1 * q;
    g.beginPath();
    g.moveTo(-a / 2 + q, -a / 2);
    g.arcTo(a / 2, -a / 2, a / 2, a / 2, 1.4 * q);
    g.arcTo(a / 2, a / 2, -a / 2, a / 2, 1.4 * q);
    g.arcTo(-a / 2, a / 2, -a / 2, -a / 2, 1.4 * q);
    g.arcTo(-a / 2, -a / 2, a / 2, -a / 2, 1.4 * q);
    g.fill();
    g.restore();
    g.fillStyle = '#d0935b';
    arc(0, 0.1, 2.9);
    g.fill();
    // 공이 구르는 길과 투수 자리
    g.fillRect(X(-0.62), Z(PZ - 0.2), 1.24 * q, (-PZ + 0.4) * q);
    arc(0, PZ - 0.2, 1.35);
    g.fill();
    // 알갱이
    const n = fine ? 9000 : 30000;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,245,200,.09)' : 'rgba(40,30,0,.075)';
      const k = fine ? 1 + rnd() * 3 : 1 + rnd() * 4;
      g.fillRect(rnd() * w, rnd() * h, k, fine ? k : k * 1.6);
    }
    // 하얀 줄
    g.strokeStyle = '#ffffff';
    g.lineCap = 'butt';
    g.lineWidth = 0.09 * q;
    const F = FENCE / Math.SQRT2;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(X(s * 1.5), Z(-1.5));
      g.lineTo(X(s * F), Z(-F));
      g.stroke();
      g.strokeRect(X(s * 1.12 - 0.5), Z(-0.95), 1.0 * q, 1.75 * q); // 타자석
    }
    g.lineWidth = 0.1 * q;
    g.beginPath();
    g.moveTo(X(-0.7), Z(PZ - 0.05));
    g.lineTo(X(0.7), Z(PZ - 0.05));
    g.stroke();
    // 떨어진 은행잎
    for (let i = 0; i < (fine ? 160 : 1500); i++) {
      const x = rnd() * w,
        y = rnd() * h,
        d = Math.hypot(x / q + ox, y / q + oz);
      if (!fine && d < 14 && rnd() < 0.85) continue;
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * 7);
      g.fillStyle = ['#ffd53a', '#f7b42c', '#f0793a'][i % 3];
      const s = fine ? 5.5 : 2.6;
      g.beginPath();
      g.moveTo(0, s);
      g.arc(0, 0, s * 1.2, PI * 1.12, PI * 1.88);
      g.fill();
      g.restore();
    }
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
    // 모든 배경은 빛 계산 없이 색에 시간대 색만 곱한다. lit 은 조명탑이 비추는 곳
    const mats = [],
      basic = (o, lit) => {
        const m = new T.MeshBasicMaterial(o);
        m.own = m.color.clone();
        m.lit = lit;
        mats.push(m);
        return m;
      };
    const skies = {},
      dome = new T.Mesh(new T.SphereGeometry(82, 40, 24), new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, fog: false }));
    dome.rotation.y = 2.35;
    dome.position.y = -9;
    dome.renderOrder = -10;
    scene.add(dome);

    // 바닥
    flat(170, 170, basic({ color: '#b98a52' }), 0, 0, -0.06).renderOrder = -9;
    {
      const q = small ? 30 : 44,
        w = GX * 2 * q,
        h = (Z1 - Z0) * q,
        t = Player.canvas(w, h, (g) => ((seed = 5), paint(g, q, -GX, Z0, w, h)));
      t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
      flat(GX * 2, Z1 - Z0, basic({ map: t }, 1), 0, (Z0 + Z1) / 2, 0).renderOrder = -8;
      const q2 = small ? 120 : 170,
        e = 6.2,
        t2 = Player.canvas(e * q2, e * q2, (g) => {
          seed = 6;
          paint(g, q2, -e / 2, -3.4, e * q2, e * q2, true);
          // 가장자리는 큰 그림에 녹인다
          g.globalCompositeOperation = 'destination-in';
          const r = g.createRadialGradient((e / 2) * q2, (e / 2) * q2, e * 0.36 * q2, (e / 2) * q2, (e / 2) * q2, e * 0.49 * q2);
          r.addColorStop(0, '#000');
          r.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = r;
          g.fillRect(0, 0, e * q2, e * q2);
        });
      t2.anisotropy = t.anisotropy;
      flat(e, e, basic({ map: t2, transparent: true, depthWrite: false }, 1), 0, -3.4 + e / 2, 0.004).renderOrder = -7;
      const sh = flat(GX * 2, Z1 - Z0, new T.ShadowMaterial({ color: '#2a1450', opacity: 0.4, depthWrite: false }), 0, (Z0 + Z1) / 2, 0.008);
      sh.receiveShadow = true;
      sh.renderOrder = -5;
    }

    // 학교 건물
    {
      const face = Player.canvas(1024, 512, (g) => {
        g.fillStyle = '#f3e6d2';
        g.fillRect(0, 0, 1024, 512);
        g.fillStyle = '#c96a4a';
        for (const x of [0, 340, 660, 984]) g.fillRect(x, 0, 40, 512);
        for (let f = 0; f < 4; f++) {
          g.fillStyle = '#e4d3ba';
          g.fillRect(0, f * 128 + 112, 1024, 16);
          for (let i = 0; i < 15; i++) {
            const x = 50 + i * 63,
              y = f * 128 + 26;
            if (x % 330 < 20) continue;
            g.fillStyle = '#5f7f97';
            g.fillRect(x, y, 50, 74);
            const s = g.createLinearGradient(x, y, x + 50, y + 74);
            s.addColorStop(0, '#d9f1fb');
            s.addColorStop(0.45, '#8fc4e0');
            s.addColorStop(1, '#6a9fc2');
            g.fillStyle = s;
            g.fillRect(x + 3, y + 3, 21, 68);
            g.fillRect(x + 26, y + 3, 21, 68);
            g.fillStyle = 'rgba(255,255,255,.35)';
            g.beginPath();
            g.moveTo(x + 5, y + 50);
            g.lineTo(x + 20, y + 6);
            g.lineTo(x + 24, y + 6);
            g.lineTo(x + 9, y + 60);
            g.fill();
            if ((i * 7 + f * 3) % 5 === 0) {
              g.fillStyle = 'rgba(255,248,230,.8)';
              g.fillRect(x + 26, y + 3, 21, 30);
            }
          }
        }
      });
      const put = (w, h, d, x, z, ry) => {
        const side = basic({ color: '#cdb898' }),
          top = basic({ color: '#e9ddc9' }),
          front = basic({ map: face }),
          b = new T.Mesh(new T.BoxGeometry(w, h, d), [side, side, top, top, front, side]);
        b.position.set(x, h / 2 - 0.05, z);
        b.rotation.y = ry;
        scene.add(b);
        return b;
      };
      put(34, 12.5, 8, 4, -49, 0);
      put(20, 9.5, 8, -31, -40, 0.55);
      const roof = new T.Mesh(new T.BoxGeometry(34.8, 0.5, 8.8), basic({ color: '#b5563b' }));
      roof.position.set(4, 12.6, -49);
      scene.add(roof);
      // 시계탑
      const tw = new T.Mesh(new T.BoxGeometry(5, 4.4, 5), basic({ color: '#c96a4a' }));
      tw.position.set(4, 14.6, -48);
      scene.add(tw);
      const cl = new T.Mesh(
        new T.CircleGeometry(1.45, 32),
        basic({
          map: Player.canvas(128, 128, (g) => {
            g.fillStyle = '#fffdf6';
            g.fillRect(0, 0, 128, 128);
            g.translate(64, 64);
            g.strokeStyle = '#2b3350';
            g.lineCap = 'round';
            for (let i = 0; i < 12; i++) {
              g.lineWidth = i % 3 ? 3 : 6;
              g.beginPath();
              g.moveTo(0, -56);
              g.lineTo(0, -48);
              g.stroke();
              g.rotate(PI / 6);
            }
            g.lineWidth = 7;
            g.beginPath();
            g.moveTo(-22, -16);
            g.lineTo(0, 0);
            g.lineTo(26, -30);
            g.stroke();
          }),
        }),
      );
      cl.position.set(4, 14.7, -45.45);
      scene.add(cl);
    }

    // 외야 울타리: 푹신한 벽에 응원 글
    {
      const L = 2 * ARC * FENCE,
        q = small ? 60 : 84,
        t = Player.canvas(Math.round(L * q), Math.round(WALL * q), (g) => {
          const w = g.canvas.width,
            h = g.canvas.height,
            P = [
              ['낮게, 판을 보고 굴려요', '#23305c', '#ffffff'],
              ['3구 안에 딱!', '#e23b4e', '#fff8e6'],
              ['우리들의 플레이트 야구 한판', '#1f6b4a', '#ffe27a'],
              ['베이스를 밟으면 아웃!', '#ffc531', '#23305c'],
              ['마이 볼! 크게 말해요', '#23305c', '#ffffff'],
            ];
          P.forEach(([s, bg, fg], i) => {
            const x = (w / P.length) * i,
              W = w / P.length;
            g.fillStyle = bg;
            g.fillRect(x, 0, W + 1, h);
            g.fillStyle = 'rgba(0,0,0,.13)';
            for (let k = 0; k < 6; k++) g.fillRect(x + (W / 6) * k, 0, 3, h);
            g.fillStyle = 'rgba(0,0,0,.18)';
            g.fillRect(x, h * 0.86, W + 1, h * 0.14);
            g.fillStyle = fg;
            g.font = `${h * 0.54}px "Black Han Sans",sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(s, x + W / 2, h * 0.49, W - 40);
          });
          g.fillStyle = '#ffe14a';
          g.fillRect(0, 0, w, h * 0.075);
        });
      t.wrapS = T.RepeatWrapping;
      t.repeat.x = -1;
      const o = new T.Mesh(new T.CylinderGeometry(FENCE + 0.15, FENCE + 0.15, WALL, 60, 1, true, PI - ARC, ARC * 2), basic({ map: t, side: T.DoubleSide }, 1));
      o.position.y = WALL / 2;
      scene.add(o);
    }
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
              g.globalAlpha = 0.14;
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
    // 양옆 관람석과 뒤쪽 그물
    {
      for (const s of [-1, 1]) {
        const [a, b] = SIDE,
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          len = Math.hypot(dx, dz),
          ry = Math.atan2(dx * s, dz) + (s > 0 ? -PI / 2 : PI / 2) ;
        const bar = (off, y, w, h, c, lit) => {
          const o = new T.Mesh(new T.BoxGeometry(w, h, len), basic({ color: c }, lit));
          o.position.set(s * ((a[0] + b[0]) / 2 + off), y, (a[1] + b[1]) / 2);
          o.rotation.y = Math.atan2(dx * s, dz);
          scene.add(o);
        };
        bar(0.1, 0.5, 0.14, 1, '#1f6b4a', 1);
        bar(0.1, 1.02, 0.2, 0.07, '#ffe14a', 1);
        bar(1.0, 0.2, 0.95, 0.4, '#8f98a8');
        bar(1.95, 0.4, 0.95, 0.8, '#7a8496');
        const at = (u, off) => [s * (a[0] + dx * u + off), a[1] + dz * u];
        for (const [u, t, bg, fg] of [
          [0.3, s < 0 ? '두 손으로 잡아요' : '주황 베이스로 달려요', s < 0 ? '#e23b4e' : '#f28a1c', '#fff8e6'],
          [0.66, s < 0 ? '배트는 내려놓고 뛰어요' : '하얀 베이스는 수비 것', s < 0 ? '#ffc531' : '#ffffff', '#23305c'],
        ]) {
          const [x, z] = at(u, 0.0);
          sign(t, bg, fg, 5.4, x, 0.52, z, ry, 0.72);
        }
      }
      // 백네트
      const mesh = Player.canvas(64, 64, (g) => {
        g.strokeStyle = 'rgba(235,245,240,.8)';
        g.lineWidth = 3;
        g.strokeRect(0, 0, 64, 64);
      });
      mesh.wrapS = mesh.wrapT = T.RepeatWrapping;
      mesh.repeat.set(110, 20);
      const n = new T.Mesh(new T.PlaneGeometry(22, 4), basic({ map: mesh, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: 0.42 }));
      n.position.set(0, 2, 8.6);
      scene.add(n);
      for (let x = -11; x <= 11; x += 5.5) {
        const o = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4.1, 8), basic({ color: '#1f6b4a' }));
        o.position.set(x, 2, 8.6);
        scene.add(o);
      }
      sign('오늘의 주인공은 나!', '#e23b4e', '#fff8e6', 7, 0, 3.3, 8.5, PI, 1.1);
    }

    // 점수판: 이닝마다 점수를 적는다
    const bc = document.createElement('canvas');
    bc.width = 1024;
    bc.height = 400;
    const bt = new T.CanvasTexture(bc);
    bt.encoding = T.sRGBEncoding;
    bt.anisotropy = 4;
    {
      const add = (w, h, d, c, x, y, z, m) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, d), m || basic({ color: c }));
        o.position.set(x, y, z);
        scene.add(o);
      };
      for (const x of [-4, 4]) add(0.3, 3.4, 0.3, '#39424a', x, 1.7, -29.6);
      add(11, 4.4, 0.4, '#16382b', 0, 4.35, -29.6);
      const f = new T.Mesh(new T.PlaneGeometry(10.5, 4.1), new T.MeshBasicMaterial({ map: bt }));
      f.position.set(0, 4.35, -29.38);
      scene.add(f);
    }
    const score = (m, names = ['우리', '상대']) => {
      const g = bc.getContext('2d'),
        n = m ? Math.max(m.innings, m.line[0].length) : 3,
        cw = Math.min(110, 520 / n);
      g.fillStyle = '#12302a';
      g.fillRect(0, 0, 1024, 400);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#ffe27a';
      g.font = '64px "Black Han Sans",sans-serif';
      if (!m) {
        g.font = '104px "Black Han Sans",sans-serif';
        g.fillText('플레이트 야구 한판', 512, 150, 940);
        g.font = '58px "Do Hyeon",sans-serif';
        g.fillStyle = '#fff';
        g.fillText('데굴데굴, 통, 딱!', 512, 285);
      } else {
        const x0 = 330;
        for (let i = 0; i < n; i++) g.fillText(i + 1, x0 + cw * i, 62);
        g.fillText('합계', 930, 62);
        [0, 1].forEach((t) => {
          const y = 178 + t * 128;
          g.fillStyle = m.half === t ? '#1f6b4a' : '#1a4035';
          g.fillRect(16, y - 54, 992, 108);
          g.fillStyle = '#fff';
          g.font = '66px "Black Han Sans",sans-serif';
          g.fillText(names[t], 145, y + 4, 230);
          g.font = '84px "Black Han Sans",sans-serif';
          for (let i = 0; i < n; i++) g.fillText(m.line[t][i] ?? '', x0 + cw * i, y + 5);
          g.fillStyle = '#ffc531';
          g.fillText(m.score[t], 930, y + 5);
          g.font = '64px "Black Han Sans",sans-serif';
        });
      }
      bt.needsUpdate = true;
    };
    score(null);

    // 조명탑: 밤 경기에 켜진다
    let lamps;
    {
      const glow = Player.canvas(128, 128, (g) => {
          const r = g.createRadialGradient(64, 64, 2, 64, 64, 63);
          r.addColorStop(0, 'rgba(255,255,240,1)');
          r.addColorStop(0.2, 'rgba(255,250,220,.55)');
          r.addColorStop(1, 'rgba(200,210,255,0)');
          g.fillStyle = r;
          g.fillRect(0, 0, 128, 128);
        }),
        on = [],
        lm = new T.MeshBasicMaterial({ color: '#dfe6ee' });
      for (const [x, z] of [[-20.5, -24.5], [20.5, -24.5], [-18.5, -1], [18.5, -1]]) {
        const p = new T.Mesh(new T.CylinderGeometry(0.16, 0.24, 13, 10), basic({ color: '#6d7888' }));
        p.position.set(x, 6.5, z);
        scene.add(p);
        const h = new T.Group();
        h.position.set(x, 13.2, z);
        h.lookAt(0, 4, -8);
        const back = new T.Mesh(new T.BoxGeometry(3.4, 2, 0.25), basic({ color: '#39424a' }));
        h.add(back);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            const o = new T.Mesh(new T.CircleGeometry(0.34, 18), lm);
            o.position.set(-1.2 + i * 0.8, j ? 0.45 : -0.45, 0.14);
            h.add(o);
          }
        scene.add(h);
        const s = new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        s.position.copy(h.position);
        s.scale.setScalar(13);
        scene.add(s);
        on.push(s);
      }
      lamps = (v) => {
        for (const s of on) s.visible = v;
        lm.color.set(v ? '#ffffff' : '#c3ccd8');
      };
    }

    // 베이스: 하양은 수비, 주황은 주자
    const pads = [];
    {
      const pad = (x, z, c, r = PI / 4, s = 0.44) => {
        const o = new T.Mesh(new T.BoxGeometry(s, 0.06, s), [c, c, '#fff', c, c, c].map((q, i) => basic({ color: new T.Color(c).convertSRGBToLinear().multiplyScalar(i === 2 ? 1 : 0.6) }, 1))),
          k = new T.Mesh(new T.BoxGeometry(s + 0.035, 0.07, s + 0.035), new T.MeshBasicMaterial({ color: '#1b1a24', side: T.BackSide }));
        o.position.set(x, 0.03, z);
        k.position.copy(o.position);
        o.rotation.y = k.rotation.y = r;
        o.renderOrder = -3;
        k.renderOrder = -3;
        scene.add(o, k);
        pads.push(o);
      };
      for (let i = 0; i < 4; i++) {
        pad(...DEF[i], '#ffffff', i ? PI / 4 : 0);
        pad(...RUN[i], '#ff8a1c', i ? PI / 4 : 0, i ? 0.44 : 0.62);
      }
    }
    // 플레이트판: 앞은 바닥에 붙고 뒤로 갈수록 높아지는 판
    const plate = new T.Group();
    {
      const w = PLATE.w,
        a = PLATE.z0,
        b = PLATE.z1,
        h = 0.12,
        V = [[-w, 0.004, a], [w, 0.004, a], [w, h, b], [-w, h, b], [-w, 0, b], [w, 0, b]],
        geo = (F, uv) => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(F.flatMap((i) => V[i]), 3));
          if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
          return g;
        },
        face = Player.canvas(512, 384, (g) => {
          g.fillStyle = '#2468d8';
          g.fillRect(0, 0, 512, 384);
          g.fillStyle = 'rgba(255,255,255,.07)';
          for (let i = 0; i < 512; i += 32) g.fillRect(i, 0, 14, 384);
          g.fillStyle = '#fff';
          g.beginPath();
          g.moveTo(128, 60);
          g.lineTo(384, 60);
          g.lineTo(384, 210);
          g.lineTo(256, 326);
          g.lineTo(128, 210);
          g.fill();
          g.strokeStyle = '#ffe14a';
          g.lineWidth = 16;
          g.strokeRect(8, 8, 496, 368);
        });
      const top = new T.Mesh(geo([0, 1, 2, 0, 2, 3], [0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]), basic({ map: face, side: T.DoubleSide }, 1)),
        side = new T.Mesh(geo([1, 5, 2, 0, 3, 4, 3, 2, 5, 3, 5, 4]), basic({ color: '#0a2f7a', side: T.DoubleSide }, 1));
      const ln = new T.LineSegments(geo([0, 1, 1, 2, 2, 3, 3, 0, 3, 4, 2, 5, 4, 5]), new T.LineBasicMaterial({ color: '#1b1a24' }));
      plate.add(top, side, ln);
      scene.add(plate);
    }

    // 대기석: 긴 의자, 배트 꽂이, 공 바구니
    {
      const box = (w, h, d, c, x, y, z) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, d), basic({ color: c }, 1));
        o.position.set(x, y, z);
        o.castShadow = true;
        scene.add(o);
      };
      for (const s of [-1, 1]) {
        const x = s * 8.3;
        for (const i of [-0.17, 0, 0.17]) box(0.14, 0.05, 4.4, '#e8a860', x + i, 0.46, 2.6);
        for (const z of [0.8, 2.6, 4.4]) box(0.42, 0.44, 0.07, '#39424a', x, 0.22, z);
        for (const [q, c] of [[1.2, '#59c8ff'], [1.45, '#ff8fb4'], [3.7, '#ffd84a']]) {
          const o = new T.Mesh(new T.CylinderGeometry(0.04, 0.045, 0.22, 10), basic({ color: c }, 1));
          o.position.set(x, 0.6, q);
          scene.add(o);
        }
        box(0.35, 0.5, 1.1, '#23305c', x, 0.25, -0.6);
        for (let i = 0; i < 4; i++) {
          const o = new T.Mesh(new T.CylinderGeometry(0.036, 0.016, 0.78, 10), basic({ color: ['#ffd21f', '#e23b4e', '#59c8ff', '#ffffff'][i] }, 1));
          o.position.set(x, 0.8, -1 + i * 0.26);
          o.rotation.x = (i - 1.5) * 0.09;
          scene.add(o);
        }
      }
    }

    // 은행나무와 단풍나무: 줄기와, 언제나 카메라를 보는 잎 뭉치
    {
      const bark = basic({ color: '#6b4a44' }),
        dark = basic({ color: '#523631' }),
        at = [
          [-27, -22, 1.5, 0], [-22.5, -27, 1.4, 1], [-16.5, -31, 1.55, 0], [-10, -33.5, 1.4, 0], [10.5, -33.4, 1.45, 1], [16.8, -30.6, 1.55, 0], [22.8, -26.4, 1.4, 0], [27, -21, 1.5, 1],
          [-25.5, -14, 1.45, 0], [-22.4, -6.5, 1.35, 1], [-19.6, 1, 1.4, 0], [25.5, -13.5, 1.45, 0], [22.4, -6, 1.35, 0], [19.6, 1.5, 1.4, 1],
          [-15, 13, 1.35, 0], [-8, 15.4, 1.4, 1], [-1.5, 16, 1.5, 0], [6, 15.6, 1.4, 0], [13, 13.6, 1.4, 1], [-31, -30, 1.7, 0], [31, -29, 1.7, 0],
        ],
        pos = [],
        info = [],
        col = [],
        c1 = new T.Color(),
        PAL = [['#fff2a0', '#ffc627', '#cf7d12'], ['#ffc07a', '#f2622c', '#a32a2a']].map((p) => p.map((h) => new T.Color(h).convertSRGBToLinear()));
      seed = 21;
      const n = small ? 105 : 170;
      for (const [x, z, s, kind] of at) {
        const [lit, midc, low] = PAL[kind];
        const limb = (a, b, r0, r1, m) => {
          const d = b.clone().sub(a),
            o = new T.Mesh(new T.CylinderGeometry(r1, r0, d.length(), 7), m);
          o.position.copy(a).addScaledVector(d, 0.5);
          o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
          scene.add(o);
        };
        const V = (a, b, c) => new T.Vector3(x + a * s, b * s, z + c * s);
        limb(V(0, -0.1, 0), V(0.1, 1.9, 0), 0.26 * s, 0.17 * s, bark);
        const blobs = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * PI * 2 + rnd(),
            r = 1.15 + rnd() * 0.75,
            y = 3.1 + rnd() * 1.5;
          limb(V(0.1, 1.75, 0), V(Math.cos(a) * r, y, Math.sin(a) * r), 0.11 * s, 0.04 * s, i % 2 ? dark : bark);
          blobs.push([Math.cos(a) * r, y, Math.sin(a) * r, 1.15 + rnd() * 0.4]);
        }
        blobs.push([0.1, 4.75, 0, 1.45]);
        for (let i = 0; i < n; i++) {
          const b = blobs[i % blobs.length],
            u = rnd() * 2 - 1,
            a = rnd() * PI * 2,
            q = Math.sqrt(1 - u * u),
            r = b[3] * (0.72 + rnd() * 0.32),
            nx = q * Math.cos(a),
            nz = q * Math.sin(a),
            y = b[1] + u * r * 0.8;
          pos.push(x + (b[0] + nx * r) * s, y * s, z + (b[2] + nz * r) * s);
          info.push(s * (0.62 + rnd() * 0.5), rnd() * 6.28, rnd());
          const l = Math.max(0, Math.min(1, 0.5 + 0.42 * u + 0.25 * nx + 0.2 * nz + (y - 3.6) * 0.16 + (rnd() - 0.5) * 0.25));
          c1.copy(l < 0.5 ? low : midc).lerp(l < 0.5 ? midc : lit, l < 0.5 ? l * 2 : l * 2 - 1);
          col.push(c1.r, c1.g, c1.b);
        }
      }
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('io', new T.InstancedBufferAttribute(new Float32Array(info), 3));
      g.setAttribute('cc', new T.InstancedBufferAttribute(new Float32Array(col), 3));
      g.instanceCount = pos.length / 3;
      const tex = Player.canvas(256, 256, (g) => {
        // 잎 한 뭉치를 겹쳐 그린다. 붉은 칸은 밝기
        for (let i = 0; i < 46; i++) {
          const a = rnd() * 7,
            d = Math.sqrt(rnd()) * 88,
            r = 17 + rnd() * 12,
            v = 190 + rnd() * 65;
          g.save();
          g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
          g.rotate(rnd() * 7);
          for (let k = 0; k < 5; k++) {
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.beginPath();
            g.ellipse(0, -r * 0.5, r * 0.44, r * 0.5, 0, 0, 7);
            g.fill();
            g.rotate((PI * 2) / 5);
          }
          g.fillStyle = `rgb(${v * 0.8},${v * 0.8},${v * 0.8})`;
          g.beginPath();
          g.arc(0, 0, r * 0.15, 0, 7);
          g.fill();
          g.restore();
        }
      });
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          uniforms: { ...U, map: { value: tex } },
          vertexShader: `attribute vec3 at,io,cc;uniform float t;varying vec2 V;varying vec3 C;void main(){V=position.xy+.5;C=cc;
            float a=io.y+sin(t*.9+at.x+at.z)*.05,c=cos(a),s=sin(a);vec2 p=mat2(c,s,-s,c)*position.xy*io.x;vec3 w=at+vec3(sin(t*1.1+at.y*.8+at.z)*.05,sin(t*1.4+at.x)*.025,0.);
            vec4 q=viewMatrix*vec4(w,1.);q.xy+=p;gl_Position=projectionMatrix*q;}`,
          fragmentShader:
            'uniform sampler2D map;uniform vec3 tint;varying vec2 V;varying vec3 C;void main(){vec4 c=texture2D(map,V);if(c.a<.5)discard;gl_FragColor=vec4(pow(C*tint*(.35+.75*c.rgb/max(c.a,.01)),vec3(1./2.2)),1.);}',
        }),
      );
      m.frustumCulled = false;
      scene.add(m);
    }

    // 흩날리는 은행잎
    {
      const n = small ? 70 : 140,
        a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set([rnd() * 36 - 18, rnd() * 9, rnd() * 34 - 26, rnd()], i * 4);
      const g = new T.InstancedBufferGeometry(),
        P = [0, -1, 0];
      for (let i = 0; i <= 6; i++) {
        const q = PI * (0.12 + (0.76 * i) / 6),
          r = i === 3 ? 0.72 : 1.05;
        P.push(Math.cos(q) * r, Math.sin(q) * r, 0);
      }
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7]);
      g.setAttribute('at', new T.InstancedBufferAttribute(a, 4));
      g.instanceCount = n;
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          uniforms: U,
          side: T.DoubleSide,
          vertexShader: `attribute vec4 at;uniform float t;varying float D,K;void main(){float s=at.w*6.28,f=t*(.5+at.w*.4);vec3 p=at.xyz;p.y=mod(p.y-t*(.4+at.w*.3),9.);p.x=mod(p.x+t*.5+sin(f+s)*.8+18.,36.)-18.;p.z+=cos(f*.8+s)*.7;
            float a=t*(1.3+at.w*2.)+s,b=t*(.9+at.w)+s*2.;vec3 v=position*.062;v.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz;v.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*v.xz;D=.85+.15*sin(a);K=at.w;gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);}`,
          fragmentShader: 'uniform vec3 tint;varying float D,K;void main(){vec3 c=K<.75?vec3(1.,.62,.04):vec3(.9,.2,.05);gl_FragColor=vec4(pow(c*D*mix(tint,vec3(1.),.4),vec3(1./2.2)),1.);}',
        }),
      );
      m.frustumCulled = false;
      scene.add(m);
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
          ['#ffffff', '#e23b4e', '#23305c'], ['#ffd84a', '#23305c', '#23305c'], ['#f28a3c', '#ffffff', '#4a3a5c'], ['#e23b4e', '#ffffff', '#23305c'],
          ['#ffffff', '#2b3a78', '#2b3a78'], ['#8cc6ff', '#ffffff', '#23305c'], ['#2f8f6b', '#ffffff', '#1c4a40'], ['#c9b4f4', '#ffffff', '#3b2a72'],
        ];
        const made = [];
        for (let i = 0; i < N; i++) {
          const k = kit[i],
            d = Player.make(
              { hair: (i * 3 + 1) % 4, hc: (i * 5 + 1) % 6, skin: i % 3, num: '', cap: 0 },
              { base: k[0], trim: k[1], short: k[2], pat: 0 },
            );
          d.gear.hat(i % 3 === 0 ? 1 : 0);
          d.gear.tint({ cap: k[2], brim: k[1], mark: '' });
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
      const put = (side, x, z, y) => at.push([x, y, z, (rnd() * N) | 0, side, rnd()]);
      for (const s of [-1, 1])
        for (let r = 0; r < 2; r++)
          for (let k = 0; k < 19; k++) {
            const u = k / 18;
            if (rnd() < 0.14) continue;
            put(s < 0 ? 0 : 1, s * (SIDE[0][0] + (SIDE[1][0] - SIDE[0][0]) * u + 0.9 + r * 0.95) + (rnd() - 0.5) * 0.2, SIDE[0][1] + (SIDE[1][1] - SIDE[0][1]) * u + rnd() * 0.3, 0.42 + r * 0.42);
          }
      for (let x = -9; x < 9.5; x += 1.05) put(x < 0 ? 0 : 1, x + rnd() * 0.25, 9.6 + rnd() * 0.35, 0);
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
        o.position.set(a[0], a[1] + 0.012, a[2]);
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

    const time = (k) => {
      const t = TIME[k];
      dome.material.map = skies[k] ||= sky(t);
      dome.material.needsUpdate = true;
      U.tint.value.set(...t.tint);
      for (const m of mats) m.color.copy(m.own).multiply(new T.Color(...(m.lit ? t.lit : t.tint)));
      lamps(k === 'night');
      Player.LIGHT.sun.value.set(...t.sun).normalize();
    };
    time('day');
    return { U, flat, makeCrowd, time, score, plate };
  }
  return { build, SIDE };
})();

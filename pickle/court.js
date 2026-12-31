// 경기장: 벚꽃 핀 학교 야외 코트. 하늘, 나무, 건물, 바닥 그림을 모두 그 자리에서 그린다
const Court = (() => {
  'use strict';
  const T = THREE,
    PI = Math.PI,
    { W, L, K } = PB;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mix = (a, b, t) => a + (b - a) * t;

  // 시간대: 낮, 노을(결승), 아침(교실)
  const TIME = {
    day: { top: '#2f86e0', mid: '#7cc4f4', low: '#e3f4fb', cloud: '#ffffff', under: '#b9cfee', tint: [1, 1, 1], sun: [0.45, 0.8, 0.42] },
    dusk: { top: '#4a4fae', mid: '#f08a78', low: '#ffd79a', cloud: '#ffe9d2', under: '#c98aa8', tint: [1.06, 0.88, 0.82], sun: [0.62, 0.6, 0.42] },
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
        [74, '#a9c9dc', 1],
        [48, '#86b7b4', 5],
        [26, '#6aa58c', 9],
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

  // 바닥 그림. 1미터 = S 점
  const FX = 9.2,
    FZ = 12.6;
  function floor(R) {
    seed = 5;
    const S = 92,
      w = Math.round(FX * 2 * S),
      h = Math.round(FZ * 2 * S);
    const t = Player.canvas(w, h, (g) => {
      const X = (x) => (x + FX) * S,
        Z = (z) => (z + FZ) * S,
        box = (c, x0, z0, x1, z1) => {
          g.fillStyle = c;
          g.fillRect(X(x0), Z(z0), (x1 - x0) * S, (z1 - z0) * S);
        };
      box('#1f9a83', -FX, -FZ, FX, FZ);
      box('#2468d8', -W, -L, W, L);
      box('#7f5ae8', -W, -K, W, K);
      // 아크릴 바닥의 알갱이와 붓 자국
      for (let i = 0; i < 26000; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,10,40,.055)';
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
      }
      for (let i = 0; i < 240; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,.018)' : 'rgba(0,10,40,.02)';
        g.fillRect(rnd() * w, 0, 8 + rnd() * 46, h);
      }
      // 글씨: 키친
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.font = '120px "Black Han Sans",sans-serif';
      for (const s of [1, -1]) {
        g.save();
        g.translate(X(0), Z(s * K * 0.52));
        if (s < 0) g.rotate(PI);
        g.scale(1.5, 1);
        g.fillText('키 친', 0, 0);
        g.restore();
      }
      const q = 0.055;
      const ln = (x0, z0, x1, z1) => box('#ffffff', x0, z0, x1, z1);
      for (const s of [-1, 1]) {
        ln(-W, s > 0 ? L - q : -L, W, s > 0 ? L : -L + q);
        ln(s > 0 ? W - q : -W, -L, s > 0 ? W : -W + q, L);
        ln(-W, s * K - q / 2, W, s * K + q / 2);
        ln(-q / 2, s > 0 ? K : -L, q / 2, s > 0 ? L : -K);
      }
      // 나뭇잎 사이로 떨어진 그늘과 꽃잎
      const shade = document.createElement('canvas');
      shade.width = w >> 2;
      shade.height = h >> 2;
      const e = shade.getContext('2d');
      e.fillStyle = '#0c1c5a';
      for (const [x, z, r] of [
        [-9.2, -9, 3.6],
        [-9.6, -1.5, 3],
        [-9.4, 6, 3.4],
        [9.4, -10.5, 3],
        [-3, -13.2, 2.8],
      ])
        for (let i = 0; i < 90; i++) {
          const a = rnd() * 7,
            d = Math.sqrt(rnd()) * r;
          e.beginPath();
          e.ellipse((X(x + Math.cos(a) * d) / 4) | 0, (Z(z + Math.sin(a) * d) / 4) | 0, 5 + rnd() * 10, 4 + rnd() * 7, a, 0, 7);
          e.fill();
        }
      g.globalAlpha = 0.26;
      g.drawImage(shade, 0, 0, w, h);
      g.globalAlpha = 1;
      for (let i = 0; i < 620; i++) {
        const side = rnd() < 0.7 ? -1 : 1,
          x = side * (FX - Math.pow(rnd(), 1.6) * 7.5),
          z = (rnd() * 2 - 1) * FZ;
        g.save();
        g.translate(X(x), Z(z));
        g.rotate(rnd() * 7);
        g.fillStyle = ['#ffd9e6', '#ffc2d8', '#fff1f5'][i % 3];
        g.beginPath();
        g.ellipse(0, 0, 4.4, 2.6, 0, 0, 7);
        g.fill();
        g.restore();
      }
    });
    t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    return t;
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
      };

    // 하늘
    const skies = {},
      dome = new T.Mesh(
        new T.SphereGeometry(70, 40, 24),
        new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, fog: false }),
      );
    dome.rotation.y = 2.35;
    dome.position.y = -8;
    dome.renderOrder = -10;
    scene.add(dome);

    // 땅: 흙 운동장과 잔디
    flat(
      130,
      130,
      basic({
        map: (() => {
          const t = Player.canvas(256, 256, (g) => {
            g.fillStyle = '#d9b98a';
            g.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 1500; i++) {
              g.fillStyle = i % 2 ? 'rgba(255,240,210,.16)' : 'rgba(120,80,40,.10)';
              g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2);
            }
          });
          t.wrapS = t.wrapT = T.RepeatWrapping;
          t.repeat.set(26, 26);
          return t;
        })(),
      }),
      0,
      0,
      -0.06,
    ).renderOrder = -9;
    const lawn = (w, d, x, z) => (flat(w, d, basic({ color: '#7fbf58' }), x, z, -0.045).renderOrder = -8);
    lawn(5.6, 34, -12.4, -2);
    lawn(5.6, 34, 12.4, -2);
    lawn(30, 6, 0, -16.2);
    const slab = flat(FX * 2, FZ * 2, basic({ map: floor(R) }), 0, 0, 0);
    slab.renderOrder = -7;
    const sh = flat(FX * 2, FZ * 2, new T.ShadowMaterial({ color: '#0b1550', opacity: 0.42, depthWrite: false }), 0, 0, 0.006);
    sh.receiveShadow = true;
    sh.renderOrder = -5;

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
      put(34, 12.5, 8, 4, -36, 0);
      put(20, 9.5, 8, -27, -29, 0.55);
      const roof = new T.Mesh(new T.BoxGeometry(34.8, 0.5, 8.8), basic({ color: '#b5563b' }));
      roof.position.set(4, 12.6, -36);
      scene.add(roof);
      // 시계탑
      const tw = new T.Mesh(new T.BoxGeometry(5, 4.4, 5), basic({ color: '#c96a4a' }));
      tw.position.set(4, 14.6, -35);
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
      cl.position.set(4, 14.7, -32.45);
      scene.add(cl);
    }

    // 울타리와 현수막
    {
      const mesh = Player.canvas(64, 64, (g) => {
        g.strokeStyle = 'rgba(235,245,240,.75)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(64, 64);
        g.moveTo(64, 0);
        g.lineTo(0, 64);
        g.stroke();
      });
      const wall = (len, x, z, ry) => {
        const t = mesh.clone();
        t.needsUpdate = true;
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.repeat.set(len * 4, 12);
        const f = new T.Mesh(new T.PlaneGeometry(len, 3), basic({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: 0.5 }));
        f.position.set(x, 1.5, z);
        f.rotation.y = ry;
        scene.add(f);
        const n = Math.round(len / 3);
        for (let i = 0; i <= n; i++) {
          const o = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 3.1, 8), basic({ color: '#2d7a62' })),
            s = (i / n - 0.5) * len;
          o.position.set(x + Math.cos(ry) * s, 1.55, z - Math.sin(ry) * s);
          scene.add(o);
        }
        for (const y of [0.05, 3.05]) {
          const o = new T.Mesh(new T.BoxGeometry(len, 0.06, 0.06), basic({ color: '#2d7a62' }));
          o.position.set(x, y, z);
          o.rotation.y = ry;
          scene.add(o);
        }
      };
      wall(FX * 2, 0, -FZ, 0);
      wall(FZ * 2, -FX, 0, PI / 2);
      wall(FZ * 2, FX, 0, -PI / 2);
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
      sign('우리들의 피클볼 한판', '#ff5b57', '#fff8e6', 7.2, 0, 2.1, -FZ + 0.08, 0, 1.15);
      sign('키친에서는 한 번 튀기고!', '#7f5ae8', '#ffffff', 4.6, -6.3, 1.15, -FZ + 0.08, 0, 0.8);
      sign('선에 닿으면 인!', '#ffd84a', '#23305c', 4.4, 6.3, 1.15, -FZ + 0.08, 0, 0.8);
      sign('서브는 대각선으로', '#2468d8', '#ffffff', 4.6, -FX + 0.08, 1.3, -7.6, PI / 2, 0.9);
      sign('먼저 말해요, 마이!', '#ffffff', '#1f9a83', 4.6, FX - 0.08, 1.3, -7.6, -PI / 2, 0.9);
    }

    // 벚나무: 줄기와, 언제나 카메라를 보는 꽃송이 뭉치
    {
      const bark = basic({ color: '#6b4a44' }),
        dark = basic({ color: '#523631' }),
        at = [
          [-12, -11, 1.15],
          [-11.6, -3.6, 1],
          [-12.4, 3.6, 1.12],
          [-11.8, 10.5, 1],
          [12, -9.8, 1.1],
          [11.8, -1.6, 0.95],
          [12.4, 6, 1.1],
          [-6.8, -16.4, 1.05],
          [0.2, -17.6, 1.2],
          [7.4, -16.2, 1.05],
          [15, -17, 1.25],
          [-15.5, -17.6, 1.3],
        ],
        pos = [],
        info = [],
        col = [],
        c1 = new T.Color(),
        lit = new T.Color('#fff3f6'),
        midc = new T.Color('#ffc4da'),
        low = new T.Color('#d987b4');
      seed = 21;
      const n = small ? 120 : 190;
      for (const [x, z, s] of at) {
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
        // 꽃 한 뭉치: 다섯 잎 꽃을 겹쳐 그린다. 붉은 칸은 밝기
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
            g.ellipse(0, -r * 0.55, r * 0.36, r * 0.55, 0, 0, 7);
            g.fill();
            g.rotate((PI * 2) / 5);
          }
          g.fillStyle = `rgb(${v * 0.78},${v * 0.6},${v * 0.66})`;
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

    // 흩날리는 꽃잎
    {
      const n = small ? 90 : 170,
        a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set([rnd() * 24 - 12, rnd() * 8, rnd() * 26 - 15, rnd()], i * 4);
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 0, -0.55, 0, 1, 0, 0, 0, 0.55, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('at', new T.InstancedBufferAttribute(a, 4));
      g.instanceCount = n;
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          uniforms: U,
          side: T.DoubleSide,
          vertexShader: `attribute vec4 at;uniform float t;varying float D;void main(){float s=at.w*6.28,f=t*(.5+at.w*.4);vec3 p=at.xyz;p.y=mod(p.y-t*(.42+at.w*.3),8.);p.x=mod(p.x+t*.55+sin(f+s)*.7+12.,24.)-12.;p.z+=cos(f*.8+s)*.6;
            float a=t*(1.5+at.w*2.)+s,b=t*(1.+at.w)+s*2.;vec3 v=position*.05;v.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz;v.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*v.xz;D=.85+.15*sin(a);gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);}`,
          fragmentShader: 'uniform vec3 tint;varying float D;void main(){gl_FragColor=vec4(pow(vec3(1.,.66,.77)*D*tint,vec3(1./2.2)),1.);}',
        }),
      );
      m.frustumCulled = false;
      scene.add(m);
    }

    // 네트: 가운데가 조금 처진다
    const netU = { hit: { value: new T.Vector3(0, 0, 0) } };
    {
      const top = (x) => PB.netH(x);
      const NW = W + 0.3,
        strip = (y0, y1, m, z = 0) => {
          const g = new T.PlaneGeometry(NW * 2, 1, 40, 6),
            p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i),
              v = p.getY(i) + 0.5;
            p.setY(i, mix(y0(x), y1(x), v));
          }
          const o = new T.Mesh(g, m);
          o.position.z = z;
          scene.add(o);
          return o;
        };
      const t = Player.canvas(64, 64, (g) => {
        g.strokeStyle = 'rgba(16,20,40,.92)';
        g.lineWidth = 9;
        g.strokeRect(0, 0, 64, 64);
      });
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(140, 17);
      const V =
          'uniform vec3 hit;varying vec2 V;void main(){V=uv;vec3 p=position;p.z+=hit.z*exp(-pow((p.x-hit.x)*1.2,2.))*(.35+.65*sin(uv.y*3.1416));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        net = strip(
          () => 0.06,
          top,
          new T.ShaderMaterial({
            uniforms: { ...netU, map: { value: t } },
            transparent: true,
            side: T.DoubleSide,
            depthWrite: false,
            vertexShader: V,
            fragmentShader:
              'uniform sampler2D map;varying vec2 V;void main(){vec4 c=texture2D(map,V*vec2(140.,17.));gl_FragColor=vec4(.07,.08,.16,max(c.a*.85,.1));}',
          }),
        );
      net.renderOrder = 3;
      const tape = (a, b, c) => {
        const o = strip(
          a,
          b,
          new T.ShaderMaterial({
            uniforms: { ...netU, c: { value: new T.Color(c) } },
            side: T.DoubleSide,
            vertexShader: V,
            fragmentShader: 'uniform vec3 c;varying vec2 V;void main(){gl_FragColor=vec4(pow(c*(.82+.18*V.y),vec3(1./2.2)),1.);}',
          }),
        );
        o.renderOrder = 4;
        o.castShadow = true;
        return o;
      };
      tape((x) => top(x) - 0.055, top, '#ffffff');
      const lam = (c) => basic({ color: c }),
        add = (g, c, x, y, z) => {
          const o = new T.Mesh(g, lam(c));
          o.position.set(x, y, z);
          o.castShadow = true;
          scene.add(o);
          return o;
        };
      add(new T.BoxGeometry(0.05, 0.82, 0.012), '#ffffff', 0, 0.44, 0); // 가운데 띠
      for (const s of [-1, 1]) {
        add(new T.CylinderGeometry(0.045, 0.045, 0.98, 14), '#23305c', s * (NW + 0.02), 0.49, 0);
        add(new T.SphereGeometry(0.06, 14, 10), '#ffd84a', s * (NW + 0.02), 0.99, 0);
        add(new T.BoxGeometry(0.12, 0.05, 0.9), '#23305c', s * (NW + 0.02), 0.03, 0);
      }
    }

    // 벤치, 물병, 공 바구니
    {
      const box = (w, h, d, c, x, y, z) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, d), basic({ color: c }));
        o.position.set(x, y, z);
        o.castShadow = true;
        scene.add(o);
        return o;
      };
      for (const s of [-1, 1])
        for (const z of [-4.2, 4.2]) {
          const x = s * 6.9;
          for (const i of [-0.16, 0, 0.16]) box(0.13, 0.05, 2.3, '#e8a860', x + i, 0.46, z);
          for (const q of [-0.9, 0.9]) box(0.42, 0.44, 0.07, '#39424a', x, 0.22, z + q);
          for (const [q, c] of [
            [-0.7, '#59c8ff'],
            [-0.5, '#ff8fb4'],
            [0.6, '#ffd84a'],
          ]) {
            const o = new T.Mesh(new T.CylinderGeometry(0.04, 0.045, 0.2, 10), basic({ color: c }));
            o.position.set(x, 0.59, z + q);
            scene.add(o);
          }
        }
      const bx = 5.1,
        bz = 7.9;
      box(0.5, 0.36, 0.5, '#ff5b57', bx, 0.42, bz);
      for (const [i, j] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        box(0.03, 0.62, 0.03, '#39424a', bx + i * 0.24, 0.31, bz + j * 0.24);
      const bm = new T.InstancedMesh(new T.SphereGeometry(0.05, 10, 8), basic({ color: '#e6ff3c' }), 30),
        o = new T.Object3D();
      for (let i = 0; i < 30; i++) {
        o.position.set(bx + (rnd() - 0.5) * 0.4, 0.6 + rnd() * 0.09, bz + (rnd() - 0.5) * 0.4);
        o.updateMatrix();
        bm.setMatrixAt(i, o.matrix);
      }
      scene.add(bm);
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
      for (let z = -9.6; z < 5; z += 0.78) {
        put(0, -8.2 + (rnd() - 0.5) * 0.3, z + rnd() * 0.25);
        put(1, 8.2 + (rnd() - 0.5) * 0.3, z + rnd() * 0.25);
      }
      for (let x = -7.6; x < 7.8; x += 0.86) put(x < 0 ? 0 : 1, x + rnd() * 0.25, -11.6 - rnd() * 0.35);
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

    const time = (k) => {
      const t = TIME[k];
      dome.material.map = skies[k] ||= sky(t);
      dome.material.needsUpdate = true;
      U.tint.value.set(...t.tint);
      for (const m of mats) m.color.copy(m.own).multiply(new T.Color(...t.tint));
      Player.LIGHT.sun.value.set(...t.sun).normalize();
    };
    time('day');
    return { U, netU, flat, makeCrowd, time };
  }
  return { build };
})();

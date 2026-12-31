// 경기장: 가을 운동회 날 학교 운동장. 하늘, 은행나무와 단풍, 깃발 줄, 큰 박, 바닥 그림을 모두 그 자리에서 그린다
const Court = (() => {
  'use strict';
  const T = THREE,
    PI = Math.PI,
    { W, L } = BV;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mix = (a, b, t) => a + (b - a) * t;

  // 시간대: 낮, 노을(결승), 아침(교실)
  const TIME = {
    day: { top: '#1f6fd6', mid: '#5fb2f0', low: '#e8f3ee', cloud: '#ffffff', under: '#bccdea', tint: [1, 1, 1], sun: [0.45, 0.8, 0.42] },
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
        [74, '#a9c4d8', 1],
        [48, '#c9a878', 5],
        [26, '#c98a4e', 9],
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
      box('#14716f', -FX, -FZ, FX, FZ);
      box('#ef7c3a', -W, -L, W, L);
      box('#f59a4c', -W, -1.98, W, 1.98);
      // 아크릴 바닥의 알갱이와 붓 자국
      for (let i = 0; i < 26000; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,10,40,.055)';
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
      }
      for (let i = 0; i < 240; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,.018)' : 'rgba(0,10,40,.02)';
        g.fillRect(rnd() * w, 0, 8 + rnd() * 46, h);
      }
      // 글씨: 코트 밖 양 끝
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,.17)';
      g.font = '150px "Black Han Sans",sans-serif';
      for (const k of [1, -1]) {
        g.save();
        g.translate(X(0), Z(k * 9.2));
        if (k < 0) g.rotate(PI);
        g.scale(1.35, 1);
        g.fillText(k > 0 ? '청 팀' : '백 팀', 0, 0);
        g.restore();
      }
      const q = 0.055;
      const ln = (x0, z0, x1, z1, c = '#ffffff') => box(c, x0, z0, x1, z1);
      // 배드민턴 코트 선. 쓰지 않는 선은 옅게
      const thin = 'rgba(255,255,255,.34)';
      for (const k of [-1, 1]) {
        ln(k * (W - 0.46) - 0.02, -L, k * (W - 0.46) + 0.02, L, thin);
        ln(-W, k * 1.98 - 0.02, W, k * 1.98 + 0.02, thin);
        ln(-0.02, k > 0 ? 1.98 : -L, 0.02, k > 0 ? L : -1.98, thin);
        ln(-W, k * (L - 0.76) - 0.025, W, k * (L - 0.76) + 0.025, 'rgba(255,255,255,.72)');
        ln(-W, k > 0 ? L - q : -L, W, k > 0 ? L : -L + q);
        ln(k > 0 ? W - q : -W, -L, k > 0 ? W : -W + q, L);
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
        g.fillStyle = ['#ffcf33', '#ffb01f', '#e8582c', '#ffe27a'][i % 4];
        g.beginPath();
        g.moveTo(0, 5);
        g.quadraticCurveTo(-8, 0, -6, -4);
        g.quadraticCurveTo(0, -8, 6, -4);
        g.quadraticCurveTo(8, 0, 0, 5);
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
    const lawn = (w, d, x, z) => (flat(w, d, basic({ color: '#a9b84e' }), x, z, -0.045).renderOrder = -8);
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
          const o = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 3.1, 8), basic({ color: '#3a5f8a' })),
            s = (i / n - 0.5) * len;
          o.position.set(x + Math.cos(ry) * s, 1.55, z - Math.sin(ry) * s);
          scene.add(o);
        }
        for (const y of [0.05, 3.05]) {
          const o = new T.Mesh(new T.BoxGeometry(len, 0.06, 0.06), basic({ color: '#3a5f8a' }));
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
      sign('가을 운동회 빅발리볼 한판', '#e23b57', '#fff8e6', 7.6, 0, 2.45, -FZ + 0.08, 0, 1.15);
      sign('다섯 번 안에 넘겨라!', '#ffd23c', '#1c2d63', 4.4, -6.4, 2.35, -FZ + 0.08, 0, 0.85);
      sign('두 번 이어 치기 금지!', '#1f56d8', '#ffffff', 4.4, 6.4, 2.35, -FZ + 0.08, 0, 0.85);
      sign('청팀 이겨라!', '#1f56d8', '#ffffff', 4.4, -FX + 0.08, 1.35, -7.6, PI / 2, 1);
      sign('백팀 이겨라!', '#ffffff', '#d23a4e', 4.4, FX - 0.08, 1.35, -7.6, -PI / 2, 1);
    }

    // 깃발 줄: 장대에서 장대로 늘어진 삼각 깃발
    {
      const cs = ['#e23b57', '#ffd23c', '#1f8fe0', '#ffffff', '#22a06b', '#ff8a2b'],
        pos = [],
        col = [],
        tip = [],
        c = new T.Color(),
        line = [];
      const rope = (a, b, sag, n) => {
        let p0 = null;
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            p = new T.Vector3().lerpVectors(a, b, u);
          p.y -= sag * 4 * u * (1 - u);
          if (p0) {
            line.push(p0.x, p0.y, p0.z, p.x, p.y, p.z);
            const m = p0.clone().lerp(p, 0.5),
              e = p.clone().sub(p0).multiplyScalar(0.4);
            c.set(cs[(i + ((a.x * 3) | 0) + 60) % 6]).convertSRGBToLinear();
            for (const [q, y] of [
              [-1, 0],
              [1, 0],
              [0, -0.62],
            ]) {
              pos.push(m.x + e.x * q, m.y + e.y * q + y, m.z + e.z * q);
              col.push(c.r, c.g, c.b);
              tip.push(y ? 1 : 0);
            }
          }
          p0 = p;
        }
      };
      const V = (x, y, z) => new T.Vector3(x, y, z),
        A = V(-5.2, 6.5, -10.6),
        B = V(5.2, 6.5, -10.6);
      rope(A, B, 0.8, 17);
      rope(A, V(-11.5, 5.2, -4), 0.9, 18);
      rope(B, V(11.5, 5.2, -4), 0.9, 18);
      rope(A, V(-12, 6, -14), 0.6, 15);
      rope(B, V(12, 6, -14), 0.6, 15);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('cc', new T.Float32BufferAttribute(col, 3));
      g.setAttribute('k', new T.Float32BufferAttribute(tip, 1));
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          uniforms: U,
          side: T.DoubleSide,
          vertexShader:
            'attribute vec3 cc;attribute float k;uniform float t;varying vec3 C;void main(){float s=sin(t*3.2+position.x*1.7+position.z);vec3 p=position;p.z+=k*(.12+.2*s);p.y+=k*.05*s;C=cc*(.9+.14*s*k);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
          fragmentShader: 'uniform vec3 tint;varying vec3 C;void main(){gl_FragColor=vec4(pow(C*tint,vec3(1./2.2)),1.);}',
        }),
      );
      m.frustumCulled = false;
      scene.add(m);
      const l = new T.BufferGeometry();
      l.setAttribute('position', new T.Float32BufferAttribute(line, 3));
      scene.add(new T.LineSegments(l, new T.LineBasicMaterial({ color: '#f4efe0' })));
    }

    // 큰 박: 이긴 팀 박이 갈라지며 색종이와 글이 쏟아진다
    const gourd = [-1, 1].map((k, i) => {
      const G = new T.Group(),
        col = i ? ['#f7f3ea', '#e23b57'] : ['#1f56d8', '#ffd23c'];
      const pole = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 6.6, 10), basic({ color: '#e9dcc0' }));
      pole.position.set(k * 5.2, 3.25, -10.6);
      scene.add(pole);
      const arm = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1.5, 8), basic({ color: '#e9dcc0' }));
      arm.rotation.z = PI / 2;
      arm.position.set(k * 4.5, 6.3, -10.6);
      scene.add(arm);
      G.position.set(k * 4.05, 6.05, -10.6);
      scene.add(G);
      const skin = basic({
          side: T.DoubleSide,
          map: Player.canvas(256, 128, (g) => {
            const r = g.createLinearGradient(0, 0, 0, 128);
            r.addColorStop(0, col[0]);
            r.addColorStop(1, i ? '#cdbfb0' : '#123a9e');
            g.fillStyle = r;
            g.fillRect(0, 0, 256, 128);
            g.fillStyle = col[1];
            g.fillRect(0, 54, 256, 20);
          }),
        }),
        ink = new T.MeshBasicMaterial({ color: '#1b1a24', side: T.BackSide }),
        half = [0, 1].map((h) => {
          const p = new T.Group(),
            o = new T.Mesh(new T.SphereGeometry(0.85, 24, 18, h ? -PI / 2 : PI / 2, PI), skin),
            e = new T.Mesh(new T.SphereGeometry(0.885, 24, 18, h ? -PI / 2 : PI / 2, PI), ink);
          o.position.y = e.position.y = -0.85;
          p.add(o, e);
          G.add(p);
          return p;
        }),
        ban = new T.Mesh(
          new T.PlaneGeometry(0.95, 2.9),
          basic({
            side: T.DoubleSide,
            map: Player.canvas(190, 580, (g) => {
              g.fillStyle = i ? '#e23b57' : '#ffd23c';
              g.fillRect(0, 0, 190, 580);
              g.fillStyle = i ? '#fff' : '#1c2d63';
              g.font = '132px "Black Han Sans",sans-serif';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              [...(i ? '백팀승리' : '청팀승리')].forEach((c, n) => g.fillText(c, 95, 80 + n * 142));
            }),
          }),
        );
      ban.geometry.translate(0, -1.45, 0);
      ban.position.y = -0.5;
      G.add(ban);
      return {
        G,
        open: 0,
        to: 0,
        update(dt, t) {
          this.open += (this.to - this.open) * (1 - Math.exp(-dt * 5));
          half[0].rotation.z = this.open * 1.25;
          half[1].rotation.z = -this.open * 1.25;
          G.rotation.z = Math.sin(t * 0.9 + i) * 0.03 * (1 - this.open * 0.5);
          ban.scale.y = Math.max(0.001, this.open);
          ban.visible = this.open > 0.05;
        },
      };
    });

    // 천막
    for (const [x, z, c] of [
      [-8.6, -16.2, '#1f56d8'],
      [8.8, -16.2, '#e23b57'],
    ]) {
      const top = new T.Mesh(new T.ConeGeometry(3.3, 1.3, 4), basic({ color: '#fffdf6' })),
        eave = new T.Mesh(new T.CylinderGeometry(3.32, 3.32, 0.42, 4, 1, true), basic({ color: c, side: T.DoubleSide }));
      top.position.set(x, 3.75, z);
      eave.position.set(x, 2.92, z);
      for (const o of [top, eave]) {
        o.rotation.y = PI / 4;
        scene.add(o);
      }
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const p = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.9, 6), basic({ color: '#d5d9de' }));
          p.position.set(x + i * 2.25, 1.4, z + j * 2.25);
          scene.add(p);
        }
    }

    // 은행나무와 단풍나무: 줄기와, 언제나 카메라를 보는 잎 뭉치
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
        HUE = [['#fff0a0', '#ffc526', '#d98a12'], ['#ffc06a', '#f0702a', '#b03a1c'], ['#ff9a7a', '#dc3f2c', '#8e2222']].map((h) => h.map((c) => new T.Color(c).convertSRGBToLinear()));
      seed = 21;
      const n = small ? 120 : 190;
      at.forEach(([x, z, s], ti) => {
        const [lit, midc, low] = HUE[[0, 1, 0, 0, 0, 2, 0, 1, 0, 0, 2, 0][ti]];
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
      });
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('io', new T.InstancedBufferAttribute(new Float32Array(info), 3));
      g.setAttribute('cc', new T.InstancedBufferAttribute(new Float32Array(col), 3));
      g.instanceCount = pos.length / 3;
      const tex = Player.canvas(256, 256, (g) => {
        // 잎 한 뭉치: 부채꼴 은행잎을 겹쳐 그린다. 붉은 칸은 밝기
        for (let i = 0; i < 46; i++) {
          const a = rnd() * 7,
            d = Math.sqrt(rnd()) * 88,
            r = 17 + rnd() * 12,
            v = 190 + rnd() * 65;
          g.save();
          g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
          g.rotate(rnd() * 7);
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.beginPath();
          g.moveTo(0, r * 0.9);
          g.quadraticCurveTo(-r * 1.2, r * 0.1, -r * 0.95, -r * 0.45);
          g.quadraticCurveTo(-r * 0.5, -r, 0, -r * 0.55);
          g.quadraticCurveTo(r * 0.5, -r, r * 0.95, -r * 0.45);
          g.quadraticCurveTo(r * 1.2, r * 0.1, 0, r * 0.9);
          g.fill();
          g.strokeStyle = `rgb(${(v * 0.8) | 0},${(v * 0.8) | 0},${(v * 0.8) | 0})`;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(0, r * 0.9);
          g.lineTo(0, -r * 0.4);
          g.stroke();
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

    // 흩날리는 잎
    {
      const n = small ? 60 : 110,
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
          vertexShader: `attribute vec4 at;uniform float t;varying float D,D2;void main(){D2=at.w;float s=at.w*6.28,f=t*(.5+at.w*.4);vec3 p=at.xyz;p.y=mod(p.y-t*(.42+at.w*.3),8.);p.x=mod(p.x+t*.55+sin(f+s)*.7+12.,24.)-12.;p.z+=cos(f*.8+s)*.6;
            float a=t*(1.5+at.w*2.)+s,b=t*(1.+at.w)+s*2.;vec3 v=position*.075;v.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz;v.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*v.xz;D=.85+.15*sin(a);gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);}`,
          fragmentShader: 'uniform vec3 tint;varying float D,D2;void main(){gl_FragColor=vec4(pow(mix(vec3(1.,.55,.05),vec3(.85,.16,.05),step(.72,D2))*D*tint,vec3(1./2.2)),1.);}',
        }),
      );
      m.frustumCulled = false;
      scene.add(m);
    }

    // 네트: 높이 1.55m, 아래는 트여 있다
    const netU = { hit: { value: new T.Vector3(0, 0, 0) } };
    {
      const top = (x) => BV.NET;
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
          () => BV.NET - 0.76,
          top,
          new T.ShaderMaterial({
            uniforms: { ...netU, map: { value: t } },
            transparent: true,
            side: T.DoubleSide,
            depthWrite: false,
            vertexShader: V,
            fragmentShader:
              'uniform sampler2D map;varying vec2 V;void main(){vec4 c=texture2D(map,V*vec2(96.,11.));gl_FragColor=vec4(.07,.08,.16,max(c.a*.85,.1));}',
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
      tape((x) => top(x) - 0.075, top, '#ffffff');
      const lam = (c) => basic({ color: c }),
        add = (g, c, x, y, z) => {
          const o = new T.Mesh(g, lam(c));
          o.position.set(x, y, z);
          o.castShadow = true;
          scene.add(o);
          return o;
        };
      for (const s of [-1, 1]) {
        add(new T.CylinderGeometry(0.045, 0.045, 1.62, 14), '#e23b57', s * (NW + 0.02), 0.81, 0);
        add(new T.SphereGeometry(0.075, 14, 10), '#ffd23c', s * (NW + 0.02), 1.65, 0);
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
    }

    // 응원단: 선수 모형을 찍어 종이 인형처럼 세운다
    const makeCrowd = () => {
      const N = small ? 4 : 8,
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
          ['#2459d6', '#ffffff', '#1c2d63'],
          ['#ffffff', '#e23b57', '#1c2d63'],
          ['#4b8cf0', '#ffd23c', '#1c2d63'],
          ['#fff6e4', '#e23b57', '#6a2436'],
          ['#1f56d8', '#ffd23c', '#15245a'],
          ['#ffffff', '#ff8a2b', '#1c2d63'],
          ['#7fb4ff', '#ffffff', '#1c2d63'],
          ['#fdf3f0', '#c22f3e', '#3a2030'],
        ];
        const made = [];
        for (let i = 0; i < N; i++) {
          const k = kit[i],
            d = Player.make(
              { hair: (i * 3 + 1) % 4, hc: (i * 5 + 1) % 6, skin: i % 3, num: '', cap: 0 },
              { base: k[0], trim: k[1], short: k[2], pat: 0 },
            );
          d.gear.tint(i % 2 ? '#ffffff' : '#1f56d8');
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
      const put = (side, x, z) => at.push([x, 0, z, ((rnd() * (N >> 1)) | 0) * 2 + side, side, rnd()]);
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
    return { U, netU, flat, makeCrowd, time, gourd };
  }
  return { build };
})();

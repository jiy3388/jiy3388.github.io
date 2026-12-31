// 화면과 조작. 규칙은 engine.js, 선수는 players.js, 코트는 court.js, 교실의 글은 lesson.js
(async () => {
  'use strict';
  const T = THREE,
    { W, L, S, LD } = BM,
    { abs, min, max, hypot, sin, cos, exp, PI } = Math,
    $ = (i) => document.getElementById(i),
    clamp = (v, a, b) => max(a, min(b, v)),
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    small = min(screen.width, screen.height) < 700,
    query = new URLSearchParams(location.search);
  const store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('bm.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('bm.' + k, JSON.stringify(v));
      } catch {}
    },
  };
  const play = (k, a) => Sound.play(k, a);

  // ---- 글과 색 ----
  const TEAM = [
    { name: '우리', base: '#ffc928', trim: '#1d2754', short: '#1d2754', line: '#ffffff', num: '#1d2754', cap: '#ffffff', pad: ['#ffffff', '#ff5a2c'], css: '#ffc928' },
    { name: '상대', base: '#2f7fe6', trim: '#ffffff', short: '#173a7c', line: '#bcd8ff', num: '#ffffff', cap: '#ffffff', pad: ['#dfeaff', '#7fd6ff'], css: '#2468d8' },
  ];
  const CUP = [
    { name: '도토리 팀', say: '배드민턴을 막 시작했어요', level: 'easy', base: '#f2e2c4', trim: '#8a5a2b', short: '#5b3a1c', num: '#7a4a1e', css: '#8a5a2b', pad: ['#fff2d8', '#8a5a2b'] },
    { name: '은하수 팀', say: '발이 빨라요', level: 'normal', tune: { sp: 3.8, err: 0.085, hit: 0.25 }, base: '#e4f4ff', trim: '#2f86e0', short: '#1c4a86', num: '#1f62b0', css: '#1f6fc8', pad: ['#ffffff', '#2f86e0'] },
    { name: '단풍 팀', say: '네트 앞이 무서워요', level: 'normal', tune: { sp: 4.2, err: 0.064, smart: 0.6 }, base: '#d8382e', trim: '#ffffff', short: '#5a1420', num: '#ffffff', css: '#c9302a', pad: ['#ffe2d8', '#d8382e'] },
    { name: '번개 팀', say: '지난 대회 우승 팀! 스매시를 조심해요', level: 'hard', time: 'dusk', base: '#2b2438', trim: '#ffd23c', short: '#17131f', num: '#ffd23c', css: '#3a2f50', pad: ['#ffd23c', '#2b2438'] },
  ];
  const SAY = ['스매시가 시원한 공격수', '어디로 올지 모르는 두뇌파', '끝까지 뛰는 에너지 대장', '네트 앞을 지키는 헤어핀 장인'];
  const WHY = {
    net: ['네트에 걸렸어요', '셔틀콕은 네트를 넘어가야 해요.'],
    out: ['아웃!', '셔틀콕이 코트 선 밖에 떨어졌어요.'],
    serveOut: ['서브 아웃!', '서브 구역 밖에 떨어졌어요.'],
    serveShort: ['서브가 짧아요!', '서브는 앞쪽 선(쇼트 서비스 라인)을 넘겨야 해요.'],
    serveWrong: ['대각선이 아니에요', '서브는 대각선 맞은편 코트로 넣어요.'],
    floor: ['바닥에 떨어졌어요', '셔틀콕이 코트 안에 떨어지기 전에 쳐야 해요.'],
  };
  const TIP = {
    net: '네트에 자주 걸렸다면 낮은 공은 클리어로 높이 올려 봐요.',
    out: '자주 길게 나갔다면 고리가 딱 겹칠 때를 조금 더 기다려 봐요.',
    serveShort: '서브는 바늘이 초록 칸에 왔을 때 치면 알맞게 들어가요.',
    serveOut: '서브할 때 바늘이 빨간 칸까지 가기 전에 쳐요.',
    '': '높은 공은 스매시, 네트 앞 공은 헤어핀, 급하면 하이클리어! 공 높이를 보고 골라 봐요.',
  };
  const opt = Object.assign({ hair: 0, doubles: true, level: 'easy', target: 11 }, store.get('opt', {}));
  if (!BM.CAP[opt.target]) opt.target = 11;
  const saved = Object.assign({ done: [], cup: 0, champ: 0 }, store.get('save', {}));
  const keep = () => (store.set('opt', opt), store.set('save', saved));

  // ---- 준비 ----
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(44, 1, 0.2, 150);
  scene.background = new T.Color('#e6d3b0');
  scene.add(new T.HemisphereLight('#ffffff', '#c79a62', 0.9));
  const sun = new T.DirectionalLight('#fff3dc', 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -10, near: 5, far: 50 });
  sun.shadow.bias = -0.002;
  scene.add(sun);
  const people = Player.load();
  people.catch(() => {});
  if (document.fonts)
    await Promise.race([
      Promise.all([
        document.fonts.load('60px "Black Han Sans"', '우리들의 배드민턴 한판짝수는 오른쪽, 홀수왼쪽선에 닿으면 인내 공은 크게“마이!”끝나면 악수스매시드롭하이클리어언더헤어핀'),
        document.fonts.load('60px "Do Hyeon"', '0123456789'),
      ]).catch(() => {}),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  await people;
  const court = Court.build(scene, R, small);
  const relight = () => sun.position.copy(Player.LIGHT.sun.value).multiplyScalar(26);
  relight();

  // ---- 선수 ----
  const CH = Player.CHAR,
    HAIR2 = [5, 4, 0, 4];
  const soft = Player.canvas(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(8,14,60,.55)');
    r.addColorStop(1, 'rgba(8,14,60,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const blob = (s) => {
    const o = court.flat(s, s, new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }), 0, 0, 0.011);
    o.renderOrder = -4;
    return o;
  };
  const looks = [0, 1, 2, 3].map(() => ({}));
  function cast(foe) {
    const a = opt.hair,
      set = (i, h, own) => Object.assign(looks[i], { hair: h, hc: own ? CH[h].hc : HAIR2[h], skin: own ? CH[h].skin : (CH[h].skin + 1) % 3, num: own ? CH[h].num : [10, 7, 12, 9][h], cap: h === 0 || h === 3 });
    set(0, a, true);
    set(1, [1, 3, 0, 2][a], true);
    const f = foe ?? 1;
    set(2, (a + f + 1) % 4, false);
    set(3, (a + f + 3) % 4, false);
  }
  cast();
  const dolls = looks.map((l, i) => {
    const d = Player.make(l, TEAM[i >> 1]);
    Object.assign(d, { shadow: blob(0.9), yaw: i < 2 ? PI : 0, act: '', at: 9, kt: 0, to: new T.Vector3(), w: 0, side: 1 });
    scene.add(d.g);
    return d;
  });
  let foe = TEAM[1];
  function wear() {
    dolls.forEach((d, i) => {
      const k = i < 2 ? TEAM[0] : foe;
      d.dress(looks[i], k);
      d.gear.tint(k.pad[0], k.pad[1], k.cap || k.trim, looks[i].cap);
    });
    document.documentElement.style.setProperty('--them', foe.css);
  }
  wear();
  const ump = Player.make({ ref: 1 });
  ump.g.position.set(-(W + 1.15), 0, 0);
  ump.g.rotation.y = PI / 2;
  ump.sh = blob(0.9);
  ump.sh.position.set(-(W + 1.15), 0.011, 0);
  ump.act = 'stand';
  ump.t = 0;
  scene.add(ump.g);
  const crowd = court.makeCrowd();
  R.domElement.addEventListener('webglcontextrestored', () => setTimeout(crowd.bake, 0));

  // ---- 셔틀콕 ---- 코르크가 앞, 깃털 열여섯 장이 뒤. 잘 보이게 실제보다 크게 그린다. 모형은 +y 가 코르크 쪽
  const orb = new T.Group(),
    orbS = blob(0.34);
  {
    const lit = (o, body) =>
        new T.ShaderMaterial({
          uniforms: { sun: Player.LIGHT.sun },
          vertexShader: 'varying vec3 N;varying vec2 V;varying float Y;void main(){V=uv;Y=position.y;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `uniform vec3 sun;varying vec3 N;varying vec2 V;varying float Y;void main(){vec3 n=normalize(gl_FrontFacing?N:-N);float d=smoothstep(-.3,.5,dot(n,sun));${body}gl_FragColor=vec4(pow(c*mix(vec3(.66,.7,.86),vec3(1.06),d),vec3(1./2.2)),1.);}`,
          ...o,
        }),
      // 깃털: 끝은 둥글게 갈라지고, 아래쪽은 깃대만 보이며 실이 두 줄 돈다
      skirt = lit(
        { side: T.DoubleSide },
        'float f=fract(V.x*16.)-.5,h=V.y;float tip=1.-.16*pow(abs(f)*2.,2.);if(h>tip)discard;float w=mix(.10,.5,smoothstep(.22,.5,h));bool th=abs(h-.24)<.022||abs(h-.36)<.022;if(abs(f)>w&&!th)discard;vec3 c=vec3(.98)-.2*smoothstep(.36,.5,abs(f))-.22*smoothstep(.05,.0,abs(f))*step(h,.86);if(th)c=vec3(.95,.3,.2);if(!gl_FrontFacing)c*=.8;',
      ),
      cork = lit({}, 'vec3 c=Y<.004?vec3(.03,.42,.26):vec3(.97,.95,.88);'),
      ink = new T.MeshBasicMaterial({ color: '#1a2036', side: T.BackSide }),
      H = 0.112,
      cone = (r0, r1, h, m, y) => {
        const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 32, 1, true), m);
        o.position.y = y;
        orb.add(o);
        return o;
      };
    // CylinderGeometry 의 위(+y)가 uv 1. 깃털 끝이 -y 라서 뒤집어 놓는다
    const sk = cone(0.056, 0.021, H, skirt, -H / 2);
    sk.rotation.x = PI;
    sk.castShadow = true;
    const si = cone(0.0615, 0.026, H * 1.03, ink, -H / 2);
    si.rotation.x = PI;
    const ck = new T.Mesh(new T.LatheGeometry([[0, 0.034], [0.012, 0.031], [0.02, 0.023], [0.0225, 0.012], [0.0225, -0.008], [0, -0.008]].map((v) => new T.Vector2(...v)).reverse(), 20), cork);
    ck.castShadow = true;
    const ci = new T.Mesh(new T.SphereGeometry(0.0285, 16, 12), ink);
    ci.scale.y = 1.12;
    ci.position.y = 0.0085;
    orb.add(ck, ci);
  }
  const UP = new T.Vector3(0, 1, 0),
    nose = new T.Vector3(0, -1, 0),
    aimQ = new T.Quaternion();
  scene.add(orb);
  // 꼬리
  const TR = 20,
    tp0 = new Float32Array(TR * 6),
    tcol = new Float32Array(TR * 8),
    tg = new T.BufferGeometry(),
    past = [];
  {
    const ix = [];
    for (let i = 0; i < TR - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    tg.setAttribute('position', new T.BufferAttribute(tp0, 3));
    tg.setAttribute('color', new T.BufferAttribute(tcol, 4));
    tg.setIndex(ix);
  }
  const trail = new T.Mesh(tg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
  trail.frustumCulled = false;
  scene.add(trail);
  let heat = 0;

  // 가을 대회 우승컵
  const trophy = new T.Group();
  {
    const gold = new T.MeshPhongMaterial({ color: '#e8a010', specular: '#fff3c0', shininess: 70, emissive: '#5a3400' }),
      add = (g, y, mat = gold) => {
        const o = new T.Mesh(g, mat);
        o.position.y = y;
        o.castShadow = true;
        trophy.add(o);
        return o;
      };
    const V = [[0, 0], [0.13, 0], [0.12, 0.03], [0.04, 0.07], [0.035, 0.17], [0.07, 0.2], [0.17, 0.31], [0.2, 0.46], [0.205, 0.5], [0.18, 0.5], [0.15, 0.34], [0, 0.25]];
    add(new T.LatheGeometry(V.map((v) => new T.Vector2(...v)), 28), 0.72);
    for (const s of [-1, 1]) {
      const h = add(new T.TorusGeometry(0.085, 0.017, 8, 20), 1.08);
      h.position.x = s * 0.22;
    }
    add(new T.BoxGeometry(0.62, 0.72, 0.5), 0.36, new T.MeshLambertMaterial({ color: '#ffffff' }));
    add(new T.BoxGeometry(0.64, 0.12, 0.52), 0.6, new T.MeshLambertMaterial({ color: '#ff5b57' }));
    trophy.position.set(0, 0, 3.7);
    trophy.visible = false;
    scene.add(trophy);
  }

  // ---- 표시 ---- 칠 때를 알려 주는 고리, 떨어질 자리, 서브 넣을 칸
  const ringTex = (w) =>
      Player.canvas(256, 256, (g) => {
        g.lineWidth = w;
        g.strokeStyle = '#fff';
        g.beginPath();
        g.arc(128, 128, 122 - w / 2, 0, 7);
        g.stroke();
      }),
    sprite = (map, o = 9) => {
      const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
      s.visible = false;
      s.renderOrder = o;
      scene.add(s);
      return s;
    };
  const cueIn = sprite(ringTex(26)),
    cueOut = sprite(ringTex(18)),
    popS = sprite(ringTex(12));
  popS.life = 0;
  const pad = (w, d, c, o) => {
    const m = court.flat(w, d, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }), 0, 0, 0.013);
    m.renderOrder = -4;
    m.visible = false;
    return m;
  };
  const box = pad(1, 1, '#ffe45c', 0.4);
  const disc = (r0, r1, c) => {
    const m = new T.Mesh(new T.RingGeometry(r0, r1, 40), new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false }));
    m.rotation.x = -PI / 2;
    m.position.y = 0.016;
    m.renderOrder = -3;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const mine = disc(0.4, 0.47, '#ffffff'),
    spot = disc(0.1, 0.17, '#ffffff'),
    dent = disc(0.02, 0.13, '#0b1550'),
    aimD = disc(0.12, 0.24, '#ffffff'),
    fall = disc(0.16, 0.24, '#ffd84a');
  dent.life = 0;

  // 튀는 알갱이와 꽃잎
  const NB = 120,
    bits = Array.from({ length: NB }, () => ({ life: 0, p: new T.Vector3(), v: new T.Vector3(), s: 1, r: 0 })),
    bm = new T.InstancedMesh(new T.PlaneGeometry(0.08, 0.06), new T.MeshBasicMaterial({ side: T.DoubleSide }), NB),
    o3 = new T.Object3D(),
    col = new T.Color();
  bm.frustumCulled = false;
  for (let i = 0; i < NB; i++) bm.setColorAt(i, col);
  scene.add(bm);
  const burst = (x, y, z, n, cs, pow = 3, s = 1) => {
    if (calm) n >>= 2;
    for (let i = 0; i < NB && n > 0; i++) {
      const b = bits[i];
      if (b.life > 0) continue;
      n--;
      b.life = 0.4 + Math.random() * 0.8;
      b.s = s * (0.5 + Math.random());
      b.p.set(x, y, z);
      b.v.set((Math.random() - 0.5) * pow, (Math.random() - 0.2) * pow, (Math.random() - 0.5) * pow);
      b.r = Math.random() * 6;
      bm.setColorAt(i, col.set(cs[(Math.random() * cs.length) | 0]).convertSRGBToLinear());
      bm.instanceColor.needsUpdate = true;
    }
  };

  // ---- 상태 ----
  let mode = 'hub', // hub, pose(교실 보기), play
    m = null,
    cup = -1,
    cls = null, // 교실 { id, at, ok, frozen }
    paused = false,
    clock = 0,
    shake = 0,
    punch = 0,
    snap = true,
    poseNow = null,
    endAt = 0;

  // ---- 조작 ----
  const keys = {},
    st = { x: 0, y: 0 };
  const touchOn = () => document.body.classList.add('touch');
  if (matchMedia('(pointer: coarse)').matches) touchOn();
  const act = (k) => {
    if (mode !== 'play' || paused || !m) return;
    if (cls && cls.frozen) cls.frozen = false;
    m.press(k);
  };
  const KEY = { Space: 'drive', KeyJ: 'drive', Enter: 'drive', KeyK: 'drop', KeyL: 'clear' };
  addEventListener('keydown', (e) => {
    keys[e.code] = 1;
    if (mode !== 'play') return;
    if (KEY[e.code] && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      if (!e.repeat) act(KEY[e.code]);
    }
    if (/^Arrow/.test(e.code)) e.preventDefault();
    if (e.code === 'Escape' && !e.repeat) pause();
  });
  addEventListener('keyup', (e) => (keys[e.code] = 0));
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = 0;
  });
  for (const [id, k] of [
    ['pHit', 'drive'],
    ['pDink', 'drop'],
    ['pLob', 'clear'],
  ])
    $(id).addEventListener('pointerdown', (e) => {
      e.preventDefault();
      act(k);
    });
  {
    const s = $('stick'),
      n = s.firstElementChild;
    let id = null;
    const go = (e) => {
      const r = s.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / (r.width * 0.42),
        y = -(e.clientY - r.top - r.height / 2) / (r.height * 0.42);
      const d = hypot(x, y);
      if (d > 1) (x /= d), (y /= d);
      if (d < 0.18) x = y = 0;
      st.x = x;
      st.y = y;
      n.style.transform = `translate(${x * 40}px,${-y * 40}px)`;
    };
    s.addEventListener('pointerdown', (e) => {
      id = e.pointerId;
      s.setPointerCapture(id);
      go(e);
    });
    s.addEventListener('pointermove', (e) => e.pointerId === id && go(e));
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      st.x = st.y = 0;
      n.style.transform = '';
    };
    s.addEventListener('pointerup', up);
    s.addEventListener('pointercancel', up);
  }
  addEventListener('pointerdown', (e) => {
    Sound.start();
    if (e.pointerType === 'touch') touchOn();
  });
  addEventListener('keydown', () => Sound.start());
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- 창 ----
  function sheet(html, side, on = {}) {
    const el = $('sheet');
    el.hidden = !html;
    el.classList.toggle('side', !!side);
    if (!html) return;
    $('sheetIn').innerHTML = html;
    $('sheetIn').scrollTop = 0;
    for (const b of $('sheetIn').querySelectorAll('[data-a]'))
      b.addEventListener('click', () => {
        play('tap');
        on[b.dataset.a](b);
      });
  }
  const btn = (a, t, c = 'go') => `<button type="button" class="${c}" data-a="${a}">${t}</button>`;
  function hub() {
    mode = 'hub';
    m = cls = poseNow = null;
    cup = -1;
    paused = false;
    snap = true;
    foe = TEAM[1];
    cast();
    wear();
    court.time('day');
    relight();
    $('hud').hidden = true;
    $('hub').hidden = false;
    sheet('');
    $('wName').textContent = Player.NAMES[opt.hair];
    $('wSay').textContent = SAY[opt.hair];
    $('mClassS').textContent = saved.done.length ? `${saved.done.length} / ${Lesson.order.length} 배웠어요` : '처음이라면 여기부터!';
    $('mCupS').textContent = saved.champ ? `우승 ${saved.champ}번` : saved.cup ? `${CUP[saved.cup].name} 차례` : '네 팀을 이겨라';
    for (const [b, o] of [
      ['bMus', Music],
      ['bSnd', Sound],
    ])
      $(b).setAttribute('aria-pressed', o.on);
    Music.play('title');
    Music.duck(false);
    Sound.crowd(0);
  }
  const turn = (d) => {
    opt.hair = (opt.hair + d + 4) % 4;
    keep();
    play('tap');
    hub();
    snap = false;
    burst(0.4, 1.4, 3, 30, ['#ff9d3c', '#ffffff', '#ffd84a'], 4);
  };
  $('wPrev').onclick = () => turn(-1);
  $('wNext').onclick = () => turn(1);
  $('bMus').onclick = () => {
    Music.toggle();
    $('bMus').setAttribute('aria-pressed', Music.on);
  };
  $('bSnd').onclick = () => {
    Sound.toggle();
    $('bSnd').setAttribute('aria-pressed', Sound.on);
  };
  $('mGame').onclick = () => (play('tap'), setup());
  $('mCup').onclick = () => (play('tap'), cupSheet());
  $('mClass').onclick = () => (play('tap'), classSheet());

  function setup() {
    $('hub').hidden = true;
    const P = (k, n, l) =>
      `<div class="pick"><span>${n}</span><div>${l.map(([v, t]) => `<button type="button" data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${opt[k] === v}">${t}</button>`).join('')}</div></div>`;
    sheet(
      `<h2>바로 경기</h2>${P('doubles', '인원', [
        [true, '복식 2:2'],
        [false, '단식 1:1'],
      ])}${P('level', '상대', [
        ['easy', '쉬움'],
        ['normal', '보통'],
        ['hard', '어려움'],
      ])}${P('target', '점수', [
        [11, '11점'],
        [15, '15점'],
        [25, '25점'],
      ])}<p>${{ 11: '가을 대회와 같은 점수예요.', 15: '2027년부터 국제 대회 한 게임이 15점이에요.', 25: '학교스포츠클럽대회 중·고등부 점수예요(2026 서울).' }[opt.target]} 두 점 앞서야 이기고, 듀스는 ${BM.CAP[opt.target]}점까지예요.</p><div class="row">${btn('back', '뒤로', 'sub')}${btn('go', '경기 시작')}</div>`,
      true,
      {
        back: hub,
        go: () => start(),
        set: (b) => {
          const v = JSON.parse(/^[a-z]+$/.test(b.dataset.v) && !/true|false/.test(b.dataset.v) ? `"${b.dataset.v}"` : b.dataset.v);
          opt[b.dataset.k] = v;
          keep();
          setup();
        },
      },
    );
  }
  function cupSheet() {
    $('hub').hidden = true;
    sheet(
      `<h2>가을 대회<small>복식 11점 경기, 네 팀을 차례로 이기면 우승!</small></h2><div class="list">${CUP.map(
        (c, i) =>
          `<button type="button" data-a="go" data-i="${i}" class="${i < saved.cup ? 'done' : i === saved.cup ? 'on' : ''}" ${i > saved.cup ? 'disabled' : ''}><b>${c.name}</b>${i < saved.cup ? '이겼어요!' : c.say}</button>`,
      ).join('')}</div><div class="row">${btn('back', '뒤로', 'sub')}${btn('now', CUP[saved.cup].name + '과 겨루기')}</div>`,
      true,
      { back: hub, now: () => start(saved.cup), go: (b) => start(+b.dataset.i) },
    );
  }

  // ---- 경기 ----
  function start(c = -1) {
    cup = c;
    cls = null;
    const q = CUP[c];
    foe = q ? { ...TEAM[1], ...q, line: q.trim, cap: q.trim } : TEAM[1];
    cast(q ? c : 1);
    wear();
    court.time(q && q.time ? q.time : 'day');
    relight();
    m = new BM.Match({ doubles: q ? true : opt.doubles, level: q ? q.level : opt.level, target: q ? 11 : opt.target, tune: q && q.tune, first: 0, auto: query.has('auto') });
    if (query.has('score')) m.score = query.get('score').split(',').map(Number);
    enter();
    $('foeN').textContent = q ? q.name : '상대';
    Music.play(q && q.time ? 'final' : 'match');
    board();
  }
  function enter() {
    mode = 'play';
    paused = false;
    snap = true;
    past.length = 0;
    poseNow = null;
    $('hub').hidden = true;
    $('hud').hidden = false;
    $('judge').className = $('call').className = $('shot').className = '';
    $('board').hidden = !!cls;
    sheet('');
    Music.duck(false);
    if (document.activeElement) document.activeElement.blur();
  }
  function pause() {
    if (mode !== 'play' || paused || (m.phase === 'over' && !cls)) return;
    paused = true;
    Music.duck(true);
    sheet(`<h2>잠깐 쉬어요</h2><p>${touchText()}</p><div class="row">${btn('quit', '그만하기', 'sub')}${btn('on', '이어서 하기')}</div>`, false, {
      quit: () => (cls ? classSheet() : hub()),
      on: () => {
        paused = false;
        sheet('');
        Music.duck(false);
      },
    });
  }
  const touchText = () =>
    document.body.classList.contains('touch')
      ? '왼쪽 스틱으로 움직이고, 칠 때 스틱을 기울인 쪽으로 공이 가요. 손을 떼면 선수가 알아서 셔틀콕 쪽으로 가요. 단추 이름은 셔틀콕 높이에 따라 바뀌어요.'
      : '방향키로 움직이고, 칠 때 누른 방향으로 공이 가요. 스페이스는 세게(스매시), K는 살살(드롭, 헤어핀), L은 높이(클리어)예요.';
  $('bPause').onclick = pause;
  document.addEventListener('visibilitychange', () => document.hidden && mode === 'play' && pause());

  function board() {
    if (!m) return;
    $('s0').textContent = m.score[0];
    $('s1').textContent = m.score[1];
    document.querySelector('.us').classList.toggle('sv', m.serveTeam === 0);
    document.querySelector('.them').classList.toggle('sv', m.serveTeam === 1);
    $('srvN').innerHTML = '서브';
  }
  const re = (el, c) => {
    el.className = '';
    void el.offsetWidth;
    el.className = c;
  };
  const word = (t, q) => {
    $('word').textContent = t;
    re($('word'), `on p${q}`);
  };
  let hintT = 0;
  const hint = (t, s = 2) => {
    if ($('hint').dataset.t !== t) $('hint').innerHTML = $('hint').dataset.t = t;
    $('hint').classList.add('on');
    hintT = s;
  };

  function result() {
    const win = m.winner === 0,
      s = m.stat,
      bad = Object.entries(s.faults).sort((a, b) => b[1] - a[1])[0],
      last = cup === CUP.length - 1 && win;
    if (cup >= 0 && win && cup === saved.cup) {
      saved.cup = last ? 0 : saved.cup + 1;
      if (last) saved.champ++;
      keep();
    }
    const next = cup >= 0 && win && !last;
    sheet(
      `<h2>${last ? '가을 대회 우승!' : win ? '이겼어요!' : '아쉽게 졌어요'}<small>${m.score[0]} 대 ${m.score[1]}</small></h2>
      <div class="stats"><div><b>${s.longest}</b>가장 긴 랠리</div><div><b>${s.perfect}</b>딱 맞은 공</div><div><b>${s.fast ? Math.round(s.fast) : '-'}</b>스매시 최고 시속(km)</div></div>
      <p>${TIP[bad ? bad[0] : ''] || TIP['']}</p>
      <div class="row">${btn('home', '처음으로', 'sub')}${btn('again', next ? '다음 팀!' : last ? '한 번 더' : '다시 하기')}</div>`,
      true,
      { home: hub, again: () => (next ? start(cup + 1) : last ? cupSheet() : start(cup)) },
    );
  }

  // ---- 교실 ----
  function classSheet() {
    mode = 'pose';
    cls = m = null;
    foe = TEAM[1];
    court.time('day');
    relight();
    poseNow = ['bready', 'stand', 0.5, ''];
    $('hub').hidden = $('hud').hidden = true;
    Music.play('title');
    Music.duck(false);
    sheet(
      `<h2>배드민턴 교실<small>보고, 해 보고, 맞혀 봐요</small></h2><div class="list">${Lesson.order
        .map((k, i) => `<button type="button" data-a="go" data-k="${k}" class="${saved.done.includes(k) ? 'done' : ''}"><b>${i + 1}. ${Lesson[k].name}</b>${Lesson[k].key}</button>`)
        .join('')}</div>${btn('back', '처음으로', 'sub')}`,
      true,
      { back: hub, go: (b) => see(b.dataset.k, 0) },
    );
  }
  function see(id, n) {
    const l = Lesson[id],
      B = l.map,
      q = (B || l.see)[n],
      end = n === (B || l.see).length - 1;
    mode = 'pose';
    $('hud').hidden = true;
    poseNow = B ? ['shoulder', 'stand', -0.4, ''] : [q[0], q[2], q[3], q[4] || ''];
    poseNow.t = 0;
    sheet(
      `<h2>${l.name}<small>${l.key}</small></h2>${B ? (q[2] ? `<div class="bigN">${q[2]}</div>` : '') + Lesson.draw(q[0]) : ''}<p>${n + 1}. ${q[1]}</p><div class="row">${btn('back', n ? '이전' : '목록', 'sub')}${btn('next', !end ? '다음' : l.drill ? '해 보기!' : '퀴즈!')}</div>`,
      true,
      { back: () => (n ? see(id, n - 1) : classSheet()), next: () => (!end ? see(id, n + 1) : l.drill ? drill(id) : quiz(id, 0)) },
    );
  }
  function drill(id) {
    const D = Lesson[id].drill;
    cls = { id, ok: 0, n: D.n, state: '', t: 0, frozen: false, tries: 0 };
    m = new BM.Match({ doubles: false, level: 'easy', target: 99, first: 0, drill: cls, tune: { gauge: 2.1, slow: 0.62 } });
    m.hold = true;
    m.auto = query.has('auto');
    $('foeN').textContent = '선생님';
    enter();
    if (D.feed) {
      m.phase = 'dead';
      cls.state = 'next';
      cls.t = 1.4;
    }
    call(`${D.goal}`, 1.8, `${D.n}번 성공하면 통과!`);
    Music.play('match');
  }
  function drillEnd(ok, why) {
    if (!cls || cls.state) return;
    cls.state = 'next';
    cls.t = ok ? 1.3 : 2.3;
    cls.tries++;
    if (ok) {
      cls.ok++;
      play('good');
      crowd.hype[0] = 0.8;
      judge(['좋아요!', '바로 그거예요!', '완벽해요!'][min(2, cls.ok - 1)], `${cls.ok} / ${cls.n}`, '#17876f');
      ump.act = 'cheer';
      ump.t = 1.4;
      dolls[0].act = 'fist';
      dolls[0].at = 0;
    } else {
      play('dull');
      const w = { short: ['조금 짧아요', '상대 코트 뒤쪽 선 가까이 보내 봐요.'], long: ['조금 길어요', '드롭 단추로 살살, 네트 앞에 떨어뜨려요.'], soft: ['스매시로!', '높이 떴을 때 치기를 눌러 내리꽂아요.'], miss: ['한 번 더!', '바깥 고리가 안쪽 고리와 겹칠 때 눌러요.'] }[why] || WHY[why] || ['한 번 더!', '고리가 겹칠 때 눌러 봐요.'];
      judge(w[0], w[1], '#1d2754');
    }
  }
  function drillTick(dt) {
    if (cls.state !== 'next') return;
    cls.t -= dt;
    if (cls.t > 0) return;
    $('judge').className = '';
    if (cls.ok >= cls.n) {
      const id = cls.id;
      cls.state = 'done';
      return quiz(id, 0);
    }
    cls.state = '';
    if (Lesson[cls.id].drill.feed) m.feed(Lesson[cls.id].drill.feed);
    else m.begin();
    past.length = 0;
  }
  function quiz(id, n) {
    const l = Lesson[id],
      [q, a, why] = l.quiz[n];
    mode = 'pose';
    cls = m = null;
    poseNow = ['shoulder', 'stand', -0.4, ''];
    $('hud').hidden = true;
    const o = a.map((t, i) => [t, i]).sort(() => Math.random() - 0.5);
    const show = (wrong) =>
      sheet(
        `<h2>퀴즈<small>${n + 1} / ${l.quiz.length}</small></h2><p>${q}</p><div class="opts">${o
          .map(([t, i]) => `<button type="button" data-a="pick" data-i="${i}" class="${wrong === undefined ? '' : i === 0 && wrong === 0 ? 'yes' : i === wrong ? 'no' : ''}">${t}</button>`)
          .join('')}</div>${wrong === 0 ? `<p>맞아요! ${why}</p>${btn('next', n + 1 < l.quiz.length ? '다음 문제' : '마치기')}` : wrong > 0 ? '<p>한 번 더 생각해 봐요.</p>' : ''}`,
        true,
        {
          pick: (b) => {
            const i = +b.dataset.i;
            if (wrong === 0) return;
            play(i ? 'dull' : 'good');
            if (!i) {
              poseNow = ['cheer', 'shoulder', 0.2, ''];
              poseNow.t = 0;
            }
            show(i);
          },
          next: () => (n + 1 < l.quiz.length ? quiz(id, n + 1) : real(id)),
        },
      );
    show();
  }
  function real(id) {
    const l = Lesson[id],
      i = Lesson.order.indexOf(id),
      nx = Lesson.order[i + 1];
    if (!saved.done.includes(id)) saved.done.push(id);
    keep();
    play('win');
    poseNow = ['fist', 'stand', 0.3, ''];
    burst(0, 1.6, 3.4, 50, ['#ff9d3c', '#ffffff', '#ffd84a'], 5);
    sheet(
      `<h2>체육 시간에는<small>${l.name} 통과!</small></h2><ul>${l.real.map((t) => `<li>${t}</li>`).join('')}</ul><div class="row">${btn('list', '목록', 'sub')}${btn('next', nx ? `다음: ${Lesson[nx].name}` : '경기하러 가기')}</div>`,
      true,
      { list: classSheet, next: () => (nx ? see(nx, 0) : setup()) },
    );
  }

  // ---- 일이 생겼을 때 ----
  let callT = 0;
  function call(t, s, sub) {
    $('call').innerHTML = t + (sub ? `<small>${sub}</small>` : '');
    $('call').style.fontSize = t.length > 9 ? 'clamp(30px,5.4vw,58px)' : '';
    $('call').className = 'on';
    callT = s;
  }
  function judge(t, s, c) {
    const j = $('judge');
    j.style.setProperty('--c', c);
    j.firstElementChild.innerHTML = t;
    j.lastElementChild.innerHTML = s;
    j.className = 'on';
    $('call').className = '';
    callT = 0;
  }
  const v3 = new T.Vector3();
  function events() {
    for (const e of m.ev.splice(0)) {
      if (e.k === 'begin') {
        $('judge').className = $('shot').className = '';
        for (const d of dolls) d.act = '';
        if (!cls) {
          board();
          const c = m.call;
          call(c.join(' - '), 1.25, m.lv.help ? `${c[0]}점은 ${c[0] % 2 ? '홀수, 왼쪽' : '짝수, 오른쪽'}에서 서브` : '');
          const pt = max(...m.score) >= m.cap - 1 || (max(...m.score) >= m.target - 1 && m.score[0] !== m.score[1]);
          Sound.crowd(pt ? 1 : 0.55);
          ump.act = m.serveTeam ? 'signalR' : 'signalL';
          ump.t = 1.2;
        }
      } else if (e.k === 'serve') {
        if (m.server.id === 0 && !m.auto && document.body.matches('.touch.wide')) hint('초록 칸에서 <b>치기</b>는 멀리, <b>드롭</b>은 짧게', 2.4);
      } else if (e.k === 'hit') {
        const d = dolls[e.p.id],
          k = e.kind;
        const low = e.y < 1.02;
        d.act = k === 'short' ? 'bs' : k === 'long' ? 'under' : k === 'smash' ? 'sm' : e.y > 1.75 ? 'oh' : low ? (e.side > 0 ? 'lf' : 'lb') : e.side > 0 ? 'fh' : 'bh';
        d.at = 0;
        d.to.set(e.x, e.y, e.z);
        d.w = 1;
        heat = k === 'smash' || k === 'kill' ? 1 : k === 'drive' ? 0.5 : 0.1;
        if (k === 'smash' || k === 'kill') {
          play('smack');
          burst(e.x, e.y, e.z, 16, ['#ffd84a', '#ffffff', '#ff9d3c'], 5);
          if (!calm) (shake = k === 'smash' ? 0.12 : 0.06), (punch = 0.05);
        } else if (k === 'hair' || k === 'drop' || k === 'block' || k === 'short') play('dink');
        else play('pock', k === 'drive' ? 0.8 : 0.5);
        $('shot').innerHTML = `<b>${BM.SHOT[k].name}</b>${k === 'smash' ? ` 시속 ${Math.round(e.km)}km` : ''}`;
        $('shot').className = e.p.team ? 'on foe' : 'on';
        popS.position.set(e.x, e.y, e.z);
        popS.life = 1;
        popS.material.color.set(e.p.id === 0 && e.q === 3 ? '#ffd84a' : '#ffffff');
        if (e.p.id === 0 && e.q === 3) burst(e.x, e.y, e.z, 10, ['#ffd84a', '#ffffff', '#ffc2d8'], 3.4);
        past.length = 0;
      } else if (e.k === 'timing') {
        if (e.over) word('너무 길어요', 0);
        else word(e.serve ? ['너무 짧아요', '조금 짧아요', '좋아요!', '딱 좋아요!'][e.q] : e.q === 3 ? '딱!' : e.q === 2 ? '좋아요!' : e.early ? '조금 빨라요' : '조금 늦어요', e.q);
        if (e.q === 3) play('ding');
      } else if (e.k === 'whiff') {
        const d = dolls[e.p.id];
        d.act = 'miss';
        d.at = 0;
        play('swing');
        if (e.p.id === 0) word(e.far ? '닿지 않았어요' : '너무 빨라요', 0);
      } else if (e.k === 'floor') {
        if (e.v > 0.8) play('bnc', e.v);
        dent.position.set(e.x, 0.016, e.z);
        dent.life = 1;
        burst(e.x, 0.05, e.z, 4, ['#ffffff', '#ffe9b0'], 1.4, 0.7);
      } else if (e.k === 'net' || e.k === 'cord') {
        court.netU.hit.value.set(e.x, 0, clamp(e.v * 0.05, -0.25, 0.25));
        play('net');
        if (e.k === 'cord') word('네트 스치고 톡!', 2);
      } else if (e.k === 'end') ended(e);
      else if (e.k === 'over') {
        endAt = clock + 1.6;
        snap = true;
        $('hud').hidden = true;
        play('win');
        play('clap');
        crowd.hype[m.winner] = 1.3;
        for (let i = 0; i < 3; i++) burst((i - 1) * 1.2, 2.4, 3.8, 36, ['#ff9d3c', '#ffffff', '#ffd84a', '#d8382e'], 6, 1.4);
        if (m.winner === 0) Music.play('title');
      }
    }
  }
  function ended(e) {
    const us = e.win === 0;
    if (cls) {
      if (e.by.team) return drillEnd(false, 'miss');
      if (e.why !== 'floor') return drillEnd(false, e.why);
      if (cls.id === 'clear' && e.z > -4.3) return drillEnd(false, 'short');
      if (cls.id === 'net' && e.z < -2.5) return drillEnd(false, 'long');
      if (cls.id === 'smash' && !/smash|kill/.test(e.shot)) return drillEnd(false, 'soft');
      return drillEnd(true);
    }
    const w = WHY[e.why],
      great = e.why === 'floor';
    crowd.hype[us ? 0 : 1] = e.hits > 8 ? 1.2 : 0.8;
    play(us ? 'cheer' : 'aww');
    play('whistle', 1);
    const nm0 = BM.SHOT[e.shot].name,
      why = great ? (us ? `${e.by.id ? '짝꿍' : '내'} ${nm0}, 상대가 못 받았어요!` : `상대 ${nm0}! ${w[1]}`) : `${e.by.team ? '상대' : e.by.id ? '짝꿍' : '내'} 실수: ${w[1]}`,
      n = m.score[e.win],
      pos = `${n}점은 ${n % 2 ? '홀수라 왼쪽' : '짝수라 오른쪽'}에서 서브해요.`,
      extra = !m.lv.help || e.over ? '' : e.kind === 'point' ? `서브권 그대로! ${pos}` : `서브권이 ${us ? '우리에게 와요' : '상대에게 가요'}. ${pos}`,
      head = us ? '우리 득점!' : '상대 득점';
    judge(head, `${!great ? `<strong style="font-weight:400">${w[0]}</strong> ` : ''}${why}${extra ? `<em>${extra}</em>` : ''}`, us ? '#e0531c' : foe.css);
    setTimeout(board, 350);
    ump.act = e.why === 'out' || e.why === 'serveOut' ? 'out' : e.win ? 'inR' : 'inL';
    ump.t = 2;
    m.players.forEach((p) => {
      const d = dolls[p.id];
      if (d.at > 0.5 || p !== e.by) (d.act = p.team === e.win ? (p.id % 2 ? 'cheer' : 'fist') : 'sad'), (d.at = 0);
    });
  }

  // ---- 카메라 ----
  const cp = new T.Vector3(0, 5, 13),
    cl = new T.Vector3(),
    tp = new T.Vector3(),
    tl = new T.Vector3();
  let vw = 1,
    vh = 1,
    fov = 44,
    ox = 0,
    oy = 0,
    dpr = min(devicePixelRatio || 1, small ? 1.75 : 2);
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    if (w === vw && h === vh && !snap) return;
    vw = w;
    vh = h;
    document.body.classList.toggle('wide', w > h);
    R.setPixelRatio(dpr);
    R.setSize(w, h, false);
    cam.aspect = w / h;
    snap = true;
  }
  addEventListener('resize', resize);
  function camera(dt) {
    if (window.__cam) return window.__cam(cam, m, clock); // 소개 영상을 찍을 때만 쓴다
    const tall = vh > vw,
      side = !$('sheet').hidden && !tall && $('sheet').classList.contains('side');
    let F = 44,
      X = 0,
      Y = 0,
      k = 4.5;
    if (mode !== 'play' || (m.phase === 'over' && !cls)) {
      const z = 3.6,
        a = calm ? 0 : sin(clock * 0.3) * 0.12;
      if (mode === 'play') {
        F = tall ? 50 : 34;
        tp.set(sin(a) * 4, 1.2, 8.6);
        tl.set(0, 1.35, 3.6);
      } else {
        F = tall ? 47 : 30;
        tp.set(sin(a) * 4.6 - 0.3, 1.02, z + cos(a) * 4.6);
        tl.set(0, 1.26, z);
      }
      if (side) X = 0.2;
      if (tall) Y = !$('sheet').hidden ? 0.2 : 0.05;
      else if (mode === 'hub' && !side) (X = -0.15), (Y = 0.03), (F = 31);
    } else {
      const me = m.all[0],
        b = m.ball,
        wide = (2 * Math.atan(Math.tan(((tall ? 51 : 62) * PI) / 360) / cam.aspect) * 180) / PI;
      F = clamp(wide, 41, tall ? 74 : 52);
      const back = clamp(me.z, 2.6, 6.6);
      tp.set(me.x * (tall ? 0.62 : 0.42), tall ? 5.7 : 4.3, back * 0.66 + (tall ? 8.6 : 8.2));
      tl.set(me.x * (tall ? 0.5 : 0.3) + b.x * 0.1, (tall ? 0.3 : 0.2) + max(0, b.y - 2.4) * 0.3, tall ? 0.6 : -0.2);
      if (document.body.classList.contains('touch') && tall) Y = 0.1;
      const up = clamp(b.y - 2.8, 0, 4);
      F += up * 1.6;
    }
    const q = snap ? 1 : 1 - exp(-dt * k);
    snap = false;
    cp.lerp(tp, q);
    cl.lerp(tl, q);
    fov += (F - fov) * q;
    ox += (X - ox) * q;
    oy += (Y - oy) * q;
    cam.position.copy(cp);
    if (shake > 0.002) {
      cam.position.x += (Math.random() - 0.5) * shake;
      cam.position.y += (Math.random() - 0.5) * shake;
      shake *= exp(-dt * 9);
    }
    punch *= exp(-dt * 8);
    cam.fov = fov * (1 - punch);
    cam.lookAt(cl);
    if (abs(ox) + abs(oy) > 0.001) cam.setViewOffset(vw, vh, ox * vw, oy * vh, vw, vh);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }

  // ---- 선수 그리기 ----
  const AFTER = { oh: ['ohHit', 'ohUp'], sm: ['smHit', 'smUp'], fh: ['fhHit', 'fhUp'], bh: ['bhHit', 'bhUp'], lf: ['lungeHit', 'lungeUp'], lb: ['lungeB', 'lungeB'], under: ['underHit', 'underUp'], bs: ['bsHit', 'bsHit'], miss: ['ohHit', 'ohUp'] };
  const mineNow = (p) => m.plan && m.plan.who === p && !m.plan.leave && !(p.id === 0 && !m.auto && m.plan.out);
  function pose(p, d) {
    const A = AFTER[d.act];
    if (m.phase === 'over') return m.winner === p.team ? (p.id % 2 ? 'cheer' : 'fist') : 'rtap';
    if (A && d.at < 0.12) return A[0];
    if (A && d.at < (/lf|lb/.test(d.act) ? 0.34 : 0.42)) return A[1];
    if (/cheer|fist|sad/.test(d.act) && m.phase === 'dead') return d.at < 0.25 && m.phaseT < 0.4 ? 'bready' : d.act;
    if (m.phase === 'ready' || m.phase === 'serve') return p === m.server ? (m.doubles ? 'bsWind' : 'underWind') : 'bready';
    if (m.phase === 'rally' && mineNow(p)) {
      const pl = m.plan,
        t = pl.t - m.time;
      if (pl.y > 1.75) {
        if (t < 0.6) return 'ohWind';
      } else if (pl.y > 1.02) {
        if (t < 0.4) return pl.side > 0 ? 'fhWind' : 'bhWind';
      } else if (t < 0.12) return pl.side > 0 ? 'lungeHit' : 'lungeB';
      else if (t < 0.34) return pl.side > 0 ? 'lungeWind' : 'lungeBWind';
    }
    if (m.phase === 'rally' && m.lastTeam !== p.team && m.time - m.hitAt < 0.16) return 'split';
    return 'bready';
  }
  const nm = new T.Vector3();
  function person(p, d, dt, sim) {
    d.at += dt;
    const face = p.team ? 0 : PI,
      sp = hypot(p.vx, p.vz),
      b = m.ball;
    let a = pose(p, d),
      yaw = face;
    const dir = p.team ? 1 : -1;
    if (m.phase === 'over') yaw = m.winner === p.team ? 0.12 * (p.x > 0 ? -1 : 1) : face;
    else if (m.phase === 'rally') {
      const k = /lunge/.test(a) ? 0.8 : 0.45;
      yaw = face + clamp(Math.atan2((b.x - p.x) * dir, max(0.7, abs(b.z - p.z))) * k, -k, k);
    }
    d.yaw += (yaw - d.yaw) * (1 - exp(-dt * 9));
    // 높은 공은 뛰어올라 친다
    let air = 0;
    const pj = m.plan;
    if (d.at < 0.24 && /oh|sm/.test(d.act) && d.up) air = d.up * (1 - (d.at / 0.24) ** 2);
    else if (m.phase === 'rally' && pj && mineNow(p) && pj.y > 2.35 && hypot(pj.body.x - p.x, pj.body.z - p.z) < 1) {
      const t = pj.t - m.time;
      d.up = clamp(pj.y - 2.2, 0.12, 0.5);
      if (t < 0.24 && t > -0.1) air = d.up * (1 - (max(0, t) / 0.24) ** 2);
    } else d.up = 0;
    d.g.position.set(p.x, air, p.z);
    d.g.rotation.y = d.yaw;
    const f = (sin(d.yaw) * p.vx + cos(d.yaw) * p.vz) / (sp || 1),
      s = (cos(d.yaw) * p.vx - sin(d.yaw) * p.vz) / (sp || 1);
    const lx = clamp((b.x - p.x) * dir * 0.25, -0.6, 0.6),
      ly = clamp((b.y - 1.4) * 0.22, -0.35, 0.5);
    const mood = m.phase === 'over' || m.phase === 'dead' ? (/cheer|fist/.test(a) ? 'joy' : a === 'sad' ? 'sad' : 'calm') : m.phase === 'rally' && ((m.plan && m.plan.who === p) || d.at < 0.5) ? 'grit' : 'calm';
    d.update(dt, a, { sp, fwd: f, side: s, air, tilt: 0, t: clock, fast: d.at < 0.2 && !!AFTER[d.act], mood, look: m.phase === 'over' ? null : [lx, ly] });
    // 패들이 공에 닿게 팔을 뻗는다
    let w = 0;
    const pl = m.plan;
    nm.set(0, 0.12, dir).normalize();
    if (AFTER[d.act] && d.act !== 'miss' && d.at < 0.16) {
      w = 1 - d.at / 0.16;
      v3.copy(d.to).addScaledVector(nm, d.at * 2.2);
      v3.y += d.at * (d.act === 'sm' ? -3 : d.act === 'oh' ? -0.6 : 1.4);
    } else if (pl && pl.who === p && !pl.leave && (p.id !== 0 || m.auto || (m.want && m.want.told))) {
      const t = pl.t - m.time;
      if (t < 0.13 && t > -0.05) {
        w = 1 - max(0, t) / 0.13;
        w *= w;
        v3.set(pl.x, pl.y, pl.z).addScaledVector(nm, -max(0, t) * 3);
      }
    }
    if (w > 0) d.reach(v3, nm, w);
    d.shadow.position.set(p.x, 0.011, p.z);
    d.g.visible = d.shadow.visible = true;
    d.distant(p.team === 1 && !small ? false : p.team === 1);
  }
  const hide = (i) => (dolls[i].g.visible = dolls[i].shadow.visible = false);
  function show(i, x, z, yaw, a, dt, mood = 'smile') {
    const d = dolls[i];
    d.g.position.set(x, 0, z);
    d.yaw = d.g.rotation.y = yaw;
    d.shadow.position.set(x, 0.011, z);
    d.update(dt, a, { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: clock, mood });
    d.g.visible = d.shadow.visible = true;
    d.distant(false);
  }

  const LAB = { long: '롱<br>서브', short: '쇼트<br>서브', clear: '하이<br>클리어', lift: '언더<br>클리어', drive: '드라<br>이브', hair: '헤어핀', block: '블로킹' },
    BASE = ['치기', '드롭', '클리어'];
  let labK = '';
  function labels(k) {
    const j = k.join();
    if (j === labK) return;
    labK = j;
    ['pHit', 'pDink', 'pLob'].forEach((id, i) => ($(id).innerHTML = LAB[k[i]] || (k[i] ? BM.SHOT[k[i]].name : BASE[i])));
    ['k0', 'k1', 'k2'].forEach((id, i) => ($(id).textContent = k[i] ? BM.SHOT[k[i]].name : BASE[i]));
  }

  // ---- 한 장면 ----
  function draw(dt) {
    court.U.t.value = clock;
    crowd.update(dt);
    ump.t -= dt;
    if (ump.t < 0) ump.act = 'stand';
    ump.update(dt, ump.act, { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: clock, mood: ump.act === 'cheer' ? 'smile' : 'calm', look: m ? [clamp(-m.ball.z * 0.1, -0.7, 0.7), 0] : null });
    const won = mode === 'play' && m && m.phase === 'over' && !cls,
      playing = mode === 'play' && m && !won;
    trophy.visible = won && cup === CUP.length - 1 && m.winner === 0;
    ump.g.visible = ump.sh.visible = playing;
    orb.visible = orbS.visible = false;
    cueIn.visible = cueOut.visible = mine.visible = spot.visible = box.visible = aimD.visible = fall.visible = trail.visible = false;
    if (!playing) {
      const Z = 3.6;
      if (won) {
        // 이긴 팀이 카메라 앞에 나란히 선다
        const t = m.winner * 2,
          two = m.doubles,
          gap = trophy.visible ? 0.78 : 0.5;
        for (const i of [0, 1, 2, 3]) if (i >> 1 !== m.winner || (i % 2 && !two)) hide(i);
        show(t, two ? gap : trophy.visible ? 0.6 : 0, Z, -0.2, sin(clock * 1.3) > 0 ? 'cheer' : 'fist', dt, 'joy');
        if (two) show(t + 1, -gap, Z - 0.1, 0.2, 'cheer', dt, 'joy');
      }
      orb.scale.setScalar(1);
      if (won) orb.visible = false;
      else if (mode === 'hub') {
        const na = vh > vw ? 0.12 : 0;
        show(0, 0.42 - na * 0.6, Z + 0.35, -0.28, 'shoulder', dt);
        show(1, -0.62 + na, Z - 0.35, 0.3, 'akimbo', dt);
        show(2, 1.62, Z - 0.75, -0.5, 'bready', dt, 'calm');
        show(3, -1.6, Z - 1, 0.55, 'fist', dt, 'joy');
      } else {
        for (const i of [1, 2, 3]) hide(i);
        const q = poseNow;
        q.t = (q.t || 0) + dt;
        const c = q.t % 2.6;
        show(0, 0, Z, q[2], c < 0.7 ? q[1] : q[0], dt, 'smile');
        if (q[3]) {
          const d = dolls[0];
          d.g.updateMatrixWorld(true);
          const F = nm.set(sin(q[2]), 0, cos(q[2]));
          if (q[3] === 'left') (d.bones.handL.getWorldPosition(v3), v3.addScaledVector(F, 0.07), (v3.y -= 0.05), nose.set(0, -1, 0).addScaledVector(F, 0.35).normalize());
          else if (q[3] === 'hit') (d.gear.center.getWorldPosition(v3), v3.addScaledVector(F, 0.06), nose.copy(F).setY(q[0] === 'smHit' ? -0.7 : 0.4).normalize());
          else (v3.set(F.x * 0.5, 2.62 - (c % 1.3) * 0.12, Z + F.z * 0.5), nose.set(0, -1, 0));
          orb.position.copy(v3);
          orb.quaternion.setFromUnitVectors(UP, nose);
          orb.scale.setScalar(1.15);
          orb.visible = q[3] !== 'hit' || c > 0.78;
        }
      }
    } else {
      const b = m.ball,
        me = m.all[0];
      if (!m.doubles) (hide(1), hide(3));
      for (const p of m.players) person(p, dolls[p.id], dt);
      const held = m.phase === 'ready' || m.phase === 'serve';
      orb.position.set(b.x, b.y, b.z);
      if (held) {
        const d = dolls[m.server.id];
        d.g.updateMatrixWorld(true);
        d.bones.handL.getWorldPosition(orb.position);
        orb.position.z += m.server.team ? 0.08 : -0.08;
        orb.position.y -= 0.05;
      }
      // 코르크가 늘 앞을 본다. 맞은 직후에는 빙글 돌아 뒤집힌다
      if (held) nose.set(0, -1, m.server.team ? 0.4 : -0.4).normalize();
      else if (hypot(b.vx, b.vy, b.vz) > 0.6) nose.set(b.vx, b.vy, b.vz).normalize();
      aimQ.setFromUnitVectors(UP, nose);
      orb.quaternion.slerp(aimQ, held || snap ? 1 : 1 - exp(-dt * 26));
      orb.children[0].rotation.y += dt * 9;
      // 멀리 있으면 조금 키워 잘 보이게 한다
      orb.scale.setScalar(clamp(cam.position.distanceTo(orb.position) * 0.13, 1.15, 2.1));
      orb.visible = true;
      orbS.visible = !held;
      orbS.position.set(b.x, 0.014, b.z);
      orbS.scale.setScalar(1 + b.y * 0.25);
      // 꼬리
      if (!held && dt > 0) {
        past.unshift(orb.position.clone());
        if (past.length > TR) past.pop();
      }
      if (past.length > 3 && !held) {
        trail.visible = true;
        for (let i = 0; i < TR; i++) {
          const q = past[min(i, past.length - 1)],
            n = past[min(i + 1, past.length - 1)],
            r = 0.05 * (1 - i / TR);
          nm.copy(q).sub(n);
          v3.copy(cam.position).sub(q).cross(nm).normalize();
          if (!isFinite(v3.x) || nm.lengthSq() < 1e-8) v3.set(0, 0, 0);
          tp0.set([q.x + v3.x * r, q.y + v3.y * r, q.z + v3.z * r, q.x - v3.x * r, q.y - v3.y * r, q.z - v3.z * r], i * 6);
          const al = (1 - i / TR) * (0.35 + heat * 0.5);
          for (const o of [0, 4]) tcol.set(heat > 0.8 ? [1, 0.45, 0.06, al] : [1, 1, 1, al], i * 8 + o);
        }
        tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
      }
      mine.visible = m.phase !== 'over';
      mine.position.set(me.x, 0.016, me.z);
      // 칠 때를 알려 주는 고리
      const pl = m.plan;
      if (m.phase === 'rally' && pl && pl.who === me && !m.auto) {
        const t = pl.t - m.time;
        if (pl.out) {
          if (!m.told) hint(m.hits === 1 ? '서브가 벗어나요! <b>치지 말고</b> 지켜봐요' : '아웃 볼! <b>치지 말고</b> 지켜봐요', 0.9);
        } else {
          const hot = abs(t) < 0.1 * m.lv.win,
            c = hot ? '#ff3b30' : pl.y > 1.95 ? '#ffd84a' : '#ffffff';
          for (const s of [cueIn, cueOut]) {
            s.position.set(pl.x, pl.y, pl.z);
            s.material.color.set(c);
            s.visible = t > -0.25;
          }
          cueIn.scale.setScalar(0.34);
          cueOut.scale.setScalar(0.34 + clamp(t, 0, 1.1) * 1.7);
          cueOut.material.opacity = clamp(1.3 - t, 0, 1);
          spot.visible = true;
          spot.position.set(pl.body.x, 0.017, pl.body.z);
        }
      }
      // 떨어질 자리
      if (m.phase === 'rally' && m.path && !m.path.net && m.lv.help) {
        fall.visible = true;
        fall.position.set(m.path.land.x, 0.018, m.path.land.z);
        fall.material.opacity = 0.75;
        fall.scale.setScalar(1 + 0.15 * sin(clock * 9));
      }
      // 서브
      const mineSv = m.phase === 'serve' && m.server === me && !m.auto;
      $('gauge').hidden = !mineSv;
      box.visible = held && m.lv.help;
      {
        const z1 = m.doubles ? LD : L;
        box.scale.set(m.hw, z1 - S, 1);
        box.position.set((m.goal * m.hw) / 2, 0.013, ((m.server.team ? 1 : -1) * (S + z1)) / 2);
      }
      box.material.opacity = 0.26 + 0.14 * sin(clock * 6);
      if (mineSv) {
        const z = m.zone();
        if ($('gz').dataset.l !== m.level) {
          $('gz').dataset.l = m.level;
          const put = (c, a, e) => {
            const s = $('gz').querySelector(c).style;
            s.left = a * 100 + '%';
            s.width = (e - a) * 100 + '%';
          };
          put('.a', 0, z[0] - 0.22);
          put('.b', z[1], z[2]);
          put('.c', z[3], 1);
        }
        $('gn').style.left = m.gauge * 100 + '%';
        aimD.visible = true;
        aimD.position.set(m.goal * clamp(m.hw * 0.44 + m.stick.x * m.goal * m.hw * 0.42, 0.18, m.hw - 0.2), 0.017, -4);
      }
      // 셔틀콕 높이에 따라 단추 이름이 바뀐다
      const near = pl && pl.who === me ? pl : null,
        nmK = mineSv || (held && m.server === me) ? ['long', 'short', 'long'] : near ? ['drive', 'drop', 'clear'].map((k) => BM.Match.kindOf(k, near.y, abs(near.z))) : ['', '', ''];
      labels(nmK);
      if (m.lv.help && m.phase === 'rally' && !m.auto && near && !pl.out && hintT <= 0 && !cls) {
        if (nmK[0] === 'smash' && abs(pl.z) < 5) hint('높은 공! <b>스매시</b> 기회', 0.5);
        else if (nmK[0] === 'kill') hint('네트 앞 높은 공! <b>푸시</b>로 꾹', 0.5);
        else if (nmK[1] === 'hair') hint('네트 앞이에요. <b>헤어핀</b>으로 톡', 0.5);
        else if (abs(pl.z) > 5) hint('깊은 공은 <b>클리어</b>로 시간을 벌어요', 0.5);
      }
    }
    // 공통 효과
    popS.life -= dt * 5;
    popS.visible = popS.life > 0;
    popS.scale.setScalar(0.3 + (1 - popS.life) * 0.8);
    popS.material.opacity = max(0, popS.life);
    dent.life -= dt * 0.9;
    dent.visible = dent.life > 0;
    dent.material.opacity = max(0, dent.life) * 0.5;
    court.netU.hit.value.z *= exp(-dt * 5);
    for (let i = 0; i < NB; i++) {
      const p = bits[i];
      if (p.life > 0) {
        p.life -= dt;
        p.v.y -= dt * 4;
        p.v.multiplyScalar(exp(-dt * 1.6));
        p.p.addScaledVector(p.v, dt);
        if (p.p.y < 0.03) p.p.y = 0.03;
        p.r += dt * 7;
      }
      o3.position.copy(p.p);
      o3.rotation.set(p.r, p.r * 0.7, 0);
      o3.scale.setScalar(p.life > 0 ? p.s * min(1, p.life * 3) : 0);
      o3.updateMatrix();
      bm.setMatrixAt(i, o3.matrix);
    }
    bm.instanceMatrix.needsUpdate = true;
    camera(dt);
    R.render(scene, cam);
  }

  function step(dt) {
    clock += dt;
    if (mode === 'play' && !paused) {
      const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0),
        ky = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0),
        n = kx && ky ? 0.71 : 1;
      m.stick.x = kx * n || st.x;
      m.stick.y = ky * n || st.y;
      // 교실: 처음에는 누를 때가 되면 시간을 멈추고 기다려 준다
      if (cls && !cls.state && cls.ok === 0 && !m.auto) {
        const pl = m.plan,
          D = Lesson[cls.id].drill;
        if (m.phase === 'serve' && m.server.id === 0) {
          const z = m.zone();
          cls.frozen = m.gauge > (z[1] + z[2]) / 2 && m.phaseT < m.lv.gauge * m.lv.slow;
        } else if (m.phase === 'rally' && pl && pl.who.id === 0) {
          if (!m.want && pl.t - m.time < 0.035 && pl.t > m.time) cls.frozen = true;
        } else cls.frozen = false;
        if (cls.frozen) hint(`지금! <b>${D.key}</b> 단추를 눌러요`, 0.3);
        else if (hintT <= 0) hint(D.tip, 0.5);
      } else if (cls) {
        cls.frozen = false;
        if (hintT <= 0 && !cls.state) hint(Lesson[cls.id].drill.tip, 0.5);
      }
      if (!(cls && cls.frozen)) {
        m.update(dt);
        events();
      }
      if (cls && mode === 'play') drillTick(dt);
      if (m && m.phase === 'over' && endAt && clock > endAt) {
        endAt = 0;
        result();
      }
      hintT -= dt;
      if (hintT <= 0) $('hint').classList.remove('on');
      callT -= dt;
      if (callT <= 0) $('call').className = '';
    }
  }
  let last = 0,
    slow = 0,
    cnt = 0;
  function frame(t) {
    if (window.__hold) return;
    requestAnimationFrame(frame);
    const raw = (t - last) / 1000,
      dt = min(0.05, raw || 0.016);
    last = t;
    step(dt);
    draw(paused ? 0 : dt);
    // 느린 기기에서는 화소를 줄인다
    if (raw < 0.3) {
      slow = slow * 0.96 + raw * 0.04;
      if (++cnt > 90 && slow > 0.026 && dpr > 0.9) {
        dpr = max(0.85, dpr - 0.3);
        cnt = 0;
        const s = snap;
        R.setPixelRatio(dpr);
        R.setSize(vw, vh, false);
        snap = s;
        if (dpr < 1.2 && sun.shadow.mapSize.x > 1024) {
          sun.shadow.mapSize.setScalar(1024);
          if (sun.shadow.map) (sun.shadow.map.dispose(), (sun.shadow.map = null));
        }
      }
    }
  }
  resize();
  hub();
  window.__g = {
    get m() { return m; },
    get cls() { return cls; },
    get mode() { return mode; },
    start, see, drill, quiz, real, result, classSheet, step, draw, hub, opt, saved, cam, R,
    // 시험과 영상용: 정해진 만큼 시간을 보낸다
    run(s, d = 1 / 60, each) { for (let i = 0; i < s / d; i++) { step(d); each && each(); if (i % 4 === 0 || i > s / d - 3) draw(d * (i % 4 === 0 ? 4 : 1)); } },
  };
  draw(0.016);
  $('load').style.opacity = 0;
  setTimeout(() => $('load').remove(), 450);
  document.body.dataset.ready = 1;
  requestAnimationFrame(frame);
})().catch((e) => {
  console.error(e);
  const l = document.getElementById('load');
  if (l) document.getElementById('loadT').textContent = '게임을 열지 못했어요. 새로고침하거나 크롬, 사파리 최신판으로 열어 주세요.';
});

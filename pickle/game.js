// 화면과 조작. 규칙은 engine.js, 선수는 players.js, 코트는 court.js, 교실의 글은 lesson.js
(async () => {
  'use strict';
  const T = THREE,
    { W, L, K } = PB,
    { abs, min, max, hypot, sin, cos, exp, PI } = Math,
    $ = (i) => document.getElementById(i),
    clamp = (v, a, b) => max(a, min(b, v)),
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    small = min(screen.width, screen.height) < 700,
    query = new URLSearchParams(location.search);
  const store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('pk.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('pk.' + k, JSON.stringify(v));
      } catch {}
    },
  };
  const play = (k, a) => Sound.play(k, a);

  // ---- 글과 색 ----
  const TEAM = [
    { name: '우리', base: '#ff5b57', trim: '#ffd84a', short: '#1d2754', line: '#ffffff', num: '#ffffff', cap: '#ffffff', pad: ['#ffd84a', '#1d2754'], css: '#ec413f' },
    { name: '상대', base: '#fff7ea', trim: '#7a4fd0', short: '#3b2a72', line: '#c9b4e6', num: '#5a3494', cap: '#7a4fd0', pad: ['#a98bf0', '#3b2a72'], css: '#7a4fd0' },
  ];
  const CUP = [
    { name: '새싹 팀', say: '피클볼을 막 시작했어요', level: 'easy', base: '#d9f7c8', trim: '#2f9d5a', short: '#1f5a3a', num: '#1f7a45', css: '#23834a', pad: ['#8fe08a', '#1f5a3a'] },
    { name: '하늘 팀', say: '발이 빨라요', level: 'normal', tune: { sp: 3.4, err: 0.072 }, base: '#e4f4ff', trim: '#2f86e0', short: '#1c4a86', num: '#1f62b0', css: '#1f6fc8', pad: ['#7cc4f4', '#1c4a86'] },
    { name: '보라 팀', say: '딩크를 잘해요', level: 'normal', tune: { sp: 3.8, err: 0.052, smart: 0.65 }, base: '#fff7ea', trim: '#7a4fd0', short: '#3b2a72', num: '#5a3494', css: '#7a4fd0', pad: ['#a98bf0', '#3b2a72'] },
    { name: '노을 팀', say: '지난 대회 우승 팀!', level: 'hard', time: 'dusk', base: '#2b2438', trim: '#ff9d3c', short: '#17131f', num: '#ffb35c', css: '#3a2f50', pad: ['#ff9d3c', '#2b2438'] },
  ];
  const SAY = ['스매시가 시원한 공격수', '어디로 올지 모르는 두뇌파', '끝까지 뛰는 에너지 대장', '키친 앞을 지키는 딩크 장인'];
  const WHY = {
    net: ['네트에 걸렸어요', '공은 네트를 넘겨야 해요.'],
    out: ['아웃!', '공이 코트 선 밖에 떨어졌어요.'],
    serveOut: ['서브 아웃!', '대각선 코트 밖에 떨어졌어요.'],
    serveShort: ['서브가 키친에!', '서브는 키친을 넘겨야 해요. 키친 선에 닿아도 안 돼요.'],
    serveWrong: ['대각선이 아니에요', '서브는 대각선 맞은편 코트로 넣어요.'],
    kitchen: ['키친 발리!', '키친 안에서는 한 번 튄 공만 칠 수 있어요. 선도 키친이에요.'],
    two: ['투 바운스 반칙!', '서브와 리턴은 꼭 한 번씩 튄 다음에 쳐요.'],
    twice: ['두 번 튀었어요', '공이 두 번 튀기 전에 쳐야 해요.'],
  };
  const TIP = {
    net: '네트에 자주 걸렸다면 무릎을 더 굽히고 아래에서 위로 쳐 봐요.',
    out: '자주 길게 나갔다면 네트 앞에서는 치기 대신 딩크를 써 봐요.',
    kitchen: '키친 선에서 한 발 물러서면 마음껏 발리할 수 있어요.',
    two: '서브와 리턴, 두 번은 꼭 튄 다음에 쳐요.',
    serveShort: '서브는 바늘이 초록 칸에 왔을 때 치면 깊숙이 들어가요.',
    serveOut: '서브할 때 바늘이 빨간 칸까지 가기 전에 쳐요.',
    '': '높이 뜬 공은 스매시, 낮은 공은 딩크! 공 높이를 보고 골라 봐요.',
  };
  const opt = Object.assign({ hair: 0, doubles: true, level: 'easy', target: 5 }, store.get('opt', {}));
  const saved = Object.assign({ done: [], cup: 0, champ: 0 }, store.get('save', {}));
  const keep = () => (store.set('opt', opt), store.set('save', saved));

  // ---- 준비 ----
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(44, 1, 0.2, 150);
  scene.background = new T.Color('#7cc4f4');
  scene.add(new T.HemisphereLight('#ffffff', '#c79a62', 0.9));
  const sun = new T.DirectionalLight('#fff3dc', 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 11, bottom: -11, near: 5, far: 50 });
  sun.shadow.bias = -0.002;
  scene.add(sun);
  const people = Player.load();
  people.catch(() => {});
  if (document.fonts)
    await Promise.race([
      Promise.all([
        document.fonts.load('60px "Black Han Sans"', '우리들의 피클볼 한판키친에서는 번 튀기고선에 닿으면 인서브는 대각선으로먼저 말해요마이!,'),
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
  function cast(foe, pal) {
    const a = opt.hair,
      set = (i, h, own) => Object.assign(looks[i], { hair: h, hc: own ? CH[h].hc : HAIR2[h], skin: own ? CH[h].skin : (CH[h].skin + 1) % 3, num: own ? CH[h].num : [10, 7, 12, 9][h], cap: h === 0 || h === 3 });
    set(0, a, true);
    set(1, [1, 3, 0, 2][a], true);
    const f = foe ?? 1;
    set(2, pal ?? (a + f + 1) % 4, pal !== undefined);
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
  ump.g.position.set(-(W + 1.35), 0, 0);
  ump.g.rotation.y = PI / 2;
  ump.sh = blob(0.9);
  ump.sh.position.set(-(W + 1.35), 0.011, 0);
  ump.act = 'stand';
  ump.t = 0;
  scene.add(ump.g);
  const crowd = court.makeCrowd();
  R.domElement.addEventListener('webglcontextrestored', () => setTimeout(crowd.bake, 0));

  // ---- 공 ---- 구멍 뚫린 노란 플라스틱 공. 잘 보이게 실제보다 조금 크게 그린다
  const orb = new T.Mesh(
    new T.SphereGeometry(0.066, 28, 20),
    new T.ShaderMaterial({
      uniforms: { sun: Player.LIGHT.sun },
      vertexShader:
        'varying vec3 N,O,E;void main(){O=position;N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);E=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform vec3 sun;varying vec3 N,O,E;
      void main(){vec3 o=normalize(O),c=vec3(.80,1.,.045);float h=0.;for(int i=0;i<26;i++){float f=float(i)+.5,y=1.-f/13.,r=sqrt(1.-y*y),a=f*2.39996;h=max(h,smoothstep(.962,.972,dot(o,vec3(cos(a)*r,y,sin(a)*r))));}
      c=mix(c,vec3(.13,.2,.01),h*.85);float d=smoothstep(-.1,.1,dot(normalize(N),sun));c*=mix(vec3(.72,.7,.9),vec3(1.12),d);c+=pow(1.-max(dot(normalize(N),normalize(E)),0.),3.)*.35;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`,
    }),
  );
  orb.castShadow = true;
  const rim = new T.Mesh(new T.SphereGeometry(0.077, 18, 12), new T.MeshBasicMaterial({ color: '#1c2410', side: T.BackSide })),
    orbS = blob(0.34);
  scene.add(orb, rim);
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

  // 봄 대회 우승컵
  const trophy = new T.Group();
  {
    const gold = new T.MeshPhongMaterial({ color: '#e8a010', specular: '#fff3c0', shininess: 70, emissive: '#3a2200' }),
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

  // ---- 표시 ---- 칠 때를 알려 주는 고리, 떨어질 자리, 서브 넣을 칸, 키친 경고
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
  const box = pad(W, L - K, '#ffe45c', 0.4),
    kit = [pad(W * 2, K, '#ff3b30', 0.5), pad(W * 2, K, '#ff3b30', 0.5)];
  kit[0].position.z = K / 2;
  kit[1].position.z = -K / 2;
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
    aimD = disc(0.12, 0.24, '#ffffff');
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
    endAt = 0,
    warn = 0;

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
  const KEY = { Space: 'drive', KeyJ: 'drive', Enter: 'drive', KeyK: 'dink', KeyL: 'lob' };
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
    ['pDink', 'dink'],
    ['pLob', 'lob'],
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
    leave();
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
    burst(0.4, 1.4, 3, 30, ['#ffc2d8', '#ffffff', '#ffd84a'], 4);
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
  $('mPal').onclick = () => (play('tap'), palSheet());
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
        [5, '5점'],
        [7, '7점'],
        [11, '11점'],
      ])}<p>누가 서브하든 랠리를 이기면 1점! 두 점 앞서야 이기고, 듀스는 ${opt.target + 2}점까지예요.</p><div class="row">${btn('back', '뒤로', 'sub')}${btn('go', '경기 시작')}</div>`,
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
      `<h2>봄 대회<small>복식 11점 경기, 네 팀을 차례로 이기면 우승!</small></h2><div class="list">${CUP.map(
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
    m = new PB.Match({ doubles: q ? true : opt.doubles, level: q ? q.level : opt.level, target: q ? 11 : opt.target, tune: q && q.tune, first: 0, auto: query.has('auto') });
    if (query.has('score')) m.score = query.get('score').split(',').map(Number);
    enter();
    $('usN').textContent = m.doubles ? '우리' : '나';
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
    $('judge').className = $('call').className = '';
    $('board').hidden = !!cls;
    sheet('');
    Music.duck(false);
    if (document.activeElement) document.activeElement.blur();
  }
  function pause() {
    if (mode !== 'play' || paused || (m.phase === 'over' && !cls)) return;
    if (net) {
      // 친구와 할 때는 경기가 멈추지 않는다
      if (!$('sheet').hidden) return sheet('');
      return sheet(`<h2>친구와 경기 중<small>경기는 멈추지 않아요</small></h2><p>${touchText()}</p><div class="row">${btn('quit', '그만하기', 'sub')}${btn('on', '이어서 하기')}</div>`, false, { quit: hub, on: () => sheet('') });
    }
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
      ? '왼쪽 스틱으로 움직이고, 칠 때 스틱을 기울인 쪽으로 공이 가요. 손을 떼면 선수가 알아서 공 쪽으로 가요.'
      : '방향키로 움직이고, 칠 때 누른 방향으로 공이 가요. 스페이스는 치기, K는 딩크, L은 로브예요.';
  $('bPause').onclick = pause;
  document.addEventListener('visibilitychange', () => document.hidden && !net && mode === 'play' && pause());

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
    if (net) return palResult();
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
      `<h2>${last ? '봄 대회 우승!' : win ? '이겼어요!' : '아쉽게 졌어요'}<small>${m.score[0]} 대 ${m.score[1]}</small></h2>
      <div class="stats"><div><b>${s.longest}</b>가장 긴 랠리</div><div><b>${s.perfect}</b>딱 맞은 공</div><div><b>${s.dink}</b>딩크</div></div>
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
    poseNow = ['pready', 'stand', 0.5, ''];
    $('hub').hidden = $('hud').hidden = true;
    Music.play('title');
    Music.duck(false);
    sheet(
      `<h2>피클볼 교실<small>보고, 해 보고, 맞혀 봐요</small></h2><div class="list">${Lesson.order
        .map((k, i) => `<button type="button" data-a="go" data-k="${k}" class="${saved.done.includes(k) ? 'done' : ''}"><b>${i + 1}. ${Lesson[k].name}</b>${Lesson[k].key}</button>`)
        .join('')}</div>${btn('back', '처음으로', 'sub')}`,
      true,
      { back: hub, go: (b) => see(b.dataset.k, 0) },
    );
  }
  function see(id, n) {
    const l = Lesson[id],
      B = l.board,
      q = (B || l.see)[n],
      end = n === (B || l.see).length - 1;
    mode = 'pose';
    $('hud').hidden = true;
    poseNow = B ? ['showoff', 'stand', -0.5, ''] : [q[0], q[2], q[3], q[4] || ''];
    poseNow.t = 0;
    sheet(
      `<h2>${l.name}<small>${l.key}</small></h2>${B ? `<div class="bigN">${q[0]}</div>` : ''}<p>${n + 1}. ${q[1]}</p><div class="row">${btn('back', n ? '이전' : '목록', 'sub')}${btn('next', !end ? '다음' : l.drill ? '해 보기!' : '퀴즈!')}</div>`,
      true,
      { back: () => (n ? see(id, n - 1) : classSheet()), next: () => (!end ? see(id, n + 1) : l.drill ? drill(id) : quiz(id, 0)) },
    );
  }
  function drill(id) {
    const D = Lesson[id].drill;
    cls = { id, ok: 0, n: D.n, state: '', t: 0, frozen: false, tries: 0 };
    m = new PB.Match({ doubles: false, level: 'easy', target: 99, first: id === 'two' ? 1 : 0, drill: cls, tune: { gauge: 2.3 } });
    m.hold = true;
    m.auto = query.has('auto');
    $('foeN').textContent = '선생님';
    enter();
    if (id === 'dink' || id === 'volley') {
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
      const w = WHY[why] || ['한 번 더!', '고리가 겹칠 때 눌러 봐요.'];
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
    if (cls.id === 'dink' || cls.id === 'volley') m.feed(cls.id === 'dink' ? 'dink' : cls.ok === 2 ? 'smash' : 'punch');
    else m.begin();
    past.length = 0;
  }
  function quiz(id, n) {
    const l = Lesson[id],
      [q, a, why] = l.quiz[n];
    mode = 'pose';
    cls = m = null;
    poseNow = ['showoff', 'stand', -0.4, ''];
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
              poseNow = ['cheer', 'showoff', 0.2, ''];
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
    burst(0, 1.6, 3.4, 50, ['#ffc2d8', '#ffffff', '#ffd84a'], 5);
    sheet(
      `<h2>체육 시간에는<small>${l.name} 통과!</small></h2><ul>${l.real.map((t) => `<li>${t}</li>`).join('')}</ul><div class="row">${btn('list', '목록', 'sub')}${btn('next', nx ? `다음: ${Lesson[nx].name}` : '경기하러 가기')}</div>`,
      true,
      { list: classSheet, next: () => (nx ? see(nx, 0) : setup()) },
    );
  }

  // ---- 친구와 대결 ---- 방 번호로 만나 단식을 한다. 판정을 나누는 법은 engine.js, 주고받는 법은 pal.js 와 net.js
  let net = null; // { room, host, peer, away, hair, go: 이번 경기, pal, sent }
  const link = (c) => `${location.origin}${location.pathname}?r=${c}`,
    hair4 = (v) => (Number.isInteger(v) && v >= 0 && v < 4 ? v : 0);
  function leave() {
    if (!net) return;
    net.room.close();
    net = null;
    $('wait').hidden = true;
  }
  function stage() {
    mode = 'hub';
    m = cls = null;
    snap = true;
    foe = TEAM[1];
    cast(1, net && net.peer ? net.hair : undefined);
    wear();
    court.time('day');
    relight();
    $('hub').hidden = $('hud').hidden = true;
    Music.play('title');
    Music.duck(false);
  }
  function palSheet(msg = '', code = '') {
    leave();
    stage();
    sheet(
      `<h2>친구와 대결<small>휴대폰 두 대로 하는 1대1 단식</small></h2>${msg ? `<p><b>${msg}</b></p>` : ''}${btn('make', '방 만들기')}<p>친구가 만든 방 번호를 넣어도 돼요.</p><div class="join"><input id="rCode" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="여섯 자리" aria-label="방 번호" value="${code}">${btn('join', '들어가기', 'go')}</div>${btn('back', '처음으로', 'sub')}`,
      true,
      {
        make: () => room(Net.code(), true),
        join: () => {
          const c = $('rCode').value.replace(/\D/g, '');
          if (c.length === 6) room(c, false);
          else $('rCode').focus();
        },
        back: hub,
      },
    );
    $('rCode').onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') $('sheetIn').querySelector('[data-a=join]').click();
    };
  }
  function room(code, host) {
    leave();
    Sound.start();
    const me = (net = { host, code, peer: false, hair: 0, target: host ? opt.target : 0, go: null, pal: null, sent: 0, on: false });
    const mineOnly = (f) => (...a) => net === me && f(...a);
    const on = {
      up: () => ((me.on = true), roomSheet()),
      fail: () => !me.go && palSheet('인터넷에 연결하지 못했어요. 와이파이 대신 데이터로 해 보세요.', code),
      full: () => palSheet('이미 두 명이 찬 방이에요.'),
      old: () => palSheet('게임이 새로 바뀌었어요. 두 사람 모두 새로고침해 주세요.'),
      peer: (d) => {
        me.peer = true;
        me.hair = hair4(d && d.h);
        play('good');
        if (mode !== 'play') (stage(), roomSheet());
        on.hey(d);
      },
      hey: (d, away) => {
        if (!d) return;
        me.away = !!away;
        me.hair = hair4(d.h);
        if (host) return;
        if (me.target !== d.t && [5, 7, 11].includes(d.t)) {
          me.target = d.t;
          if (mode !== 'play') roomSheet();
        }
        const g = d.g;
        if (g && Number.isInteger(g.n) && (!me.go || g.n > me.go.n) && [5, 7, 11].includes(g.t)) palStart({ n: g.n, t: g.t, f: g.f ? 0 : 1 });
      },
      gone: () => {
        me.peer = false;
        const s = m && mode === 'play' && m.phase !== 'over' ? `<p>점수는 ${m.score[0]} 대 ${m.score[1]}이었어요.</p>` : '';
        if (!me.go && host) return stage(), roomSheet();
        leave();
        stage();
        play('dull');
        sheet(`<h2>친구가 나갔어요</h2>${s}<div class="row">${btn('home', '처음으로', 'sub')}${btn('again', '다시 만나기')}</div>`, true, { home: hub, again: () => palSheet() });
      },
      p: (q) => {
        if (!me.pal || q.n !== me.go.n) return;
        me.pal.take(q.d, performance.now());
      },
    };
    for (const k in on) on[k] = mineOnly(on[k]);
    me.room = new Net.Room({
      code,
      host,
      hello: () => ({ host, h: opt.hair, t: me.target, g: host ? me.go : null }),
      on: (k, ...a) => on[k] && on[k](...a),
    });
    stage();
    roomSheet();
  }
  function roomSheet() {
    const n = net;
    if (!n || mode === 'play') return;
    const say = !n.on ? '연결하는 중이에요' : n.peer ? (n.host ? `${Player.NAMES[n.hair]} 선수로 친구가 들어왔어요!` : '방장이 시작하면 바로 경기해요') : n.host ? '친구를 기다리는 중이에요' : '방을 찾는 중이에요. 번호가 맞는지 확인해 주세요';
    const pick = `<div class="pick"><span>점수</span><div>${[5, 7, 11].map((v) => `<button type="button" data-a="set" data-v="${v}" aria-pressed="${n.target === v}">${v}점</button>`).join('')}</div></div>`;
    sheet(
      `<h2>방 번호 <span class="code">${n.code}</span></h2>${
        n.host && !n.peer ? `<div class="qr"><canvas id="qr" aria-label="방 링크 QR"></canvas><p>친구가 QR을 찍거나 방 번호를 넣으면 만나요.</p></div>` : ''
      }<p aria-live="polite"><b>${say}</b></p>${n.host ? pick : n.target ? `<p>${n.target}점 단식</p>` : ''}${n.host && n.peer ? btn('go', '경기 시작') : ''}<div class="row">${btn('back', n.host ? '방 닫기' : '나가기', 'sub')}${n.host && !n.peer ? btn('share', '링크 보내기', 'sub') : ''}</div>`,
      true,
      {
        set: (b) => {
          n.target = opt.target = +b.dataset.v;
          keep();
          n.room.hey();
          roomSheet();
        },
        go: () => palGo(),
        back: () => palSheet(),
        share: async (b) => {
          const url = link(n.code);
          try {
            if (navigator.share && document.body.classList.contains('touch')) await navigator.share({ title: '피클볼 한판', text: '피클볼 한판 하자!', url });
            else {
              await navigator.clipboard.writeText(url);
              b.textContent = '복사했어요!';
            }
          } catch (e) {
            if (e.name !== 'AbortError') b.textContent = '번호로 알려 주세요';
          }
        },
      },
    );
    if ($('qr')) QR.draw($('qr'), link(n.code));
  }
  // 방장이 경기를 연다. 친구에게는 인사에 실어 되풀이해 알리므로 놓치지 않는다
  function palGo() {
    if (!net || !net.host || !net.peer) return;
    const f = Math.random() < 0.5 ? 1 : 0;
    const go = { n: (net.go ? net.go.n : 0) + 1, t: net.target, f };
    net.go = go;
    net.room.hey();
    palStart(go);
  }
  function palStart(go) {
    net.go = go;
    cup = -1;
    cls = null;
    foe = TEAM[1];
    cast(1, net.hair);
    wear();
    court.time('day');
    relight();
    m = new PB.Match({ doubles: false, net: true, level: 'normal', target: go.t, first: go.f });
    net.pal = new Pal(m);
    net.room.long = true;
    enter();
    $('usN').textContent = '나';
    $('foeN').textContent = '친구';
    Music.play('match');
    board();
  }
  function palTick() {
    const n = net,
      now = performance.now();
    if (!n || !n.pal) return;
    n.pal.pump();
    const R1 = n.room,
      gap = mode !== 'play' || m !== n.pal.m ? 500 : R1.direct ? 45 : R1.close2 ? 66 : 115;
    if (n.pal.fresh || now - n.sent > gap) {
      n.sent = now;
      R1.fast({ k: 'p', n: n.go.n, d: n.pal.post(now) });
    }
    const quiet = now - (n.pal.seen || (n.pal.seen = now)),
      w = mode === 'play' && m.phase !== 'over' && (n.away || quiet > 2500);
    if ($('wait').hidden === w) {
      $('wait').hidden = !w;
      $('wait').textContent = n.away ? '친구가 잠깐 자리를 비웠어요' : '친구를 기다리는 중이에요';
    }
  }
  function palResult() {
    const win = m.winner === 0,
      s = m.stat;
    sheet(
      `<h2>${win ? '친구를 이겼어요!' : '친구가 이겼어요'}<small>${m.score[0]} 대 ${m.score[1]}</small></h2>
      <div class="stats"><div><b>${s.longest}</b>가장 긴 랠리</div><div><b>${s.perfect}</b>딱 맞은 공</div><div><b>${s.dink}</b>딩크</div></div>
      <p>${net.host ? '끝나면 패들을 톡 맞대며 인사해요.' : '방장이 한 번 더를 누르면 바로 이어져요.'}</p>
      <div class="row">${btn('home', '그만하기', 'sub')}${net.host ? btn('again', '한 번 더') : ''}</div>`,
      true,
      { home: hub, again: palGo },
    );
  }
  addEventListener('pagehide', leave);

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
        $('judge').className = '';
        for (const d of dolls) d.act = '';
        if (!cls) {
          board();
          const c = m.call;
          call(c.join(' - '), 1.35, m.lv.help ? '서브하는 쪽 점수를 먼저 말해요' : '');
          const pt = max(...m.score) >= m.cap - 1 || (max(...m.score) >= m.target - 1 && m.score[0] !== m.score[1]);
          Sound.crowd(pt ? 1 : 0.55);
          ump.act = m.serveTeam ? 'signalR' : 'signalL';
          ump.t = 1.2;
        }
      } else if (e.k === 'serve') {
        if (m.server.id === 0 && !m.auto) hint('방향키로 방향을 정하고 <b>치기</b>'.replace('방향키', document.body.classList.contains('touch') ? '스틱' : '방향키'), 1.6);
      } else if (e.k === 'hit') {
        const d = dolls[e.p.id],
          k = e.kind;
        d.act = k === 'serve' ? 'under' : k === 'smash' ? 'smash' : k === 'punch' ? 'punch' : k === 'dink' || k === 'drop' ? 'dink' : k === 'lob' ? 'fh' : e.side > 0 ? 'fh' : 'bh';
        d.low = e.y < 0.78 && k !== 'serve';
        d.at = 0;
        d.to.set(e.x, e.y, e.z);
        d.w = 1;
        heat = k === 'smash' ? 1 : k === 'drive' || k === 'punch' ? 0.45 : 0.1;
        if (k === 'smash') {
          play('smack');
          burst(e.x, e.y, e.z, 16, ['#ffd84a', '#ffffff', '#ff9d3c'], 5);
          if (!calm) (shake = 0.1), (punch = 0.05);
        } else if (k === 'dink' || k === 'drop') play('dink');
        else play('pock', k === 'drive' ? 0.8 : 0.4);
        popS.position.set(e.x, e.y, e.z);
        popS.life = 1;
        popS.material.color.set(e.p.id === 0 && e.q === 3 ? '#ffd84a' : '#ffffff');
        if (e.p.id === 0 && e.q === 3) burst(e.x, e.y, e.z, 10, ['#ffd84a', '#ffffff', '#ffc2d8'], 3.4);
        past.length = 0;
      } else if (e.k === 'timing') {
        if (e.over) word('너무 길어요', 0);
        else word(e.serve ? ['키친에 떨어지겠어요', '조금 짧아요', '좋아요!', '깊숙이!'][e.q] : e.q === 3 ? '딱!' : e.q === 2 ? '좋아요!' : e.early ? '조금 빨라요' : '조금 늦어요', e.q);
        if (e.q === 3) play('ding');
      } else if (e.k === 'whiff') {
        const d = dolls[e.p.id];
        d.act = 'miss';
        d.at = 0;
        play('swing');
        if (e.p.id === 0) word(e.far ? '닿지 않았어요' : '너무 빨라요', 0);
      } else if (e.k === 'wait') {
        hint(e.why === 'two' ? '아직이에요! <b>한 번 튄 다음</b>에 쳐요' : '키친 안에서는 <b>튄 공만</b> 칠 수 있어요', 1.8);
        play('dull');
        if (e.why === 'kitchen') warn = 1;
      } else if (e.k === 'bounce') {
        if (e.v > 0.8) play('bnc', e.v);
        dent.position.set(e.x, 0.016, e.z);
        dent.life = 1;
        burst(e.x, 0.05, e.z, 3, ['#ffffff', '#ffc2d8'], 1.4, 0.7);
        if (cls && m.lastTeam === 0 && e.n === 1 && m.phase === 'rally') {
          const id = cls.id,
            far = e.z < 0;
          if (id === 'dink') drillEnd(abs(e.z) < K + 0.25, abs(e.z) < K + 0.25 ? '' : 'long');
          else if (id === 'volley') drillEnd(cls.vol, 'wait');
          else if (far) drillEnd(true);
        }
      } else if (e.k === 'net') {
        court.netU.hit.value.set(e.x, 0, clamp(e.v * 0.03, -0.25, 0.25));
        play('net');
      } else if (e.k === 'end') ended(e);
      else if (e.k === 'over') {
        endAt = clock + 1.6;
        snap = true;
        $('hud').hidden = true;
        play('win');
        play('clap');
        crowd.hype[m.winner] = 1.3;
        for (let i = 0; i < 3; i++) burst((i - 1) * 1.2, 2.4, 3.8, 36, ['#ffc2d8', '#ffffff', '#ffd84a', '#ff5b57'], 6, 1.4);
        if (m.winner === 0) Music.play('title');
      }
    }
  }
  function ended(e) {
    const us = e.win === 0;
    if (cls) {
      if (e.by && e.by.team === 0) drillEnd(false, e.why);
      else drillEnd(false, e.why === 'twice' ? 'twice' : '');
      return;
    }
    const w = WHY[e.why],
      great = e.why === 'twice';
    if (e.why === 'kitchen') warn = e.by.team ? 2 : 1;
    crowd.hype[us ? 0 : 1] = e.hits > 8 ? 1.2 : 0.8;
    play(us ? 'cheer' : 'aww');
    play('whistle', 1);
    const why = great ? (us ? '공이 두 번 튈 때까지 상대가 못 쳤어요.' : '공이 두 번 튀기 전에 쳐야 해요.') : `${e.by.team ? '상대' : e.by.id ? '짝꿍' : '나'}: ${w[1]}`;
    const sv = e.kind;
    const extra = e.change
      ? '6점! 대회에서는 이때 코트를 바꿔요(코트 체인지).'
      : !m.lv.help
      ? ''
      : sv === 'point'
        ? m.doubles
          ? '서브한 팀이 이겨서 1점! 짝꿍과 자리를 바꿔요.'
          : '서브한 쪽이 이겨서 1점!'
        : `받는 쪽이 이겨도 1점! 서브권도 ${m.serveTeam ? '상대에게 가요' : '우리에게 와요'}.`;
    const head = us ? '우리 득점!' : '상대 득점';
    judge(head, `${!great ? `<strong style="font-weight:400">${w[0]}</strong> ` : ''}${why}${extra ? `<em>${extra}</em>` : ''}`, us ? '#e8423f' : foe.css);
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
      F = clamp(wide, 40, tall ? 74 : 52);
      const back = clamp(me.z, 2.2, 7.4);
      tp.set(me.x * (tall ? 0.62 : 0.42), tall ? 5.7 : 4.3, back * 0.66 + (tall ? 8.6 : 8.2));
      tl.set(me.x * (tall ? 0.5 : 0.3) + b.x * 0.1, (tall ? 0.3 : 0.2) + max(0, b.y - 2.4) * 0.3, tall ? 0.6 : -0.2);
      if (document.body.classList.contains('touch') && tall) Y = 0.1;
      const up = clamp(b.y - 2.6, 0, 4);
      F += up * 2;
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
  const AFTER = { fh: ['fhHit', 'fhUp'], bh: ['bhHit', 'bhUp'], dink: ['dinkHit', 'dinkUp'], punch: ['punchHit', 'punchHit'], smash: ['smash', 'follow'], under: ['underHit', 'underUp'], miss: ['fhHit', 'fhUp'] };
  function pose(p, d) {
    const A = AFTER[d.act];
    if (m.phase === 'over') return m.winner === p.team ? (p.id % 2 ? 'cheer' : 'fist') : 'ptap';
    if (A && d.at < 0.13) return d.low ? 'dinkHit' : A[0];
    if (A && d.at < (d.act === 'dink' ? 0.4 : 0.5)) return A[1];
    if (/cheer|fist|sad/.test(d.act) && m.phase === 'dead') return d.at < 0.25 && m.phaseT < 0.4 ? 'pready' : d.act;
    if (m.phase === 'ready' || m.phase === 'serve') return p === m.server ? (m.phase === 'serve' && m.phaseT > 0.12 ? 'underWind' : 'hold') : 'pready';
    const pl = m.plan;
    if (pl && pl.who === p && !pl.leave) {
      const t = pl.t - m.time;
      if (t < 0.52) return pl.volley ? (pl.y > 1.45 ? 'wind' : 'punchWind') : pl.y < 0.78 && (abs(pl.z) < 3.6 || t < 0.16) ? 'dinkWind' : pl.side > 0 ? 'fhWind' : 'bhWind';
    }
    if (m.phase === 'rally' && m.lastTeam !== p.team && m.time - m.hitAt < 0.16) return 'psplit';
    return 'pready';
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
    else if (m.phase === 'rally') yaw = face + clamp(Math.atan2((b.x - p.x) * dir, max(1.5, abs(b.z - p.z))) * 0.45, -0.45, 0.45);
    d.yaw += (yaw - d.yaw) * (1 - exp(-dt * 9));
    d.g.position.set(p.x, 0, p.z);
    d.g.rotation.y = d.yaw;
    const f = (sin(d.yaw) * p.vx + cos(d.yaw) * p.vz) / (sp || 1),
      s = (cos(d.yaw) * p.vx - sin(d.yaw) * p.vz) / (sp || 1);
    const lx = clamp((b.x - p.x) * dir * 0.25, -0.6, 0.6),
      ly = clamp((b.y - 1.4) * 0.22, -0.35, 0.5);
    const mood = m.phase === 'over' || m.phase === 'dead' ? (/cheer|fist/.test(a) ? 'joy' : a === 'sad' ? 'sad' : 'calm') : m.phase === 'rally' && m.plan && m.plan.who === p ? 'grit' : 'calm';
    d.update(dt, a, { sp, fwd: f, side: s, air: 0, tilt: 0, t: clock, fast: d.at < 0.2 && !!AFTER[d.act], mood, look: m.phase === 'over' ? null : [lx, ly] });
    // 패들이 공에 닿게 팔을 뻗는다
    let w = 0;
    const pl = m.plan;
    nm.set(0, 0.12, dir).normalize();
    if (AFTER[d.act] && d.act !== 'miss' && d.at < 0.2) {
      w = 1 - d.at / 0.2;
      v3.copy(d.to).addScaledVector(nm, d.at * 2.2);
      v3.y += d.at * (d.act === 'smash' ? -2 : 1.2);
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
    orb.visible = rim.visible = orbS.visible = false;
    cueIn.visible = cueOut.visible = mine.visible = spot.visible = box.visible = aimD.visible = trail.visible = false;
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
      rim.scale.setScalar(1);
      if (won) orb.visible = false;
      else if (mode === 'hub') {
        const na = vh > vw ? 0.12 : 0;
        show(0, 0.42 - na * 0.6, Z + 0.35, -0.28, 'showoff', dt);
        show(1, -0.62 + na, Z - 0.35, 0.3, 'akimbo', dt);
        show(2, 1.5, Z - 0.75, -0.5, 'pready', dt, 'calm');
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
          if (q[3] === 'left') (d.bones.handL.getWorldPosition(v3), (v3.y += 0.02), v3.add(nm.set(sin(q[2]), 0, cos(q[2])).multiplyScalar(0.09)));
          else if (q[3] === 'hit') (d.gear.center.getWorldPosition(v3), v3.add(nm.set(sin(q[2]), 0, cos(q[2])).multiplyScalar(0.09)));
          else v3.set(sin(q[2]) * 0.75 - cos(q[2]) * 0.35, 0.07 + abs(sin(c * 2.4)) * 0.45, Z + cos(q[2]) * 0.75 + sin(q[2]) * 0.35);
          orb.position.copy(v3);
          rim.position.copy(v3);
          orb.visible = rim.visible = q[3] !== 'hit' || c > 0.78;
        }
      }
    } else {
      const b = m.ball,
        me = m.all[0];
      if (!m.doubles) (hide(1), hide(3));
      for (const p of m.players) person(p, dolls[p.id], dt);
      const held = m.phase === 'ready' || m.phase === 'serve';
      orb.position.set(b.x + m.pop.x, max(0.045, b.y + m.pop.y), b.z + m.pop.z);
      if (held) {
        const d = dolls[m.server.id];
        d.g.updateMatrixWorld(true);
        d.bones.handL.getWorldPosition(orb.position);
        orb.position.z += m.server.team ? 0.09 : -0.09;
        orb.position.y += 0.02;
      }
      orb.rotation.x += dt * b.vz * 2.4;
      orb.rotation.z -= dt * b.vx * 2.4;
      rim.position.copy(orb.position);
      // 멀리 있는 공은 조금 키워 잘 보이게 한다
      orb.scale.setScalar(clamp(cam.position.distanceTo(orb.position) * 0.1, 1, 1.9));
      rim.scale.copy(orb.scale);
      orb.visible = rim.visible = true;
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
            r = 0.055 * (1 - i / TR);
          nm.copy(q).sub(n);
          v3.copy(cam.position).sub(q).cross(nm).normalize();
          if (!isFinite(v3.x) || nm.lengthSq() < 1e-8) v3.set(0, 0, 0);
          tp0.set([q.x + v3.x * r, q.y + v3.y * r, q.z + v3.z * r, q.x - v3.x * r, q.y - v3.y * r, q.z - v3.z * r], i * 6);
          const al = (1 - i / TR) * (0.35 + heat * 0.5);
          for (const o of [0, 4]) tcol.set(heat > 0.8 ? [1, 0.45, 0.06, al] : [0.95, 1, 0.55, al], i * 8 + o);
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
          if (!m.told) hint('아웃 볼! <b>치지 말고</b> 지켜봐요', 0.9);
        } else {
          const hot = abs(t) < 0.1 * m.lv.win,
            c = hot ? '#ff3b30' : pl.volley ? '#ffd84a' : '#ffffff';
          for (const s of [cueIn, cueOut]) {
            s.position.set(pl.x, pl.y, pl.z);
            s.material.color.set(c);
            s.visible = t > -0.25;
          }
          cueIn.scale.setScalar(0.34);
          cueOut.scale.setScalar(0.34 + clamp(t, 0, 1.1) * 1.5);
          cueOut.material.opacity = clamp(1.3 - t, 0, 1);
          spot.visible = true;
          spot.position.set(pl.body.x, 0.017, pl.body.z);
        }
      }
      // 서브
      const mineSv = m.phase === 'serve' && m.server === me && !m.auto;
      $('gauge').hidden = !mineSv;
      box.visible = held && m.lv.help;
      box.position.set((m.goal * W) / 2, 0.013, (m.server.team ? 1 : -1) * (K + (L - K) / 2));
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
        aimD.position.set(clamp(m.goal * 1.5 + m.stick.x * 1.05, m.goal > 0 ? 0.35 : -2.8, m.goal > 0 ? 2.8 : -0.35), 0.017, -5.2);
      }
      // 투 바운스 표시
      const h = m.hits,
        done = h >= 3 ? 2 : h === 2 ? (m.bounces ? 2 : 1) : h === 1 && m.bounces ? 1 : 0,
        two = $('two');
      two.hidden = !!cls && !/two|serve/.test(cls.id);
      const key = m.phase === 'rally' ? (done === 2 && h >= 3 ? 'ok' : done) : m.phase === 'dead' ? two.dataset.k : 0;
      if (two.dataset.k !== String(key)) {
        two.dataset.k = key;
        two.className = key === 'ok' ? 'ok' : '';
        two.firstElementChild.textContent = key === 'ok' ? '이제 발리 가능!' : '투 바운스';
        two.children[1].className = done > 0 ? 'on' : '';
        two.children[2].className = done > 1 ? 'on' : '';
      }
      if (m.lv.help && m.phase === 'rally' && !m.auto && pl && pl.who === me && !pl.out && hintT <= 0 && !cls) {
        if (m.hits <= 2) hint('한 번 <b>튄 다음</b>에 쳐요', 0.5);
        else if (pl.y > 1.4 && pl.volley) hint('높은 공! <b>스매시</b> 기회', 0.5);
        else if (abs(pl.z) < 3 && pl.y < 0.65) hint('낮은 공은 <b>딩크</b>로 톡', 0.5);
      }
    }
    // 공통 효과
    warn = max(0, warn - dt * 0.8 * (warn > 1 ? 0 : 1));
    if (playing && m.phase === 'ready') warn = 0;
    kit[0].visible = warn > 0 && warn <= 1;
    kit[1].visible = warn > 1;
    kit[0].material.opacity = 0.5 * min(1, warn * 2);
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
    if (net) palTick();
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
          cls.frozen = m.gauge > (z[1] + z[2]) / 2 && m.phaseT < m.lv.gauge;
        } else if (m.phase === 'rally' && pl && pl.who.id === 0) {
          if (!m.want && pl.t - m.time < 0.035 && pl.t > m.time) cls.frozen = true;
        } else cls.frozen = false;
        if (cls.frozen) hint('지금! ' + D.tip.replace(/^.*?<b>/, '<b>') + '를 눌러요', 0.3);
        else if (hintT <= 0) hint(D.tip, 0.5);
      } else if (cls) {
        cls.frozen = false;
        if (hintT <= 0 && !cls.state) hint(Lesson[cls.id].drill.tip, 0.5);
      }
      if (!(cls && cls.frozen)) {
        m.update(dt);
        if (cls && m.ev.some((e) => e.k === 'hit' && e.p.id === 0)) cls.vol = m.ev.find((e) => e.k === 'hit' && e.p.id === 0).vol;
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
  {
    // 친구가 보낸 링크로 들어왔다. 소리를 켜려면 한 번 눌러야 한다
    const c = (query.get('r') || '').replace(/\D/g, '');
    if (c.length === 6) {
      history.replaceState(null, '', location.pathname);
      palSheet('들어가기를 누르면 친구 방으로 가요.', c);
    }
  }
  window.__g = {
    get m() { return m; },
    get cls() { return cls; },
    get net() { return net; },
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

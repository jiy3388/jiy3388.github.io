// 화면과 조작. 규칙은 engine.js, 선수는 players.js, 경기장은 field.js, 교실의 글은 lesson.js
(async () => {
  'use strict';
  const T = THREE,
    { S, DEF, RUN, PZ, PLATE } = BB,
    { abs, min, max, hypot, sin, cos, exp, atan2, PI } = Math,
    $ = (i) => document.getElementById(i),
    clamp = (v, a, b) => max(a, min(b, v)),
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    small = min(screen.width, screen.height) < 700,
    query = new URLSearchParams(location.search),
    HZ = 2.6; // 첫 화면과 교실에서 선수가 서는 자리
  const store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('pb.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('pb.' + k, JSON.stringify(v));
      } catch {}
    },
  };
  const play = (k, a) => Sound.play(k, a);


  // ---- 글과 색 ----
  const US = { name: '우리', base: '#ffffff', trim: '#e23b4e', short: '#ffffff', line: '#1d2754', num: '#1d2754', cap: '#1d2754', brim: '#e23b4e', pin: 1, mark: '한', bat: '#ffd21f', css: '#e23b4e' };
  const FOE = { name: '상대', base: '#2b3a78', trim: '#ffb52e', short: '#e9ecf4', line: '#ffffff', num: '#ffffff', cap: '#2b3a78', brim: '#ffb52e', mark: '별', bat: '#59c8ff', css: '#2b3a78' };
  const CUP = [
    { ...FOE, name: '도토리 팀', say: '야구를 막 시작했어요', level: 'easy', base: '#8a5a34', trim: '#f3d9a8', short: '#f6ecd8', cap: '#6b4326', brim: '#f3d9a8', mark: '도', css: '#7a4d2b' },
    { ...FOE, name: '은행 팀', say: '발이 빨라요', level: 'normal', tune: { fs: 4, run: 4.35 }, base: '#ffc531', trim: '#2f6b3a', short: '#ffffff', num: '#2f6b3a', line: '#ffffff', cap: '#2f6b3a', brim: '#ffc531', mark: '은', css: '#2f6b3a' },
    { ...FOE, name: '단풍 팀', say: '멀리 치는 힘이 있어요', level: 'normal', tune: { pow: 0.98, sig: 0.15 }, base: '#f06a2c', trim: '#5a1f2a', short: '#fff3e6', num: '#ffffff', line: '#ffffff', cap: '#5a1f2a', brim: '#f06a2c', mark: '단', css: '#a3401b' },
    { ...FOE, name: '달빛 팀', say: '밤에 강한 지난 대회 우승 팀!', level: 'hard', time: 'night', base: '#2a2350', trim: '#8fd0ff', short: '#d9def0', num: '#ffe27a', line: '#ffe27a', cap: '#1c1838', brim: '#8fd0ff', mark: '달', css: '#3a2f6b' },
  ];
  const SAY = ['시원하게 넘기는 4번 타자', '빈 곳을 찾는 두뇌파', '한 베이스 더 뛰는 에너지 대장', '뜬공은 모두 잡는 수비 장인'];
  const opt = Object.assign({ hair: 0, level: 'easy', innings: 2 }, store.get('opt', {}));
  const saved = Object.assign({ done: [], cup: 0, champ: 0 }, store.get('save', {}));
  const keep = () => (store.set('opt', opt), store.set('save', saved));

  // ---- 준비 ----
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(44, 1, 0.2, 190);
  scene.background = new T.Color('#69b6f0');
  scene.add(new T.HemisphereLight('#ffffff', '#c79a62', 0.9));
  const sun = new T.DirectionalLight('#fff3dc', 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 5, far: 70 });
  sun.shadow.bias = -0.002;
  scene.add(sun, sun.target);
  const people = Player.load();
  people.catch(() => {});
  if (document.fonts)
    await Promise.race([
      Promise.all([
        document.fonts.load('60px "Black Han Sans"', '낮게, 판을 보고 굴려요3구 안에 딱!우리들의 플레이트 야구 한판베이스를 밟으면 아웃마이 볼크게 말해요두 손으로 잡아주황로 달려배트는 내려놓고 뛰하얀은 수비 것오늘의 주인공나합계상대팀도토리은행단풍달빛별0123456789'),
        document.fonts.load('60px "Do Hyeon"', '0123456789데굴통딱'),
      ]).catch(() => {}),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  await people;
  const field = Field.build(scene, R, small);
  let sunSize = 7;
  // 그림자는 화면이 보고 있는 곳 둘레에만 드리운다
  const relight = (x = 0, z = 0, s = 7) => {
    sun.target.position.set(x, 0, z);
    sun.position.copy(Player.LIGHT.sun.value).multiplyScalar(34).add(sun.target.position);
    if (abs(s - sunSize) > 0.5) {
      sunSize = s;
      Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s });
      sun.shadow.camera.updateProjectionMatrix();
    }
  };

  // ---- 선수 ---- 한 팀에 여섯. 0~5 우리, 6~11 상대
  const CH = Player.CHAR,
    HAIR2 = [5, 4, 0, 4];
  const soft = Player.canvas(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(40,14,50,.55)');
    r.addColorStop(1, 'rgba(40,14,50,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const blob = (s) => {
    const o = field.flat(s, s, new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }), 0, 0, 0.011);
    o.renderOrder = -4;
    return o;
  };
  const looks = Array.from({ length: 12 }, () => ({}));
  function cast(f = 1) {
    const set = (i, h, own, k) =>
      Object.assign(looks[i], { hair: h, hc: own ? CH[h].hc : (HAIR2[h] + k) % 6, skin: own ? CH[h].skin : (CH[h].skin + 1 + k) % 3, num: own ? CH[h].num : [10, 7, 12, 9, 3, 8, 11, 6, 14][(h + k * 4) % 9] });
    for (let i = 0; i < 6; i++) {
      set(i, (opt.hair + i) % 4, i < 4, i);
      set(i + 6, (opt.hair + f + i * 3) % 4, false, i + f);
    }
  }
  cast();
  let foe = FOE;
  const dolls = looks.map((l, i) => {
    const d = Player.make(l, i < 6 ? US : FOE);
    Object.assign(d, { shadow: blob(0.95), yaw: PI, act: '', at: 9, team: i < 6 ? 0 : 1 });
    scene.add(d.g);
    return d;
  });
  function wear() {
    dolls.forEach((d, i) => {
      const k = i < 6 ? US : foe;
      d.dress(looks[i], k);
      d.gear.tint(k);
    });
    document.documentElement.style.setProperty('--them', foe.css);
  }
  wear();
  const ump = Player.make({ ref: 1 });
  ump.sh = blob(0.95);
  ump.act = 'stand';
  ump.t = 0;
  ump.g.position.set(4.3, 0, 0.9);
  ump.sh.position.set(4.3, 0.011, 0.9);
  ump.g.rotation.y = -PI / 2 - 0.5;
  scene.add(ump.g);
  const crowd = field.makeCrowd();
  R.domElement.addEventListener('webglcontextrestored', () => setTimeout(crowd.bake, 0));

  // ---- 공 ---- 하얀 공에 빨간 실밥
  const BALL = (() => {
      const m = new T.ShaderMaterial({
        uniforms: { sun: Player.LIGHT.sun },
        vertexShader: 'varying vec3 N,O,E;void main(){O=position;N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);E=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `uniform vec3 sun;varying vec3 N,O,E;
        void main(){vec3 o=normalize(O),c=vec3(1.,.97,.9);float best=9.,at=0.;for(int i=0;i<36;i++){float t=float(i)/36.*6.2832,a=.44;vec3 q=vec3(a*sin(t)-(1.-a)*sin(3.*t)*-.0,0.,0.);q=normalize(vec3(cos(t)+.42*cos(3.*t),sin(t)-.42*sin(3.*t),1.3*sin(2.*t)));float d=distance(o,q);if(d<best){best=d;at=t;}}
        c=mix(c,vec3(.85,.05,.08),smoothstep(.12,.085,best));
        float d=smoothstep(-.1,.1,dot(normalize(N),sun)+.1);c*=mix(vec3(.62,.62,.8),vec3(1.06),d);c+=pow(1.-max(dot(normalize(N),normalize(E)),0.),3.)*.25;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`,
      });
      return m;
    })(),
    orb = new T.Mesh(new T.SphereGeometry(0.062, 24, 18), BALL),
    rim = new T.Mesh(new T.SphereGeometry(0.073, 18, 12), new T.MeshBasicMaterial({ color: '#2a1a24', side: T.BackSide })),
    orbS = blob(0.34);
  orb.castShadow = true;
  scene.add(orb, rim);
  // 꼬리
  const TR = 22,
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
    add(new T.BoxGeometry(0.64, 0.12, 0.52), 0.6, new T.MeshLambertMaterial({ color: '#e23b4e' }));
    trophy.position.set(0, 0, HZ);
    trophy.visible = false;
    scene.add(trophy);
  }


  // ---- 표시 ---- 누를 때를 알려 주는 고리, 떨어질 자리, 내 선수, 베이스 위 화살표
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
  const disc = (r0, r1, c) => {
    const m = new T.Mesh(new T.RingGeometry(r0, r1, 40), new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false }));
    m.rotation.x = -PI / 2;
    m.position.y = 0.02;
    m.renderOrder = -2;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const mine = disc(0.46, 0.56, '#ffffff'),
    spot = disc(0.5, 0.72, '#ffe14a'),
    dent = disc(0.02, 0.16, '#5a3010');
  dent.life = 0;
  const arrow = sprite(
      Player.canvas(128, 128, (g) => {
        g.fillStyle = '#fff';
        g.strokeStyle = '#1d2754';
        g.lineWidth = 12;
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(20, 34);
        g.lineTo(108, 34);
        g.lineTo(64, 106);
        g.closePath();
        g.stroke();
        g.fill();
      }),
    ),
    tag = (t, bg, fg) =>
      sprite(
        Player.canvas(192, 96, (g) => {
          g.fillStyle = bg;
          g.strokeStyle = '#1d2754';
          g.lineWidth = 8;
          g.beginPath();
          g.moveTo(26, 8);
          g.lineTo(166, 8);
          g.quadraticCurveTo(184, 8, 184, 26);
          g.lineTo(184, 70);
          g.quadraticCurveTo(184, 88, 166, 88);
          g.lineTo(26, 88);
          g.quadraticCurveTo(8, 88, 8, 70);
          g.lineTo(8, 26);
          g.quadraticCurveTo(8, 8, 26, 8);
          g.fill();
          g.stroke();
          g.fillStyle = fg;
          g.font = '58px "Black Han Sans",sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(t, 96, 52);
        }),
        8,
      ),
    tags = ['홈', '1루', '2루', '3루'].map((t) => [tag(t, '#ffffff', '#1d2754'), tag(t, '#22c55e', '#ffffff')]);
  // 내려놓은 배트
  const dropped = dolls[0].gear.bat.clone();
  dropped.visible = false;
  scene.add(dropped);

  // 튀는 알갱이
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
    cls = null, // 교실 { id, ok, n, state, frozen }
    paused = false,
    clock = 0,
    shake = 0,
    punch = 0,
    slowT = 0,
    snap = true,
    poseNow = null,
    endAt = 0,
    star = null, // 플레이가 끝나고 비춰 줄 선수
    gone = false;

  // ---- 조작 ----
  const keys = {},
    st = { x: 0, y: 0 };
  const isTouch = () => document.body.classList.contains('touch'),
    touchOn = () => document.body.classList.add('touch');
  if (matchMedia('(pointer: coarse)').matches) touchOn();
  const act = (k) => {
    if (mode !== 'play' || paused || !m) return;
    if (cls && cls.frozen) cls.frozen = false;
    m.press(k);
  };
  const catching = () => m && m.half === 1 && m.live && !m.holder && !m.throw;
  addEventListener('keydown', (e) => {
    keys[e.code] = 1;
    if (mode !== 'play') return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    const c = e.code;
    if (c === 'Escape') return pause();
    if (m.half === 1) {
      if (c === 'Space' || c === 'KeyJ' || c === 'Enter') return act('catch');
      const n = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 0, Digit0: 0, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad0: 0, Numpad4: 0 }[c];
      if (n !== undefined) return act(n);
      if (!catching()) {
        const a = { ArrowRight: 1, ArrowUp: 2, ArrowLeft: 3, ArrowDown: 0, KeyD: 1, KeyW: 2, KeyA: 3, KeyS: 0 }[c];
        if (a !== undefined) act(a);
      }
    } else if (c === 'Space' || c === 'KeyJ' || c === 'Enter') act(m.live ? 'run' : 'hard');
    else if (c === 'KeyK') act(m.live ? 'run' : 'soft');
  });
  addEventListener('keyup', (e) => (keys[e.code] = 0));
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = 0;
  });
  for (const [id, k] of [['pHard', 'hard'], ['pSoft', 'soft'], ['pRol', 'hard'], ['pGo', 'run'], ['pCat', 'catch']])
    $(id).addEventListener('pointerdown', (e) => (e.preventDefault(), act(k)));
  for (const b of document.querySelectorAll('#pDef [data-b]')) b.addEventListener('pointerdown', (e) => (e.preventDefault(), act(+b.dataset.b)));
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
    m = cls = poseNow = star = null;
    cup = -1;
    paused = false;
    snap = true;
    foe = FOE;
    cast();
    wear();
    field.time('day');
    field.score(null);
    relight(0, HZ, 5);
    $('hud').hidden = true;
    $('hub').hidden = false;
    sheet('');
    $('wName').textContent = Player.NAMES[opt.hair];
    $('wSay').textContent = SAY[opt.hair];
    $('mClassS').textContent = saved.done.length ? `${saved.done.length} / ${Lesson.order.length} 배웠어요` : '처음이라면 여기부터!';
    $('mCupS').textContent = saved.champ ? `우승 ${saved.champ}번` : saved.cup ? `${CUP[saved.cup].name} 차례` : '네 팀을 이겨라';
    for (const [b, o] of [['bMus', Music], ['bSnd', Sound]]) $(b).setAttribute('aria-pressed', o.on);
    Music.play('title');
    Music.duck(false);
    Sound.crowd(0);
  }
  const LEAF = ['#ffd53a', '#ffffff', '#f0793a'];
  const turn = (d) => {
    opt.hair = (opt.hair + d + 4) % 4;
    keep();
    play('tap');
    hub();
    snap = false;
    burst(0.4, 1.4, HZ, 30, LEAF, 4);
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
      `<h2>바로 경기</h2>${P('level', '상대', [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']])}${P('innings', '길이', [[1, '1회'], [2, '2회'], [3, '3회']])}<p>우리 팀 투수가 굴려 준 공을 <b>3구 안에</b> 쳐요. <b>3아웃</b>이면 공격과 수비를 바꿔요.</p><div class="row">${btn('back', '뒤로', 'sub')}${btn('go', '경기 시작')}</div>`,
      true,
      {
        back: hub,
        go: () => start(),
        set: (b) => {
          opt[b.dataset.k] = b.dataset.k === 'innings' ? +b.dataset.v : b.dataset.v;
          keep();
          setup();
        },
      },
    );
  }
  function cupSheet() {
    $('hub').hidden = true;
    sheet(
      `<h2>가을 대회<small>2회 경기, 네 팀을 차례로 이기면 우승!</small></h2><div class="list">${CUP.map(
        (c, i) => `<button type="button" data-a="go" data-i="${i}" class="${i < saved.cup ? 'done' : i === saved.cup ? 'on' : ''}" ${i > saved.cup ? 'disabled' : ''}><b>${c.name}</b>${i < saved.cup ? '이겼어요!' : c.say}</button>`,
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
    foe = q || FOE;
    cast(q ? c : 1);
    wear();
    field.time(q && q.time ? q.time : 'day');
    m = new BB.Match({ level: q ? q.level : opt.level, innings: q ? 2 : opt.innings, tune: q && q.tune, auto: query.has('auto') });
    enter();
    $('foeN').textContent = q ? q.name : '상대';
    Music.play(q && q.time ? 'final' : 'match');
    Sound.crowd(0.5);
    board();
    call('플레이볼!', 1.4, '우리 팀 먼저 공격');
  }
  function enter() {
    mode = 'play';
    paused = gone = false;
    snap = true;
    star = null;
    past.length = 0;
    poseNow = null;
    dropped.visible = false;
    for (const d of dolls) (d.act = ''), (d.at = 9);
    $('hub').hidden = true;
    $('hud').hidden = false;
    $('judge').className = $('call').className = $('hint').className = $('word').className = '';
    hintT = 0;
    $('board').hidden = $('info').hidden = !!cls;
    sheet('');
    Music.duck(false);
    if (document.activeElement) document.activeElement.blur();
  }
  function pause() {
    if (mode !== 'play' || paused || m.phase === 'over') return;
    paused = true;
    Music.duck(true);
    sheet(
      `<h2>잠깐 쉬어요</h2><p><b>공격:</b> ${isTouch() ? '스틱으로 보낼 쪽을 정하고 ‘크게’나 ‘짧게’를 눌러요.' : '방향키로 보낼 쪽을 정하고 스페이스(크게)나 K(짧게)를 눌러요.'}</p><p><b>수비:</b> ${isTouch() ? '뜬공은 ‘잡기’, 공을 잡으면 던질 베이스를 눌러요. 선수는 알아서 공으로 달려가요.' : '뜬공은 스페이스로 잡고, 공을 잡으면 방향키로 던져요. 오른쪽 1루, 위 2루, 왼쪽 3루, 아래 홈이에요.'}</p><div class="row">${btn('quit', '그만하기', 'sub')}${btn('on', '이어서 하기')}</div>`,
      false,
      {
        quit: () => (cls ? classSheet() : hub()),
        on: () => {
          paused = false;
          sheet('');
          Music.duck(false);
        },
      },
    );
  }
  $('bPause').onclick = pause;
  document.addEventListener('visibilitychange', () => document.hidden && mode === 'play' && pause());

  function board() {
    if (!m) return;
    $('s0').textContent = m.score[0];
    $('s1').textContent = m.score[1];
    $('inn').textContent = `${m.inning}회 ${m.half ? '말' : '초'}`;
    [...$('outs').children].forEach((o, i) => (o.className = i < m.outs ? 'on' : ''));
    for (const r of $('dia').querySelectorAll('rect')) r.setAttribute('class', m.on.some((q) => q.base === +r.dataset.b) ? 'on' : '');
    [...$('cnt').querySelectorAll('i')].forEach((o, i) => (o.className = i < 3 - m.pitches ? '' : 'off'));
    if (!cls) field.score(m, ['우리', foe.name.replace(' 팀', '')]);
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
      last = cup === CUP.length - 1 && win;
    if (cup >= 0 && win && cup === saved.cup) {
      saved.cup = last ? 0 : saved.cup + 1;
      if (last) saved.champ++;
      keep();
    }
    const next = cup >= 0 && win && !last;
    const tip = win
      ? '좋은 호흡이었어요! 다음에는 병살(한 번에 두 명 아웃)에 도전해 봐요.'
      : s.hits < 3
        ? '안타가 적었다면 ‘짧게’로 정확히 맞혀 봐요. 구르는 공도 수비가 놓치면 안타가 돼요.'
        : s.outs < 4
          ? '수비에서는 공을 잡기 전에 던질 베이스를 미리 골라 두면 빨라요.'
          : '멀리 친 공에는 ‘한 베이스 더!’를 눌러 봐요.';
    sheet(
      `<h2>${last ? '가을 대회 우승!' : win ? '이겼어요!' : m.winner < 0 ? '비겼어요!' : '아쉽게 졌어요'}<small>${m.score[0]} 대 ${m.score[1]}</small></h2>
      <div class="stats"><div><b>${s.hits}</b>안타</div><div><b>${s.outs}</b>아웃 잡기</div><div><b>${s.perfect}</b>딱 맞은 공</div></div>
      <p>${tip}</p>
      <div class="row">${btn('home', '처음으로', 'sub')}${btn('again', next ? '다음 팀!' : last ? '한 번 더' : '다시 하기')}</div>`,
      true,
      { home: hub, again: () => (next ? start(cup + 1) : last ? cupSheet() : start(cup)) },
    );
  }

  // ---- 교실 ----
  function classSheet() {
    mode = 'pose';
    cls = m = star = null;
    snap = true;
    foe = FOE;
    field.time('day');
    field.score(null);
    relight(0, HZ, 5);
    poseNow = ['batReady', 'batRest', 0.6, 'bat'];
    $('hub').hidden = $('hud').hidden = true;
    Music.play('title');
    Music.duck(false);
    sheet(
      `<h2>야구 교실<small>보고, 해 보고, 맞혀 봐요</small></h2><div class="list">${Lesson.order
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
    poseNow = B ? ['point', 'stand', -0.4, 'cap'] : [q[0], q[2], q[3], q[4] || ''];
    poseNow.t = 0;
    sheet(
      `<h2>${l.name}<small>${l.key}</small></h2>${B ? `<div class="bigN">${q[0]}</div>` : ''}<p>${n + 1}. ${q[1]}</p><div class="row">${btn('back', n ? '이전' : '목록', 'sub')}${btn('next', !end ? '다음' : l.drill ? '해 보기!' : '퀴즈!')}</div>`,
      true,
      { back: () => (n ? see(id, n - 1) : classSheet()), next: () => (!end ? see(id, n + 1) : l.drill ? drill(id) : quiz(id, 0)) },
    );
  }
  function drill(id) {
    const D = Lesson[id].drill;
    cls = { id, kind: id, ok: 0, n: D.n, state: '', t: 0, frozen: false };
    m = new BB.Match({ level: 'easy', innings: 1, drill: cls, tune: id === 'run' ? { react: 1.2, hand: 1.3, fs: 3 } : {} });
    m.scene(id, 0);
    enter();
    call(D.goal, 1.7, `${D.n}번 성공하면 통과!`);
    Music.play('match');
  }
  function drillEnd(ok, t, s) {
    if (!cls || cls.state) return;
    cls.state = 'next';
    cls.t = ok ? 1.7 : 2.5;
    if (ok) {
      cls.ok++;
      play('good');
      crowd.hype[0] = 0.8;
      judge(t || ['좋아요!', '바로 그거예요!', '완벽해요!'][min(2, cls.ok - 1)], `${cls.ok} / ${cls.n}`, '#1f6b4a');
      ump.act = 'cheer';
      ump.t = 1.4;
    } else {
      play('dull');
      judge(t || '한 번 더!', s || '', '#1d2754');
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
    gone = false;
    star = null;
    dropped.visible = false;
    snap = true;
    m.scene(cls.id, cls.ok);
    past.length = 0;
  }
  function quiz(id, n) {
    const l = Lesson[id],
      [q, a, why] = l.quiz[n];
    mode = 'pose';
    cls = m = null;
    poseNow = ['showoff', 'stand', -0.4, 'cap'];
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
              poseNow = ['cheer', 'showoff', 0.2, 'cap'];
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
    poseNow = ['fist', 'stand', 0.3, 'cap'];
    burst(0, 1.6, HZ, 50, LEAF, 5);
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
    $('call').style.fontSize = t.length > 8 ? 'clamp(30px,5.4vw,58px)' : '';
    $('call').className = 'on';
    $('judge').className = '';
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
  const v3 = new T.Vector3(),
    BN = ['홈', '1루', '2루', '3루'],
    D = (p) => dolls[p.id],
    name = (p) => (looks[p.id].hair < 4 && p.id < 4 ? Player.NAMES[looks[p.id].hair] : p.team ? '상대 타자' : '우리 타자');
  const setAct = (p, a) => ((D(p).act = a), (D(p).at = 0));
  let lastOut = null,
    nOut = 0;
  function events() {
    for (const e of m.ev.splice(0)) {
      if (e.k === 'batter') {
        $('judge').className = '';
        lastOut = null;
        nOut = 0;
        star = null;
        gone = false;
        snap = true;
        dropped.visible = false;
        for (const d of dolls) (d.act = ''), (d.at = 9);
        board();
        if (!cls && callT <= 0 && m.phase !== 'change') call(e.p.team ? '수비!' : name(e.p), 1.3, e.p.team ? `${m.outs}아웃, 던질 곳을 미리 생각해요` : `등번호 ${looks[e.p.id].num}번, ${m.outs}아웃`);
      } else if (e.k === 'change') {
        call(m.half ? '수비 차례' : '공격 차례', 2.6, `${m.inning}회 ${m.half ? '말, 3아웃을 잡아요' : '초'}`);
        play('whistle', 2);
        board();
      } else if (e.k === 'wind') {
        $('judge').className = '';
      } else if (e.k === 'roll') play('slide');
      else if (e.k === 'pop') {
        play('set');
        burst(0, 0.12, -0.2, 5, ['#ffffff', '#e8c090'], 1.6, 0.6);
      } else if (e.k === 'swing') play('swing');
      else if (e.k === 'whiff') {
        if (m.myBat) word(m.miss ? '공이 빠졌어요' : e.early ? '너무 빨라요' : '너무 늦어요', 0);
      } else if (e.k === 'hit') {
        const b = m.ball,
          q = e.q;
        hintT = 0;
        popS.position.set(b.x, b.y, b.z);
        popS.life = 1;
        popS.material.color.set(q === 3 ? '#ffd84a' : '#ffffff');
        heat = q === 3 ? 1 : q === 2 ? 0.5 : 0.1;
        past.length = 0;
        if (q === 3) {
          play('smack');
          play('ding');
          burst(b.x, b.y, b.z, 20, ['#ffd84a', '#ffffff', '#ff8a1c'], 5);
          if (!calm) (shake = 0.12), (punch = 0.07), (slowT = 0.16);
        } else play('pock', q * 0.35);
        if (m.myBat && !cls) word(q === 3 ? '딱!' : q === 2 ? '좋아요!' : e.early ? '조금 빨라요' : '조금 늦어요', q);
        if (cls && cls.id === 'bat') e.fair ? drillEnd(true) : drillEnd(false, '파울!', e.early ? '너무 일찍 쳐서 왼쪽 줄 밖으로 나갔어요.' : '조금 늦어서 오른쪽 줄 밖으로 나갔어요.');
        if (cls && cls.id === 'roll') drillEnd(true);
        if (e.fair) {
          D(e.p).dropAt = clock + 0.36;
          ump.act = 'point';
          ump.t = 1;
        }
      } else if (e.k === 'play') {
        crowd.hype[m.half] = 0.6;
        if (m.half === 1 && !m.auto && e.chaser && m.lv.help && !cls) hint(e.fly ? '뜬공! 고리가 겹칠 때 <b>잡기</b>' : `땅볼! 잡으면 <b>${m.on.length ? '던질 베이스' : '1루'}</b>로`, 1.6);
      } else if (e.k === 'land') {
        dent.position.set(e.x, 0.02, e.z);
        dent.life = 1;
        play('bnc', 6);
        burst(e.x, 0.05, e.z, 5, ['#e0b080', '#ffffff'], 1.6, 0.7);
      } else if (e.k === 'bounce') play('bnc', e.v);
      else if (e.k === 'wall') play('heavy');
      else if (e.k === 'homer') {
        gone = true;
        call('홈런!', 2.6, m.half ? '울타리를 넘어갔어요' : '베이스를 모두 밟고 돌아와요');
        play('cheer');
        play('win');
        crowd.hype[0] = crowd.hype[1] = 1.4;
      } else if (e.k === 'go') {
        play('tick');
        if (m.myBat) word('한 베이스 더!', 2);
      } else if (e.k === 'want') play('tick');
      else if (e.k === 'grab') {
        hintT = 0;
        play('recv');
        setAct(e.p, e.fly ? 'flyGot' : 'scooped');
        if (m.half === 1 && !m.auto) word(e.fly ? '잡았다!' : e.quick ? '깔끔해요!' : '잡았어요', e.quick || e.fly ? 3 : 2);
        if (cls && cls.id === 'catch' && e.fly) drillEnd(true);
      } else if (e.k === 'drop') {
        play('dull');
        setAct(e.p, 'scooped');
        if (m.half === 1 && !m.auto) word('놓쳤어요!', 0);
        if (cls && cls.id === 'catch') drillEnd(false, '놓쳤어요', '바깥 고리가 안쪽 고리에 겹칠 때 눌러요.');
      } else if (e.k === 'wind2') setAct(e.p, 'throw');
      else if (e.k === 'throw') play('swing');
      else if (e.k === 'take') {
        play('recv');
        setAct(e.p, 'took');
      } else if (e.k === 'safe') {
        if (e.bat || e.goal === e.base) {
          ump.act = 'safe';
          ump.t = 1.1;
          play('squeak');
          if (!star && e.bat && m.myBat) star = e.p;
        }
        if (cls && cls.id === 'run' && e.bat && e.base >= 2) drillEnd(true, '2루 세이프!');
      } else if (e.k === 'home') {
        play('good');
        burst(RUN[0][0], 1, RUN[0][1], 26, LEAF, 4);
        crowd.hype[m.half] = 1.2;
        setAct(e.p, 'cheer');
        if (!gone) word('홈인!', 3);
        star = e.p;
      } else if (e.k === 'out') {
        lastOut = e;
        nOut++;
        setAct(e.p, 'sad');
        ump.act = 'umpOut';
        ump.t = 1.6;
        play('whistle', 1);
        if (!cls && (m.phase === 'live' || e.why === 'force' || e.why === 'fly')) call(e.dp ? '병살!' : '아웃!', 1.1);
        if (e.by) star = e.by;
        if (e.why === 'force' && e.base !== undefined) burst(DEF[e.base][0], 0.4, DEF[e.base][1], 14, ['#ffffff', '#e0b080'], 3);
        crowd.hype[1 - m.half] = 1;
        if (m.half === 1) play('cheer');
        [...$('outs').children].forEach((o, i) => (o.className = i < e.n ? 'on' : ''));
        if (cls && cls.id === 'throw') drillEnd(true, e.why === 'force' ? `${BN[e.base]}에서 아웃!` : '아웃!');
        if (cls && cls.id === 'run') drillEnd(false, '아웃!', '초록불이 꺼져 있을 때는 멈추는 게 안전해요.');
      } else if (e.k === 'count') {
        board();
        if (cls) {
          if (cls.id === 'roll') m.rolled === 'good' ? drillEnd(true) : drillEnd(false, { slow: '너무 약해요', fast: '너무 세요', side: '옆으로 빠졌어요' }[m.rolled] || '한 번 더!', { slow: '판까지 가지 못했어요. 팔을 더 크게 밀어요.', fast: '세게 굴리면 방향이 흔들려요. 살며시 놓아요.', side: '손끝이 판을 가리키게 굴려요.' }[m.rolled] || '');
          else drillEnd(false, { strike: '헛스윙!', look: '지금은 쳐야 해요', wild: '공이 빠졌어요', foul: '파울!' }[e.kind], '두 고리가 겹치는 순간에 눌러 봐요.');
          continue;
        }
        const t = { strike: '헛스윙!', look: '그냥 보냈어요', wild: '공이 빠졌어요', foul: '파울!' }[e.kind];
        play('dull');
        if (!e.last) judge(t, e.kind === 'foul' ? '하얀 줄 밖으로 나갔어요. ' + left(3 - e.n) : left(3 - e.n), '#1d2754');
      } else if (e.k === 'dead') dead(e);
      else if (e.k === 'over') {
        endAt = clock + 2.4;
        snap = true;
        $('hud').hidden = true;
        play('win');
        play('clap');
        crowd.hype[0] = crowd.hype[1] = 1.3;
        for (let i = 0; i < 3; i++) burst((i - 1) * 1.2, 2.4, HZ, 36, [...LEAF, '#e23b4e'], 6, 1.4);
        if (m.winner === 0) Music.play('title');
      }
    }
  }
  const left = (n) => (n === 1 ? '<b style="font-size:1em;display:inline">마지막 공!</b> 이번에는 꼭 안쪽으로 쳐야 해요.' : `공이 ${n}번 남았어요.`);
  function dead(e) {
    board();
    if (cls) {
      if (cls.id === 'throw' && !nOut) drillEnd(false, '세이프', '공을 잡자마자, 주자가 뛰어가는 베이스를 눌러요.');
      if (cls.id === 'run') drillEnd(false, '1루에서 멈췄어요', '공이 멀리 갔을 때 ‘한 베이스 더!’를 눌러요.');
      if (cls.id === 'catch') drillEnd(false, '바닥에 떨어졌어요', '떨어지기 전에 잡아야 아웃이에요.');
      return;
    }
    const us = m.myBat,
      col = (good) => (good ? '#e23b4e' : foe.css);
    let t, s;
    if (e.why === 'homer') (t = `홈런! ${e.runs}점`), (s = '울타리를 바로 넘으면 모든 주자가 홈에 들어와요.');
    else if (e.runs) (t = `${e.runs}점 ${us ? '득점!' : '내줬어요'}`), (s = us ? '홈을 밟을 때마다 1점이에요.' : '다음 타자를 잡으면 돼요.');
    else if (e.lost) (t = '3아웃, 득점 없음'), (s = '베이스에서 3아웃째가 나오면 그때 들어온 점수는 세지 않아요.');
    else if (nOut) {
      const o = lastOut;
      t = nOut > 1 ? '병살! 한 번에 2아웃' : `${m.outs}아웃`;
      s = {
        fly: '뜬공을 바닥에 닿기 전에 잡으면 타자 아웃이에요.',
        force: `공이 주자보다 먼저 ${BN[o.base]}에 왔어요.`,
        foul: '세 번째 공이 파울이면 아웃이에요. 마지막 공은 ‘짧게’가 안전해요.',
        strike: '세 번째 공을 헛치면 아웃이에요.',
        look: '세 번째 공을 치지 않으면 아웃이에요.',
        wild: '세 번째 공이 판을 벗어나도 아웃이에요. 투수와 타자가 한 팀이니까요.',
      }[o.why];
    } else {
      t = ['', '안타!', '2루타!', '3루타!'][e.base] || '세이프!';
      s = us ? '주황 베이스를 밟고 멈췄어요.' : '상대가 살아 나갔어요. 앞선 주자부터 노려 봐요.';
    }
    const good = us ? !nOut || e.runs : nOut > 0 && !e.runs;
    play(good ? 'cheer' : 'aww');
    judge(t, m.lv.help ? s : '', col(good));
    if (us && !nOut && e.runs) (crowd.hype[0] = 1.3);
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
    shot = '',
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
      k = 4.5,
      now = mode;
    if (mode !== 'play' || m.phase === 'over') {
      const a = calm ? 0 : sin(clock * 0.3) * 0.12;
      if (mode === 'play') {
        F = tall ? 52 : 34;
        tp.set(sin(a) * 4, 1.2, HZ + 5.4);
        tl.set(0, 1.35, HZ);
      } else {
        F = tall ? 47 : 30;
        tp.set(sin(a) * 4.6 - 0.3, 1.0, HZ + cos(a) * 4.7);
        tl.set(0, 1.26, HZ);
      }
      if (side) X = 0.2;
      if (tall) Y = !$('sheet').hidden ? 0.2 : 0.05;
      else if (mode === 'hub' && !side) (X = -0.16), (Y = 0.03), (F = 31);
      now = 'front';
    } else {
      const b = m.ball,
        ph = m.phase;
      if (ph === 'ready' && m.wait > 1.2 && m.phaseT < 1.15 && !cls) {
        // 타자 소개: 앞쪽에서 가까이
        const p = m.batter,
          q = m.phaseT;
        tp.set(p.x + 2.5 - q * 0.15, 1.35, p.z - 1.75);
        tl.set(p.x + 0.1, 1.22, p.z);
        F = tall ? 52 : 36;
        now = 'intro';
      } else if (m.live && m.fair) {
        // 타구를 따라간다
        const far = clamp(-b.z / 24, 0, 1),
          y = clamp(b.y - 5, 0, 8);
        tp.set(b.x * 0.26, (tall ? 9.4 : 7) + far * 1.6, (tall ? 10 : 8) - far * (tall ? 4 : 3.6));
        tl.set(b.x * (tall ? 0.72 : 0.42), 0.4 + y * 0.45, -7.4 - far * 5);
        F = tall ? 66 : 49;
        if (tall && isTouch()) Y = 0.09;
        k = m.time - m.hitT < 0.5 ? 5.5 : 3;
        now = 'live';
      } else if (ph === 'dead' && star && m.phaseT > 0.55 && m.fair) {
        // 잘한 선수를 가까이
        const p = star,
          a = atan2(-p.x * 0.3, 1) + 0.25;
        tp.set(p.x + sin(a) * 4.4, 1.45, p.z + cos(a) * 4.4);
        tl.set(p.x, 1.12, p.z);
        F = tall ? 50 : 36;
        k = 5;
        if (tall) Y = -0.04;
        else Y = -0.06;
        now = 'star';
      } else if (ph === 'dead' && m.fair) {
        tp.copy(cp);
        tl.copy(cl);
        F = fov;
        now = 'live';
      } else if (cls && cls.id === 'roll') {
        tp.set(1.5, 1.7, PZ - 3.4);
        tl.set(-0.25, 0.5, -3.4);
        F = tall ? 62 : 46;
        now = 'roll';
      } else {
        // 타석 뒤에서 투수를 본다
        const def = m.half === 1;
        tp.set(tall ? 0.62 : 0.72, def ? 2.6 : 1.85, tall ? 5.2 : 4.35);
        tl.set(tall ? -0.12 : -0.05, tall ? 0.7 : 0.82, -3.2);
        F = tall ? 62 : 43;
        if (ph === 'roll' || ph === 'pop') tl.z += 0.4;
        k = 6;
        now = 'bat';
      }
      if (now !== shot && /intro|star|roll/.test(now + shot)) snap = true;
      if (shot === 'live' && now === 'bat') snap = true;
    }
    if (shot !== now) document.body.classList.toggle('low', /intro|star/.test(now));
    shot = now;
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
    if (mode === 'play') now === 'live' ? relight(cl.x, cl.z, 17) : now === 'star' ? relight(star.x, star.z, 5) : relight(0, -3, 8);
  }

  // ---- 선수 그리기 ----
  // 배트의 길: [때, 아랫손 자리, 배트 끝 방향]. 선수 기준 좌표(+z 앞, +x 왼쪽)
  const V = (x, y, z) => new T.Vector3(x, y, z),
    BAT = [
      [0, V(-0.15, 1.13, 0.2), V(-0.3, 0.92, -0.28)],
      [0.045, V(-0.16, 1.05, 0.26), V(-0.95, 0.3, 0.1)],
      [0.09, V(0.06, 0.94, 0.4), V(0.02, -0.08, 1)],
      [0.14, V(0.24, 1.0, 0.36), V(0.95, 0.06, 0.3)],
      [0.22, V(0.27, 1.18, 0.24), V(0.75, 0.35, -0.6)],
      [0.36, V(0.24, 1.26, 0.13), V(0.25, 0.5, -0.85)],
    ],
    LOAD = [V(-0.24, 1.18, 0.12), V(-0.16, 0.88, -0.46)],
    REST = [V(-0.1, 1.02, 0.24), V(-0.42, 0.72, -0.52)],
    bp = V(0, 0, 0),
    bd = V(0, 1, 0);
  const batAt = (t) => {
    let i = 0;
    while (i < BAT.length - 2 && t > BAT[i + 1][0]) i++;
    const [t0, p0, d0] = BAT[i],
      [t1, p1, d1] = BAT[i + 1],
      u = clamp((t - t0) / (t1 - t0), 0, 1);
    bp.lerpVectors(p0, p1, u);
    bd.lerpVectors(d0, d1, u).normalize();
  };
  const holdBall = v3.clone(),
    want = v3.clone();
  let carry = null; // 공이 손에 있을 때의 자리
  const say = (x) => (x ? 'joy' : 'calm');

  function person(p, dt) {
    const d = D(p),
      off = p.team === m.half,
      sp = hypot(p.vx, p.vz),
      b = m.ball,
      ph = m.phase,
      live = m.live && m.fair;
    d.at += dt;
    let a = 'stand',
      yaw = atan2(b.x - p.x, b.z - p.z),
      mood = 'calm',
      hat = off ? 2 : 1,
      glove = !off,
      bat = 0,
      fast = false,
      lk = null,
      up = null; // 손을 뻗을 자리
    const running = sp > 1.1;
    if (off) {
      if (p === m.batter && !(live && m.time - m.hitT > 0.34) && !(ph === 'dead' && m.fair)) {
        const s = m.swing,
          ts = s ? m.time - s.t : -1;
        yaw = PI / 2;
        bat = 1;
        lk = [clamp(atan2(b.x - p.x, b.z - p.z) - PI / 2, -1.1, 1.1) * 0.75, clamp((b.y - 1.2) * 0.2 - 0.12, -0.35, 0.2)];
        if (lk[0] < 0) lk[0] = 1.1;
        if (s && ts < 1.0 && (ph !== 'ready' || ts < 0.8)) {
          a = ts < 0.055 ? 'batLoad' : ts < 0.15 ? 'batHit' : 'batEnd';
          fast = true;
          mood = 'grit';
          batAt(ts);
          if (ts > 0.05 && ts < 0.13 && s.q) {
            // 배트의 굵은 곳이 공을 지나게 맞춘다
            const w = 1 - abs(ts - 0.09) / 0.045;
            want.set(0, 0.8, 0.1);
            d.g.updateMatrixWorld(true);
            d.g.worldToLocal(want).addScaledVector(bd, -0.6);
            if (w > 0) bp.lerp(want, w * 0.8);
          }
        } else if ((ph === 'roll' && m.popAt - m.time < 0.5) || ph === 'pop') {
          a = 'batLoad';
          bp.copy(LOAD[0]);
          bd.copy(LOAD[1]);
          mood = 'grit';
        } else {
          const intro = ph === 'ready' && m.wait > 1.2 && m.phaseT < 1.15;
          a = intro ? 'batRest' : 'batReady';
          bp.copy(intro ? REST[0] : BAT[0][1]);
          bd.copy(intro ? REST[1] : BAT[0][2]);
          bd.x += sin(clock * 5) * 0.07;
          bd.z += cos(clock * 5) * 0.07;
          if (intro) (yaw = PI / 2 + 0.55), (lk = [0.1, 0]), (mood = 'smile');
        }
      } else if (p === m.pitcher && /ready|wind|roll|pop|again|change/.test(ph)) {
        yaw = 0;
        hat = 1;
        if (ph === 'ready' || ph === 'change') a = 'rollA';
        else if (ph === 'wind') {
          const t = cls && cls.id === 'roll' ? 0.55 : m.phaseT;
          a = t < 0.32 ? 'rollA' : t < 0.66 ? 'rollB' : 'rollC';
        } else if (ph === 'roll') a = m.phaseT < 0.22 ? 'rollC' : m.phaseT < 0.7 ? 'rollD' : 'watch';
        else a = 'watch';
        fast = ph === 'wind' && m.phaseT > 0.6;
      } else if (p === m.pitcher) (hat = 1), (a = live && m.half === 0 ? 'point' : 'watch');
      else if (running) a = 'run';
      else if (p.role === '주자') (a = /roll|pop|wind/.test(ph) ? 'psplit' : 'watch'), a === 'psplit' && (a = 'ready');
      else if (p === m.batter) a = 'watch';
      else {
        a = crowd.hype[m.half] > 0.75 ? (p.i % 2 ? 'cheer' : 'fist') : p.i % 2 ? 'clap' : 'watch';
        mood = a === 'watch' ? 'smile' : 'joy';
      }
      if (d.act === 'sad' && d.at > 0.35) (a = 'sad'), (mood = 'sad');
      if (d.act === 'cheer' || (star === p && ph === 'dead' && !(lastOut && nOut))) (a = running ? 'run' : 'cheer'), (mood = 'joy');
      if (running && a !== 'run' && !bat) a = 'run';
      if (running && !bat) yaw = atan2(p.vx, p.vz);
      if (star === p && ph === 'dead' && !running) yaw = atan2(cp.x - p.x, cp.z - p.z) * 0.9;
    } else {
      const chase = p === m.chaser && live && !m.holder && !m.throw,
        have = m.holder === p,
        tw = m.throw && m.throw.p === p ? m.time - m.throw.t0 : d.act === 'throw' && d.at < 0.75 ? d.at - 0.14 : -9;
      a = /ready|wind|roll|pop/.test(ph) ? (ph === 'ready' && m.phaseT < 1 ? 'stand' : 'fready') : 'fready';
      if (p.i === 0 && !live) a = ph === 'ready' ? 'stand' : 'watch';
      if (chase) {
        const q = m.plan,
          near = hypot(b.x - p.x, b.z - p.z);
        mood = 'grit';
        if (q && q.n === 0 && q.t - m.time < 0.75 && hypot(q.x - p.x, q.z - p.z) < 1.7) {
          a = 'flyUp';
          if (q.t - m.time < 0.25) up = [b.x, max(1.2, b.y), b.z];
        } else if (running && near > 1.6) a = 'run';
        else if (near < 2.2) {
          a = 'scoop';
          if (near < 1.2) up = [b.x, max(0.12, b.y), b.z];
        }
      } else if (tw > -9) {
        a = tw < 0 ? 'thrA' : tw < 0.11 ? 'thrB' : 'thrC';
        fast = true;
        mood = 'grit';
        if (m.throw && m.throw.p === p) yaw = atan2(m.throw.to[0] - p.x, m.throw.to[1] - p.z);
      } else if (m.throw && m.throw.who === p) {
        a = running ? 'run' : 'stretch';
        if (!running && m.throw.end - m.time < 0.25) up = [b.x, b.y, b.z];
        yaw = atan2(m.throw.x - p.x, m.throw.z - p.z);
      } else if (have) {
        a = running ? 'run' : d.act === 'scooped' && d.at < 0.22 ? 'scoop' : d.act === 'flyGot' && d.at < 0.3 ? 'flyUp' : d.act === 'took' && d.at < 0.4 ? 'stretch' : 'chest';
        if (!running) {
          const w = m.want;
          yaw = w !== null && w !== undefined ? atan2(DEF[w][0] - p.x, DEF[w][1] - p.z) : d.act === 'took' ? d.yaw : atan2(-p.x, -p.z);
        }
      } else if (running) a = 'run';
      if (running && !(tw > -9)) yaw = atan2(p.vx, p.vz);
      if (ph === 'dead' && star === p && nOut && m.phaseT > 0.5) {
        a = p.i % 2 ? 'cheer' : 'fist';
        mood = 'joy';
        yaw = atan2(cp.x - p.x, cp.z - p.z);
      } else if (ph === 'dead' && nOut && m.phaseT > 0.6 && !have) (a = p.i % 2 ? 'clap' : 'fist'), (mood = 'joy');
      else if (ph === 'dead' && !nOut && m.fair && m.phaseT > 0.7) a = 'watch';
    }
    let dy = yaw - d.yaw;
    dy = atan2(sin(dy), cos(dy));
    d.yaw += snap && dt ? dy : dy * (1 - exp(-dt * (fast ? 22 : 10)));
    d.g.position.set(p.x, 0, p.z);
    d.g.rotation.y = d.yaw;
    const f = (sin(d.yaw) * p.vx + cos(d.yaw) * p.vz) / (sp || 1),
      s = (cos(d.yaw) * p.vx - sin(d.yaw) * p.vz) / (sp || 1);
    if (!lk) {
      let q = atan2(b.x - p.x, b.z - p.z) - d.yaw;
      q = atan2(sin(q), cos(q));
      lk = [clamp(q, -0.8, 0.8) * (star === p && ph === 'dead' ? 0 : 0.8), clamp((b.y - 1.4) * 0.12, -0.3, 0.5)];
    }
    const far = hypot(cam.position.x - p.x, cam.position.z - p.z);
    d.gear.hat(hat);
    d.gear.glove.visible = glove;
    d.gear.bat.visible = !!bat;
    d.update(dt, a, { sp: bat ? 0 : sp, fwd: f, side: s, air: 0, tilt: 0, t: clock, fast, mood, look: lk });
    if (bat) d.hold(bp, bd);
    if (up) d.arm('L', want.set(...up), 0.85);
    d.shadow.position.set(p.x, 0.011, p.z);
    d.g.visible = d.shadow.visible = true;
    d.distant(far > (small ? 6 : 13));
    d.outline(far < (small ? 20 : 34));
    d.shade(far < (small ? 13 : 20));
    // 배트를 내려놓는다
    if (d.dropAt && clock > d.dropAt) {
      d.dropAt = 0;
      dropped.visible = true;
      dropped.position.set(p.x + 0.1, 0.05, p.z + 0.35);
      dropped.rotation.set(PI / 2, 0, 0.9);
    }
    // 공을 든 손
    if (off && p === m.pitcher && /ready|wind|change/.test(ph)) {
      d.g.updateMatrixWorld(true);
      d.gear.palm.getWorldPosition(holdBall);
      carry = holdBall;
    } else if (m.holder === p || (m.throw && m.throw.p === p && m.time < m.throw.t0)) {
      d.g.updateMatrixWorld(true);
      (m.throw ? d.gear.palm : d.gear.pocket).getWorldPosition(holdBall);
      carry = holdBall;
    }
  }
  const hide = (i) => (dolls[i].g.visible = dolls[i].shadow.visible = false);
  function show(i, x, z, yaw, a, dt, mood = 'smile', gear = '', sp = 0) {
    const d = dolls[i];
    d.g.position.set(x, 0, z);
    d.yaw = d.g.rotation.y = yaw;
    d.shadow.position.set(x, 0.011, z);
    const bat = /bat/.test(gear);
    d.gear.hat(/bat|run|helm/.test(gear) ? 2 : gear ? 1 : 0);
    d.gear.glove.visible = /mitt|throw/.test(gear);
    d.gear.bat.visible = bat;
    d.update(dt, a, { sp, fwd: 1, side: 0, air: 0, tilt: 0, t: clock, mood });
    if (bat) {
      if (a === 'batRest') (bp.copy(REST[0]), bd.copy(REST[1]));
      else if (a === 'batLoad') (bp.copy(LOAD[0]), bd.copy(LOAD[1]));
      else batAt(a === 'batHit' ? 0.09 : a === 'batEnd' ? 0.36 : 0);
      if (d.lastP) (d.lastP.lerp(bp, 1 - exp(-dt * 13)), d.lastD.lerp(bd, 1 - exp(-dt * 13)).normalize());
      else (d.lastP = bp.clone()), (d.lastD = bd.clone());
      d.hold(d.lastP, d.lastD.clone());
    } else d.lastP = null;
    d.g.visible = d.shadow.visible = true;
    d.distant(false);
    d.outline(true);
    d.shade(true);
  }

  // ---- 한 장면 ----
  const padsUI = (k) => {
    if ($('hud').dataset.pad === k) return;
    $('hud').dataset.pad = k;
    for (const i of ['pBat', 'pRoll', 'pRun', 'pDef']) $(i).hidden = i !== k;
    $('keys').innerHTML = { pBat: '<kbd>방향키</kbd> 보낼 쪽 <kbd>스페이스</kbd> 크게 <kbd>K</kbd> 짧게', pRoll: '<kbd>스페이스</kbd> 굴리기', pRun: '<kbd>스페이스</kbd> 한 베이스 더', pDef: '<kbd>스페이스</kbd> 잡기 <kbd>방향키</kbd> 잡은 뒤 던지기 (→1루 ↑2루 ←3루 ↓홈)' }[k] || '';
  };
  function draw(dt) {
    field.U.t.value = clock;
    crowd.update(dt);
    ump.t -= dt;
    if (ump.t < 0) ump.act = 'stand';
    const over = mode === 'play' && m && m.phase === 'over',
      playing = mode === 'play' && m && !over;
    ump.g.visible = ump.sh.visible = playing;
    if (playing) ump.update(dt, ump.act, { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: clock, mood: ump.act === 'cheer' ? 'smile' : 'calm', look: null });
    trophy.visible = over && cup === CUP.length - 1 && m.winner === 0;
    orb.visible = rim.visible = orbS.visible = false;
    for (const o of [cueIn, cueOut, mine, spot, arrow, trail]) o.visible = false;
    for (const q of tags) q[0].visible = q[1].visible = false;
    carry = null;
    if (!playing) {
      const tall = vh > vw;
      dropped.visible = false;
      if (over) {
        // 이긴 팀이 카메라 앞에 나란히 선다
        const t = max(0, m.winner) * 6,
          n = tall ? 3 : 5;
        for (let i = 0; i < 12; i++) if (i < t || i >= t + n) hide(i);
        for (let i = 0; i < n; i++) {
          const x = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (tall ? 0.72 : 0.86) * (trophy.visible && !i ? 0 : 1) + (trophy.visible && !i ? 0.62 : 0);
          show(t + i, trophy.visible && i ? x * 1.25 : x, HZ - (i ? 0.25 + i * 0.05 : 0), -x * 0.12, i % 2 ? 'cheer' : i ? 'guts' : sin(clock * 1.3) > 0 ? 'cheer' : 'fist', dt, m.winner < 0 ? 'smile' : 'joy', 'cap');
        }
      } else if (mode === 'hub') {
        const n = tall ? 0.12 : 0;
        show(0, 0.42 - n * 0.6, HZ + 0.35, -0.28, 'batRest', dt, 'smile', 'bat');
        show(1, -0.62 + n, HZ - 0.35, 0.3, 'chest', dt, 'smile', 'mitt');
        show(2, 1.5, HZ - 0.75, -0.45, 'fist', dt, 'joy', 'cap');
        show(3, -1.6, HZ - 1, 0.55, 'flyUp', dt, 'smile', 'mitt');
        for (let i = 4; i < 12; i++) hide(i);
        const d = dolls[1];
        d.g.updateMatrixWorld(true);
        d.gear.pocket.getWorldPosition(orb.position);
        rim.position.copy(orb.position);
        orb.visible = rim.visible = true;
      } else {
        for (let i = 1; i < 12; i++) hide(i);
        const q = poseNow;
        q.t = (q.t || 0) + dt;
        const c = q.t % 2.8,
          a = c < 0.7 ? q[1] : q[0],
          g = q[3];
        show(0, 0, HZ, q[2], a, dt, 'smile', g, a === 'run' ? 4 : 0);
        const d = dolls[0];
        d.g.updateMatrixWorld(true);
        if (g === 'roll' && a === 'rollC') {
          const t = c - 0.7;
          d.gear.palm.getWorldPosition(v3);
          if (t > 0.35) v3.set(v3.x + sin(q[2]) * (t - 0.35) * 2.2, 0.06, v3.z + cos(q[2]) * (t - 0.35) * 2.2);
          orb.visible = true;
        } else if (g === 'roll') (d.gear.palm.getWorldPosition(v3), (orb.visible = true));
        else if (g === 'bat' && a === 'batHit') (v3.set(0.08, 0.86, 1.02), d.g.localToWorld(v3), (orb.visible = true));
        else if (g === 'throw' && a !== 'thrB') ((a === 'thrA' ? d.gear.palm : d.gear.pocket).getWorldPosition(v3), (orb.visible = true));
        else if (/mitt(Up|Low)/.test(g) && a !== q[1]) (d.gear.pocket.getWorldPosition(v3), (orb.visible = true));
        if (orb.visible) (orb.position.copy(v3), rim.position.copy(v3), (rim.visible = true));
      }
      orb.scale.setScalar(1);
      rim.scale.setScalar(1);
      padsUI('');
    } else {
      const b = m.ball,
        T0 = m.time,
        def = m.half === 1,
        live = m.live && m.fair;
      for (const p of m.all) person(p, dt);
      // 한 선수를 비출 때 앞을 가리는 선수는 잠깐 감춘다
      if (shot === 'star' && star)
        for (const p of m.all) {
          const ax = cp.x - star.x,
            az = cp.z - star.z,
            t = clamp(((p.x - star.x) * ax + (p.z - star.z) * az) / (ax * ax + az * az || 1), 0, 1);
          if (p !== star && t > 0.04 && hypot(p.x - star.x - ax * t, p.z - star.z - az * t) < 1.15) hide(p.id);
        }
      if (m.throw && m.time >= m.throw.t0) carry = null;
      orb.position.set(b.x, b.y, b.z);
      if (carry) orb.position.copy(carry);
      const sp = hypot(b.vx, b.vz);
      orb.rotation.x += dt * (b.vz * 5 + 1);
      orb.rotation.z -= dt * b.vx * 5;
      rim.position.copy(orb.position);
      const big = carry ? clamp(cam.position.distanceTo(orb.position) * 0.05, 1, 1.4) : clamp(cam.position.distanceTo(orb.position) * 0.12, 1.12, 2.7);
      orb.scale.setScalar(big);
      rim.scale.setScalar(big);
      orb.visible = rim.visible = true;
      orbS.visible = !carry;
      orbS.position.set(b.x, 0.015, b.z);
      orbS.scale.setScalar(big * (1 + b.y * 0.12));
      // 꼬리
      if (carry) past.length = 0;
      else if (dt > 0) {
        past.unshift(orb.position.clone());
        if (past.length > TR) past.pop();
      }
      if (past.length > 3 && (sp > 3 || m.throw)) {
        trail.visible = true;
        for (let i = 0; i < TR; i++) {
          const q = past[min(i, past.length - 1)],
            n = past[min(i + 1, past.length - 1)],
            r = 0.055 * big * (1 - i / TR);
          holdBall.copy(q).sub(n);
          const L2 = holdBall.lengthSq();
          v3.copy(cam.position).sub(q).cross(holdBall).normalize();
          if (!isFinite(v3.x) || L2 < 1e-8) v3.set(0, 0, 0);
          tp0.set([q.x + v3.x * r, q.y + v3.y * r, q.z + v3.z * r, q.x - v3.x * r, q.y - v3.y * r, q.z - v3.z * r], i * 6);
          const al = (1 - i / TR) * (0.3 + (m.live ? heat : 0) * 0.55);
          for (const o of [0, 4]) tcol.set(m.live && heat > 0.8 ? [1, 0.42, 0.05, al] : [1, 1, 0.92, al], i * 8 + o);
        }
        tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
      }
      // 누를 때를 알려 주는 고리
      const ring = (x, y, z, t, w, s) => {
        for (const o of [cueIn, cueOut]) {
          o.position.set(x, y, z);
          o.material.color.set(abs(t) < w ? '#ff3b30' : '#ffffff');
          o.visible = t > -0.25;
        }
        cueIn.scale.setScalar(s);
        cueOut.scale.setScalar(s + clamp(t, 0, 1.2) * s * 3.4);
        cueOut.material.opacity = clamp(1.4 - t, 0, 1);
      };
      if (!def && !m.auto && (m.phase === 'roll' || m.phase === 'pop') && !m.swing && !m.miss && !(cls && /roll|run/.test(cls.id))) ring(0, 0.86, 0.02, m.best - BB.LEAD - T0, 0.07 * m.lv.win, 0.4);
      const me = def && live && !m.auto ? m.holder || (m.throw ? null : m.chaser) : null;
      if (me) {
        mine.visible = true;
        mine.position.set(me.x, 0.02, me.z);
        mine.scale.setScalar(1.25);
        arrow.visible = true;
        arrow.position.set(me.x, 2.25 + sin(clock * 7) * 0.08, me.z);
        arrow.scale.setScalar(0.55);
        const q = m.plan;
        if (!m.holder && q) {
          spot.visible = true;
          spot.position.set(q.x, 0.021, q.z);
          spot.scale.setScalar(1 + sin(clock * 9) * 0.1);
          if (q.n === 0 && T0 > m.hitT + 0.2) {
            const t = q.t - T0;
            ring(q.x, max(1.3, q.y), q.z, t - m.lv.grab * 0.35, m.lv.grab * 0.5, 1.0);
          }
        }
      }
      // 단추
      const k = cls && cls.id === 'roll' ? (m.phase === 'wind' ? 'pRoll' : '') : m.auto ? '' : def ? (/live|roll|pop|wind|ready/.test(m.phase) ? 'pDef' : '') : live ? 'pRun' : /ready|wind|roll|pop|again/.test(m.phase) && !(cls && cls.id === 'run') ? 'pBat' : '';
      padsUI(k);
      $('stick').hidden = m.auto || !k || k === 'pRun';
      if (k === 'pRun') $('pGo').className = m.canGo(0.3) ? 'on' : '';
      let good = -1;
      if (def && live && !m.auto) {
        // 아웃시킬 수 있는 베이스를 초록으로
        let bm = 0.12;
        for (const r of m.runners)
          if (r.live && r.base < 4 && r.goal > r.base && !r.hold && r.p.team) {
            const X = (r.base + 1) % 4,
              q = m.eta(r) - m.ballTo(X);
            if (q > 0.12 && (good < 0 || r.base * 2 + q > bm)) (good = X), (bm = r.base * 2 + q);
          }
        for (let i = 0; i < 4; i++) {
          const t = tags[i][m.lv.help && good === i ? 1 : 0];
          t.visible = true;
          t.position.set(DEF[i][0], 1.0 + (m.throw || m.holder ? 1.4 : 0) , DEF[i][1]);
          const s = (vh > vw ? 1.75 : 1.35) * (good === i ? 1.12 + sin(clock * 9) * 0.06 : 0.82);
          t.scale.set(s, s / 2, 1);
        }
      }
      if (k === 'pDef') {
        $('pDef').className = 'pad' + (live && (m.holder || m.throw) ? ' throw' : '');
        for (const o of $('pDef').querySelectorAll('[data-b]')) o.className = m.want === +o.dataset.b ? 'want' : m.lv.help && good === +o.dataset.b ? 'on' : '';
      }
      // 굴리기 바늘
      const g = cls && cls.id === 'roll' && m.phase === 'wind';
      $('gauge').hidden = !g;
      if (g) $('gn').style.left = (m.gauge || 0) * 100 + '%';
    }
    // 공통 효과
    popS.life -= dt * 5;
    popS.visible = popS.life > 0;
    popS.scale.setScalar(0.35 + (1 - popS.life) * 1.1);
    popS.material.opacity = max(0, popS.life);
    dent.life -= dt * 0.9;
    dent.visible = dent.life > 0;
    dent.material.opacity = max(0, dent.life) * 0.5;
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
    if (mode !== 'play' || paused) return;
    const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0),
      ky = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0),
      n = kx && ky ? 0.71 : 1;
    m.stick.x = kx * n || st.x;
    m.stick.y = ky * n || st.y;
    // 교실: 처음에는 누를 때가 되면 시간을 멈추고 기다려 준다
    if (cls) {
      cls.frozen = false;
      if (!cls.state) {
        const tip = Lesson[cls.id].drill.tip;
        if (cls.ok === 0 && !m.auto) {
          const q = m.plan;
          if (cls.id === 'bat') cls.frozen = !m.swing && !m.miss && /roll|pop/.test(m.phase) && m.time > m.best - BB.LEAD - 0.005;
          else if (cls.id === 'roll') cls.frozen = m.phase === 'wind' && m.gauge > 0.55 && m.gauge < 0.62;
          else if (cls.id === 'catch') cls.frozen = m.live && !m.holder && q && q.n === 0 && q.t - m.time < 0.12 && m.time - m.pressT > 0.3;
          else if (cls.id === 'throw') cls.frozen = m.live && !!m.holder && m.time >= m.think && (m.want === null || m.want === undefined);
          else if (cls.id === 'run') cls.frozen = m.live && m.go === 0 && m.canGo(0.3) && m.time - m.hitT > 1;
        }
        if (cls.frozen) hint('지금! ' + (tip.match(/<b>.*<\/b>.*/) || [tip])[0].replace(/<\/b>.*/, '</b>') + (cls.id === 'throw' ? '(초록)를 눌러요' : '를 눌러요').replace('!</b>를', '!</b>를'), 0.3);
        else if (hintT <= 0) hint(tip, 0.5);
      }
    }
    if (!(cls && cls.frozen)) {
      let d = dt;
      if (slowT > 0) (slowT -= dt), (d *= 0.18); // 딱 맞은 순간은 잠깐 느리게
      m.update(d);
      events();
    }
    if (cls && mode === 'play') drillTick(dt);
    if (m && !cls && m.lv.help && !m.auto && m.half === 0 && hintT <= 0) {
      if (m.phase === 'roll' && m.order[0] < 2) hint('판에 맞고 떠오르면, 두 고리가 겹칠 때 <b>치기!</b>', 0.5);
      else if (m.live && m.fair && m.canGo(0.3)) hint('공이 멀리 갔어요. <b>한 베이스 더!</b>', 0.4);
    } else if (m && !cls && m.lv.help && !m.auto && m.live && m.half === 1 && m.holder && m.want === null && hintT <= 0) hint('초록 베이스로 <b>던져요!</b>', 0.4);
    if (m && m.phase === 'over' && endAt && clock > endAt) {
      endAt = 0;
      result();
    }
    hintT -= dt;
    if (hintT <= 0) $('hint').classList.remove('on');
    callT -= dt;
    if (callT <= 0) $('call').className = '';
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
    get star() { return star; },
    start, see, drill, quiz, real, result, classSheet, step, draw, hub, opt, saved, cam, R, field, dolls,
    // 시험과 영상용: 정해진 만큼 시간을 보낸다
    run(s, d = 1 / 60, each) { for (let i = 0; i < s / d; i++) { step(d); each && each(); if (i % 6 === 0 || i > s / d - 3) draw(d * (i % 6 === 0 ? 6 : 1)); } },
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

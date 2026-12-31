// 화면과 조작. 규칙은 engine.js, 선수는 players.js, 운동장은 court.js, 교실의 글은 lesson.js
(async () => {
  'use strict';
  const T = THREE,
    { W, L, BR, MAX } = BV,
    { abs, min, max, hypot, sin, cos, exp, PI } = Math,
    $ = (i) => document.getElementById(i),
    clamp = (v, a, b) => max(a, min(b, v)),
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    small = min(screen.width, screen.height) < 700,
    query = new URLSearchParams(location.search);
  const store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('bv.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('bv.' + k, JSON.stringify(v));
      } catch {}
    },
  };
  const play = (k, a) => Sound.play(k, a);

  // ---- 글과 색 ----
  const TEAM = [
    { name: '청팀', base: '#2459d6', trim: '#ffffff', short: '#1c2d63', line: '#ffd23c', num: '#ffffff', band: '#1f56d8', css: '#1f56d8' },
    { name: '백팀', base: '#fffdf8', trim: '#e23b57', short: '#8f2338', line: '#ffb9c3', num: '#d23a4e', band: '#ffffff', css: '#d92f4c' },
  ];
  const CUP = [
    { name: '1학년 백팀', say: '웃음 많은 새내기들', level: 'easy' },
    { name: '2학년 백팀', say: '이어 주기를 잘해요', level: 'normal', tune: { sp: 3, skill: 0.06, err: 0.62 } },
    { name: '3학년 백팀', say: '블로킹이 높아요', level: 'normal', tune: { sp: 3.4, skill: 0.14, block: 0.24, smart: 0.65 } },
    { name: '졸업생 팀', say: '작년 우승 언니들!', level: 'hard', time: 'dusk', base: '#26223a', trim: '#ffb03a', short: '#171426', line: '#ffd88a', num: '#ffc35c', band: '#ffb03a', css: '#3a2f57' },
  ];
  const SAY = ['공격이 시원한 주장', '토스가 예쁜 주장', '끝까지 살려 내는 주장', '벽처럼 막는 주장'];
  const WHY = {
    out: ['아웃!', '공이 코트 선 밖에 떨어졌어요.'],
    shank: ['살리지 못했어요', '빗맞은 공이 밖으로 나갔어요.'],
    drop: ['공을 떨어뜨렸어요', '공이 바닥에 닿기 전에 이어 줘야 해요.'],
    net: ['네트에 걸렸어요', '공은 네트 위로 넘겨야 해요.'],
    five: ['다섯 번 초과!', '다섯 번 안에 상대 코트로 넘겨야 해요.'],
    serveNet: ['서브가 짧아요', '서브는 네트를 넘겨야 해요.'],
    serveOut: ['서브 아웃!', '서브가 코트 밖에 떨어졌어요.'],
    recv: ['첫 리시브 반칙!', '상대 서브를 오버로 바로 넘기면 안 돼요.'],
    touch: ['네트 터치!', '몸이 네트에 닿으면 반칙이에요.'],
    ace: ['서브 득점!', '서브가 그대로 코트에 떨어졌어요.'],
    spike: ['공격 성공!', '공격이 코트에 꽂혔어요.'],
    score: ['빈 곳에 쏙!', '넘긴 공이 그대로 떨어졌어요.'],
  };
  const TIP = {
    out: '공격이 자주 나갔다면 고리가 딱 겹칠 때까지 조금만 더 기다려 봐요.',
    shank: '빠른 공을 받을 때는 막대나 방향키를 공 쪽으로 밀어 먼저 다가가요.',
    drop: '한 번 놓쳐도 괜찮아요. 낮아진 공에 고리가 한 번 더 떠요.',
    net: '네트에 걸렸다면 앞사람에게 한 번 더 이어 준 다음 공격해요.',
    five: '이어 치기 칸이 네 개 찼으면 다음은 꼭 공격!',
    serveNet: '서브는 바늘이 초록 칸에 왔을 때 치면 깊숙이 들어가요.',
    serveOut: '서브할 때 바늘이 빨간 칸까지 가기 전에 쳐요.',
    touch: '네트 바로 앞 공은 박자를 맞춰 치면 네트에 닿지 않아요.',
    '': '여러 친구가 만질수록 공격이 세져요. 다섯 명이 이어 봐요!',
  };
  const opt = Object.assign({ hair: 0, size: 6, level: 'easy', rule: 7 }, store.get('opt', {}));
  const saved = Object.assign({ done: [], cup: 0, champ: 0 }, store.get('save', {}));
  const keep = () => (store.set('opt', opt), store.set('save', saved));

  // ---- 준비 ----
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(44, 1, 0.2, 150);
  scene.background = new T.Color('#5fb2f0');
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
        document.fonts.load('60px "Black Han Sans"', '가을 운동회 빅발리볼 한판다섯 번 안에 넘겨라두 이어 치기 금지청백팀 이겨승리!'),
        document.fonts.load('60px "Do Hyeon"', '0123456789'),
      ]).catch(() => {}),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  await people;
  const court = Court.build(scene, R, small);
  const relight = () => sun.position.copy(Player.LIGHT.sun.value).multiplyScalar(26);
  relight();

  // ---- 선수 ---- 앞의 넷이 주장 후보, 나머지는 같은 반 친구들
  const CH = Player.CHAR;
  const soft = Player.canvas(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(8,14,60,.6)');
    r.addColorStop(1, 'rgba(8,14,60,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const blob = (s) => {
    const o = court.flat(s, s, new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }), 0, 0, 0.011);
    o.renderOrder = -4;
    return o;
  };
  const looks = Array.from({ length: 12 }, () => ({}));
  function cast(f = 0) {
    const a = opt.hair;
    // 청팀: 주장, 그다음 세 친구, 그리고 머리 색이 다른 두 친구
    for (let i = 0; i < 6; i++) {
      const h = i < 4 ? (a + i) % 4 : (a + [2, 1][i - 4]) % 4,
        own = i < 4;
      Object.assign(looks[i], { hair: h, hc: own ? CH[h].hc : [5, 0, 4, 1][h], skin: own ? CH[h].skin : (CH[h].skin + 1) % 3, num: own ? CH[h].num : [8, 9][i - 4] });
    }
    for (let i = 0; i < 6; i++) {
      const h = (a + f + i * 3 + 1) % 4;
      Object.assign(looks[6 + i], { hair: h, hc: [4, 5, 0, 1, 3, 2][(i + f + h) % 6], skin: (i + f) % 3, num: [10, 7, 12, 3, 6, 11][i] });
    }
  }
  cast();
  const dolls = looks.map((l, i) => {
    const d = Player.make(l, TEAM[i < 6 ? 0 : 1]);
    Object.assign(d, { shadow: blob(0.95), yaw: i < 6 ? PI : 0, act: '', at: 9, to: new T.Vector3(), tilt: 0, phase: i * 0.37 });
    scene.add(d.g);
    return d;
  });
  const dollOf = (p) => dolls[p.team * 6 + p.i];
  let foe = TEAM[1];
  function wear() {
    dolls.forEach((d, i) => {
      const k = i < 6 ? TEAM[0] : foe;
      d.dress(looks[i], k);
      d.gear.tint(k.band);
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

  // ---- 큰 공 ---- 배구공처럼 조각을 이어 붙인 지름 50cm 공. 맞으면 눌렸다가 되튄다
  const SQ = { dir: { value: new T.Vector3(0, 1, 0) }, k: { value: 0 } },
    BALLV = `uniform vec3 dir;uniform float k,fat;varying vec3 N,O,E;void main(){O=position;vec3 n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position*fat,1.);vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,q=w.xyz-c;float a=dot(q,dir);
      w.xyz=c+(q-dir*a)*(1.+k*.42)+dir*a*(1.-k);N=normalize(n-dir*dot(n,dir)*(-k));E=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    ballMat = new T.ShaderMaterial({
      uniforms: { ...SQ, sun: Player.LIGHT.sun, fat: { value: 1 }, hot: { value: 0 } },
      vertexShader: BALLV,
      fragmentShader: `uniform vec3 sun;uniform float hot;varying vec3 N,O,E;
      void main(){vec3 o=normalize(O),a=abs(o),c;float u,v,m;int f;
      if(a.x>=a.y&&a.x>=a.z){u=o.y/a.x;v=o.z/a.x;f=0;}else if(a.y>=a.z){u=o.z/a.y;v=o.x/a.y;f=1;}else{u=o.x/a.z;v=o.y/a.z;f=2;}
      u=atan(u)*1.2732;v=atan(v)*1.2732;float s=abs(u)*3.;
      vec3 A=f==0?vec3(1.,.13,.36):f==1?vec3(1.,.72,.03):vec3(.02,.58,.72);c=s<1.?vec3(1.,.97,.92):A;
      float w=fwidth(u)*1.5+.012,e=min(abs(s-1.)/3.,min(1.-abs(u),1.-abs(v)));
      c=mix(vec3(.05,.045,.09),c,smoothstep(w*.35,w,e));
      c*=.95+.05*smoothstep(0.,.12,e);vec3 n=normalize(N);float d=dot(n,sun),l=smoothstep(-.08,.1,d+.05);
      c*=mix(vec3(.56,.56,.78),vec3(1.08,1.05,1.),l);c+=c*vec3(.2,.12,.05)*max(-n.y,0.);
      vec3 h=normalize(sun+normalize(E));c+=vec3(.75)*smoothstep(.965,.975,dot(n,h));
      float r=1.-max(dot(n,normalize(E)),0.);c+=vec3(.5,.6,.7)*smoothstep(.62,.8,r)*.35;c=mix(c,vec3(1.,.55,.08),hot*smoothstep(.2,.9,r));gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`,
      extensions: { derivatives: true },
    }),
    orb = new T.Mesh(new T.SphereGeometry(BR, 44, 32), ballMat),
    rim = new T.Mesh(
      orb.geometry,
      new T.ShaderMaterial({ uniforms: { ...SQ, fat: { value: 1.045 } }, vertexShader: BALLV, fragmentShader: 'void main(){gl_FragColor=vec4(.09,.085,.14,1.);}', side: T.BackSide }),
    ),
    orbS = blob(0.95);
  orb.castShadow = true;
  scene.add(orb, rim);
  let sq = 0,
    sqv = 0;
  const squash = (x, y, z, k) => {
    SQ.dir.value.set(x, y, z).normalize();
    sq = k;
    sqv = 0;
  };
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

  // ---- 표시 ---- 칠 때를 알려 주는 고리, 떨어질 자리, 이어 줄 친구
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
  const cueIn = sprite(ringTex(16)),
    cueOut = sprite(ringTex(14)),
    popS = sprite(ringTex(12)),
    star = sprite(
      Player.canvas(256, 256, (g) => {
        g.translate(128, 128);
        g.fillStyle = '#fff';
        g.beginPath();
        for (let i = 0; i < 24; i++) {
          const r = i % 2 ? 52 : 90 + (i % 3) * 17,
            a = (i / 24) * PI * 2;
          g.lineTo(cos(a) * r, sin(a) * r);
        }
        g.fill();
      }),
      8,
    ),
    arrow = sprite(
      Player.canvas(128, 128, (g) => {
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(22, 34);
        g.lineTo(106, 34);
        g.lineTo(64, 100);
        g.closePath();
        g.lineWidth = 22;
        g.strokeStyle = '#1c2d63';
        g.stroke();
        g.fillStyle = '#ffd23c';
        g.fill();
      }),
    );
  popS.life = star.life = 0;
  const disc = (r0, r1, c) => {
    const m = new T.Mesh(new T.RingGeometry(r0, r1, 44), new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false }));
    m.rotation.x = -PI / 2;
    m.position.y = 0.016;
    m.renderOrder = -3;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const mine = disc(0.42, 0.52, '#ffffff'),
    next = disc(0.36, 0.52, '#ffd23c'),
    drop = disc(0.2, 0.28, '#ffffff'),
    dent = disc(0.05, 0.34, '#0b1550'),
    aimD = disc(0.22, 0.38, '#ffd23c');
  dent.life = 0;

  // 색종이
  const NB = small ? 110 : 190,
    bits = Array.from({ length: NB }, () => ({ life: 0, p: new T.Vector3(), v: new T.Vector3(), s: 1, r: 0 })),
    bm = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.07), new T.MeshBasicMaterial({ side: T.DoubleSide }), NB),
    o3 = new T.Object3D(),
    col = new T.Color(),
    PAPER = ['#ffd23c', '#ffffff', '#e23b57', '#1f8fe0', '#22a06b'];
  bm.frustumCulled = false;
  for (let i = 0; i < NB; i++) bm.setColorAt(i, col);
  scene.add(bm);
  const burst = (x, y, z, n, cs, pow = 3, s = 1, life = 1) => {
    if (calm) n >>= 2;
    for (let i = 0; i < NB && n > 0; i++) {
      const b = bits[i];
      if (b.life > 0) continue;
      n--;
      b.life = (0.4 + Math.random() * 0.8) * life;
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
    cls = null, // 교실 { id, ok, n, frozen }
    paused = false,
    clock = 0,
    shake = 0,
    punch = 0,
    snap = true,
    poseNow = null,
    endAt = 0,
    slowT = 0,
    star5 = null; // 다섯 명이 이은 공격의 가까운 화면

  // ---- 조작 ----
  const keys = {},
    st = { x: 0, y: 0 };
  const touchOn = () => document.body.classList.add('touch');
  if (matchMedia('(pointer: coarse)').matches) touchOn();
  const act = (k) => {
    if (mode !== 'play' || paused || !m) return;
    if (cls && (cls.state || (cls.frozen && cls.need && cls.need !== k && m.phase !== 'serve'))) return;
    if (cls) cls.frozen = false;
    m.press(k);
  };
  const KEY = { Space: 'pass', KeyJ: 'pass', KeyK: 'spike', Enter: 'spike' };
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
    ['pPass', 'pass'],
    ['pHit', 'spike'],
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
  const closeGourd = () => court.gourd.forEach((g) => (g.to = 0));
  function hub() {
    mode = 'hub';
    m = cls = poseNow = star5 = null;
    slowT = 0;
    cup = -1;
    paused = false;
    snap = true;
    foe = TEAM[1];
    cast();
    wear();
    closeGourd();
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
    burst(0.4, 1.6, 4, 34, PAPER, 4);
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
      `<div class="pick"><span>${n}</span><div>${l.map(([v, t]) => `<button type="button" data-a="set" data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${opt[k] === v}">${t}</button>`).join('')}</div></div>`;
    sheet(
      `<h2>바로 경기</h2>${P('size', '인원', [
        [6, '정식 6:6'],
        [4, '가볍게 4:4'],
      ])}${P('level', '상대', [
        ['easy', '쉬움'],
        ['normal', '보통'],
        ['hard', '어려움'],
      ])}${P('rule', '점수', [
        [5, '5점'],
        [7, '7점'],
        [15, '정식'],
      ])}<p>${opt.rule === 15 ? '15점 3세트, 두 세트를 먼저 따면 이겨요. 듀스는 17점까지예요.' : `${opt.rule}점 한 세트예요. 두 점 앞서야 이기고, 듀스는 ${opt.rule + 2}점까지예요.`}</p><div class="row">${btn('back', '뒤로', 'sub')}${btn('go', '경기 시작')}</div>`,
      true,
      {
        back: hub,
        go: () => start(),
        set: (b) => {
          opt[b.dataset.k] = JSON.parse(b.dataset.v);
          keep();
          setup();
        },
      },
    );
  }
  function cupSheet() {
    $('hub').hidden = true;
    sheet(
      `<h2>가을 운동회<small>7점 경기, 네 팀을 차례로 이기면 우승!</small></h2><div class="list">${CUP.map(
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
    foe = q ? { ...TEAM[1], ...q } : TEAM[1];
    cast(q ? c : 0);
    wear();
    court.time(q && q.time ? q.time : 'day');
    relight();
    m = new BV.Match({ size: opt.size, level: q ? q.level : opt.level, target: q ? 7 : opt.rule, sets: !q && opt.rule === 15 ? 3 : 1, tune: q && q.tune, first: 0, auto: query.has('auto') });
    if (query.has('score')) m.score = query.get('score').split(',').map(Number);
    enter();
    $('foeN').textContent = q ? q.name : '백팀';
    Music.play(q && q.time ? 'final' : 'match');
    board();
  }
  function enter() {
    mode = 'play';
    paused = false;
    snap = true;
    past.length = 0;
    poseNow = star5 = null;
    slowT = 0;
    closeGourd();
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
    paused = true;
    Music.duck(true);
    sheet(`<h2>잠깐 쉬어요</h2><p>${howText()}</p><div class="row">${btn('quit', '그만하기', 'sub')}${btn('on', '이어서 하기')}</div>`, false, {
      quit: () => (cls ? classSheet() : hub()),
      on: () => {
        paused = false;
        sheet('');
        Music.duck(false);
      },
    });
  }
  const isTouch = () => document.body.classList.contains('touch');
  const howText = () =>
    (isTouch() ? '고리가 겹칠 때 패스를 누르면 친구에게 이어 줘요. 왼쪽 막대를 기울이면 그쪽 친구에게 가요. ' : '고리가 겹칠 때 스페이스를 누르면 친구에게 이어 줘요. 방향키를 누르면 그쪽 친구에게 가요. ') +
    `${isTouch() ? '공격 버튼은' : 'K는 공격이에요.'} ${isTouch() ? '상대 코트로 넘길 때, 그리고 상대가 때릴 때 블로킹으로 써요.' : '상대가 때리는 순간에는 블로킹이 돼요.'} 다섯 번 안에 넘겨요!`;
  $('bPause').onclick = pause;
  document.addEventListener('visibilitychange', () => document.hidden && mode === 'play' && pause());

  function board() {
    if (!m) return;
    $('s0').textContent = m.score[0];
    $('s1').textContent = m.score[1];
    document.querySelector('.us').classList.toggle('sv', m.serveTeam === 0);
    document.querySelector('.them').classList.toggle('sv', m.serveTeam === 1);
    $('srvN').innerHTML = m.sets > 1 ? `${m.setNo}세트<br>${m.won[0]} : ${m.won[1]}` : m.target + '점';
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
    const go = cup >= 0 && win && !last,
      sc = m.sets > 1 ? m.won : m.score;
    sheet(
      `<h2>${last ? '운동회 우승!' : win ? '청팀 승리!' : '아쉽게 졌어요'}<small>${sc[0]} 대 ${sc[1]}</small></h2>
      <div class="stats"><div><b>${s.longest}</b>가장 긴 랠리</div><div><b>${s.five}</b>함께 이은 공격</div><div><b>${s.block}</b>블로킹</div></div>
      <p>${TIP[bad ? bad[0] : ''] || TIP['']}</p>
      <div class="row">${btn('home', '처음으로', 'sub')}${btn('again', go ? '다음 팀!' : last ? '한 번 더' : '다시 하기')}</div>`,
      true,
      { home: hub, again: () => (go ? start(cup + 1) : last ? cupSheet() : start(cup)) },
    );
  }

  // ---- 교실 ----
  const DAY = () => {
    foe = TEAM[1];
    court.time('day');
    relight();
    closeGourd();
  };
  function classSheet() {
    mode = 'pose';
    cls = m = star5 = null;
    snap = true;
    DAY();
    poseNow = { kind: 'over', yaw: 0.6, t: 0 };
    $('hub').hidden = $('hud').hidden = true;
    Music.play('title');
    Music.duck(false);
    sheet(
      `<h2>빅발리볼 교실<small>보고, 해 보고, 맞혀 봐요</small></h2><div class="list">${Lesson.order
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
    poseNow = B ? { kind: 'hold', yaw: -0.4, t: 0 } : { kind: q[0], yaw: q[2], t: 0 };
    sheet(
      `<h2>${l.name}<small>${l.key}</small></h2>${B ? `<div class="bigN">${q[0]}</div>` : ''}<p>${n + 1}. ${q[1]}</p><div class="row">${btn('back', n ? '이전' : '목록', 'sub')}${btn('next', !end ? '다음' : l.drill ? '해 보기!' : '퀴즈!')}</div>`,
      true,
      { back: () => (n ? see(id, n - 1) : classSheet()), next: () => (!end ? see(id, n + 1) : l.drill ? drill(id) : quiz(id, 0)) },
    );
  }
  function drill(id) {
    const D = Lesson[id].drill;
    cls = { id, ok: 0, n: D.n, state: '', t: 0, frozen: false, kind: id === 'under' || id === 'over' ? id : '' };
    m = new BV.Match({ size: 6, level: 'easy', target: 99, first: 0, drill: cls, tune: { gauge: 2.3, assist: 1.15 } });
    m.hold = true;
    m.auto = query.has('auto');
    enter();
    if (id !== 'serve') {
      m.phase = 'dead';
      cls.state = 'next';
      cls.t = 1.4;
    }
    call(D.goal, 1.8, `${D.n}번 성공하면 통과!`);
    Music.play('match');
  }
  function drillEnd(ok, why) {
    if (!cls || cls.state) return;
    cls.state = 'next';
    cls.t = ok ? 1.4 : 2.3;
    if (m.phase === 'rally') {
      m.phase = 'dead';
      m.plan = m.want = m.blk = m.wall = null;
    }
    if (ok) {
      cls.ok++;
      play('good');
      crowd.hype[0] = 0.9;
      judge(['좋아요!', '바로 그거예요!', '완벽해요!'][min(2, cls.ok - 1)], `${cls.ok} / ${cls.n}`, '#0f7a58');
      ump.act = 'cheer';
      ump.t = 1.4;
    } else {
      play('dull');
      const w = WHY[why] || ['한 번 더!', '고리가 겹칠 때 눌러 봐요.'];
      judge(w[0], w[1], '#1c2d63');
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
    past.length = 0;
    if (cls.id === 'serve') m.serveTeam = 0, m.begin();
    else m.feed(cls.id);
  }
  function quiz(id, n) {
    const l = Lesson[id],
      [q, a, why] = l.quiz[n];
    mode = 'pose';
    cls = m = star5 = null;
    slowT = 0;
    if (n === 0) snap = true;
    poseNow = { kind: 'hold', yaw: -0.4, t: 0 };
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
            if (!i) poseNow = { kind: 'cheer', yaw: 0.2, t: 0 };
            show(i);
          },
          next: () => (n + 1 < l.quiz.length ? quiz(id, n + 1) : real(id)),
        },
      );
    show();
  }
  function real(id) {
    const l = Lesson[id],
      nx = Lesson.order[Lesson.order.indexOf(id) + 1];
    if (!saved.done.includes(id)) saved.done.push(id);
    keep();
    play('win');
    poseNow = { kind: 'fist', yaw: 0.3, t: 0 };
    burst(0, 1.6, 3.6, 60, PAPER, 5);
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
    $('call').style.fontSize = t.length > 9 ? 'clamp(28px,5.2vw,58px)' : '';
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
  const v3 = new T.Vector3(),
    PASSN = { over: '오버 패스', under: '언더 패스', dive: '몸을 날려!' };
  function events() {
    for (const e of m.ev.splice(0)) {
      if (e.k === 'begin') {
        $('judge').className = '';
        for (const d of dolls) d.act = '';
        star5 = null;
        if (!cls) {
          board();
          const [a, b] = m.score,
            pt = max(a, b) >= m.cap - 1 || (max(a, b) >= m.target - 1 && a !== b);
          call(`${a} : ${b}`, 1.3, pt ? (m.sets > 1 ? '세트 포인트!' : '매치 포인트!') : m.lv.help && a + b === 0 ? '다섯 번 안에 상대 코트로 넘겨요' : '');
          Sound.crowd(pt ? 1 : 0.55);
          ump.act = m.serveTeam ? 'signalR' : 'signalL';
          ump.t = 1.2;
        }
      } else if (e.k === 'set') call(`${e.no}세트`, 1.6);
      else if (e.k === 'hit') {
        const p = e.p,
          d = dollOf(p),
          us = p.team === 0;
        d.act = e.kind;
        d.at = 0;
        d.to.set(e.x, e.y, e.z);
        heat = e.kind === 'spike' ? 0.35 + e.charge * 0.13 : 0.08;
        const dir = p.team ? 1 : -1;
        if (e.kind === 'spike') {
          squash(0, 0.35, dir, 0.42);
          play('spike', clamp(e.charge / 5, 0.2, 1));
          burst(e.x, e.y, e.z, 8 + e.charge * 5, ['#ffd23c', '#ffffff', '#ff8a2b'], 4 + e.charge);
          star.position.set(e.x, e.y, e.z);
          star.life = 1;
          if (!calm) (shake = 0.05 + e.charge * 0.025), (punch = 0.03 + e.charge * 0.01);
          if (us && e.charge >= min(MAX, m.size) && e.q > 0 && !m.auto) {
            call(m.size > 4 ? '다섯 명이 함께!' : '넷이 다 함께!', 1.1, '모두가 이은 공격이 가장 세요');
            play('fire');
            if (!calm) (star5 = { p, t: 0 }), (slowT = 0.75);
          }
        } else {
          squash(0, 1, dir * 0.12, e.kind === 'serve' ? 0.3 : e.kind === 'over' || e.kind === 'send' ? 0.24 : 0.34);
          play(e.kind === 'over' || e.kind === 'send' ? 'bset' : e.kind === 'serve' ? 'bserve' : 'bump', e.n);
          if (e.kind === 'dive') play('slide');
        }
        popS.position.set(e.x, e.y, e.z);
        popS.life = 1;
        popS.material.color.set(us && e.q === 3 ? '#ffd23c' : '#ffffff');
        if (us && e.q === 3 && e.type !== 'serve') burst(e.x, e.y, e.z, 9, PAPER, 3.2);
        past.length = 0;
        if (cls && us && !cls.state) {
          if (cls.kind) drillEnd(e.q > 0 && e.type === 'pass', '');
          else if (cls.id === 'five' && e.n === MAX && e.type === 'spike') drillEnd(e.q > 0, 'net');
        }
      } else if (e.k === 'jump') {
        if (e.p.team === 0 || m.blk) play('squeak');
        const d = dollOf(e.p);
        if (m.blk ? m.blk.who === e.p : e.p.team !== (m.plan ? m.plan.team : -1) || m.phase !== 'rally' || !m.plan || m.plan.who !== e.p) (d.act = 'block'), (d.at = 0);
      } else if (e.k === 'block') {
        const us = e.p.team === 0;
        squash(0, 0, 1, 0.45);
        play('block');
        star.position.set(e.x, e.y, e.z);
        star.life = 1;
        burst(e.x, e.y, e.z, 16, us ? ['#4b8cf0', '#ffffff', '#ffd23c'] : ['#e23b57', '#ffffff'], 5);
        if (!calm) shake = 0.12;
        word(e.kill ? '블로킹!' : '손끝에 터치!', us ? 3 : 1);
        crowd.hype[us ? 0 : 1] = 0.8;
        past.length = 0;
        if (cls && cls.id === 'block' && us) drillEnd(true);
      } else if (e.k === 'timing') {
        const k = m.plan && m.plan.kind;
        if (e.over) word('너무 길어요', 0);
        else if (e.serve) word(['너무 짧아요', '조금 짧아요', '좋아요!', '깊숙이!'][e.q], e.q);
        else if (e.block) {
          if (!e.q) word(e.early ? '조금 일찍 뛰었어요' : '조금 늦었어요', 0);
        } else if (e.q >= 2) word((e.q === 3 ? '딱! ' : '') + (m.want && m.want.type === 'spike' ? '공격!' : PASSN[k] || '좋아요!'), e.q);
        else word(e.early ? '조금 빨라요' : '조금 늦어요', e.q);
        if (e.q === 3) play('ding');
      } else if (e.k === 'whiff') {
        play('swing');
        if (e.p.team === 0 && !m.auto) word(e.far ? '닿지 않았어요' : '너무 빨라요', 0);
      } else if (e.k === 'note') {
        hint(e.why === 'five' ? '다섯 번째는 <b>꼭 넘겨요!</b>' : '첫 리시브를 오버로 <b>바로 넘기면 반칙</b>이라 이어 줬어요', 2);
      } else if (e.k === 'bounce') {
        if (e.v > 0.8) {
          play('thud', e.v);
          squash(0, 1, 0, min(0.4, e.v * 0.06));
        }
        dent.position.set(e.x, 0.016, e.z);
        dent.life = 1;
        burst(e.x, 0.08, e.z, e.v > 5 ? 14 : 4, ['#ffcf33', '#e8582c', '#ffffff'], e.v > 5 ? 4 : 1.6, 0.9);
      } else if (e.k === 'net') {
        court.netU.hit.value.set(e.x, 0, clamp(e.v * 0.12, -0.35, 0.35));
        squash(0, 0, 1, 0.25);
        play('net');
        if (e.graze) word('네트 스침!', 2);
      } else if (e.k === 'end') ended(e);
      else if (e.k === 'over') {
        endAt = clock + 2.6;
        snap = true;
        star5 = null;
        slowT = 0;
        $('hud').hidden = true;
        play('win');
        play('clap');
        crowd.hype[m.winner] = 1.4;
        court.gourd[m.winner].to = 1;
        play('fire');
        const g = court.gourd[m.winner].G.position;
        burst(g.x, g.y - 0.9, g.z, 90, PAPER, 7, 2.6, 3);
        for (let i = 0; i < 2; i++) burst((i - 0.5) * 2.4, 2.4, 4, 30, PAPER, 6, 1.3, 1.6);
        if (m.winner === 0) Music.play('title');
      }
    }
  }
  function ended(e) {
    const us = e.win === 0;
    if (cls && us && /serve|attack/.test(cls.id)) return drillEnd(true);
    if (cls) return drillEnd(false, e.why === 'score' || e.why === 'spike' ? '' : e.why);
    const w = WHY[e.why],
      great = !e.by;
    crowd.hype[us ? 0 : 1] = e.hits > 14 ? 1.3 : 0.9;
    play(us ? 'cheer' : 'aww');
    play('whistle', 1);
    const why = great ? (us ? w[1] : e.why === 'ace' ? '상대 서브가 떨어지기 전에 받아야 해요.' : '떨어지기 전에 받아야 해요.') : `${e.by.team ? foe.name || '백팀' : '청팀'}: ${w[1]}`;
    const extra = e.setWin !== null && m.sets > 1 ? `${m.setNo}세트는 ${e.setWin ? '백팀' : '청팀'}이 가져가요!` : !m.lv.help ? '' : e.swap ? (us ? '서브권도 가져와요. 다음 친구가 서브해요.' : '서브권이 상대에게 넘어가요.') : '같은 사람이 이어서 서브해요.';
    judge(us ? '청팀 득점!' : `${foe.name || '백팀'} 득점`, `<strong style="font-weight:400">${w[0]}</strong> ${why}${extra ? `<em>${extra}</em>` : ''}`, us ? '#1f56d8' : foe.css);
    setTimeout(board, 350);
    ump.act = e.why === 'out' || e.why === 'serveOut' ? 'out' : e.win ? 'inR' : 'inL';
    ump.t = 2;
    m.players.forEach((p) => {
      const d = dollOf(p);
      d.end = p.team === e.win ? ['cheer', 'fist', 'clap', 'cheer', 'fist', 'clap'][p.i] : p === e.by || p.i % 3 === 0 ? 'sad' : 'stand';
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
    dpr = min(devicePixelRatio || 1, small ? 1.6 : 2);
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
      k = 3.6;
    if (mode !== 'play' || (m.phase === 'over' && !cls)) {
      const a = calm ? 0 : sin(clock * 0.3) * 0.1;
      if (mode === 'play') {
        // 이긴 팀 뒤로 갈라진 박이 보이게 올려다본다
        F = tall ? 54 : 38;
        tp.set(sin(a) * 4, 1.0, tall ? 11.6 : 8.9);
        tl.set(0, 1.68, 3.6);
      } else {
        const z = 3.6;
        F = tall ? 50 : 32;
        tp.set(sin(a) * 4.8 - 0.3, 1.08, z + cos(a) * 4.9);
        tl.set(0, mode === 'pose' ? 1.45 : 1.3, z);
        if (mode === 'pose') F = tall ? 56 : 38;
      }
      if (side) X = 0.2;
      if (tall) Y = !$('sheet').hidden ? 0.2 : 0.05;
      else if (mode === 'hub' && !side) (X = -0.17), (Y = 0.02);
    } else if (star5) {
      // 다섯 명 공격: 때린 사람 옆으로 다가가 천천히 본다
      const p = star5.p,
        s = p.x > 0 ? -1 : 1;
      tp.set(p.x + s * 2.1, 1.7, p.z + 2.5);
      tl.set(p.x - s * 0.2, 2.1, p.z - 1.1);
      F = tall ? 66 : 46;
      k = 13;
    } else {
      const b = m.ball,
        wide = (2 * Math.atan(Math.tan(((tall ? 37 : 60) * PI) / 360) / cam.aspect) * 180) / PI;
      F = clamp(wide, 36, tall ? 66 : 50);
      const near = clamp(b.z, -4, 6);
      tp.set(b.x * (tall ? 0.5 : 0.32), tall ? 6.9 : 4.7, (tall ? 14 : 12.4) + near * 0.1);
      tl.set(b.x * (tall ? 0.42 : 0.24), 1.1 + max(0, b.y - 2.6) * 0.25, tall ? 0.6 : 0.2);
      if (isTouch() && tall) Y = 0.09;
      F += clamp(b.y - 3, 0, 3) * 1.5;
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
      shake *= exp(-dt * 8);
    }
    punch *= exp(-dt * 8);
    cam.fov = fov * (1 - punch);
    cam.lookAt(cl);
    if (abs(ox) + abs(oy) > 0.001) cam.setViewOffset(vw, vh, ox * vw, oy * vh, vw, vh);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }

  // ---- 선수 그리기 ---- 치기 전, 맞히는 순간, 따라가는 자세
  const ACT = {
    over: ['bigset', 'setUp', 0.42],
    send: ['bigset', 'setUp', 0.42],
    under: ['bump', 'bumpUp', 0.42],
    bumpover: ['bump', 'bumpUp', 0.42],
    dive: ['dive', 'dive', 0.62],
    spike: ['smash', 'follow', 0.5],
    serve: ['underHit', 'underUp', 0.6],
    block: ['block', 'block', 0.6],
  };
  const hL = new T.Vector3(),
    hR = new T.Vector3();
  // 공이 c 에 있을 때 두 손이 닿을 자리. yaw 는 몸이 보는 쪽
  function hands(kind, c, yaw) {
    const fx = sin(yaw),
      fz = cos(yaw),
      at = (v, s, y, f) => v.set(c.x + fz * s + fx * f, c.y + y, c.z - fx * s + fz * f);
    if (kind === 'over' || kind === 'send') return at(hL, 0.17, -0.14, -0.12), at(hR, -0.17, -0.14, -0.12), 2;
    if (kind === 'under' || kind === 'bumpover' || kind === 'dive') return at(hL, 0.045, -0.29, 0.02), at(hR, -0.045, -0.29, 0.02), 2;
    if (kind === 'spike') return at(hR, -0.02, 0.1, -0.25), 1;
    if (kind === 'serve') return at(hR, -0.02, -0.17, -0.2), 1;
    if (kind === 'hug') return at(hL, 0.25, -0.05, 0), at(hR, -0.25, -0.05, 0), 2;
    if (kind === 'lift') return at(hL, 0.19, -0.17, 0), at(hR, -0.19, -0.17, 0), 2;
    return 0;
  }
  function person(p, d, dt) {
    d.at += dt;
    const face = p.team ? 0 : PI,
      dir = p.team ? 1 : -1,
      sp = hypot(p.vx, p.vz),
      b = m.ball,
      pl = m.plan,
      A = ACT[d.act],
      on = pl && pl.who === p && !pl.leave && m.phase === 'rally',
      left = on ? pl.t - m.time : 9;
    let a = 'pready',
      yaw = face,
      tilt = 0,
      fast = false,
      w = 0,
      kind = '';
    if (m.phase === 'dead' && m.phaseT > 0.35 && !cls) {
      a = d.end || 'stand';
      yaw = face + (p.team === m.result.win ? clamp(-p.x * 0.18, -0.5, 0.5) * -dir : 0);
    } else if (A && d.at < A[2] && !(on && left < 0.12)) {
      a = d.at < 0.12 ? A[0] : A[1];
      if (d.act === 'dive') tilt = d.at < 0.4 ? 1 : 0;
      fast = d.at < 0.2;
      if (d.act !== 'block' && d.at < 0.16) {
        kind = d.act;
        w = 1 - d.at / 0.16;
        v3.copy(d.to);
        v3.z += dir * d.at * 1.6;
        v3.y += d.at * (kind === 'spike' ? -2 : 1.6);
      }
    } else if (m.phase === 'ready' || m.phase === 'serve') {
      if (p === m.server && abs(p.z) > 6) a = m.phase === 'serve' && m.phaseT > 0.12 && (p.team || m.auto) ? 'underWind' : 'hold';
    } else if (on) {
      const want = pl.act ? pl.act.type : m.want ? m.want.type : '',
        hit = want === 'spike' && pl.kind === 'over' && abs(pl.z) < 4 && !(pl.act && pl.act.soft);
      if (pl.kind === 'over') a = hit ? (left < 0.5 ? 'wind' : 'upready') : left < 0.7 ? (left < 0.16 ? 'bigset' : 'upready') : 'pready';
      else if (pl.kind === 'under') a = left < 0.5 ? 'bump' : 'pready';
      else {
        a = left < 0.22 ? 'dive' : 'pready';
        tilt = left < 0.22 ? 1 : 0;
      }
      const sure = pl.act || (m.want && m.want.told);
      if (left < 0.14 && left > -0.05 && sure) {
        kind = hit ? 'spike' : pl.kind;
        w = 1 - max(0, left) / 0.14;
        v3.set(pl.x, pl.y, pl.z);
      }
    } else if (m.blk && m.blk.who === p && m.blk.t - m.time < 0.8) a = p.y > 0.02 ? 'block' : 'upready';
    if (m.phase === 'rally' || m.phase === 'serve') yaw = face + clamp(Math.atan2((b.x - p.x) * dir, max(1.4, (b.z - p.z) * dir)) * 0.55, -0.75, 0.75);
    if (on && left < 0.35) yaw = face + clamp((b.x - p.x) * dir * 0.3, -0.3, 0.3);
    d.yaw += (yaw - d.yaw) * (1 - exp(-dt * 10));
    d.tilt += (tilt - d.tilt) * (1 - exp(-dt * 16));
    d.g.position.set(p.x, p.y, p.z);
    d.g.rotation.y = d.yaw;
    const f = (sin(d.yaw) * p.vx + cos(d.yaw) * p.vz) / (sp || 1),
      s = (cos(d.yaw) * p.vx - sin(d.yaw) * p.vz) / (sp || 1);
    const dx = b.x - p.x,
      dz = b.z - p.z,
      lx = clamp(Math.atan2(sin(Math.atan2(dx, dz) - d.yaw), cos(Math.atan2(dx, dz) - d.yaw)), -1, 1),
      ly = clamp((b.y - 1.5) / max(1, hypot(dx, dz)), -0.4, 0.8);
    const mood = m.phase === 'dead' ? (/cheer|fist|clap/.test(a) ? 'joy' : a === 'sad' ? 'sad' : 'calm') : on || d.at < 0.4 ? 'grit' : 'calm';
    d.update(dt, a, { sp, fwd: f, side: s, air: p.y, tilt: d.tilt, t: clock + d.phase, fast, mood, vy: p.vy, look: a === 'sad' ? null : [lx * 0.8, ly * 0.7] });
    if (kind && w > 0) {
      const n = hands(kind, v3, d.yaw);
      if (n) d.reach(n === 2 ? hL : null, hR, w * w * (3 - 2 * w));
    }
    if (p === m.server && (m.phase === 'ready' || m.phase === 'serve') && a !== 'pready') {
      v3.set(p.x - dir * 0.02, 1, p.z + dir * 0.42);
      const fx = sin(d.yaw),
        fz = cos(d.yaw);
      hL.set(v3.x + fz * 0.05, v3.y - 0.27, v3.z - fx * 0.05);
      hR.set(v3.x - fz * 0.25, v3.y, v3.z + fx * 0.25);
      a === 'hold' ? d.reach(hL, hR, 1) : d.reach(hL, null, 1);
    }
    d.shadow.position.set(p.x, 0.011, p.z);
    d.shadow.scale.setScalar(1 - p.y * 0.5);
    d.g.visible = d.shadow.visible = true;
    d.distant((small || p.team === 1) && !(star5 && star5.p === p));
  }
  const hide = (i) => (dolls[i].g.visible = dolls[i].shadow.visible = false);
  function show(i, x, z, yaw, a, dt, mood = 'smile', ball) {
    const d = dolls[i];
    d.g.position.set(x, 0, z);
    d.yaw = d.g.rotation.y = yaw;
    d.shadow.position.set(x, 0.011, z);
    d.shadow.scale.setScalar(1);
    d.update(dt, a, { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: clock + d.phase, mood });
    if (ball) {
      const n = hands(ball.kind, ball.c, yaw);
      if (n) d.reach(n === 2 ? hL : null, hR, ball.w);
    }
    d.g.visible = d.shadow.visible = true;
    d.distant(false);
  }
  const hold = (x, z, yaw, y = 1.13, f = 0.4) => v3.set(x + sin(yaw) * f, y, z + cos(yaw) * f);
  // 교실의 시범: 공이 같은 박자로 떨어지고, 닿는 순간마다 자세를 보여 준다
  const DEMO = { over: [2.06, 0.26, 'upready', 'bigset', 'setUp'], under: [1.0, 0.5, 'pready', 'bump', 'bumpUp'], spike: [2.2, 0.42, 'upready', 'smash', 'follow'], serve: [1, 0.5, 'underWind', 'underHit', 'underUp'] };
  function demo(q, dt) {
    const Z = 3.6;
    q.t += dt;
    if (q.kind === 'hold') {
      const c = hold(0, Z, q.yaw);
      show(0, 0, Z, q.yaw, 'showball', dt, 'smile', { kind: 'hug', c, w: 1 });
      return orb.position.copy(c), true;
    }
    const D = DEMO[q.kind];
    if (!D) {
      const up = q.kind === 'block';
      show(0, 0, Z, q.yaw, q.kind === 'ready' ? 'pready' : up && sin(q.t * 2.4) < 0 ? 'upready' : q.kind, dt, q.kind === 'cheer' || q.kind === 'fist' ? 'joy' : 'smile');
      if (up) dolls[0].g.position.y = max(0, sin(q.t * 2.4)) * 0.3;
      return false;
    }
    const P = 1.7,
      u = (q.t % P) / P, // 0 에서 닿는다
      near = min(u, 1 - u) * P,
      fly = q.kind === 'spike' || q.kind === 'serve',
      s = sin(q.yaw),
      c = cos(q.yaw),
      a = u < 0.08 ? D[3] : u < 0.28 ? D[4] : near < 0.2 && !fly ? D[3] : D[2];
    v3.set(s * D[1], D[0], Z + c * D[1]);
    if (!fly) v3.y += 4 * 1.15 * u * (1 - u);
    else if (u < 0.45) v3.x += s * u * 11, v3.z += c * u * 11, (v3.y += q.kind === 'serve' ? u * 5 : -u * 2);
    else if (q.kind === 'spike') v3.y += 4 * 1.3 * (u - 0.45) * (1 - u) * 3.3;
    const ball = v3.clone();
    show(0, 0, Z, q.yaw, a, dt, 'grit', near < 0.16 ? { kind: q.kind, c: ball, w: 1 - near / 0.16 } : null);
    orb.position.copy(ball);
    if (u < 0.03 && sq < 0.05) squash(0, 1, 0, 0.25);
    return !(fly && u > 0.4 && u < 0.46);
  }

  // ---- 한 장면 ----
  let fiveKey = '';
  function touches() {
    // 이어 치기 칸
    const el = $('five'),
      live = m.phase === 'rally' && !m.served && !(cls && cls.id === 'serve');
    const n = live ? min(MAX, m.touch) : 0,
      us = m.lastTeam === 0,
      key = live ? n + (us ? 'u' : 't') : m.phase === 'dead' ? fiveKey : '';
    if (key === fiveKey) return;
    fiveKey = key;
    el.hidden = !key;
    if (!key) return;
    el.style.setProperty('--c', us ? '#1f56d8' : foe.css);
    el.className = us && n === MAX - 1 ? 'last' : '';
    el.firstElementChild.textContent = us && n === MAX - 1 ? '다음은 꼭 넘기기!' : `이어 치기 ${n}`;
    for (let i = 0; i < MAX; i++) el.children[i + 1].className = i < n ? 'on' : '';
  }
  function draw(dt) {
    court.U.t.value = clock;
    crowd.update(dt);
    for (const g of court.gourd) g.update(dt, clock);
    ump.t -= dt;
    if (ump.t < 0) ump.act = 'stand';
    ump.update(dt, ump.act, { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: clock, mood: ump.act === 'cheer' ? 'smile' : 'calm', look: m ? [clamp(-m.ball.z * 0.1, -0.7, 0.7), 0] : null });
    const won = mode === 'play' && m && m.phase === 'over' && !cls,
      playing = mode === 'play' && m && !won;
    ump.g.visible = ump.sh.visible = playing;
    orb.visible = false;
    for (const o of [cueIn, cueOut, mine, next, drop, aimD, trail, arrow, orbS]) o.visible = false;
    if (!playing) {
      const Z = 3.6;
      ballMat.uniforms.hot.value = 0;
      if (won) {
        const t = m.winner * 6,
          N = m.size;
        for (let i = 0; i < 12; i++) if (i < t || i >= t + N) hide(i);
        const X = N === 6 ? [0, -1.05, 1.05, -1.75, 0.55, 1.75] : [0, -0.95, 0.95, 0.45],
          back = [0, 0.15, 0.15, 0.95, 1.05, 0.95];
        for (let i = 0; i < N; i++) {
          const y = -X[i] * 0.16,
            a = ['showball', 'cheer', 'fist', 'cheer', 'cheer', 'fist'][i],
            z = Z - (N === 4 && i === 3 ? 1 : back[i]);
          if (i) show(t + i, X[i], z, y, a, dt, 'joy');
          else {
            const c = hold(0, z, 0, 2.2 + abs(sin(clock * 5)) * 0.03, 0.06);
            show(t, 0, z, 0, 'cheer', dt, 'joy', { kind: 'lift', c, w: 1 });
            orb.position.copy(c);
            orb.visible = true;
          }
        }
      } else if (mode === 'hub') {
        const na = vh > vw ? 1 : 0;
        for (let i = 4; i < 12; i++) hide(i);
        const x = na ? 0.18 : 0.42,
          z = Z + 0.4,
          yaw = -0.16,
          c = hold(x, z, yaw, 1.12, 0.41);
        show(0, x, z, yaw, 'showball', dt, 'smile', { kind: 'hug', c, w: 1 });
        orb.position.copy(c);
        orb.visible = true;
        show(1, na ? -0.6 : -0.62, Z - 0.35, 0.3, 'akimbo', dt);
        show(2, na ? 0.85 : 1.5, Z - 0.75, -0.42, 'fist', dt, 'joy');
        show(3, na ? -1.02 : -1.62, Z - 1.1, 0.5, 'cheer', dt, 'joy');
      } else {
        for (let i = 1; i < 12; i++) hide(i);
        orb.visible = demo(poseNow, dt);
      }
      if (orb.visible) {
        orb.rotation.set(0.5, clock * (mode === 'pose' && DEMO[poseNow.kind] ? 1.2 : 0) + 0.5, 0.25);
        orbS.visible = true;
        orbS.position.set(orb.position.x, 0.013, orb.position.z);
        orbS.scale.setScalar(0.9);
      }
    } else {
      const b = m.ball;
      for (let i = m.size; i < 6; i++) hide(i), hide(i + 6);
      for (const p of m.players) person(p, dollOf(p), dt);
      const held = m.phase === 'ready' || m.phase === 'serve';
      orb.position.set(b.x, b.y, b.z);
      if (held && abs(m.server.z) <= 6) orb.position.set(m.server.x, 1.05, m.server.z + (m.server.team ? 0.42 : -0.42));
      else if (held) orb.position.set(m.server.x - (m.server.team ? 1 : -1) * 0.02, 1, m.server.z + (m.server.team ? 0.42 : -0.42));
      orb.rotation.x += dt * b.vz * 0.7;
      orb.rotation.z -= dt * b.vx * 0.7;
      orb.visible = orbS.visible = true;
      orbS.position.set(b.x, 0.014, b.z);
      orbS.scale.setScalar(0.8 + b.y * 0.16);
      orbS.material.opacity = clamp(1.1 - b.y * 0.14, 0.35, 1);
      ballMat.uniforms.hot.value = m.phase === 'rally' && m.power ? clamp((m.charge - 1) * 0.25, 0, 1) : 0;
      if (!held && dt > 0) {
        past.unshift(orb.position.clone());
        if (past.length > TR) past.pop();
      }
      if (past.length > 3 && !held) {
        trail.visible = true;
        for (let i = 0; i < TR; i++) {
          const q = past[min(i, past.length - 1)],
            n = past[min(i + 1, past.length - 1)],
            r = 0.21 * (1 - i / TR);
          hL.copy(q).sub(n);
          v3.copy(cam.position).sub(q).cross(hL).normalize();
          if (!isFinite(v3.x) || hL.lengthSq() < 1e-8) v3.set(0, 0, 0);
          tp0.set([q.x + v3.x * r, q.y + v3.y * r, q.z + v3.z * r, q.x - v3.x * r, q.y - v3.y * r, q.z - v3.z * r], i * 6);
          const al = (1 - i / TR) * (0.12 + heat * 0.7);
          for (const o of [0, 4]) tcol.set(heat > 0.8 ? [1, 0.36, 0.03, al] : heat > 0.4 ? [1, 0.68, 0.1, al] : [1, 1, 1, al], i * 8 + o);
        }
        tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
      }
      // 칠 때를 알려 주는 고리와 이어 줄 친구
      const pl = m.plan,
        t = pl ? pl.t - m.time : 9;
      let wall = false,
        n = 0;
      if (m.phase === 'rally' && !m.auto && !(cls && cls.state)) {
        const ring = (x, y, z, t, c, s) => {
          for (const q of [cueIn, cueOut]) {
            q.position.set(x, y, z);
            q.material.color.set(abs(t) < 0.09 * m.lv.win ? '#ffd23c' : c);
            q.visible = t > -0.22;
          }
          cueIn.scale.setScalar(s);
          cueOut.scale.setScalar(s + clamp(t, 0, 1.1) * 1.7);
          cueOut.material.opacity = clamp(1.35 - t, 0, 1);
        };
        if (pl && pl.team === 0) {
          mine.visible = true;
          mine.position.set(pl.who.x, 0.017, pl.who.z);
          if (m.path) {
            drop.visible = true;
            drop.position.set(pl.x, 0.018, pl.z);
          }
          n = pl.tc + 1;
          if (pl.out) {
            hint(pl.tc ? '밖으로 나가요! 살려요' : '밖으로 나가요! <b>치지 말고</b> 지켜봐요', 0.6);
            drop.material.color.set('#ff8f7a');
          } else {
            drop.material.color.set('#ffffff');
            ring(pl.x, pl.y, pl.z, t, '#ffffff', 0.6);
            if (n < MAX) {
              const mate = m.mate(pl.who, m.stick.x, m.stick.y, n);
              next.visible = arrow.visible = true;
              next.position.set(mate.x, 0.018, mate.z);
              arrow.position.set(mate.x, 2.12 + abs(sin(clock * 5)) * 0.1, mate.z);
              arrow.scale.setScalar(0.34);
            }
            if (m.lv.help && !cls && hintT <= 0) {
              if (n === MAX) hint('다섯 번째! <b>공격</b>으로 넘겨요', 0.4);
              else if (pl.v > 7 && pl.tc === 0) hint('빠른 공! 공 쪽으로 <b>밀면서</b> 달려요', 0.4);
              else if (n >= 3 && pl.kind === 'over' && abs(pl.z) < 2.9) hint('<b>공격</b>해도 좋고, 한 번 더 <b>패스</b>해도 좋아요', 0.4);
              else if (n === 1) hint('고리가 겹칠 때 <b>패스</b>', 0.4);
            }
          }
        } else if (m.blk && m.blk.who.team === 0) {
          wall = true;
          const k = m.blk.t - m.time;
          mine.visible = true;
          mine.position.set(m.blk.who.x, 0.017, m.blk.who.z);
          if (k < 0.9 && !m.blockAt) {
            ring(m.blk.x, pl.y, pl.z, k, '#8dffd0', 0.6);
            if (m.lv.help && hintT <= 0 && !cls) hint('상대가 치는 순간 <b>블로킹</b>!', 0.4);
          }
        }
      }
      const H = $('pHit');
      if (H.dataset.k !== String(wall)) {
        H.dataset.k = wall;
        H.classList.toggle('wall', wall);
        H.firstElementChild.textContent = wall ? '블로킹' : '공격';
        H.lastElementChild.textContent = wall ? '뛰어 막기' : '넘기기';
      }
      H.classList.toggle('go2', n === MAX || (wall && m.blk.t - m.time < 0.5));
      $('pPass').classList.toggle('go2', n > 0 && n < 3);
      touches();
      // 서브
      const mineSv = m.phase === 'serve' && m.server.team === 0 && !m.auto;
      $('gauge').hidden = !mineSv;
      if (held && m.server.team === 0) {
        mine.visible = true;
        mine.position.set(m.server.x, 0.017, m.server.z);
      }
      if (mineSv) {
        const z = m.zone();
        if ($('gz').dataset.l !== m.level) {
          $('gz').dataset.l = m.level;
          const put = (c, a, e) => {
            const s = $('gz').querySelector(c).style;
            s.left = a * 100 + '%';
            s.width = (e - a) * 100 + '%';
          };
          put('.a', 0, z[0] - 0.2);
          put('.b', z[1], z[2]);
          put('.c', z[3], 1);
        }
        $('gn').style.left = m.gauge * 100 + '%';
        aimD.visible = true;
        aimD.position.set(clamp(m.stick.x * 2.3, -2.75, 2.75), 0.017, -5.2);
      }
    }
    // 공의 눌림: 용수철처럼 되돌아온다. 빠를 때는 날아가는 쪽으로 조금 늘어난다
    sqv += (-sq * 620 - sqv * 17) * dt;
    sq = clamp(sq + sqv * dt, -0.22, 0.45);
    let k = sq;
    if (playing && m.phase === 'rally' && abs(sq) < 0.03) {
      const v = hypot(m.ball.vx, m.ball.vy, m.ball.vz);
      if (v > 7) SQ.dir.value.set(m.ball.vx, m.ball.vy, m.ball.vz).multiplyScalar(1 / v), (k = -min(0.2, (v - 7) * 0.03));
    }
    SQ.k.value = calm ? 0 : k;
    rim.visible = orb.visible;
    rim.position.copy(orb.position);
    rim.quaternion.copy(orb.quaternion);
    popS.life -= dt * 4;
    popS.visible = popS.life > 0;
    popS.scale.setScalar(0.6 + (1 - popS.life) * 1.1);
    popS.material.opacity = max(0, popS.life);
    star.life -= dt * 7;
    star.visible = star.life > 0;
    star.scale.setScalar(0.9 + (1 - star.life) * 0.7);
    star.material.opacity = clamp(star.life * 1.4, 0, 0.9);
    star.material.rotation = (clock * 40) % 6;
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

  function step(real) {
    let dt = real;
    if (slowT > 0 && !paused) {
      slowT -= real;
      dt = real * 0.3;
      if (slowT <= 0) star5 = null;
    }
    clock += dt;
    if (mode === 'play' && !paused) {
      const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0),
        ky = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0),
        n = kx && ky ? 0.71 : 1;
      m.stick.x = kx * n || st.x;
      m.stick.y = ky * n || st.y;
      // 교실: 처음에는 누를 때가 되면 시간을 멈추고 기다려 준다
      if (cls && !cls.state && !m.auto) {
        const pl = m.plan,
          tip = Lesson[cls.id].drill.tip;
        let now = false;
        cls.need = cls.id === 'attack' || cls.id === 'block' || (cls.id === 'five' && pl && pl.tc === MAX - 1) ? 'spike' : 'pass';
        if (m.phase === 'serve') {
          const z = m.zone();
          now = m.gauge > (z[1] + z[2]) / 2 && m.phaseT < m.lv.gauge;
        } else if (cls.id === 'block') now = !!m.blk && !m.blockAt && m.blk.t - m.time < 0.05;
        else if (m.phase === 'rally' && pl && pl.team === 0) now = !m.want && pl.t - m.time < 0.04 && pl.t > m.time;
        cls.frozen = now && cls.ok === 0;
        const b = cls.id === 'five' ? (cls.need === 'spike' ? '다섯 번째! <b>공격</b>' : `${pl && pl.team === 0 ? pl.tc + 1 : 1}번째, <b>패스</b>`) : tip;
        if (cls.frozen) hint(`지금! <b>${m.phase === 'serve' ? '패스' : cls.id === 'block' ? '블로킹' : cls.need === 'spike' ? '공격' : '패스'}</b>${m.phase === 'serve' ? '나 공격' : ''} 누르기`, 0.3);
        else if (hintT <= 0 || cls.id === 'five') hint(b, 0.3);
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
    return dt;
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
    const d = step(dt);
    draw(paused ? 0 : d);
    // 느린 기기에서는 화소를 줄이고, 그래도 느리면 먼 선수의 테두리를 뺀다
    if (raw < 0.3) {
      slow = slow * 0.96 + raw * 0.04;
      if (++cnt > 90 && slow > 0.026) {
        cnt = 0;
        if (dpr > 0.9) {
          dpr = max(0.85, dpr - 0.3);
          const s = snap;
          R.setPixelRatio(dpr);
          R.setSize(vw, vh, false);
          snap = s;
          if (dpr < 1.2 && sun.shadow.mapSize.x > 1024) {
            sun.shadow.mapSize.setScalar(1024);
            if (sun.shadow.map) (sun.shadow.map.dispose(), (sun.shadow.map = null));
          }
        } else for (let i = 6; i < 12; i++) dolls[i].outline(false);
      }
    }
  }
  resize();
  hub();
  window.__g = {
    get m() { return m; },
    get cls() { return cls; },
    get mode() { return mode; },
    start, see, drill, quiz, real, result, classSheet, step, draw, hub, opt, saved, cam, R, dolls, act,
    // 시험과 영상용: 정해진 만큼 시간을 보낸다
    run(s, d = 1 / 60, each) { for (let i = 0; i < s / d; i++) { const q = step(d); each && each(); if (i % 5 === 0 || i > s / d - 3) draw(q * (i % 5 === 0 ? 5 : 1)); } },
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

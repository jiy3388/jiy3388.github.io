// 화면, 조작, 진행. 경기 계산은 engine.js 가 한다
let step = '파일'; // 화면을 여는 단계. 열지 못했을 때 어디서 멈췄는지 알려 준다
(async () => {
  'use strict';
  const T = THREE,
    $ = (i) => document.getElementById(i),
    { Match, W, L, LEVEL, TEAM, RISE, BEST, SAFE, ULT } = VEngine,
    { KIT, FOE, SERVES, CALLS, SKILL, AURA, NAME, LEVEL_NAME, STANCE } = GameData,
    CHAR = Player.CHAR,
    show = (i, v) => {
      $(i).hidden = !v;
    },
    { sin, cos, min, max, abs, hypot, PI } = Math,
    ez = (dt, k) => 1 - Math.exp(-dt * k);
  const store = {
    get(k, d) {
      try {
        return localStorage.getItem('vg.' + k) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('vg.' + k, v);
      } catch {}
    },
  };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    small = matchMedia('(pointer:coarse)').matches;
  const num = (k, d, n) => {
      const v = parseInt(store.get(k, d), 10);
      return v >= 0 && v < n ? v : d;
    },
    my = { hair: num('hair', 0, 4), hc: 0, kit: num('kit2', 0, 8), num: 1, skin: 0 };
  const be = (l, h) => Object.assign(l, { hair: h, hc: CHAR[h].hc, skin: CHAR[h].skin, eye: h, num: CHAR[h].num });
  be(my, my.hair);
  my.hc = num('hc2', my.hc, 6);
  my.num = num('num2', my.num, 100);
  step = '3D';
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(48, 1, 0.3, 80);
  scene.background = new T.Color('#bfe0f2');
  scene.add(new T.HemisphereLight('#ffffff', '#c79a62', 0.78));
  const sun = new T.DirectionalLight('#fff3dc', 0.55);
  sun.position.copy(Player.LIGHT.sun.value).multiplyScalar(26);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 13, bottom: -13, near: 5, far: 50 });
  sun.shadow.bias = -0.002;
  scene.add(sun);
  step = '선수';
  const people = Player.load(); // 글꼴을 기다리는 동안 선수도 함께 준비한다
  people.catch(() => {});
  if (document.fonts)
    await Promise.race([
      document.fonts
        .load(
          '150px "Do Hyeon"',
          '0123456789우리들의 팀 배구 한판파이팅!날아라 스파이크끝까지 간다막아라 이겨라오늘은 우리가팡콰앙턱퉁촤악펑딱!좋아빨라요늦어너무톡불꽃놓쳤같이',
        )
        .catch(() => {}),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  await people;
  step = '체육관';

  // ---- 무대 ---- 체육관, 코트, 네트는 stage.js 가 만든다
  const { DIM, flat, netU, makeCrowd } = await Stage.build(scene, R);

  // ---- 선수 ----
  const soft = Player.canvas(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
      r.addColorStop(0, 'rgba(40,16,5,.6)');
      r.addColorStop(1, 'rgba(40,16,5,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    }),
    blob = (s) => flat(s, s, new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }), 0, 0, 0.043);
  let net = null; // 친구와 하는 중이면 { vs, hair 친구의 선수, S 맞추기(sync.js), room }
  const MATE = [
    [3, 1],
    [0, 3],
    [0, 1],
    [0, 1],
  ]; // 선수마다 함께 뛰는 두 사람
  const LOOKS = [my, {}, {}, {}, {}, {}],
    cast = () => {
      const [a, b] = MATE[my.hair],
        foe = [
          [2, 0, 3],
          [2, 3, 0],
          [3, 0, 1],
          [2, 0, 3],
        ][my.hair];
      be(LOOKS[1], a);
      be(LOOKS[2], b);
      foe.forEach((h, i) => Object.assign(be(LOOKS[3 + i], h), { num: [10, 7, 12][i], hc: [5, 4, 0, 4][h] }));
      if (!net) return;
      const f = net.hair,
        L = net.vs ? [f, ...MATE[f]] : [my.hair, f, 0, 1, 2, 3].filter((h, i, q) => q.indexOf(h) === i).slice(-2); // 같은 팀이면 남은 선수가 두 화면에서 같다
      if (net.vs) L.forEach((h, i) => Object.assign(be(LOOKS[3 + i], h), { hc: [5, 4, 0, 4][h] }));
      else {
        be(LOOKS[1], f);
        be(LOOKS[2], L[0]);
      }
    };
  cast(); // 나, 우리 편 둘(뒤, 세터), 머리 색이 다른 상대 셋
  const dolls = LOOKS.map((l, i) => {
    const d = Player.make(l, i >= TEAM ? FOE : KIT[my.kit], true);
    d.shadow = blob(0.8);
    d.yaw = i >= TEAM ? 0 : PI;
    d.st = 1;
    d.act = '';
    d.t = 9;
    d.tilt = d.land = 0;
    scene.add(d.g);
    return d;
  });
  const ump = Player.make({ ref: 1 });
  ump.g.position.set(W + 1.45, 1.09, 0);
  ump.g.rotation.y = -PI / 2;
  scene.add(ump.g);
  const career = Career.load(store.get('career', '')),
    save = () => store.set('career', JSON.stringify(career));
  const C1 = new T.Color(),
    C2 = new T.Color();
  let cup = null; /* 지금 맞붙은 대회 팀. 보통 경기면 null */
  function wear() {
    const k = KIT[my.kit],
      FO = cup ? { ...FOE, ...cup.kit } : FOE;
    cast();
    C1.set(Career.BALL[career.ball][1][0]);
    C2.set(Career.BALL[career.ball][1][1]);
    dolls.forEach((d, i) => d.dress(LOOKS[i], i >= TEAM ? FO : k));
    const s = document.documentElement.style;
    s.setProperty('--them', cup ? cup.color : '#6a3fa6');
    s.setProperty(
      '--us',
      k.base === '#ffffff' ? '#00704e' : k.own ? (CHAR[my.hair].kit.base === '#ee7f2b' ? '#d2661a' : '#2c3860') : k.base,
    );
  }
  wear();

  const crowd = makeCrowd();
  step = '화면';
  R.domElement.addEventListener('webglcontextrestored', () => setTimeout(crowd.bake, 0));

  // ---- 공과 표시 ----
  const orb = new T.Mesh(
      new T.SphereGeometry(0.21, 32, 22),
      new T.ShaderMaterial({
        uniforms: { sun: Player.LIGHT.sun, c1: { value: C1 }, c2: { value: C2 } },
        extensions: { derivatives: true },
        vertexShader:
          'varying vec3 N,E,O;void main(){O=position;N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);E=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `uniform vec3 sun,c1,c2;varying vec3 N,E,O;
    void main(){vec3 o=normalize(O),a=abs(o),q;float k; // 여섯 면에 세 줄씩 열여덟 조각, 노랑과 파랑이 소용돌이친다
    if(a.x>a.y&&a.x>a.z){q=vec3(o.y,o.z,o.x);k=0.;}else if(a.y>a.z){q=vec3(o.z,o.x,o.y);k=1.;}else{q=vec3(o.x,o.y,o.z);k=2.;}
    vec2 u=atan(q.xy/abs(q.z))*1.27324;float x=u.x+.20*sin(u.y*2.4)*(1.-u.x*u.x),s=x*1.5+1.5,i=floor(clamp(s,0.,2.99)),e=min(min(1.-abs(u.x),1.-abs(u.y)),min(abs(x-.3333),abs(x+.3333))),w=max(fwidth(u.x)+fwidth(u.y),.002);if(w>.3)w=.02;
    vec3 c=mix(c1,c2,step(.5,mod(i+step(0.,q.z),2.)));
    vec2 h=fract(u*13.+vec2(0.,.5*mod(floor(u.x*13.),2.)))-.5;c*=1.-.10*smoothstep(.30,.10,length(h))*smoothstep(.16,.05,w); // 오돌토돌한 겉면
    c=mix(c*.32,c,smoothstep(.012,.012+w*1.4,e));
    vec3 n=normalize(N);float d=dot(n,sun),l=smoothstep(-.12,.05,d);c=c*mix(vec3(.62,.58,.72),vec3(1.12),l);vec3 v=normalize(E);c+=pow(1.-max(dot(n,v),0.),3.)*.35+pow(max(dot(n,normalize(v+sun)),0.),40.)*.35;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`,
      }),
    ),
    rim = new T.Mesh(new T.SphereGeometry(0.232, 24, 16), new T.MeshBasicMaterial({ color: '#2a1712', side: T.BackSide })),
    orbS = blob(0.75);
  orb.castShadow = true;
  scene.add(orb, rim);
  const rmat = (c, o = 1) =>
      new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }),
    ring = (a, b, c, o, y) => {
      const m = new T.Mesh(new T.RingGeometry(a, b, 56), rmat(c, o));
      m.rotation.x = -PI / 2;
      m.position.y = y;
      m.visible = false;
      m.renderOrder = 2;
      scene.add(m);
      return m;
    };
  const goal = ring(0.5, 0.6, '#ffffff', 1, 0.06),
    shrink = ring(0.87, 1, '#ffd21f', 1, 0.065),
    core = ring(0, 0.5, '#ffd21f', 0.35, 0.055),
    mark = ring(0.16, 0.26, '#e0382b', 0.95, 0.05),
    mine = ring(0.38, 0.45, '#ffd21f', 1, 0.045);
  const tgt = ring(0.93, 1, '#ffd21f', 1, 0.058),
    tgd = ring(0, 0.93, '#ffd21f', 0.3, 0.054); // 연습 과녁
  const aimR = ring(0.42, 0.52, '#ffffff', 0.95, 0.06),
    aimD = ring(0, 0.13, '#ffffff', 0.95, 0.06),
    dent = flat(
      1,
      1,
      new T.MeshBasicMaterial({
        map: Player.canvas(256, 256, (g) => {
          g.translate(128, 128);
          const r = g.createRadialGradient(0, 0, 8, 0, 0, 120);
          r.addColorStop(0, 'rgba(60,22,6,.75)');
          r.addColorStop(0.45, 'rgba(60,22,6,.3)');
          r.addColorStop(1, 'rgba(60,22,6,0)');
          g.fillStyle = r;
          g.beginPath();
          for (let i = 0; i < 36; i++) {
            const a = (i / 36) * PI * 2,
              q = i % 2 ? 44 : 74 + ((i * 53) % 50);
            g.lineTo(cos(a) * q, sin(a) * q);
          }
          g.fill();
        }),
        transparent: true,
        depthWrite: false,
      }),
      0,
      0,
      0.046,
    );
  dent.visible = false;
  dent.life = 0;
  const arrow = new T.Mesh(new T.ConeGeometry(0.13, 0.2, 4), new T.MeshBasicMaterial({ color: '#ffd21f' }));
  arrow.rotation.x = PI;
  scene.add(arrow);
  const RED = '#ff2316',
    YEL = '#ffd21f',
    glow = (g) => (g === 3 ? (calm || (clock * 1000) % 140 < 95 ? RED : '#ffab9c') : YEL),
    pop = ring(0.84, 1, '#ffffff', 1, 0.07);
  pop.life = 0; // 고리는 노랑, 딱 누를 때만 빨강으로 깜빡인다
  const TR = 22,
    tg = new T.BufferGeometry(),
    tpv = new Float32Array(TR * 6),
    tc = new Float32Array(TR * 8);
  {
    const ix = [];
    for (let i = 0; i < TR - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    for (let i = 0; i < TR; i++) {
      const k = 1 - i / (TR - 1);
      for (const o of [0, 4]) tc.set([1, 0.3 + 0.55 * k, 0.04 + 0.2 * k, k * k * 0.8], i * 8 + o);
    }
    tg.setAttribute('position', new T.BufferAttribute(tpv, 3));
    tg.setAttribute('color', new T.BufferAttribute(tc, 4));
    tg.setIndex(ix);
  }
  const trail = new T.Mesh(
    tg,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.NormalBlending,
    }),
  );
  trail.frustumCulled = false;
  scene.add(trail);
  const past = [];
  let hot = 0;

  // ---- 타격 효과 ---- 알갱이, 번쩍임, 효과음 글자, 집중선
  const NB = 170,
    bits = Array.from({ length: NB }, () => ({ life: 0, p: new T.Vector3(), v: new T.Vector3(), r: 0, s: 1 })),
    bm = new T.InstancedMesh(new T.PlaneGeometry(0.085, 0.085), new T.MeshBasicMaterial({ side: T.DoubleSide }), NB),
    col = new T.Color(),
    o3 = new T.Object3D();
  bm.frustumCulled = false;
  for (let i = 0; i < NB; i++) bm.setColorAt(i, col);
  scene.add(bm);
  const burst = (x, y, z, n, colors, pow = 3, s = 1) => {
    if (calm) n >>= 2;
    for (let i = 0; i < NB && n > 0; i++) {
      const b = bits[i];
      if (b.life > 0) continue;
      n--;
      b.life = 0.5 + Math.random() * 0.9;
      b.s = s * (0.5 + Math.random());
      b.p.set(x, y, z);
      b.v.set((Math.random() - 0.5) * pow, (Math.random() - 0.15) * pow, (Math.random() - 0.5) * pow);
      b.r = Math.random() * 6;
      bm.setColorAt(i, col.set(colors[(Math.random() * colors.length) | 0]));
      bm.instanceColor.needsUpdate = true;
    }
  };
  const sprite = (tex, add) => {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: add ? T.AdditiveBlending : T.NormalBlending,
      }),
    );
    s.visible = false;
    s.life = 0;
    s.renderOrder = 5;
    scene.add(s);
    return s;
  };
  const star = Player.canvas(256, 256, (g) => {
      g.translate(128, 128);
      const r = g.createRadialGradient(0, 0, 4, 0, 0, 126);
      r.addColorStop(0, '#fff');
      r.addColorStop(0.35, 'rgba(255,226,120,.95)');
      r.addColorStop(1, 'rgba(255,120,20,0)');
      g.fillStyle = r;
      g.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * PI * 2,
          q = i % 2 ? 34 : 80 + ((i * 37) % 46);
        g.lineTo(cos(a) * q, sin(a) * q);
      }
      g.fill();
    }),
    wave = Player.canvas(256, 256, (g) => {
      g.strokeStyle = '#fff';
      g.lineWidth = 11;
      g.beginPath();
      g.arc(128, 128, 116, 0, 7);
      g.stroke();
    });
  // 점들이 모일 자리(aim0)와, 다 모였을 때 하나로 커지는 조준(aim1)
  const aim0 = Player.canvas(256, 256, (g) => {
      g.strokeStyle = '#fff';
      g.lineWidth = 9;
      g.setLineDash([26, 18]);
      g.beginPath();
      g.arc(128, 128, 100, 0, 7);
      g.stroke();
    }),
    aim1 = Player.canvas(256, 256, (g) => {
      for (const [c, w] of [
        ['#2a120c', 32],
        ['#fff', 20],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(128, 128, 88, 0, 7);
        for (let i = 0; i < 4; i++) {
          const x = cos((i * PI) / 2),
            y = sin((i * PI) / 2);
          g.moveTo(128 + x * 72, 128 + y * 72);
          g.lineTo(128 + x * 108, 128 + y * 108);
        }
        g.stroke();
      }
    });
  const dot = Player.canvas(64, 64, (g) => {
      g.beginPath();
      g.arc(32, 32, 24, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.lineWidth = 7;
      g.strokeStyle = '#2a120c';
      g.stroke();
    }),
    beads = [0, 1, 2].map(() => sprite(dot));
  // 블로킹 수 싸움: 손 위에 뜨는 세 화살표(왼쪽, 가운데, 오른쪽)와, 쉬움에서 상대가 몸 돌린 쪽을 알려 주는 화살표
  const point = (c, a) =>
      Player.canvas(128, 128, (g) => {
        g.translate(64, 64);
        g.rotate(a);
        g.beginPath();
        for (const [x, y] of [
          [0, -50],
          [46, 2],
          [19, 2],
          [19, 46],
          [-19, 46],
          [-19, 2],
          [-46, 2],
        ])
          g.lineTo(x, y);
        g.closePath();
        g.lineJoin = 'round';
        g.lineWidth = 12;
        g.strokeStyle = '#2a120c';
        g.stroke();
        g.fillStyle = c;
        g.fill();
      }),
    guards = [-1, 0, 1].map((k) => sprite(point('#ffffff', (k * PI) / 2))),
    tells = [-1, 0, 1].map((k) => sprite(point('#ff8a3c', k ? (k * PI) / 2 : PI)));
  const SKY = '#4fe0ff',
    gapR = ring(1.12, 1.26, SKY, 1, 0.062),
    gapD = ring(0, 1.12, SKY, 0.3, 0.056); // 스파이크로 떴을 때 보이는 상대 코트의 빈 곳
  gapR.material.depthTest = gapD.material.depthTest = false; // 네트에 가리지 않게
  const gapA = sprite(point('#ffffff', PI));
  let gapOn = null;
  let beat = 0,
    air0 = false,
    aimT = 0,
    glit = 0,
    flame = 0;
  const tz = sprite(aim0),
    tim = sprite(aim1),
    dots = [0, 1, 2, 3].map(() => sprite(dot)),
    ax = new T.Vector3(),
    ay = new T.Vector3(),
    flash = sprite(star, true),
    shock = sprite(wave, true),
    SIGNAL = ['나이스!', '미안!', '괜찮아!', '파이팅!'], // 친구에게 보낼 수 있는 말은 이것뿐이다
    WORD = {};
  for (const [k, s, c] of [
    ['spike', '팡!', '#ffd21f'],
    ['big', '콰앙!', '#ff5a2b'],
    ['block', '턱!', '#7fd0ff'],
    ['recv', '퉁', '#ffffff'],
    ['dive', '촤악!', '#ffffff'],
    ['serve', '펑!', '#ffd21f'],
    ['j3', '딱!', '#ff3a24'],
    ['jt', '톡!', '#ff3a24'],
    ['fire', '불꽃 스파이크!', '#ff7a1a'],
    ['j2', '좋아!', '#ffffff'],
    ['j1', '빨라요', '#ffffff'],
    ['j1l', '늦어요', '#ffffff'],
    ['j0', '너무 빨라요', '#ffffff'],
    ['mine', '나 줘!', '#ffd21f'],
    ['slam', '쾅!!', '#ff3a24'],
    ['pop', '놓쳤다!', '#ffd21f'],
    ['pair', '같이!', '#ffd21f'],
    ['pal', '친구', '#8fe3ff'],
    ...SIGNAL.map((s, i) => ['sg' + i, s, '#ffffff']),
  ]) {
    const w = (WORD[k] = sprite(
      Player.canvas(384, 256, (g) => {
        g.translate(192, 128);
        g.rotate(-0.13);
        g.font = '130px "Do Hyeon",sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.strokeStyle = '#2a120c';
        g.lineWidth = 26;
        g.strokeText(s, 0, 6, 340);
        g.fillStyle = c;
        g.fillText(s, 0, 6, 340);
      }),
    ));
    w.dur = 0.55;
  }
  const pow = (x, y, z, s, word) => {
    for (const [o, d] of [
      [flash, word === 'big' ? 0.07 : 0.13], // 섬광이 짧아야 납작해진 공이 보인다
      [shock, 0.24],
    ]) {
      o.life = o.dur = d;
      o.k = o === shock ? min(1.5, s * 0.6) : s; // 고리와 글자가 선수를 가리지 않게
      o.position.set(x, y, z);
    }
    if (word) {
      const w = WORD[word];
      if (word === 'big' || word === 'spike') WORD.j3.life = WORD.j2.life = 0; // 글자가 겹치지 않게
      w.life = w.dur;
      w.k = word === 'recv' ? 0.75 : word === 'dive' ? 0.6 : word === 'big' || word === 'slam' ? 1.25 : 1;
      w.position.set(x + (x > 0 ? -1 : 1) * (word === 'big' ? 1.7 : 0.9), y + (word === 'dive' ? 0.95 : 0.55), z);
    }
  };
  const fx = $('fx'),
    fg = fx.getContext('2d');
  let rush = 0,
    rushed = false,
    white = 0,
    punch = 0,
    squash = 0,
    smack = false, // 스파이크에 맞아 공이 납작해졌다가 튀어 나간다
    mine0 = false, // 내가 때린 스파이크가 아직 아무 데도 닿지 않았다
    nice = false,
    again = false,
    roll = 0;
  const kick = new T.Vector3();
  const rv = new T.Vector3();
  function lines(dt) {
    white -= dt;
    if (rush <= 0 && white <= 0) {
      if (rushed) {
        fg.clearRect(0, 0, fx.width, fx.height);
        rushed = false;
      }
      return;
    }
    rush -= dt;
    rushed = true;
    const w = (fx.width = vw >> 1),
      h = (fx.height = vh >> 1);
    if (white > 0) {
      fg.fillStyle = `rgba(255,250,225,${min(0.5, white * 7)})`;
      fg.fillRect(0, 0, w, h);
    }
    if (rush <= 0) return;
    rv.copy(orb.position).project(cam);
    const x = ((rv.x + 1) / 2) * w,
      y = ((1 - rv.y) / 2) * h,
      far = hypot(w, h);
    fg.fillStyle = `rgba(255,255,255,${min(0.75, rush * 4)})`;
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * PI * 2,
        r = far * (0.3 + Math.random() * 0.25),
        d = 0.004 + Math.random() * 0.012;
      fg.beginPath();
      fg.moveTo(x + cos(a) * r, y + sin(a) * r);
      fg.lineTo(x + cos(a - d) * far * 1.2, y + sin(a - d) * far * 1.2);
      fg.lineTo(x + cos(a + d) * far * 1.2, y + sin(a + d) * far * 1.2);
      fg.fill();
    }
  }

  let happy = false,
    tense = 0,
    m = null,
    playing = false,
    paused = false,
    demo = true,
    shake = 0,
    freeze = 0,
    slow = 0,
    intro = 0,
    star0 = null,
    umpT = 0,
    umpC = '', // 심판 판정: in, out, 또는 없음
    umpS = 0;

  // ---- 조작 ----
  const keys = {},
    pad = { x: 0, z: 0, hit: false, tip: false };
  let touch = matchMedia('(pointer:coarse)').matches;
  const any = (...a) => a.some((k) => keys[k]),
    latch = { hit: 0, tip: 0 };
  const KEY = { Space: 'hit', KeyJ: 'hit', KeyK: 'hit', KeyX: 'hit', KeyL: 'tip', KeyC: 'tip' };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') {
      if (!$('how').hidden) return closeHow();
      if (lesson) return openSchool();
      if (!$('school').hidden) return home();
      if (playing) pause($('menu').hidden);
      return;
    }
    if (!playing || paused) return;
    if (intro > 0.4) intro = 0.4;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (touch) setTouch(false);
    if (!e.repeat && KEY[e.code]) latch[KEY[e.code]] = 1;
    keys[e.code] = true;
  });
  addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
  });
  // 가로 화면: 되는 기기에서는 전체 화면으로 돌리고, 안 되는 기기(아이폰 등)에서는 그림을 직접 돌려 그린다
  let turned = false,
    wantTurn = false,
    asked = false;
  const flatXY = (x, y) => (turned ? [y, innerWidth - x] : [x, y]);
  const turnUI = () => {
    const up = innerWidth < innerHeight,
      t = up && !turned;
    for (const i of ['turnBar', 'turnBtn']) show(i, touch && t);
    show('mTurn', touch && up);
    $('mTurn').textContent = turned ? '세로로 하기' : '가로로 하기';
  };
  async function turn(v) {
    show('ask', false);
    if (v) {
      try {
        const d = document.documentElement;
        if (!document.fullscreenElement && d.requestFullscreen) await d.requestFullscreen();
        await screen.orientation.lock('landscape');
      } catch {}
      setTimeout(
        () => {
          wantTurn = true;
        },
        innerWidth < innerHeight ? 250 : 0,
      );
    } else {
      wantTurn = false;
      try {
        screen.orientation.unlock();
      } catch {}
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  }
  for (const i of ['askYes', 'turnBar', 'turnBtn']) $(i).onclick = () => turn(true);
  $('askNo').onclick = () => {
    show('ask', false);
    const f = after;
    after = null;
    if (f) f();
  };
  $('mTurn').onclick = () => turn(!turned);
  let after = null;
  const setTouch = (v) => {
    touch = v;
    document.body.classList.toggle('touch', v);
    show('touch', v && playing);
    turnUI();
  };
  setTouch(touch);
  addEventListener('pointerdown', (e) => {
    Sound.start();
    if (e.pointerType === 'touch' && !touch) setTouch(true);
  });
  {
    const z = $('zone'),
      st = $('stick'),
      nub = st.firstElementChild;
    let id = null,
      ox = 0,
      oy = 0;
    const mv = (e) => {
      const [X, Y] = flatXY(e.clientX, e.clientY);
      let x = (X - ox) / 48,
        y = (Y - oy) / 48;
      const m = Math.hypot(x, y);
      if (m > 1) {
        x /= m;
        y /= m;
      }
      {
        const q = hypot(x, y),
          g = q < 0.15 ? 0 : (q < 0.62 ? 0.5 : 1) / q;
        pad.x = x * g;
        pad.z = y * g;
      }
      nub.style.transform = `translate(${x * 38}px,${y * 38}px)`;
    };
    z.onpointerdown = (e) => {
      if (id !== null) return;
      id = e.pointerId;
      z.setPointerCapture(id);
      const r = st.getBoundingClientRect(),
        [cx, cy] = flatXY(r.left + r.width / 2, r.top + r.height / 2);
      [ox, oy] = flatXY(e.clientX, e.clientY);
      st.style.translate = `${ox - cx}px ${oy - cy}px`;
      mv(e);
    };
    z.onpointermove = (e) => {
      if (e.pointerId === id) mv(e);
    };
    z.onpointerup = z.onpointercancel = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      pad.x = pad.z = 0;
      nub.style.transform = st.style.translate = '';
    };
  }
  for (const [i, k] of [
    ['bHit', 'hit'],
    ['bTip', 'tip'],
  ]) {
    const b = $(i),
      off = () => {
        pad[k] = false;
        b.classList.remove('on');
      };
    b.onpointerdown = (e) => {
      e.preventDefault();
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
      if (navigator.vibrate) navigator.vibrate(8);
      pad[k] = true;
      latch[k] = 1;
      b.classList.add('on');
    };
    b.onpointerup = b.onpointercancel = b.onpointerleave = off;
    b.oncontextmenu = (e) => e.preventDefault();
  }
  function read() {
    const i = {
      x: (any('ArrowRight', 'KeyD') ? 1 : 0) - (any('ArrowLeft', 'KeyA') ? 1 : 0) + pad.x,
      z: (any('ArrowDown', 'KeyS') ? 1 : 0) - (any('ArrowUp', 'KeyW') ? 1 : 0) + pad.z,
    };
    if (any('ShiftLeft', 'ShiftRight')) {
      i.x *= 0.5;
      i.z *= 0.5;
    }
    for (const k of ['hit', 'tip']) {
      i[k] = !!latch[k] || pad[k] || Object.keys(KEY).some((c) => KEY[c] === k && keys[c]);
      latch[k] = 0;
    }
    return i;
  }

  // 서브 고르기: 누르면 바뀌고 다음 서브에도 남는다
  const svB = SERVES.map(([k, n, d]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<b>${n}</b><small>${d}</small>`;
    b.onpointerdown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      setServe(k);
    };
    b.onclick = () => setServe(k);
    $('serves').append(b);
    return b;
  });
  function setServe(k) {
    if (!SERVES.some((s) => s[0] === k)) k = 'float';
    if (m && m.players[0].serveType !== k) Sound.play('tap');
    store.set('serve', k);
    if (m) {
      m.players[0].serveType = k;
      if (mySv()) m.server.serveType = k;
    }
    svB.forEach((b, i) => b.setAttribute('aria-pressed', SERVES[i][0] === k));
  }
  addEventListener('keydown', (e) => {
    const i = /^(Digit|Numpad)[1-4]$/.test(e.code) ? +e.code.slice(-1) - 1 : -1;
    if (coach) return;
    if (i >= 0 && playing && !paused && m.phase === 'serve') {
      if (m.gauge < 0) setServe(SERVES[i][0]);
    } else if (i >= 0 && i < 3 && playing && !paused) m.setCall(m.players[0], CALLS[i][0]);
  });

  // 공격 고르기: 세터에게 공이 가는 동안 잠깐 나온다. 스틱을 새로 밀거나 눌러서 고른다
  let callT = 0;
  const clB = CALLS.map(([k, n]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = n;
    const f = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (m && playing) m.setCall(m.players[0], k);
    };
    b.onpointerdown = f;
    b.onclick = f;
    $('calls').append(b);
    return b;
  });
  let clNow = '';
  const mySv = () => m.phase === 'serve' && (net ? m.boss() === m.players[0] : m.serveTeam === 0); // 우리 팀 서브는 누구 차례든 내가 넣는다
  let callP = null,
    ulNow = '-';
  function extra() {
    const p = m.players[0],
      on = playing && intro <= 0 && !m.drill,
      c = on && !mySv(),
      w = p.wish || 'open';
    show('calls', c);
    document.body.classList.toggle('pick', playing && !$('serves').hidden);
    if (c && clNow !== w) {
      clNow = w;
      clB.forEach((b, i) => b.setAttribute('aria-pressed', CALLS[i][0] === clNow));
    }
    if (!on) return;
    const v = p.ult ? 1 : p.sp || 0,
      k = Math.round(v * 100);
    if (k !== ulNow) {
      ulNow = k;
      for (const i of ['score', 'bHit']) {
        $(i).style.setProperty('--p', k + '%');
        $(i).classList.toggle('full', !!p.ult);
      }
    }
  }

  // ---- 글자 ----
  const big = (s, cls = '') => {
    const e = $('big');
    e.className = '';
    e.textContent = s;
    void e.offsetWidth;
    e.className = 'on ' + cls + (playing && m.phase === 'rally' && !cls.includes('hold') ? ' mini' : ''); // 랠리 중에는 점수판 밑에 작게
  };
  let tipText = null;
  const tip = (s) => {
    if (s !== tipText) $('tip').textContent = tipText = s;
  };
  const HIT = (n) => (touch ? n : '스페이스');
  function hint() {
    if (coach) return coachHint();
    if (m.phase === 'serve')
      return !mySv()
        ? ''
        : m.gauge < 0
          ? m.phaseT < 0.7
            ? m.server.id
              ? `${name(m.server.id)} 서브!`
              : '내 서브!'
            : m.server.serveType === 'under'
              ? `서브 기술을 고르고 ${HIT('서브')}`
              : `기술을 고르고 ${HIT('서브')}: 공 띄우기`
          : m.go
            ? ''
            : m.back
              ? '괜찮아요, 다시 띄울게요'
              : `빨간 칸에서 ${HIT('서브')}!${m.drill || +store.get('games', 0) < 8 ? ' 스틱 앞뒤는 길이' : ''}`;
    if (m.phase !== 'rally') return '';
    const me = m.players[0];
    if (m.quickIn(me) !== null && !me.pre && m.quickIn(me) < 1) return `속공! 토스와 함께, 빨강일 때 ${HIT('스파이크')}!`;
    if (m.calling(me) && m.call === 'quick' && m.habit[0] > 0.68) return '상대가 속공을 읽었어요! 오픈을 섞어 보세요';
    if (callT > clock) return CALLS.find((q) => q[0] === (me.wish || 'open'))[2];
    const foe = m.plan && m.plan.team === 1 && m.plan.type === 'attack';
    const dk = m.drill && m.drill.k;
    if (dk === 'dump' && m.canDump(me)) return m.cue(0)?.armed ? '' : `빨강일 때 노란 ${touch ? '2단 공격' : 'L 키'}!`;
    if (me.guard && (dk || +store.get('reads', 0) < 8)) return '몸 도는 쪽으로 스틱!';
    if (foe && m.canBlock(me) && (dk || +store.get('reads', 0) < 5)) return `${HIT('블로킹')}!`;
    if (me.y > 0 && m.plan && m.plan.gap && +store.get('gaps', 0) < 5 && !m.cue(0)?.armed) return '하늘색 빈 곳으로 스틱!';
    if (me.y > 0 && m.cue(0) && m.cue(0).type === 'attack' && !m.cue(0).armed)
      return `점이 하나로 모이면 ${HIT(me.ult ? '필살기' : '스파이크')} 한 번 더!`;
    if (m.caller && m.cue(0) && m.cue(0).type === 'set') return `${nick(m.caller.id)}가 불러요! 그쪽으로 ${HIT('토스')}`;
    if (me.ult) return '다음 스파이크가 필살기!';
    if (!m.drill && +store.get('games', 0) >= 3) return '';
    const c = m.cue(0),
      pl = m.plan;
    if (c) {
      if (c.out) return '나갈 것 같아요. 그냥 두세요!';
      return c.armed
        ? ''
        : c.type === 'recv'
          ? `고리로 가서, 빨강일 때 ${HIT('리시브')}`
          : c.type === 'set'
            ? `토스! 하나, 둘, 빨강에 ${HIT('토스')}`
            : c.type === 'attack'
              ? m.players[0].y > 0
                ? `점이 하나로 모이면 ${HIT('스파이크')} 한 번 더!`
                : `빨강일 때 ${HIT('스파이크')}!`
              : `넘기기! 빨강일 때 ${HIT('넘기기')}`;
    }
    if (m.canTake(me)) return `${HIT('토스')}를 누르면 내가 토스!`;
    return pl && pl.team === 1 && pl.type === 'attack' ? `${HIT('블로킹')}!` : '';
  }
  let tTxt = '페인트',
    bTxt = '',
    bNow = null;
  function button(c) {
    const s = mySv()
        ? '서브'
        : c
          ? {
              recv: '리시브',
              set: '토스',
              attack: m.players[0].ult ? '필살기' : '스파이크',
              over: '넘기기',
            }[c.type]
          : m.players[0].guard || m.canBlock(m.players[0])
            ? '블로킹'
            : m.canTake(m.players[0])
              ? '토스'
              : '리시브',
      now = mySv() && !m.go && m.gauge >= BEST[0] && m.gauge <= BEST[1],
      B = $('bHit'),
      t = m.canDump(m.players[0]) ? '2단 공격' : '페인트';
    if (t !== tTxt) {
      $('bTip').textContent = tTxt = t;
      $('bTip').classList.toggle('dump', t !== '페인트');
    }
    if (s !== bTxt) {
      B.textContent = bTxt = s;
      B.classList.toggle('long', s.length > 3);
    }
    const lv = m.phase === 'serve' ? (now ? 'g3' : '') : (c && !c.out && !c.armed && LV[c.g]) || '';
    if (lv !== bNow) {
      bNow = lv;
      for (const k of ['g3']) {
        B.classList.toggle(k, k === lv);
      }
      if (lv === 'g3' && !(c && c.armed)) Sound.play('ready');
    }
    B.classList.toggle('now', s === '블로킹' && !m.players[0].guard);
  }
  const say = (k, p) => {
    for (const q of ['j0', 'j1', 'j1l', 'j2', 'j3', 'jt']) WORD[q].life = 0;
    const w = WORD[k];
    w.life = w.dur = /j3|jt/.test(k) ? 0.6 : 0.5;
    w.k = /j3|jt/.test(k) ? 1.05 : 0.8;
    w.position.set(p.x, p.y + 2.7, p.z);
  };
  const LV = { 3: 'g3' };
  const board = () => {
    for (const t of [0, 1]) {
      const b = $('s' + t),
        s = '' + m.score[t];
      if (b.textContent !== s) {
        b.textContent = s;
        b.classList.remove('up');
        void b.offsetWidth;
        b.classList.add('up');
      }
      $('sv' + t).className = t === m.serveTeam ? 'on' : '';
    }
    const n = m.target - 1,
      [a, b] = m.score,
      p =
        m.winner < 0 &&
        (a >= n && a > b ? '우리 매치 포인트' : b >= n && b > a ? '상대 매치 포인트' : a >= n && a === b ? '듀스' : '');
    show('match', !!p);
    if (playing && m.winner < 0) Music.play(p ? 'final' : 'match');
    if (p) $('match').textContent = p;
  };

  const BIG = 1.2; // 경기 중 선수는 1.2배로 크게 보인다
  const quake = [0, 1, 2].map(() => {
    const q = ring(0.8, 1, '#fff3d6', 1, 0.05);
    q.life = 0;
    return q;
  });
  let qi = 0;
  const leap = (p, k) => {
    const q = quake[qi++ % 3];
    q.life = 0.42;
    q.k = k;
    q.position.set(p.x, 0.05, p.z);
    burst(p.x, 0.08, p.z, (10 * k) | 0, ['#f3dcb8', '#ffffff'], 4.5 * k);
  }; // 뛰고 내릴 때 바닥에 퍼지는 충격파

  // ---- 경기 사건 ----
  const act = (id, a) => {
    dolls[id].act = a;
    dolls[id].t = 0;
  };
  const cut = CutIn(R, orb.material);
  let rescue = null; // 몸을 날려 공을 살려 낸 우리 선수. 잠깐 느리게, 가까이에서 보여 준다
  let glory = null; // 이번 랠리에서 우리가 마지막에 해낸 멋진 장면. 점수가 난 다음에 짤로 보여 준다
  // 동료 이름. name 은 '은별', call 은 받침이 있으면 '은별이'
  const name = (i) => (i === 1 && net && !net.vs ? '친구' : Player.NAMES[LOOKS[i].hair]),
    nick = (i) => name(i) + ((name(i).slice(-1).charCodeAt(0) - 0xac00) % 28 ? '이' : ''),
    who = (i) => (i > 0 && i < TEAM ? name(i) + ' ' : '');
  const callName = (e) =>
    e.direct ? '다이렉트 스파이크' : e.decoy ? '시간차' : { quick: e.far ? 'B속공' : 'A속공', back: '백어택' }[e.call];
  const ON = {
    full(e) {
      if (e.p >= TEAM) {
        Sound.play('ult');
        big('상대 필살기를 조심해요!');
        leap(m.players[e.p], 1.6);
        return;
      }
      if (e.p) return;
      Sound.play('full');
      Sound.play('ult');
      big('필살기 준비 완료!', 'sun');
      const p = m.players[0];
      leap(p, 1.6);
      burst(p.x, 1.2, p.z, 34, ['#ffd21f', '#ff7a1a', '#ffffff'], 6, 1.2);
      crowd.hype[0] = 1;
    },
    call(e) {
      if (e.p === 0) {
        callT = clock + 1.8;
        store.set('call', e.call);
        Sound.play('tap');
        if (navigator.vibrate) navigator.vibrate(10);
      }
    },
    feed(e) {
      hot = 0;
      past.length = 0;
      if (e.n > 1) Sound.play('tick');
      if (coach) return ((coach.w = 0), dots1());
      $('drN').textContent = `${NAME[m.drill.k]} ${e.n}/${m.drill.N}`;
      $('drS').textContent = m.drill.sum + '점';
    },
    drill(e) {
      if (coach) return graded(e);
      const g =
        e.v >= 9
          ? '완벽해요!'
          : e.v >= 7
            ? '좋아요!'
            : e.v >= 4
              ? '괜찮아요'
              : e.why === 'toss'
                ? '토스가 됐어요. 노란 버튼!'
                : !e.got
                  ? m.drill.k === 'block'
                    ? '막으러 안 갔어요'
                    : '공을 놓쳤어요'
                  : m.drill.k === 'block'
                    ? '반대쪽이었어요'
                    : e.why === 'out'
                      ? '아웃'
                      : '아쉬워요';
      big(`${g} ${e.v}점`, e.v >= 7 ? 'hold sun' : 'hold');
      $('drS').textContent = e.sum + '점';
      if (e.near) burst(orb.position.x, 0.4, orb.position.z, 30, ['#ffd21f', '#ffffff', '#ff7a59'], 5);
      if (e.v >= 7) {
        Sound.play('good');
        crowd.hype[0] = max(crowd.hype[0], 0.6);
        if (e.v >= 9) Sound.play('cheer');
      }
      if (!e.got) act(0, 'sad');
      else if (e.why !== 'ok') act(0, e.v < 4 ? 'sad' : 'fist'); // 리시브는 받은 자세 그대로 세터를 본다
      dolls[0].mood = e.v >= 7 ? 'joy' : e.v < 4 ? 'sad' : 'calm';
    },
    drillover() {
      if (coach) tried();
      else drillResult();
    },
    ready() {
      hot = 0;
      past.length = 0;
      star0 = null;
      if (demo || m.drill) return;
      Sound.play('whistle', 1);
      board();
      const f = max(...m.score) >= m.target - 1;
      if (f) {
        big(
          m.score[0] === m.score[1] ? '듀스!' : m.score[0] > m.score[1] ? '우리 매치 포인트!' : '상대 매치 포인트!',
          'hold sun',
        );
        Sound.play('heart');
      }
      if (m.drill) return;
      if (f || m.stats.rallies % 3 === 2) Sound.play('clap');
    },
    hit(e) {
      const me = e.p === 0 || (e.type === 'serve' && e.p < TEAM && (!net || net.vs || (e.p === 2 && net.room.host))),
        hard = e.type === 'spike' && !e.bad && e.q > 0.8,
        us = e.p < TEAM ? 0 : 1;
      act(
        e.p,
        e.dive
          ? 'dive'
          : e.serve === 'under'
            ? 'underHit'
            : { recv: 'bumpUp', set: 'setUp', over: 'bumpUp', spike: 'smash', serve: 'smash', tip: 'tip', block: 'block' }[
                e.type
              ],
      );
      dolls[e.p].mood = /spike|serve|block/.test(e.type) || e.dive ? 'grit' : 'calm';
      if (e.dive && !m.players[e.p].slide) {
        const q = m.players[e.p];
        dolls[e.p].lay = hypot(e.x - q.x, e.z - q.z) > 0.3 ? Math.atan2(e.x - q.x, e.z - q.z) : dolls[e.p].yaw;
      }
      squash = 1;
      smack = e.type === 'spike' && !e.bad && !calm;
      if (e.type !== 'spike' || !me) mine0 = false;
      else {
        mine0 = !e.bad;
        nice = hard;
      }
      glit = me && e.type === 'set' && e.q > 0.86 ? 1 : 0;
      if (e.type !== 'spike') flame = 0;
      if (navigator.vibrate && me && e.type === 'spike' && hard) navigator.vibrate([70, 25, 40]);
      hot = e.type === 'spike' && !e.bad ? 0.8 : e.type === 'serve' && e.q === 1 ? 0.9 : 0;
      past.length = 0;
      Sound.play(e.type === 'serve' ? (e.serve === 'under' ? 'recv' : 'spike') : e.type === 'over' ? 'recv' : e.type, e.q);
      if (navigator.vibrate && me && !hard) navigator.vibrate(e.type === 'spike' ? 30 : 14);
      if (e.type === 'spike' && !e.bad) {
        pow(e.x, e.y, e.z, hard ? 2.6 : 1.8, hard ? 'big' : 'spike');
        burst(e.x, e.y, e.z, hard ? 26 : 14, ['#ffffff', '#ffd21f', '#ff8a2b'], 7);
        if (e.fire) {
          flame = 1.1;
          Sound.play('fire');
          pow(e.x, e.y, e.z, 3.4, 'fire');
          burst(e.x, e.y, e.z, 40, ['#ff3a16', '#ff9a1f', '#ffd21f'], 8, 1.3);
        }
        dolls[e.p].uniforms.flash.value = 0.55;
        Music.dip();
        if (!calm) {
          shake = 0.1 + e.q * 0.16;
          freeze = me ? 0.06 + e.q * 0.11 : 0.05; // 잘 맞을수록 오래 멈춘다
          punch = me ? 0.1 + e.q * 0.1 : 0.08;
          if (me) roll = (m.ball.vx > 0 ? -1 : 1) * 0.035 * e.q;
          kick
            .set(m.ball.vx, m.ball.vy, m.ball.vz)
            .normalize()
            .multiplyScalar(me ? 0.55 : 0.3);
          if (hard) {
            rush = 0.28;
            if (me) {
              white = 0.07;
              slow = 0.2;
            }
          }
        }
        crowd.hype[us] = max(crowd.hype[us], 0.5);
      } else if (e.type === 'serve' && e.q === 1) {
        pow(e.x, e.y, e.z, 1.8, 'serve');
        if (me && !calm) rush = 0.2;
      } else if (e.type === 'recv') {
        const v = inV;
        pow(e.x, e.y, e.z, e.give ? 2.2 : v > 11 ? 1.5 : 0.8, e.give ? 'pop' : e.dive ? 'dive' : 'recv');
        if (v > 11) {
          Sound.play('heavy');
          dolls[e.p].push = us ? 0.34 : e.give ? 0.75 : 0.5;
          if (!calm) {
            shake = e.give ? 0.2 : 0.1;
            freeze = e.give ? 0.1 : 0.05;
            punch = 0.05;
          }
          burst(e.x, e.y, e.z, 10, ['#ffffff', '#ffd21f'], 4);
        }
        if (e.dive && !us && !e.bad && !calm && !net) {
          // 팀원이 앞을 막지 않는 쪽에서 본다
          const p = m.players[e.p],
            free = (k) => min(...m.mates(p).map((o) => hypot(o.x - p.x - k * 1.5, o.z - p.z - 2.4))) - (k * p.x > 0 ? 0.6 : 0);
          rescue = { p, t: 0.95, side: free(1) > free(-1) ? 1 : -1 };
        }
        if (e.dive) burst(e.x, 0.15, e.z, 14, ['#f3dcb8', '#ffffff'], 3);
      }
      if (e.type === 'block') {
        pow(e.x, e.y, e.z, 2.3, 'block');
        burst(e.x, e.y, e.z, 20, ['#ffffff', '#9fdcff'], 6);
        if (us) big(e.read ? '읽었다! 블로킹!' : e.both ? '둘이서 블로킹!' : who(e.p) + '블로킹!', e.read || e.both ? 'sun' : '');
        if (!calm) {
          shake = 0.22;
          freeze = 0.07;
        }
        crowd.hype[us] = 0.8;
      }
      if (e.type === 'serve') glory = null;
      if (!us && !m.drill) {
        // 경기 중에는 아무것도 띄우지 않고 기억만 한다
        if (hard)
          glory = e.shown // 필살기는 이미 크게 보여 줬다
            ? null
            : [e.ult ? 'thunder' : e.fire ? 'fire' : 'spike', e.p, e.ult ? SKILL[ULT.indexOf(e.ult)][0] + '!' : ''];
        else if (e.type === 'block') glory = ['block', e.p];
      }
      if (me && e.type === 'serve' && e.q === 1) {
        Sound.play('ding');
        say('j3', m.players[e.p]);
      }
      if (me && e.type === 'serve')
        big(
          e.q === 1
            ? ['짧은 ', '', '긴 '][e.len + 1] +
                { float: '플로터 서브!', jump: '스카이 서브!', drive: '드라이브 서브!', under: '언더핸드 서브!' }[e.serve]
            : `${e.q ? (e.q === 0.75 ? '좋은 서브!' : '약한 서브') : '네트!'} ${Math.min(99, Math.floor(e.sure * 100 + 1e-6))}%`,
          'sun',
        );
      else if (me && e.type !== 'block') {
        const g = e.dive
          ? e.from === 'serve'
            ? '다이빙 리시브!'
            : '다이빙 디그!'
          : e.bad
            ? '빗맞았어요'
            : e.q > 0.86 && e.type !== 'spike'
              ? { recv: '완벽한 리시브!', set: '찰떡 토스!', over: '완벽!', tip: e.dump ? '2단 공격!' : '페인트!' }[e.type]
              : '';
        if (e.type === 'set' && e.q > 0.86) crowd.hype[0] = max(crowd.hype[0], 0.55);
        if (e.gone) big('공이 넘어갔어요!');
        else if (e.gap) {
          big(e.type === 'tip' ? '빈 곳에 페인트!' : '빈 곳으로!', 'sun');
          store.set('gaps', min(9, +store.get('gaps', 0) + 1));
        } else if (g) big(g, e.q > 0.86 ? 'sun' : '');
        if (e.q > 0.86) {
          Sound.play('good');
          burst(e.x, e.y, e.z, 12, ['#ffd21f', '#ffffff'], 4);
        }
      }
      if (e.ult && !us) {
        flame = 1.2;
        Sound.play('fire');
        pow(e.x, e.y, e.z, 3.6);
        burst(e.x, e.y, e.z, 46, ['#ffd21f', '#ff7a1a', '#ffffff'], 8, 1.4);
        if (!calm) {
          shake = 0.3;
          freeze = 0.12;
          rush = 0.4;
        }
      }
      if (e.type === 'set' && e.to === 0 && !m.drill && playing) {
        const w = m.players[0].wish || 'open';
        if (e.call === 'back') big('백어택 토스!', 'sun');
        else if (w !== 'open' && e.low) big('리시브가 흔들려서 오픈!', '');
      } // 고른 대로 토스가 떴는지 알린다
      if (e.type === 'spike' && !e.bad && (callName(e) || e.p === 0))
        big(
          (us ? '상대 ' : who(e.p)) +
            (e.ult ? SKILL[ULT.indexOf(e.ult)][0].split(' ')[0] : callName(e) || '스파이크') +
            (e.off ? ' 박자가 어긋났어요' : e.p === 0 ? ` 시속 ${e.kmh}km!` : '!'),
          us ? '' : 'sun',
        ); // 달려오고 높이 때릴수록 빨라진다
      if (rec.on) rec.ev.push({ t: m.time, k: 'hit', e });
      if (!m.drill && [10, 15, 20, 30, 40, 50].includes(m.rally)) {
        Sound.play('rise');
        Sound.play('clap');
        crowd.hype[0] = crowd.hype[1] = 1;
      }
      if (tense > 0.45) Sound.play('heart');
      if (m.rally > 5 && !m.drill) {
        crowd.hype[0] = max(crowd.hype[0], 0.35);
        crowd.hype[1] = max(crowd.hype[1], 0.35);
      }
    },
    toss(e) {
      if (e.p < TEAM) Sound.play('set');
    },
    slide(e) {
      const p = m.players[e.p];
      Sound.play('slide');
      burst(p.x, 0.08, p.z, 12, ['#f3dcb8', '#ffffff'], 3);
      dolls[e.p].mood = 'grit';
    },
    mine(e) {
      callP = m.players[e.p];
      Sound.play('ready');
    },
    direct(e) {
      if (e.team) return;
      Sound.play('ready');
      if (m.drill) return;
      big(e.p ? `${name(e.p)}, 다이렉트!` : '다이렉트! 바로 때려요!', 'sun');
    },
    pair(e) {
      const p = m.players[e.p],
        w = WORD.pair;
      w.life = w.dur = 0.7;
      w.k = 0.9;
      w.position.set(p.x, p.y + 2.7, p.z);
    },
    fooled(e) {
      if (e.team === 0) {
        big('블로커를 속였어요!', 'sun');
        Sound.play('good');
      }
    },
    whiff(e) {
      if (e.p) return;
      Sound.play('swing');
      Sound.play('dull');
      big(e.quick ? '박자가 안 맞았어요!' : '헛쳤어요! 뜬 다음 한 번 더!');
      dolls[0].mood = 'sad';
    },
    miss(e) {
      if (e.p === 0) big(e.far ? '공이 멀었어요' : '놓쳤어요');
    },
    bend(e) {
      Sound.play('swing');
      shock.life = shock.dur = 0.25;
      shock.k = 1;
      shock.position.set(e.x, e.y, e.z);
    },
    early(e) {
      if (e.p !== 0) return;
      const p = m.players[0];
      Sound.play('dull');
      say('j0', p);
    },
    guard(e) {
      if (e.p) return;
      Sound.play('tick');
      store.set('reads', min(9, +store.get('reads', 0) + 1));
      if (navigator.vibrate) navigator.vibrate(9);
    },
    misread(e) {
      if (e.p) return;
      big(e.fake ? '속임수였어요!' : '반대쪽이었어요');
    },
    take(e) {
      if (e.p) return;
      Sound.play('tick');
      if (navigator.vibrate) navigator.vibrate(9);
    },
    press(e) {
      // 누른 바로 그 순간 알려 준다
      if (e.p !== 0) return;
      if (coach) coach.w = e.g < 3 ? e.w : 0;
      const p = m.players[0],
        c = m.cue(0),
        air = e.air;
      const toss = e.type === 'set';
      Sound.play(e.g === 3 ? (toss ? 'toss' : 'ding') : e.g === 2 ? 'tick' : 'dull');
      say(e.g === 3 && toss ? 'jt' : e.g > 1 ? 'j' + e.g : e.w < 0 ? 'j1l' : 'j1', p);
      if (e.g === 3 && e.n >= 2 && e.type !== 'attack') big(e.n >= 3 ? '불꽃 준비 완료!' : `${e.n}번 연속 딱!`, 'sun');
      if (navigator.vibrate) navigator.vibrate(e.g === 3 ? 22 : 9);
      if (c && !air) {
        pop.life = 0.32;
        pop.position.set(c.x, 0.07, c.z);
        pop.material.color.set(e.g === 3 ? RED : '#ffffff');
      }
      if (e.g === 3)
        burst(air ? orb.position.x : p.x, air ? orb.position.y : 0.2, air ? orb.position.z : p.z, 9, [RED, '#ffffff'], 3, 0.8);
      if (air) {
        shock.life = shock.dur = 0.22;
        shock.k = 0.9;
        shock.position.copy(orb.position);
      }
    },
    net(e) {
      if (rec.on) rec.ev.push({ t: m.time, k: 'net', e });
      Sound.play('net');
      netU.hit.value.set(e.x, 0, 0.35);
    },
    floor(e) {
      if (rec.on) rec.ev.push({ t: m.time, k: 'floor', e });
      const slam = mine0 && !e.out && e.z < 0 && e.v > 8;
      mine0 = false;
      burst(e.x, 0.1, e.z, slam ? 34 : 16, ['#f3dcb8', '#ffffff'], slam ? 6 : 3.4);
      if (slam) {
        Sound.play('slam');
        if (navigator.vibrate) navigator.vibrate(60);
        if (!calm) {
          shake = 0.3;
          freeze = 0.09;
          rush = 0.22;
        }
      }
      if (e.v > 11 || slam) {
        pow(e.x, 0.2, e.z, slam ? 3 : 1.7, slam && 'slam');
        dent.position.set(e.x, 0.046, e.z);
        dent.rotation.z = Math.random() * 6;
        dent.life = 1.6;
        if (!calm) shake = max(shake, 0.13);
      }
      Sound.play('floor', e.v);
    },
    jump(e) {
      Sound.play('squeak');
      if (m.phase === 'rally') leap(m.players[e.p], 1);
      if (e.p < TEAM) Sound.play('swing');
      const p = m.players[e.p];
      burst(p.x, 0.06, p.z, 5, ['#f3dcb8'], 1.6, 0.7);
    },
    land(e) {
      dolls[e.p].land = 0.16;
      const p = m.players[e.p];
      if (m.phase === 'rally') {
        leap(p, 0.8);
        if (e.p === 0 && !calm) shake = max(shake, 0.08);
      }
      burst(p.x, 0.06, p.z, 6, ['#f3dcb8'], 2, 0.7);
    },
    point(e) {
      rec.end = m.time;
      for (const p of m.players) {
        act(p.id, p.team === e.team ? (p.id === e.p || e.p < 0 ? 'cheer' : 'fist') : p.id % 2 ? 'knees' : 'sad');
        dolls[p.id].mood = p.team === e.team ? 'joy' : 'sad';
      }
      board();
      const us = e.team === 0,
        me = e.p === 0;
      star0 = us ? m.players[e.p >= 0 && e.p < TEAM ? e.p : 0] : null;
      again = me && e.how === 'spike' && nice && !e.over && !calm && !m.drill && !net; // 딱 맞은 스파이크로 점수를 내면 한 번 더 보여 준다
      umpT = 1.9;
      umpS = e.team;
      const s = {
        spike: us ? (me ? '내 스파이크 득점!' : who(e.p) + '스파이크 득점!') : '상대 스파이크',
        tip: us ? who(e.p) + '페인트 득점!' : '상대 페인트 득점',
        block: us ? who(e.p) + '블로킹 득점!' : '상대 블로킹 득점',
        ace: us ? who(e.p) + '서브 에이스!' : '상대 서브 에이스',
        fault: us ? '상대 서브 실수' : '서브 실수',
        out: us ? '아웃! 우리 점수' : '아웃',
        in: us ? '우리 점수!' : '상대 점수',
      }[e.how];
      umpC = { out: 'out', fault: '' }[e.how] ?? (e.why === 'out' ? '' : 'in');
      // 점수 하나에 장면 하나: 멋진 장면이 있으면 그것만, 없으면 심판 판정만
      const best = !us || again ? null : e.how === 'ace' ? ['ace', e.p >= 0 && e.p < TEAM ? e.p : 0] : glory;
      if (best) cut.play(best[0], LOOKS[best[1]], KIT[my.kit], best[2]);
      else cut.play(us ? 'us' : 'foe', null, null, '', umpC);
      glory = null;
      big(s, us ? 'hold sun' : 'hold');
      crowd.hype[e.team] = 1;
      crowd.hype[1 - e.team] = 0;
      Sound.play('whistle', e.over ? 3 : 1);
      Sound.play(us ? 'cheer' : 'aww');
      if (us) for (const x of [-3, 3]) burst(x, 4, 3, 40, ['#ffd21f', '#00b377', '#ffffff', '#ff7a59', '#6fa8ff'], 7);
      if (e.over || m.rally > 9) slow = calm ? 0 : 0.5;
    },
    over(e) {
      const end = () => (net ? netResult(e.team === 0) : result(e.team === 0));
      if (net) return end();
      if (!calm && rec.f.length > 20) replay(end);
      else end();
    },
  };

  // ---- 진행 ----
  const opt = {
    level: LEVEL[store.get('level', 'easy')] ? store.get('level', 'easy') : 'easy',
    target: +store.get('target', 7) || 7,
  };
  const row = (id, list, now, f) => {
    const all = list.map(([v, t, c]) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (c) {
        b.style.setProperty('--c', c[0]);
        b.style.setProperty('--d', c[1] || c[0]);
        b.className = 'dot';
        b.setAttribute('aria-label', t);
      } else b.textContent = t;
      b.setAttribute('aria-pressed', now === v);
      b.onclick = () => {
        Sound.start();
        Sound.play('tap');
        for (const o of all) o.setAttribute('aria-pressed', o === b);
        f(v);
      };
      $(id).append(b);
      return b;
    });
  };
  let lesson = '',
    drillK = '',
    coach = null;
  const best = (k) => +store.get('best.' + k, 0) || 0,
    drB = Object.keys(NAME).map((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.onclick = () => {
        Sound.start();
        Sound.play('tap');
        begin(k);
      };
      $('pDrill').append(b);
      return [k, b];
    }),
    bests = () =>
      drB.forEach(([k, b]) => {
        b.innerHTML = `<b>${NAME[k]}</b><small>${best(k) ? '최고 ' + best(k) + '점' : '100점 만점'}</small>`;
      });
  bests();
  // ---- 배구 교실 ---- 보기, 해 보기, 퀴즈, 수업. lesson 이 있으면 보기와 퀴즈와 수업 화면이다
  let step1 = 0, // 0 보기, 2 퀴즈, 3 수업
    page = 0,
    pageT = 0,
    right = null, // 두 선수 가운데 답인 쪽. 0 왼쪽, 1 오른쪽
    spin = 0;
  const { CH, ORDER, MORE } = School,
    got = () => store.get('school', '').split(','),
    isGot = (k) => got().includes(k),
    li = (t) => {
      const e = document.createElement('li');
      e.textContent = t;
      return e;
    };
  // 지금 배운 것 다음부터 찾고, 없으면 앞에서 빠뜨린 것을 찾는다
  const nextOf = () => {
    const i = ORDER.indexOf(lesson) + 1;
    return [...ORDER.slice(i), ...ORDER.slice(0, i)].find((k) => !isGot(k));
  };
  function openSchool() {
    if (lesson || playing) home();
    lesson = '';
    const g = ORDER.filter(isGot).length,
      next = ORDER.find((k) => !isGot(k));
    $('scP').textContent = !g
      ? '여섯 가지를 배우면 체육 시간 준비 끝!'
      : next
        ? `도장 ${g}개를 모았어요. 다음은 ${CH[next].name}!`
        : '체육 시간 준비 끝! 수업 전에 한 번 더 읽어 봐요.';
    const card = (k, i) => {
      const b = document.createElement('button'),
        n = document.createElement('i'),
        t = document.createElement('b'),
        s = document.createElement('small');
      b.type = 'button';
      b.className = (isGot(k) ? 'got' : '') + (k === next ? ' next' : '');
      n.textContent = isGot(k) ? '✓' : i + 1 || '+';
      t.textContent = CH[k].name;
      s.textContent = CH[k].key;
      b.append(n, t, s);
      if (isGot(k)) b.setAttribute('aria-label', `${CH[k].name}, 배웠어요. ${CH[k].key}`);
      b.onclick = () => {
        Sound.start();
        Sound.play('tap');
        openLesson(k, 0);
      };
      return b;
    };
    $('scL').replaceChildren(...ORDER.map(card));
    $('scM').replaceChildren(...MORE.map((k) => card(k, NaN)));
    show('title', false);
    show('school', true);
  }
  const quizzes = (k) => [CH[k].pic && 'pic', 'quiz', CH[k].quiz2 && 'quiz2', CH[k].quiz3 && 'quiz3'].filter(Boolean);
  function openLesson(k, st) {
    lesson = k;
    step1 = st;
    page = 0;
    show('title', false);
    show('school', false);
    show('lesson', true);
    snap = true;
    turnPage();
  }
  function turnPage() {
    const c = CH[lesson];
    pageT = spin = 0;
    right = null;
    $('lT').firstElementChild.textContent = c.name;
    [...$('lT').querySelectorAll('li')].forEach((e, i) => (e.className = i === step1 ? 'on' : i < step1 ? 'did' : ''));
    $('lH').replaceChildren();
    $('lO').replaceChildren();
    $('lW').className = '';
    show('lGo', true);
    show('lNo', true);
    if (!step1) {
      $('lW').textContent = page ? c.see[page - 1][1] : c.what;
      $('lH').className = 'dots';
      $('lH').replaceChildren(...[c.what, ...c.see].map((_, i) => Object.assign(li(''), { className: i === page ? 'on' : '' })));
      $('lGo').textContent = page < c.see.length ? '다음' : '해 보기!';
      $('lNo').textContent = page ? '이전' : '배구 교실로';
    } else if (step1 === 2) {
      const kind = quizzes(lesson)[page],
        [ask, a, why] = kind === 'pic' ? [c.pic[0], ['왼쪽', '오른쪽'], ''] : c[kind];
      if (kind === 'pic') right = Math.random() < 0.5 ? 0 : 1;
      const list = a.map((t, i) => [t, right === null ? !i : i === right]);
      if (right === null) list.sort(() => Math.random() - 0.5);
      $('lW').textContent = ask;
      $('lO').className = kind === 'pic' ? 'two' : '';
      $('lO').replaceChildren(
        ...list.map(([t, ok]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'sub';
          b.textContent = t;
          b.onclick = () => {
            if (!ok) {
              Sound.play('dull');
              b.classList.add('no');
              b.disabled = true;
              $('lW').textContent = '다시 골라 봐요! ' + ask;
              return;
            }
            Sound.play('good');
            b.classList.add('yes');
            for (const o of $('lO').children) o.disabled = true;
            $('lW').textContent = '맞아요! ' + (why || c.key);
            $('lW').className = 'yes';
            dolls[0].mood = 'joy';
            show('lGo', true);
            $('lGo').textContent = page < quizzes(lesson).length - 1 ? '다음 문제' : '다음';
            $('lGo').focus();
          };
          return b;
        }),
      );
      show('lGo', false);
      show('lNo', false);
    } else {
      // 배운 것을 체육 시간으로 가져간다
      const was = isGot(lesson);
      if (!was) store.set('school', [...got().filter(Boolean), lesson].join());
      const next = nextOf();
      $('lW').textContent = '체육 시간에는';
      $('lH').className = 'real';
      $('lH').replaceChildren(...[c.key, ...c.real].map(li));
      $('lGo').textContent = next ? `다음: ${CH[next].name}` : '배구 교실로';
      $('lNo').textContent = '100점 연습하기';
      show('lNo', lesson !== 'flow');
      if (!was) {
        Sound.play(next ? 'good' : 'win');
        Sound.play('cheer');
        crowd.hype[0] = 1;
        burst(0, 1.6, 5.4, next ? 40 : 90, ['#ffd21f', '#ffffff', '#ff7a59', '#6fa8ff'], 6, 1.3);
      }
    }
    if (!$('lGo').hidden) $('lGo').focus();
  }
  $('lGo').onclick = () => {
    Sound.start();
    Sound.play('tap');
    if (!step1) {
      if (page++ < CH[lesson].see.length) turnPage();
      else begin(lesson, true);
    } else if (step1 === 2) {
      if (++page < quizzes(lesson).length) turnPage();
      else openLesson(lesson, 3);
    } else {
      const next = nextOf();
      if (next) openLesson(next, 0);
      else openSchool();
    }
  };
  $('lNo').onclick = () => {
    Sound.play('tap');
    if (step1 === 3) begin(lesson);
    else if (page) {
      page--;
      turnPage();
    } else openSchool();
  };
  // 해 보기가 끝나면 퀴즈로 간다
  function tried() {
    const k = drillK;
    home();
    openLesson(k, 2);
  }
  $('skip').onclick = () => coach && tried();
  const dots1 = () => {
    $('drN').textContent = CH[coach.k].name;
    $('drS').innerHTML = coach.plan.map((_, i) => (i < coach.at ? '●' : '○')).join('');
    $('drS').setAttribute('aria-label', `${coach.plan.length}번 가운데 ${coach.at}번 됐어요`);
  };
  const LVN = ['천천히! 공이 멈춰서 기다려요', '이번에는 느린 공!', '이제 진짜 빠르기!'];
  // 해 보기에서 공 하나가 끝났을 때
  function graded(e) {
    const c = CH[coach.k],
      lv = coach.lv;
    coach.result(e.ok);
    m.drill.hard = coach.lv > 1 ? 0.35 : 0;
    dots1();
    const why =
      coach.k === 'block'
        ? e.got
          ? '반대쪽이었어요. 몸이 도는 쪽!'
          : '블로킹을 눌러야 막으러 가요'
        : e.net
          ? e.got
            ? '네트에 걸렸어요. 빨강일 때!'
            : '공을 놓쳤어요. 빨강일 때!'
          : e.why === 'out'
            ? '밖으로 나갔어요'
            : coach.w > 0
              ? '조금 빨랐어요'
              : coach.w < 0
                ? '조금 늦었어요'
                : '빨강일 때 눌러요';
    big(e.ok ? c.good[(coach.at - 1) % c.good.length] : why, e.ok ? 'hold sun' : 'hold');
    if (e.ok) {
      Sound.play(coach.done ? 'cheer' : 'good');
      crowd.hype[0] = max(crowd.hype[0], 0.6);
      burst(orb.position.x, max(0.4, orb.position.y), orb.position.z, 30, ['#ffd21f', '#ffffff', '#ff7a59'], 5);
    }
    if (coach.k !== 'recv') act(0, e.ok ? 'fist' : 'sad');
    dolls[0].mood = e.ok ? 'joy' : 'calm';
    coach.w = 0;
    coach.say = coach.lv === lv ? '' : LVN[coach.lv];
    show('skip', coach.tries - coach.at >= 3);
    if (coach.done) m.drill.N = m.drill.n;
  }
  function coachHint() {
    const c = CH[coach.k],
      w = coach.wait;
    if (w === 'stick') return coach.dir < 0 ? '◀ 왼쪽으로 밀어요!' : '오른쪽으로 밀어요! ▶';
    if (m.phase === 'serve') {
      if (m.gauge < 0) return m.phaseT < 0.7 ? '' : `${HIT('서브')}를 눌러 시작해요`;
      return w ? `지금! ${HIT('서브')}` : m.go ? '' : c.wait;
    }
    if (m.phase !== 'rally') return coach.say || '';
    const q = m.cue(0),
      up = m.players[0].y > 0,
      B =
        coach.k === 'dump'
          ? touch
            ? '2단 공격'
            : 'L 키'
          : HIT(
              coach.k === 'block'
                ? '블로킹'
                : q
                  ? { recv: '리시브', set: '토스', attack: '스파이크', over: '넘기기' }[q.type]
                  : '버튼',
            );
    if (w) return q && q.type === 'attack' ? (up ? `떴어요! 한 번 더 ${B}!` : `지금! ${B} 눌러 뛰어요`) : `지금! ${B}`;
    if (coach.k === 'flow' && m.touchTeam === 0) return m.touches === 1 ? '둘! 세터가 토스해요' : '셋! 스파이크';
    return c.wait;
  }
  function drillResult() {
    const D = m.drill,
      old = best(D.k),
      rec1 = D.sum > old;
    if (rec1) store.set('best.' + D.k, D.sum);
    bests();
    finish(
      D.sum >= 60,
      D.sum >= 90 ? '선수 같아요!' : D.sum >= 75 ? '아주 잘했어요!' : D.sum >= 50 ? '좋아지고 있어요!' : '다시 해 볼까요?',
      D.sum + '점',
      [
        ['10점 받은 공', D.log.filter((v) => v === 10).length + '개'],
        ['놓친 공', D.log.filter((v) => v === 0).length + '개'],
        [rec1 && old ? '새 기록! 전에는' : '최고 점수', (rec1 && old ? old : max(old, D.sum)) + '점'],
      ],
    );
    $('rAgain').textContent = '다시 연습';
    badge('');
  }
  row(
    'fLevel',
    [
      ['easy', '쉬움'],
      ['normal', '보통'],
      ['hard', '어려움'],
    ],
    opt.level,
    (v) => store.set('level', (opt.level = v)),
  );
  row(
    'fTarget',
    [5, 7, 11, 15].map((v) => [v, v + '점']),
    opt.target,
    (v) => store.set('target', (opt.target = v)),
  );
  const pick = (k) => (v) => {
    if (k === 'kit') skill();
    store.set({ hc: 'hc2', kit: 'kit2', num: 'num2' }[k] || k, (my[k] = v));
    if (k === 'hair') {
      be(my, v);
      skill();
      store.set('hc2', my.hc);
      store.set('num2', my.num);
      [...$('fHc').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', i === my.hc));
      $('nNow').textContent = my.num;
    }
    wear();
    act(0, 'fist');
    dolls[0].mood = 'joy';
  };
  row(
    'fHair',
    Player.NAMES.map((n, i) => [i, n]),
    my.hair,
    pick('hair'),
  );
  row(
    'fHc',
    Player.HC.map((c, i) => [i, `머리 색 ${i + 1}`, [c]]),
    my.hc,
    pick('hc'),
  );
  row(
    'fKit',
    KIT.map((k, i) => [i, `유니폼 ${i + 1}`, [k.base, k.trim]]),
    my.kit,
    pick('kit'),
  );
  const nu = () => {
    $('nNow').textContent = my.num;
  };
  nu();
  $('nUp').onclick = () => {
    pick('num')((my.num + 1) % 100);
    nu();
  };
  $('nDn').onclick = () => {
    pick('num')((my.num + 99) % 100);
    nu();
  };
  // 첫 화면 카드와 안쪽 판을 오간다
  const inside = (v) => {
    show('panel', v);
    show('hub', !v);
    snap = true;
  };
  const enter = (id, v) => {
    $(id).onclick = () => {
      Sound.start();
      Sound.play('tap');
      tab(v);
      inside(true);
    };
  };
  enter('hCup', 1);
  enter('hDrill', 2);
  enter('hMe', 3);
  enter('hKit', 3);
  $('hGame').onclick = () => {
    tab(0);
    $('start').click();
  };
  $('tBack').onclick = () => {
    Sound.play('tap');
    tabN = 0;
    hubCards();
    inside(false);
  };
  // 누를 때마다 다음 값으로: 안쪽 판의 단추를 대신 눌러 준다
  for (const [id, from, name] of [
    ['hLv', 'fLevel', '난이도'],
    ['hPt', 'fTarget', '점수'],
  ]) {
    const B = [...$(from).querySelectorAll('button')],
      now = () => B.findIndex((b) => b.getAttribute('aria-pressed') === 'true'),
      say = () => ($(id).innerHTML = `<small>${name}</small>${B[max(0, now())].textContent}`);
    $(id).onclick = () => {
      B[(now() + 1) % B.length].click();
      say();
    };
    B.forEach((b) => b.addEventListener('click', say));
    say();
  }
  // 버튼 글과 내 얼굴. 옷이나 선수가 바뀌었을 때만 다시 찍는다
  let shot = '';
  function hubCards() {
    const t = Career.CUP[career.round],
      [n, s] = $('hMe').lastElementChild.children;
    n.textContent = Player.NAMES[my.hair];
    s.textContent = '꾸미기';
    $('hCup').lastElementChild.textContent = career.round ? `${t.round} ${t.name}` : '네 팀 꺾고 우승';
    const key = [my.hair, my.hc, my.kit, my.num].join();
    if (key !== shot) setTimeout(snapFace, shot ? 0 : 400, (shot = key) && $('hMe').firstElementChild, 0, my.hair); // 처음에는 화면부터 띄운다
  }
  function snapFace(canvas, i, h) {
    const y = 1.5 * CHAR[h].tall;
    hub.photo(canvas, [{ d: dolls[i], x: 0, yaw: 0.18, pose: 'akimbo', mood: 'smile' }], [0, y, 2.3], [0, y, 0], 17);
  }
  const TAB = ['Game', 'Cup', 'Drill', 'Me'];
  let tabN = 0;
  const tab = (v) => {
    tabN = v;
    show('pDeco', false);
    TAB.forEach((k, i) => {
      show('p' + k, i === v);
      $('t' + k).setAttribute('aria-pressed', i === v);
    });
    $('start').parentNode.hidden = v !== 1; // 시작 단추는 대회에만. 보통 경기는 첫 화면에서 바로 시작한다
    if (v === 1) cupPane();
    $('start').textContent = v === 1 ? Career.CUP[career.round].round + ' 시작' : '경기 시작';
  };
  TAB.forEach((k, i) => {
    $('t' + k).onclick = () => tab(i);
  });
  // 대회: 네 팀을 차례로. 지면 그 자리에서 다시
  function cupPane() {
    const t = Career.CUP[career.round];
    $('cR').replaceChildren(
      ...Career.CUP.map((q, i) => {
        const li = document.createElement('li');
        li.className = i < career.round ? 'won' : i === career.round ? 'now' : '';
        li.style.setProperty('--c', q.kit.base);
        li.style.setProperty('--d', q.kit.trim);
        li.innerHTML = `<i></i><span>${q.round}</span>`;
        return li;
      }),
    );
    $('cT').innerHTML =
      `<b>${t.name}</b><em>${t.say}</em><p>${t.tip}</p><small>${LEVEL_NAME[opt.level]}, ${opt.target}점 경기${career.cups ? `, 우승 ${career.cups}번` : ''}</small>`;
  }
  // 공과 필살기 색
  function deco() {
    for (const [id, k, L, what] of [
      ['uB', 'ball', Career.BALL, '공'],
      ['uF', 'fx', Career.FX, '필살기 색'],
    ])
      $(id).replaceChildren(
        ...L.map(([n, col], i) => {
          const q = col || ['#2a0a5e', '#ffd21f'],
            b = document.createElement('button');
          b.type = 'button';
          b.className = 'buy';
          b.innerHTML = `<i style="--c:${q[0]};--d:${q[1]}"></i><span>${n}</span>`;
          b.setAttribute('aria-pressed', career[k] === i);
          b.setAttribute('aria-label', `${n} ${what}`);
          b.onclick = () => {
            Sound.start();
            Sound.play('tap');
            career[k] = i;
            save();
            wear();
            act(0, 'fist');
            dolls[0].mood = 'joy';
            $('uM').textContent = `${n} ${what}`;
            deco();
          };
          return b;
        }),
      );
  }
  $('goDeco').onclick = () => {
    Sound.start();
    Sound.play('tap');
    show('pMe', false);
    show('pDeco', true);
    $('uM').textContent = '';
    deco();
  };
  $('uBack').onclick = () => {
    Sound.play('tap');
    tab(3);
  };
  const badge = (s) => {
    show('rB', !!s);
    $('rB').textContent = s;
  };
  const skill = () => {
    const s = SKILL[my.hair];
    $('sk').innerHTML = `<b>필살기 ${s[0]}</b> ${s[1]}`;
  };
  skill();
  const reset = () => {
    if (cine) {
      cine.rest = [];
      endCine();
    }
    dolls.forEach((d) => {
      d.st = 1;
      d.g.scale.setScalar(BIG);
      d.act = '';
      d.t = 9;
      d.mood = 'calm';
    });
    cut.stop();
    past.length = 0;
    star0 = null;
    hot = shake = freeze = slow = rush = roll = 0;
    rescue = null;
    again = mine0 = false;
    for (const p of m.players) {
      const [x, z] = m.spot(p);
      p.x = x;
      p.z = z;
    }
    snap = true;
  };
  function home() {
    if (net) {
      net.room.close();
      net = null;
      forget();
      wire();
    }
    paused = playing = false;
    demo = true;
    lesson = drillK = '';
    coach = null;
    document.body.dataset.wait = '';
    document.body.classList.remove('teach');
    stopRec();
    bests();
    champ = false;
    cup = null;
    wear();
    tab(0);
    m = new Match(opt);
    hubCards();
    inside(false);
    reset();
    Music.duck(false);
    Music.play('title');
    for (const i of ['hud', 'res', 'menu', 'touch', 'how', 'serves', 'calls', 'lesson', 'replay', 'room', 'school', 'skip'])
      show(i, false);
    show('rAgain', true);
    show('title', true);
  }
  function begin(k, teach) {
    if (net && !net.S) return;
    k = drillK = typeof k === 'string' ? k : '';
    lesson = '';
    coach = teach === true ? new School.Coach(k) : null;
    document.body.classList.toggle('teach', !!coach);
    document.body.dataset.wait = '';
    document.body.dataset.k = coach ? k : '';
    stopRec();
    Sound.start();
    Music.duck(false);
    demo = paused = false;
    spot1.visible = false;
    nums.forEach((n) => (n.visible = false));
    playing = true;
    champ = false;
    const c0 = cup;
    cup = !k && tabN === 1 ? Career.CUP[career.round] : null;
    if (c0 !== cup) wear();
    $('fN').textContent = cup ? cup.short : '상대';
    m = net ? net.S.m : new Match(k ? { drill: k, teach: !!coach } : { ...opt, foe: cup && cup.style });
    if (!net) m.setHuman(0, true);
    m.players[0].role = ULT[my.hair];
    m.players[0].sp = 0;
    ulNow = '-';
    for (const i of ['score', 'bHit']) {
      $(i).style.setProperty('--p', '0%');
      $(i).classList.remove('full');
    }
    m.players[0].serveType = store.get('serve', 'float');
    {
      const w = store.get('call', 'open');
      m.players[0].wish = CALLS.some((q) => q[0] === w) ? w : 'open';
      if (net) net.S.wish = m.players[0].wish;
      callT = 0;
      clNow = '';
    }
    for (const k in latch) latch[k] = 0;
    reset();
    if (k) {
      m.drill.n = 0;
      m.drill.sum = 0;
      m.drill.log = [];
      m.feed();
    }
    intro = calm || k ? 0 : 2.8;
    lagN = '';
    overT = 0;
    sigs = [null, null];
    sigOpen(false);
    show('sigT', false);
    show('lagT', false);
    if (!net) show('wire', false);
    show('rAgain', true);
    for (const i of ['room', 'title', 'res', 'menu', 'how', 'lesson', 'replay', 'match', 'skip']) show(i, false);
    show('score', !k);
    show('drill', !!k);
    show('hud', true);
    show('touch', touch);
    $('s0').textContent = $('s1').textContent = '0';
    if (coach) {
      // 교실에서는 언더핸드로 배운다
      m.players[0].serveType = m.server.serveType = 'under';
      coach.say = '';
      dots1();
    } else setServe(store.get('serve', 'float'));
    if (!k) board();
    else Music.play('match');
    big(
      coach ? LVN[0] : k ? NAME[k] + ' 연습 시작!' : cup ? `${cup.round}! ${cup.name}` : `${m.target}점 먼저 내면 승리`,
      'hold',
    );
    crowd.hype[0] = crowd.hype[1] = 0.9;
    document.activeElement.blur();
    Sound.play('whistle', 2);
    Sound.play('cheer');
  }
  function pause(v) {
    if (!playing) return;
    if (net) {
      // 친구와 할 때는 나만 멈출 수 없다
      show('menu', v);
      snd();
      return;
    }
    paused = v;
    show('menu', v);
    $('mOut').textContent = coach ? '배구 교실로' : '그만하고 처음으로';
    snd();
    Music.duck(v);
    if (v) $('mGo').focus();
    else document.activeElement.blur();
  }
  function result(win) {
    store.set('games', +store.get('games', 0) + 1);
    const s = m.stats,
      was = cup,
      r = was ? Career.match(career, win) : {};
    save();
    champ = r.champ;
    $('rAgain').textContent = !was
      ? '한 판 더'
      : r.champ
        ? '새 대회 시작'
        : win
          ? `${Career.CUP[career.round].round} 시작`
          : '다시 도전';
    badge(r.clean ? '한 번도 안 지고 우승했어요!' : '');
    finish(
      win,
      r.champ
        ? '대회 우승!'
        : was
          ? win
            ? `${was.round} 통과!`
            : `${was.name}에 졌어요`
          : win
            ? '이겼어요!'
            : '아쉬워요, 한 판 더?',
      `${m.score[0]} : ${m.score[1]}`,
      [
        ['내 공격 득점', s.spike],
        ['내 블로킹', s.block],
        ['내 서브 에이스', s.ace],
        ['완벽한 터치', s.perfect],
        ['가장 긴 랠리', s.longest + '번'],
      ],
    );
  }
  function finish(win, title, score, list) {
    playing = false;
    happy = win;
    tense = 0;
    Music.tension(0);
    Music.play('title');
    for (const i of ['hud', 'touch', 'calls', 'serves']) show(i, false);
    show('res', true);
    snap = true;
    show('rRoom', false);
    $('rT').textContent = title;
    $('rS').textContent = score;
    $('rL').replaceChildren(
      ...list.flatMap(([k, v]) => {
        const a = document.createElement('dt'),
          b = document.createElement('dd');
        a.textContent = k;
        b.textContent = v;
        return [a, b];
      }),
    );
    if (win) {
      Sound.play('win');
      crowd.hype[0] = 1;
    }
    $('rAgain').focus();
  }
  const snd = () => {
    $('mSnd').textContent = Sound.on ? '소리 끄기' : '소리 켜기';
    $('mMus').textContent = Music.on ? '음악 끄기' : '음악 켜기';
    $('tMus').setAttribute('aria-pressed', Music.on);
    $('hSnd').setAttribute('aria-pressed', Sound.on);
  };
  snd();
  for (const i of ['mMus', 'tMus'])
    $(i).onclick = () => {
      Sound.start();
      Music.toggle();
      snd();
    };
  let then = null;
  const openHow = (f) => {
      then = f;
      show('how', true);
      $('howOk').focus();
    },
    closeHow = () => {
      show('how', false);
      const f = then;
      then = null;
      if (f) f();
    };
  const go = () => {
    if (store.get('hello', 0)) begin();
    else show('hi', true);
  };
  for (const [i, f] of [
    ['hiYes', openSchool],
    ['hiNo', begin],
  ])
    $(i).onclick = () => {
      store.set('hello', 1);
      show('hi', false);
      f();
    };
  $('scX').onclick = home;
  // ---- 선수 고르기 ---- 격투 게임처럼 넷이 서 있고, 고른 선수가 커지며 앞으로 나온다
  const pkB = Player.NAMES.map((n, i) => {
    const b = document.createElement('button'),
      c = document.createElement('canvas'),
      s = document.createElement('span');
    b.type = 'button';
    c.width = c.height = 144;
    s.textContent = n;
    b.append(c, s);
    b.onclick = () => choose(i);
    $('pkC').append(b);
    return b;
  });
  // 지금 유니폼을 입은 얼굴을 찍어 단추에 붙인다
  const faces = () => pkB.forEach((b, i) => snapFace(b.firstChild, i, i));
  function choose(i, quiet) {
    if (sel < 0 || goT > 0) return;
    const same = i === sel;
    sel = i;
    selT = 0;
    pkB.forEach((b, k) => {
      b.setAttribute('aria-pressed', k === i);
      b.style.setProperty('--k', AURA[ULT[k]][1]);
    });
    $('pick').style.setProperty('--k', AURA[ULT[i]][1]);
    const [b, p] = $('pkN').children;
    b.textContent = Player.NAMES[i];
    p.innerHTML = `<b>${SKILL[i][0]}</b> ${SKILL[i][1]}`;
    if (!quiet && !same) {
      Sound.play('swing');
      Sound.play('tap');
    }
    const k = AURA[ULT[i]];
    if (!same) burst(0, 0.5, 5.9, 26, [k[1], k[2], '#ffffff'], 5, 1.1);
  }
  const launch = () => {
    sel = my.hair;
    Sound.start();
    const k = KIT[my.kit];
    for (let i = 0; i < 4; i++) dolls[i].dress(i === my.hair ? my : be({}, i), k);
    faces();
    dolls.forEach((d) => {
      d.px = null;
    });
    goT = 0;
    show('title', false);
    show('pick', true);
    choose(sel, true);
    snap = true;
    pkB[sel].focus();
  };
  const leave = () => {
    sel = -1;
    show('pick', false);
    veil.visible = false;
    wear();
    snap = true;
  };
  function picked() {
    const i = sel;
    leave();
    if (i !== my.hair) {
      pick('hair')(i);
      [...$('fHair').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    }
    show('title', true);
    go();
  }
  $('pkGo').onclick = () => {
    if (goT > 0 || sel < 0) return;
    Sound.play('ult');
    crowd.hype[0] = 1;
    selT = 0;
    if (calm) picked();
    else {
      goT = 0.95;
      white = 0.1;
      const k = AURA[ULT[sel]];
      burst(0, 1.2, 5.9, 60, [k[1], k[2], '#ffffff'], 8, 1.4);
      $('pick').classList.add('go1');
    }
  };
  $('pkBack').onclick = () => {
    if (goT > 0) return;
    Sound.play('tap');
    leave();
    hubCards();
    show('title', true);
  };
  $('pick').onclick = (e) => {
    if (e.target !== $('pick')) return;
    let n = -1,
      w = vw * 0.16;
    for (let i = 0; i < 4; i++) {
      const v = new T.Vector3(dolls[i].g.position.x, 1.1, dolls[i].g.position.z).project(cam),
        dx = abs(((v.x + 1) / 2) * vw - e.offsetX);
      if (dx < w) {
        w = dx;
        n = i;
      }
    }
    if (n >= 0) choose(n);
  };
  addEventListener('keydown', (e) => {
    if (sel < 0) return;
    const s = /^(ArrowRight|KeyD)$/.test(e.code) ? 1 : /^(ArrowLeft|KeyA)$/.test(e.code) ? 3 : 0;
    if (s) {
      e.preventDefault();
      choose((sel + s) % 4);
      pkB[sel].focus();
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      $('pkGo').click();
    } else if (e.code === 'Escape') $('pkBack').click();
  });
  $('start').onclick = () => {
    if (touch && !asked && innerWidth < innerHeight && !turned) {
      asked = true;
      after = launch;
      show('ask', true);
    } else launch();
  };
  $('askYes').onclick = async () => {
    const f = after;
    after = null;
    await turn(true);
    setTimeout(() => f && f(), 420);
  };
  $('hHow').onclick = () => {
    Sound.start();
    Sound.play('tap');
    openSchool();
  };
  $('howOk').onclick = closeHow;
  $('pause').onclick = () => pause(true);
  $('mGo').onclick = () => pause(false);
  $('mHow').onclick = () => openHow();
  $('mOut').onclick = () => (coach ? openSchool() : home());
  $('rHome').onclick = home;
  $('rAgain').onclick = () => (net ? netStart() : begin(drillK));
  $('mSnd').onclick = $('hSnd').onclick = () => {
    Sound.start();
    Sound.toggle();
    snd();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing && !paused && !net) pause(true);
  });

  // ---- 친구와 하기 ---- 방에서 만나는 일은 net.js, 두 휴대폰을 맞추는 일은 sync.js
  let roomMode = 'vs',
    lagN = '',
    overT = 0,
    keepT = 0,
    postT = 0,
    seenT = 0;
  const say1 = (s) => ($('roS').textContent = s),
    safeHair = (h) => (Number.isInteger(h) && h >= 0 && h < 4 ? h : 0),
    safeOpt = (o) => ({
      mode: o && o.mode === 'duo' ? 'duo' : 'vs',
      level: 'hard', // 친구와는 어려움으로만
      target: o && [5, 7, 11, 15, 21, 25].includes(+o.target) ? +o.target : 7,
    }),
    info = (o) => {
      $('roI').textContent =
        `${o.mode === 'vs' ? '친구가 상대 팀' : '친구와 같은 팀'}, 난이도 ${LEVEL_NAME[o.level]}, ${o.target}점 경기`;
      for (const [id, t, v] of [
        ['roK', '방식', o.mode === 'vs' ? '대결' : '같은 팀'],
        ['roPt', '점수', o.target + '점'],
      ])
        $(id).innerHTML = `<small>${t}</small>${v}`;
    };
  // ---- 신호 ----
  let sigs = [null, null], // 나, 친구
    sigN = 0,
    sigIn = 0,
    sigAt = 0;
  function signal(i, mine) {
    const p = mine ? 0 : net.vs ? TEAM : 1,
      k = mine ? 0 : 1;
    if (playing) {
      if (sigs[k]) WORD[sigs[k].w].life = 0;
      const w = WORD['sg' + i];
      w.life = w.dur = 2;
      w.k = 1.15;
      w.position.set(m.players[p].x, m.players[p].y + 2.95, m.players[p].z);
      sigs[k] = { p, w: 'sg' + i, till: clock + 2 };
    } else {
      $('sigT').textContent = `${mine ? '나' : '친구'}: ${SIGNAL[i]}`;
      show('sigT', true);
      clearTimeout(signal.t);
      signal.t = setTimeout(() => show('sigT', false), 2200);
    }
    Sound.play(mine ? 'tick' : 'good');
  }
  const sigOpen = (v) => {
    show('sigs', v);
    $('sig').setAttribute('aria-expanded', v);
  };
  $('sig').onclick = () => sigOpen($('sigs').hidden);
  SIGNAL.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = s;
    b.onclick = () => {
      sigOpen(false);
      b.blur();
      if (!net || !net.peer) return;
      signal(i, true);
      const q = { k: 'sig', i, n: ++sigN };
      net.room.fast(q);
      net.room.cast(q);
      $('sig').disabled = true; // 쉬지 않고 누르지 못하게
      setTimeout(() => ($('sig').disabled = false), 2000);
    };
    $('sigs').append(b);
  });
  // 신호 단추는 경기 중과 결과 화면에서만
  function sigShow() {
    const res = !$('res').hidden;
    show('sigB', !!(net && net.peer && (playing || res) && $('menu').hidden));
    document.body.classList.toggle('over', res);
  }
  const roM = [
    ['vs', '상대로 대결', '친구가 상대 팀'],
    ['duo', '같은 팀으로', '함께 컴퓨터와'],
  ].map(([k, t, s]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${t}<small>${s}</small>`;
    b.onclick = () => {
      Sound.play('tap');
      roomMode = k;
      roM.forEach((o) => o.setAttribute('aria-pressed', o === b));
    };
    b.setAttribute('aria-pressed', k === roomMode);
    $('roM').append(b);
    return b;
  });
  const roW = Player.NAMES.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = n;
    b.onclick = () => {
      Sound.play('tap');
      if (i !== my.hair) pick('hair')(i);
      [...$('fHair').children].forEach((q, k) => q.setAttribute('aria-pressed', k === i));
      roomFace();
      if (net) net.room.hey();
    };
    $('roW').append(b);
    return b;
  });
  const roomFace = () => roW.forEach((b, i) => b.setAttribute('aria-pressed', i === my.hair));
  function openRoom(msg = '') {
    if (net) net.room.close();
    net = null;
    playing = false;
    show('title', false);
    show('room', true);
    show('roA', true);
    show('roB', false);
    show('roQ', false);
    show('roRe', false);
    forget();
    $('roX').textContent = '뒤로';
    say1(msg);
  }
  const link = (code) => `${location.origin}${location.pathname}?r=${code}`,
    forget = () => sessionStorage.removeItem('vg.room');
  // 경기 중에는 1초마다 적어 둔다. 새로고침하거나 휴대폰이 창을 닫아도 이어서 한다
  function keep() {
    const { code, host, id, peer } = net.room;
    try {
      sessionStorage.setItem(
        'vg.room',
        JSON.stringify({ code, host, id, peer, at: Date.now(), n: net.n, o: net.o, h: net.hair, g: host ? net.S.save() : null }),
      );
    } catch {}
  }
  let wired = '';
  function wire() {
    const r = net && playing && (net.S && net.S.rtt ? net.S.rtt : net.rtt),
      s =
        net && net.peer
          ? (net.room.direct ? '바로' : net.room.close2 ? '전용' : '중계') + (r ? ` ${max(0.1, r / 1000).toFixed(1)}초` : ' 연결')
          : '';
    if (s === wired) return;
    wired = s;
    show('wire', !!s);
    $('wire').textContent = s;
    if (s && !$('room').hidden) ready(net.room.host);
  }
  const ready = (host) => {
    const on = !!(net && net.peer),
      by = on && net.room.direct ? ' (바로 연결됨)' : ' (중계로 연결됨)';
    show('roL', host && !on);
    show('roQ', host && !on && QR.draw($('roQ').firstElementChild, link(net.room.code)));
    $('roGo').disabled = !on;
    show('roGo', host);
    say1(
      on
        ? host
          ? '친구가 들어왔어요!' + by
          : '들어왔어요! 방을 만든 친구가 시작하면 바로 시작해요' + by
        : host
          ? '친구를 기다리는 중'
          : '방을 찾는 중',
    );
  };
  function enterRoom(code, host, old) {
    Sound.start();
    Sound.play('tap');
    tab(0);
    roomFace();
    const o = old ? { ...safeOpt(old.o), seed: old.o.seed | 0 } : { ...opt, mode: roomMode, level: 'hard' };
    show('roRe', false);
    show('roA', false);
    show('roB', true);
    $('roNo').lastElementChild.textContent = code;
    show('roL', host);
    show('roO', host);
    show('roI', !host);
    $('roI').textContent = '';
    if (host) info(o);
    $('roX').textContent = host ? '방 닫기' : '방에서 나가기';
    show('roGo', host);
    $('roGo').disabled = true;
    say1('연결하는 중');
    const me = (net = { vs: o.mode === 'vs', hair: old ? safeHair(old.h) : 0, o, peer: false, n: 0, S: null });
    const on = {
      up: () => ready(host),
      fail: () => !me.S && openRoom('인터넷에 연결하지 못했어요. 잠시 뒤에 다시 해 보거나, 와이파이 대신 데이터로 해 보세요.'),
      full: () => openRoom('이미 두 명이 찬 방이에요.'),
      old: () => openRoom('게임이 새로 바뀌었어요. 두 사람 모두 새로고침해 주세요.'),
      peer: (d) => {
        me.peer = true;
        on.hey(d);
        ready(host);
        Sound.play('good');
      },
      hey: (d) => {
        if (!me.peer) {
          me.peer = true;
          ready(host);
        }
        me.hair = safeHair(d && d.h);
        wire();
        if (!$('res').hidden) badge(d.c ? '친구가 선수를 고르고 있어요' : host ? '' : AGAIN);
        // 끝났다는 소식을 듣기 전에 방장이 방으로 돌아갔다
        if (!host && playing && d.c && d.n === me.n) netResult(m.score[0] > m.score[1]);
        if (!host && !playing && d.o) {
          me.o = safeOpt(d && d.o);
          me.vs = me.o.mode === 'vs';
          info(me.o);
        }
      },
      gone: () => {
        me.peer = false;
        if (playing || !$('res').hidden) netEnd();
        else if (host) ready(host);
        else openRoom('방이 닫혔어요.');
      },
      // 방장에게서 온 경기 모습
      s: (q) => {
        if (host || !q.p || !Number.isInteger(q.n)) return;
        const now = performance.now();
        if (q.n !== me.n) {
          if (q.n < me.n) return;
          me.n = q.n;
          me.o = safeOpt(q.o);
          me.vs = me.o.mode === 'vs';
          me.hair = safeHair(q.h);
          me.S = new Sync.Guest({ ...me.o, seed: q.o.seed | 0, role: [ULT[me.hair], ULT[my.hair]] });
          cup = null;
          wear();
          begin();
        }
        seenT = now;
        if (q.p.t < me.S.last) return;
        me.S.hold = !!q.z;
        if (q.p.t === me.S.last) return; // 다른 중계로 이미 온 것
        if (q.w >= 0) me.S.rtt += (max(0, min(1500, now - q.w)) - me.S.rtt) * 0.12;
        me.S.got(q.p, now);
      },
      sig: (q) => {
        const now = performance.now();
        if (!SIGNAL[q.i] || !(q.n > sigIn || now - sigAt > 5000) || now - sigAt < 800) return; // 두 길로 온 것은 한 번만
        sigIn = q.n;
        sigAt = now;
        signal(q.i, false);
      },
      // 친구가 누른 것
      i: (q) => {
        if (!host || !me.S || q.n !== me.n || !q.p || !Array.isArray(q.p.i)) return;
        seenT = performance.now();
        if (me.stamp && q.w === me.stamp[0]) return; // 다른 중계로 이미 온 것
        if (!me.stamp || q.w > me.stamp[0] || me.stamp[0] - q.w > 3000) me.stamp = [+q.w || 0, seenT];
        me.rtt = max(0, min(3000, +q.r || 0));
        me.S.got(q.p);
      },
    };
    me.room = new Net.Room({
      code,
      host,
      ...(old && { id: old.id, peer: old.peer, long: true }),
      hello: () => ({ host, h: my.hair, o: host ? o : null, c: !$('room').hidden, n: me.n }),
      on: (k, ...a) => {
        if (net !== me || !on[k]) return;
        try {
          on[k](...a);
        } catch (e) {
          console.error(e);
        }
      },
    });
    if (old && host) {
      me.n = old.n - 1;
      me.peer = true;
      netStart(old);
    }
  }
  // old 는 이어서 할 경기
  function netStart(old) {
    if (!net || !net.peer || !net.room.host) return;
    net.n++;
    if (!old) net.o.seed = (Math.random() * 2 ** 31) | 0;
    net.stamp = null;
    net.vs = net.o.mode === 'vs';
    net.S = new Sync.Host({ ...net.o, role: [ULT[my.hair], ULT[net.hair]] });
    cup = null;
    wear();
    begin();
    if (old) net.S.load(old.g);
    seenT = performance.now();
    net.wait = !!old;
  }
  function netFrame(dt, raw) {
    const now = performance.now(),
      S = net.S,
      R1 = net.room,
      b = m.ball,
      v = hypot(b.vx, b.vy, b.vz),
      i = read();
    if (intro > 0) i.hit = i.tip = false;
    if (raw > 1500) seenT = now - 1000; // 내가 자리를 비웠다 왔다
    const quiet = now - seenT;
    if (quiet > 60000 && playing) {
      netEnd('친구가 돌아오지 않았어요');
      return [];
    }
    // 친구가 끊기면 방장이 경기를 세우고, 돌아오면 숨을 고른 다음 잇는다
    if (R1.host && playing) {
      if (quiet > 2500) {
        net.wait = true;
        net.backT = 0;
      } else if (net.wait && quiet < 600) {
        net.backT = net.backT || now + 1500;
        if (now > net.backT) net.wait = false;
      }
    }
    const out =
      R1.host && net.wait
        ? []
        : S.frame(
            min(raw, 250) / 1000,
            { x: i.x, z: i.z, b: +i.hit + 2 * +i.tip, c: m.players[0].wish || 'open', s: store.get('serve', 'float') },
            now,
          );
    if (m.score.join() !== net.sc) {
      net.sc = m.score.join();
      if (playing) board();
    }
    // 끝났다는 소식을 놓쳤다면 여기서 끝낸다
    overT = playing && !R1.host && m.phase === 'over' ? overT + dt : 0;
    if (overT > 1) netResult(m.winner === 0);
    R1.long = playing;
    wire();
    if (playing && now - keepT > 1000) {
      keepT = now;
      keep();
    }
    if (out.length) inV = v;
    intro = S.intro;
    postT -= dt;
    if (postT <= 0) {
      if (R1.host) {
        postT = !playing ? 0.4 : R1.direct || R1.close2 ? 0.06 : 0.12; // 결과 화면에서도 마지막 소식은 전해 준다
        const w = net.stamp ? net.stamp[0] + now - net.stamp[1] : -1;
        R1.fast({ k: 's', z: +!!net.wait, n: net.n, o: net.o, h: my.hair, w, p: S.post() });
      } else {
        postT = !playing ? 0.4 : R1.direct ? 0.03 : R1.close2 ? 0.05 : 0.12; // 무료 중계는 한 사람이 1초에 열 번쯤까지만 받아 준다
        R1.fast({ k: 'i', n: net.n, w: now, r: Math.round(S.rtt), p: S.post(R1.direct ? 12 : 24) });
      }
    }
    const lag = playing && (quiet > 1500 || net.wait || S.hold),
      s = !lag ? '' : quiet > 1500 ? `친구를 기다리는 중 ${Math.ceil((60000 - quiet) / 1000)}초` : '곧 이어서 해요!';
    if (s !== lagN) {
      lagN = s;
      show('lagT', lag);
      $('lagT').textContent = s;
    }
    return out;
  }
  const AGAIN = '방을 만든 친구가 한 판 더 누르면 이어져요';
  // 방을 나가지 않고 선수나 대결 방식을 바꾼다
  function toRoom() {
    if (!net || !net.peer) return home();
    Sound.play('tap');
    playing = false;
    demo = true;
    champ = false;
    wear();
    m = new Match(opt);
    reset();
    for (const i of ['res', 'hud', 'touch', 'menu', 'serves', 'calls', 'roA', 'roRe']) show(i, false);
    show('roB', true);
    show('room', true);
    info(net.o);
    roomFace();
    ready(net.room.host);
    net.room.hey();
  }
  $('rRoom').onclick = toRoom;
  // 방 안에서 바꾸기: 누를 때마다 다음 것으로. 친구 화면에도 바로 보인다
  for (const [id, k, L] of [
    ['roK', 'mode', ['vs', 'duo']],
    ['roPt', 'target', [5, 7, 11, 15]],
  ])
    $(id).onclick = () => {
      Sound.play('tap');
      net.o[k] = L[(L.indexOf(net.o[k]) + 1) % L.length];
      net.vs = net.o.mode === 'vs';
      info(net.o);
      net.room.hey();
    };
  function netResult(win) {
    const s = m.players[0].st || {};
    badge('');
    finish(
      win,
      win ? (net.vs ? '친구를 이겼어요!' : '함께 이겼어요!') : net.vs ? '친구가 이겼어요' : '아쉬워요, 한 판 더?',
      `${m.score[0]} : ${m.score[1]}`,
      [
        ['내 공격 득점', s.spike || 0],
        ['내 블로킹', s.block || 0],
        ['내 서브 에이스', s.ace || 0],
        ['완벽한 터치', s.perfect || 0],
        ['가장 긴 랠리', m.stats.longest + '번'],
      ],
    );
    show('lagT', false);
    forget();
    $('rAgain').textContent = '한 판 더';
    show('rAgain', net.room.host);
    show('rRoom', true);
    if (!net.room.host) badge(AGAIN);
  }
  // 친구가 나갔다
  function netEnd(why = '친구가 방에서 나갔어요') {
    const s = [...m.score];
    if (playing) finish(false, why === '친구가 방에서 나갔어요' ? '친구가 나갔어요' : '친구와 끊겼어요', `${s[0]} : ${s[1]}`, []);
    net.peer = false;
    net.room.close();
    forget();
    wire();
    show('menu', false);
    show('lagT', false);
    show('rAgain', false);
    show('rRoom', false);
    badge(why);
  }
  $('hPal').onclick = () => {
    Sound.start();
    Sound.play('tap');
    openRoom();
  };
  const flat1 = (f) => {
    if (touch && !asked && innerWidth < innerHeight && !turned) {
      asked = true;
      after = f;
      show('ask', true);
    } else f();
  };
  $('roNew').onclick = () => flat1(() => enterRoom(Net.code(), true));
  $('roF').onsubmit = (e) => {
    e.preventDefault();
    const c = $('roC').value.replace(/\D/g, '');
    if (c.length !== 6) return say1('방 번호는 숫자 여섯 자리예요');
    $('roC').blur();
    flat1(() => enterRoom(c, false));
  };
  $('roL').onclick = async () => {
    const url = link(net.room.code);
    try {
      if (navigator.share && touch) await navigator.share({ title: '배구 한판', text: '배구 한판 하자!', url });
      else {
        await navigator.clipboard.writeText(url);
        say1('링크를 복사했어요. 친구에게 붙여 넣어 주세요');
      }
    } catch (e) {
      if (e.name !== 'AbortError') say1('방 번호를 알려 주세요');
    }
  };
  $('roGo').onclick = () => netStart();
  $('roX').onclick = () => {
    Sound.play('tap');
    if ($('roB').hidden) {
      show('room', false);
      home();
    } else openRoom();
  };
  addEventListener('pagehide', () => {
    if (!net) return;
    if (playing && net.S) keep();
    else net.room.close();
  });
  // 경기 중에 새로고침했다면 이어서 할 수 있게 물어본다
  function backIn() {
    let o = null;
    try {
      o = JSON.parse(sessionStorage.getItem('vg.room'));
    } catch {}
    if (!o || Date.now() - o.at > 55000) return forget();
    openRoom('친구가 기다리고 있어요');
    show('roRe', true);
    $('roRe').onclick = () => enterRoom(o.code, o.host, o);
    return true;
  }

  // ---- 카메라 ----
  let vw = 0,
    vh = 0,
    snap = true,
    clock = 0,
    fov = 45,
    ox = 0,
    oy = 0;
  const cp = new T.Vector3(),
    cl = new T.Vector3(),
    tp = new T.Vector3(),
    tl = new T.Vector3(),
    hw = new T.Vector3();
  let dprMax = min(devicePixelRatio || 1, small ? 1.75 : 2),
    cost = 0,
    eco = 0,
    resting = false;
  function size() {
    const tn = wantTurn && innerWidth < innerHeight,
      w = tn ? innerHeight : innerWidth,
      h = tn ? innerWidth : innerHeight;
    if (w === vw && h === vh && tn === turned) return;
    turned = tn;
    {
      const c = document.body.classList,
        st = document.documentElement.style;
      c.toggle('turn', tn);
      c.toggle('tall', h > w);
      c.toggle('wide', w >= h);
      c.toggle('short', h <= 430);
      c.toggle('tiny', h <= 330);
      c.toggle('slim', w <= 480);
      c.toggle('brim', w > h * 1.6 && max(screen.width, screen.height) - w < 60); // 주소창이나 메뉴 막대 없이 화면이 폰 끝까지 찬다
      st.setProperty('--vw', w / 100 + 'px');
      st.setProperty('--vh', h / 100 + 'px');
      turnUI();
    }
    vw = w;
    vh = h;
    R.setPixelRatio(dprMax);
    R.setSize(w, h, false);
    cam.aspect = w / h;
    snap = true;
  }
  // 우리 스파이크 때는 고개를 들어 공이 점수판 뒤로 숨지 않게 한다
  const SUN0 = Player.LIGHT.sun.value.clone(),
    SUN1 = new T.Vector3(0.42, 0.62, -0.66).normalize();
  function camera(dt) {
    Player.LIGHT.sun.value.copy(!demo && intro > 1.07 ? SUN1 : SUN0); // 소개 장면은 얼굴 쪽에서 비춘다
    const b = m.ball,
      me = mySv() ? m.server : m.players[0],
      tall = vh > vw,
      wide = ((tall ? 74 : 68) * PI) / 180,
      base = max(42, min(82, (2 * Math.atan(Math.tan(wide / 2) / cam.aspect) * 180) / PI));
    let F = base,
      X = 0,
      Y = 0,
      k = 4;
    if (demo || m.phase === 'over') {
      const a = calm ? 0 : sin(clock * 0.35) * 0.16,
        z = demo ? 5.5 : 4.5;
      F = tall ? 46 : demo ? 23 : 30;
      X = tall ? 0 : demo ? 0.13 : 0.2;
      Y = tall ? 0.165 : -0.02;
      tp.set(sin(a) * 4.2, 1.35, z + cos(a) * 4.2);
      tl.set(0, tall ? 1.05 : demo ? 1.3 : 1.12, z);
      if (lesson) {
        // 교실: 머리 위의 공까지 보이게. 여럿이 서면 조금 더 멀리서
        const many = classFigs().length;
        F = tall ? [54, 58, 66][many - 1] : [34, 40, 48][many - 1];
        X = tall ? 0 : [0.2, 0.235, 0.24][many - 1];
        Y = tall ? 0.17 : 0;
        tp.set(0, 1.3, z + 4.2);
        tl.set(0, 1.18, z);
      }
      if (hubOn()) {
        // 버튼이 아래에만 있으니 셋을 크게, 가운데에 세운다
        F = tall ? 37 : 28;
        X = tall ? 0 : -0.1; // 가로에서는 제목 옆으로 비켜 선다
        Y = tall ? 0.01 : -0.045;
        tl.y = tall ? 1.12 : 1.2;
      }
      if (sel >= 0) {
        F = tall ? 42 : 39;
        X = 0;
        Y = tall ? 0.14 : 0.1;
        tp.set(0, 1.35, 10.6);
        tl.set(0, tall ? 1.18 : 0.97, 5.9);
        k = 9;
        if (goT > 0) F *= tall ? 0.9 : 0.97;
      }
      if (champ && !demo) {
        F += tall ? 6 : 7;
        tl.y += 0.2;
      }
    } else if (intro > 0) {
      const q = 1 - intro / 2.8;
      if (q < 0.62) {
        F = tall ? 42 : 27;
        tp.set(-0.9 + q * 2.6, 1.3, 1.7);
        tl.set(0, tall ? 1.15 : 1.25, 5.5);
        k = 9;
      } else {
        tp.set(me.x * 0.38, tall ? 6.4 : 5.5, (tall ? 13.4 : 12.5) + max(0, min(5.6, me.z - 4)) * 0.55);
        tl.set(me.x * 0.3, 0.9, 0.6);
        if (cp.z < 4) {
          cp.set(tp.x, 9, tp.z + 3);
          cl.copy(tl);
          fov = F;
        }
      }
    } else if (star0 && m.phase === 'point' && m.phaseT > 0.8) {
      F = tall ? 56 : 36;
      // 컷인이 가로에서는 왼쪽, 세로에서는 위쪽을 덮으므로 선수는 오른쪽, 아래쪽에 세운다
      X = tall ? 0 : -0.24;
      Y = tall ? -0.31 : 0;
      const s = star0,
        h = CHAR[LOOKS[s.id].hair].tall; // 뛰어올라도 얼굴이 점수판에 가리지 않게 머리 위를 비워 둔다
      tp.set(s.x * 0.86 + sin(m.phaseT * 0.7) * 0.6, tall ? 1.5 : 1.6, s.z + (tall ? 3.6 : 4));
      tl.set(s.x, tall ? 1.28 : 1.52 * h, s.z);
      k = 5.5;
    } else {
      if (rescue) {
        // 슬라이딩 디그: 옆에서 낮게 다가간다. 공이 떠오르는 것도 함께 보인다
        const s = rescue.p,
          side = rescue.side;
        F = tall ? 50 : 40;
        X = 0;
        tp.set(s.x + side * 2.2, 1.7, s.z + (tall ? 5 : 3.9));
        tl.set((s.x + b.x) / 2, 0.75 + min(0.6, b.y * 0.2), s.z);
        k = 11;
      } else {
        const pad2 = touch && !tall,
          fx2 = pad2 ? 0.84 : 0.38;
        if (pad2) Y = 0.05;
        tp.set(
          me.x * fx2,
          tall ? 6.4 : pad2 ? 5.9 : 5.5,
          (tall ? 13.4 : pad2 ? 12.9 : 12.5) + max(0, min(5.6, me.z - 4)) * (pad2 ? 0.8 : 0.55),
        );
        tl.set(
          pad2 ? me.x * 0.84 + b.x * 0.04 : me.x * 0.28 + b.x * 0.12,
          tall ? 0.6 : 0.9 + max(0, b.y - 3) * (tall ? 0.26 : 0.46),
          tall ? 1.6 : 0.6,
        );
        if (mySv()) {
          const far = max(0, me.z - 9.6);
          tp.z += far * 0.9;
          tl.z += far * 1.3;
        }
        // 스카이 서브로 물러서면 카메라도 물러선다
        {
          const up = min(5, max(0, b.y - 3));
          F = min(88, F + up * (tall ? 1.9 : 2.8));
          tp.z += up * 0.35;
        }
        const pl = m.plan,
          up0 = m.players[0].y > 0 && ((pl && pl.type === 'attack' && pl.who.id === 0) || m.players[0].pre);
        if (!calm && (up0 || (mine0 && hot > 0.35))) {
          // 내가 뛰어오르면 등 뒤로 바짝 다가가, 때린 공이 꽂히는 데까지 본다
          F = tall ? min(base, 74) : min(base, 58);
          k = up0 ? 5 : 3;
          tp.set(me.x * 1.05 + (me.x > 0 ? 0.7 : -0.7), 3.5, me.z + (tall ? 7 : 6.2));
          tl.set(me.x * 0.6 + b.x * 0.3, 2.75, -1.5);
          if (pad2) Y = 0.02;
        } else if (
          (!calm && pl && pl.type === 'attack' && pl.who.team === 0 && pl.tc - m.time < 0.6) ||
          (hot > 0.45 && m.lastTeam === 0)
        ) {
          F *= 0.9;
          tp.z -= 0.9;
          tl.x += (b.x - tl.x) * 0.25;
          if (!tall) tl.y += 1.15;
          if (pl && pl.type === 'attack' && pl.who.y > 0) {
            tl.y += pl.who.y * (tall ? 0.35 : 0.3);
            if (pl.who.team === 0) tp.y -= pl.who.y * 0.7;
          }
        }
      }
    }
    const q = snap ? 1 : ez(dt, k);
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
      shake *= Math.exp(-dt * 9);
    }
    cam.position.addScaledVector(kick, 1);
    kick.multiplyScalar(Math.exp(-dt * 11));
    punch *= Math.exp(-dt * 8);
    cam.fov = fov * (1 - punch);
    cam.lookAt(cl);
    cam.rotateZ(roll);
    roll *= Math.exp(-dt * 9);
    if (abs(ox) + abs(oy) > 0.001) cam.setViewOffset(vw, vh, ox * vw, oy * vh, vw, vh);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  // 버튼 밑에 내 선수, 공, 갈 자리가 들어오면 그 버튼을 흐리게 한다
  const PADS = ['stick', 'bHit', 'bTip'].map((i) => ({ e: $(i), dim: false })),
    pv = new T.Vector3();
  let boxAt = -1;
  function clear() {
    if (!touch || !playing) return;
    if (clock > boxAt) {
      boxAt = clock + 1;
      for (const q of PADS) {
        q.x = q.e.offsetLeft + q.e.offsetWidth / 2;
        q.y = q.e.offsetTop + q.e.offsetHeight / 2;
        q.r = q.e.offsetWidth / 2;
      }
    }
    const me = mySv() ? m.server : m.players[0],
      S = [];
    const add = (x, y, z, r) => {
      pv.set(x, y, z).project(cam);
      if (pv.z < 1) S.push([((pv.x + 1) / 2) * vw, ((1 - pv.y) / 2) * vh, r]);
    };
    add(me.x, me.y + 0.3, me.z, 14);
    add(me.x, me.y + 1.1, me.z, 16);
    add(orb.position.x, orb.position.y, orb.position.z, 12);
    if (goal.visible) add(goal.position.x, 0, goal.position.z, 22);
    for (const q of PADS) {
      const d = S.some(([x, y, r]) => hypot(x - q.x, y - q.y) < q.r + r);
      if (d !== q.dim) q.e.classList.toggle('dim', (q.dim = d));
    }
  }
  // ---- 그리기 ----
  function pose(p, d) {
    const pl = m.plan,
      H = {
        underHit: 0.13,
        dive: 0.75,
        smash: 0.2,
        bumpUp: 0.3,
        setUp: 0.32,
        tip: 0.4,
        block: 0.4,
        cheer: 2.3,
        sad: 2.3,
        fist: 2.3,
        knees: 2.3,
      };
    if (d.act && d.t < H[d.act]) return d.act;
    if (d.act === 'smash' && d.t < 0.42) return 'follow';
    if (d.act === 'underHit' && d.t < 0.6) return 'underUp';
    if (p.slide) return 'dive';
    if (intro > 0)
      return intro > 1.07 ? (p.team || p.id === 0 ? 'hold' : STANCE[LOOKS[p.id].hair] + 'A') : p.id % 2 ? 'fist' : 'stand';
    if (m.phase === 'serve')
      return p === m.server
        ? m.gauge < 0 || m.back
          ? 'hold'
          : p.serveType === 'under'
            ? 'underWind'
            : p.y > 0.02
              ? 'wind'
              : p.serveType === 'jump' && m.tossK > 0.62
                ? 'crouch'
                : p.serveType === 'jump' && m.tossK > 0.25
                  ? 'stand'
                  : 'toss'
        : 'ready';
    if (m.phase === 'over') return m.winner === p.team ? 'cheer' : 'sad';
    if (m.phase === 'point') return 'stand';
    if (p.y > 0.02) return pl && pl.who === p && pl.type === 'attack' ? 'wind' : 'block';
    if (pl && pl.who === p) {
      const t = pl.tc - m.time;
      if (pl.type === 'set' && (t < 0.5 || p.arm)) return 'set';
      if (pl.type === 'attack' && t < RISE + 0.24) return 'crouch';
      if ((pl.type === 'recv' || pl.type === 'over' || pl.type === 'set') && (t < 0.38 || p.arm)) return 'bump';
    }
    if (pl && pl.block && pl.block.p === p && pl.block.at - m.time < 0.18) return 'crouch';
    return p.team === (pl ? pl.team : -1) && pl.who !== p ? 'watch' : 'ready';
  }
  const show4 = (id, x, y, z, yaw, a, dt, o) => {
    const d = dolls[id];
    d.g.scale.setScalar(1);
    d.g.position.set(x, y, z);
    d.yaw = yaw;
    d.g.rotation.y = yaw;
    d.g.visible = true;
    d.update(dt, a, { sp: 0, fwd: 0, side: 0, air: y, tilt: 0, t: clock, fast: false, ...o });
    d.shadow.position.set(x, 0.043, z);
    d.shadow.visible = true;
  };
  let blendB = 0;
  const bw = new T.Vector3();
  let champ = false;
  const cupG = new T.Group();
  {
    const g = (c) => new T.MeshPhongMaterial({ color: c, specular: '#fff3c0', shininess: 60, emissive: '#6b4300' }),
      G = g('#ffc21f'),
      add = (geo, mat, y) => {
        const o = new T.Mesh(geo, mat);
        o.position.y = y;
        cupG.add(o);
        return o;
      };
    add(
      new T.LatheGeometry(
        [
          [0, 0],
          [0.05, 0.02],
          [0.13, 0.08],
          [0.17, 0.2],
          [0.18, 0.32],
          [0.165, 0.32],
          [0.15, 0.2],
          [0, 0.1],
        ].map((q) => new T.Vector2(q[0], q[1])),
        28,
      ),
      G,
      0.2,
    ).material.side = T.DoubleSide;
    add(new T.CylinderGeometry(0.03, 0.045, 0.14, 16), G, 0.14);
    add(new T.CylinderGeometry(0.12, 0.14, 0.09, 24), g('#5a2f16'), 0.045);
    for (const s of [-1, 1]) {
      const h = add(new T.TorusGeometry(0.075, 0.016, 10, 20), G, 0.4);
      h.position.x = s * 0.2;
    }
    cupG.visible = false;
    scene.add(cupG);
  } // 우승하면 드는 금빛 컵
  let sel = -1,
    selT = 0,
    goT = 0;
  const hub = Hub(R),
    hubOn = () => demo && !lesson && sel < 0 && $('panel').hidden;
  const veil = new T.Mesh(
    new T.PlaneGeometry(16, 9),
    new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.6, depthWrite: false }),
  );
  veil.position.set(0, 2, 5.3);
  veil.visible = false;
  scene.add(veil);
  const pickFrame = (dt) => {
    selT += dt;
    const tall = vh > vw,
      back = [0, 1, 2, 3].filter((i) => i !== sel);
    for (let i = 0; i < 6; i++) {
      const d = dolls[i];
      if (i > 3) {
        d.g.visible = d.shadow.visible = false;
        continue;
      }
      const on = i === sel,
        n = back.indexOf(i),
        x = on
          ? 0
          : tall
            ? [-0.82, 0.74, 1.3][n]
            : [-2.1, -1.15, 1.15, 2.1][i < sel ? (sel === 1 ? 1 : i) : i === sel + 1 && sel > 0 ? 2 : i === 1 ? 2 : 3],
        z = on ? 5.9 : tall && n === 2 ? 3.9 : 4.7,
        s = on ? (goT > 0 ? 1.32 : 1.2) : 0.95,
        q = d.px == null ? 1 : ez(dt, 11);
      if (d.px == null) {
        d.px = x;
        d.pz = z;
        d.ps = s;
      }
      d.px += (x - d.px) * q;
      d.pz += (z - d.pz) * q;
      d.ps += (s - d.ps) * q;
      const a = STANCE[i] + (on && (goT > 0 || selT < 1.1) ? 'B' : 'A'),
        hop = on && !calm ? (selT < 0.34 ? sin((selT / 0.34) * PI) * 0.16 : 0) : 0;
      d.g.visible = true;
      d.g.scale.setScalar(d.ps);
      d.g.position.set(d.px, hop, d.pz);
      d.yaw = on ? 0.1 : -d.px * 0.12;
      d.g.rotation.y = d.yaw;
      d.update(dt, a, {
        sp: 0,
        fwd: 0,
        side: 0,
        air: hop,
        tilt: 0,
        t: clock + i,
        fast: false,
        mood: on ? (selT < 1.1 || goT > 0 ? 'joy' : 'smile') : 'calm',
      });
      d.shadow.visible = true;
      d.shadow.position.set(d.px, 0.043, d.pz);
    }
    const k = AURA[ULT[sel]];
    veil.visible = true;
    veil.material.color.set(k[0]);
    if (!calm && Math.random() < 0.5) {
      const a = Math.random() * PI * 2;
      burst(cos(a) * 0.6, 0.1 + Math.random() * 0.4, 5.9 + sin(a) * 0.3, 1, [k[1], k[2]], 1.5, 0.9);
    }
    if (goT > 0 && (goT -= dt) <= 0) {
      goT = 0;
      $('pick').classList.remove('go1');
      picked();
    }
  };
  // ---- 교실에 서는 선수 ---- [인형, x, 앞 자세, 자세, 뜬 높이, 돌린 정도, 공, 짚을 곳]
  const spot1 = sprite(
      Player.canvas(128, 128, (g) => {
        g.lineWidth = 11;
        g.strokeStyle = '#7a1c0c';
        g.beginPath();
        g.arc(64, 64, 48, 0, 7);
        g.stroke();
        g.lineWidth = 6;
        g.strokeStyle = '#ffd21f';
        g.stroke();
      }),
    ),
    nums = [1, 2, 3].map((n) =>
      sprite(
        Player.canvas(96, 96, (g) => {
          g.fillStyle = '#ffd21f';
          g.beginPath();
          g.arc(48, 48, 44, 0, 7);
          g.fill();
          g.fillStyle = '#10241d';
          g.font = '66px "Do Hyeon",sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(n, 48, 52);
        }),
      ),
    ),
    sp1 = new T.Vector3(),
    sp2 = new T.Vector3();
  function classFigs() {
    const c = CH[lesson],
      fig = (d, x, s) => [d, x, s[5], s[0], s[6] || 0, s[4], s[3], s[2]];
    if (step1 === 3) return [[0, 0, 'cheer', 'cheer', 0, 0.1, '', '']];
    if (step1 === 2) {
      if (right === null) return [[0, 0, 'akimbo', 'akimbo', 0, 0.15, '', '']];
      const [, a, b] = c.pic;
      return [0, 1].map((i) => {
        const q = i === right ? a : b;
        return [i, i ? 0.52 : -0.52, q, q, 0, 0.6, '', ''];
      });
    }
    if (lesson === 'flow') {
      return c.see.map((s, i) => {
        const f = fig(i, [-0.86, -0.08, 0.62][i], s);
        if (page !== i + 1) f[3] = f[2] = page ? 'ready' : s[0];
        if (page && page !== i + 1) f[6] = f[7] = '';
        if (!page && i !== 1) f[6] = '';
        if (!page) f[7] = '';
        return f;
      });
    }
    if (page) return [fig(0, 0, c.see[page - 1])];
    // 첫 장: 모든 동작을 이어서 보여 준다
    const s = c.see[Math.floor(pageT / 0.9) % c.see.length];
    return [[0, 0, s[0], s[0], s[6] || 0, s[4], s[3], '']];
  }
  function classFrame(dt) {
    pageT += dt;
    const z = 5.5,
      L0 = classFigs();
    for (let i = 0; i < 6; i++) if (!L0.some((f) => f[0] === i)) dolls[i].g.visible = dolls[i].shadow.visible = false;
    orb.visible = rim.visible = spot1.visible = false;
    nums.forEach((n) => (n.visible = false));
    for (const [i, x, from, to, up, yaw, at, mk] of L0) {
      const T0 = pageT % 2.8,
        on = T0 > 0.75 || from === to,
        d = dolls[i],
        y = up && on ? up * (calm ? 1 : min(1, (T0 - 0.75) * 6 + (from === to ? 6 : 0))) : 0,
        cheer = step1 === 3 && !calm ? abs(sin(clock * 6)) * 0.12 : 0;
      show4(i, x, y + cheer, z, yaw + spin, on ? to : from, dt, {
        mood: step1 === 3 ? 'joy' : step1 === 2 && $('lW').className ? 'joy' : 'smile',
        fast: on && /smash|Up|Hit|tip/.test(to),
      });
      d.g.updateMatrixWorld(true);
      const B = d.bones,
        mid = (o, a, b) => {
          B[a].getWorldPosition(o);
          return b ? o.add(B[b].getWorldPosition(sp2)).multiplyScalar(0.5) : o;
        };
      if (lesson === 'flow' && !step1) {
        const n = nums[i];
        n.visible = true;
        n.position.set(x, 0.32, z + 0.5);
        n.scale.setScalar(page === i + 1 ? 0.34 : 0.24);
      }
      if (at && (on || at === 'held')) {
        const o = orb.position,
          q = max(0, T0 - 0.75);
        if (at === 'held') mid(o, 'handL').y += 0.13;
        else if (at === 'arm') (mid(o, 'handL', 'foreR'), (o.y += 0.17));
        else if (at === 'up') (mid(o, 'handL', 'handR'), (o.y += 0.25 + min(0.85, q * 1.7)));
        else if (at === 'over') (mid(o, 'handL', 'handR'), (o.y += 0.1));
        else if (at === 'over2') (mid(o, 'handL', 'handR'), (o.y += 0.12 + min(0.5, q * 1.2)));
        else if (at === 'high') o.set(x + 0.1, 2.15, z + 0.1);
        else if (at === 'top') o.set(x + 0.32, 2.42, z + 0.25);
        else if (at === 'hit')
          (mid(o, 'handR'),
            (o.y += 0.1 + min(0.7, q * 1.3)),
            (o.x += sin(yaw + spin) * min(0.8, q)),
            (o.z += cos(yaw + spin) * min(0.8, q)));
        else {
          // 손바닥 앞(palm), 두 손 앞(wall)
          if (at === 'wall') mid(o, 'handL', 'handR');
          else mid(o, 'handR');
          o.x += sin(yaw + spin) * 0.13;
          o.z += cos(yaw + spin) * 0.13;
          o.y += 0.08;
        }
        orb.visible = rim.visible = true;
        orb.scale.setScalar(0.62);
        rim.scale.setScalar(0.62);
        rim.position.copy(o);
      }
      if (mk && on) {
        const o = spot1.position;
        if (mk === 'knee') mid(o, 'shinL', 'shinR');
        else if (mk === 'feet') mid(o, 'footL', 'footR');
        else if (mk === 'arm') mid(o, 'foreL', 'handR');
        else if (mk === 'hands') mid(o, 'handL', 'handR');
        else if (mk === 'elbow') mid(o, 'foreR');
        else if (mk === 'ball') o.copy(orb.position);
        else if (mk === 'eye') mid(o, 'head').y += 0.12;
        else mid(o, mk);
        spot1.visible = true;
        spot1.scale.setScalar((mk === 'hands' ? 0.52 : 0.42) * (1 + (calm ? 0 : sin(clock * 6) * 0.08)));
      }
    }
    hideAll();
    tgt.visible = tgd.visible = false;
    for (const o of [...guards, ...tells]) o.visible = false;
  }
  // 손가락으로 밀면 선수를 돌려 볼 수 있다
  {
    let x0 = null;
    $('lesson').addEventListener('pointerdown', (e) => {
      if (e.target === $('lesson')) x0 = flatXY(e.clientX, e.clientY)[0];
    });
    addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      const x = flatXY(e.clientX, e.clientY)[0];
      spin += (x - x0) * 0.012;
      x0 = x;
    });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => (x0 = null));
  }
  function lobby(dt) {
    if (lesson) return classFrame(dt);
    spot1.visible = false;
    nums.forEach((n) => (n.visible = false));
    // 처음 화면과 결과 화면: 우리 팀이 카메라 앞에 선다
    if (sel >= 0) {
      pickFrame(dt);
      orb.visible = rim.visible = tgt.visible = tgd.visible = false;
      hideAll();
      return;
    }
    const over = !demo,
      z = over ? 4.5 : 5.5,
      both = vh > vw || hubOn(), // 셋이 나란히. 아니면 오른쪽 판을 피해 왼쪽에 선다
      win = happy,
      d0 = dolls[0];
    d0.t += dt;
    for (const i of [3, 4, 5]) dolls[i].g.visible = dolls[i].shadow.visible = false;
    const hop = (i) => (over && win && !calm ? abs(sin(clock * 6 + i)) * 0.2 : 0);
    show4(
      0,
      over ? 0.42 : 0,
      hop(0),
      z,
      over ? -0.1 : 0.12 + (d0.act === 'fist' && d0.t < 1.1 ? sin((d0.t / 1.1) * PI) * -0.4 : 0),
      over ? (win ? 'cheer' : 'sad') : d0.act === 'fist' && d0.t < 1.1 ? STANCE[my.hair] + 'B' : 'spin',
      dt,
      { mood: over ? (win ? 'joy' : 'sad') : d0.t < 1.1 ? 'joy' : 'smile' },
    );
    show4(
      1,
      over ? -0.5 : both ? -0.82 : -1.0,
      hop(1.4),
      z - (over ? 0.15 : 1.1),
      0.35,
      over ? (win ? 'fist' : 'knees') : STANCE[LOOKS[1].hair] + 'A',
      dt,
      { mood: !over ? 'smile' : win ? 'joy' : 'sad' },
    );
    show4(
      2,
      over ? -1.35 : both ? 0.85 : -1.75,
      hop(2.6),
      z - (over ? 0.55 : both ? 1.5 : 2.0),
      over ? 0.3 : both ? -0.3 : 0.45,
      over ? (win ? 'cheer' : 'sad') : STANCE[LOOKS[2].hair] + 'A',
      dt,
      { mood: !over ? 'smile' : win ? 'joy' : 'sad' },
    );
    tgt.visible = tgd.visible = false;
    for (const o of [...guards, ...tells]) o.visible = false;
    const on = !over && !(d0.act === 'fist' && d0.t < 1.1);
    orb.visible = rim.visible = on;
    if (on) {
      d0.bones.handL.getWorldPosition(orb.position);
      orb.position.y += 0.3; // 손끝에서 돌린다
      orb.scale.setScalar(0.5);
      rim.scale.setScalar(0.5);
      // 진짜 배구공 크기. 경기와 연습에서만 크게 그린다
      rim.position.copy(orb.position);
      orb.rotation.y += calm ? 0 : dt * 7;
    }
    hideAll();
  }
  const hideAll = () => {
    orb.matrixAutoUpdate = true;
    orbS.visible =
      trail.visible =
      goal.visible =
      core.visible =
      shrink.visible =
      mark.visible =
      mine.visible =
      arrow.visible =
      pop.visible =
      beads[0].visible =
      beads[1].visible =
      beads[2].visible =
      tim.visible =
      tz.visible =
      dots[0].visible =
      dots[1].visible =
      dots[2].visible =
      dots[3].visible =
      gapR.visible =
      gapD.visible =
      gapA.visible =
      aimR.visible =
      aimD.visible =
      dent.visible =
        false;
  };
  const bend = new T.Matrix4(),
    hq = new T.Quaternion();
  function ball(dt, v, b) {
    // 공, 그림자, 꼬리
    const st = min(0.32, max(0, v - 9) * 0.03);
    rim.position.copy(orb.position);
    if (v > 1) {
      hw.set(b.vx, b.vy, b.vz).normalize();
      rim.quaternion.setFromUnitVectors(o3.up, hw);
    }
    rim.scale.set(1 - st * 0.35, 1 + st, 1 - st * 0.35);
    orb.rotation.x += b.vz * dt * 2;
    orb.rotation.z -= b.vx * dt * 2;
    orbS.position.set(orb.position.x, 0.044, orb.position.z);
    orbS.scale.setScalar(1 + b.y * 0.07);
    orbS.material.opacity = max(0.45, 1 - b.y * 0.08);
    if (freeze <= 0) squash *= Math.exp(-dt * 13);
    {
      const k = (1 + squash * 0.35) * (intro > 1.07 ? 0.58 : 1);
      orb.scale.setScalar(k);
      rim.scale.multiplyScalar(k);
      const flat = smack && squash > 0.04 && v > 1;
      orb.matrixAutoUpdate = !flat;
      if (flat) {
        // 멈춘 동안은 날아갈 방향으로 납작하게, 풀리면 길쭉하게
        const l = freeze > 0 ? 0.6 : 1 + squash * 0.5,
          w = freeze > 0 ? 1.2 : 1 - squash * 0.18;
        rim.scale.set(w, l, w);
        orb.scale.setScalar(1);
        orb.updateMatrix();
        orb.matrix.setPosition(0, 0, 0);
        bend.makeRotationFromQuaternion(hq.copy(rim.quaternion).invert());
        orb.matrix.premultiply(bend);
        bend.compose(orb.position, rim.quaternion, rim.scale);
        orb.matrix.premultiply(bend);
        orb.matrixWorldNeedsUpdate = true;
      }
    }
    // 선수 소개 때는 진짜 크기
    dent.life -= dt;
    dent.visible = dent.life > 0;
    if (dent.visible) {
      dent.scale.setScalar(1.7);
      dent.material.opacity = min(1, dent.life);
    }
    hot -= dt;
    // 꼬리는 지나온 시간으로 잰다. 1초에 몇 번 그리는 휴대폰이든 길이가 같다
    past.unshift([orb.position.x, orb.position.y, orb.position.z, clock]);
    while (past.length > 2 && past[past.length - 2][3] < clock - TR / 60) past.pop();
    trail.visible = v > 4 && past.length > 2;
    trail.material.opacity = hot > 0 ? 1 : 0.32;
    if (trail.visible) {
      const wd = hot > 0 ? 0.24 : 0.11;
      let j = 0;
      const way = Array.from({ length: TR + 1 }, (_, i) => {
        const t = clock - i / 60;
        while (j < past.length - 2 && past[j + 1][3] > t) j++;
        const a = past[j],
          c = past[j + 1],
          f = max(0, min(1, (a[3] - t) / (a[3] - c[3] || 1)));
        return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f];
      });
      for (let i = 0; i < TR; i++) {
        const a = way[i],
          c = way[i + 1],
          q = way[max(0, i - 1)];
        hw.set(q[0] - c[0], q[1] - c[1], q[2] - c[2]);
        rv.set(cam.position.x - a[0], cam.position.y - a[1], cam.position.z - a[2]);
        hw.cross(rv)
          .normalize()
          .multiplyScalar(wd * (1 - i / TR) * min(1, 0.35 + i * 0.3));
        tpv.set([a[0] + hw.x, a[1] + hw.y, a[2] + hw.z, a[0] - hw.x, a[1] - hw.y, a[2] - hw.z], i * 6);
      }
      tg.attributes.position.needsUpdate = true;
    }
  }
  function sparks(dt) {
    for (let i = 0; i < NB; i++) {
      const q = bits[i];
      if (q.life > 0) {
        q.life -= dt;
        q.v.y -= 7 * dt;
        q.v.multiplyScalar(1 - dt * 1.2);
        q.p.addScaledVector(q.v, dt);
        q.r += dt * 8;
        if (q.p.y < 0.05) {
          q.p.y = 0.05;
          q.v.set(0, 0, 0);
        }
      }
      o3.position.copy(q.p);
      o3.rotation.set(q.r, q.r * 0.7, 0);
      o3.scale.setScalar(q.life > 0 ? q.s * min(1, q.life * 3) : 0);
      o3.updateMatrix();
      bm.setMatrixAt(i, o3.matrix);
    }
    bm.instanceMatrix.needsUpdate = true;
    for (const s of [flash, shock, ...Object.values(WORD)]) {
      if (s.life <= 0) {
        s.visible = false;
        continue;
      }
      s.life -= dt;
      const q = 1 - max(0, s.life) / s.dur;
      s.visible = true;
      if (s === flash) {
        s.scale.setScalar(s.k * (0.6 + q * 0.6));
        s.material.opacity = 1 - q * 0.6;
      } else if (s === shock) {
        s.scale.setScalar(s.k * (0.4 + q * 1.5));
        s.material.opacity = (1 - q) * 0.9;
      } else {
        const e = s.k * (q < 0.18 ? 0.5 + q * 3.6 : 1.15 - min(0.15, q - 0.18));
        s.scale.set(e * 1.5, e, 1);
        s.material.opacity = min(1, (1 - q) * 4);
      }
    }
  }
  // ---- 마지막 득점 다시 보기 ---- 매치 포인트의 움직임을 적어 두었다가, 상대 코트 쪽에서 느리게 보여 준다
  const rec = { on: false, f: [], ev: [], end: 0 };
  let rep = null;
  const stopRec = () => {
    rec.on = false;
    rec.f = [];
    rec.ev = [];
    rep = null;
    show('replay', false);
  };
  function replay(done, quick) {
    const H = rec.ev.filter((e) => e.k === 'hit'),
      last = H.filter((e) => /spike|tip|block|serve/.test(e.e.type)).pop() || H[H.length - 1],
      t1 = rec.f[rec.f.length - 1].t,
      h = last ? last.t : rec.end,
      p = last && rec.f.find((f) => f.t >= h - 0.02),
      a = p ? p.D[last.e.p] : [0, 0, 3];
    cut.stop();
    past.length = 0;
    hot = 0;
    tense = 0;
    DIM.value = 0.35;
    rep = {
      t: max(rec.f[0].t, h - (quick ? 0.4 : 1.15)),
      end: min(t1, rec.end + (quick ? 0.25 : 0.55)),
      quick,
      h,
      i: 0,
      n: 0,
      done,
      x: a[0],
      z: a[2],
      s: Math.sign(a[2]) || 1,
      first: true,
    };
    for (const i of ['hud', 'touch', 'calls', 'serves']) show(i, false);
    show('replay', true);
    Sound.play('swing');
  }
  function skip() {
    const f = rep && rep.done;
    stopRec();
    DIM.value = 0;
    if (f) f();
  }
  $('replay').onclick = skip;
  function replayFrame(dt) {
    const near = abs(rep.t - rep.h) < 0.22,
      rate = near ? (rep.quick ? 0.3 : 0.2) : rep.t < rep.h ? 0.55 : 0.42,
      d1 = dt * rate;
    rep.t += d1;
    if (rep.t >= rep.end) {
      rep.hold = (rep.hold || 0) + dt;
      if (rep.hold > (rep.quick ? 0.25 : 0.7)) return skip();
      rep.t = rep.end;
    }
    const F = rec.f;
    while (rep.i < F.length - 2 && F[rep.i + 1].t <= rep.t) rep.i++;
    const A = F[rep.i],
      B = F[min(rep.i + 1, F.length - 1)],
      k = B.t > A.t ? max(0, min(1, (rep.t - A.t) / (B.t - A.t))) : 0,
      mix = (a, b) => a + (b - a) * k;
    A.D.forEach((a, i) => {
      const b = B.D[i] || a,
        d = dolls[i],
        st = mix(a[4], b[4]);
      d.g.visible = d.shadow.visible = true;
      d.g.position.set(mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2]));
      d.g.rotation.y = a[3] + Math.atan2(sin(b[3] - a[3]), cos(b[3] - a[3])) * k;
      d.g.scale.set(BIG / Math.sqrt(st), BIG * st, BIG / Math.sqrt(st));
      d.update(rep.first ? 0.5 : d1, a[5], a[6]);
      d.shadow.position.set(d.g.position.x, 0.043, d.g.position.z);
      d.shadow.scale.setScalar(BIG - min(0.55, d.g.position.y * 0.28));
      d.uniforms.flash.value *= Math.exp(-dt * 10);
    });
    orb.visible = rim.visible = orbS.visible = true;
    orb.position.set(mix(A.b[0], B.b[0]), mix(A.b[1], B.b[1]), mix(A.b[2], B.b[2]));
    const T1 = max(1e-3, B.t - A.t),
      v = { vx: (B.b[0] - A.b[0]) / T1, vy: (B.b[1] - A.b[1]) / T1, vz: (B.b[2] - A.b[2]) / T1, y: orb.position.y };
    for (; rep.n < rec.ev.length && rec.ev[rep.n].t <= rep.t; rep.n++) {
      const { t, k, e } = rec.ev[rep.n];
      if (t < rep.t - 0.3) continue;
      past.length = 0;
      if (k === 'hit') {
        const big1 = e.type === 'spike' || e.type === 'block';
        Sound.play(e.type === 'serve' ? 'spike' : e.type === 'over' ? 'recv' : e.type, e.q);
        pow(e.x, e.y, e.z, big1 ? 2.4 : 1);
        squash = 1;
        if (big1) {
          burst(e.x, e.y, e.z, 26, ['#ffffff', '#ffd21f', '#ff8a2b'], 6);
          shake = 0.12;
        }
        hot = e.type === 'spike' ? 1.6 : 0;
      } else if (k === 'floor') {
        Sound.play('floor', e.v);
        burst(e.x, 0.1, e.z, 20, ['#f3dcb8', '#ffffff'], 3.4);
        dent.position.set(e.x, 0.046, e.z);
        dent.life = 1.4;
        shake = 0.1;
      } else Sound.play('net');
    }
    ball(d1, hypot(v.vx, v.vy, v.vz), { ...v });
    sparks(dt * 0.6);
    crowd.hype[0] = max(crowd.hype[0], 0.5);
    crowd.update(dt);
    for (const o of [
      goal,
      core,
      shrink,
      mark,
      mine,
      arrow,
      pop,
      tim,
      tz,
      ...dots,
      aimR,
      aimD,
      tgt,
      tgd,
      gapR,
      gapD,
      gapA,
      ...guards,
      ...tells,
      ...beads,
      ...quake,
    ])
      o.visible = false;
    // 때린 선수를 네트 너머에서 올려다보다가, 공을 따라 고개를 돌린다
    const { x, z, s } = rep,
      sx = x > 0 ? -1 : 1,
      tall = vh > vw,
      after = rep.t > rep.h + 0.1;
    if (after && !rep.cut) rep.cut = rep.first = true; // 때린 다음에는 끝줄 구석에서 날아오는 공을 본다
    if (after) {
      tp.set(-sx * 4.6, 1.7, -s * 11);
      tl.set(orb.position.x * 0.75, 0.9 + orb.position.y * 0.45, orb.position.z * 0.8 - s * 1);
    } else {
      tp.set(x + sx * 2.9, 1.5, -s * 1.7);
      tl.set(x * 0.9 + orb.position.x * 0.1, 1.55 + 0.28 * orb.position.y, z);
    }
    if (rep.first) {
      cp.copy(tp);
      cl.copy(tl);
      rep.first = false;
    }
    cp.lerp(tp, ez(dt, 7));
    cl.lerp(tl, ez(dt, 7));
    cam.position.copy(cp);
    if (shake > 0.002) {
      cam.position.y += (Math.random() - 0.5) * shake;
      shake *= Math.exp(-dt * 8);
    }
    cam.fov = tall ? 72 : 50;
    cam.clearViewOffset();
    cam.lookAt(cl);
    cam.updateProjectionMatrix();
    snap = true;
  }
  // ---- 필살기 장면 ---- 경기를 멈추고, 때리는 몸짓을 가까이서 느리게 보여 준 다음 공을 쏜다
  let cine = null;
  const sky = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        t: { value: 0 },
        asp: { value: 1 },
        hit: { value: 0 },
        kind: { value: 0 },
        a: { value: new T.Color() },
        b: { value: new T.Color() },
        c: { value: new T.Color() },
      },
      vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t,asp,hit,kind;uniform vec3 a,b,c;
    float h(float n){return fract(sin(n*127.1)*43758.5);}
    void main(){vec2 p=vec2(u.x*asp,u.y);float r=length(p),g=atan(p.y,p.x),f=floor(t*16.),v=0.,w=0.;
    float k=floor((g/6.28319+.5)*138.),ray=step(.62,h(k+f*3.))*smoothstep(.25+h(k+f)*.5,.9,r);
    if(kind<.5){float y=p.y*3.+f,z=0.;for(float i=0.;i<3.;i++){float x0=(h(i+f*.5)-.5)*2.6*asp*.6,j=mix(h(floor(y)+i*9.),h(floor(y)+1.+i*9.),fract(y))-.5;z=max(z,smoothstep(.07,.0,abs(p.x-x0-j*.55)));}v=ray*.8;w=z;}
    else if(kind<1.5){vec2 q=mat2(.8,.6,-.6,.8)*p;float l=floor(q.x*16.),s=fract(q.y*.5+t*(1.6+h(l)*1.8)+h(l*3.));v=smoothstep(.35,1.,s)*step(.35,h(l+7.));w=smoothstep(.9,1.,s)*step(.5,h(l+7.));}
    else if(kind<2.5){float s=sin(g*5.+log(r+.05)*7.-t*15.);v=smoothstep(.1,.5,s);w=smoothstep(.86,.95,s);}
    else{float s=fract(r*2.6-t*3.6+.06*sin(g*14.));v=smoothstep(.45,.6,s);w=smoothstep(.88,.94,s);v=max(v,ray*.7);}
    vec3 o=mix(a,b,v*.85);o=mix(o,c,w);o=mix(o,b,smoothstep(.75,.0,r)*.55);o=mix(o,vec3(1.),hit*smoothstep(1.6,.0,r));
    gl_FragColor=vec4(o,step(r,t*7.));}`,
    }),
  );
  sky.visible = false;
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  scene.add(sky);
  const halo = sprite(star, true);
  halo.renderOrder = 4;
  const HITAT = 1.25,
    CEND = 1.62;
  function startCine(e, rest) {
    const p = m.players[e.p],
      k0 = AURA[e.ult] || AURA.ace,
      fx = Career.FX[career.fx][1],
      k = fx ? [...fx, k0[3]] : k0,
      u = sky.material.uniforms;
    cine = { e, rest, p, t: 0, n: 0, k, dim: DIM.value, side: p.x > 0 ? -1 : 1 };
    u.a.value.set(k[0]);
    u.b.value.set(k[1]);
    u.c.value.set(k[2]);
    u.kind.value = k[3];
    u.hit.value = 0;
    cut.stop();
    past.length = 0;
    white = 0.1;
    for (const w of Object.values(WORD)) w.life = 0;
    $('ultT').textContent = SKILL[ULT.indexOf(e.ult)][0] + '!';
    document.body.classList.add('cine');
    Sound.play('ult');
    Sound.play('swing');
    Music.dip();
  }
  function endCine() {
    sky.visible = halo.visible = false;
    document.body.classList.remove('cine', 'boom');
    DIM.value = cine.dim;
    for (const d of dolls) d.g.visible = d.shadow.visible = true;
    const q = cine.rest;
    cine = null;
    snap = true;
    blendB = 0;
    past.length = 0;
    latch.hit = latch.tip = 0;
    for (const e of q) ON[e.k] && ON[e.k](e);
    if (hot <= 0) hot = 0.8;
    flame = 1.2;
    slow = 0.3;
    rush = 0.35;
  }
  function cineFrame(dt) {
    const C = cine,
      { p, e, k } = C,
      d = dolls[p.id],
      t0 = C.t,
      tall = vh > vw;
    C.t += dt;
    const t = C.t,
      up = min(1, t / HITAT),
      boom = t >= HITAT;
    if (t >= CEND) {
      endCine();
      return;
    }
    for (const q of dolls) q.g.visible = q.shadow.visible = q === d;
    for (const o of [
      goal,
      core,
      shrink,
      mark,
      mine,
      arrow,
      pop,
      tim,
      tz,
      ...dots,
      aimR,
      aimD,
      trail,
      orbS,
      gapR,
      gapD,
      gapA,
      ...guards,
      ...tells,
      ...beads,
      ...quake,
    ])
      o.visible = false;
    $('fx').classList.remove('focus');
    air0 = false;
    // 몸: 활처럼 젖혔다가 천천히 팔을 휘두르고, 닿는 순간 멈춘다
    const y = p.y + sin(up * PI * 0.5) * 0.12,
      a = t < 0.7 ? 'wind' : t < HITAT ? 'tip' : 'smash';
    d.g.position.set(p.x, y, p.z);
    d.yaw += (PI + C.side * (t < 0.7 ? -0.25 : 0.1) - d.yaw) * ez(dt, 6);
    d.g.rotation.y = d.yaw;
    d.g.scale.setScalar(BIG);
    d.mood = 'grit';
    d.update(boom ? dt * 0.25 : dt * (t < 0.7 ? 0.6 : 0.42), a, {
      sp: 0,
      fwd: 0,
      side: 0,
      air: max(0.3, y),
      vy: 0,
      tilt: 0,
      land: 0,
      fast: false,
      t: clock,
      mood: 'grit',
      look: [0, 0.04],
    });
    d.g.updateMatrixWorld(true);
    // 공: 위에서 천천히 내려와 손바닥에 닿는다
    d.bones.handR.getWorldPosition(hw);
    hw.y += 0.2;
    hw.z -= 0.16;
    const u = max(0, min(1, (t - 0.55) / (HITAT - 0.55))),
      fall = (1 - up) * 1.1;
    if (!C.bp) C.bp = orb.position.clone();
    C.bp.set(
      e.x + (hw.x - e.x) * u,
      max(e.y, y + 2.45) + fall + (hw.y - max(e.y, y + 2.45)) * u,
      e.z - 0.15 + (hw.z - e.z + 0.15) * u,
    );
    orb.visible = rim.visible = true;
    orb.position.copy(C.bp);
    if (boom) {
      const s = (t - HITAT) / (CEND - HITAT);
      orb.position.z -= s * s * 1.6;
      orb.position.y -= s * s * 0.5;
    }
    const sq = boom ? 1 + 0.28 * Math.exp(-(t - HITAT) * 9) : 1;
    orb.scale.setScalar(sq);
    rim.scale.setScalar(sq);
    rim.position.copy(orb.position);
    orb.rotation.x -= dt * (boom ? 40 : 7);
    halo.visible = true;
    halo.position.copy(orb.position);
    halo.scale.setScalar((boom ? 2.6 : 0.7 + up * 1.1) * (1 + 0.12 * sin(clock * 40)));
    halo.material.color.set(k[1]);
    halo.material.opacity = boom ? 1 : 0.35 + up * 0.5;
    // 기운: 몸을 감고 올라오는 불티, 손끝의 꼬리
    if ((C.n += dt) > 0.03) {
      C.n = 0;
      const g = clock * 9;
      for (const s of [0, PI])
        burst(p.x + cos(g + s) * 0.55, y + 0.3 + ((t * 1.7) % 1.7), p.z + sin(g + s) * 0.55, 1, [k[1], k[2]], 1.2, 1);
      if (t > 0.7) burst(hw.x, hw.y - 0.1, hw.z, 2, [k[1], k[2], '#ffffff'], 1, 1.1);
    }
    if (t0 < 0.7 && t >= 0.7) {
      Sound.play('swing');
      Sound.play('rise');
    }
    if (t0 < HITAT && boom) {
      e.shown = true;
      ON.hit(e);
      WORD.fire.life = WORD.spike.life = 0;
      freeze = slow = rush = 0;
      shake = 0.16;
      white = 0.14;
      document.body.classList.add('boom');
      {
        const w = WORD.big;
        w.k = tall ? 0.6 : 1.1;
        w.position.set(p.x + (tall ? 0 : C.side * 0.9), y + 2.7, p.z - 0.3);
      }
      pow(orb.position.x, orb.position.y, orb.position.z, 3);
      burst(orb.position.x, orb.position.y, orb.position.z, 50, [k[1], k[2], '#ffffff'], 9, 1.3);
    }
    // 카메라: 얼굴 → 휘두르는 팔 → 닿는 순간 당겨 잡기
    const s = C.side,
      near = tall ? 1.12 : 1;
    if (t < 0.7) {
      const q = t / 0.7;
      tp.set(p.x + s * (1.15 - q * 0.35), y + 1.5 - q * 0.12, p.z - (2.0 - q * 0.35) * near);
      tl.set(p.x, y + 1.78, p.z);
    } else {
      const q = min(1, (t - 0.7) / (HITAT - 0.7));
      tp.set(p.x - s * (0.9 + q * 0.5), y + 1.05, p.z - (2.7 - q * 0.45) * near);
      tl.set(p.x, y + 2.02 + q * 0.12, p.z - 0.1);
      if (!C.cut) {
        C.cut = true;
        cp.copy(tp);
        cl.copy(tl);
        white = 0.06;
      }
    }
    if (!t0) {
      cp.copy(tp);
      cl.copy(tl);
    }
    cp.lerp(tp, ez(dt, 10));
    cl.lerp(tl, ez(dt, 10));
    cam.position.copy(cp);
    if (shake > 0.002) {
      cam.position.x += (Math.random() - 0.5) * shake;
      cam.position.y += (Math.random() - 0.5) * shake;
      shake *= Math.exp(-dt * 7);
    }
    cam.fov = tall ? 46 : 40;
    cam.clearViewOffset();
    cam.lookAt(cl);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    {
      const D = 4.2,
        H = 2 * D * Math.tan((cam.fov * PI) / 360) * 1.25;
      cam.getWorldDirection(rv);
      sky.position.copy(cam.position).addScaledVector(rv, D);
      sky.quaternion.copy(cam.quaternion);
      sky.scale.set(H * cam.aspect, H, 1);
      const U = sky.material.uniforms;
      U.t.value = t;
      U.asp.value = cam.aspect;
      U.hit.value = boom ? Math.exp(-(t - HITAT) * 7) : 0;
      sky.visible = true;
    }
    sparks(dt * 0.7);
    crowd.update(dt);
  }
  function draw(dt) {
    cupG.visible = champ && !demo && !playing;
    if (cupG.visible) {
      const p = dolls[0].g.position;
      cupG.position.set(p.x, p.y + 1.76, p.z + 0.02);
      cupG.rotation.y = clock * 1.4;
      if (Math.random() < 0.3)
        burst(p.x + (Math.random() - 0.5) * 3, 3.2, p.z, 1, ['#ffd21f', '#ff7a59', '#6fa8ff', '#ffffff'], 1.6, 1.1);
    }
    const b = m.ball;
    umpT -= dt;
    const side = umpS ? 'R' : 'L';
    ump.whistle(umpT > 0);
    ump.update(dt, umpT <= 0 || umpT > 1.65 ? 'stand' : !umpC ? 'signal' + side : umpC === 'out' ? 'out' : 'in' + side, {
      sp: 0,
      fwd: 0,
      side: 0,
      air: 0,
      tilt: 0,
      t: clock,
      look: [umpT > 0 ? (umpS ? -0.6 : 0.6) : max(-0.9, min(0.9, b.z * 0.12)), 0],
    });
    if (demo || m.phase === 'over') lobby(dt);
    else {
      orb.visible = rim.visible = orbS.visible = true;
      const snapF =
        rec.on && m.phase !== 'serve' && !(m.phase === 'point' && m.phaseT > 0.9) ? { t: m.time, D: [], b: null } : null;
      for (const P0 of m.players) {
        const line = intro > 1.07,
          p = line
            ? { ...P0, x: P0.team ? P0.x : [-0.42, 0.5, -1.25][P0.id], z: P0.team ? P0.z : [5.4, 5.8, 6.1][P0.id], vx: 0, vz: 0 }
            : P0,
          d = dolls[p.id];
        d.t += dt;
        d.land -= dt;
        d.g.visible = d.shadow.visible = true;
        const a = pose(p, d),
          sp = hypot(p.vx, p.vz),
          s = p.s,
          base = p.team ? 0 : PI,
          look = m.phase === 'rally' ? Math.atan2(b.x - p.x, b.z - p.z || -s) : base,
          wrap = (v) => Math.atan2(sin(v), cos(v));
        const lim = m.phase === 'rally' && m.lastTeam === p.team ? 0.5 : 1.0; // 우리 편이 공을 다룰 때는 몸은 네트 쪽, 고개만 공을 따라간다
        let want = base + max(-lim, min(lim, wrap(look - base))) * (p.y > 0.02 ? 0.3 : 1);
        if (a === 'wind' || a === 'smash')
          want = base - 0.15 + (p.y > 0 && sp > 0.8 ? max(-0.5, min(0.5, wrap(Math.atan2(p.vx, p.vz) - base) * 0.35)) : 0);
        // 날아가는 쪽으로 몸이 돈다
        const aimed = m.phase === 'rally' && m.plan && m.plan.who === p && m.plan.course;
        if (aimed && m.plan.tc - m.time < 1.2) want = aimed.tell * 0.85; // 상대는 때릴 쪽으로 몸을 돌린다 (가끔 거꾸로)
        if (a === 'dive') want = p.slide ? (d.lay = Math.atan2(p.slide.x, p.slide.z)) : (d.lay ?? d.yaw);
        else d.lay = null;
        // 몸을 날린 쪽을 끝까지 본다
        if ((a === 'cheer' || a === 'fist') && p.team === 0 && m.phase === 'point' && !m.drill) want = 0;
        d.yaw += wrap(want - d.yaw) * ez(dt, 12);
        const hop = a === 'cheer' && !calm ? abs(sin(d.t * 7)) * 0.24 : 0,
          y = p.y + hop,
          fx = sin(d.yaw),
          fz = cos(d.yaw),
          n = sp || 1,
          dl = hypot(b.x - p.x, b.z - p.z);
        d.tilt += ((a === 'dive' ? 1 : 0) - d.tilt) * ez(dt, a === 'dive' ? 20 : 8);
        if (d.t > 1 && m.phase !== 'point') d.mood = line ? 'smile' : p.y > 0.05 ? 'grit' : 'calm';
        d.push = (d.push || 0) * Math.exp(-dt * 6);
        const fl = d.uniforms.flash;
        fl.value = fl.value < 0.02 ? 0 : fl.value * Math.exp(-dt * 16);
        d.g.position.set(p.x, y, p.z + d.push * s);
        d.g.rotation.y = d.yaw;
        d.g.rotation.z = d.lean = (d.lean || 0) + ((p.guard && p.y > 0.02 ? p.guard.g * 0.26 : 0) - (d.lean || 0)) * ez(dt, 14); // 막을 쪽으로 기운다
        {
          const w = calm
            ? 1
            : p.y > 0.02
              ? 1 + max(-0.02, min(0.16, abs(p.vy) * 0.028 - 0.02))
              : d.land > 0
                ? 0.8
                : a === 'crouch'
                  ? 0.9
                  : 1;
          d.st += (w - d.st) * ez(dt, p.y > 0.02 ? 16 : 24);
          d.g.scale.set(BIG / Math.sqrt(d.st), BIG * d.st, BIG / Math.sqrt(d.st));
        }
        if (p.slide && Math.random() < 0.8) burst(p.x, 0.08, p.z, 2, ['#f3dcb8', '#ffffff'], 1.8, 0.9);
        const q = {
          sp: a === 'dive' ? 0 : sp,
          fwd: sp > 0.2 ? (p.vx * fx + p.vz * fz) / n : 0,
          side: sp > 0.2 ? (p.vx * fz - p.vz * fx) / n : 0,
          air: y,
          vy: p.y > 0 ? p.vy : 0,
          tilt: d.tilt,
          land: d.land,
          fast: /smash|setUp|bumpUp|tip|follow|under(Hit|Up)/.test(a),
          t: clock,
          mood: d.mood || 'calm',
          look:
            m.phase === 'rally' && a !== 'dive'
              ? [max(-1, min(1, wrap(look - d.yaw))), max(-0.4, min(0.45, Math.atan2(b.y - y - 1.6, dl + 0.5) * 0.6))]
              : null,
        };
        d.update(dt, a, q);
        if (snapF) snapF.D[p.id] = [p.x, y, p.z, d.yaw, d.st, a, q];
        d.shadow.position.set(p.x, 0.043, p.z);
        d.shadow.scale.setScalar(BIG - min(0.55, y * 0.28));
      }
      bw.set(b.x, b.y + 0.03, b.z);
      if (m.phase === 'serve' && m.held !== false) {
        const d = dolls[intro > 1.07 ? 0 : m.server.id];
        d.g.updateMatrixWorld(true);
        d.bones.handL.getWorldPosition(bw);
        bw.y += intro > 1.07 ? 0.1 : 0.21;
        if (intro > 1.07) bw.x += 0.06;
        if (intro <= 1.07) bw.z -= m.server.s * 0.05;
        blendB = 1;
        orb.position.copy(bw);
      } else {
        blendB *= Math.exp(-dt * 22);
        orb.position.lerp(bw, 1 - blendB);
      }
      if (snapF && (!rec.f.length || snapF.t > rec.f[rec.f.length - 1].t + 1e-4)) {
        snapF.b = orb.position.toArray();
        rec.f.push(snapF);
        while (rec.f[0].t < m.time - 5) rec.f.shift();
      }
      if (m.phase === 'serve') {
        rec.f.length = rec.ev.length = 0;
        rec.on = playing && !m.drill;
      }
      ball(dt, m.phase === 'serve' ? 0 : hypot(b.vx, b.vy, b.vz), b);
      const c = playing ? m.cue(0) : null,
        l = m.land,
        me = m.players[0];
      button(c);
      {
        const g = m.drill && m.drill.tg;
        tgt.visible = tgd.visible = !!g;
        if (g) {
          for (const o of [tgt, tgd]) {
            o.position.x = g.x;
            o.position.z = g.z;
            o.scale.setScalar(g.r * (1 + sin(clock * 5) * 0.03));
          }
        }
      }
      {
        // 긴장감: 랠리가 길거나 매치 포인트면 음악이 커지고 체육관이 어두워진다
        const mp = !m.drill && m.winner < 0 && max(...m.score) >= m.target - 1,
          to =
            m.drill || intro > 0
              ? 0
              : m.phase === 'rally'
                ? max(mp ? 0.4 : 0, min(1, (m.rally - 5) / 15))
                : mp && m.phase === 'serve'
                  ? 0.4
                  : 0;
        tense += (to - tense) * ez(dt, to > tense ? 1.6 : 2.4);
        DIM.value = tense * 0.6;
        Music.tension(tense < 0.02 ? 0 : tense);
        const e = $('edge');
        e.style.opacity = tense < 0.05 ? 0 : min(1, tense * 1.1) * (calm ? 0.7 : 0.72 + 0.28 * sin(clock * (4 + tense * 6)));
      }
      if (m.caller && m.caller === callP && m.phase === 'rally') {
        const w = WORD.mine;
        w.life = 0.3;
        w.dur = 0.5;
        w.k = 1.25 + 0.12 * sin(clock * 14);
        w.position.set(callP.x, callP.y + 2.95, callP.z);
      }
      if (net)
        for (const g of sigs) {
          // 신호는 보낸 선수의 머리 위에
          if (!g || clock > g.till) continue;
          const q = m.players[g.p];
          WORD[g.w].position.set(q.x, q.y + 2.95, q.z);
        }
      if (net && m.phase !== 'point' && !(sigs[1] && clock < sigs[1].till)) {
        // 어느 선수가 친구인지 늘 보이게
        const q = m.players[net.vs ? TEAM : 1],
          w = WORD.pal;
        w.life = 0.3;
        w.dur = 0.5;
        w.k = 1;
        w.position.set(q.x, q.y + 2.75, q.z);
      }
      if (me.ult && m.phase !== 'point')
        burst(
          me.x + (Math.random() - 0.5) * 0.7,
          0.2 + me.y + Math.random() * 1.8,
          me.z,
          2,
          ['#ffd21f', '#ff7a1a', '#ffffff'],
          1.4,
          1.1,
        );
      goal.visible = core.visible = shrink.visible = !!c && !c.out;
      mine.visible = arrow.visible = intro <= 0 && m.phase !== 'point';
      {
        const q = mySv() ? m.server : me;
        mine.position.set(q.x, 0.045, q.z);
        arrow.position.set(q.x, q.y + 2.5 + sin(clock * 5) * 0.05, q.z);
      }
      arrow.rotation.y = clock * 2;
      if (goal.visible) {
        for (const o of [goal, core, shrink]) {
          o.position.x = c.x;
          o.position.z = c.z;
        }
        const s = 0.6 + max(0, min(1.3, c.in)) * 1.9,
          k = glow(c.armed ? 0 : c.g);
        shrink.visible = !c.armed && c.type !== 'set' && !(c.type === 'attack' && me.y > 0);
        shrink.scale.setScalar(s);
        shrink.material.color.set(k);
        core.material.color.set(k);
        goal.material.color.set(c.type === 'attack' && !c.armed && me.y <= 0 ? glow(3) : '#ffffff');
        core.visible = c.armed || (c.g === 3 && !(c.type === 'attack' && me.y > 0));
        core.material.opacity = c.armed ? 0.4 : 0.85;
        mine.visible = false;
      }
      {
        // 토스는 박자: 구슬 두 개가 차례로 켜지고, 세 번째가 빨강일 때 누른다
        const on = goal.visible && c.type === 'set' && !c.armed,
          n = !on ? 0 : c.g === 3 ? 3 : c.in < 0 ? 2 : c.in < 0.42 ? 2 : c.in < 0.74 ? 1 : 0;
        if (n > beat) Sound.play('beat', n - 1);
        beat = n;
        beads.forEach((q, i) => {
          q.visible = on;
          if (!on) return;
          const lit = i < n,
            last = i === 2;
          q.position.set(me.x + (i - 1) * 0.62, me.y + 3.05, me.z);
          q.scale.setScalar(last ? (n === 3 ? 0.95 : 0.62) : lit ? 0.56 : 0.42);
          q.material.color.set(last && n === 3 ? glow(3) : lit ? YEL : '#ffffff');
          q.material.opacity = lit ? 1 : 0.8;
        });
      }
      if ((glit -= dt) > 0 && Math.random() < 0.7)
        burst(orb.position.x, orb.position.y, orb.position.z, 1, ['#ffd21f', '#ff8ac0', '#7fd8ff', '#ffffff'], 1.2, 1.1);
      if ((flame -= dt) > 0)
        burst(orb.position.x, orb.position.y, orb.position.z, 3, ['#ff3a16', '#ff9a1f', '#ffd21f'], 1.6, 1.5);
      for (const q of quake) {
        q.life -= dt;
        q.visible = q.life > 0;
        if (q.visible) {
          const u = 1 - q.life / 0.42;
          q.scale.setScalar(q.k * (0.35 + u * 1.5));
          q.material.opacity = (1 - u) * 0.8;
        }
      }
      pop.life -= dt;
      pop.visible = pop.life > 0;
      if (pop.visible) {
        const q = 1 - pop.life / 0.32;
        pop.scale.setScalar(0.6 + q * 1.1);
        pop.material.opacity = 1 - q;
      }
      {
        const air = c && c.type === 'attack' && me.y > 0 && !c.armed && c.lead > -0.02;
        // 점 네 개가 공으로 모여든다. 하나로 합쳐져 빨갛게 커지는 때가 가장 좋은 때다
        const hit = !!air && c.g === 3,
          gap = air ? max(0, c.lead - 0.075 * (1 + m.level.ease)) : 0;
        tim.visible = hit;
        tz.visible = !!air && !hit;
        aimT = hit ? aimT + dt : 0;
        if (air) {
          ax.setFromMatrixColumn(cam.matrixWorld, 0);
          ay.setFromMatrixColumn(cam.matrixWorld, 1);
          tz.position.copy(orb.position);
          tz.scale.setScalar(1.05);
          tz.material.opacity = 0.7;
          tim.position.copy(orb.position);
          tim.scale.setScalar(1.35 + (calm ? 0 : 0.9 * Math.exp(-aimT * 14)));
          tim.material.color.set(glow(3));
        }
        dots.forEach((o, i) => {
          o.visible = !!air && !hit;
          if (!o.visible) return;
          const r = 0.12 + gap * 4.8,
            q = [0, PI, PI * 1.33, PI * 1.67][i]; // 위쪽은 점수판에 가리니 양옆과 아래에서 모인다
          o.position
            .copy(orb.position)
            .addScaledVector(ax, cos(q) * r)
            .addScaledVector(ay, sin(q) * r);
          o.scale.setScalar(0.36);
          o.material.color.set(YEL);
        });
        if (!!air !== air0) {
          air0 = !!air;
          $('fx').classList.toggle('focus', air0);
          if (air0) Sound.play('heart');
        }
      } // 스파이크는 긴장감: 뜨면 주변이 어두워지고 조준 틀이 공에 조여든다
      {
        const st = c && c.type === 'set' && c.in < 0.9,
          sv = mySv() && m.phaseT > 0.7,
          at = c && c.type === 'attack' && c.in < 1.1,
          dmp = st && m.drill && m.drill.k === 'dump';
        aimR.visible = aimD.visible = !!(playing && (sv || at || st));
        if (aimR.visible) {
          const x =
              st && !dmp && abs(me.mx) <= 0.3
                ? m.setX(me)
                : max(-W + 0.4, min(W - 0.4, (sv ? m.server : me).mx * (st && !dmp ? 3.4 : 3.7))),
            z = st
              ? dmp
                ? -max(1.5, min(4, 2.7 - me.mz * 1.3))
                : 1.45
              : sv
                ? -m.depth(7.6, m.server.mz)
                : -max(2.6, min(L - 0.3, 6.1 - me.mz * 2.3)),
            k = ez(dt, 16);
          aimR.position.x += (x - aimR.position.x) * k;
          aimR.position.z += (z - aimR.position.z) * k;
          aimD.position.x = aimR.position.x;
          aimD.position.z = aimR.position.z;
          aimR.scale.setScalar(1 + sin(clock * 9) * 0.1);
        }
      }
      {
        const g = playing && m.phase === 'rally' && me.y > 0 && m.plan && m.plan.who === me && !(c && c.armed) && m.plan.gap;
        gapR.visible = gapD.visible = gapA.visible = !!g;
        if (g) {
          if (g !== gapOn) Sound.play('tick');
          const on = m.atHole(me),
            k = 1 + (calm ? 0 : sin(clock * 11) * 0.05);
          for (const o of [gapR, gapD]) {
            o.position.x = g.x;
            o.position.z = g.z;
            o.scale.setScalar(k);
            o.material.color.set(on ? YEL : SKY);
          }
          gapD.material.opacity = on ? 0.75 : 0.35;
          gapA.position.set(g.x, 1.35 + (calm ? 0 : abs(sin(clock * 7)) * 0.25), g.z);
          gapA.scale.setScalar(on ? 1.25 : 1);
          gapA.material.color.set(on ? YEL : SKY);
        }
        gapOn = g;
      } // 빈 곳은 뜬 동안만 보인다. 제대로 겨누면 노랗게 찬다
      {
        const g = playing && me.guard;
        guards.forEach((o, i) => {
          o.visible = !!g;
          if (!g) return;
          const on = g.g === i - 1;
          o.position.set(g.x + (i - 1) * 0.85, 2.95, 0.3);
          o.scale.setScalar(on ? 0.85 : 0.58);
          o.material.color.set(on ? YEL : '#ffffff');
          o.material.opacity = on ? 1 : 0.88;
        });
        const f =
          playing &&
          (m.level.assist === 2 || (m.drill && m.drill.k === 'block')) &&
          g &&
          m.plan &&
          m.plan.course &&
          m.plan.tc - m.time < 1.2
            ? m.plan
            : null;
        tells.forEach((o, i) => {
          o.visible = !!f && f.course.tell === i - 1;
          if (o.visible) {
            o.position.set(f.who.x, f.who.y + 3, f.who.z + 0.3);
            o.scale.setScalar(0.62 + (calm ? 0 : sin(clock * 12) * 0.06));
          }
        });
      }
      mark.visible = !!l && m.phase === 'rally' && !goal.visible;
      if (mark.visible) {
        mark.position.x = l.x;
        mark.position.z = l.z;
        mark.material.color.set(l.out ? '#6b5a50' : l.team ? '#2450c4' : '#ffffff');
      }
    }
    sparks(dt);
    const h = netU.hit.value;
    h.z = abs(h.z) < 0.004 ? 0 : h.z * Math.exp(-dt * 3.5) * (calm ? 0.5 : 1);
    crowd.update(dt);
    Sound.crowd(demo ? 0.12 : 0.25 + 0.6 * max(...crowd.hype) + 0.7 * tense);
  }
  // 화면에 작게 보이는 선수는 덜 촘촘하게 그린다. 1m 가 몇 점으로 보이는지로 정한다
  const tiny = [];
  function detail() {
    const k = R.domElement.height / 2 / Math.tan((cam.fov * PI) / 360);
    [...dolls, ump].forEach((d, i) => {
      const n = k / d.g.position.distanceTo(cam.position);
      d.distant((tiny[i] = n < (tiny[i] ? 150 : 130)));
    });
  }
  let inV = 0,
    last = performance.now(),
    due = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    // 1초에 120번 바뀌는 화면에서도 60번만 그려 휴대폰이 뜨거워지지 않게 한다. 기다리는 화면은 30번
    const idle = small && !playing,
      gap = 1000 / (idle ? 30 : 60);
    if (now < due - 3) return;
    due = now - due > 3 && now - due < gap ? due + gap : now + gap;
    let dt = min(0.05, max(0, now - last) / 1000);
    const raw = now - last;
    last = now;
    size();
    if (document.hidden) return;
    if (!net && (paused || (!$('how').hidden && !demo))) {
      R.render(scene, cam);
      return;
    }
    if (!idle) cost += (min(raw, 100) - cost) * 0.03;
    if (cost > 26 && clock > 4 && eco < 5) {
      eco++;
      cost = 14;
      if (eco < 3 && dprMax > 1) {
        dprMax = max(1, dprMax - 0.4);
        vw = 0;
      } else if (eco < 4) {
        sun.castShadow = scene.shade.visible = false;
      } else for (const d of [...dolls, ump]) d.outline(false);
      if (eco > 1) for (const d of dolls) d.reflect(false);
    } // 느린 휴대폰: 해상도, 그림자, 외곽선 순으로 줄인다
    clock += dt;
    let sim = dt * 0.86;
    const c = playing ? m.cue(0) : null;
    if (!calm && c && c.type === 'attack' && m.players[0].y > 0.05) sim *= c.armed ? 0.75 : c.call === 'quick' ? 0.8 : 0.6;
    if (playing && m.plan && m.plan.course && m.plan.tc - m.time < 1.2) {
      // 상대 몸을 읽을 틈: 막으러 갈 수 있으면 조금, 막으러 갔으면 더 느려진다
      if (m.players[0].guard) sim *= 0.52;
      else if (m.canBlock(m.players[0])) sim *= 0.75;
    }
    if (rescue) {
      rescue.t -= dt;
      sim *= 0.2;
      if (rescue.t <= 0 || m.phase !== 'rally') rescue = null;
    }
    if (slow > 0) {
      slow -= dt;
      sim *= 0.4;
    }
    if (freeze > 0) {
      freeze -= dt;
      sim = 0;
    }
    if (intro > 0) {
      intro -= dt;
      sim = 0;
    }
    const seen = net && net.S && net.peer && !demo ? netFrame(dt, raw) : null;
    if (seen) sim = 0;
    const rest = playing && (intro > 0 || m.phase === 'point');
    if (rest !== resting) document.body.classList.toggle('rest', (resting = rest));
    if (again && !rep && !cine && playing && m.phase === 'point' && m.phaseT > 0.75) {
      again = false;
      if (rec.f.length > 20)
        replay(() => {
          show('hud', true);
          show('touch', touch);
          snap = true;
        }, true);
    }
    if (rep) {
      replayFrame(dt);
      if (rep) {
        lines(dt);
        detail();
        R.render(scene, cam);
        return;
      }
    }
    if (cine) {
      cineFrame(dt);
      lines(dt);
      detail();
      R.render(scene, cam);
      if (cine) return;
    }
    extra();
    sigShow();
    if (playing) {
      if (sim > 0 && !net) {
        const i = read();
        m.input(0, coach ? coach.input(i, m) : i);
        if (coach) {
          sim = coach.pace(sim, dt, m, i.x);
          if (coach.wait !== document.body.dataset.wait) {
            document.body.dataset.wait = coach.wait;
            if (coach.wait) Sound.play('ready');
          }
        }
      }
      tip(intro > 0 ? '' : hint());
      const sv = mySv();
      show('serves', sv && m.gauge < 0 && intro <= 0 && !coach);
      show('gauge', sv && m.gauge >= 0);
      if (m.gauge >= 0) {
        const [a, b] = SAFE(m.server.serveType || 'float'),
          s = $('gauge').firstElementChild.style;
        s.left = a * 100 + '%';
        s.width = (b - a) * 100 + '%';
      }
      if (m.gauge >= 0) $('gauge').lastElementChild.style.left = min(1, m.gauge) * 100 + '%';
    }
    if (!demo && !net && m.phase !== 'over')
      for (let r = sim; r > 1e-6; r -= 1 / 60) {
        const b = m.ball,
          v = hypot(b.vx, b.vy, b.vz),
          n = m.events.length;
        m.step(min(r, 1 / 60));
        if (m.events.length > n) inV = v;
      }
    {
      const Q = seen || m.events.splice(0);
      for (let i = 0; i < Q.length; i++) {
        const e = Q[i];
        if (demo) continue;
        if (e.k === 'hit' && e.ult && e.p === 0 && playing && !calm && !net) {
          startCine(e, Q.slice(i + 1));
          break;
        }
        ON[e.k] && ON[e.k](e);
      }
    }
    if (cine) {
      cineFrame(1e-3);
      R.render(scene, cam);
      return;
    }
    draw(dt);
    camera(dt);
    lines(dt);
    clear();
    detail();
    R.render(scene, cam);
    if (playing) cut.draw(dt, vw, vh, calm);
  }
  home();
  cut.warm(vw || innerWidth, vh || innerHeight);
  Music.warm();
  show('load', false);
  requestAnimationFrame(frame);
  {
    // 친구가 보낸 링크로 들어왔다. ?learn 은 배구 교실로 바로 가는 링크다
    const Q = new URLSearchParams(location.search),
      r = Q.get('r');
    if (Q.has('learn')) openSchool();
    if (!backIn() && /^\d{6}$/.test(r || '')) {
      openRoom('들어가기를 누르면 친구 방으로 가요');
      $('roC').value = r;
    }
  }
  window.VG = {
    get net() {
      return net;
    },
    get cine() {
      return cine;
    },
    cut,
    cam,
    dolls,
    get m() {
      return m;
    },
    begin,
    lesson(k, st, pg, t) {
      openLesson(k, st);
      page = pg;
      turnPage();
      pageT = t;
    }, // 점검용: 교실의 한 장면을 바로 연다
    get coach() {
      return coach;
    },
    opt,
    renderer: R,
    rec,
    get rep() {
      return rep;
    },
    get tense() {
      return tense;
    },
  };
})().catch((e) => {
  console.error(e);
  const l = document.getElementById('load'),
    b = document.createElement('button'),
    s = document.createElement('small');
  l.textContent = '화면을 열지 못했어요';
  b.textContent = '다시 시도';
  b.className = 'go';
  b.onclick = () => location.reload();
  s.textContent = `멈춘 곳: ${step} (${String((e && e.message) || e).slice(0, 60)})`;
  l.append(b, s);
  l.hidden = false;
});

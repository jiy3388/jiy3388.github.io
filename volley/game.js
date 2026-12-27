// 화면, 조작, 진행. 경기 계산은 engine.js 가 한다
(async () => {
  'use strict';
  const T = THREE, $ = (i) => document.getElementById(i), { Match, W, L, NET, LEVEL } = VEngine, show = (i, v) => { $(i).hidden = !v; };
  const store = { get(k, d) { try { return localStorage.getItem('vg.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('vg.' + k, v); } catch { } } };
  const COLOR = ['#00875d', '#2450c4'], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(48, 1, 0.1, 80); scene.background = new T.Color('#bfe0f2');
  scene.add(new T.HemisphereLight('#ffffff', '#c79a62', 0.78)); const sun = new T.DirectionalLight('#fff3dc', 0.55); sun.position.set(4, 10, 6); scene.add(sun);

  // ---- 체육관 ---- 학교 3D 모형에서 잘라 온 것. 빛은 이미 그림으로 구워져 있다
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function gym() {
    const D = window.GYM, geo = await new Response(new Blob([bytes(D.geo)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const im = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = D.lm; }), lm = new T.Texture(im); lm.flipY = false; lm.generateMipmaps = false; lm.minFilter = T.LinearFilter; lm.needsUpdate = true;
    const lamps = [], glow = document.createElement('canvas'); glow.width = glow.height = 256;
    const U = { lm: { value: lm }, M: { value: D.M }, glow: { value: null } };
    const VS = 'attribute vec4 pk;attribute vec3 cc;attribute vec2 uu;varying vec3 W,N,C;varying vec2 V;varying float K;void main(){W=pk.xyz*.001;N=normal;C=pow(cc,vec3(2.2));V=uu;K=pk.w;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}';
    const FS = `uniform sampler2D lm,glow;uniform float M;varying vec3 W,N,C;varying vec2 V;varying float K;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){if(W.y>1.&&distance(cameraPosition,W)<7.)discard;vec3 l=pow(texture2D(lm,V).rgb,vec3(2.4))*M+.08,a=C;vec3 v=normalize(cameraPosition-W),n=normalize(N);if(dot(n,v)<0.)n=-n;vec3 s=vec3(0.);
      if(K>5.5&&K<6.5){gl_FragColor=vec4(1.,.99,.95,1.);return;}
      if(n.y>.9&&W.y<.06){float c=floor(W.x/.09),b=floor(W.z/1.8+h(vec2(c,1.))*3.);a*=.9+.18*h(vec2(c,b));vec3 r=reflect(-v,n);vec2 q=W.xz+r.xz/max(r.y,.05)*7.6;float f=.1+.7*pow(1.-max(dot(n,v),0.),4.);s=texture2D(glow,q/44.+.5).rgb*f*1.5;}
      else if(K>6.5&&K<7.5)a*=.92+.14*h(vec2(floor((abs(n.x)>.5?W.z:W.x)/.11),3.));
      vec3 c=(a*l+s)*1.32;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`;
    const GF = 'varying vec3 W;void main(){if(distance(cameraPosition,W)<7.)discard;gl_FragColor=vec4(.8,.92,1.,.35);}';
    for (const q of D.g) {
      const raw = geo.slice(q.off, q.off + q.nv * 20), G = new T.BufferGeometry(), i16 = new T.InterleavedBuffer(new Int16Array(raw), 10), i8 = new T.InterleavedBuffer(new Int8Array(raw), 20), u8 = new T.InterleavedBuffer(new Uint8Array(raw), 20), u16 = new T.InterleavedBuffer(new Uint16Array(raw), 10), A = T.InterleavedBufferAttribute;
      G.setAttribute('pk', new A(i16, 4, 0)); G.setAttribute('normal', new A(i8, 3, 8, true)); G.setAttribute('cc', new A(u8, 3, 12, true)); G.setAttribute('uu', new A(u16, 2, 8, true)); G.setIndex(new T.BufferAttribute(new Uint32Array(geo.slice(q.off + q.nv * 20, q.off + q.nv * 20 + q.ni * 4)), 1));
      const glass = q.name === 'glass', m = new T.Mesh(G, new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: glass ? GF : FS, side: T.DoubleSide, transparent: glass, depthWrite: !glass })); m.frustumCulled = false; scene.add(m);
      if (!glass) { const v = new Int16Array(raw); for (let i = 0; i < q.nv; i++) if (v[i * 10 + 3] === 6) { const x = v[i * 10] / 1000, z = v[i * 10 + 2] / 1000; if (!lamps.some((l) => Math.hypot(l[0] - x, l[1] - z) < 0.8)) lamps.push([x, z]); } }
    }
    const g = glow.getContext('2d'); g.fillStyle = '#4a4136'; g.fillRect(0, 0, 256, 256); // 마루에 비치는 전등
    for (const [x, z] of lamps) { const X = (x / 44 + 0.5) * 256, Y = (z / 44 + 0.5) * 256, r = g.createRadialGradient(X, Y, 0, X, Y, 6); r.addColorStop(0, '#fff'); r.addColorStop(0.3, 'rgba(255,250,235,.75)'); r.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = r; g.fillRect(X - 7, Y - 7, 14, 14); }
    const t = new T.CanvasTexture(glow); t.flipY = false; U.glow.value = t; window.GYM = null;
  }
  try { await gym(); } catch (e) { // 오래된 브라우저에서는 마루만 깐다
    console.warn('체육관을 못 열어 마루만 깝니다', e); const m = new T.Mesh(new T.CircleGeometry(20, 48), new T.MeshLambertMaterial({ color: '#d8b98c' })); m.rotation.x = -Math.PI / 2; scene.add(m);
  }

  // ---- 코트와 네트 ---- 체육관 한가운데 흰 배구선
  const flat = (w, d, m, x, z, y) => { const o = new T.Mesh(new T.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); scene.add(o); return o; };
  { const line = new T.MeshBasicMaterial({ color: '#ffffff' }), w = 0.07, y = 0.032; flat(W * 2, L * 2, new T.MeshBasicMaterial({ color: '#f3a55c', transparent: true, opacity: 0.2, depthWrite: false }), 0, 0, 0.026);
    for (const z of [-L, -3, 0, 3, L]) flat(W * 2, w, line, 0, z - Math.sign(z) * w / 2, y); for (const s of [-1, 1]) flat(w, L * 2, line, s * (W - w / 2), 0, y);
    const net = Player.canvas(1024, 128, (g) => { g.clearRect(0, 0, 1024, 128); g.strokeStyle = 'rgba(25,30,35,.75)'; g.lineWidth = 2; for (let x = 0; x <= 1024; x += 11.4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } for (let y = 0; y <= 128; y += 12.8) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 122, 1024, 6); });
    const n = new T.Mesh(new T.PlaneGeometry(W * 2 + 0.6, 1), new T.MeshBasicMaterial({ map: net, transparent: true, side: T.DoubleSide, depthWrite: false })); n.position.y = NET - 0.5; n.renderOrder = 2; scene.add(n); scene.net = n;
    for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, NET + 0.08, 14), new T.MeshLambertMaterial({ color: '#00704e' })); p.position.set(s * (W + 0.55), NET / 2, 0); scene.add(p); const a = Player.canvas(8, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#e0382b'; g.fillRect(0, i * 16, 8, 16); } }), r = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 1.8, 8), new T.MeshBasicMaterial({ map: a })); r.position.set(s * W, NET - 0.1, 0); scene.add(r); } }

  // ---- 선수, 공, 표시 ----
  if (document.fonts) await Promise.race([document.fonts.load('150px "Do Hyeon"', '0123456789').catch(() => { }), new Promise((r) => setTimeout(r, 2500))]);
  const soft = Player.canvas(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(40,20,5,.55)'); r.addColorStop(1, 'rgba(40,20,5,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const blob = (s) => flat(s, s, new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }), 0, 0, 0.04), dolls = [[0, '7'], [1, '3'], [2, '10'], [3, '5']].map(([id, n]) => { const d = Player.make(id, n, COLOR[id >> 1], id >> 1 ? '#ffffff' : '#ffd21f'); d.shadow = blob(1.15); d.yaw = id >> 1 ? 0 : Math.PI; d.act = ''; d.t = 9; d.tilt = 0; scene.add(d.g); return d; });
  const skin = Player.canvas(512, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256); const c = ['#ffd21f', '#ffffff', '#00875d']; for (let i = 0; i < 6; i++) { g.fillStyle = c[i % 3]; g.beginPath(); g.moveTo(i * 85.4, 0); g.bezierCurveTo(i * 85.4 + 70, 90, i * 85.4 - 50, 170, i * 85.4 + 20, 256); g.lineTo(i * 85.4 + 106, 256); g.bezierCurveTo(i * 85.4 + 35, 170, i * 85.4 + 155, 90, i * 85.4 + 85, 0); g.fill(); g.strokeStyle = '#33453d'; g.lineWidth = 3; g.stroke(); } });
  const orb = new T.Mesh(new T.SphereGeometry(0.135, 24, 18), new T.MeshLambertMaterial({ map: skin, emissive: '#444444' })), orbS = blob(0.55); scene.add(orb);
  const ringG = (a, b) => new T.RingGeometry(a, b, 48), rmat = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }), ring = (a, b, c, o, y) => { const m = new T.Mesh(ringG(a, b), rmat(c, o)); m.rotation.x = -Math.PI / 2; m.position.y = y; m.visible = false; scene.add(m); return m; };
  const goal = ring(0.5, 0.6, '#ffffff', 1, 0.06), shrink = ring(0.92, 1, '#ffd21f', 1, 0.065), core = ring(0, 0.5, '#ffd21f', 0.35, 0.055), mark = ring(0.16, 0.26, '#e0382b', 0.95, 0.05), mine = ring(0.36, 0.43, '#ffd21f', 1, 0.045);
  const TR = 14, trail = Array.from({ length: TR }, (_, i) => { const m = new T.Mesh(orb.geometry, new T.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: 0.32 * (1 - i / TR), depthWrite: false })); m.scale.setScalar(0.95 - i * 0.05); m.visible = false; scene.add(m); return m; }), past = []; let hot = 0;
  const bits = Array.from({ length: 60 }, () => { const m = new T.Mesh(new T.PlaneGeometry(0.08, 0.08), new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide })); m.visible = false; m.v = new T.Vector3(); m.life = 0; scene.add(m); return m; });
  const burst = (x, y, z, n, colors, pow = 3) => { if (calm) n = n >> 2; for (const b of bits) { if (n <= 0) break; if (b.life > 0) continue; n--; b.life = 0.4 + Math.random() * 0.7; b.visible = true; b.position.set(x, y, z); b.v.set((Math.random() - 0.5) * pow, Math.random() * pow, (Math.random() - 0.5) * pow); b.material.color.set(colors[Math.random() * colors.length | 0]); } };

  let m = null, playing = false, paused = false, demo = true, shake = 0, freeze = 0, slow = 0;

  // ---- 조작 ----
  const keys = {}, pad = { x: 0, z: 0, hit: false, jump: false, tip: false }; let touch = matchMedia('(pointer:coarse)').matches;
  const any = (...a) => a.some((k) => keys[k]), latch = { hit: 0, jump: 0, tip: 0 };
  const KEY = { Space: 'hit', KeyJ: 'hit', KeyK: 'jump', KeyX: 'jump', KeyL: 'tip', KeyC: 'tip' };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') { if (!$('how').hidden) return closeHow(); if (playing) pause(!paused); return; }
    if (!playing || paused) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (touch) setTouch(false); if (!e.repeat && KEY[e.code]) latch[KEY[e.code]] = 1; keys[e.code] = true;
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const setTouch = (v) => { touch = v; document.body.classList.toggle('touch', v); show('touch', v && playing); }; setTouch(touch);
  addEventListener('pointerdown', (e) => { Sound.start(); if (e.pointerType === 'touch' && !touch) setTouch(true); });
  { const z = $('zone'), st = $('stick'), nub = st.firstElementChild; let id = null, ox = 0, oy = 0; const mv = (e) => { let x = (e.clientX - ox) / 46, y = (e.clientY - oy) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } pad.x = x; pad.z = y; nub.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
    z.onpointerdown = (e) => { if (id !== null) return; id = e.pointerId; z.setPointerCapture(id); const r = st.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; st.style.translate = `${ox - r.left - r.width / 2 + (st.dx || 0)}px ${oy - r.top - r.height / 2 + (st.dy || 0)}px`; st.dx = ox - r.left - r.width / 2 + (st.dx || 0); st.dy = oy - r.top - r.height / 2 + (st.dy || 0); mv(e); };
    z.onpointermove = (e) => { if (e.pointerId === id) mv(e); }; z.onpointerup = z.onpointercancel = (e) => { if (e.pointerId !== id) return; id = null; pad.x = pad.z = 0; nub.style.transform = st.style.translate = ''; st.dx = st.dy = 0; }; }
  for (const [i, k] of [['bHit', 'hit'], ['bJump', 'jump'], ['bTip', 'tip']]) { const b = $(i), off = () => { pad[k] = false; b.classList.remove('on'); }; b.onpointerdown = (e) => { e.preventDefault(); pad[k] = true; latch[k] = 1; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onpointerleave = off; b.oncontextmenu = (e) => e.preventDefault(); }
  function read() { const i = { x: (any('ArrowRight', 'KeyD') ? 1 : 0) - (any('ArrowLeft', 'KeyA') ? 1 : 0) + pad.x, z: (any('ArrowDown', 'KeyS') ? 1 : 0) - (any('ArrowUp', 'KeyW') ? 1 : 0) + pad.z }; for (const k of ['hit', 'jump', 'tip']) { i[k] = !!latch[k] || pad[k] || Object.keys(KEY).some((c) => KEY[c] === k && keys[c]); latch[k] = 0; } return i; }

  // ---- 글자 ----
  const big = (s, cls = '') => { const e = $('big'); e.className = ''; e.textContent = s; void e.offsetWidth; e.className = 'on ' + cls; }; let tipText = null; const tip = (s) => { if (s !== tipText) $('tip').textContent = tipText = s; };
  const HIT = () => touch ? '치기' : '스페이스', JMP = () => touch ? '점프' : 'K';
  function hint() {
    if (m.phase === 'serve') return m.server.id !== 0 ? '' : m.gauge < 0 ? (m.phaseT < 0.7 ? '내 서브!' : `좌우로 자리 잡고 ${HIT()}`) : `노란 칸에서 ${HIT()}, 좌우로 방향`;
    if (m.phase !== 'rally' || +store.get('games', 0) >= 3) return ''; const c = m.cue(0), pl = m.plan;
    if (c) { if (c.out) return '나갈 것 같아요. 그냥 두세요!'; return c.armed ? '' : c.type === 'recv' ? `노란 고리로! 겹칠 때 ${HIT()}` : c.type === 'set' ? `토스! 겹칠 때 ${HIT()}` : c.type === 'attack' ? `스파이크! 겹칠 때 ${HIT()}` : `넘기기! 겹칠 때 ${HIT()}`; }
    return pl && pl.team === 1 && pl.type === 'attack' ? `네트 앞에서 ${JMP()}하면 블로킹` : '';
  }
  const GRADE = (q) => q > 0.86 ? '완벽!' : q > 0.6 ? '좋아요' : '', LATE = (w) => w > 0 ? '조금 빨랐어요' : '조금 늦었어요';

  // ---- 경기 사건 ----
  const act = (id, a) => { dolls[id].act = a; dolls[id].t = 0; };
  const ON = {
    ready(e) { hot = 0; past.length = 0; if (!demo) { Sound.play('whistle', 1); for (const t of [0, 1]) $('sv' + t).className = t === e.team ? 'on' : ''; } },
    hit(e) {
      const me = e.p === 0 && !demo; act(e.p, e.dive ? 'dive' : { recv: 'bumpUp', set: 'setUp', over: 'bumpUp', spike: 'smash', serve: 'smash', tip: 'tip', block: 'block' }[e.type]);
      hot = e.type === 'spike' && !e.bad ? 0.6 : e.type === 'serve' && e.q === 1 ? 0.7 : 0; if (demo) return;
      Sound.play(e.type === 'serve' ? 'spike' : e.type === 'over' ? 'recv' : e.type, e.q); if (navigator.vibrate && me) navigator.vibrate(e.type === 'spike' ? 30 : 12);
      if (e.type === 'spike' && !e.bad) { burst(e.x, e.y, e.z, 12, ['#ffffff', '#ffd21f'], 5); if (!calm) { shake = 0.12 + e.q * 0.12; freeze = me ? 0.07 : 0.03; } } if (e.type === 'block') { burst(e.x, e.y, e.z, 14, ['#ffffff', COLOR[e.p >> 1]], 5); big('블로킹!', 'sun'); shake = calm ? 0 : 0.2; }
      if (me && e.type === 'serve') big(e.q === 1 ? '강서브!' : e.q ? '' : '앗!', 'sun'); else if (me && e.type !== 'block') { const g = e.dive ? '몸을 날려 살렸어요!' : e.bad ? LATE(e.w) : GRADE(e.q); if (g) big(g, e.q > 0.86 ? 'sun' : ''); else if (e.q < 0.4 && e.w) big(LATE(e.w)); if (e.q > 0.86) { Sound.play('good'); burst(e.x, e.y, e.z, 10, ['#ffd21f']); } }
    },
    miss(e) { if (!demo && e.p === 0) big(e.far ? '공이 멀었어요' : '놓쳤어요'); }, early() { if (!demo) tip('조금 더 기다렸다 눌러요'); }, net() { if (!demo) Sound.play('net'); scene.net.rotation.x = 0.12; },
    floor(e) { burst(e.x, 0.1, e.z, 8, ['#e8cfa6', '#ffffff'], 2.5); if (!demo) Sound.play('floor'); }, jump() { if (!demo) Sound.play('squeak'); }, land() { },
    point(e) {
      for (const p of m.players) act(p.id, p.team === e.team ? 'cheer' : 'sad'); if (demo) return; $('s0').textContent = m.score[0]; $('s1').textContent = m.score[1]; const us = e.team === 0, me = e.p === 0;
      const s = { spike: us ? (me ? '내 스파이크 득점!' : '스파이크 득점!') : '상대 스파이크', tip: us ? '페인트 득점!' : '페인트에 당했어요', block: us ? '블로킹 득점!' : '블로킹에 막혔어요', ace: us ? '서브 에이스!' : '상대 서브 에이스', fault: us ? '상대 서브 실수' : '서브 실수', out: us ? '아웃! 우리 점수' : '아웃', in: us ? '우리 점수!' : '상대 점수' }[e.how];
      big(s, us ? 'hold sun' : 'hold'); Sound.play('whistle', e.over ? 3 : 1); Sound.play(us ? 'cheer' : 'aww'); if (us) burst(0, 3.5, 3, 40, ['#ffd21f', '#00875d', '#ffffff', '#ff7a59'], 7); if (e.over || m.rally > 9) slow = calm ? 0 : 0.5; store.set('hello', 1);
    },
    over(e) { if (demo) return startDemo(); result(e.team === 0); },
  };

  // ---- 진행 ----
  const opt = { level: LEVEL[store.get('level', 'easy')] ? store.get('level', 'easy') : 'easy', target: +store.get('target', 7) || 7 };
  function choice(id, list, k) { for (const [v, t] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', opt[k] === v); b.onclick = () => { opt[k] = v; store.set(k, v); Sound.play('tap'); for (const o of $(id).querySelectorAll('button')) o.setAttribute('aria-pressed', o === b); }; $(id).append(b); } }
  choice('fLevel', [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']], 'level'); choice('fTarget', [[5, '5점'], [7, '7점'], [11, '11점'], [15, '15점']], 'target');
  const reset = () => { dolls.forEach((d) => { d.act = ''; d.t = 9; }); past.length = 0; hot = shake = freeze = slow = 0; for (const p of m.players) { const [x, z] = m.spot(p); p.x = x; p.z = z; } snap = true; };
  function startDemo() { demo = true; playing = false; m = new Match({ level: 'hard', target: 25 }); reset(); }
  function home() { paused = false; startDemo(); for (const i of ['hud', 'res', 'menu', 'touch', 'how']) show(i, false); show('title', true); }
  function begin() { Sound.start(); demo = false; paused = false; playing = true; m = new Match(opt); m.setHuman(0, true); for (const k in latch) latch[k] = 0; reset(); for (const i of ['title', 'res', 'menu', 'how']) show(i, false); show('hud', true); show('touch', touch); $('s0').textContent = $('s1').textContent = '0'; for (const t of [0, 1]) $('sv' + t).className = t === m.serveTeam ? 'on' : ''; big(`${opt.target}점 먼저 내면 승리`); document.activeElement.blur(); Sound.play('whistle', 2); }
  function pause(v) { if (!playing) return; paused = v; show('menu', v); snd(); if (v) $('mGo').focus(); else document.activeElement.blur(); }
  function result(win) { playing = false; store.set('games', +store.get('games', 0) + 1); show('hud', false); show('touch', false); show('res', true); $('rT').textContent = win ? '이겼어요!' : '아쉬워요, 한 판 더?'; $('rS').textContent = `${m.score[0]} : ${m.score[1]}`; const s = m.stats; $('rL').replaceChildren(...[['내 공격 득점', s.spike], ['내 블로킹', s.block], ['내 서브 에이스', s.ace], ['완벽한 터치', s.perfect], ['가장 긴 랠리', s.longest + '번']].flatMap(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; return [a, b]; })); if (win) Sound.play('win'); $('rAgain').focus(); }
  const snd = () => { $('mSnd').textContent = Sound.on ? '소리 끄기' : '소리 켜기'; }; let then = null; const openHow = (f) => { then = f; show('how', true); $('howOk').focus(); }, closeHow = () => { show('how', false); const f = then; then = null; if (f) f(); };
  $('start').onclick = () => { if (store.get('hello', 0)) begin(); else { store.set('hello', 1); openHow(begin); } }; $('help').onclick = () => openHow(); $('howOk').onclick = closeHow; $('pause').onclick = () => pause(true); $('mGo').onclick = () => pause(false); $('mHow').onclick = () => openHow(); $('mOut').onclick = $('rHome').onclick = home; $('rAgain').onclick = begin; $('mSnd').onclick = () => { Sound.start(); Sound.toggle(); snd(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing && !paused) pause(true); });

  // ---- 그리기 ----
  let vw = 0, vh = 0, snap = true, clock = 0; const cp = new T.Vector3(), cl = new T.Vector3(), tp = new T.Vector3(), tl = new T.Vector3();
  let dprMax = Math.min(devicePixelRatio || 1, 2), cost = 0;
  function size() { const w = innerWidth, h = innerHeight; if (w === vw && h === vh) return; vw = w; vh = h; R.setPixelRatio(dprMax); R.setSize(w, h, false); cam.aspect = w / h; const wide = 74 * Math.PI / 180; cam.fov = Math.max(42, Math.min(82, 2 * Math.atan(Math.tan(wide / 2) / cam.aspect) * 180 / Math.PI)); cam.updateProjectionMatrix(); }
  function camera(dt) {
    const b = m.ball, me = m.players[0]; if (demo) { const a = calm ? 0.7 : 0.7 + Math.sin(clock * 0.12) * 0.55; tp.set(Math.sin(a) * 11.5, 3.6, Math.cos(a) * 11.5); tl.set(vw > vh ? 1.2 : 0, vw > vh ? 1.9 : 0.4, 0); }
    else { const tall = vh > vw; tp.set(me.x * 0.38, tall ? 6.6 : 6, tall ? 15 : 14.8); tl.set(me.x * 0.28 + b.x * 0.12, tall ? 0.6 : 0.9 + Math.max(0, b.y - 4) * 0.12, tall ? 1.6 : 0.6); }
    const k = snap ? 1 : 1 - Math.exp(-dt * 4); snap = false; cp.lerp(tp, k); cl.lerp(tl, k); cam.position.copy(cp); if (shake > 0.002) { cam.position.x += (Math.random() - 0.5) * shake; cam.position.y += (Math.random() - 0.5) * shake; shake *= Math.exp(-dt * 9); } cam.lookAt(cl);
  }
  function pose(p, d) {
    const pl = m.plan, H = { dive: 0.75, smash: 0.32, bumpUp: 0.3, setUp: 0.32, tip: 0.4, block: 0.4, cheer: 2.2, sad: 2.2 }; if (d.act && d.t < H[d.act]) return d.act;
    if (m.phase === 'serve') return p === m.server ? (m.gauge >= 0 ? 'wind' : 'hold') : 'ready'; if (m.phase === 'over') return m.winner === p.team ? 'cheer' : 'sad'; if (m.phase === 'point') return 'stand';
    if (p.y > 0.02) return pl && pl.who === p && pl.type === 'attack' ? 'wind' : 'block'; if (pl && pl.who === p) { const t = pl.tc - m.time; if (pl.type === 'set' && t < 0.5) return 'set'; if ((pl.type === 'recv' || pl.type === 'over' || pl.type === 'set') && t < 0.38) return 'bump'; } return 'ready';
  }
  function draw(dt) {
    const b = m.ball; for (const p of m.players) {
      const d = dolls[p.id]; d.t += dt; const a = pose(p, d), sp = Math.hypot(p.vx, p.vz), s = p.s, look = m.phase === 'rally' && p.y <= 0.02 ? Math.atan2(b.x - p.x, (b.z - p.z) || -s) : p.team ? 0 : Math.PI, base = p.team ? 0 : Math.PI;
      let dy = look - base; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); let want = base + Math.max(-1.1, Math.min(1.1, dy)); if (a === 'dive') want = sp > 0.3 ? Math.atan2(p.vx, p.vz) : d.yaw; let df = want - d.yaw; df = Math.atan2(Math.sin(df), Math.cos(df)); d.yaw += df * (1 - Math.exp(-dt * 12));
      const hop = a === 'cheer' ? Math.abs(Math.sin(d.t * 8)) * 0.22 : 0, y = p.y + hop, fx = Math.sin(d.yaw), fz = Math.cos(d.yaw), n = sp || 1; d.tilt += ((a === 'dive' ? 1 : 0) - d.tilt) * (1 - Math.exp(-dt * (a === 'dive' ? 20 : 8)));
      d.g.position.set(p.x, y, p.z); d.g.rotation.y = d.yaw; d.update(dt, a, sp, sp > 0.2 ? (p.vx * fx + p.vz * fz) / n : 0, sp > 0.2 ? (p.vx * fz - p.vz * fx) / n : 0, y, d.tilt, a === 'smash' || a === 'setUp' || a === 'bumpUp' || a === 'tip', clock);
      d.shadow.position.set(p.x, 0.04, p.z); d.shadow.scale.setScalar(1 - Math.min(0.4, y * 0.35));
    }
    orb.position.set(b.x, b.y + 0.03, b.z); orb.rotation.x += b.vz * dt * 2; orb.rotation.z -= b.vx * dt * 2; orbS.position.set(b.x, 0.043, b.z); orbS.scale.setScalar(1 + b.y * 0.16); orbS.material.opacity = Math.max(0.35, 1 - b.y * 0.1);
    past.unshift([b.x, b.y, b.z]); if (past.length > TR) past.pop(); hot -= dt; trail.forEach((t, i) => { t.visible = hot > 0 && i < past.length; if (t.visible) t.position.set(...past[i]); });
    for (const q of bits) if (q.life > 0) { q.life -= dt; q.v.y -= 7 * dt; q.position.addScaledVector(q.v, dt); q.rotation.x += dt * 9; q.rotation.y += dt * 7; if (q.position.y < 0.03) { q.position.y = 0.03; q.v.set(0, 0, 0); } q.visible = q.life > 0; }
    const c = demo ? null : m.cue(0), l = m.land; goal.visible = core.visible = shrink.visible = !!c && !c.out; mine.visible = !demo; const me = m.players[0]; mine.position.set(me.x, 0.045, me.z);
    if (goal.visible) { for (const o of [goal, core, shrink]) { o.position.x = c.x; o.position.z = c.z; } const near = Math.abs(c.in) < 0.11, s = 0.6 + Math.max(0, Math.min(1.3, c.in)) * 1.9; shrink.visible = c.in > -0.05 && !c.armed; shrink.scale.setScalar(s); core.material.color.set(c.armed ? '#00c07f' : near ? '#ff6a2b' : '#ffd21f'); core.material.opacity = c.armed || near ? 0.75 : 0.3; }
    mark.visible = !demo && !!l && m.phase === 'rally' && !goal.visible; if (mark.visible) { mark.position.x = l.x; mark.position.z = l.z; mark.material.color.set(l.out ? '#e0382b' : l.team ? '#2450c4' : '#ffffff'); }
    scene.net.rotation.x *= Math.exp(-dt * 6);
  }
  let last = performance.now(); function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.05, (now - last) / 1000); const raw = now - last; last = now; size(); if (document.hidden) return; if (paused || !$('how').hidden && !demo) { R.render(scene, cam); return; }
    cost += (raw - cost) * 0.03; if (cost > 30 && dprMax > 1 && clock > 4) { dprMax = Math.max(1, dprMax - 0.35); vw = 0; cost = 16; } // 느린 휴대폰에서는 해상도를 낮춘다
    clock += dt; let sim = dt * 0.94; if (slow > 0) { slow -= dt; sim *= 0.4; } if (freeze > 0) { freeze -= dt; sim = 0; }
    if (!demo && playing) { if (sim > 0) m.input(0, read()); tip(hint()); show('gauge', m.phase === 'serve' && m.gauge >= 0 && m.server.id === 0); if (m.gauge >= 0) $('gauge').lastElementChild.style.left = m.gauge * 100 + '%'; }
    for (let r = sim; r > 1e-6; r -= 1 / 60) m.step(Math.min(r, 1 / 60)); for (const e of m.events.splice(0)) ON[e.k] && ON[e.k](e); draw(dt); camera(dt); R.render(scene, cam);
  }
  home(); show('load', false); requestAnimationFrame(frame);
  window.VG = { get m() { return m; }, begin, opt, renderer: R };
})().catch((e) => { console.error(e); document.getElementById('load').textContent = '화면을 열지 못했어요. 새로고침해 주세요.'; });

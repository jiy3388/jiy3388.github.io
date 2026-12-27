// 이벤트 짤: 비스듬히 잘린 칸에 속도선과 캐릭터가 확 나타난다. 캐릭터는 그 자리에서 움직이는 3D 라 내 머리와 유니폼이 그대로 나온다
window.CutIn = (R, ball) => {
  'use strict';
  const T = THREE,
    S = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1.6, 0.05, 20),
    over = new T.Scene(),
    flat = new T.OrthographicCamera(0, 1, 1, 0, -1, 1),
    LIT = new T.Vector3(0.42, 0.66, 0.62).normalize(),
    keep = new T.Vector3();
  // 색: 바탕, 줄 1, 줄 2 / 글자
  const KIND = {
    spike: { c: ['#ff5a2a', '#ffd21f', '#fff3d6'], text: '강 스파이크!', dur: 1.1 },
    fire: { c: ['#c2140a', '#ff8a1c', '#ffe08a'], text: '불꽃 스파이크!', dur: 1.15 },
    dig: { c: ['#1f78d8', '#7fd0ff', '#ffffff'], text: '슈퍼 디그!', dur: 1 },
    block: { c: ['#4b35b8', '#a78bff', '#ffffff'], text: '철벽 블로킹!', dur: 1 },
    ace: { c: ['#0b8f5c', '#ffd21f', '#f4ffe9'], text: '서브 에이스!', dur: 1.1 },
    ult: { c: ['#3a0d5e', '#ffb01f', '#ff4a2a'], text: '', dur: 0.95 },
    thunder: { c: ['#23104a', '#ffd21f', '#ff5a2a'], text: '천둥 스파이크!', dur: 1.2 },
    us: { c: ['#2a6fd6', '#cfe6ff', '#ffffff'], text: '', dur: 1.15 },
    foe: { c: ['#5b6478', '#c3cad8', '#f4f5f8'], text: '', dur: 1.05 },
  };
  const rt = new T.WebGLRenderTarget(16, 10, { samples: 4 }),
    U = {
      map: { value: rt.texture },
      t: { value: 0 },
      a: { value: new T.Color() },
      b: { value: new T.Color() },
      c: { value: new T.Color() },
      side: { value: 0 },
      px: { value: 0.004 },
      asp: { value: 1.6 },
      calm: { value: 0 },
      pop: { value: 0 },
    };
  const quad = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 V;void main(){V=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D map;uniform float t,side,px,asp,calm,pop;uniform vec3 a,b,c;varying vec2 V;
    float H(float n){return fract(sin(n*91.7)*4375.5);}float N(float x,float s){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(H(i+s*17.),H(i+1.+s*17.),f);}
    void main(){vec2 u=V;if(side>.5)u.x=1.-u.x;float e=mix(1.,.80,u.y),d=e-u.x;if(d<0.)discard;float v=V.y,sp=(1.-calm)*t;vec3 k=a;
      for(int i=0;i<3;i++){float n=i==0?13.:i==1?34.:86.,r=floor(v*n+float(i)*.37),h=H(r+float(i)*50.),w=N(u.x*(1.2+h*2.)+sp*(3.+h*6.)*(side>.5?-1.:1.)+h*40.,r);k=mix(k,h>.55?b:h>.25?c:a*.72,smoothstep(.42,.72,w)*(i==0?.75:i==1?.6:.8));}
      k=mix(k,k*.82+a*.10,smoothstep(.75,0.,v)*.5);k=mix(k,vec3(1.),pop*.75);vec4 m=texture2D(map,V);k=k*(1.-m.a)+m.rgb;
      float line=min(d,min(v,1.-v)/asp);k=mix(vec3(.10,.07,.12),k,smoothstep(px*1.4,px*2.,line));k=mix(vec3(1.),k,smoothstep(px*5.,px*5.8,line)+step(line,px*1.7));gl_FragColor=vec4(k,1.);}`,
    }),
  );
  over.add(quad);
  quad.frustumCulled = false;
  const mk = (l, k) => {
    const d = Player.make(l, k);
    d.g.visible = false;
    S.add(d.g);
    return d;
  };
  const OWN = { own: 1, name: '영여고' },
    star = mk({ hair: 0, hc: 0, skin: 1, num: 1 }, OWN),
    ref = mk({ hair: 1, hc: 1, skin: 0, num: '', eye: 1 }, { base: '#4a9a6c', trim: '#ffffff', short: '#c9a878', pat: 9 });
  {
    // 호루라기
    const g = new T.Group(),
      M = (c, back) => new T.MeshBasicMaterial({ color: c, side: back ? T.BackSide : T.FrontSide }),
      add = (geo, x, y, z, rx, rz) => {
        for (const [c, s] of [
          ['#ffc928', 1],
          ['#4a2a18', 1.22],
        ]) {
          const o = new T.Mesh(geo, M(c, s > 1));
          o.position.set(x, y, z);
          o.rotation.set(rx, 0, rz);
          o.scale.setScalar(s);
          g.add(o);
        }
      };
    add(new T.CylinderGeometry(0.017, 0.017, 0.022, 18), 0, -0.004, 0.036, 0, PI2());
    add(new T.BoxGeometry(0.018, 0.012, 0.036), 0, 0.006, 0.012, 0, 0);
    g.position.set(0, 0.008, 0.12);
    g.scale.setScalar(0.85);
    ref.bones.head.add(g);
  }
  function PI2() {
    return Math.PI / 2;
  }
  const orb = new T.Mesh(new T.SphereGeometry(0.17, 30, 22), ball),
    rim = new T.Mesh(orb.geometry, new T.MeshBasicMaterial({ color: '#4a2a18', side: T.BackSide }));
  rim.scale.setScalar(1.06);
  orb.add(rim);
  S.add(orb);
  const label = document.getElementById('cut');
  const hit = new T.Vector3();
  let tall = 1,
    now = null,
    next = null,
    last = -9,
    clock = 0;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3),
    lerp = (a, b, q) => a + (b - a) * q;

  function play(kind, look, kit, gap = 0, right = false, text) {
    // gap: 이만큼 지나야 또 나온다
    const k = KIND[kind];
    if (!k || (gap && clock - last < gap)) return false;
    if (now && now.t < now.dur * 0.72) {
      next = [kind, look, kit, 0, right, text];
      return true;
    }
    now = {
      kind,
      t: 0,
      dur: k.dur,
      side: kind === 'foe' || right ? 1 : 0,
      small: gap > 0,
      ref: kind === 'us' || kind === 'foe',
      pop: 0,
    };
    last = clock;
    if (!now.ref) {
      star.dress(look, kit);
      tall = Player.CHAR[look.hair].tall;
    }
    U.a.value.set(k.c[0]);
    U.b.value.set(k.c[1]);
    U.c.value.set(k.c[2]);
    U.side.value = now.side;
    const say = text || k.text;
    label.textContent = say;
    label.className = say ? 'on ' + kind : '';
    const d = now.ref ? ref : star;
    for (let i = 0; i < 30; i++) stage(1 / 30, d, 0);
    return true;
  }
  function stage(dt, d, t) {
    // 짤 안의 연기
    U.pop.value = 0;
    const k = now.kind,
      q = Math.min(1, t / now.dur),
      o = { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: 1 + t, fast: true, mood: 'grit' };
    let pose = 'stand',
      yaw = 0,
      bx = 0,
      by = -9,
      bz = 0,
      cx = 0,
      cy = 1.5,
      cz = 3,
      look = [0, 0];
    // 온몸 대신 눈빛, 손, 공만 크게 잡는다
    if (now.ref) {
      pose = k === 'us' ? 'signalR' : 'signalL';
      if (t < 0.08) pose = 'stand';
      o.mood = 'calm';
      yaw = k === 'us' ? -0.12 : 0.12;
      cx = k === 'us' ? -0.19 : 0.19;
      cy = 1.45;
      cz = 1.95 - q * 0.1;
    } else if (k === 'dig') {
      const h = t < 0.2 ? 0 : ease((t - 0.2) / 0.5);
      pose = t < 0.2 ? 'bump' : 'bumpUp';
      yaw = 0.62;
      cx = 0.25;
      cy = (t < 0.2 ? 1.06 : 1.36) * tall;
      cz = 1.5 - q * 0.15;
      bx = lerp(0.7, 0.44, Math.min(1, t / 0.2)) + h * 0.03;
      by = (t < 0.2 ? lerp(1.4, 0.94, t / 0.2) : 1.36 + h * 0.18) * tall;
      bz = 0.5;
      look = [0, 0.1];
      if (t > 0.6) o.mood = 'smile';
    } else if (k === 'block') {
      pose = 'block';
      o.air = 0.4;
      yaw = 0.12;
      cx = 0.06;
      cy = 1.76 * tall;
      cz = 1.42 - q * 0.12;
      const h = t < 0.16 ? 0 : ease((t - 0.16) / 0.6);
      bx = 0.04 + h * 0.36;
      by = 1.97 * tall - h * 0.14;
      bz = t < 0.16 ? lerp(0.8, 0.22, t / 0.16) : 0.22 + h * 0.25;
      look = [0, -0.1];
      if (t > 0.6) o.mood = 'joy';
    } else if (t < 0.34 || k === 'ult') {
      pose = 'wind';
      o.air = 0.5;
      yaw = 0.3;
      cx = 0.02;
      cy = 1.62 * tall;
      cz = 0.98 - t * (k === 'ult' ? 0.12 : 0.25);
      look = [0.1, -0.12];
    } // 눈빛
    else {
      const s = t - 0.34;
      pose = 'tip';
      o.air = 0.5;
      yaw = 0.25;
      cx = 0.02;
      cy = 1.8 * tall;
      cz = 1.46 - s * 0.12;
      const h = s < 0.1 ? 0 : (s - 0.1) / 0.5;
      bx = lerp(-0.13, 0.5, h);
      by = lerp(s < 0.1 ? lerp(2.2, 1.985, s / 0.1) * tall : 1.985 * tall, 1.62 * tall, h * h);
      bz = 0.24 + h * 0.75;
      look = [0, -0.05];
      if (s > 0.05 && s < 0.14) U.pop.value = 1;
    } // 손이 공을 때리는 순간
    o.look = look;
    d.g.rotation.y = yaw;
    d.update(dt, pose, o);
    if (pose === 'tip' || pose === 'block') {
      // 공은 언제나 손끝에 닿았다가 튕겨 나간다
      const tip = pose === 'tip',
        s = t - (tip ? 0.34 : 0.06),
        f = Math.max(0, (s - 0.1) / 0.5),
        g = tip ? 1 : 0.6,
        c = Math.max(0, 0.1 - s) * 6;
      if (s < 0.1) {
        d.g.updateMatrixWorld(true);
        d.bones[tip ? 'handR' : 'handL'].getWorldPosition(hit);
        hit.y += tip ? 0.21 : 0.19;
        hit.z += tip ? 0.09 : 0.15;
      }
      bx = hit.x + f * 0.62 * g + c * (tip ? -0.1 : 0.3);
      by = hit.y - f * f * 0.4 * g + c * 0.4;
      bz = hit.z + f * 0.7 * g + c * 0.4;
    }
    orb.position.set(bx, by, bz);
    orb.rotation.x += dt * 16;
    orb.rotation.y += dt * 5;
    const j = !now.ref && U.pop.value && !U.calm.value ? 0.03 : 0;
    cam.position.set(cx + (Math.random() - 0.5) * j, cy + (Math.random() - 0.5) * j, cz);
    cam.lookAt(cx, cy, 0);
  }
  function draw(dt, vw, vh, calm) {
    // 경기 화면을 그린 뒤 그 위에 덧그린다
    clock += dt;
    if (!now) return;
    now.t += dt;
    if (now.t > now.dur) {
      const n = next;
      next = null;
      now = null;
      label.className = '';
      if (n) play(...n);
      if (!now) return;
    }
    U.calm.value = calm ? 1 : 0;
    const tall = vh > vw,
      w = tall ? vw * (now.small ? 0.6 : 0.96) : Math.min(vw * 0.56, vh * 1.12) * (now.small ? 0.8 : 1),
      h = tall ? Math.min(vh * 0.27, w * (now.small ? 0.66 : 0.62)) : vh * (now.small ? (now.side ? 0.35 : 0.42) : 0.5),
      y = tall ? vh * 0.235 : vh * 0.17,
      t = now.t,
      inn = calm ? 1 : ease(t / 0.16),
      out = calm ? 0 : Math.pow(Math.max(0, (t - now.dur + 0.16) / 0.16), 2),
      off = (1 - inn + out) * -w,
      x = now.side ? vw - w - off : off;
    const dpr = Math.min(2, R.getPixelRatio()),
      W = Math.round(w * dpr),
      Hh = Math.round(h * dpr);
    if (rt.width !== W || rt.height !== Hh) rt.setSize(W, Hh);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    cam.setViewOffset(w, h, now.ref ? (now.side ? -1 : 1) * w * 0.08 : w * (now.side ? 0.07 : 0.17), 0, w, h);
    const d = now.ref ? ref : star;
    ref.g.visible = now.ref;
    star.g.visible = !now.ref;
    stage(dt, d, t);
    const sun = Player.LIGHT.sun.value;
    keep.copy(sun);
    sun.copy(LIT);
    const col = R.getClearColor(new T.Color()),
      al = R.getClearAlpha();
    R.setClearColor(0, 0);
    R.setRenderTarget(rt);
    R.clear();
    R.render(S, cam);
    R.setRenderTarget(null);
    R.setClearColor(col, al);
    sun.copy(keep);
    U.t.value = t;
    U.px.value = 1 / w;
    U.asp.value = w / h;
    flat.right = vw;
    flat.top = vh;
    flat.updateProjectionMatrix();
    quad.position.set(x + w / 2, vh - y - h / 2, 0);
    quad.scale.set(w, h, 1);
    const ac = R.autoClear;
    R.autoClear = false;
    R.render(over, flat);
    R.autoClear = ac;
    label.style.transform = `translate(${x + w * 0.965}px,${y + h * 0.985}px) translate(-100%,-100%)`;
    label.style.fontSize = Math.min(w * 0.118, h * 0.26) + 'px';
  }
  return {
    play,
    draw,
    stop() {
      now = next = null;
      last = -9;
      label.className = '';
    },
    get on() {
      return now && now.kind;
    },
    warm(vw, vh) {
      play('us');
      now.t = 0.3;
      draw(0, vw, vh, false);
      now = null;
      play('spike', star.look, OWN);
      draw(0, vw, vh, false);
      now = next = null;
      label.className = '';
      last = -9;
    },
  };
};

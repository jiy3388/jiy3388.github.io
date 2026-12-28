// 경기장: 체육관, 코트와 네트, 응원단
const Stage = {
  // 자료 풀기는 파일을 읽자마자 시작해서, 글꼴과 선수를 준비하는 동안 함께 끝낸다
  parts: Promise.all([
    unpack(window.GYM.geo, window.GYM.g, window.GYM.cols, window.GYM.iw),
    new Promise((ok, no) => {
      const im = new Image();
      im.onload = () =>
        im
          .decode()
          .catch(() => {})
          .then(() => ok(im));
      im.onerror = no;
      im.src = window.GYM.lm;
    }),
  ]),

  async build(scene, R) {
    'use strict';
    const T = THREE,
      { W, L, NET } = VEngine,
      PI = Math.PI;

    // ---- 체육관 ---- 학교 3D 모형에서 잘라 온 것. 빛은 이미 그림으로 구워져 있다
    const DIM = { value: 0 }; // 랠리가 길어지거나 매치 포인트면 체육관이 어두워지고 코트만 밝다
    async function gym() {
      const D = window.GYM,
        [geo, im] = await Stage.parts,
        lm = new T.Texture(im);
      lm.flipY = false;
      lm.generateMipmaps = false;
      lm.minFilter = T.LinearFilter;
      lm.needsUpdate = true;
      const lamps = [],
        glow = document.createElement('canvas');
      glow.width = glow.height = 256;
      const U = { lm: { value: lm }, M: { value: D.M }, glow: { value: null }, dim: DIM };
      const VS =
        'attribute vec4 pk;attribute vec3 cc;attribute vec2 uu;varying vec3 W,N,C;varying vec2 V;varying float K;void main(){W=pk.xyz*.001;N=normal;C=pow(cc,vec3(2.2));V=uu;K=pk.w;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}';
      // 카메라 바로 앞의 벽과 철골은 지운다. 지워지는 끝은 점점이 옅어지게 해서 구멍처럼 보이지 않는다
      const NEAR =
        'bool near(vec3 w){return smoothstep(7.,9.5,distance(cameraPosition,w))<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));}';
      const FS = `uniform sampler2D lm,glow;uniform float M,dim;varying vec3 W,N,C;varying vec2 V;varying float K;${NEAR}
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){if(W.y>1.&&near(W))discard;vec3 l=pow(texture2D(lm,V).rgb,vec3(2.4))*M+.08,a=C;vec3 v=normalize(cameraPosition-W),n=normalize(N);if(dot(n,v)<0.)n=-n;vec3 s=vec3(0.);
      if(K>5.5&&K<6.5){gl_FragColor=vec4(1.,.99,.95,1.);return;}
      if(n.y>.9&&W.y<.06){if(a.r<max(a.g,a.b)*1.05)a=mix(a,vec3(.60,.42,.24),.5);a*=mix(1.,.72,smoothstep(5.5,13.,length(W.xz*vec2(1.15,.8))));float c=floor(W.x/.09),b=floor(W.z/1.8+h(vec2(c,1.))*3.);a*=.86+.24*h(vec2(c,b));a=mix(vec3(dot(a,vec3(.3,.5,.2))),a,1.35)*vec3(1.06,.97,.86);vec3 r=reflect(-v,n);vec2 q=W.xz+r.xz/max(r.y,.05)*7.6;float f=.1+.7*pow(1.-max(dot(n,v),0.),4.);s=texture2D(glow,q/44.+.5).rgb*f*1.5;}
      else if(K>6.5&&K<7.5)a*=.92+.14*h(vec2(floor((abs(n.x)>.5?W.z:W.x)/.11),3.));
      vec3 c=(a*l*vec3(1.05,1.,.94)+s)*1.42;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.22);c=max(c,0.)*(1.-dim*smoothstep(5.,12.,length(W*vec3(1.2,1.1,.75))));gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`;
      const GF = NEAR + 'varying vec3 W;void main(){if(near(W))discard;gl_FragColor=vec4(.8,.92,1.,.35);}';
      for (const q of D.g) {
        const raw = geo.slice(q.off, q.off + q.nv * 20),
          G = new T.BufferGeometry(),
          i16 = new T.InterleavedBuffer(new Int16Array(raw), 10),
          i8 = new T.InterleavedBuffer(new Int8Array(raw), 20),
          u8 = new T.InterleavedBuffer(new Uint8Array(raw), 20),
          u16 = new T.InterleavedBuffer(new Uint16Array(raw), 10),
          A = T.InterleavedBufferAttribute;
        G.setAttribute('pk', new A(i16, 4, 0));
        G.setAttribute('normal', new A(i8, 3, 8, true));
        G.setAttribute('cc', new A(u8, 3, 12, true));
        G.setAttribute('uu', new A(u16, 2, 8, true));
        G.setIndex(new T.BufferAttribute(new Uint32Array(geo.slice(q.off + q.nv * 20, q.off + q.nv * 20 + q.ni * 4)), 1));
        const glass = q.name === 'glass',
          m = new T.Mesh(
            G,
            new T.ShaderMaterial({
              uniforms: U,
              vertexShader: VS,
              fragmentShader: glass ? GF : FS,
              side: T.DoubleSide,
              transparent: glass,
              depthWrite: !glass,
            }),
          );
        m.frustumCulled = false;
        if (!glass) m.renderOrder = -3;
        scene.add(m);
        if (!glass) {
          const v = new Int16Array(raw);
          for (let i = 0; i < q.nv; i++)
            if (v[i * 10 + 3] === 6) {
              const x = v[i * 10] / 1000,
                z = v[i * 10 + 2] / 1000;
              if (!lamps.some((l) => Math.hypot(l[0] - x, l[1] - z) < 0.8)) lamps.push([x, z]);
            }
        }
      }
      const g = glow.getContext('2d');
      g.fillStyle = '#4a4136';
      g.fillRect(0, 0, 256, 256); // 마루에 비치는 전등
      for (const [x, z] of lamps) {
        const X = (x / 44 + 0.5) * 256,
          Y = (z / 44 + 0.5) * 256,
          r = g.createRadialGradient(X, Y, 0, X, Y, 6);
        r.addColorStop(0, '#fff');
        r.addColorStop(0.3, 'rgba(255,250,235,.75)');
        r.addColorStop(1, 'rgba(255,240,210,0)');
        g.fillStyle = r;
        g.fillRect(X - 7, Y - 7, 14, 14);
      }
      const t = new T.CanvasTexture(glow);
      t.flipY = false;
      U.glow.value = t;
      window.GYM = null;
    }
    try {
      await gym();
    } catch (e) {
      // 오래된 브라우저에서는 마루만 깐다
      console.warn('체육관을 못 열어 마루만 깝니다', e);
      const m = new T.Mesh(new T.CircleGeometry(20, 48), new T.MeshLambertMaterial({ color: '#d8b98c' }));
      m.rotation.x = -Math.PI / 2;
      scene.add(m);
    }

    // ---- 코트와 네트 ---- 체육관 한가운데 흰 배구선
    const flat = (w, d, m, x, z, y) => {
      const o = new T.Mesh(new T.PlaneGeometry(w, d), m);
      o.rotation.x = -PI / 2;
      o.position.set(x, y, z);
      scene.add(o);
      return o;
    };
    {
      const line = new T.MeshBasicMaterial({ color: '#ffffff' }),
        w = 0.07,
        y = 0.034;
      flat(
        W * 2,
        L * 2,
        new T.MeshBasicMaterial({ color: '#ee7a26', transparent: true, opacity: 0.5, depthWrite: false }),
        0,
        0,
        0.026,
      );
      for (const z of [-L, -3, 0, 3, L]) flat(W * 2, w, line, 0, z - (Math.sign(z) * w) / 2, y);
      for (const s of [-1, 1]) flat(w, L * 2, line, s * (W - w / 2), 0, y);
      const sh = flat(22, 30, new T.ShadowMaterial({ color: '#3a1606', opacity: 0.42, depthWrite: false }), 0, 0, 0.04);
      sh.receiveShadow = true;
      sh.renderOrder = 1;
      scene.shade = sh;
    }
    const netU = {
      map: {
        value: Player.canvas(1024, 128, (g) => {
          g.clearRect(0, 0, 1024, 128);
          g.strokeStyle = 'rgba(20,24,30,.8)';
          g.lineWidth = 2;
          for (let x = 0; x <= 1024; x += 11.4) {
            g.beginPath();
            g.moveTo(x, 0);
            g.lineTo(x, 128);
            g.stroke();
          }
          for (let y = 0; y <= 128; y += 12.8) {
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(1024, y);
            g.stroke();
          }
          g.fillStyle = '#fff';
          g.fillRect(0, 0, 1024, 11);
          g.fillRect(0, 121, 1024, 7);
        }),
      },
      hit: { value: new T.Vector3(0, 0, 0) },
    };
    {
      const n = new T.Mesh(
        new T.PlaneGeometry(W * 2 + 0.6, 1, 48, 8),
        new T.ShaderMaterial({
          uniforms: netU,
          transparent: true,
          side: T.DoubleSide,
          depthWrite: false,
          vertexShader:
            'uniform vec3 hit;varying vec2 V;void main(){V=uv;vec3 p=position;p.z+=hit.z*exp(-pow((p.x-hit.x)*.9,2.))*sin(uv.y*3.1416);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
          fragmentShader:
            'uniform sampler2D map;varying vec2 V;void main(){vec4 c=texture2D(map,V);if(c.a<.05)discard;gl_FragColor=vec4(pow(c.rgb/max(c.a,.01),vec3(1./2.2)),c.a);}',
        }),
      );
      n.position.y = NET - 0.5;
      n.renderOrder = 3;
      scene.add(n);
      const lam = (c) => new T.MeshLambertMaterial({ color: c }),
        add = (g, c, x, y, z) => {
          const o = new T.Mesh(g, typeof c === 'string' ? lam(c) : c);
          o.position.set(x, y, z);
          o.castShadow = true;
          scene.add(o);
          return o;
        },
        cyl = (r, h) => new T.CylinderGeometry(r, r, h, 16);
      const rod = Player.canvas(8, 128, (g) => {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i % 2 ? '#fff' : '#e0382b';
          g.fillRect(0, i * 16, 8, 16);
        }
      });
      for (const s of [-1, 1]) {
        add(cyl(0.05, NET + 0.08), '#d9dee2', s * (W + 0.55), NET / 2, 0);
        add(cyl(0.13, 1.75), '#00704e', s * (W + 0.55), 0.9, 0);
        add(cyl(0.135, 0.1), '#ffd21f', s * (W + 0.55), 1.45, 0);
        add(cyl(0.014, 1.8), new T.MeshBasicMaterial({ map: rod }), s * W, NET - 0.1, 0);
      }
      const X = W + 1.45;
      for (const [x, z] of [
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ])
        add(cyl(0.028, 1.05), '#39424a', X + x, 0.52, z);
      add(new T.BoxGeometry(0.75, 0.06, 0.75), '#00704e', X, 1.06, 0);
      for (const y of [0.35, 0.7]) add(new T.BoxGeometry(0.05, 0.04, 0.6), '#39424a', X + 0.3, y, 0);
      add(new T.BoxGeometry(0.05, 0.05, 0.7), '#39424a', X - 0.33, 2, 0);
      for (const z of [-0.33, 0.33]) add(cyl(0.02, 0.95), '#39424a', X - 0.33, 1.53, z);
    }

    // ---- 응원단 ---- 선수 모형을 응원 자세로 미리 찍어 두고, 종이 인형처럼 세운다
    const makeCrowd = () => {
      const N = 6,
        cw = 160,
        ch = 320,
        rt = new T.WebGLRenderTarget(cw * N * 2, ch * 3, {
          minFilter: T.LinearMipmapLinearFilter,
          generateMipmaps: true,
          samples: 4,
        }),
        S = new T.Scene(),
        c = new T.PerspectiveCamera(17, 0.5, 1, 20);
      c.position.set(0, 1.45, 7.9);
      c.lookAt(0, 1.13, 0);
      const bake = () => {
        const cc = R.getClearColor(new T.Color()),
          ca = R.getClearAlpha();
        R.setClearColor('#2a1a18', 0);
        rt.scissorTest = true;
        const shirt = [
          ['#00915f', '#ffd21f'],
          ['#ffd21f', '#00704e'],
          ['#ffffff', '#00915f'],
          ['#6a3fa6', '#ffffff'],
          ['#b79be0', '#ffffff'],
          ['#ffffff', '#6a3fa6'],
        ];
        // 다 찍은 뒤 한꺼번에 치운다. 한 명씩 치우면 셰이더를 매번 다시 만드느라 여는 시간이 길어진다
        const made = [];
        for (let i = 0; i < N * 2; i++) {
          const q = i % N,
            k = shirt[(i < N ? 0 : 3) + (q % 3)],
            d = Player.make(
              { hair: (q * 3 + (i >= N ? 1 : 0)) % 4, hc: (q * 5 + 1) % 6, skin: q % 3, num: '', eye: q % 4 },
              { base: k[0], trim: k[1], short: ['#2c3a55', '#4a3a34', '#23262e'][q % 3], pat: q % 3 },
            );
          S.add(d.g);
          d.g.rotation.y = 0.75;
          ['watch', 'cheer', 'fist'].forEach((p, r) => {
            for (let n = 0; n < 40; n++)
              d.update(1 / 20, r ? p : 'stand', { sp: 0, fwd: 0, side: 0, air: 0, tilt: 0, t: q, mood: r ? 'joy' : 'calm' });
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
      const at = [],
        put = (team, x, y, z) => at.push([x, y, z, (Math.random() * N) | 0, team, Math.random()]);
      for (const [x, o] of [
        [-12.75, 0],
        [-13.6, 0.35],
      ])
        for (let z = -8.4; z < 6.2; z += 0.72) put(0, x, 3.02, z + o + Math.random() * 0.22);
      for (const [x, o] of [
        [11.9, 0],
        [12.8, 0.4],
        [13.7, 0.1],
      ])
        for (let z = -5.6; z < 5.4; z += 0.85) put(1, x, 1.02, z + o + Math.random() * 0.25);
      for (const [q, o] of [
        [0, 0],
        [0.9, 0.35],
      ])
        for (let x = -8.6; x < 8.7; x += 0.74) {
          const X = x + o + Math.random() * 0.2;
          put(X < 0 ? 0 : 1, X, 0, -13.1 - q + X * X * 0.026);
        }
      at.sort((a, b) => a[2] - b[2]);
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(at.flatMap((a) => a.slice(0, 3))), 3));
      g.setAttribute('id', new T.InstancedBufferAttribute(new Float32Array(at.flatMap((a) => a.slice(3))), 3));
      g.instanceCount = at.length;
      const U = { map: { value: rt.texture }, dim: DIM, t: { value: 0 }, hype: { value: new T.Vector2() } },
        m = new T.Mesh(
          g,
          new T.ShaderMaterial({
            uniforms: U,
            side: T.DoubleSide,
            vertexShader: `attribute vec3 at,id;uniform float t;uniform vec2 hype;varying vec2 V;varying float D;void main(){float h=id.y<.5?hype.x:hype.y,f=t*(5.+id.z*2.)+id.z*40.;float on=step(id.z,h+.3),row=on*(1.+step(.62,fract(id.z*7.+t*.35)));vec3 w=at;w.y+=on*abs(sin(f))*(.05+.2*h);
      vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-at));vec2 p=position.xy;w+=r*(p.x*1.18+sin(f*.5)*.03*p.y)+vec3(0.,p.y*2.36-.05,0.);float u=id.y<.5?p.x+.5:.5-p.x;V=vec2((id.x+id.y*6.+u)/12.,(row+p.y)/3.);D=.82+.18*id.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
            fragmentShader:
              'uniform sampler2D map;uniform float dim;varying vec2 V;varying float D;void main(){vec4 c=texture2D(map,V);if(c.a<.45)discard;gl_FragColor=vec4(c.rgb/max(c.a,.01)*D*(1.-dim*.75),1.);}',
          }),
        );
      m.frustumCulled = false;
      scene.add(m);
      const sign = (s, bg, fg, w, x, y, z, ry) => {
        const o = new T.Mesh(
          new T.PlaneGeometry(w, 0.82),
          new T.MeshBasicMaterial({
            map: Player.canvas((w * 160) | 0, 131, (g) => {
              const X = w * 160;
              g.fillStyle = bg;
              g.fillRect(0, 0, X, 131);
              g.strokeStyle = fg;
              g.lineWidth = 6;
              g.strokeRect(9, 9, X - 18, 113);
              g.fillStyle = fg;
              g.font = '88px "Do Hyeon",sans-serif';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillText(s, X / 2, 71, X - 40);
            }),
            side: T.DoubleSide,
          }),
        );
        o.position.set(x, y, z);
        o.rotation.y = ry;
        scene.add(o);
      };
      sign('우리들의 배구 한판', '#013d2c', '#ffd21f', 7.6, 0, 4.15, -15.3, 0);
      sign('우리 팀 파이팅!', '#ffd21f', '#013d2c', 3.7, -11.72, 3.5, 2.6, PI / 2);
      sign('날아라 스파이크', '#00704e', '#ffffff', 3.9, -11.72, 3.5, -2.2, PI / 2);
      sign('끝까지 간다!', '#ffffff', '#00704e', 3.3, -11.72, 3.5, -6.4, PI / 2);
      sign('막아라 이겨라', '#6a3fa6', '#ffffff', 3.6, 10.46, 0.55, -2.6, -PI / 2);
      sign('오늘은 우리가!', '#ffffff', '#6a3fa6', 3.4, 10.46, 0.55, 2.2, -PI / 2);
      return {
        bake, // 그래픽이 끊겼다 돌아오면 찍어 둔 그림이 사라지므로 다시 찍는다
        hype: [0, 0],
        update(dt) {
          U.t.value += dt;
          for (const i of [0, 1]) this.hype[i] *= Math.exp(-dt * 0.55);
          U.hype.value.set(this.hype[0], this.hype[1]);
        },
      };
    };

    return { DIM, flat, netU, makeCrowd };
  },
};

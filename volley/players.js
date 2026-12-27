// 선수: model.js 의 몸에 옷과 표정을 입히고 뼈를 움직인다. 모형의 앞은 +z
window.Player = (() => {
  'use strict';
  const T = THREE, D = window.PMODEL, HAIRS = ['pony', 'bob', 'bun', 'long'], NAMES = ['묶은 머리', '단발', '똥머리', '긴 머리'];
  const HC = ['#43302b', '#6d4532', '#2e2a30', '#8e5a3c', '#b98450', '#7c4a58'], SC = ['#ffe3d2', '#fbd3b8', '#edb893'];
  const canvas = (w, h, f, plain) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.encoding = plain ? T.LinearEncoding : T.sRGBEncoding; t.premultiplyAlpha = !!plain; t.anisotropy = 4; return t; };
  let raw = null; const geos = {};
  async function load() { const b = Uint8Array.from(atob(D.data), (c) => c.charCodeAt(0)); raw = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); D.data = null; }
  function geo(q) {
    const g = new T.BufferGeometry(), n = q.nv, s = new Int16Array(raw, q.off, n * 10), b = new Int8Array(raw, q.off, n * 20), u = new Uint8Array(raw, q.off, n * 20), P = new Float32Array(n * 3), N = new Float32Array(n * 3), M = new Float32Array(n * 2), I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { let t = 0; for (let k = 0; k < 3; k++) { P[i * 3 + k] = s[i * 10 + k] / 1e4; N[i * 3 + k] = b[i * 20 + 8 + k] / 127; } M[i * 2] = s[i * 10 + 3]; M[i * 2 + 1] = b[i * 20 + 11] / 127; for (let k = 0; k < 4; k++) t += u[i * 20 + 16 + k]; for (let k = 0; k < 4; k++) { I[i * 4 + k] = u[i * 20 + 12 + k]; W[i * 4 + k] = u[i * 20 + 16 + k] / t; } }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('mid', new T.BufferAttribute(M, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W, 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(raw, q.off + n * 20, q.ni), 1)); return g;
  }
  const get = (k) => geos[k] = geos[k] || geo(k === 'body' ? D.body : D.hair[k]);

  // ---- 표정 ---- 그림은 face.js
  const FACES = Face.MOOD, fc = {}, sc = {};
  const faceTex = (eye, brow) => fc[eye + brow] = fc[eye + brow] || canvas(...Face.size, (g) => Face.draw(g, eye, brow), true);
  const shadeTex = (k) => sc[k] = sc[k] || canvas(320, 256, (g) => { g.translate(160 - 5, 11); g.scale(2, 2); g.fillStyle = '#fff'; for (const q of D.shade[k] || []) { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); } }); // 앞머리가 이마에 드리운 그늘
  const numTex = (n, name) => canvas(256, 256, (g) => { if (name) { g.font = '46px "Do Hyeon",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(name, 128, 34); } g.font = (name ? '190px' : '200px') + ' "Do Hyeon",sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 128, name ? 158 : 138); });

  // ---- 그리는 방식: 두 단계 만화 음영, 테두리 빛, 머리 윤기 ----
  const LIGHT = { sun: { value: new T.Vector3(.45, .8, .42).normalize() } };
  const VS = `#include <common>
    #include <skinning_pars_vertex>
    attribute vec2 mid;varying vec3 vP,vN,vB,vV;varying vec3 vM;uniform float line,flip;
    void main(){vB=position;vM=vec3(mod(mid.x,16.),floor(mid.x/16.)/127.,mid.y);
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w=modelMatrix*vec4(transformed,1.);vN=normalize(mat3(modelMatrix)*objectNormal);vV=cameraPosition-w.xyz;float hair=step(6.5,vM.x)*step(vM.x,7.5);w.xyz+=vN*line*clamp(length(vV)*.00128,.0016,.02)*(vM.x>8.5?.8:1.)*mix(1.,.85*(1.-.6*vM.z),hair);if(flip>.5)w.y=-w.y;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const FS = `uniform vec3 col[10];uniform vec3 trim,sun;uniform sampler2D face,num,bang;uniform float line,flip,mood,pat,flash;varying vec3 vP,vN,vB,vV,vM;
    vec3 lin(vec3 c){return pow(c,vec3(2.2));}
    void main(){int k=int(vM.x+.5);vec3 c;for(int i=0;i<10;i++)if(i==k)c=col[i];float dark=0.;bool cloth=k==1||k==2;
    if(k==1){float ax=abs(vB.x);float st=0.;
      if(pat<.5)st=step(.112,ax)*step(vB.y,1.25)*step(abs(vB.z),.036);else if(pat<1.5)st=step(abs(vB.y-1.315+ax*.9),.022);else if(pat<2.5)st=step(1.305-ax*.35,vB.y);else if(pat<3.5)st=step(.5,fract((vB.x+vB.y)*9.))*step(vB.y,1.05);else st=step(abs(vB.x),.0035)*step(0.,vB.z);
      float al=(ax-.126)*.717-(vB.y-1.325)*.697;st=max(st,step(.140,al)*step(.138,ax)*step(1.15,vB.y));st=max(st,1.-step(.020,length((vB-vec3(0.,1.415,.008))*vec3(1.,.9,1.))-.064));c=mix(c,trim,st);
      vec2 u=vec2(vB.x*sign(vB.z)/.19+.5,(vB.y-1.075)/.19);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)c=mix(c,vec3(1.),texture2D(num,u).a);
      dark=.30*step(abs(vB.y-.882),.0016)+.30*step(abs(al-.139),.0012)*step(.138,ax)*step(1.15,vB.y);}
    if(k==2){c=mix(c,trim,step(.118,abs(vB.x))*step(abs(vB.z),.022));dark=.3*step(abs(vB.y-.770),.0014);}
    if(k==3&&vB.y<.6)dark=.35*step(abs(length(vB.xy-vec2(sign(vB.x)*.092,.488))-.034),.0016)*step(.03,vB.z);
    if(k==4)c=mix(c,trim,step(abs(vB.y-.308),.0045)+step(abs(vB.y-.292),.0045));
    if(k==5){float z=vB.z,y=vB.y,x=abs(abs(vB.x)-.094);c=mix(c,vec3(1.),step(.103,z)*step(y,.062));float s=step(abs(z-.006-(y-.05)*.9),.007)+step(abs(z-.030-(y-.05)*.9),.007);c=mix(c,trim,min(1.,s)*step(.024,x)*step(y,.088));c=mix(c,vec3(1.),step(x,.021)*step(.018,z)*step(z,.082)*step(.5,fract(z*78.)));c=mix(c,trim,step(.094,y)*step(y,.103));}
    if(k==6)c=mix(c,trim,step(abs(vB.y-.017),.0035));
    if(k==9){c=col[0];float er=length(vec2((vB.z+.014)/.0110,(vB.y-1.5261)/.0165));if(abs(vB.x)>.128&&vB.z<.006&&abs(er-1.)<.13)dark=.6;if(vB.z>.02){vec2 u=vec2((vB.x+.1088)/.2176,(vB.y-1.4458)/.17408);if(u.x>0.&&u.x<1.){if(u.y>0.)dark=.60*texture2D(bang,vec2(u.x,min(u.y,.995))).a;if(u.y>0.&&u.y<1.){vec2 q=vec2(mod(mood,3.),floor(mood/3.));vec4 t=texture2D(face,vec2((q.x+u.x)/3.,1.-(q.y+1.-u.y)/2.));c=c*(1.-t.a)+t.rgb;dark*=1.-.55*t.a;}}}}
    if(line>.5){vec3 q=lin(c);gl_FragColor=vec4(pow(q*(k==0||k==9?vec3(.26,.11,.08):k==7?vec3(.20,.15,.14):vec3(.16,.11,.11))+vec3(.012,.005,.004),vec3(1./2.2)),1.);return;}
    c=lin(c);vec3 n=normalize(vN),v=normalize(vV);float d=dot(n,sun),ao=k==7?1.:vM.z;
    if(k==7){c*=mix(.72,1.,smoothstep(.0,.35,vM.z))*(.90+.20*vM.y);c=mix(c,c*1.35+.012,smoothstep(.55,1.,vM.z));}
    float lit=d+(k==9?.16:0.)-(1.-ao)*(cloth?.75:.55),s=smoothstep(-.02,.045,lit),s2=smoothstep(-.52,-.46,lit);
    bool skin=k==0||k==9;vec3 sh=skin?vec3(.98,.78,.72):k==4||k==3||k==6?vec3(.80,.79,.88):k==7?vec3(.74,.66,.70):vec3(.70,.68,.80);
    if(k==0&&vB.y>1.38&&abs(vB.x)<.08)s*=smoothstep(1.405,1.395,vB.y);
    vec3 o=c*mix(sh*mix(.90,1.,s2),vec3(1.05,1.02,.99),s*(1.-dark));if(skin)o+=c*vec3(.08,.01,.0)*smoothstep(-.10,.0,lit)*(1.-smoothstep(.0,.10,lit));
    o+=c*vec3(.20,.12,.05)*max(-n.y,0.);float r=1.-max(dot(n,v),0.);o+=(c*.75+.10)*smoothstep(.62,.70,r)*smoothstep(.0,.25,d)*(skin?.05:.18);
    if(k==7){float R=vM.y*127.,xp=R>126.5?.046:R>125.5?-.046:R>124.5?.016:-.041;bool cap=R>123.5;float an=vB.z>-.01?atan(vB.x-xp,1.7926-vB.y):R>125.5?atan(vB.x,vB.y-1.7083)*1.6:atan(vB.x,-vB.z-.02);
      float seam=smoothstep(.0,.03,abs(vB.z+.01));float id=floor(an*3.2),f=fract(an*3.2),q=fract(sin(id*12.7+R)*43.7),y0=1.7831-.05-q*.09;
      if(cap){float w=.030*smoothstep(0.,.05,y0+.03-vB.y)*smoothstep(-.10,-.02,vB.y-y0+.10+q*.06);o*=1.-.42*(1.-smoothstep(w*.5,w+.004,abs(f-.5)))*step(.001,w)*seam;}
      if(cap){float h=vB.y-1.7219+.10*vB.x*vB.x*8.-.010*sin(id*2.4),m=fract(an*9.6);o+=(c*.42+.035)*smoothstep(.013,.010,abs(h)+.010*abs(m-.5)*2.)*smoothstep(.40,.30,abs(m-.5))*step(.35,q)*seam*smoothstep(.2,.4,dot(n,v));}}
    if(k==5||k==6)o+=.10*smoothstep(.93,.95,dot(n,normalize(sun+v)));
    o=mix(o,vec3(1.),flash);gl_FragColor=vec4(pow(o,vec3(1./2.2)),flip>.5?.30*exp(vP.y*1.5):1.);}`;
  const C = (h) => { const c = new T.Color(); c.set(h); return new T.Vector3(c.r, c.g, c.b); };

  // ---- 자세 ---- sh [앞뒤, 벌림, 비틀기], el, hp [앞뒤, 벌림], kn, an / to [숙임, 비틀기, 기울임], hd 고개. 왼쪽, 오른쪽 순서
  const P = {
    stand: { to: [.03, 0, 0], sh: [[-.05, .14, 0], [-.05, .14, 0]], el: [-.22, -.22], hp: [[-.02, .05], [.02, .05]], kn: [.05, .05], hd: 0 },
    ready: { to: [.55, 0, 0], sh: [[-.72, .3, 0], [-.72, .3, 0]], el: [-1.0, -1.0], hp: [[-.85, .28], [-.85, .28]], kn: [1.12, 1.12], hd: -.45 },
    watch: { to: [.3, 0, 0], sh: [[-.45, .22, 0], [-.45, .22, 0]], el: [-.9, -.9], hp: [[-.42, .18], [-.42, .18]], kn: [.62, .62], hd: -.35 },
    bump: { to: [.6, 0, 0], sh: [[-1.5, -.42, 0], [-1.5, -.42, 0]], el: [0, 0], hp: [[-1.1, .3], [-.85, .3]], kn: [1.45, 1.35], hd: -.5 },
    bumpUp: { to: [.22, 0, 0], sh: [[-1.85, -.40, 0], [-1.85, -.40, 0]], el: [0, 0], hp: [[-.4, .24], [-.15, .24]], kn: [.5, .45], hd: -.55 },
    set: { to: [.05, 0, 0], sh: [[-2.45, .42, 0], [-2.45, .42, 0]], el: [-1.35, -1.35], hp: [[-.5, .16], [-.25, .16]], kn: [.75, .65], hd: -.7 },
    setUp: { to: [-.08, 0, 0], sh: [[-2.9, .14, 0], [-2.9, .14, 0]], el: [-.12, -.12], hp: [[-.1, .1], [.12, .1]], kn: [.05, .1], hd: -.7 },
    crouch: { to: [.75, 0, 0], sh: [[.95, .2, 0], [.95, .2, 0]], el: [-.25, -.25], hp: [[-1.05, .1], [-.75, .1]], kn: [1.35, 1.45], hd: -.6 },
    wind: { to: [-.42, -.55, .12], sh: [[-2.75, .2, 0], [-2.55, 1.15, 0]], el: [-.15, -1.75], hp: [[.35, .08], [.2, .12]], kn: [1.35, 1.6], hd: -.25 },
    smash: { to: [.55, .5, -.1], sh: [[-.35, .35, 0], [-2.2, .02, 0]], el: [-1.2, -.05], hp: [[-.45, .1], [-.2, .1]], kn: [.45, .55], hd: -.05 },
    follow: { to: [.75, .55, -.1], sh: [[.1, .4, 0], [-.7, -.25, 0]], el: [-1.1, -.15], hp: [[-.6, .1], [-.35, .1]], kn: [.6, .7], hd: -.2 },
    tip: { to: [-.05, .1, 0], sh: [[-1, .3, 0], [-2.8, .06, 0]], el: [-.8, -.15], hp: [[0, .08], [.1, .08]], kn: [.7, .9], hd: -.3 },
    block: { to: [.04, 0, 0], sh: [[-2.95, .10, 0], [-2.95, .10, 0]], el: [-.02, -.02], hp: [[-.05, .08], [.05, .08]], kn: [.25, .35], hd: -.35 },
    dive: { to: [.1, 0, 0], sh: [[-2.85, -.15, 0], [-2.85, -.15, 0]], el: [0, 0], hp: [[.15, .1], [.05, .16]], kn: [.4, .9], hd: -.75 },
    hold: { to: [.1, 0, 0], sh: [[-.55, .16, 0], [-.2, .2, 0]], el: [-.95, -.4], hp: [[-.12, .08], [.08, .08]], kn: [.12, .1], hd: .12 },
    toss: { to: [-.18, -.35, 0], sh: [[-2.6, .1, 0], [-1.9, 1.2, 0]], el: [-.05, -1.7], hp: [[-.15, .08], [.15, .08]], kn: [.15, .25], hd: -.55 },
    cheer: { to: [-.12, 0, 0], sh: [[-2.75, .5, 0], [-2.75, .5, 0]], el: [-.4, -.4], hp: [[-.05, .14], [.05, .14]], kn: [.15, .15], hd: -.25 },
    fist: { to: [.18, .25, 0], sh: [[-.5, .5, 0], [-1.15, .25, 0]], el: [-1.9, -2.1], hp: [[-.35, .22], [-.1, .22]], kn: [.5, .35], hd: -.15 },
    sad: { to: [.42, 0, 0], sh: [[-.32, .02, 0], [-.32, .02, 0]], el: [-.1, -.1], hp: [[-.1, .06], [-.1, .06]], kn: [.2, .2], hd: .55 },
    signalR: { to: [0, 0, .04], sh: [[-.05, .14, 0], [0, 1.62, 0]], el: [-.25, 0], hp: [[-.02, .08], [.02, .08]], kn: [.03, .03], hd: 0 },
    signalL: { to: [0, 0, -.04], sh: [[0, 1.62, 0], [-.05, .14, 0]], el: [0, -.25], hp: [[-.02, .08], [.02, .08]], kn: [.03, .03], hd: 0 },
    knees: { to: [.95, 0, 0], sh: [[-1.05, .12, 0], [-1.05, .12, 0]], el: [-.35, -.35], hp: [[-.55, .2], [-.55, .2]], kn: [.75, .75], hd: -.1 },
  };

  // look: { hair, hc 머리 색, skin, num }, kit: { base, trim, short, pat }
  function make(look, kit, mirror) {
    const g = new T.Group(), body = new T.Group(); g.add(body); body.scale.setScalar(.985); const bones = D.bones.map(([n]) => { const b = new T.Bone(); b.name = n; return b; }), B = {}, rest = {};
    D.bones.forEach(([n, p, at], i) => { const b = bones[i], q = p < 0 ? [0, 0, 0] : D.bones[p][2]; b.position.set(at[0] - q[0], at[1] - q[1], at[2] - q[2]); (p < 0 ? body : bones[p]).add(b); B[n] = b; });
    // 팔은 벌린 채 만들었으므로, 처음 각도를 뼈에 심어 '아래로 늘어뜨림'을 0으로 삼는다
    for (const [s, k] of [[1, 'L'], [-1, 'R']]) { B['arm' + k].rotation.z = s * D.arm; for (const n of ['fore', 'hand']) { const b = B[n + k]; b.position.applyAxisAngle(new T.Vector3(0, 0, 1), -s * D.arm); } }
    body.updateMatrixWorld(true); const inv = bones.map((b) => b.matrixWorld.clone().invert()); const skel = new T.Skeleton(bones, inv);
    const U = { col: { value: [] }, trim: { value: null }, face: { value: null }, num: { value: null }, bang: { value: null }, mood: { value: 0 }, pat: { value: 0 }, flash: { value: 0 }, sun: LIGHT.sun }, mk = (line, flip, more) => new T.ShaderMaterial({ uniforms: { ...U, line: { value: line }, flip: { value: flip } }, vertexShader: VS, fragmentShader: FS, side: line || flip ? T.BackSide : T.FrontSide, ...more }), m0 = mk(0, 0), m1 = mk(1, 0), m2 = mirror && mk(0, 1, { depthTest: false, depthWrite: false, blending: T.CustomBlending }), // m2: 마루에 비친 모습
       I = new T.Matrix4();
    const parts = []; const part = (k) => { const q = [m0, m1, m2].filter(Boolean).map((m) => { const o = new T.SkinnedMesh(get(k), m); o.bind(skel, I); o.frustumCulled = false; o.castShadow = m === m0; if (m === m2) o.renderOrder = -1; body.add(o); return o; }); parts.push(q); return q; }; part('body'); let hair = null;
    const dress = (l, t) => { look = l; kit = t; const h = HC[l.hc] || HC[0]; U.col.value = [SC[l.skin] || SC[0], t.base, t.short, t.short, '#ffffff', t.base === '#ffffff' ? t.trim : t.base, '#ffffff', h, t.trim === '#ffffff' ? t.base : t.trim, SC[l.skin] || SC[0]].map(C); U.trim.value = C(t.trim); U.pat.value = t.pat || 0; if (U.num.value) U.num.value.dispose(); U.face.value = faceTex((l.eye ?? l.hair) % 4, h); U.bang.value = shadeTex(HAIRS[l.hair] || 'pony'); U.num.value = numTex(l.num, t.name); if (hair) { for (const o of hair) body.remove(o); parts.splice(parts.indexOf(hair), 1); } hair = part(HAIRS[l.hair] || 'pony'); }; dress(look, kit);
    const cur = {}; let run = 0, sway = 0, sv = 0, blink = 2, sq = 0; const K = (k, v, a) => cur[k] = cur[k] === undefined ? v : cur[k] + (v - cur[k]) * a;
    return {
      g, bones: B, uniforms: U, dress, get look() { return look; }, free() { m0.dispose(); m1.dispose(); U.num.value.dispose(); skel.dispose(); }, reflect(v) { for (const q of parts) if (q[2]) q[2].visible = v; }, outline(v) { for (const q of parts) q[1].visible = v; },
      // sp 달리는 빠르기, fwd/side 몸 기준 방향, air 뜬 높이, tilt 몸 날리기, fast 순간 동작, look 고개 방향(좌우, 위아래)
      update(dt, pose, o) {
        const q = P[pose] || P.ready, a = 1 - Math.exp(-dt * (o.fast ? 30 : 12)), air = o.air > .02, mv = air ? 0 : Math.min(1, o.sp / 3.6), f = o.sp > .2 ? o.fwd : 0; run += dt * (6 + o.sp * 1.9);
        const s1 = Math.sin(run), c1 = Math.cos(run), arms = /ready|watch|stand|hold/.test(pose) ? mv : 0, st = f || .35; sq += (((o.land || 0) > 0 ? .3 : 0) - sq) * (1 - Math.exp(-dt * 18)); const br = Math.sin(o.t * 2.6 + (look.num || 0)) * .02;
        const tx = K('tx', q.to[0] * (1 - mv * .35) + mv * .22 * f + br + sq * .5, a), ty = K('ty', q.to[1] + s1 * mv * .16, a), tz = K('tz', q.to[2] - o.side * mv * .14, a);
        B.spine.rotation.set(tx * .5, ty * .45, tz * .5); B.chest.rotation.set(tx * .5, ty * .55, tz * .5); const hx = K('hx', q.hd - (o.look ? o.look[1] : 0), 1 - Math.exp(-dt * 10)), hy = K('hy', o.look ? o.look[0] : 0, 1 - Math.exp(-dt * 9)); B.neck.rotation.set(hx * .4, hy * .4 - ty * .4, 0); B.head.rotation.set(hx * .6, hy * .6 - ty * .4, 0);
        for (const [i, k, s] of [[0, 'L', 1], [1, 'R', -1]]) {
          const w = (i ? 1 : -1) * s1, sh = q.sh[i], hp = q.hp[i], ph = i ? s1 : -s1, lift = Math.max(0, i ? -c1 : c1);
          const x = K('a' + k, sh[0] * (1 - arms * .6) + w * -arms * .85 * st, a), z = K('b' + k, sh[1], a), e = K('e' + k, q.el[i] * (1 - arms * .3) - arms * .85, a); B['arm' + k].rotation.set(x, 0, s * z, 'XZY'); B['fore' + k].rotation.x = e; B['hand' + k].rotation.x = pose === 'smash' || pose === 'follow' ? .5 : /set/.test(pose) ? -.5 : -.08;
          const lx = K('l' + k, hp[0] * (1 - mv * .55) + ph * mv * .95 * st - sq, a), lz = K('m' + k, hp[1] * (1 - mv * .5) + o.side * s * s1 * mv * .3 * (1 - Math.abs(f)), a), n = K('n' + k, q.kn[i] * (1 - mv * .45) + lift * mv * 1.25 + sq * 1.9, a); B['leg' + k].rotation.set(lx, 0, s * lz, 'XZY'); B['shin' + k].rotation.x = n; B['foot' + k].rotation.x = air ? .75 : -(lx + n) * (lift > .3 && mv > .3 ? .3 : 1) + (mv > .3 ? lift * .5 : 0);
        }
        const leg = (k) => (.41 * Math.cos(cur['l' + k]) + .40 * Math.cos(cur['l' + k] + cur['n' + k])) * Math.cos(cur['m' + k]) + .085 + .035; B.hips.position.y = K('y', air ? .93 : Math.max(leg('L'), leg('R')) + (mv > .3 ? Math.abs(c1) * .035 * mv : 0), air ? a : 1); B.hips.rotation.y = -ty * .4; B.hips.position.z = -tx * .10;
        body.rotation.x = o.tilt * 1.38; body.position.set(0, o.tilt * .13, -o.tilt * .45); const vv = o.sp * .11 + (o.vy || 0) * -.10; sv += ((vv - sway) * 60 - sv * 7) * dt; sway += sv * dt; B.tail2.rotation.set(-Math.max(-.5, Math.min(.7, sway * .9)) + tx * .15, 0, s1 * mv * .18); B.tail.rotation.set(-Math.max(-.9, Math.min(1.1, sway)) - tx * .5, 0, s1 * mv * .22);
        blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 3; const mood = o.mood || 'calm'; U.mood.value = mood === 'calm' && blink < .11 ? 1 : FACES[mood];
      },
    };
  }
  return { load, make, canvas, HAIRS, NAMES, HC, SC, LIGHT, FACES, geo: get, P };
})();

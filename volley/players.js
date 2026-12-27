// 선수: model.js 의 몸에 옷과 표정을 입히고 뼈를 움직인다. 모형의 앞은 +z
window.Player = (() => {
  'use strict';
  const T = THREE, D = window.PMODEL, HAIRS = ['ace', 'bob', 'fluff', 'braid'], NAMES = ['에이스', '세터', '리베로', '미들 블로커'];
  const HC = ['#4a3229', '#2b272c', '#b58a5c', '#26272b', '#7a4630', '#8a5560'], SC = ['#fbdcc6', '#eab48e', '#ffe3d3'];
  // 네 선수: 키, 머리 색, 살갗, 등번호, 머리 장식, 보호대, 양말 줄, 신발, 그리고 자기 유니폼
  const NAVY = '#2c3860', CHAR = [
    { tall: 1, hc: 0, skin: 1, num: 1, band: '#c8323c', pad: '#eceae6', elbow: 1, stripe: 1, shoe: '#f4f3f1', kit: { base: NAVY, trim: '#c22f3e', short: NAVY, line: '#f2efee', num: '#ffffff' } },
    { tall: 0.975, hc: 1, skin: 2, num: 2, band: '#c3c8d2', pad: '#2e3654', elbow: 0, shoe: '#f1f3f6', kit: { base: NAVY, trim: '#e9ebf0', short: NAVY, line: '#a9b2c6', num: '#ffffff', shoe: '#33589a' } },
    { tall: 0.90, hc: 2, skin: 0, num: 5, band: '#f3f3f1', pad: '#c96c33', elbow: 1, brace: 1, shoe: '#f4f3f1', kit: { base: '#ee7f2b', trim: '#28325a', short: '#ee7f2b', line: '#ffffff', num: '#28325a', shoe: '#e6762a' } },
    { tall: 1.06, hc: 3, skin: 0, num: 4, band: '#2b9a97', pad: '#33343a', elbow: 1, shoe: '#2ba39d', kit: { base: NAVY, trim: '#2f9d9a', short: NAVY, line: '#dfeeee', num: '#f1f4f6', shoe: '#1d6f74' } },
  ];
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
  // 등번호 그림 두 칸: 번호, 학교 이름과 번호
  const numTex = (n, name) => canvas(512, 256, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '228px "Do Hyeon",sans-serif'; g.fillText(n, 128, 138); if (name) { g.font = '50px "Do Hyeon",sans-serif'; g.fillText(name, 384, 34); } g.font = '180px "Do Hyeon",sans-serif'; g.fillText(n, 384, 156); });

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
  const [HS, H0, H1, HD] = D.head, HL = (x) => (x * HS).toFixed(5), HY = (y) => (H0 + (y - H0) * HS + HD).toFixed(5), HZ = (z) => (H1 + (z - H1) * HS).toFixed(5); // 머리 좌표
  const FS = `uniform vec3 col[10];uniform vec3 trim,sun;uniform sampler2D face,num,bang;uniform float line,flip,mood,pat,flash,elb,brace,stripe,slv;uniform vec3 edge,ncol,ntrim;varying vec3 vP,vN,vB,vV,vM;
    vec3 lin(vec3 c){return pow(c,vec3(2.2));}
    void main(){int k=int(vM.x+.5);vec3 c;for(int i=0;i<10;i++)if(i==k)c=col[i];float dark=0.;if(k==3&&vB.y>.8&&elb<.5)discard;if(k==1&&vM.y>.004&&slv<.5)discard;bool cloth=k==1||k==2;
    if(k==1){float ax=abs(vB.x),y=vB.y,az=abs(vB.z+.004);
      float V=vB.z>-.012?((1.326+1.02*ax)-y)/1.43:9.,al=(ax-.138)*.717-(y-1.330)*.697,hem=y>1.2?ax-.124-.13*(1.385-y):-9.;
      if(pat<8.5){float w=.036+.030*smoothstep(1.05,.90,y)+.010*smoothstep(1.12,1.24,y),e=az-w,sd=step(.085,ax)*step(y,1.262);c=mix(c,edge,sd*step(e,.0075));c=mix(c,trim,sd*step(e,0.));
        vec2 a=vec2(ax,y)-vec2(.052,1.372),b=vec2(.088,-.100);float h=clamp(dot(a,b)/dot(b,b),0.,1.),q=length(a-b*h);if(vB.z>0.){c=mix(c,edge,step(q,.0085)*step(.0,V-.012));c=mix(c,trim,step(q,.0050)*step(.0,V-.012));}
        if(pat>.5&&pat<1.5)c=mix(c,trim,step(abs(y-1.13+ax*.5),.012)*step(e*-1.,0.));else if(pat>1.5&&pat<2.5)c=mix(c,trim,step(y,.93)*step(-e,0.));
        c=mix(c,trim,max(step(V,.0165),step(-.0150,hem)));c=mix(c,edge,step(abs(V-.0175),.0014));dark=.35*step(abs(V-.0195),.0010)+.35*step(abs(hem+.0160),.0011);
        if(vB.z<=-.012)c=mix(c,trim,1.-step(.018,length((vB-vec3(0.,1.415,0.))*vec3(1.,.9,1.))-.062));}
      else{c=mix(c,trim,max(step(V,.012),step(ax,.0035)*step(0.,vB.z)));if(vM.y>.004)c=mix(c,trim,step(.140,al));}
      float bk=step(vB.z,0.);vec2 u=bk>.5?vec2(-vB.x/.20+.5,(y-1.10)/.20):vec2(vB.x/.165+.5,(y-1.105)/.165);
      if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float m=texture2D(num,vec2((u.x+bk)*.5,u.y)).a;c=mix(c,ncol,smoothstep(.35,.65,m));}
      if(bk<.5){u=vec2((vB.x-.073)/.046+.5,(y-1.268)/.046);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)c=mix(c,ncol,smoothstep(.3,.7,texture2D(num,vec2(u.x*.5,u.y)).a));}
      dark+=.30*step(abs(y-.882),.0016);}
    if(k==2){float ax=abs(vB.x),e=abs(vB.z)-.034;c=mix(c,edge,step(.095,ax)*step(e,.007));c=mix(c,trim,step(.095,ax)*step(e,0.));dark=.3*step(abs(vB.y-.770),.0014);
      vec2 u=vec2((vB.x-.108)/.052+.5,(vB.y-.780)/.052);if(vB.z>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)c=mix(c,ncol,smoothstep(.3,.7,texture2D(num,vec2(u.x*.5,u.y)).a));}
    if(k==3&&vB.y<.6)dark=.35*step(abs(length(vB.xy-vec2(sign(vB.x)*.092,.488))-.034),.0016)*step(.03,vB.z);
    if(k==4){c=mix(c,trim,stripe*step(abs(vB.y-.300),.0060));if(brace>.5&&vB.y<.205){c=vec3(.20,.21,.26);dark=.5*step(abs(vB.y-.150),.0022)+.5*step(abs(vB.y-.182),.0018);}}
    if(k==5){float z=vB.z,y=vB.y,x=abs(abs(vB.x)-.094);c=mix(c,ntrim,step(z,-.030)*step(.050,y)+step(.103,z)*step(y,.060));float s=step(abs(z-.006-(y-.05)*.9),.0065)+step(abs(z-.032-(y-.05)*.9),.0065);c=mix(c,ntrim,min(1.,s)*step(.024,x)*step(y,.088));c=mix(c,vec3(1.),step(x,.021)*step(.018,z)*step(z,.082)*step(.5,fract(z*78.)));c=mix(c,ntrim,step(.094,y)*step(y,.110));}
    if(k==6)c=mix(c,vec3(.80,.60,.38),step(vB.y,.010));
    if(k==9){c=col[0];float er=length(vec2((vB.z-(${HZ(-.013)}))/${HL(.0095)},(vB.y-${HY(1.541)})/${HL(.0175)}));if(abs(vB.x)>${HL(.106)}&&vB.z<.006&&abs(er-1.)<.13)dark=.6;if(vB.z>.02){vec2 u=vec2(vB.x/${HL(.160)}+.5,(vB.y-${HY(1.497)})/${HL(.128)});if(u.x>0.&&u.x<1.){if(u.y>0.)dark=.62*texture2D(bang,vec2(u.x,min(u.y,.995))).a;if(u.y>0.&&u.y<1.){vec2 q=vec2(mod(mood,3.),floor(mood/3.));vec4 t=texture2D(face,vec2((q.x+u.x)/3.,1.-(q.y+1.-u.y)/2.));c=c*(1.-t.a)+t.rgb;dark*=1.-.55*t.a;}}}}
    if(line>.5){vec3 q=lin(c);gl_FragColor=vec4(pow(q*(k==0||k==9?vec3(.26,.11,.08):k==7?vec3(.20,.15,.14):vec3(.16,.11,.11))+vec3(.012,.005,.004),vec3(1./2.2)),1.);return;}
    c=lin(c);vec3 n=normalize(vN),v=normalize(vV);float d=dot(n,sun),ao=k==7?1.:vM.z;
    if(k==7){c*=mix(.72,1.,smoothstep(.0,.35,vM.z))*(.90+.20*vM.y);c=mix(c,c*1.35+.012,smoothstep(.55,1.,vM.z));}
    float lit=d+(k==9?.24:0.)-(1.-ao)*(cloth?.75:.55),s=smoothstep(-.02,.045,lit),s2=smoothstep(-.52,-.46,lit);
    bool skin=k==0||k==9;vec3 sh=skin?vec3(.93,.70,.63):k==4||k==3||k==6?vec3(.80,.79,.88):k==7?vec3(.60,.53,.58):vec3(.62,.62,.76);
    if(k==0&&vB.y>1.38&&abs(vB.x)<.08)s*=smoothstep(1.405,1.395,vB.y);
    vec3 o=c*mix(sh*mix(.90,1.,s2),vec3(1.05,1.02,.99),s*(1.-dark));if(skin)o+=c*vec3(.08,.01,.0)*smoothstep(-.10,.0,lit)*(1.-smoothstep(.0,.10,lit));
    o+=c*vec3(.20,.12,.05)*max(-n.y,0.);float r=1.-max(dot(n,v),0.);o+=(c*.75+.10)*smoothstep(.62,.70,r)*smoothstep(.0,.25,d)*(skin?.05:.18);
    if(k==7){float R=vM.y*127.,xp=R>126.5?.012:R>125.5?-.010:R>124.5?.006:0.;bool cap=R>123.5;bool up=R>126.5||(R>123.5&&R<124.5);float an=vB.z>-.01?atan(vB.x-xp,${HY(1.748)}-vB.y):up?atan(vB.x,vB.y-${HY(1.728)})*1.6:atan(vB.x,-vB.z-.02);
      float seam=smoothstep(.0,.03,abs(vB.z+.01)),id=floor(an*3.2),f=fract(an*3.2),q=fract(sin(id*12.7+R)*43.7),y0=${HY(1.735)}-.045-q*.07;
      if(cap){float w=.030*smoothstep(0.,.05,y0+.03-vB.y)*smoothstep(-.12,-.02,vB.y-y0+.12+q*.06);o*=1.-.45*(1.-smoothstep(w*.5,w+.004,abs(f-.5)))*step(.001,w)*seam;}
      if(R<121.5||cap){float z=abs(fract(an*4.6+.2*vM.y)-.5)*2.,z2=abs(fract(an*11.3)-.5)*2.,h=vB.y-${HY(1.694)}+.55*vB.x*vB.x,up2=.013*z+.004*z2,dn=.004+.017*(1.-z)*z2;o+=(c*.62+.030)*step(h,up2)*step(-dn,h)*seam*smoothstep(.10,.22,dot(n,v))*(.35+.65*s);}
      if(!cap&&vB.z<-.17)o+=(c*.5+.02)*smoothstep(.05,.03,abs(vM.z-.36-.08*vM.y))*s;}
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
    akimbo: { to: [-.02, -.06, .03], sh: [[-.03, .16, 0], [.20, .80, 1.45]], el: [-.12, -1.62], hp: [[-.02, .07], [.02, .10]], kn: [.03, .06], hd: -.02 },
    guts: { to: [.34, .12, 0], sh: [[-.42, .42, 0], [-.55, .46, 0]], el: [-1.95, -2.05], hp: [[-.62, .40], [-.50, .40]], kn: [.95, .85], hd: -.30 },
    offer: { to: [.03, .12, 0], sh: [[-.62, .12, 0], [-.50, .10, 0]], el: [-1.25, -1.62], hp: [[-.02, .06], [.02, .07]], kn: [.04, .06], hd: .02 },
    signalR: { to: [0, 0, .04], sh: [[-.05, .14, 0], [0, 1.62, 0]], el: [-.25, 0], hp: [[-.02, .08], [.02, .08]], kn: [.03, .03], hd: 0 },
    signalL: { to: [0, 0, -.04], sh: [[0, 1.62, 0], [-.05, .14, 0]], el: [0, -.25], hp: [[-.02, .08], [.02, .08]], kn: [.03, .03], hd: 0 },
    knees: { to: [.95, 0, 0], sh: [[-1.05, .12, 0], [-1.05, .12, 0]], el: [-.35, -.35], hp: [[-.55, .2], [-.55, .2]], kn: [.75, .75], hd: -.1 },
  };

  // look: { hair, hc 머리 색, skin, num }, kit: { base, trim, short, pat }
  function make(look, kit, mirror) {
    const g = new T.Group(), body = new T.Group(); g.add(body);  const bones = D.bones.map(([n]) => { const b = new T.Bone(); b.name = n; return b; }), B = {}, rest = {};
    D.bones.forEach(([n, p, at], i) => { const b = bones[i], q = p < 0 ? [0, 0, 0] : D.bones[p][2]; b.position.set(at[0] - q[0], at[1] - q[1], at[2] - q[2]); (p < 0 ? body : bones[p]).add(b); B[n] = b; });
    // 팔은 벌린 채 만들었으므로, 처음 각도를 뼈에 심어 '아래로 늘어뜨림'을 0으로 삼는다
    for (const [s, k] of [[1, 'L'], [-1, 'R']]) { B['arm' + k].rotation.z = s * D.arm; for (const n of ['fore', 'hand']) { const b = B[n + k]; b.position.applyAxisAngle(new T.Vector3(0, 0, 1), -s * D.arm); } }
    body.updateMatrixWorld(true); const inv = bones.map((b) => b.matrixWorld.clone().invert()); const skel = new T.Skeleton(bones, inv);
    const U = { col: { value: [] }, trim: { value: null }, face: { value: null }, num: { value: null }, bang: { value: null }, mood: { value: 0 }, pat: { value: 0 }, flash: { value: 0 }, elb: { value: 0 }, brace: { value: 0 }, stripe: { value: 0 }, slv: { value: 0 }, edge: { value: null }, ncol: { value: null }, ntrim: { value: null }, sun: LIGHT.sun }, mk = (line, flip, more) => new T.ShaderMaterial({ uniforms: { ...U, line: { value: line }, flip: { value: flip } }, vertexShader: VS, fragmentShader: FS, side: line || flip ? T.BackSide : T.FrontSide, ...more }), m0 = mk(0, 0), m1 = mk(1, 0), m2 = mirror && mk(0, 1, { depthTest: false, depthWrite: false, blending: T.CustomBlending }), // m2: 마루에 비친 모습
       I = new T.Matrix4();
    const parts = []; const part = (k) => { const q = [m0, m1, m2].filter(Boolean).map((m) => { const o = new T.SkinnedMesh(get(k), m); o.bind(skel, I); o.frustumCulled = false; o.castShadow = m === m0; if (m === m2) o.renderOrder = -1; body.add(o); return o; }); parts.push(q); return q; }; part('body'); let hair = null;
    const dress = (l, t) => { look = l; kit = t; const who = CHAR[l.hair] || CHAR[0], k = t.own ? who.kit : t, h = HC[l.hc] || HC[0], ref = t.pat === 9, pad = t.own || !who.elbow && l.hair === 1 ? who.pad : l.hair === 2 ? k.trim : who.pad; body.scale.setScalar(ref ? 1 : who.tall);
      U.col.value = [SC[l.skin] || SC[0], k.base, k.short, t.own ? pad : l.hair === 1 ? k.short : pad, '#ffffff', ref ? '#ffffff' : who.shoe, '#f4f1ea', h, ref ? '#8a5a3c' : who.band, SC[l.skin] || SC[0]].map(C); U.trim.value = C(k.trim); U.edge.value = C(k.line || (k.trim === '#ffffff' ? k.base : '#ffffff')); U.ncol.value = C(k.num || (k.base === '#ffffff' ? k.trim : '#ffffff')); U.ntrim.value = C(k.shoe || (k.trim === '#ffffff' ? k.base : k.trim)); U.pat.value = k.pat || 0; U.elb.value = ref ? 0 : who.elbow; U.brace.value = !ref && who.brace ? 1 : 0; U.stripe.value = !ref && who.stripe ? 1 : 0; U.slv.value = ref ? 1 : 0;
      if (U.num.value) U.num.value.dispose(); U.face.value = faceTex((l.eye ?? l.hair) % 4, h); U.bang.value = shadeTex(HAIRS[l.hair] || HAIRS[0]); U.num.value = numTex(l.num, t.name); if (hair) { for (const o of hair) body.remove(o); parts.splice(parts.indexOf(hair), 1); } hair = part(HAIRS[l.hair] || HAIRS[0]); }; dress(look, kit);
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
          const x = K('a' + k, sh[0] * (1 - arms * .6) + w * -arms * .85 * st, a), z = K('b' + k, sh[1], a), e = K('e' + k, q.el[i] * (1 - arms * .3) - arms * .85, a); B['arm' + k].rotation.set(x, K('t' + k, -s * sh[2], a), s * z, 'XZY'); B['fore' + k].rotation.x = e; B['hand' + k].rotation.x = pose === 'smash' || pose === 'follow' ? .5 : /set/.test(pose) ? -.5 : -.08;
          const lx = K('l' + k, hp[0] * (1 - mv * .55) + ph * mv * .95 * st - sq, a), lz = K('m' + k, hp[1] * (1 - mv * .5) + o.side * s * s1 * mv * .3 * (1 - Math.abs(f)), a), n = K('n' + k, q.kn[i] * (1 - mv * .45) + lift * mv * 1.25 + sq * 1.9, a); B['leg' + k].rotation.set(lx, 0, s * lz, 'XZY'); B['shin' + k].rotation.x = n; B['foot' + k].rotation.x = air ? .75 : -(lx + n) * (lift > .3 && mv > .3 ? .3 : 1) + (mv > .3 ? lift * .5 : 0);
        }
        const leg = (k) => (.41 * Math.cos(cur['l' + k]) + .40 * Math.cos(cur['l' + k] + cur['n' + k])) * Math.cos(cur['m' + k]) + .085 + .035; B.hips.position.y = K('y', air ? .93 : Math.max(leg('L'), leg('R')) + (mv > .3 ? Math.abs(c1) * .035 * mv : 0), air ? a : 1); B.hips.rotation.y = -ty * .4; B.hips.position.z = -tx * .10;
        body.rotation.x = o.tilt * 1.38; body.position.set(0, o.tilt * .13, -o.tilt * .45); const vv = o.sp * .11 + (o.vy || 0) * -.10; sv += ((vv - sway) * 60 - sv * 7) * dt; sway += sv * dt; B.tail2.rotation.set(-Math.max(-.5, Math.min(.7, sway * .9)) + tx * .15, 0, s1 * mv * .18); B.tail.rotation.set(-Math.max(-.9, Math.min(1.1, sway)) - tx * .5, 0, s1 * mv * .22);
        blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 3; const mood = o.mood || 'calm'; U.mood.value = mood === 'calm' && blink < .11 ? 1 : FACES[mood];
      },
    };
  }
  return { load, make, canvas, CHAR, HAIRS, NAMES, HC, SC, LIGHT, FACES, geo: get, P };
})();

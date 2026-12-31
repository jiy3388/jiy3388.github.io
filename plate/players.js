// 선수: model.js 의 몸에 옷과 표정을 입히고 뼈를 움직인다. 모형의 앞은 +z
window.Player = (() => {
  'use strict';
  const T = THREE,
    D = window.PMODEL,
    HAIRS = ['ace', 'bob', 'fluff', 'braid'],
    NAMES = ['빛나', '은별', '하늬', '한솔'];
  const HC = ['#4a3229', '#2b272c', '#b58a5c', '#26272b', '#7a4630', '#8a5560'],
    SC = ['#fbdcc6', '#eab48e', '#ffe3d3'];
  // 네 선수: 키, 머리 색, 살갗, 등번호, 머리 장식, 보호대, 양말 줄, 신발, 그리고 자기 유니폼
  const NAVY = '#2c3860',
    CHAR = [
      // 키, 머리 색, 살갗, 등번호, 자기 유니폼 (표정 창과 관중석 색에 쓴다)
      { tall: 1, hc: 0, skin: 1, num: 1, kit: { base: NAVY, trim: '#c22f3e', short: NAVY, line: '#f2efee', num: '#ffffff' } },
      { tall: 0.975, hc: 1, skin: 2, num: 2, kit: { base: NAVY, trim: '#e9ebf0', short: NAVY, line: '#a9b2c6', num: '#ffffff' } },
      {
        tall: 0.9,
        hc: 2,
        skin: 0,
        num: 5,
        kit: { base: '#ee7f2b', trim: '#28325a', short: '#ee7f2b', line: '#ffffff', num: '#28325a' },
      },
      { tall: 1.06, hc: 3, skin: 0, num: 4, kit: { base: NAVY, trim: '#2f9d9a', short: NAVY, line: '#dfeeee', num: '#f1f4f6' } },
    ];
  const canvas = (w, h, f, plain) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'));
    const t = new T.CanvasTexture(c);
    t.encoding = plain ? T.LinearEncoding : T.sRGBEncoding;
    t.premultiplyAlpha = !!plain;
    t.anisotropy = 4;
    return t;
  };
  // 심판은 뼈 이름만 같고 몸과 그림이 다른 모형(ref.js)이다
  const RM = window.RMODEL;
  let raw = null,
    rawR = null;
  const geos = {};
  async function load() {
    const half = Math.min(screen.width, screen.height) * (window.devicePixelRatio || 1) < 700;
    const shape = unpack(D.data, [D.body, ...Object.values(D.hair)], D.cols, D.iw);
    const shapeR = unpack(RM.data, [RM.body], RM.cols, RM.iw);
    await Promise.all([
      Promise.all([pic(RM.art, half), pic(RM.mask)]).then((t) => (refArt = t)),
      ...D.art.map(async (b, i) => {
        [art[i], cloth[i]] = await Promise.all([pic(b, half), pic(D.mask[i])]);
      }),
    ]);
    raw = await shape;
    rawR = await shapeR;
    RM.art = RM.mask = RM.data = null;
    D.art = D.mask = D.data = null;
  }
  function geo(q, raw) {
    const g = new T.BufferGeometry(),
      n = q.nv,
      s = new Int16Array(raw, q.off, n * 10),
      b = new Int8Array(raw, q.off, n * 20),
      u = new Uint8Array(raw, q.off, n * 20),
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      M = new Float32Array(n * 2),
      I = new Uint16Array(n * 4),
      W = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      let t = 0;
      for (let k = 0; k < 3; k++) {
        P[i * 3 + k] = s[i * 10 + k] / 1e4;
        N[i * 3 + k] = b[i * 20 + 8 + k] / 127;
      }
      M[i * 2] = s[i * 10 + 3];
      M[i * 2 + 1] = b[i * 20 + 11] / 127;
      for (let k = 0; k < 4; k++) t += u[i * 20 + 16 + k];
      for (let k = 0; k < 4; k++) {
        I[i * 4 + k] = u[i * 20 + 12 + k];
        W[i * 4 + k] = u[i * 20 + 16 + k] / t;
      }
    }
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('mid', new T.BufferAttribute(M, 2));
    g.setAttribute('skinIndex', new T.BufferAttribute(I, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(W, 4));
    g.setIndex(new T.BufferAttribute(new Uint16Array(raw, q.off + n * 20, q.ni), 1));
    return g;
  }
  const get = (k) => (geos[k] ||= k === 'ref' ? geo(RM.body, rawR) : geo(k === 'body' ? D.body : D.hair[k], raw));
  // 가까운 점(size 미터)을 하나로 모아 삼각형을 줄인 모양. 마루에 비친 모습과 그림자는 거칠게(ROUGH), 멀리 있는 선수는 조금만(FAR)
  const ROUGH = 0.028,
    FAR = 0.014,
    lows = {},
    low = (k, size) => {
      if (lows[k + size]) return lows[k + size];
      const g = get(k),
        P = g.attributes.position.array,
        J = g.attributes.skinIndex.array,
        at = new Map(),
        to = [],
        I = [];
      for (let i = 0; i < P.length / 3; i++) {
        const c = [0, 1, 2].map((n) => Math.round(P[i * 3 + n] / size)).join() + '|' + J[i * 4];
        if (!at.has(c)) at.set(c, i);
        to.push(at.get(c));
      }
      for (let i = 0, S = g.index.array; i < S.length; i += 3) {
        const [a, b, c] = [to[S[i]], to[S[i + 1]], to[S[i + 2]]];
        if (a !== b && b !== c && a !== c) I.push(a, b, c);
      }
      const q = (lows[k + size] = new T.BufferGeometry());
      for (const n in g.attributes) q.setAttribute(n, g.attributes[n]);
      q.setIndex(I);
      return q;
    };

  // ---- 그림 ---- 선수마다 그림 한 장(정면·옆면·뒷면·팔·표정 여섯)과 천 무늬 지도 한 장
  const FACES = { calm: 0, blink: 1, grit: 2, joy: 3, sad: 4, smile: 5 },
    PX = D.px,
    art = [],
    cloth = [];
  let refArt = null;
  const pic = (b64, half) =>
    new Promise((ok, no) => {
      const im = new Image();
      im.onload = async () => {
        await im.decode().catch(() => {}); // 큰 그림 넷을 한꺼번에 푼다
        let src = im;
        if (half) {
          src = document.createElement('canvas');
          src.width = im.width >> 1;
          src.height = im.height >> 1;
          const g = src.getContext('2d');
          g.imageSmoothingQuality = 'high';
          g.drawImage(im, 0, 0, src.width, src.height);
        }
        const t = new T.Texture(src);
        t.flipY = false;
        t.anisotropy = 4;
        t.needsUpdate = true;
        ok(t);
      };
      im.onerror = no;
      im.src = 'data:image/webp;base64,' + b64;
    });
  // 등번호 그림: 빨강은 테두리까지, 초록은 글자만
  const numTex = (n) =>
    canvas(
      256,
      256,
      (g) => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 256, 256);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '228px "Do Hyeon",sans-serif';
        g.lineJoin = 'round';
        g.lineWidth = 22;
        g.strokeStyle = '#f00';
        g.strokeText(n, 128, 138);
        g.fillStyle = '#ff0';
        g.fillText(n, 128, 138);
      },
      true,
    );

  // ---- 그리는 방식: 만들 때의 자리(vB)를 그림에 비추어 색을 찾고, 그 위에 옅은 만화 음영을 얹는다 ----
  const LIGHT = { sun: { value: new T.Vector3(0.45, 0.8, 0.42).normalize() } };
  // 관절은 이중 쿼터니언으로 굽힌다. 뼈 행렬을 그냥 평균 내면 굽히거나 비튼 곳의 살이 찌그러진다. dq 는 뼈마다 둘: 도는 것, 옮기는 것
  const NB = D.bones.length;
  const SHO = D.bones.find((b) => b[0] === 'armL')[2],
    F = (x) => x.toFixed(6);
  const SLEEVE = 50; // 반팔 소매 길이 (그림 점 단위)
  const VS = `#include <common>
    uniform vec4 dq[${NB * 2}];
    vec4 qa,qb;void bone(float i,float w){int k=int(i+.5)*2;vec4 a=dq[k];if(dot(a,qa)<0.)w=-w;qa+=a*w;qb+=dq[k+1]*w;}
    vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
    attribute vec2 mid;varying vec3 vP,vN,vB,vV,vR,vE;varying float vM,vT;uniform float line,flip,sleeve;
    void main(){vB=position;vR=normal;vM=mid.x;vT=mid.y;
    int k0=int(skinIndex.x+.5)*2;qa=dq[k0]*skinWeight.x;qb=dq[k0+1]*skinWeight.x;bone(skinIndex.y,skinWeight.y);bone(skinIndex.z,skinWeight.z);bone(skinIndex.w,skinWeight.w);
    float ql=1./length(qa);qa*=ql;qb*=ql;vec3 transformed=turn(qa,position)+2.*(qa.w*qb.xyz-qb.w*qa.xyz+cross(qa.xyz,qb.xyz));
    if(sleeve>.5&&mid.x>.5&&mid.x<1.5){float al=dot(vec2(abs(position.x)-${F(SHO[0])},position.y-${F(SHO[1])}),vec2(sin(${F(D.arm)}),-cos(${F(D.arm)})))/${F(PX)};transformed+=turn(qa,normal)*(.006+.012*smoothstep(0.,40.,al))*smoothstep(${SLEEVE}.5,${SLEEVE}.,al);}
if(sleeve>.5&&mid.x<.5){float py=721.-position.y/${F(PX)};transformed+=turn(qa,normal)*vec3(1.,0.,1.)*(.013*smoothstep(418.,450.,py)*smoothstep(587.5,586.5,py)+.009*smoothstep(545.,572.,py)*smoothstep(587.5,582.,py));}
    vec4 w=modelMatrix*vec4(transformed,1.);vN=normalize(mat3(modelMatrix)*turn(qa,normal));vV=cameraPosition-w.xyz;vE=turn(vec4(-qa.xyz,qa.w),vV*mat3(modelMatrix));w.xyz+=vN*line*clamp(length(vV)*.00115,.0013,.02)*(vM>9.5&&vM<14.5?0.:vM>8.5&&vM<9.5?.8:vM>7.5&&vM<8.5?.5:vM>15.5&&vM<16.5?.6:1.);if(flip>.5)w.y=-w.y;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const FS = `uniform sampler2D art,cloth,num;uniform vec3 skin,skinT,hairT,base,trim,edge,shortc,rb,rt,ncol,nout,sun;uniform float line,flip,mood,flash,own,plain,size,tw,wb,sleeve,pin,cap;varying vec3 vP,vN,vB,vV,vR,vE;varying float vM,vT;
    vec3 lin(vec3 c){return pow(c,vec3(2.2));}float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
    float L;vec3 A(float u,float v){return texture2DLodEXT(art,vec2(u,v)/2048.,L).rgb;}
    float H(vec2 q){return(texture2DLodEXT(cloth,q/2048.,max(L-1.,0.)).g-.5)*16.;}
    void main(){int k=int(vM+.5);L=log2(max(length(dFdx(vB)),length(dFdy(vB)))*size+1e-6)-.35;vec3 r=normalize(vR),c=skin;float ax=abs(vB.x),x=vB.x/${F(PX)},py=721.-vB.y/${F(PX)},pz=677.+vB.z/${F(PX)},v=(py-45.)*3.;bool sk=true,hair=k==7||k==8||k>9;float al=1.;if(line>.5&&(k>9&&k<15||k==8&&tw<15.&&normalize(vE).z<-.5))discard;
    vec2 UF=vec2((75.2+x)*3.,v),US=vec2((pz-585.)*3.+459.,v),UB=vec2((75.-x)*3.+939.,v);
    if(k==0){float s=smoothstep(.66,.80,abs(r.x))*step(0.,r.x*vB.x)*smoothstep(196.,202.,py),px=ax/${F(PX)};if(py>190.&&py<300.)US.y=max(US.y,624.);
      if(py<249.){float h=47.+max(py-190.,0.)*.11,e=clamp(x,-h,h);UF.x=(75.2+e)*3.;UB.x=(75.-e)*3.+939.;}
      const vec2 TR=vec2(299.1,453.),CL=vec2(126.6,453.); // 옷깃 색과 옷감 색을 집는 자리
      vec2 q=r.z>0.?UF:UB;float top=0.,ink=0.,sw=0.;
      if(py<(r.z>0.?192.:189.)&&px>21.5){top=1.;q=px<27.8?TR:CL;ink=max(1.-smoothstep(.35,.8,abs(px-21.8)),1.-smoothstep(.3,.7,abs(px-27.8)));if(r.z<0.&&px<27.8)ink=max(ink,smoothstep(188.,188.4,py));}else if(py<184.)q=TR;
      if(py>192.&&py<256.){float e=length(vec2((pz-669.)/24.,(py-216.)/28.));sw=s*smoothstep(1.19,1.17,e);ink=max(ink,s*(1.-smoothstep(.012,.03,abs(e-1.18))));}
      c=mix(mix(A(q.x,q.y),A(US.x,US.y),s),A(TR.x,TR.y),sw);vec3 m=mix(mix(texture2DLodEXT(cloth,q/2048.,max(L-1.,0.)).rgb,texture2DLodEXT(cloth,US/2048.,max(L-1.,0.)).rgb,s),texture2DLodEXT(cloth,TR/2048.,0.).rgb,sw);if(top<.5&&py<186.)m=vec3(0.);sk=m.b<.5&&py<640.;if(sleeve>.5&&py>488.&&py<570.){float e=smoothstep(488.,494.,py)*smoothstep(570.,564.,py);c=mix(c,skin/max(skinT,vec3(.01)),e);ink=0.;}
      if(sk)c*=skinT;
      if(plain>.5&&m.b>.02){vec3 b=py>363.5?shortc:base,o=mix(rb,rt,m.r);o=mix(o,vec3(.97),m.g);vec3 n=mix(b,trim,m.r);n=mix(n,edge,m.g);c=mix(c,n*clamp(lum(c)/lum(o),.18,1.12),smoothstep(.2,.7,m.b));}
      float m1=m.b;c*=1.-.82*ink;if(px<21.5&&py<(r.z>0.?191.:184.)){c=mix(skin*mix(vec3(.88,.74,.68),vec3(1.),smoothstep(181.,188.,py+px*.2)),c,r.z>0.?smoothstep(186.,191.,py):0.);sk=true;}
      if(sleeve>.5&&pin>.5&&py>196.&&py<363.&&m1>.3){float a=abs(fract((s>.5?pz:x)/9.+.5)-.5)*9.;c=mix(c,mix(base,trim,.75)*clamp(lum(c)/max(lum(base),.05),.3,1.1),smoothstep(.75,.25,a)*smoothstep(1.6,.4,L));}
      if(sleeve>.5&&r.z>0.&&s<.5&&py>192.&&py<363.){float a=abs(x);c*=1.-.5*smoothstep(4.6,4.3,a)*smoothstep(3.4,3.8,a);float bt=length(vec2(x,mod(py-206.,34.)-17.));c=mix(c,vec3(.98),smoothstep(2.4,1.8,bt));c*=1.-.6*smoothstep(2.0,2.4,bt)*smoothstep(3.1,2.7,bt);}
      if(sleeve>.5&&py>363.&&py<658.){vec3 h;if(py<586.){float e=smoothstep(363.,364.,py);h=shortc*mix(1.,.88,smoothstep(.2,.9,sin(ax*150.+py*.07)*.5+.2)*.55);h=mix(h,trim,smoothstep(.86,.90,abs(r.x))*step(0.,r.x*vB.x));if(pin>.5){float a=abs(fract((s>.5?pz:x)/9.+.5)-.5)*9.;h=mix(h,mix(shortc,trim,.75),smoothstep(.75,.25,a)*smoothstep(1.6,.4,L));}h=mix(h,vec3(.12,.11,.15),smoothstep(364.,364.6,py)*smoothstep(373.6,373.,py));if(abs(x)<6.5&&r.z>0.&&py<374.5&&py>363.5)h=vec3(.93,.76,.3);h*=1.-.45*smoothstep(572.,573.,py)*smoothstep(575.5,574.5,py);c=mix(c,h,e);}else{h=trim*(.93+.07*sin(py*2.4));h=mix(h,edge,smoothstep(598.,598.6,py)*smoothstep(604.4,603.8,py)+smoothstep(609.,609.6,py)*smoothstep(615.4,614.8,py));c=mix(h,c,smoothstep(650.,657.,py));}sk=false;}
      float s0=r.z>0.?1.:-1.;vec2 w=s0>0.?vec2(300.2+x,py):vec2(1043.-x,py);
      if(own>.5&&s<.5){if(s0>0.){vec2 d=w-vec2(278.,226.);if(d.x>0.&&d.y>0.&&d.x<46.&&d.y<74.)c=A(1412.+d.x*3.,1212.+d.y*3.);d=w-vec2(314.,212.);if(d.x>0.&&d.y>0.&&d.x<28.&&d.y<32.)c=A(1764.+d.x*3.,1212.+d.y*3.);d=w-vec2(338.,389.);if(d.x>0.&&d.y>0.&&d.x<24.&&d.y<36.)c=A(1764.+d.x*3.,1340.+d.y*3.);}else{vec2 d=w-vec2(1018.,220.);if(d.x>0.&&d.y>0.&&d.x<50.&&d.y<78.)c=A(1582.+d.x*3.,1212.+d.y*3.);}}
      else{vec2 d=(w-(s0>0.?vec2(301.,262.):vec2(1043.,259.)))/66.;if(abs(d.x)<.5&&abs(d.y)<.5){vec4 t=texture2D(num,vec2(d.x+.5,.5-d.y));c=mix(mix(c,nout,smoothstep(.3,.7,t.r)),ncol,smoothstep(.3,.7,t.g));}}}
    else if(k==1){vec2 d=vec2(ax-${F(SHO[0])},vB.y-${F(SHO[1])});float a=${F(Math.PI / 2 - D.arm)};d=vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))/${F(PX)};c=A(1395.+(min(300.2-${F(SHO[0] / PX)}-d.x,224.)-20.)*3.,1000.+(clamp(213.-d.y,199.,225.)-190.)*3.)*skinT;c=mix(mix(c,skin,.72),skin,smoothstep(100.,92.,251.-d.x));if(sleeve>.5&&d.x<${SLEEVE}.2){sk=false;c=mix(base,trim,smoothstep(${SLEEVE-9}.,${SLEEVE-8}.5,d.x));c=mix(c,edge,smoothstep(${SLEEVE-11}.5,${SLEEVE-11}.,d.x)*smoothstep(${SLEEVE-13}.,${SLEEVE-12}.5,d.x));}} // 팔은 가장 많이 돌아가니 그림에 칠해진 음영은 옅게만 남긴다
    else if(hair){if(cap>.5&&k!=8&&k!=15&&k!=17&&py<100.)discard;vec3 ve=abs(normalize(vE));float fz=(abs(r.z)+.2)*(ve.z+.02),fs=(abs(r.x)+.2)*(ve.x+.02),wf=smoothstep(.3,.7,fz/(fz+fs+1e-4)),d=8.;float hf=0.,hs=0.,band=0.,bq=9.,tip=9.;if(k==7){hf=H(r.z>0.?UF:UB);hs=H(US);d=min(hf+16.*smoothstep(.45,.0,wf),hs+16.*smoothstep(.55,1.,wf));if(wb>.5&&k==7){band=wb<1.5?smoothstep(.1,.3,wf)*smoothstep(.95,.75,wf)*smoothstep(25.5,27.,abs(x)):smoothstep(0.,1.5,abs(x)-20.5-max(py-95.,0.)*.3)*smoothstep(675.,678.,pz);bq=wb<1.5?(py-114.-(706.-pz)*.182)/6.6:(py-103.6-min(x*x,550.)*.0058-max(700.-pz,0.)*.33)/8.8;if(band>.3&&bq>1.1&&bq<2.6&&pz>(wb<1.5?676.:689.))d=-8.;tip=wb<1.5?bq+1.-1.7*pow(abs(fract(pz*.125+.2)*2.-1.),1.4):9.;bq=abs(bq);if(band>.5&&bq<1.12)d=max(d,2.);}if(wb>1.5&&k==7&&r.z>0.&&abs(x)<30.&&py<112.4+min(x*x,550.)*.0058)d=max(d,2.);if(py<100.)d=max(d,2.);if(r.y<-.85)d=-8.;}else if(k>9&&k<15)d=H(k==10||k==13?UF:k==12?UB:US);if(k==13)d-=(1.-smoothstep(.55,.85,ve.z))*8.;else if(k==10||k==12)d-=(1.-smoothstep(.12,.45,ve.z-(py<82.?.45:0.)))*8.;else if(k==11)d-=(1.-smoothstep(.12,.45,ve.x-(py<82.?.12:0.)))*8.;if(line>.5)d-=3.;al=clamp(d/max(fwidth(d),1e-4)+.5,0.,1.);if(al<.35)discard;if(k==17)c=vec3(.86,.86,.84);else if(k==15)c=tw>15.?vec3(.2,.55,.56):vec3(.8,.2,.22);else if(k==16)c=A((75.+vT*60.)*3.+459.,wb>.5&&wb<1.5?min(v,165.):min(v,414.));else if(k>9)c=A(k==10||k==13?UF.x:k==12?UB.x:US.x,min(v,414.));else if(k==8)c=mix(A(US.x,US.y),A(1920.+(18.-(tw>15.?clamp(x,-15.,15.)*mix(1.,.7,smoothstep(90.,125.,py)):clamp(x,-tw,tw)))*3.,1212.+max(v,tw>15.?18.:81.)),tw>15.?max(smoothstep(.62,.78,-r.z),smoothstep(.6,.85,-normalize(vE).z)):max(smoothstep(.62,.78,-r.z),smoothstep(.6,.85,-normalize(vE).z))*smoothstep(62.,70.,py));else {c=mix(A(US.x,min(US.y,414.)),r.z>0.?A(UF.x,min(UF.y,414.)):A(UB.x,min(UB.y,414.)),clamp(smoothstep(.36,.64,wf)+smoothstep(2.5,.0,hs)-smoothstep(2.5,.0,hf),0.,1.));if(wb>.5)c=mix(c,mix(wb<1.5?vec3(.95):A(225.,177.),vec3(.1,.08,.09),smoothstep(.95,1.04,bq)),band*step(bq,1.14));if(band>.5&&bq<1.14&&tip<.14)c=mix(A(774.,165.),vec3(.1,.08,.09),smoothstep(.0,.05,tip));if(!gl_FrontFacing&&line<.5&&flip<.5)c*=.55;}if(k!=15&&k!=17)c*=mix(hairT,vec3(1.),smoothstep(.62,.76,min(c.r,min(c.g,c.b))));sk=false;}
    else if(k==9){float s=smoothstep(.012,.045,vB.z)*(1.-smoothstep(30.5,32.5,abs(x)+(wb>1.5?3.*smoothstep(139.,143.,py):0.)));vec2 q=clamp(vec2((44.+x)/88.,(py-96.)/88.),.004,.996)*320.;c=mix(skin,A(1395.+mod(mood,2.)*326.+q.x,floor(mood/2.)*330.+q.y)*skinT,s);if(ax>.098&&vB.z<.0)c=mix(A(US.x,US.y)*skinT,skin*vec3(.93,.86,.82),smoothstep(-.1,.25,-r.z));}
    if(line>.5&&k==0&&ax<.085&&py>378.&&py<487.){gl_FragColor=vec4(pow((sleeve>.5?lin(shortc)*vec3(.62,.6,.7):lin(A(UF.x,1005.)))*.75,vec3(1./2.2)),1.);return;} // 깊이 앉아 천이 접힌 자리: 외곽선 대신 그늘진 천
    if(line>.5){gl_FragColor=vec4(pow(lin(c)*(sk?vec3(.24,.10,.07):vec3(.10,.08,.09))+vec3(.010,.004,.004),vec3(1./2.2)),1.);return;}
    c=lin(c);vec3 n=normalize(vN),e=normalize(vV);float d=dot(n,sun),s=k==1||k==2?smoothstep(-.12,.16,d+.14):smoothstep(-.03,.05,d+(k==9?.26:sk?.12:.10));
    if(k==0&&py<186.)s*=smoothstep(178.,181.,py);
    vec3 o=c*mix(sk?vec3(.86,.68,.62):hair?vec3(.66,.62,.68):vec3(.66,.66,.78),vec3(1.05,1.03,1.),s);o+=c*vec3(.16,.10,.05)*max(-n.y,0.);
    float m=1.-max(dot(n,e),0.);o+=(c*.7+.05)*smoothstep(.64,.72,m)*smoothstep(.0,.25,d)*(sk?.06:.16);
    o=mix(o,vec3(1.),flash);gl_FragColor=vec4(pow(o,vec3(1./2.2)),flip>.5?.30*exp(vP.y*1.5):al);}`;
  // 심판: 그림을 앞, 옆, 뒤에서 비추고 소매 끝단만 따로 칠한다. 음영은 선수와 같은 방식
  const RA = RM.bones.find((b) => b[0] === 'armL')[2],
    RFS = `uniform sampler2D art,cloth;uniform vec3 skin,sun;uniform float line,flip,mood,flash,size;varying vec3 vP,vN,vB,vV,vR,vE;varying float vM,vT;
    vec3 lin(vec3 c){return pow(c,vec3(2.2));}
    float L;vec3 A(vec2 q){return texture2DLodEXT(art,q/2048.,L).rgb;}
    float H(vec2 q){return(texture2DLodEXT(cloth,q/2048.,max(L-1.,0.)).g-.5)*16.;}
    void main(){int k=int(vM+.5);L=log2(max(length(dFdx(vB)),length(dFdy(vB)))*size+1e-6)-.35;vec3 r=normalize(vR),c=skin;float ax=abs(vB.x),x=vB.x/${F(PX)},py=721.-vB.y/${F(PX)},pz=677.+vB.z/${F(PX)},v=(py-45.)*3.;bool sk=false,hair=k==7||k>9;float al=1.;if(line>.5&&k>9)discard;
    vec2 UF=vec2((75.2+x)*3.,v),US=vec2((pz-585.)*3.+459.,v),UB=vec2((75.-x)*3.+939.,v);
    if(k==0){float s=smoothstep(.70,.84,abs(r.x))*step(0.,r.x*vB.x);if(py<252.){float h=py<184.?19.+max(py-170.,0.)*.75:min(57.,29.5+(py-184.)*5.),e=clamp(x,-h,h);UF.x=(75.2+e)*3.;UB.x=(75.-e)*3.+939.;}
      c=mix(r.z>0.?A(UF):A(UB),A(US),s);sk=py<206.&&c.r>c.b*1.18;if(py<176.&&ax<.052){c=skin*vec3(.9,.78,.72);sk=true;}}
    else if(k==1){vec2 d=vec2(ax-${F(RA[0])},vB.y-${F(RA[1])});float a=${F(Math.PI / 2 - RM.arm)};d=vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))/${F(PX)};
      if(d.x<45.6){c=mix(vec3(.945,.95,.965),A(vec2(1395.+(min(238.-d.x,232.)-20.)*3.,1000.+(218.-clamp(d.y,-16.,16.)-190.)*3.)),d.x>4.?.35:0.);c=mix(c,vec3(.19,.24,.38),smoothstep(33.6,34.2,d.x));c*=1.-.6*(1.-smoothstep(.3,.8,abs(d.x-33.8)));}
      else{sk=true;c=mix(A(vec2(1395.+(238.-d.x-20.)*3.,1000.+(213.-clamp(d.y,-7.,7.)-190.)*3.)),skin,.72);c=mix(c,skin,smoothstep(140.,152.,d.x));c*=mix(.82,1.,smoothstep(45.6,51.,d.x));}}
    else if(hair){vec3 ve=abs(normalize(vE));float fz=(abs(r.z)+.2)*(ve.z+.02),fs=(abs(r.x)+.2)*(ve.x+.02),wf=smoothstep(.3,.7,fz/(fz+fs+1e-4)),d=8.,hf=0.,hs=0.;
      if(k==7){hf=H(r.z>0.?UF:UB);hs=H(US);d=min(hf+16.*smoothstep(.45,.0,wf),hs+16.*smoothstep(.55,1.,wf));if(py<96.)d=max(d,2.);if(r.y<-.85)d=-8.;}
      else {d=H(k==10?UF:k==12?UB:US);d-=(1.-smoothstep(.12,.45,(k==11?ve.x-(py<84.?.12:0.):ve.z-(py<84.?.45:0.))))*8.;}
      if(line>.5)d-=3.;al=clamp(d/max(fwidth(d),1e-4)+.5,0.,1.);if(al<.35)discard;
      if(k>9)c=A(k==10?UF:k==12?UB:US);else{c=mix(A(US),r.z>0.?A(UF):A(UB),clamp(smoothstep(.36,.64,wf)+smoothstep(2.5,.0,hs)-smoothstep(2.5,.0,hf),0.,1.));if(!gl_FrontFacing&&line<.5&&flip<.5)c*=.55;}}
    else if(k==9){sk=true;float s=smoothstep(.012,.045,vB.z)*(1.-smoothstep(26.5,29.,abs(x)));vec2 q=clamp(vec2((44.+x)/88.,(py-96.)/88.),.004,.996)*320.;c=mix(skin,A(vec2(1395.+mod(mood,2.)*326.+q.x,q.y)),s);if(ax>.0785&&abs(pz-671.)<9.&&abs(py-138.)<13.)c=mix(skin*vec3(.93,.84,.79),A(US),smoothstep(.5,.75,abs(r.x))*smoothstep(.25,-.1,-r.z));}
    else sk=true;
    if(line>.5){gl_FragColor=vec4(pow(lin(c)*(sk?vec3(.24,.10,.07):vec3(.10,.08,.09))+vec3(.010,.004,.004),vec3(1./2.2)),1.);return;}
    c=lin(c);vec3 n=normalize(vN),e=normalize(vV);float d=dot(n,sun),s=k==1||k==2?smoothstep(-.12,.16,d+.14):smoothstep(-.03,.05,d+(k==9?.26:sk?.12:.10));
    vec3 o=c*mix(sk?vec3(.86,.68,.62):hair?vec3(.66,.62,.68):vec3(.70,.71,.82),vec3(1.05,1.03,1.),s);o+=c*vec3(.16,.10,.05)*max(-n.y,0.);
    float m=1.-max(dot(n,e),0.);o+=(c*.7+.05)*smoothstep(.64,.72,m)*smoothstep(.0,.25,d)*(sk?.06:.16);
    o=mix(o,vec3(1.),flash);gl_FragColor=vec4(pow(o,vec3(1./2.2)),flip>.5?.30*exp(vP.y*1.5):al);}`;
  const C = (h) => {
    const c = new T.Color();
    c.set(h);
    return new T.Vector3(c.r, c.g, c.b);
  };

  // ---- 자세 ---- sh [앞뒤, 벌림, 비틀기], el, hp [앞뒤, 벌림], kn, an / to [숙임, 비틀기, 기울임], hd 고개. 왼쪽, 오른쪽 순서
  const P = {
    // 선수 소개 자세. 넷이 저마다 다르게 선다. A 는 평소, B 는 고른 순간. bal: [고개 기울기, 골반 기울기] 한쪽 다리에 몸무게를 싣는다
    aceA: {
      to: [-0.06, 0.28, 0.02],
      sh: [
        [-0.22, 0.83, 1.45],
        [-0.12, 0.2, 0],
      ],
      el: [-1.04, -0.5],
      hp: [
        [-0.02, 0.06],
        [0.04, 0.16],
      ],
      kn: [0.04, 0.22],
      hd: 0.06,
      bal: [-0.06, 0.09],
    },
    aceB: {
      to: [0.1, -0.35, 0],
      sh: [
        [0.41, 0.69, 0.65],
        [-1.5, -0.08, 0],
      ],
      el: [-1.39, -0.12],
      hp: [
        [-0.3, 0.12],
        [0.22, 0.14],
      ],
      kn: [0.45, 0.15],
      hd: 0.02,
      bal: [0.05, 0],
    },
    setA: {
      to: [-0.02, -0.12, 0],
      sh: [
        [0.3, 0.13, 0.5],
        [-0.75, 0.3, 0.1],
      ],
      el: [-0.54, -2.35],
      hp: [
        [-0.12, 0.02],
        [0.02, 0.06],
      ],
      kn: [0.32, 0.02],
      hd: 0,
      bal: [0.2, -0.11],
    },
    setB: {
      to: [0.02, 0, 0],
      sh: [
        [-2.45, 0.42, 0],
        [-2.45, 0.42, 0],
      ],
      el: [-1.35, -1.35],
      hp: [
        [-0.3, 0.05],
        [0.05, 0.1],
      ],
      kn: [0.55, 0.05],
      hd: -0.12,
      bal: [0.1, -0.06],
    },
    libA: {
      to: [0.42, 0, 0],
      sh: [
        [-0.5, 0.42, 0.35],
        [-0.5, 0.42, 0.35],
      ],
      el: [-0.62, -0.62],
      hp: [
        [-0.62, 0.3],
        [-0.62, 0.3],
      ],
      kn: [0.85, 0.85],
      hd: -0.42,
      bal: [0.1, 0],
    },
    libB: {
      to: [-0.1, 0.15, 0],
      sh: [
        [-0.5, 0.5, 0],
        [-2.85, 0.25, 0],
      ],
      el: [-2, -0.15],
      hp: [
        [-1.15, 0.12],
        [0.05, 0.05],
      ],
      kn: [1.5, 0.05],
      hd: -0.1,
      bal: [-0.12, 0.05],
    },
    midA: {
      to: [-0.08, 0.1, 0],
      sh: [
        [-0.53, 0.08, 1.25],
        [-0.26, 0.3, 0.76],
      ],
      el: [-1.49, -1.38],
      hp: [
        [0, 0.05],
        [-0.06, 0.1],
      ],
      kn: [0.02, 0.16],
      hd: 0.08,
      bal: [0.05, -0.07],
    },
    midB: {
      to: [-0.05, 0.2, 0],
      sh: [
        [-0.12, 0.82, 1.34],
        [-2.9, 0.15, 0],
      ],
      el: [-1.13, -0.05],
      hp: [
        [-0.05, 0.1],
        [0.05, 0.12],
      ],
      kn: [0.08, 0.1],
      hd: -0.12,
      bal: [-0.08, 0.06],
    },
    spin: {
      to: [-0.05, -0.15, 0],
      sh: [
        [-1.05, 0.62, 0],
        [-0.09, 0.9, 1.3],
      ],
      el: [-1.75, -1.11],
      hp: [
        [-0.02, 0.12],
        [-0.12, 0.2],
      ],
      kn: [0.03, 0.3],
      hd: 0,
      bal: [0.08, -0.1],
    },
    stand: {
      to: [0.03, 0, 0],
      sh: [
        [-0.05, 0.15, 0],
        [-0.05, 0.15, 0],
      ],
      el: [-0.22, -0.22],
      hp: [
        [-0.02, 0.05],
        [0.02, 0.05],
      ],
      kn: [0.05, 0.05],
      hd: 0,
    },
    ready: {
      to: [0.5, 0, 0],
      sh: [
        [-0.6, 0.42, 0],
        [-0.6, 0.42, 0],
      ],
      el: [-0.95, -0.95],
      hp: [
        [-0.85, 0.36],
        [-0.85, 0.36],
      ],
      kn: [1.12, 1.12],
      hd: -0.42,
    },
    watch: {
      to: [0.38, 0, 0],
      sh: [
        [-0.55, 0.42, 0],
        [-0.55, 0.42, 0],
      ],
      el: [-1.65, -1.65],
      hp: [
        [-0.6, 0.3],
        [-0.6, 0.3],
      ],
      kn: [0.9, 0.9],
      hd: -0.35,
    },
    bump: {
      to: [0.6, 0, 0],
      sh: [
        [-1.48, -0.45, -1.47],
        [-1.48, -0.45, -1.47],
      ],
      el: [-0.44, -0.44],
      hp: [
        [-1.1, 0.3],
        [-0.85, 0.3],
      ],
      kn: [1.45, 1.35],
      hd: -0.5,
    },
    bumpUp: {
      to: [0.22, 0, 0],
      sh: [
        [-1.52, -0.27, -0.12],
        [-1.52, -0.27, -0.12],
      ],
      el: [-0.63, -0.63],
      hp: [
        [-0.4, 0.24],
        [-0.15, 0.24],
      ],
      kn: [0.5, 0.45],
      hd: -0.55,
    },
    set: {
      to: [0.05, 0, 0],
      sh: [
        [-2.65, 0.34, 1.13],
        [-2.65, 0.34, 1.13],
      ],
      el: [-0.71, -0.71],
      hp: [
        [-0.5, 0.16],
        [-0.25, 0.16],
      ],
      kn: [0.75, 0.65],
      hd: -0.7,
    },
    setUp: {
      to: [-0.08, 0, 0],
      sh: [
        [-2.9, 0.14, 0],
        [-2.9, 0.14, 0],
      ],
      el: [-0.12, -0.12],
      hp: [
        [-0.1, 0.1],
        [0.12, 0.1],
      ],
      kn: [0.05, 0.1],
      hd: -0.7,
    },
    crouch: {
      to: [0.75, 0, 0],
      sh: [
        [0.95, 0.2, 0],
        [0.95, 0.2, 0],
      ],
      el: [-0.25, -0.25],
      hp: [
        [-1.05, 0.1],
        [-0.75, 0.1],
      ],
      kn: [1.35, 1.45],
      hd: -0.6,
    },
    wind: {
      to: [-0.3, -0.6, 0.1],
      sh: [
        [-1.75, 0.45, 0],
        [-1.7, 1.2, 0.35],
      ],
      el: [-0.12, -2.0],
      hp: [
        [-0.15, 0.16],
        [0.4, 0.16],
      ],
      kn: [0.95, 1.65],
      hd: -0.1,
    },
    smash: {
      to: [0.55, 0.5, -0.1],
      sh: [
        [-0.35, 0.35, 0],
        [-2.2, 0.02, 0],
      ],
      el: [-1.2, -0.05],
      hp: [
        [-0.45, 0.1],
        [-0.2, 0.1],
      ],
      kn: [0.45, 0.55],
      hd: -0.05,
    },
    follow: {
      to: [0.75, 0.55, -0.1],
      sh: [
        [0.1, 0.4, 0],
        [-0.7, -0.25, 0],
      ],
      el: [-1.1, -0.15],
      hp: [
        [-0.6, 0.1],
        [-0.35, 0.1],
      ],
      kn: [0.6, 0.7],
      hd: -0.2,
    },
    tip: {
      to: [-0.05, 0.1, 0],
      sh: [
        [-1, 0.3, 0],
        [-2.8, 0.06, 0],
      ],
      el: [-0.8, -0.15],
      hp: [
        [0, 0.08],
        [0.1, 0.08],
      ],
      kn: [0.7, 0.9],
      hd: -0.3,
    },
    block: {
      to: [0.04, 0, 0],
      sh: [
        [-2.85, 0.24, 0],
        [-2.85, 0.24, 0],
      ],
      el: [-0.12, -0.12],
      hp: [
        [-0.05, 0.08],
        [0.05, 0.08],
      ],
      kn: [0.25, 0.35],
      hd: -0.35,
    },
    dive: {
      to: [-0.15, 0, 0],
      sh: [
        [-2.6, -0.12, 0],
        [-2.6, -0.12, 0],
      ],
      el: [-0.1, -0.1],
      hp: [
        [0.1, 0.1],
        [-0.25, 0.4],
      ],
      kn: [0.35, 1.0],
      hd: -0.75,
    },
    hold: {
      to: [0.1, 0, 0],
      sh: [
        [-0.55, 0.16, 0],
        [-0.2, 0.2, 0],
      ],
      el: [-0.95, -0.4],
      hp: [
        [-0.12, 0.08],
        [0.08, 0.08],
      ],
      kn: [0.12, 0.1],
      hd: 0.12,
    },
    toss: {
      to: [-0.18, -0.35, 0],
      sh: [
        [-2.6, 0.1, 0],
        [-1.9, 1.2, 0],
      ],
      el: [-0.05, -1.7],
      hp: [
        [-0.15, 0.08],
        [0.15, 0.08],
      ],
      kn: [0.15, 0.25],
      hd: -0.55,
    },
    // 언더핸드 서브: 왼손에 공을 낮게 들고 오른팔을 뒤로 뺐다가, 아래에서 앞으로 퍼 올린다
    underWind: {
      to: [0.48, -0.25, 0],
      sh: [
        [-0.88, -0.12, 0],
        [1.05, 0.14, 0],
      ],
      el: [-0.22, -0.04],
      hp: [
        [-0.72, 0.06],
        [0.18, 0.08],
      ],
      kn: [0.72, 0.55],
      hd: -0.42,
    },
    underHit: {
      to: [0.14, 0.3, 0],
      sh: [
        [-0.3, 0.34, 0],
        [-1.45, -0.1, 0],
      ],
      el: [-0.55, -0.04],
      hp: [
        [-0.42, 0.06],
        [0.34, 0.06],
      ],
      kn: [0.4, 0.3],
      hd: -0.3,
    },
    underUp: {
      to: [-0.04, 0.34, 0],
      sh: [
        [-0.15, 0.34, 0],
        [-2.35, -0.06, 0],
      ],
      el: [-0.55, -0.1],
      hp: [
        [-0.28, 0.06],
        [0.36, 0.06],
      ],
      kn: [0.2, 0.35],
      hd: -0.4,
    },
    cheer: {
      to: [-0.12, 0, 0],
      sh: [
        [-2.75, 0.5, 0],
        [-2.75, 0.5, 0],
      ],
      el: [-0.4, -0.4],
      hp: [
        [-0.05, 0.14],
        [0.05, 0.14],
      ],
      kn: [0.15, 0.15],
      hd: -0.25,
    },
    fist: {
      to: [0.18, 0.25, 0],
      sh: [
        [-0.5, 0.5, 0],
        [-1.15, 0.25, 0],
      ],
      el: [-1.9, -2.1],
      hp: [
        [-0.35, 0.22],
        [-0.1, 0.22],
      ],
      kn: [0.5, 0.35],
      hd: -0.15,
    },
    sad: {
      to: [0.42, 0, 0],
      sh: [
        [-0.37, 0.09, 0],
        [-0.37, 0.09, 0],
      ],
      el: [-0.1, -0.1],
      hp: [
        [-0.1, 0.06],
        [-0.1, 0.06],
      ],
      kn: [0.2, 0.2],
      hd: 0.55,
    },
    akimbo: {
      to: [-0.02, -0.06, 0.03],
      sh: [
        [-0.03, 0.16, 0],
        [0.02, 0.72, 1.16],
      ],
      el: [-0.12, -1.19],
      hp: [
        [-0.02, 0.07],
        [0.02, 0.1],
      ],
      kn: [0.03, 0.06],
      hd: -0.02,
    },
    guts: {
      to: [0.34, 0.12, 0],
      sh: [
        [-0.42, 0.42, 0],
        [-0.55, 0.46, 0],
      ],
      el: [-1.95, -2.05],
      hp: [
        [-0.62, 0.4],
        [-0.5, 0.4],
      ],
      kn: [0.95, 0.85],
      hd: -0.3,
    },
    offer: {
      to: [0.03, 0.12, 0],
      sh: [
        [-0.62, 0.12, 0],
        [-0.5, 0.1, 0],
      ],
      el: [-1.25, -1.62],
      hp: [
        [-0.02, 0.06],
        [0.02, 0.07],
      ],
      kn: [0.04, 0.06],
      hd: 0.02,
    },
    signalR: {
      to: [0, 0, 0.04],
      sh: [
        [-0.05, 0.14, 0],
        [0, 1.62, 0],
      ],
      el: [-0.25, 0],
      hp: [
        [-0.02, 0.08],
        [0.02, 0.08],
      ],
      kn: [0.03, 0.03],
      hd: 0,
    },
    signalL: {
      to: [0, 0, -0.04],
      sh: [
        [0, 1.62, 0],
        [-0.05, 0.14, 0],
      ],
      el: [0, -0.25],
      hp: [
        [-0.02, 0.08],
        [0.02, 0.08],
      ],
      kn: [0.03, 0.03],
      hd: 0,
    },
    // 심판 판정: 공이 떨어진 코트 바닥을 가리키면 인, 두 팔뚝을 세우면 아웃
    inR: {
      to: [0.1, -0.12, 0.05],
      sh: [
        [-0.05, 0.14, 0],
        [-0.62, 0.62, 0],
      ],
      el: [-0.25, 0],
      hp: [
        [-0.02, 0.08],
        [0.02, 0.08],
      ],
      kn: [0.03, 0.03],
      hd: 0.12,
    },
    inL: {
      to: [0.1, 0.12, -0.05],
      sh: [
        [-0.62, 0.62, 0],
        [-0.05, 0.14, 0],
      ],
      el: [0, -0.25],
      hp: [
        [-0.02, 0.08],
        [0.02, 0.08],
      ],
      kn: [0.03, 0.03],
      hd: 0.12,
    },
    out: {
      to: [-0.03, 0, 0],
      sh: [
        [-0.5, 0.3, 0],
        [-0.5, 0.3, 0],
      ],
      el: [-2.35, -2.35],
      hp: [
        [-0.02, 0.08],
        [0.02, 0.08],
      ],
      kn: [0.03, 0.03],
      hd: 0,
    },
    // ---- 플레이트 야구 자세 ----
    run: { to: [0.3, 0, 0], sh: [[-0.2, 0.16, 0], [-0.2, 0.16, 0]], el: [-1.1, -1.1], hp: [[-0.1, 0.05], [-0.1, 0.05]], kn: [0.35, 0.35], hd: -0.2 },
    batReady: { to: [0.3, -0.42, 0], sh: [[-0.9, 0.1, 0.3], [-0.6, 0.6, 0]], el: [-1.4, -1.9], hp: [[-0.5, 0.26], [-0.42, 0.26]], kn: [0.68, 0.66], hd: -0.12 },
    batLoad: { to: [0.32, -0.72, -0.03], sh: [[-1.1, -0.1, 0.3], [-0.5, 0.8, 0]], el: [-1.1, -2.0], hp: [[-0.62, 0.2], [-0.42, 0.3]], kn: [0.8, 0.82], hd: -0.12 },
    batHit: { to: [0.26, 0.35, 0.06], sh: [[-1.0, 0.1, 0], [-0.9, 0.1, 0]], el: [-0.4, -0.7], hp: [[-0.4, 0.5], [-0.05, 0.32]], kn: [0.42, 0.75], hd: 0.12 },
    batEnd: { to: [0.1, 1.15, 0.08], sh: [[-1.2, 0.7, 0], [-1.6, 0.1, 0]], el: [-1.6, -1.5], hp: [[-0.35, 0.46], [0.2, 0.25]], kn: [0.25, 0.8], hd: -0.1 },
    batRest: { to: [0.02, -0.08, 0], sh: [[-0.4, 0.2, 0], [-0.5, 0.35, 0]], el: [-1.4, -1.6], hp: [[-0.05, 0.12], [0.05, 0.12]], kn: [0.08, 0.1], hd: -0.02, bal: [0.06, 0.05] },
    // 투수 굴리기: 두 손 모으기, 뒤로 빼며 한 발 나가기, 낮게 놓기
    rollA: { to: [0.12, 0, 0], sh: [[-0.75, 0.05, 0.3], [-0.75, 0.05, 0.3]], el: [-1.55, -1.55], hp: [[-0.08, 0.08], [0.04, 0.08]], kn: [0.15, 0.12], hd: -0.05 },
    rollB: { to: [0.62, -0.35, 0], sh: [[-0.7, 0.55, 0], [1.15, 0.12, 0]], el: [-0.4, -0.06], hp: [[-1.0, 0.08], [0.25, 0.1]], kn: [1.0, 0.75], hd: -0.55 },
    rollC: { to: [1.02, 0.22, 0], sh: [[-0.4, 0.7, 0], [-0.95, 0.02, 0]], el: [-0.35, -0.05], hp: [[-1.35, 0.1], [0.35, 0.1]], kn: [1.5, 1.05], hd: -0.8 },
    rollD: { to: [0.7, 0.3, 0], sh: [[-0.3, 0.6, 0], [-1.7, 0, 0]], el: [-0.4, -0.1], hp: [[-1.05, 0.1], [0.4, 0.1]], kn: [1.2, 0.8], hd: -0.6 },
    // 수비: 준비, 땅볼 잡기, 뜬공 잡기, 던지기
    fready: { to: [0.62, 0, 0], sh: [[-0.72, 0.22, 0.2], [-0.72, 0.22, 0.2]], el: [-0.62, -0.62], hp: [[-1.02, 0.34], [-1.02, 0.34]], kn: [1.32, 1.32], hd: -0.55 },
    scoop: { to: [1.12, 0, 0], sh: [[-0.75, 0.06, 0.2], [-0.72, 0.1, 0.2]], el: [-0.25, -0.35], hp: [[-1.42, 0.36], [-1.42, 0.36]], kn: [1.85, 1.85], hd: -0.55 },
    flyUp: { to: [-0.08, 0, 0], sh: [[-2.35, 0.08, 0], [-2.2, 0.1, 0]], el: [-0.75, -0.85], hp: [[-0.3, 0.16], [0.05, 0.16]], kn: [0.35, 0.3], hd: -0.6 },
    chest: { to: [0.12, 0, 0], sh: [[-1.15, 0.02, 0.2], [-0.95, 0.05, 0.2]], el: [-0.85, -1.15], hp: [[-0.4, 0.14], [0.12, 0.16]], kn: [0.45, 0.4], hd: -0.1 },
    thrA: { to: [-0.08, -0.95, 0.06], sh: [[-1.35, 0.35, 0], [-0.35, 1.35, 1.2]], el: [-0.35, -1.55], hp: [[-0.75, 0.12], [0.25, 0.18]], kn: [0.6, 0.55], hd: -0.05 },
    thrB: { to: [0.42, 0.45, 0], sh: [[-0.3, 0.6, 0], [-2.05, 0.3, 0]], el: [-1.5, -0.12], hp: [[-0.85, 0.12], [0.45, 0.12]], kn: [0.75, 0.5], hd: -0.15 },
    thrC: { to: [0.72, 0.75, -0.06], sh: [[0.1, 0.5, 0], [-0.75, -0.25, 0]], el: [-1.3, -0.3], hp: [[-0.95, 0.12], [0.55, 0.15]], kn: [0.8, 0.9], hd: -0.35 },
    stretch: { to: [0.4, 0.2, 0], sh: [[-1.4, 0.08, 0], [-0.4, 0.6, 0]], el: [-0.1, -0.8], hp: [[-1.0, 0.12], [0.55, 0.12]], kn: [0.8, 0.35], hd: -0.25 },
    safe: { to: [0.12, 0, 0], sh: [[-0.35, 1.5, 0], [-0.35, 1.5, 0]], el: [-0.05, -0.05], hp: [[-0.25, 0.2], [-0.05, 0.2]], kn: [0.35, 0.3], hd: 0 },
    umpOut: { to: [0.1, 0.2, 0], sh: [[-0.1, 0.2, 0], [-1.75, 0.55, 0]], el: [-0.5, -1.65], hp: [[-0.25, 0.16], [0.1, 0.16]], kn: [0.3, 0.25], hd: 0 },
    psplit: { to: [0.35, 0, 0], sh: [[-0.6, 0.35, 0.3], [-0.55, 0.38, 0.3]], el: [-1.2, -1.1], hp: [[-0.5, 0.42], [-0.5, 0.42]], kn: [0.7, 0.7], hd: -0.3 },
    point: { to: [0.02, -0.1, 0], sh: [[-0.1, 0.2, 0], [-1.45, 0.25, 0]], el: [-0.4, -0.05], hp: [[-0.04, 0.1], [0.04, 0.1]], kn: [0.05, 0.08], hd: -0.05 },
    clap: { to: [0.05, 0, 0], sh: [[-0.85, 0.02, 0.35], [-0.85, 0.02, 0.35]], el: [-1.35, -1.35], hp: [[-0.04, 0.1], [0.04, 0.1]], kn: [0.08, 0.08], hd: -0.05 },
    showoff: { to: [-0.05, -0.2, 0], sh: [[-0.22, 0.8, 1.4], [-1.05, 0.55, 0]], el: [-1.1, -1.75], hp: [[-0.02, 0.1], [-0.1, 0.18]], kn: [0.05, 0.25], hd: 0, bal: [-0.08, 0.08] },
    knees: {
      to: [0.95, 0, 0],
      sh: [
        [-1.05, 0.12, 0],
        [-1.05, 0.12, 0],
      ],
      el: [-0.35, -0.35],
      hp: [
        [-0.55, 0.2],
        [-0.55, 0.2],
      ],
      kn: [0.75, 0.75],
      hd: -0.1,
    },
  };

  // 손 모양: [손가락 굽힘, 손가락 벌림, 엄지 굽힘, 손바닥을 앞(팔을 들었을 때)으로 돌림]. 자세마다 왼손, 오른손. 적지 않은 자세는 힘을 뺀 손
  const CORD = '#33343a',
    REST = [0.3, 0, 0.15],
    OPEN = [0.04, 0.09, -0.1],
    FACE = [0.04, 0.1, -0.1, 1.35],
    SELF = [0.04, 0.1, -0.1, -1.2],
    HIT = [0.1, 0.07, 0, 1],
    CUP = [0.3, 0.1, 0],
    FIST = [1.5, 0, 0.75],
    GRIP = [1.05, 0, 0.35],
    BGRIP = [1.3, 0, 0.7],
    MITT = [0.45, 0.02, 0.1],
    HANDS = {
      aceA: [REST, REST],
      aceB: [FIST, REST],
      libB: [FIST, FIST],
      midB: [REST, OPEN],
      bump: [GRIP, GRIP],
      bumpUp: [GRIP, GRIP],
      set: [CUP, CUP],
      setUp: [CUP, CUP],
      setB: [CUP, CUP],
      wind: [OPEN, OPEN],
      smash: [REST, HIT],
      follow: [REST, HIT],
      tip: [REST, HIT],
      block: [FACE, FACE],
      dive: [HIT, HIT],
      cheer: [OPEN, OPEN],
      fist: [FIST, FIST],
      guts: [FIST, FIST],
      akimbo: [GRIP, GRIP],
      umpOut: [REST, FIST],
      point: [REST, OPEN],
      safe: [OPEN, OPEN],
      clap: [OPEN, OPEN],
      signalR: [REST, OPEN],
      signalL: [OPEN, REST],
      inR: [REST, OPEN],
      inL: [OPEN, REST],
      out: [SELF, SELF],
    };

  const logos = {},
    logoTex = (t, c) =>
      (logos[t + c] ||= canvas(128, 128, (g) => {
        g.font = '118px "Black Han Sans",sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.lineWidth = 12;
        g.strokeStyle = '#1b1a24';
        g.strokeText(t, 64, 70);
        g.fillStyle = c;
        g.fillText(t, 64, 70);
      }));
  // look: { hair, hc 머리 색, skin, num }, kit: { base, trim, short, pat }
  function make(look, kit, mirror) {
    const isRef = !!look.ref,
      X = isRef ? RM : D;
    const g = new T.Group(),
      body = new T.Group();
    g.add(body);
    const bones = X.bones.map(([n]) => {
        const b = new T.Bone();
        b.name = n;
        return b;
      }),
      B = {};
    X.bones.forEach(([n, p, at], i) => {
      const b = bones[i],
        q = p < 0 ? [0, 0, 0] : X.bones[p][2];
      b.position.set(at[0] - q[0], at[1] - q[1], at[2] - q[2]);
      (p < 0 ? body : bones[p]).add(b);
      B[n] = b;
    });
    // 팔은 벌린 채 만들었으므로, 처음 각도를 뼈에 심어 '아래로 늘어뜨림'을 0으로 삼는다
    for (const [s, k] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      B['arm' + k].rotation.z = s * D.arm;
      for (const b of bones) {
        if (!/^(fore|hand|(thumb|index|middle|ring|pinky)[12])[LR]$/.test(b.name) || b.name.slice(-1) !== k) continue;
        b.position.applyAxisAngle(new T.Vector3(0, 0, 1), -s * D.arm);
      }
    }
    body.updateMatrixWorld(true);
    const inv = bones.map((b) => b.matrixWorld.clone().invert());
    const skel = new T.Skeleton(bones, inv);
    const dq = bones.flatMap(() => [new T.Vector4(0, 0, 0, 1), new T.Vector4()]),
      mi = new T.Matrix4(),
      mb = new T.Matrix4(),
      qr = new T.Quaternion();
    skel.update = function () {
      T.Skeleton.prototype.update.call(this);
      mi.copy(body.matrixWorld).invert();
      for (let i = 0; i < bones.length; i++) {
        mb.multiplyMatrices(mi, bones[i].matrixWorld).multiply(inv[i]);
        const { x, y, z, w } = qr.setFromRotationMatrix(mb),
          e = mb.elements,
          [a, b, c] = [e[12], e[13], e[14]];
        dq[i * 2].set(x, y, z, w);
        dq[i * 2 + 1]
          .set(a * w + b * z - c * y, b * w + c * x - a * z, c * w + a * y - b * x, -(a * x + b * y + c * z))
          .multiplyScalar(0.5);
      }
    };
    const U = { sun: LIGHT.sun, dq: { value: dq } };
    for (const k of [
      'art',
      'cloth',
      'num',
      'skin',
      'skinT',
      'hairT',
      'base',
      'trim',
      'edge',
      'shortc',
      'rb',
      'rt',
      'ncol',
      'nout',
    ])
      U[k] = { value: null };
    for (const k of ['mood', 'flash', 'own', 'plain', 'size', 'tw', 'wb', 'sleeve', 'pin', 'cap']) U[k] = { value: 0 };
    const mk = (line, flip, more) =>
        new T.ShaderMaterial({
          uniforms: { ...U, line: { value: line }, flip: { value: flip } },
          vertexShader: VS,
          fragmentShader: isRef ? RFS : FS,
          extensions: { derivatives: true, shaderTextureLOD: true },
          side: line || flip ? T.BackSide : T.FrontSide,
          ...more,
        }),
      m0 = mk(0, 0),
      m1 = mk(1, 0),
      m2 = mirror && mk(0, 1, { depthTest: false, depthWrite: false, blending: T.CustomBlending }), // m2: 마루에 비친 모습
      I = new T.Matrix4(),
      h0 = mk(0, 0, {
        side: T.DoubleSide,
        alphaToCoverage: true,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.ZeroFactor,
        blendSrcAlpha: T.OneFactor,
        blendDstAlpha: T.OneFactor,
      });
    const parts = [];
    let far = false;
    const part = (k) => {
      const q = [k === 'ref' ? h0 : k === 'body' ? m0 : h0, m1, m2].filter(Boolean).map((m) => {
        const o = new T.SkinnedMesh(m === m2 ? low(k, ROUGH) : get(k), m);
        o.bind(skel, I);
        o.frustumCulled = false;
        o.castShadow = m2 ? m === m2 : m === m0 || m === h0;
        if (m === m2) o.renderOrder = -1;
        body.add(o);
        return o;
      });
      parts.push(q);
      return q;
    };
    U.sleeve.value = isRef ? 0 : 1;
    part(isRef ? 'ref' : 'body');
    let hair = null;
    const V3 = (a) => new T.Vector3(a[0] / 255, a[1] / 255, a[2] / 255),
      ratio = (h, a) => {
        const c = C(h),
          b = V3(a);
        return new T.Vector3(...['x', 'y', 'z'].map((k) => Math.min(3.2, c[k] / b[k])));
      },
      WHITE = new T.Vector3(1, 1, 1);
    const dress = (l, t) => {
      look = l;
      kit = t;
      const i = CHAR[l.hair] ? l.hair : 0,
        who = CHAR[i],
        k = t.own ? who.kit : t,
        ref = t.pat === 9;
      body.scale.setScalar(ref ? 1 : who.tall);
      U.art.value = art[i];
      U.wb.value = i > 1 ? i - 1 : 0; // 머리띠: 하늬 1, 한솔 2
      U.tw.value = i ? 16 : 14; // 뒤에서 본 묶은 머리의 반폭. 16 은 땋은 머리
      U.size.value = ((3 / PX) * art[i].image.width) / 2048;
      U.cloth.value = cloth[i];
      U.skinT.value = (l.skin ?? who.skin) === who.skin ? WHITE : ratio(SC[l.skin] || SC[0], D.skin[i]);
      U.skin.value = V3(D.skin[i]).multiply(U.skinT.value);
      U.hairT.value = (l.hc ?? who.hc) === who.hc ? WHITE : ratio(HC[l.hc] || HC[0], D.hairc[i]);
      U.base.value = C(k.base);
      U.trim.value = C(k.trim);
      U.shortc.value = C(k.short);
      U.edge.value = C(k.line || (k.trim === '#ffffff' ? k.base : '#ffffff'));
      U.rb.value = C(i === 2 ? '#ee6828' : '#283662');
      U.rt.value = C(['#b62e3c', '#eef0f4', '#28325a', '#268c90'][i]);
      U.plain.value = t.own ? 0 : 1;
      U.pin.value = t.pin ? 1 : 0;
      U.own.value = t.own && l.num === who.num ? 1 : 0;
      U.ncol.value = C(k.num || (k.base === '#ffffff' ? k.trim : '#ffffff'));
      U.nout.value = C(k.base === '#ffffff' ? '#ffffff' : k.trim === '#ffffff' ? '#26202a' : k.trim);
      if (U.num.value) U.num.value.dispose();
      U.num.value = numTex(l.num);
      if (hair) {
        for (const o of hair) body.remove(o);
        parts.splice(parts.indexOf(hair), 1);
      }
      hair = part(HAIRS[i]);
    };
    if (isRef) {
      [U.art.value, U.cloth.value] = refArt;
      U.size.value = ((3 / PX) * refArt[0].image.width) / 2048;
      U.skin.value = V3(RM.skin);
    } else dress(look, kit);
    // 심판의 호루라기와 목줄. 평소엔 가슴에 걸려 있고, 불 때는 입에 문다
    const px = (x, y, z) => new T.Vector3(x, 721 - y, z - 677).multiplyScalar(RM.px),
      hang = (bone, whistle, tilt, cord) => {
        const g = new T.Group(),
          w = new T.Group(),
          add = (geo, c, at, turn) => {
            for (const s of c === CORD ? [1] : [1, 1.2]) {
              const o = new T.Mesh(
                geo,
                new T.MeshBasicMaterial({ color: s > 1 ? '#25262c' : c, side: s > 1 ? T.BackSide : T.FrontSide }),
              );
              o.position.fromArray(at);
              if (turn) o.rotation.z = Math.PI / 2;
              o.scale.setScalar(s);
              (c === CORD ? g : w).add(o);
            }
          };
        g.position.copy(px(0, 721, 677).sub(new T.Vector3().fromArray(X.bones.find((b) => b[0] === 'chest')[2])));
        for (const s of [-1, 1]) {
          const line = new T.CatmullRomCurve3(cord.map(([x, y, z]) => px(s * x, y, z)));
          add(new T.TubeGeometry(line, 14, 0.0036, 5), CORD, [0, 0, 0]);
        }
        add(new T.CylinderGeometry(0.0155, 0.0155, 0.02, 18), '#aeb3bc', [0, -0.004, 0.034], true);
        add(new T.BoxGeometry(0.017, 0.012, 0.036), '#d3d7de', [0, 0.005, 0.01]);
        add(new T.BoxGeometry(0.0172, 0.004, 0.008), '#4a4d57', [0, 0.0102, 0.016]);
        w.rotation.x = tilt;
        w.position.copy(px(...whistle).sub(new T.Vector3().fromArray(X.bones.find((b) => b[0] === bone)[2])));
        B[bone].add(w);
        B.chest.add(g);
        return (v) => (g.visible = w.visible = v);
      };
    let whistle = null;
    if (isRef) {
      const chest = hang('chest', [0, 263, 720], 1.45, [
          [22, 202, 707],
          [18, 218, 713.5],
          [10, 240, 718.5],
          [0.5, 262, 721],
        ]),
        mouth = hang('head', [0, 159, 717], 0.12, [
          [22, 202, 707],
          [19, 195, 716],
          [10, 180, 724],
          [0.5, 163, 728],
        ]);
      whistle = (v) => (mouth(v), chest(!v));
      whistle(false);
    }
    // ---- 야구 차림: 모자나 헬멧, 글러브(왼손), 배트 ----
    const gear = {},
      toon = (c, more, shiny = 0) =>
        new T.ShaderMaterial({
          uniforms: { c: { value: new T.Color(c) }, sun: LIGHT.sun, map: { value: null }, tex: { value: 0 }, sh: { value: shiny } },
          vertexShader:
            'varying vec3 N,E;varying vec2 V;void main(){V=uv;N=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);E=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
          fragmentShader:
            'uniform vec3 c,sun;uniform sampler2D map;uniform float tex,sh;varying vec3 N,E;varying vec2 V;void main(){vec3 a=pow(c,vec3(2.2)),n=normalize(gl_FrontFacing?N:-N),e=normalize(E);float s=smoothstep(-.06,.06,dot(n,sun)+.1);vec3 o=a*mix(vec3(.62,.6,.74),vec3(1.05),s);float m=1.-max(dot(n,e),0.);o+=(a*.6+.04)*smoothstep(.62,.7,m)*s*.2;o+=sh*vec3(.55)*smoothstep(.90,.93,dot(n,normalize(sun+e)));gl_FragColor=vec4(pow(o,vec3(1./2.2)),1.);}',
          ...more,
        }),
      INK = new T.MeshBasicMaterial({ color: '#1b1a24', side: T.BackSide });
    if (!isRef) {
      // 배트: 손잡이 끝이 원점, 굵은 쪽이 +y
      const BP = [[0, -0.03], [0.024, -0.03], [0.026, -0.012], [0.015, 0], [0.0145, 0.24], [0.02, 0.36], [0.034, 0.5], [0.038, 0.6], [0.038, 0.74], [0.03, 0.772], [0, 0.78]],
        lathe = (k, y0 = -1, y1 = 9) => new T.LatheGeometry(BP.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => new T.Vector2(p[0] + (p[0] || k ? k : 0), p[1] + (p[1] < -0.02 ? -k : p[1] > 0.76 ? k : 0))), 18);
      const bat = new T.Group();
      gear.batM = toon('#ffd21f', {}, 1);
      gear.batT = toon('#23305c');
      const b1 = new T.Mesh(lathe(0), gear.batM),
        b2 = new T.Mesh(new T.CylinderGeometry(0.0168, 0.0162, 0.25, 12).translate(0, 0.115, 0), gear.batT),
        b3 = new T.Mesh(new T.CylinderGeometry(0.0389, 0.0389, 0.05, 18).translate(0, 0.66, 0), gear.batT),
        b4 = new T.Mesh(lathe(0.0048), INK);
      b1.castShadow = true;
      bat.add(b1, b2, b3, b4);
      bat.visible = false;
      g.add(bat);
      gear.bat = bat;
      // 글러브: 손바닥은 -x 쪽, 손가락은 -y
      const mitt = new T.Group(),
        fat = toon('#c9773a'),
        lace = toon('#f3d9a8'),
        add = (geo, m, x, y, z, rx = 0, s = [1, 1, 1]) => {
          for (const k of m === lace ? [0] : [0, 1]) {
            const o = new T.Mesh(geo, k ? INK : m);
            o.position.set(x, y, z);
            o.rotation.x = rx;
            o.scale.set(s[0] + k * 0.006 / 0.05 * (s[0] > 0.9 ? 0.9 : 1) * 0.9, s[1] * (1 + k * 0.07), s[2] * (1 + k * 0.09));
            o.castShadow = !k;
            mitt.add(o);
          }
        },
        ball = new T.SphereGeometry(0.05, 14, 10),
        cap = (l, r) => {
          const q = [];
          for (let i = 0; i <= 5; i++) q.push(new T.Vector2(Math.sin((i / 5) * 1.5708) * r, -l / 2 - Math.cos((i / 5) * 1.5708) * r));
          for (let i = 0; i <= 5; i++) q.push(new T.Vector2(Math.cos((i / 5) * 1.5708) * r, l / 2 + Math.sin((i / 5) * 1.5708) * r));
          return new T.LatheGeometry(q, 10);
        };
      gear.mittM = fat;
      add(ball, fat, 0.012, -0.07, 0, 0, [0.62, 1.55, 1.75]);
      for (const [z, y, rx, l] of [[-0.064, -0.142, -0.3, 0.07], [-0.024, -0.162, -0.1, 0.085], [0.017, -0.163, 0.1, 0.085], [0.055, -0.145, 0.28, 0.075]]) add(cap(l, 0.0215), fat, 0.002, y, z, rx);
      add(cap(0.07, 0.023), fat, -0.01, -0.085, 0.108, 0.62);
      add(ball, fat, -0.004, -0.142, 0.098, 0, [0.22, 0.95, 0.62]);
      for (const y of [-0.12, -0.137, -0.154]) add(new T.BoxGeometry(0.03, 0.005, 0.045), lace, -0.004, y, 0.095);
      add(new T.CylinderGeometry(0.043, 0.047, 0.035, 14), fat, 0.004, 0.004, 0);
      mitt.scale.setScalar(1.28);
      B.handL.add(mitt);
      mitt.visible = false;
      gear.glove = mitt;
      gear.pocket = new T.Object3D(); // 공이 들어가는 자리
      gear.pocket.position.set(-0.06, -0.12, 0.02);
      B.handL.add(gear.pocket);
      gear.palm = new T.Object3D();
      gear.palm.position.set(0.045, -0.085, 0.015);
      B.handR.add(gear.palm);
      for (const [k, x] of [['L', -0.022], ['R', 0.022]]) {
        const o = (gear['fist' + k] = new T.Object3D()); // 주먹 쥔 손의 가운데
        o.position.set(x, -0.066, 0.01);
        B['hand' + k].add(o);
      }
      // 모자와 헬멧
      const capG = new T.Group(),
        hp = X.bones.find((b) => b[0] === 'head')[2];
      gear.cap = toon('#23305c', { side: T.DoubleSide });
      gear.brim = toon('#c22f3e', { side: T.DoubleSide });
      gear.mark = toon('#ffffff', { transparent: true });
      const brimG = (grow) => {
        const g = new T.BufferGeometry(),
          bp = [],
          bi = [],
          NA = 22;
        for (let i = 0; i <= NA; i++) {
          const a = (i / NA - 0.5) * 2.15,
            e = Math.pow(Math.max(0, Math.cos((a / 2.15) * Math.PI)), 0.5);
          for (const k of [0, 0.5, 1]) {
            const rr = 0.139 + e * (0.094 + grow) * k;
            bp.push(Math.sin(a) * rr * (1 - 0.07 * k), -k * 0.03 * e - Math.pow(Math.abs(Math.sin(a)), 1.6) * 0.032 * k, Math.cos(a) * rr * 1.07);
          }
          if (i < NA) for (let k = 0; k < 2; k++) bi.push(i * 3 + k, i * 3 + k + 1, i * 3 + k + 3, i * 3 + k + 1, i * 3 + k + 4, i * 3 + k + 3);
        }
        g.setAttribute('position', new T.Float32BufferAttribute(bp, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((bp.length / 3) * 2), 2));
        g.setIndex(bi);
        g.computeVertexNormals();
        return g;
      };
      const dome = (k, h, u = 1.18) => new T.SphereGeometry(0.1415 + k, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2 + h).scale(1, u, 1.07),
        cA = new T.Group(),
        cH = new T.Group();
      const brimM = new T.Mesh(brimG(0), gear.brim),
        brimI = new T.Mesh(brimG(0.006), new T.MeshBasicMaterial({ color: '#1b1a24', side: T.DoubleSide }));
      brimI.position.y = -0.005;
      brimM.castShadow = true;
      const shell = new T.Mesh(dome(0, 0.12, 1.03), gear.cap),
        btn = new T.Mesh(new T.SphereGeometry(0.013, 10, 8), gear.brim);
      shell.castShadow = true;
      btn.position.y = 0.147;
      cA.add(shell, btn, new T.Mesh(dome(0.0045, 0.14, 1.03), INK));
      for (let i = 0; i < 6; i++) {
        const l = new T.Mesh(new T.TorusGeometry(0.1425, 0.0014, 4, 18, Math.PI / 2).scale(1, 1.03, 1), new T.MeshBasicMaterial({ color: '#1b1a24', transparent: true, opacity: 0.45 }));
        l.rotation.y = (i * Math.PI) / 3 + Math.PI / 6;
        l.scale.z = 1;
        cA.add(l);
      }
      // 헬멧: 더 크고 반짝이며 귀를 덮는다
      gear.helm = toon('#23305c', { side: T.DoubleSide }, 1);
      const hs = new T.Mesh(dome(0.009, 0.2), gear.helm);
      hs.castShadow = true;
      cH.add(hs, new T.Mesh(dome(0.0145, 0.22), INK));
      for (const s of [-1, 1]) {
        const e = new T.SphereGeometry(0.062, 16, 12).scale(0.32, 1, 0.92),
          o = new T.Mesh(e, gear.helm),
          q = new T.Mesh(e, INK);
        for (const m of [o, q]) m.position.set(s * 0.139, -0.052, -0.004);
        q.scale.setScalar(1.09);
        cH.add(o, q);
      }
      const logo = new T.Mesh(new T.PlaneGeometry(0.074, 0.074), gear.mark);
      logo.position.set(0, 0.07, 0.151);
      logo.rotation.x = -0.42;
      gear.mark = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
      logo.material = gear.mark;
      capG.add(brimM, brimI, cA, cH, logo);
      capG.position.set(0, 1.6665 - hp[1], -hp[2] - 0.014);
      capG.rotation.x = -0.09;
      B.head.add(capG);
      gear.capG = capG;
      // k: 0 맨머리, 1 모자, 2 헬멧
      gear.hat = (k) => {
        capG.visible = !!k;
        cA.visible = k === 1;
        cH.visible = k === 2;
        logo.position.z = k === 2 ? 0.161 : 0.151;
        U.cap.value = k ? 1 : 0;
      };
      gear.tint = (k) => {
        gear.cap.uniforms.c.value.set(k.cap);
        gear.helm.uniforms.c.value.set(k.cap);
        gear.brim.uniforms.c.value.set(k.brim);
        gear.batM.uniforms.c.value.set(k.bat || '#ffd21f');
        gear.batT.uniforms.c.value.set(k.brim);
        gear.mittM.uniforms.c.value.set(['#c9773a', '#8a4a2a', '#e0a04e', '#b5453a'][(look.num || 0) % 4]);
        gear.mark.map = logoTex(k.mark || 'P', k.logo || '#ffffff');
        gear.mark.needsUpdate = true;
      };
      gear.hat(0);
    }
    const Y = (n) => X.bones.find((b) => b[0] === n)[2][1],
      L1 = Y('legL') - Y('shinL'),
      L2 = Y('shinL') - Y('footL'),
      HY = Y('hips'),
      H1 = Y('footL') + HY - Y('legL');
    const cur = {};
    let run = 0,
      sway = 0,
      sv = 0,
      blink = 2,
      sq = 0;
    const K = (k, v, a) => (cur[k] = cur[k] === undefined ? v : cur[k] + (v - cur[k]) * a);
    const clamp1 = (v, a, b) => Math.max(a, Math.min(b, v)),
      rq = new T.Quaternion(),
      rr = new T.Quaternion(),
      ra = new T.Vector3(),
      rb = new T.Vector3(),
      rp = new T.Vector3(),
      rc = new T.Vector3(),
      // 뼈를 세계 좌표에서 a 방향이 b 방향이 되게 돌린다
      swing = (bone, a, b, k) => {
        rr.setFromUnitVectors(a, b);
        if (k < 1) rr.slerp(rq.identity(), 1 - k);
        bone.parent.getWorldQuaternion(rq);
        bone.quaternion.premultiply(rq.clone().invert().multiply(rr).multiply(rq));
        bone.updateMatrixWorld(true);
      };
    return {
      g,
      gear,
      bones: B,
      uniforms: U,
      dress,
      whistle,
      get look() {
        return look;
      },
      free() {
        m0.dispose();
        h0.dispose();
        m1.dispose();
        if (U.num.value) U.num.value.dispose();
        skel.dispose();
      },
      // 한 팔을 굽혀 손바닥(또는 글러브)이 to 에 닿게 한다. to 는 세계 좌표, w 는 섞는 정도, axis 를 주면 주먹 쥔 축을 그쪽으로 맞춘다
      arm(k, to, w = 1, axis = null, grip = null) {
        if (w < 0.01) return;
        const names = ['arm' + k, 'fore' + k, 'hand' + k],
          q0 = names.map((n) => B[n].quaternion.clone()),
          tip = grip || (k === 'L' ? gear.pocket : gear.palm),
          A = B[names[0]],
          E = B[names[1]],
          H = B[names[2]];
        g.updateMatrixWorld(true);
        const s = body.scale.x,
          l1 = E.position.length() * s,
          l2 = H.position.length() * s;
        for (let n = 0; n < 3; n++) {
          if (axis) {
            H.getWorldQuaternion(rq);
            ra.set(0, 0, 1).applyQuaternion(rq);
            swing(H, ra, rb.copy(axis), 1);
          }
          // 손목이 가야 할 자리
          const wr = new T.Vector3(),
            sh = new T.Vector3(),
            el = new T.Vector3(),
            tt = new T.Vector3();
          H.getWorldPosition(wr);
          tip.getWorldPosition(tt);
          wr.sub(tt).add(to);
          A.getWorldPosition(sh);
          E.getWorldPosition(el);
          const dir = wr.clone().sub(sh);
          let d = dir.length();
          dir.divideScalar(d || 1);
          d = clamp1(d, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.995);
          // 팔꿈치는 지금 굽은 쪽으로
          const bend = el.clone().sub(sh);
          bend.addScaledVector(dir, -bend.dot(dir));
          if (bend.lengthSq() < 1e-5) bend.set(0, -1, 0).addScaledVector(dir, dir.y);
          bend.normalize();
          const c = clamp1((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1),
            at = sh.clone().addScaledVector(dir, l1 * c).addScaledVector(bend, l1 * Math.sqrt(1 - c * c));
          swing(A, el.sub(sh).normalize(), at.clone().sub(sh).normalize(), 1);
          E.getWorldPosition(el);
          H.getWorldPosition(tt);
          swing(E, tt.sub(el).normalize(), sh.addScaledVector(dir, d).sub(el).normalize(), 1);
        }
        if (w < 1) names.forEach((n, i) => B[n].quaternion.copy(q0[i].slerp(B[n].quaternion, w)));
      },
      // 두 손으로 배트를 쥔다. p 는 아랫손 자리, d 는 배트 끝 방향 (선수 기준 좌표)
      hold(p, d) {
        const bat = gear.bat;
        bat.visible = true;
        d.normalize();
        bat.position.copy(p).addScaledVector(d, -0.035);
        bat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d);
        g.updateMatrixWorld(true);
        const D3 = d.clone().transformDirection(g.matrixWorld),
          L = g.localToWorld(p.clone().addScaledVector(d, 0.03)),
          R = g.localToWorld(p.clone().addScaledVector(d, 0.115));
        this.arm('L', L, 1, D3, gear.fistL);
        this.arm('R', R, 1, D3, gear.fistR);
      },
      reflect(v) {
        for (const q of parts)
          if (q[2]) {
            q[2].visible = v;
            q[0].castShadow = !v; // 그림자는 남긴다
          }
      },
      // 멀리 있으면 몸을 덜 촘촘하게 그린다. 머리카락은 가늘어서 줄이면 지저분해진다
      distant(v) {
        if (v === far) return;
        far = v;
        for (const o of parts[0].slice(0, 2)) o.geometry = v ? low(isRef ? 'ref' : 'body', FAR) : get(isRef ? 'ref' : 'body');
      },
      shade(v) {
        for (const q of parts) q[0].castShadow = v;
      },
      outline(v) {
        for (const q of parts) q[1].visible = v;
      },
      // sp 달리는 빠르기, fwd/side 몸 기준 방향, air 뜬 높이, tilt 몸 날리기, fast 순간 동작, look 고개 방향(좌우, 위아래)
      update(dt, pose, o) {
        const q = P[pose] || P.ready,
          a = 1 - Math.exp(-dt * (o.fast ? 30 : 12)),
          air = o.air > 0.02,
          mv = air ? 0 : Math.min(1, o.sp / 3.6),
          f = o.sp > 0.2 ? o.fwd : 0;
        run += dt * (6 + o.sp * 1.9);
        const s1 = Math.sin(run),
          c1 = Math.cos(run),
          arms = /ready|watch|stand|hold|run/.test(pose) ? mv : 0,
          st = f || 0.35;
        sq += (((o.land || 0) > 0 ? 0.3 : 0) - sq) * (1 - Math.exp(-dt * 18));
        const br = Math.sin(o.t * 2.6 + (look.num || 0)) * 0.02,
          sh = q.bal ? 1 + 0.35 * Math.sin(o.t * 0.9 + (look.num || 0)) : 0, // 천천히 몸무게를 옮긴다
          roll = K('ro', q.bal ? q.bal[1] * sh : 0, a);
        const tx = K('tx', q.to[0] * (1 - mv * 0.35) + mv * 0.22 * f + br + sq * 0.5, a),
          ty = K('ty', q.to[1] + s1 * mv * 0.16, a),
          tz = K('tz', q.to[2] - o.side * mv * 0.14, a);
        B.spine.rotation.set(tx * 0.5, ty * 0.45, tz * 0.5 - roll * 0.9);
        B.chest.rotation.set(tx * 0.5, ty * 0.55, tz * 0.5 - roll * 0.5);
        const hx = K('hx', q.hd - (o.look ? o.look[1] : 0), 1 - Math.exp(-dt * 10)),
          hy = K('hy', o.look ? o.look[0] : 0, 1 - Math.exp(-dt * 9));
        B.neck.rotation.set(hx * 0.4, hy * 0.4 - ty * 0.4, 0);
        B.head.rotation.set(hx * 0.6, hy * 0.6 - ty * 0.4, K('hz', q.bal ? q.bal[0] : 0, a) + roll * 0.4);
        for (const [i, k, s] of [
          [0, 'L', 1],
          [1, 'R', -1],
        ]) {
          const w = (i ? 1 : -1) * s1,
            sh = q.sh[i],
            hp = q.hp[i],
            ph = i ? s1 : -s1,
            lift = Math.max(0, i ? -c1 : c1);
          const x = K('a' + k, sh[0] * (1 - arms * 0.6) + w * -arms * 0.85 * st, a),
            z = K('b' + k, sh[1], a),
            e = K('e' + k, q.el[i] * (1 - arms * 0.3) - arms * 0.85, a);
          B['arm' + k].rotation.set(x, K('t' + k, -s * sh[2], a), s * z, 'XZY');
          B['fore' + k].rotation.x = e;
          B['hand' + k].rotation.x = pose === 'smash' || pose === 'follow' ? 0.5 : /set/.test(pose) ? -0.5 : -0.08;
          const [cu, sp, th, tu = 0] = gear.bat && gear.bat.visible ? BGRIP : !i && gear.glove && gear.glove.visible ? MITT : (HANDS[pose] || [REST, REST])[i],
            curl = K('cu' + k, cu, a),
            open = K('sp' + k, sp, a),
            thumb = K('th' + k, th, a),
            turn = -s * K('tu' + k, tu, a);
          B['fore' + k].rotation.y = turn * 0.45;
          B['hand' + k].rotation.y = turn * 0.55;
          ['pinky', 'ring', 'middle', 'index'].forEach((n, j) => {
            const c = curl * (1.12 - j * 0.05);
            B[n + 1 + k].rotation.set((1.5 - j) * open, 0, -s * c);
            B[n + 2 + k].rotation.z = -s * c * 1.1;
          });
          B['thumb1' + k].rotation.set(thumb * 0.5, 0, -s * thumb * 0.7);
          B['thumb2' + k].rotation.set(thumb * 0.6, 0, -s * thumb * 0.8);
          const lx = K('l' + k, hp[0] * (1 - mv * 0.55) + ph * mv * 0.95 * st - sq, a),
            lz = K('m' + k, hp[1] * (1 - mv * 0.5) + o.side * s * s1 * mv * 0.3 * (1 - Math.abs(f)), a),
            n = K('n' + k, q.kn[i] * (1 - mv * 0.45) + lift * mv * 1.25 + sq * 1.9, a);
          B['leg' + k].rotation.set(lx, 0, s * lz - roll, 'XZY');
          B['shin' + k].rotation.x = n;
          B['foot' + k].rotation.z = q.bal && !air ? roll - s * lz : 0; // 발바닥은 바닥에 붙인다
          B['foot' + k].rotation.x = air ? 0.75 : -(lx + n) * (lift > 0.3 && mv > 0.3 ? 0.3 : 1) + (mv > 0.3 ? lift * 0.5 : 0);
        }
        const leg = (k) =>
          (L1 * Math.cos(cur['l' + k]) + L2 * Math.cos(cur['l' + k] + cur['n' + k])) * Math.cos(cur['m' + k]) + H1;
        B.hips.position.y = K(
          'y',
          air ? HY : Math.max(leg('L'), leg('R')) + (mv > 0.3 ? Math.abs(c1) * 0.035 * mv : 0),
          air ? a : 1,
        );
        B.hips.rotation.y = -ty * 0.4;
        B.hips.rotation.z = roll;
        B.hips.position.x = -roll * 0.45;
        B.hips.position.z = -tx * 0.1;
        body.rotation.x = o.tilt * 1.38;
        body.position.set(0, o.tilt * 0.13, -o.tilt * 0.45);
        const vv = o.sp * 0.11 + (o.vy || 0) * -0.1;
        sv += ((vv - sway) * 60 - sv * 7) * dt;
        sway += sv * dt;
        B.tail2.rotation.set(-Math.max(-0.5, Math.min(0.7, sway * 0.9)) + tx * 0.15, 0, s1 * mv * 0.18);
        B.tail.rotation.set(-Math.max(-0.9, Math.min(1.1, sway)) - tx * 0.5, 0, s1 * mv * 0.22);
        blink -= dt;
        if (blink < 0) blink = 1.8 + Math.random() * 3;
        const mood = o.mood || 'calm';
        U.mood.value = mood === 'calm' && blink < 0.11 ? 1 : FACES[mood];
      },
    };
  }
  return { load, make, canvas, CHAR, NAMES, HC, LIGHT, POSES: P };
})();

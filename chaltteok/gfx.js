/* 화면: 재질, 구운 조명, 그림자, 후처리, 입자 */
'use strict';
const LMGLSL=`
uniform sampler2D lmT;uniform vec4 lmB,lmY;uniform float lmM;uniform vec2 lmP;
vec3 lmTile(vec2 uv,float col,float row){vec3 c=texture2D(lmT,vec2((uv.x+col)*.5,(uv.y+row)*.25)).rgb;return c*c*lmM;}
vec3 lightAt(vec3 p,vec3 n){vec2 uv=clamp((p.xz+n.xz*lmP.x-lmB.xy)*lmB.zw,vec2(.004),vec2(.996));float h=p.y+n.y*lmP.y,k=h<lmY.y?(h-lmY.x)/(lmY.y-lmY.x):h<lmY.z?1.+(h-lmY.y)/(lmY.z-lmY.y):2.+(h-lmY.z)/(lmY.w-lmY.z);k=clamp(k,0.,3.);float a=min(floor(k),2.),f=k-a,u=clamp(n.y,0.,1.);
 vec3 s=mix(lmTile(uv,1.,a),lmTile(uv,1.,a+1.),f),t=mix(lmTile(uv,0.,a),lmTile(uv,0.,a+1.),f);return mix(s*(1.+.45*min(n.y,0.)),t,u);}`;
const G={q:2,time:{value:0}};
const U=G.U={ // 모든 재질이 함께 쓰는 값
 lmT:{value:null},lmB:{value:new THREE.Vector4(0,0,1,1)},lmY:{value:new THREE.Vector4(0,1,2,3)},lmM:{value:1},lmP:{value:new THREE.Vector2(.2,.1)},
 amb:{value:new THREE.Color(1,1,1)},ambAdd:{value:new THREE.Color(.05,.06,.1)},keyC:{value:new THREE.Color(1,1,1)},keyD:{value:new V3(.4,.8,.4)},rimC:{value:new THREE.Color(.5,.6,1)},
 fogC:{value:new THREE.Color(.05,.07,.18)},fogH:{value:new THREE.Color(.05,.07,.18)},fogD:{value:.004},hole:{value:new THREE.Vector4(0,0,.2,1)},holeZ:{value:1},asp:{value:1},time:G.time,ink:{value:0},night:{value:1},
 blobP:{value:new THREE.Vector4(0,0,0,1)},blobY:{value:0}};
const VERT_HEAD=`attribute vec4 acol;varying vec4 vC;varying vec3 vP,vN,vL;varying float vZ;
#include <common>
#include <batching_pars_vertex>
#include <shadowmap_pars_vertex>`;
const VERT_MID=`
#include <batching_vertex>
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>`;
const VERT_END=`
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vC=acol;vP=worldPosition.xyz;vN=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);vL=position;vZ=-mvPosition.z;`;
const FRAG_HEAD=`varying vec4 vC;varying vec3 vP,vN,vL;varying float vZ;
uniform vec3 amb,ambAdd,keyC,keyD,rimC,fogC,fogH;uniform float fogD,holeZ,asp,time,night;uniform vec4 hole,blobP;uniform float blobY;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${LMGLSL}
float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float bayer(vec2 p){vec2 q=floor(mod(p,4.));float a=mod(q.x+q.y*2.,4.);return fract((a*4.+mod(q.y+q.x*3.,4.)+.5)/16.);}
/* 카메라와 떡 사이를 가리는 것은 점점이 비운다 */
void cutHole(){if(holeZ<=0.)return;vec2 d=gl_FragCoord.xy*hole.zw*2.-1.-hole.xy;d.x*=asp;float r=length(d),R=blobP.w;float k=smoothstep(R*1.05,R*2.1,r)+smoothstep(holeZ*.8,holeZ*.96,vZ);if(k<1.&&k<bayer(gl_FragCoord.xy)*.98+.01)discard;}
vec3 fogged(vec3 c,vec3 v){float f=1.-exp(-vZ*fogD);vec3 k=mix(fogH,fogC,clamp(-v.y*2.+.35,0.,1.));return mix(c,k,f*f);}
/* 떡 바로 아래 부드러운 그늘 */
float blobAO(vec3 p,vec3 n){vec3 d=p-blobP.xyz;float R=blobY;float h=max(0.,-d.y/R);float r=length(d.xz)/R;return 1.-.62*smoothstep(1.35,.0,r)*smoothstep(3.2,.4,h)*step(p.y,blobP.y)*max(n.y,0.);}`;
const FRAG_OUT=`
#ifdef DIRECT_OUT
gl_FragColor.rgb=gl_FragColor.rgb*(2.51*gl_FragColor.rgb+.03)/(gl_FragColor.rgb*(2.43*gl_FragColor.rgb+.59)+.14);gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));
#endif
`;
const LIGHTU=()=>THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
function toyMat(o={}){const m=new THREE.ShaderMaterial({lights:true,uniforms:{...LIGHTU(),...U,...(o.uniforms||{})},defines:{...(G.q<1?{DIRECT_OUT:1}:{}),...(o.defines||{})},transparent:!!o.transparent,side:o.side||THREE.FrontSide,depthWrite:o.depthWrite!==false,
 vertexShader:`${VERT_HEAD}
 ${o.vhead||''}
 #ifdef ITEM
 attribute vec2 auv;varying vec2 vT;
 #endif
 void main(){${VERT_MID}
 ${o.vert||''}
 ${VERT_END}
 #ifdef ITEM
 vT=auv;
 #endif
 }`,
 fragmentShader:`${FRAG_HEAD}
 ${o.fhead||''}
 #ifdef ITEM
 uniform sampler2D atlas;varying vec2 vT;
 #endif
 void main(){
 #ifndef NOHOLE
 cutHole();
 #endif
 vec3 n=normalize(vN),v=normalize(cameraPosition-vP);vec3 b=pow(vC.rgb,vec3(2.2));float gl=0.,em=0.,al=1.,sh=1.;
 ${o.frag}
 #ifndef NOSH
 sh=getShadowMask();
 #endif
 float nl=dot(n,keyD),w=clamp(nl*.75+.25,0.,1.);
 vec3 L=lightAt(vP,n)*amb+ambAdd*(.75+.25*n.y);L*=blobAO(vP,n);L+=keyC*w*mix(1.,sh,smoothstep(-.05,.25,nl));
 float fr=pow(1.-max(dot(n,v),0.),4.);vec3 h=normalize(keyD+v);
 L=L/(1.+.16*L);vec3 c=b*L;
 #ifdef ITEM
 c+=rimC*fr*(.25+.75*gl)*(.4+.6*max(n.y,0.));
 #else
 c+=rimC*b*fr*.5;
 #endif
 c+=(keyC*.9+.25)*pow(max(dot(n,h),0.),mix(12.,90.,gl))*gl*(.35+.65*sh);c+=b*em;
 gl_FragColor=vec4(fogged(c,v),al);
 ${FRAG_OUT}}`});return m;}
/* 물건 재질: 색 점의 알파에 재질 번호(0 무광,1 윤기,2 쇠,3 빛남,4 보들보들) */
const itemFrag=`vec4 t=texture2D(atlas,vT);if(t.a<.45)discard;b*=pow(t.rgb,vec3(2.2));float m=floor(vC.a*255./32.+.5);if(m==1.)gl=.55;else if(m==2.){gl=1.;float f=.5+.5*reflect(-v,n).y;b*=.55+1.1*f*f;}else if(m==3.)em=1.6*night+.25;else if(m==4.)b*=1.+.35*pow(1.-max(dot(n,v),0.),2.);`;
const envFrag=`float m=floor(vC.a*255.+.5);vec3 p=vP;vec2 tq=abs(n.y)>.5?p.xz:vec2(dot(p.xz,normalize(vec2(n.z,-n.x)+1e-5)),p.y);float fw=max(fwidth(tq.x),fwidth(tq.y));
 #define JOINT(w,h,t,off) {vec2 q=tq/vec2(w,h);q.x+=off*mod(floor(q.y),2.);vec2 a=abs(fract(q)-.5),e=vec2(fw)/vec2(w,h);vec2 l=vec2(t)/vec2(w,h)*.5;vec2 g=smoothstep(.5-l-e,.5-l+e*.5,a);jn=max(g.x,g.y)*(1.-smoothstep(.15,.6,max(e.x,e.y)));cid=hash2(floor(q)+3.7);}
 float jn=0.,cid=.5;
 if(m==1.){JOINT(.9,.9,.014,0.)b*=.93+.14*cid;if(cid>.9)b=mix(b,vec3(.9,.55,.3)*.8,.5);b*=1.-.35*jn;gl=.7*(1.-jn);}
 else if(m==2.){JOINT(.24,.08,.012,.5)b*=.82+.36*cid;b=mix(b,b*1.7+.03,jn);}
 else if(m==3.){JOINT(1.9,.935,.02,0.)b*=1.-.3*jn;b*=.96+.08*cid;}
 else if(m==4.){JOINT(1.3,.16,.006,.37)float g=vns(vec2(tq.x*3.,tq.y*60.));b*=.86+.2*cid+.12*g;b*=1.-.45*jn;gl=.6;}
 else if(m==5.){float s=vns(p.xz*70.);float s2=vns(p.xz*31.+9.);b*=.95+.1*vns(p.xz*2.);b=mix(b,vec3(.95,.9,.8),step(.83,s)*.35*(1.-smoothstep(.004,.02,fw)));b=mix(b,b*.45,step(.86,s2)*.5*(1.-smoothstep(.006,.03,fw)));JOINT(1.8,1.8,.01,0.)b*=1.-.25*jn;gl=.75;}
 else if(m==6.){em=2.2;}
 else if(m==7.){vec3 r=reflect(-v,n);b=mix(vec3(.02,.04,.14),vec3(.10,.2,.5),clamp(r.y*.7+.4,0.,1.));float st=step(.992,hash2(floor(r.xz*40.+r.y*30.)));b+=st*.6;gl=1.;em=.8;}
 else if(m==8.){b=vec3(1.,.72,.32);em=1.1;gl=.8;}
 else if(m==9.){float g=vns(p.xz*9.)*.5+vns(p.xz*38.)*.5;b*=.72+.55*g;b=mix(b,b*vec3(1.15,1.12,.7),vns(p.xz*.6));}
 else if(m==10.){float g=vns(p.xz*24.)*.6+vns(p.xz*3.)*.4;b*=.84+.3*g;}
 else if(m==11.){JOINT(.3,.2,.012,.5)b*=.85+.28*cid;b*=1.-.35*jn;}
 else if(m==12.){JOINT(.6,.6,.012,0.)b*=1.-.22*jn;b*=.93+.12*step(.5,vns(tq*90.))*(1.-smoothstep(.003,.015,fw));}
 else if(m==13.){float g=vns(p.xz*50.);b*=.9+.14*vns(p.xz*1.7)+.06*g;JOINT(2.,2.,.008,0.)b*=1.-.2*jn;gl=.6;}
 else if(m==14.){float w=vns(p.xz*2.+time*.3)+vns(p.xz*5.-time*.4)*.5;b*=.8+.5*w;gl=1.;em=.2;}
 else if(m==15.){b*=.97+.05*vns(tq*6.);}
 else if(m==16.){b*=.8;em=.45;gl=.5;}
 else if(m==17.){em=.1;}
 if(abs(n.y)<.5&&m!=7.&&m!=8.&&m!=6.)b*=.94+.06*vns(tq*1.3);`;
/* ───── 렌더러와 후처리 ───── */
const Gfx={
 init(canvas){const R=this.R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});R.info.autoReset=true;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.autoClear=true;
  this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(55,1,.05,400);this.scene.add(this.cam);
  const s=this.sun=new THREE.DirectionalLight(0xffffff,1);s.castShadow=true;s.shadow.mapSize.set(1024,1024);s.shadow.bias=-.0006;s.shadow.radius=2.2;this.scene.add(s,s.target);
  const fs=this.fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.quad=new THREE.Mesh(g);this.quad.frustumCulled=false;this.fsScene=new THREE.Scene();this.fsScene.add(this.quad);
  const pm=(f,u)=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 uv0;'+f});
  this.pDown=pm('uniform sampler2D t;uniform vec2 px;uniform float thr;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;vec3 s=min(texture2D(t,uv0+o*px).rgb,vec3(12.));c+=s;}c*=.25;if(thr>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(thr*.7,thr*1.6,l);}gl_FragColor=vec4(c,1.);}',{t:{value:null},px:{value:new THREE.Vector2()},thr:{value:0}});
  this.pBlur=pm('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,uv0).rgb*.227;c+=(texture2D(t,uv0+d*1.385).rgb+texture2D(t,uv0-d*1.385).rgb)*.316;c+=(texture2D(t,uv0+d*3.231).rgb+texture2D(t,uv0-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new THREE.Vector2()}});
  this.pFinal=pm(`uniform sampler2D t,b,h,dp;uniform vec4 cz;uniform float dof,bloom,sat,vig,flash,time,asp,warp;uniform vec3 tint,lift;uniform vec2 focus;
  float lz(float d){return cz.x*cz.y/(cz.y-d*(cz.y-cz.x));}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 u=uv0;vec2 q=(u-.5);if(warp>0.){float r=dot(q,q);u=.5+q*(1.-warp*r);}
   vec3 c=texture2D(t,u).rgb;if(dof>0.){float z=lz(texture2D(dp,u).r);float co=clamp(abs(z-focus.x)/focus.y-.6,0.,1.)*dof;co*=z<focus.x?.75:1.;c=mix(c,texture2D(h,u).rgb,co);}
   c+=texture2D(b,u).rgb*bloom;if(warp>0.){float r=length(q);vec3 s=vec3(0);for(int i=1;i<6;i++)s+=texture2D(h,.5+q*(1.-warp*.09*float(i))).rgb;c=mix(c,s/5.,smoothstep(.15,.7,r)*min(1.,warp*1.6));}
   c=c*tint;c=aces(c*1.02);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=c+lift*(1.-c)*(1.-l);c*=1.-vig*smoothstep(.35,1.05,length(q*vec2(min(asp,1.4),1.))*1.35);c=mix(c,vec3(1.,.98,.93),flash);c=pow(max(c,0.),vec3(1./2.2));
   c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+time)*43758.5453)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
   {t:{value:null},b:{value:null},h:{value:null},dp:{value:null},cz:{value:new THREE.Vector4()},dof:{value:0},bloom:{value:.5},sat:{value:1.12},vig:{value:.35},flash:{value:0},time:G.time,asp:{value:1},warp:{value:0},tint:{value:new THREE.Color(1,1,1)},lift:{value:new THREE.Color(.01,.012,.03)},focus:{value:new THREE.Vector2(5,5)}});
  Particles.init(this.scene);},
 setQuality(q){ // 0 낮음(후처리 없음) 1 보통 2 높음
  G.q=q;this.dpr=Math.min(devicePixelRatio||1,[1,1.35,2][q]);this.sun.shadow.mapSize.set(...[[768,768],[1024,1024],[2048,2048]][q]);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null;}
  this.scene.traverse(o=>{const m=o.material;if(m&&m.isShaderMaterial&&m.fragmentShader.includes('DIRECT_OUT')){if(q<1)m.defines.DIRECT_OUT=1;else delete m.defines.DIRECT_OUT;m.needsUpdate=true;}});this.w=0;this.size();},
 mk(w,h,o={}){const t=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});t.texture.generateMipmaps=false;return t;},
 size(){const w=innerWidth,h=innerHeight;if(w===this.w&&h===this.h)return;this.w=w;this.h=h;const R=this.R,d=this.dpr*(this.scl||1);R.setPixelRatio(1);const W=Math.max(2,Math.round(w*d)),H=Math.max(2,Math.round(h*d));R.setSize(W,H,false);this.W=W;this.H=H;this.cam.aspect=w/h;
  for(const k of['rt','h1','h2','b1','b2'])if(this[k]){this[k].dispose();this[k]=null;}
  if(G.q>0){this.rt=this.mk(W,H,{depthBuffer:true,samples:G.q>1?4:2});this.rt.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);const a=W>>1,b=H>>1;this.h1=this.mk(a,b);this.h2=this.mk(a,b);this.b1=this.mk(a>>1,b>>1);this.b2=this.mk(a>>1,b>>1);}
  U.hole.value.z=1/W;U.hole.value.w=1/H;U.asp.value=W/H;this.pFinal.uniforms.asp.value=W/H;},
 pass(m,rt){this.quad.material=m;this.R.setRenderTarget(rt);this.R.render(this.fsScene,this.fsCam);},
 fx:{dof:.8,flash:0,warp:0},
 render(focus,rad){const R=this.R,c=this.cam;if(G.q<1){R.setRenderTarget(null);R.render(this.scene,c);return;}
  R.setRenderTarget(this.rt);R.render(this.scene,c);const auto=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;const d=this.pDown.uniforms,b=this.pBlur.uniforms,f=this.pFinal.uniforms;
  d.t.value=this.rt.texture;d.px.value.set(.5/this.W,.5/this.H);d.thr.value=0;this.pass(this.pDown,this.h1);
  d.t.value=this.h1.texture;d.px.value.set(1/this.W,1/this.H);d.thr.value=1.25;this.pass(this.pDown,this.b1);
  for(let i=0;i<(G.q>1?2:1);i++){const s=1+i*1.6;b.t.value=this.b1.texture;b.d.value.set(s*4/this.W,0);this.pass(this.pBlur,this.b2);b.t.value=this.b2.texture;b.d.value.set(0,s*4/this.H);this.pass(this.pBlur,this.b1);}
  if(this.fx.dof>0||this.fx.warp>0)for(let i=0;i<(G.q>1?2:1);i++){const s=1+i*1.3;b.t.value=this.h1.texture;b.d.value.set(s*2/this.W,0);this.pass(this.pBlur,this.h2);b.t.value=this.h2.texture;b.d.value.set(0,s*2/this.H);this.pass(this.pBlur,this.h1);}
  f.t.value=this.rt.texture;f.b.value=this.b1.texture;f.h.value=this.h1.texture;f.dp.value=this.rt.depthTexture;f.cz.value.set(c.near,c.far,0,0);f.focus.value.set(focus,rad);f.dof.value=this.fx.dof;f.flash.value=this.fx.flash;f.warp.value=this.fx.warp;this.pass(this.pFinal,null);R.shadowMap.autoUpdate=auto;},
 shadowBox(p,r,dir){const s=this.sun,c=s.shadow.camera;const t=r*2/s.shadow.mapSize.x;this._z??=new V3();const x=Math.round(p.x/t)*t,z=Math.round(p.z/t)*t;s.target.position.set(x,p.y,z);s.position.set(x,p.y,z).addScaledVector(dir,r*2.2);if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.near=r*.05;c.far=r*5;c.updateProjectionMatrix();}s.shadow.normalBias=t*1.6;s.target.updateMatrixWorld();U.keyD.value.copy(dir);}
};
/* ───── 구운 층 불러오기 ───── */
const envCache={};
async function loadEnv(name){if(envCache[name])return envCache[name];await loadScript(name);const tex=name==='bld'?null:await loadTex('lm_'+name,{colorSpace:THREE.NoColorSpace,generateMipmaps:false,minFilter:THREE.LinearFilter});const {head:h,buf,base}=await unzip(name);typeof DATA[name]==='string'&&!window.SINGLE&&(DATA[name]=DATA['lm_'+name]=null);
 const g=new THREE.Group(),M=G.envMat??=toyMat({frag:envFrag}),T=G.envMatT??=toyMat({frag:envFrag+'al=.22;gl=1.;',transparent:true,side:THREE.DoubleSide,depthWrite:false,defines:{NOSH:1}});const mb=base+h.parts.mesh[0];
 for(const [tr,nv,ni,off,sc,kind,cell] of h.chunks){if(kind===1)continue;const kk=sc||1/256;const q=new Int16Array(buf,mb+off,nv*4),geo=new THREE.BufferGeometry(),f=new Float32Array(nv*3);for(let i=0;i<nv;i++){f[i*3]=q[i*4]*kk;f[i*3+1]=q[i*4+1]*kk;f[i*3+2]=q[i*4+2]*kk;}
  geo.setAttribute('position',new THREE.BufferAttribute(f,3));geo.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf,mb+off+nv*8,nv*4),4),3,0,true));geo.setAttribute('acol',new THREE.BufferAttribute(new Uint8Array(buf,mb+off+nv*12,nv*4),4,true));geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf,mb+off+nv*16+((4-(nv*16)%4)%4),ni),1));geo.computeBoundingSphere();
  const m=new THREE.Mesh(geo,tr?T:M);m.castShadow=false;m.receiveShadow=!tr;m.renderOrder=tr?5:0;g.add(m);}
 const s=h.sdf&&{...h.sdf,a:new Int16Array(buf.slice(base+h.parts.sdf[0],base+h.parts.sdf[0]+h.parts.sdf[1]))};const ht=h.hgt&&{...h.hgt,a:new Int16Array(buf.slice(base+h.parts.hgt[0],base+h.parts.hgt[0]+h.parts.hgt[1]))};
 return envCache[name]={name,g,lm:h.lm,tex,buf,mb,sdf:s,hgt:ht,f:h.f,c:h.c,moon:h.moon,head:h};}
function useLight(e){const l=e.lm;U.lmT.value=e.tex;U.lmB.value.set(l.x0,l.z0,1/(l.w*l.s),1/(l.h*l.s));U.lmY.value.set(...l.ys);U.lmM.value=l.M;U.lmP.value.set(l.s*1.1,l.s*.5);}
/* ───── 하늘 ───── */
function makeSky(){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,defines:{...(G.q<1?{DIRECT_OUT:1}:{})},uniforms:{top:{value:new THREE.Color('#0b1445')},mid:{value:new THREE.Color('#2b3b8c')},hor:{value:new THREE.Color('#c77a9a')},moon:{value:new V3(.38,.5,.8).normalize()},moonK:{value:.55},moonS:{value:.06},stars:{value:1},time:G.time},
 vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 d;uniform vec3 top,mid,hor,moon;uniform float moonK,moonS,stars,time;float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){vec3 v=normalize(d);float y=v.y;vec3 c=y>0.?mix(hor,mid,smoothstep(0.,.28,y)):hor*.8;c=mix(c,top,smoothstep(.15,.85,y));
 vec3 q=v*90.,i=floor(q);float s=h(i);vec3 o=fract(q)-.5;float tw=.6+.4*sin(time*2.+s*60.);c+=stars*step(.985,s)*smoothstep(.35,.0,length(o))*tw*smoothstep(-.02,.2,y)*1.6;
 float md=acos(clamp(dot(v,moon),-1.,1.));vec3 a=normalize(cross(moon,vec3(0.,1.,0.))),b=cross(a,moon);vec2 mu=vec2(dot(v,a),dot(v,b))/sin(moonS);float disk=smoothstep(1.,.97,length(mu));float cut=smoothstep(.93,.99,length(mu-vec2(mix(0.,2.2,moonK),mix(0.,.35,moonK))));
 float cr=n3(vec3(mu*2.5,3.))*.6+n3(vec3(mu*6.,1.))*.4;vec3 mc=mix(vec3(1.,.93,.74),vec3(.86,.75,.6),smoothstep(.45,.7,cr));c=mix(c,mc*mix(.16,1.9,cut),disk);c+=vec3(1.,.85,.6)*exp(-md*mix(9.,5.,1.-moonK))*.34*(1.-.5*moonK);
 float cl=n3(vec3(v.xz/(y+.35)*3.+time*.01,1.))*.6+n3(vec3(v.xz/(y+.35)*7.+time*.016,4.))*.4;c=mix(c,mix(hor,vec3(.75,.75,1.),.35),smoothstep(.55,.85,cl)*smoothstep(.02,.25,y)*.4);
 gl_FragColor=vec4(c,1.);${FRAG_OUT}}`}));m.frustumCulled=false;m.renderOrder=-10;m.scale.setScalar(1);return m;}
/* ───── 입자 ───── */
const Particles={N:420,list:[],k:0,
 init(scene){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');let g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'#ffffffd0');g.addColorStop(.45,'#ffffff80');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);
  x.fillStyle='#fff';x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?12:28;x.lineTo(96+Math.cos(a)*q,32+Math.sin(a)*q);}x.fill();x.fillRect(146,20,28,20);x.beginPath();x.moveTo(224,54);x.bezierCurveTo(186,30,204,4,224,22);x.bezierCurveTo(244,4,262,30,224,54);x.fill();
  const t=new THREE.CanvasTexture(c);t.flipY=false;const n=this.N,G0=this.geo=new THREE.BufferGeometry();this.P=new Float32Array(n*3);this.C=new Float32Array(n*4);this.S=new Float32Array(n*3);G0.setAttribute('position',new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));G0.setAttribute('col',new THREE.BufferAttribute(this.C,4).setUsage(THREE.DynamicDrawUsage));G0.setAttribute('s',new THREE.BufferAttribute(this.S,3).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.Points(G0,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:t},H:{value:800}},vertexShader:'attribute vec4 col;attribute vec3 s;varying vec4 c;varying vec2 k;uniform float H;void main(){c=col;k=s.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(220.,s.x*H/max(-p.z,.01));}',fragmentShader:`uniform sampler2D t;varying vec4 c;varying vec2 k;void main(){vec2 q=gl_PointCoord-.5;float a=cos(k.y),b=sin(k.y);q=mat2(a,-b,b,a)*q*1.25+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;vec4 e=texture2D(t,vec2((q.x+k.x)*.25,q.y));gl_FragColor=c*e;if(gl_FragColor.a<.01)discard;${FRAG_OUT}}`}));m.frustumCulled=false;m.renderOrder=9;this.m=m;scene.add(m);for(let i=0;i<n;i++)this.list.push({l:0});},
 add(p,v,size,life,col,type=0,g=0,al=1,grow=0){const o=this.list[this.k=(this.k+1)%this.N];o.x=p.x;o.y=p.y;o.z=p.z;o.vx=v.x;o.vy=v.y;o.vz=v.z;o.s=size;o.l=o.L=life;o.c=col;o.t=type;o.g=g;o.a=al;o.r=Math.random()*6;o.w=(Math.random()-.5)*8;o.gr=grow;},
 burst(p,n,r,col,type=0,up=1,life=.7,g=0){for(let i=0;i<n;i++){const a=Math.random()*TAU,z=Math.random()*2-1,q=Math.sqrt(1-z*z),s=r*(1.5+Math.random()*3);this.add({x:p.x+Math.cos(a)*q*r*.5,y:p.y+z*r*.4,z:p.z+Math.sin(a)*q*r*.5},{x:Math.cos(a)*q*s,y:(z*.5+up)*s,z:Math.sin(a)*q*s},r*(type?.38:.6)*(.5+Math.random()*.7),life*(.6+Math.random()*.7),Array.isArray(col[0])?col[Math.random()*col.length|0]:col,type,g*r,type?1:.45,type?0:1);}},
 update(dt){const {P,C,S,list}=this;for(let i=0;i<list.length;i++){const o=list[i];if(o.l<=0){S[i*3]=0;C[i*4+3]=0;continue;}o.l-=dt;o.vy-=o.g*dt;const d=Math.exp(-2.2*dt);o.vx*=d;o.vz*=d;if(!o.g)o.vy*=d;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.r+=o.w*dt;const k=clamp(o.l/o.L);P[i*3]=o.x;P[i*3+1]=o.y;P[i*3+2]=o.z;C[i*4]=o.c[0];C[i*4+1]=o.c[1];C[i*4+2]=o.c[2];C[i*4+3]=o.a*Math.min(1,k*2.2);S[i*3]=o.s*(1+o.gr*(1-k)*1.6);S[i*3+1]=o.t;S[i*3+2]=o.t===2?o.r:o.t?Math.sin(o.r)*.5:0;}
  for(const a of['position','col','s'])this.geo.attributes[a].needsUpdate=true;this.m.material.uniforms.H.value=Gfx.H/(2*Math.tan(Gfx.cam.fov*Math.PI/360));}};
const CONF=[[2,.5,.45],[2,1.3,.3],[.5,1.6,.7],[.4,.9,2],[1.8,.6,1.4]];

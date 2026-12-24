(()=>{"use strict";
const T=THREE,TAU=Math.PI*2,D=Math.PI/180,$=i=>document.getElementById(i),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)},damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt)),fr=(a,b)=>a+Math.random()*(b-a);
let seed=1;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0];
T.ColorManagement.enabled=false;
/* ================= 렌더러와 빛 ================= */
const cv=$("cv"),R=new T.WebGLRenderer({canvas:cv,antialias:true,stencil:true,powerPreference:"high-performance"});
R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;
const S=new T.Scene,cam=new T.PerspectiveCamera(50,1,.12,60);
let W=1,H=1,pr=1,cap=2.2e6;
function size(){W=innerWidth;H=innerHeight;pr=Math.min(devicePixelRatio||1,2.5,Math.sqrt(cap/(W*H)));R.setPixelRatio(pr);R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
addEventListener("resize",size);
const col=h=>new T.Vector3(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);
/* 0 아침 1 한낮 2 비 3 노을 4 밤 : 해 방향, 주광, 위/아래 반사, 테두리, 칠판빛, 창밖 위/아래, 교실창, 천장등, 바닥 비침, 빛줄기 */
const LOOK=[
 {l:[-.62,.66,.42],key:"#ffeac6",amb:"#c3d2d6",gnd:"#a89a7c",rim:"#fff4dc",scr:.30,sky:["#7fbcf0","#eaf6ff"],sk:1.25,room:"#eef3e6",rk:.95,pan:.95,ref:.20,sun:[34,28],sg:"#ffe2b0",sk2:.10,expo:1.12},
 {l:[-.45,.82,.34],key:"#fff6e2",amb:"#c6d6dc",gnd:"#a9a08a",rim:"#ffffff",scr:.28,sky:["#5aa8ee","#dcf0ff"],sk:1.35,room:"#f4f3e4",rk:1.,pan:1.15,ref:.20,sun:[52,-18],sg:"#fff4dc",sk2:.075,expo:1.12},
 {l:[-.1,.95,.30],key:"#fff0d0",amb:"#a9b4b4",gnd:"#8d8468",rim:"#e8f0f4",scr:.45,sky:["#6d7d8c","#aab8c2"],sk:.9,room:"#ffeebc",rk:1.1,pan:1.35,ref:.27,sun:null,sg:"#fff",sk2:0,rain:1,expo:1.1},
 {l:[-.80,.45,.40],key:"#ffc284",amb:"#c08a68",gnd:"#8a5f40",rim:"#ffd09a",scr:.7,sky:["#e9875a","#ffd792"],sk:1.25,room:"#c08862",rk:.7,pan:.5,ref:.27,sun:[21,24],sg:"#ffa45a",sk2:.17,expo:1.12},
 {l:[-.35,.85,-.40],key:"#8293cc",amb:"#6573a6",gnd:"#454462",rim:"#7f97e0",scr:2.1,sky:["#0a1230","#26376e"],sk:.8,room:"#0c1124",rk:.6,pan:.10,ref:.42,sun:null,sg:"#fff",sk2:0,expo:1.25}];
const U={uL:{value:new T.Vector3(0,1,0)},uKey:{value:new T.Vector3},uAmb:{value:new T.Vector3},uGnd:{value:new T.Vector3},uRim:{value:new T.Vector3},uScr:{value:new T.Vector3},uTime:{value:0},uMix:{value:0},uE:{value:1},uRef:{value:.2},uFlash:{value:0}};
const VC=`vec4 proj(vec3 w){return projectionMatrix*viewMatrix*vec4(w,1.);}`;
/* 모두 같은 필름 톤을 거친다 */
const TM=`uniform float uFlash;vec3 tm(vec3 c){c=max(c,0.);vec3 s=.62+(1.-exp(-(c-.62)/.38))*.38;c=mix(c,s,step(.62,c));c=sqrt(c);return mix(c,vec3(1.,.97,.9),uFlash);}`;
const LIT=`uniform vec3 uL,uKey,uAmb,uGnd,uRim,uScr;
vec3 lit(vec3 c,vec3 n,vec3 v,vec3 w,float ao,float g){
 c*=c;float d=dot(n,uL),k=clamp((d+.4)/1.4,0.,1.);k*=k;
 vec3 a=mix(uGnd*uGnd,uAmb*uAmb,n.y*.5+.5)*ao;
 vec3 o=c*(a+uKey*uKey*k*mix(.5,1.,ao)*1.05);
 vec3 b=vec3(clamp(w.x,-.8,.8),1.42,.03)-w;float q=dot(b,b);b/=sqrt(q);vec3 s=uScr*step(.0,w.z)/(1.+q*.55);
 o+=c*s*clamp(dot(n,b)*.8+.2,0.,1.)*mix(.6,1.,ao);
 float nv=clamp(dot(n,v),0.,1.),e=mix(9.,80.,g);
 float hr=step(.53,g)*step(g,.67);vec3 hv=normalize(uL+v),tg=normalize(vec3(0.,1.,.12)-n*n.y+1e-4);float th=dot(tg,hv)+.07*sin(atan(n.x,n.z)*23.)*.35-.10;float an=pow(max(0.,1.-th*th),90.)*clamp(dot(n,hv)*1.4,0.,1.);
 o+=uKey*mix(pow(clamp(dot(n,hv),0.,1.),e)*g*.6,an*.20,hr)*ao+s*(1.-hr*.7)*pow(clamp(dot(n,normalize(b+v)),0.,1.),e)*g*.9;
 float f=pow(1.-nv,3.4);o+=(uRim*uRim*(n.y*.35+.6)*.30+s*(.55+.45*dot(n,b)))*f*(.35+g*.6)*ao;
 return o;}`;
const mat=o=>{o.uniforms=Object.assign({},U,o.uniforms);return new T.ShaderMaterial(o)};
/* ================= 자료 ================= */
let BIN,HEAD;const TY={h:Int16Array,H:Uint16Array,b:Int8Array,B:Uint8Array,I:Uint32Array};
const arr=k=>{const[t,off,n]=HEAD.a[k];return new TY[t](BIN.buffer,BIN.byteOffset+off,n)},at=(k,n,norm)=>new T.BufferAttribute(arr(k),n,!!norm);
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const tex=(k,an=8)=>new Promise((ok,no)=>{const i=new Image,u=URL.createObjectURL(new Blob([raw(IMG[k])],{type:"image/webp"}));i.onload=()=>{const t=new T.Texture(i);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.min(an,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;URL.revokeObjectURL(u);ok(t)};i.onerror=no;i.src=u});
/* ================= 사람 ================= */
const BN=16;let J,PAR,BL,idx={};
const HV=`attribute vec4 nrm,col,bi,bw,mph;uniform mat4 uB[${BN}];uniform float uBuff;uniform vec4 uFace;varying vec3 vN,vV,vC,vP;varying float vA,vG;
vec3 skinned(out vec3 n){vec3 p=(position+mph.xyz*uBuff)/16000.;float f=mph.w;
 if(f>.5&&f<1.5)p.y=mix(uFace.w,p.y,uFace.x);
 else if(f>1.5&&f<2.5)p.y+=uFace.y*(.5-abs(p.x)*3.4);
 else if(f>2.5&&abs(f-uFace.z)>.5)p=vec3(0.,1.35,0.);
 mat4 m=uB[int(bi.x)]*bw.x+uB[int(bi.y)]*bw.y+uB[int(bi.z)]*bw.z+uB[int(bi.w)]*bw.w;n=normalize(mat3(m)*nrm.xyz);return(m*vec4(p,1.)).xyz;}`;
const geoSkin=(k,lod)=>{const g=new T.BufferGeometry;g.setAttribute("position",at(k+".p",3));g.setAttribute("nrm",at(k+".n",4,1));g.setAttribute("col",at(k+".c",4,1));g.setAttribute("bi",at(k+".bi",4));g.setAttribute("bw",at(k+".bw",4,1));g.setAttribute("mph",at(k+".m",4));g.setIndex(at(k+(lod?".j":".i"),1));if(lod){g.i0=1}return g};
const P0={y:0,z:0,lean:0,roll:0,hipT:0,spT:0,sp:0,chT:0,hx:0,hy:0,hz:0,tR:0,tL:0,oR:2,oL:2,kR:0,kL:0,fR:0,fL:0,sR:0,sL:0,aR:38,aL:38,eR:10,eL:10,wR:0,wL:0};
const qA=new T.Quaternion,qB=new T.Quaternion,qC=new T.Quaternion,eu=new T.Euler,v1=new T.Vector3,v2=new T.Vector3,v3=new T.Vector3,v4=new T.Vector3,v5=new T.Vector3,one=new T.Vector3(1,1,1),mA=new T.Matrix4,mB=new T.Matrix4,X_=new T.Vector3(1,0,0),Y_=new T.Vector3(0,1,0),Z_=new T.Vector3(0,0,1);
const Q=(a,b,c)=>new T.Quaternion().setFromEuler(eu.set(a*D,b*D,c*D,"YXZ")),AX=(v,a)=>new T.Quaternion().setFromAxisAngle(v,a*D);
class Char{
 constructor(sets,o={}){this.uB={value:[]};this.wm=[];for(let i=0;i<BN;i++){this.uB.value.push(new T.Matrix4);this.wm.push(new T.Matrix4)}
  this.uBuff={value:0};this.uFace={value:new T.Vector4(1,0,3,o.eye||1.39)};this.root=new T.Matrix4;this.sets={};this.p={...P0};this.sc=o.sc||1;this.x=0;this.y=0;this.z=0;this.ry=0;this.blink=fr(1,4);this.k=14;this.vis=true;this.ph=0;
  const un={uB:this.uB,uBuff:this.uBuff,uFace:this.uFace,uMir:{value:1}},vs=HV+VC+`uniform float uMir;void main(){vec3 n;vec3 w=skinned(n);vP=w;w.y*=uMir;vN=n;vV=vec3(cameraPosition.x,cameraPosition.y*uMir,cameraPosition.z)-vP;vC=col.rgb;vA=col.a;vG=nrm.w;gl_Position=proj(w);}`,fs=`varying vec3 vN,vV,vC,vP;varying float vA,vG;${TM}${LIT}void main(){gl_FragColor=vec4(tm(lit(vC,normalize(vN),normalize(vV),vP,vA,vG)),1.);}`;
  this.mM=mat({uniforms:un,vertexShader:vs,fragmentShader:fs});this.mR=mat({uniforms:{...un,uMir:{value:-1}},vertexShader:vs,fragmentShader:fs,side:T.BackSide});
  this.mS=mat({uniforms:{...un,uSh:{value:.34}},vertexShader:HV+VC+`uniform vec3 uL;varying float vH;void main(){vec3 n;vec3 w=skinned(n);vH=w.y;vec3 l=normalize(vec3(uL.x,max(uL.y,.72),uL.z*.5));w-=l*(w.y/l.y);w.y=.006;gl_Position=proj(w);}`,fragmentShader:`uniform float uSh;varying float vH;void main(){gl_FragColor=vec4(.05,.04,.08,uSh*(1.-clamp(vH*.42,0.,.92)));}`,transparent:true,depthWrite:false,stencilWrite:true,stencilRef:0,stencilFunc:T.EqualStencilFunc,stencilZPass:T.IncrementStencilOp});
  this.g=new T.Group;S.add(this.g);for(const k of sets){const a=geoSkin(k),b=new T.BufferGeometry;for(const q in a.attributes)b.setAttribute(q,a.attributes[q]);b.setIndex(at(k+".j",1));const G=new T.Group;for(const[g,m,r]of[[a,this.mM,0],[b,this.mR,-2],[b,this.mS,3]]){const q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=r;G.add(q)}this.sets[k]=G;this.g.add(G)}this.wear(sets[0]);this.fm={}}
 wear(k){this.out=k;for(const q in this.sets)this.sets[q].visible=q===k}
 show(v){this.vis=v;this.g.visible=v}
 jp(n,o){const a=J[n],b=this.uBuff.value;let x=a[0],y=a[1],z=a[2];const f=n.slice(0,-1);if(f==="armU"||f==="armL"||f==="hand"){x+=(n.endsWith("L")?1:-1)*.062*b;y+=.022*b}if(n==="head")y+=.03*b;return o.set(x,y,z)}
 set(p,x,y,z,ry){const q={},s=this.sc;
  q.hips=Q(p.lean,p.hipT,p.roll);q.spine=Q(p.sp*.5,p.spT+(p.chT-p.hipT)*.4,-p.roll*.5);q.chest=Q(p.sp*.5,(p.chT-p.hipT)*.6,-p.roll*.5);q.head=Q(p.hx-p.lean*.6-p.sp*.4,p.hy-p.chT*.8,p.hz);
  for(const[k,g]of[["R",-1],["L",1]]){const A=AX(Z_,-g*p["a"+k]),Ai=A.clone().invert();q["armU"+k]=AX(X_,-p["s"+k]).multiply(A);q["armL"+k]=Ai.multiply(AX(Y_,g*p["w"+k])).multiply(AX(X_,-p["e"+k])).multiply(A);q["hand"+k]=new T.Quaternion;q["legU"+k]=AX(Z_,g*p["o"+k]).multiply(AX(X_,-p["t"+k]-p.lean*.55));q["legL"+k]=AX(X_,p["k"+k]);q["foot"+k]=AX(X_,-p["f"+k])}
  this.root.compose(v1.set(x,y+p.y*s,z),qA.setFromAxisAngle(Y_,ry*D),v2.set(s,s,s));if(p.z)this.root.multiply(mA.makeTranslation(0,0,p.z));
  for(let i=0;i<BN;i++){const n=BL[i],pa=PAR[n];this.jp(n,v3);if(pa)v3.sub(this.jp(pa,v4));mA.compose(v3,q[n],one);this.wm[i].multiplyMatrices(pa?this.wm[idx[pa]]:this.root,mA)}}
 /* 손을 목표로 뻗는다 */
 ik(k,tg,w){if(w<.01)return;const g=k==="L"?1:-1,a=this.wm[idx["armU"+k]],b=this.wm[idx["armL"+k]],h=this.wm[idx["hand"+k]],s=this.sc,pS=new T.Vector3().setFromMatrixPosition(a),l1=.2*s,l2=.235*s,d=new T.Vector3().copy(tg).sub(pS);let L=d.length();d.normalize();L=Math.min(L,(l1+l2)*.995);
  const c=cl((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),ax=new T.Vector3(g*.5,-1,-.25).applyQuaternion(qA.setFromRotationMatrix(this.nr(this.root))),pl=ax.addScaledVector(d,-ax.dot(d)).normalize(),u=new T.Vector3().copy(d).multiplyScalar(c).addScaledVector(pl,Math.sqrt(1-c*c)),e=new T.Vector3().copy(pS).addScaledVector(u,l1),f=new T.Vector3().copy(pS).addScaledVector(d,L).sub(e).normalize();
  const cq=new T.Quaternion().setFromRotationMatrix(this.nr(this.wm[idx.chest])),r=new T.Vector3(g*.7071,-.7071,0).applyQuaternion(cq),q1=new T.Quaternion().setFromUnitVectors(r,u).multiply(cq),q2=new T.Quaternion().setFromUnitVectors(r,f).multiply(cq),f1=new T.Quaternion().setFromRotationMatrix(this.nr(a)).slerp(q1,w),f2=new T.Quaternion().setFromRotationMatrix(this.nr(b)).slerp(q2,w);
  const rel=(j1,j2)=>{this.jp(j2,v3).sub(this.jp(j1,v4));return new T.Vector3().copy(v3).multiplyScalar(s)};
  a.compose(pS,f1,v2.set(s,s,s));const pe=rel("armU"+k,"armL"+k).applyQuaternion(f1).add(pS);b.compose(pe,f2,v2.set(s,s,s));const ph=rel("armL"+k,"hand"+k).applyQuaternion(f2).add(pe);h.compose(ph,f2,v2.set(s,s,s))}
 nr(m){return mB.extractRotation(m)}
 hand(k,o){const h=this.wm[idx["hand"+k]],g=k==="L"?1:-1;return o.set((J["hand"+k][0])*0+g*.036,-.036,0).applyMatrix4(h)}
 done(){for(let i=0;i<BN;i++){this.jp(BL[i],v3);this.uB.value[i].copy(this.wm[i]).multiply(mA.makeTranslation(-v3.x,-v3.y,-v3.z))}}
 eyes(dt,lo=.08){this.blink-=dt;if(this.blink<-.13)this.blink=fr(1.4,4.5);this.uFace.value.x=this.blink<0?lo:(this.sq||1)}
 mix(p,k,dt){const a=1-Math.exp(-k*dt);for(const q in P0)this.p[q]+=(p[q]-this.p[q])*a;return this.p}
}
const RUN=[[36,22,2,-26,-30,-14,26,50],[16,38,24,12,26,92,106,66],[12,0,0,-22,-40,-22,2,12]];
const cyc=(a,p)=>{p=((p%1)+1)%1*8;const i=p|0,f=p-i,q=k=>a[(i+k+8)%8],b=q(-1),c=q(0),d=q(1),e=q(2);return .5*(2*c+(d-b)*f+(2*b-5*c+4*d-e)*f*f+(3*c-b-3*d+e)*f*f*f)};
/* 자세 모음 (각도) */
function pose(n,t,x=0){const p={...P0},s=Math.sin,A=o=>Object.assign(p,o);
 switch(n){
 case"slump":A({sp:10,hx:17+s(t*1.1)*1.5,lean:3,y:-.01+s(t*1.7)*.004,sR:4,sL:4,aR:42,aL:42,eR:12,eL:12,kR:4,kL:6,tR:2,tL:4,hz:s(t*.5)*3});break;
 case"stand":A({sp:-3,hx:-1+s(t*.9)*1.5,y:s(t*2)*.005,sR:-3,sL:-3,aR:28+s(t*2)*1.2,aL:28+s(t*2)*1.2,eR:22,eL:22,oR:7,oL:7,hy:s(t*.6)*5});break;
 case"hips":A({sp:-6,hx:-4,y:s(t*2)*.006,oR:9,oL:9,sR:-20,sL:-20,aR:6,aL:6,eR:86,eL:86,wR:-88,wL:-88,hy:s(t*.7)*6});break;
 case"guard":A({lean:12,sp:-4,y:-.075+s(t*5)*.012,tR:30,tL:30,kR:52,kL:52,fR:-20,fL:-20,oR:17,oL:17,sR:26,sL:26,aR:-6+s(t*5)*3,aL:-6+s(t*5)*3,eR:46,eL:46,hx:-2});break;
 case"push":A({lean:20,y:-.05,tR:44,kR:40,fR:-8,tL:-22,kL:18,fL:-30,sR:82,sL:82,aR:30,aL:30,eR:18,eL:18,hx:-8});break;
 case"win":{const b=Math.abs(s(t*3.4));A({y:b*.05-.02,kR:18-b*14,kL:18-b*14,tR:12-b*9,tL:12-b*9,oR:9,oL:9,sp:-8,hx:-12,sR:168,eR:24+b*16,aR:26,sL:-10,eL:98,aL:8,wL:-50});break}
 case"point":A({sp:-4,hx:-6,hy:-14,oR:8,oL:8,sR:92,aR:-8,eR:4,sL:-16,aL:6,eL:84,wL:-86,chT:-8,y:s(t*2)*.005});break;
 case"read":A({sp:8,hx:24+s(t*.8)*2,sR:46,sL:46,aR:56,aL:56,eR:78,eL:78,wR:22,wL:22,y:s(t*1.6)*.004,oR:5,oL:5});break;
 case"sit":A({y:-.50,lean:-4,sp:14,tR:88,tL:80,kR:104,kL:96,fR:-12,fL:-12,oR:14,oL:14,sR:44,sL:44,aR:52,aL:52,eR:74,eL:74,wR:20,wL:20,hx:20+s(t*.8)*2});break;
 case"shy":A({sp:-2,hx:6+s(t*1.3)*2,hy:16+s(t*.7)*5,hz:7,sR:150,aR:18,eR:118,wR:-20,sL:-10,aL:30,eL:24,oR:6,oL:4,kL:6,tL:4,y:s(t*2)*.005});break;
 case"fail":A({sp:24,lean:14,hx:28,y:-.06,tR:30,tL:26,kR:48,kL:44,sR:34,sL:34,aR:40,aL:40,eR:18,eL:18,fR:-10,fL:-10});break;
 case"oops":{const k=s(cl(x)*Math.PI);A({lean:-14*k,sp:-12*k,hx:-16*k,y:-.05*k,kR:30*k,kL:30*k,tR:14*k,tL:14*k,oR:12,oL:12,sR:140*k,sL:140*k,aR:20,aL:20,eR:96*k,eL:96*k});break}
 case"walk":{const c=Math.cos(t*TAU);p.tR=cyc(RUN[0],t)*.62;p.tL=cyc(RUN[0],t+.5)*.62;p.kR=cyc(RUN[1],t)*.55;p.kL=cyc(RUN[1],t+.5)*.55;p.fR=cyc(RUN[2],t)*.5;p.fL=cyc(RUN[2],t+.5)*.5;p.sR=-c*30;p.sL=c*30;p.eR=26;p.eL=26;p.aR=p.aL=32;p.y=.016*Math.cos((t-.42)*TAU*2);p.lean=4;p.chT=-c*8;break}
 case"sneak":{const c=Math.cos(t*TAU);p.tR=cyc(RUN[0],t)*.7+8;p.tL=cyc(RUN[0],t+.5)*.7+8;p.kR=cyc(RUN[1],t)*.7+16;p.kL=cyc(RUN[1],t+.5)*.7+16;p.sR=64+c*10;p.sL=64-c*10;p.eR=p.eL=96;p.aR=p.aL=20;p.y=-.04;p.lean=16;p.sp=10;p.hx=-12;break}
 /* 학생 */
 case"idle":A({y:Math.abs(s(t*2.6))*.012,hz:s(t*1.3)*5,hy:s(t*.8)*9,sR:-14,sL:-14,aR:20,aL:20,eR:30,eL:30,wR:-60,wL:-60,oR:3,oL:3,roll:s(t*1.3)*1.6});break;
 case"wind":{const k=sm(x);A({lean:-9*k,sp:-5*k,sR:mix(20,196,k),aR:mix(30,16,k),eR:mix(40,58,k),sL:mix(0,74,k),aL:24,eL:22,chT:-20*k,hy:8*k,tR:-14*k,tL:14*k,kR:16*k,y:-.02*k,hx:-6});break}
 case"throw":{const k=sm(x);A({lean:mix(-9,17,k),sR:mix(196,54,k),aR:mix(16,30,k),eR:mix(58,8,k),sL:mix(74,-26,k),aL:26,eL:26,chT:mix(-20,22,k),tR:mix(-14,18,k),tL:mix(14,-14,k),kL:14*k,hx:-4,y:-.015});break}
 case"laugh":A({sp:9+s(t*13)*2,lean:4,hx:7+s(t*13)*3,hz:6,sR:78,aR:-14,eR:126,wR:34,sL:18,aL:8,eL:82,wL:44,y:-.012+Math.abs(s(t*13))*.008,kR:6,kL:6,tR:4,tL:4});break;
 case"yay":{const b=Math.abs(s(t*5.2));A({y:b*.13,sR:172,sL:172,aR:24+s(t*10)*6,aL:24-s(t*10)*6,eR:14,eL:14,hx:-10,kR:26*(1-b),kL:26*(1-b),tR:16*(1-b),tL:16*(1-b)});break}
 case"aww":A({sp:12,hx:20,hz:s(t*2)*4,sR:142,sL:142,aR:26,aL:26,eR:112,eL:112,wR:-10,wL:-10,y:-.02,kR:8,kL:8,tR:5,tL:5});break;
 case"pole":A({lean:8,sR:62,sL:78,aR:26,aL:20,eR:62,eL:34,tR:-12,tL:16,kL:14,y:-.02+s(t*8)*.004,hx:-6});break;
 case"hold":A({sR:66+s(t*2)*3,sL:66+s(t*2)*3,aR:50,aL:50,eR:84,eL:84,wR:30,wL:30,hx:4+s(t*1.4)*3,hz:s(t*.9)*4,y:s(t*2)*.005,oR:3,oL:3});break;
 case"wave":A({sR:166,aR:22+s(t*9)*16,eR:22,sL:-6,aL:24,eL:22,hz:5,hx:-4,y:Math.abs(s(t*4))*.015});break;
 case"look":A({sp:-3,hx:-10+s(t*.7)*2,hz:s(t*.5)*5,sR:-8,sL:-8,aR:26,aL:26,eR:18,eL:18,y:s(t*1.8)*.004,oR:3,oL:3});break;
 }return p}

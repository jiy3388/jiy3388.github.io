(()=>{"use strict";
const T=THREE,TAU=Math.PI*2,$=i=>document.getElementById(i),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)},damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
let seed=1;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0],fr=(a,b)=>a+Math.random()*(b-a);
T.ColorManagement.enabled=false;

/* ================= 이야기와 단계 ================= */
const CHAP=[
 {id:"alley",name:"새벽 골목",boss:"새벽/감성",words:["포근해","힐링","꿀잠","수면잠옷"],len:400,
  intro:["새벽 다섯 시.","오늘도 새벽 감성에 젖어 있었다."],outro:["이불을 걷어찼다.","그게 시작이었다."],
  gates:[["벌떡 일어난다","감성 글귀 쓴다"],["찬물 세수","꿀팩 붙인다"],["커튼을 연다","무드등 켠다"]]},
 {id:"market",name:"시장 골목",boss:"딸기/라떼",words:["디저트","마카롱","케이크","브런치"],len:430,
  intro:["뭐 먹을래?","늘 디저트부터 골랐다."],outro:["국밥 하나요.","곱빼기로."],
  gates:[["국밥 곱빼기","딸기 라떼"],["바로 먹는다","사진부터 찍는다"],["크게 주문한다","속으로 주문"]]},
 {id:"bridge",name:"비 오는 다리",boss:"감수성/폭발",words:["눈물","센치해","발라드","촉촉"],len:460,
  intro:["비가 왔다.","빗소리에 괜히 눈물이 났다."],outro:["다 젖고 나니","더 젖을 게 없었다."],
  gates:[["그냥 맞는다","창밖을 본다"],["한 바퀴 더","발라드 튼다"],["앞만 본다","신발 걱정"]]},
 {id:"mount",name:"산꼭대기",boss:"셀카/타임",words:["셀카","필터","하트","인생샷"],len:500,
  intro:["산에 오면 셀카부터 찍었다.","오늘은 휴대폰을 두고 왔다."],outro:["정상에서 소리를 질렀다.","목이 쉬었다. 좋았다."],
  gates:[["지금 간다","셀카 찍는다"],["한 발 더","필터 고른다"],["끝까지 간다","각도 잡는다"]]},
 {id:"school",name:"다시 운동장",boss:"내 안의/에겐",words:["부끄","소심해","콩닥콩닥","삐짐"],len:540,
  intro:["다시, 투표 날.","마지막 상대는 내 안의 에겐이었다."],outro:[],
  gates:[["손을 든다","눈을 피한다"],["크게 말한다","웅얼거린다"],["내 이름을 쓴다","남 이름을 쓴다"]]}];
/* 하늘 위/중간/지평선, 안개, 주광 방향/색, 하늘빛, 바닥빛, 테두리빛 */
const LOOK={
 alley:{sky:["#0d1a3f","#2c4a86","#f0a48a"],fog:"#54618f",sun:[-.3,.12,-1],sg:"#ffb48a",l:[.45,.8,.55],key:"#ffd2a0",amb:"#6f86c4",gnd:"#3d3a52",rim:"#8fb4ff",star:1,far:["#33406f","#46527f"],kind:0,fl:"#ffd58a",mir:0},
 market:{sky:["#3f8fe0","#8cc6f4","#ffe6bf"],fog:"#dfe0d6",sun:[.6,.5,-1],sg:"#fff2cf",l:[.55,.85,-.1],key:"#fff0d2",amb:"#b9c8e2",gnd:"#a58d72",rim:"#fff3d6",star:0,far:["#a9c0d6","#c3d0da"],kind:0,mir:0},
 bridge:{sky:["#4d6472","#7c97a5","#b9c9cd"],fog:"#9fb3ba",sun:[0,.3,-1],sg:"#d9e6e8",l:[.2,.95,.3],key:"#dbe8ee",amb:"#8fa8b4",gnd:"#4d5d66",rim:"#e2f3ff",star:0,far:["#7f97a3","#93a9b2"],kind:0,mir:1,rain:1},
 mount:{sky:["#4d4a94","#e08a86","#ffd08a"],fog:"#eeb08d",sun:[-.25,.1,-1],sg:"#ffe2a0",l:[-.35,.6,-.75],key:"#ffc890",amb:"#a08bc0",gnd:"#9a6a4c",rim:"#ffdf9c",star:0,far:["#a9718f","#c98a8f"],kind:1,mir:0},
 school:{sky:["#0b0f33","#262f74","#a0489a"],fog:"#4a3c78",sun:[0,.05,-1],sg:"#ff7ac0",l:[.35,.9,.35],key:"#fff0e4",amb:"#7480d0",gnd:"#7a3a46",rim:"#ff9ae0",star:1,far:["#252a62","#393878"],kind:0,fl:"#ffd58a",mir:.55}};
const col=h=>new T.Vector3(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);

/* ================= 렌더러 ================= */
const cv=$("cv"),R=new T.WebGLRenderer({canvas:cv,antialias:true,stencil:true,powerPreference:"high-performance"});
R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;R.autoClear=true;
const S=new T.Scene,cam=new T.PerspectiveCamera(56,1,.15,190);S.matrixWorldAutoUpdate=true;
let W=1,H=1,pr=1,cap=1.9e6;
function size(){W=innerWidth;H=innerHeight;pr=Math.min(devicePixelRatio||1,2.2,Math.sqrt(cap/(W*H)));R.setPixelRatio(pr);R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
addEventListener("resize",size);
/* 모든 재질이 함께 쓰는 값 */
const U={uBend:{value:new T.Vector2(0,.0011)},uFog:{value:new T.Vector3},uFogR:{value:new T.Vector2(26,84)},uL:{value:new T.Vector3(0,1,0)},uKey:{value:new T.Vector3},uAmb:{value:new T.Vector3},uGnd:{value:new T.Vector3},uRim:{value:new T.Vector3},uTime:{value:0},uFlash:{value:0},uLi:{value:1.1}};
const VC=`uniform vec2 uBend;varying float vD;
vec4 proj(vec3 w){vec4 v=viewMatrix*vec4(w,1.);float d=max(0.,-v.z-5.);v.y-=d*d*uBend.y;v.x+=d*d*uBend.x;vD=-v.z;return projectionMatrix*v;}`;
const FC=`uniform vec3 uFog;uniform vec2 uFogR;varying float vD;
vec3 fog(vec3 c){float f=clamp((vD-uFogR.x)/(uFogR.y-uFogR.x),0.,1.);return mix(c,uFog,f*f*(3.-2.*f));}`;
const LIT=`uniform vec3 uL,uKey,uAmb,uGnd,uRim;uniform float uFlash,uLi;
vec3 lit(vec3 c,vec3 n,vec3 v,float ao,float g){
 c*=c;float d=dot(n,uL),w=clamp((d+.35)/1.35,0.,1.);w*=w;
 vec3 a=mix(uGnd*uGnd,uAmb*uAmb,n.y*.5+.5)*ao*1.05;
 vec3 k=uKey*uKey*w*mix(.55,1.,ao)*1.05;
 vec3 o=c*(a+k)*uLi;
 vec3 h=normalize(uL+v);float nv=clamp(dot(n,v),0.,1.);
 o+=uKey*pow(clamp(dot(n,h),0.,1.),mix(10.,70.,g))*g*.55*ao;
 o+=uRim*uRim*pow(1.-nv,3.2)*(.28+.4*g)*(n.y*.35+.65)*ao;
 o=mix(o,vec3(1.,.8,.5),uFlash);
 o=mix(o,1.-exp(-(o-.6)/.4)*.4,step(.6,o));
 return sqrt(max(o,0.));}`;
const mat=(o)=>{o.uniforms=Object.assign({},U,o.uniforms);return new T.ShaderMaterial(o)};

/* ================= 자료 풀기 ================= */
let BIN,HEAD;const TY={h:Int16Array,H:Uint16Array,b:Int8Array,B:Uint8Array,I:Uint32Array};
const arr=k=>{const[t,off,n]=HEAD.a[k];return new TY[t](BIN.buffer,BIN.byteOffset+off,n)};
const has=k=>k in HEAD.a;
const at=(k,n,norm)=>new T.BufferAttribute(arr(k),n,!!norm);
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const tex=(b,wrapY)=>new Promise((ok,no)=>{const i=new Image,u=URL.createObjectURL(new Blob([b],{type:"image/webp"}));i.onload=()=>{const t=new T.Texture(i);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;URL.revokeObjectURL(u);ok(t)};i.onerror=no;i.src=u});

/* ================= 주인공 ================= */
const BN=16,bones=[];let J,PAR,BL,idx={};
const uB={value:[]},uBuff={value:0},uFace={value:new T.Vector2(1,0)};
const HV=`attribute vec4 nrm,col,bi,bw,mph;uniform mat4 uB[${BN}];uniform float uBuff;uniform vec2 uFace;varying vec3 vN,vV,vC;varying float vA,vG;
vec3 skinned(out vec3 n){vec3 p=(position+mph.xyz*uBuff)/16000.;
 if(mph.w>.5&&mph.w<1.5)p.y=mix(1.39+.03*uBuff,p.y,uFace.x);
 if(mph.w>1.5)p.y+=uFace.y*(.5-abs(p.x)*3.4);
 mat4 m=uB[int(bi.x)]*bw.x+uB[int(bi.y)]*bw.y+uB[int(bi.z)]*bw.z+uB[int(bi.w)]*bw.w;n=normalize(mat3(m)*nrm.xyz);return(m*vec4(p,1.)).xyz;}`;
let heroM,mirM,shM,hero={set:{},face:{},root:new T.Matrix4};
function geoSkin(k){const g=new T.BufferGeometry;g.setAttribute("position",at(k+".p",3));g.setAttribute("nrm",at(k+".n",4,1));g.setAttribute("col",at(k+".c",4,1));g.setAttribute("bi",at(k+".bi",4));g.setAttribute("bw",at(k+".bw",4,1));g.setAttribute("mph",at(k+".m",4));g.setIndex(at(k+".i",1));return g}
function buildHero(){
 J=HEAD.rig.J;PAR=HEAD.rig.PAR;BL=HEAD.rig.B;BL.forEach((n,i)=>{idx[n]=i;uB.value.push(new T.Matrix4)});
 const un={uB,uBuff,uFace,uMir:{value:1}};
 const vs=HV+VC+`uniform float uMir;void main(){vec3 n;vec3 w=skinned(n);w.y*=uMir;n.y*=uMir;vN=n;vV=cameraPosition-w;vC=col.rgb;vA=col.a;vG=nrm.w;gl_Position=proj(w);}`,fs=`varying vec3 vN,vV,vC;varying float vA,vG;`+LIT+FC+`void main(){vec3 n=normalize(vN);vec3 c=lit(vC,n,normalize(vV),vA,vG);gl_FragColor=vec4(fog(c),1.);}`;
 heroM=mat({uniforms:un,vertexShader:vs,fragmentShader:fs});
 mirM=mat({uniforms:{...un,uMir:{value:-1}},vertexShader:vs,fragmentShader:fs,side:T.BackSide});
 shM=mat({uniforms:{...un,uSh:{value:.42}},vertexShader:HV+VC+`uniform vec3 uL;varying float vH;void main(){vec3 n;vec3 w=skinned(n);vH=w.y;vec3 l=normalize(vec3(uL.x,max(uL.y,.62),uL.z));w-=l*(w.y/l.y);w.y=.022;gl_Position=proj(w);}`,fragmentShader:`uniform float uSh;varying float vH;void main(){gl_FragColor=vec4(.03,.03,.09,uSh*(1.-clamp(vH*.28,0.,.6)));}`,transparent:true,depthWrite:false,stencilWrite:true,stencilRef:0,stencilFunc:T.EqualStencilFunc,stencilZPass:T.IncrementStencilOp});
 for(const k of"ABC"){const g=geoSkin(k),o={g:new T.Group};for(const[m,r]of[[heroM,0],[mirM,-2],[shM,3]]){const q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=r;o.g.add(q)}o.mir=o.g.children[1];S.add(o.g);hero.set[k]=o}
 for(const k of["eyes","brow","calm","smile","grit","shout"]){const q=new T.Mesh(geoSkin("f_"+k),heroM);q.frustumCulled=false;S.add(q);hero.face[k]=q}
}
function outfit(k){hero.out=k;for(const q in hero.set){hero.set[q].g.visible=q===k;hero.set[q].mir.visible=!!look.mir}}
function face(k){hero.fc=k;for(const q of["calm","smile","grit","shout"])hero.face[q].visible=q===k}
/* 자세: 각도(도)로 적고 섞는다. *R/*L 은 오른쪽/왼쪽 */
const P0={y:0,z:0,lean:0,roll:0,hipT:0,sp:0,spT:0,chT:0,hx:0,hy:0,hz:0,tR:0,tL:0,oR:2,oL:2,kR:0,kL:0,fR:0,fL:0,sR:0,sL:0,aR:38,aL:38,eR:10,eL:10,wR:0,wL:0};
const RUN=[[36,22,2,-26,-30,-14,26,50],[16,38,24,12,26,92,106,66],[12,0,0,-22,-40,-22,2,12]];
const cyc=(a,p)=>{p=((p%1)+1)%1*8;const i=p|0,f=p-i,q=k=>a[(i+k+8)%8],b=q(-1),c=q(0),d=q(1),e=q(2);return .5*(2*c+(d-b)*f+(2*b-5*c+4*d-e)*f*f+(3*c-b-3*d+e)*f*f*f)};
function pose(n,t,x=0){
 const p={...P0},s=Math.sin;
 switch(n){
 case"slump":Object.assign(p,{sp:10,chT:0,hx:17+s(t*1.1)*1.5,lean:3,y:-.01+s(t*1.7)*.004,sR:4+s(t*1.7)*1.5,sL:4+s(t*1.7)*1.5,aR:42,aL:42,eR:12,eL:12,kR:4,kL:6,tR:2,tL:4,hz:s(t*.5)*3});break;
 case"stand":Object.assign(p,{sp:-3,hx:-1+s(t*.9)*1.5,y:s(t*2)*.005,sR:-3,sL:-3,aR:28+s(t*2)*1.2,aL:28+s(t*2)*1.2,eR:22,eL:22,oR:7,oL:7,hy:s(t*.6)*5});break;
 case"hips":Object.assign(p,{sp:-6,hx:-4,y:s(t*2)*.006,oR:9,oL:9,sR:-20,sL:-20,aR:mix(6,2,uBuff.value),aL:mix(6,2,uBuff.value),eR:86,eL:86,wR:-88,wL:-88,hy:s(t*.7)*6});break;
 case"ready":Object.assign(p,{lean:9,y:-.045+s(t*4)*.008,tR:26,kR:42,fR:-14,tL:-12,kL:30,fL:-10,oR:5,oL:5,hipT:-24,chT:-10,hy:26,hx:4,sR:58,eR:112,aR:26,sL:66,eL:104,aL:24});break;
 case"punch":{const a=sm(x/.18),b=sm((x-.3)/.35),k=a*(1-b);Object.assign(p,{lean:mix(9,24,k),y:mix(-.045,-.09,k),z:k*.35,tR:mix(26,-22,k),kR:mix(42,20,k),fR:mix(-14,-28,k),tL:mix(-12,48,k),kL:mix(30,58,k),oR:5,oL:5,hipT:mix(-24,34,k),chT:mix(-10,30,k),hy:mix(26,-50,k),sR:mix(40,92,k),eR:mix(118,4,k),aR:mix(26,34,k),sL:mix(66,18,k),eL:mix(104,112,k),aL:24});break}
 case"win":{const b=Math.abs(s(t*3.4));Object.assign(p,{y:b*.05-.02,kR:18-b*14,kL:18-b*14,tR:12-b*9,tL:12-b*9,oR:9,oL:9,sp:-8,hx:-12,sR:168,eR:24+b*16,aR:26,sL:-10,eL:98,aL:8,wL:-50});break}
 case"cry":Object.assign(p,{sp:26,lean:14,hx:26,y:-.07,tR:30,tL:26,kR:48,kL:44,sR:34,sL:34,aR:40,aL:40,eR:18,eL:18,wR:-10,wL:-10,fR:-10,fL:-10});break;
 case"hit":{const k=s(cl(x)*Math.PI);Object.assign(p,{lean:-20*k,sp:-14*k,hx:-18*k,y:-.05*k,tR:30*k,tL:-10,kR:30,kL:40*k,sR:60*k,sL:66*k,aR:10,aL:6,eR:30,eL:34,roll:8*k});break}
 case"stamp":Object.assign(p,{lean:8,hx:16,sp:6,sR:64,eR:52,aR:40,sL:0,aL:36,eL:14,wR:-20});break;
 case"run":{const e=x,q=t;const A=1+e*.12;p.tR=cyc(RUN[0],q)*A;p.tL=cyc(RUN[0],q+.5)*A;p.kR=cyc(RUN[1],q);p.kL=cyc(RUN[1],q+.5);p.fR=cyc(RUN[2],q);p.fL=cyc(RUN[2],q+.5);const c=Math.cos(q*TAU);
  p.sR=-c*44*A+6;p.sL=c*44*A+6;p.eR=92-c*14;p.eL=92+c*14;p.aR=mix(34,24,uBuff.value);p.aL=p.aR;p.wR=-10-Math.max(0,-c)*14;p.wL=-10-Math.max(0,c)*14;p.y=.03*Math.cos((q-.42)*TAU*2)+.012;p.lean=13+e*7;p.hipT=c*8;p.chT=-c*15;p.hy=c*6;p.hx=-9-e*3;p.roll=s(q*TAU)*2}}
 return p}
const PA={};let curP={...P0};
const qA=new T.Quaternion,qB=new T.Quaternion,qC=new T.Quaternion,eu=new T.Euler,v1=new T.Vector3,v2=new T.Vector3,one=new T.Vector3(1,1,1),mA=new T.Matrix4,mB=new T.Matrix4;
const wm=[],D=Math.PI/180;for(let i=0;i<BN;i++)wm.push(new T.Matrix4);
const jp=(n)=>{const a=J[n],b=uBuff.value;let x=a[0],y=a[1],z=a[2];const f=n.slice(0,-1);if(f==="armU"||f==="armL"||f==="hand"){x+=(n.endsWith("L")?1:-1)*.062*b;y+=.022*b}if(n==="head")y+=.03*b;return v1.set(x,y,z).clone()};
function setPose(p,x,y,z,ry,sc=1){
 const Q=(a,b,c)=>new T.Quaternion().setFromEuler(eu.set(a*D,b*D,c*D,"YXZ")),X=a=>new T.Quaternion().setFromAxisAngle(v2.set(1,0,0),a*D),Zr=a=>new T.Quaternion().setFromAxisAngle(v2.set(0,0,1),a*D),Yr=a=>new T.Quaternion().setFromAxisAngle(v2.set(0,1,0),a*D),q={};
 q.hips=Q(p.lean,p.hipT,p.roll);q.spine=Q(p.sp*.5,p.spT+(p.chT-p.hipT)*.4,-p.roll*.5);q.chest=Q(p.sp*.5,(p.chT-p.hipT)*.6,-p.roll*.5);q.head=Q(p.hx-p.lean*.6-p.sp*.4,p.hy-p.chT*.8,p.hz);
 for(const[k,s]of[["R",-1],["L",1]]){
  const A=Zr(-s*p["a"+k]),Ai=A.clone().invert();q["armU"+k]=X(-p["s"+k]).multiply(A);q["armL"+k]=Ai.multiply(Yr(s*p["w"+k])).multiply(X(-p["e"+k])).multiply(A);q["hand"+k]=new T.Quaternion;
  q["legU"+k]=Zr(s*p["o"+k]).multiply(X(-p["t"+k]-p.lean*.55));q["legL"+k]=X(p["k"+k]);q["foot"+k]=X(-p["f"+k])}
 hero.root.compose(new T.Vector3(x,y+p.y*sc,z),Yr(ry),new T.Vector3(sc,sc,sc));if(p.z)hero.root.multiply(mA.makeTranslation(0,0,p.z));
 for(let i=0;i<BN;i++){const n=BL[i],pa=PAR[n],jn=jp(n);if(pa)jn.sub(jp(pa));mA.compose(jn,q[n],one);wm[i].multiplyMatrices(pa?wm[idx[pa]]:hero.root,mA);const j=jp(n);uB.value[i].copy(wm[i]).multiply(mB.makeTranslation(-j.x,-j.y,-j.z))}
}
const lerpP=(a,b,t)=>{const o={};for(const k in P0)o[k]=mix(a[k],b[k],t);return o};

/* ================= 무대 ================= */
let look=LOOK.alley,chunks=[],envCache={},sky,far;
const EV=(sk)=>`${sk?"attribute vec4 col;varying vec3 vC;":"varying vec2 vU;"}${VC}void main(){vec4 w=modelMatrix*vec4(position/500.,1.);${sk?"vC=col.rgb;":"vU=vec2(uv.x,1.-uv.y);"}gl_Position=proj(w.xyz);}`;
async function loadEnv(id){
 if(envCache[id])return envCache[id];const o=envCache[id]={v:[]};
 for(const v of[0,1]){const k=id+v,q={};
  for(const g of["road","rest","flat"]){const b=new T.BufferGeometry;b.setAttribute("position",at(k+g+".p",3));if(g==="flat")b.setAttribute("col",at(k+g+".a",4,1));else b.setAttribute("uv",new T.BufferAttribute(new Uint16Array(arr(k+g+".a").buffer,arr(k+g+".a").byteOffset,arr(k+g+".a").length),2,true));b.setIndex(at(k+g+".t",1));b.computeBoundingSphere();b.boundingSphere.center.set(0,2,-20);b.boundingSphere.radius=34;b.scl=1;q[g]=b}
  const[tr,te]=await Promise.all([tex(raw(IMG[k+"road"])),tex(raw(IMG[k+"rest"]))]);q.tr=tr;q.te=te;o.v.push(q)}
 const L=LOOK[id],F=(t,a)=>`uniform sampler2D map;uniform float uWet;varying vec2 vU;${FC}void main(){vec3 c=texture2D(map,vU).rgb;gl_FragColor=vec4(fog(c),${a});}`;
 for(const q of o.v){const wet=L.mir>0;
  q.mRoad=mat({uniforms:{map:{value:q.tr},uWet:{value:L.mir}},vertexShader:EV(0),fragmentShader:F(0,wet?"mix(1.,mix(.80,.42,clamp((vD-4.)/40.,0.,1.)),uWet)":"1."),transparent:wet,depthWrite:true});
  q.mRest=mat({uniforms:{map:{value:q.te},uWet:{value:0}},vertexShader:EV(0),fragmentShader:F(0,"1.")});
  q.mFlat=mat({vertexShader:EV(1),fragmentShader:`varying vec3 vC;${FC}void main(){gl_FragColor=vec4(fog(vC),1.);}`,side:T.DoubleSide});
  if(wet){q.rRest=mat({uniforms:{map:{value:q.te},uWet:{value:0}},vertexShader:EV(0),fragmentShader:F(0,"1."),side:T.BackSide});q.rFlat=q.mFlat}}
 return o}
function freeEnv(id){const o=envCache[id];if(!o)return;for(const q of o.v){q.tr.dispose();q.te.dispose();for(const g of["road","rest","flat"])q[g].dispose();for(const m of["mRoad","mRest","mFlat","rRest"])q[m]&&q[m].dispose()}delete envCache[id]}
async function setEnv(id){
 const e=await loadEnv(id);for(const c of chunks)S.remove(c.g);chunks=[];for(const k of Object.keys(envCache))if(k!==id)freeEnv(k);look=LOOK[id];
 for(let i=0;i<4;i++){const q=e.v[i%2],g=new T.Group,ad=(geo,m,r,sy)=>{const x=new T.Mesh(geo,m);x.renderOrder=r;if(sy)x.scale.y=-1;g.add(x)};ad(q.road,q.mRoad,look.mir?1:-1);ad(q.rest,q.mRest,0);ad(q.flat,q.mFlat,0);if(look.mir){ad(q.rest,q.rRest,-3,1);ad(q.flat,q.rFlat,-3,1)}S.add(g);chunks.push({g,i:i-1});g.position.z=-(i-1)*40}
 U.uFog.value.copy(col(look.fog));U.uL.value.set(...look.l).normalize();U.uKey.value.copy(col(look.key));U.uAmb.value.copy(col(look.amb));U.uGnd.value.copy(col(look.gnd));U.uRim.value.copy(col(look.rim));
 const u=sky.material.uniforms;look.sky.forEach((c,i)=>u["c"+i].value.copy(col(c)));u.uSun.value.set(...look.sun).normalize();u.uSg.value.copy(col(look.sg));u.uStar.value=look.star;buildFar();if(hero.out)outfit(hero.out);
}
function moveChunks(z){const n=Math.floor(-z/40);for(const c of chunks){while(c.i<n-1)c.i+=4;while(c.i>n+2)c.i-=4;c.g.position.z=-c.i*40}}
function buildSky(){
 const g=new T.BufferGeometry,v=[],f=[],n=20,m=12;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=i/n*TAU,b=mix(-.45,Math.PI/2,j/m);v.push(Math.cos(a)*Math.cos(b)*150,Math.sin(b)*150,Math.sin(a)*Math.cos(b)*150)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;f.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
 g.setAttribute("position",new T.BufferAttribute(new Float32Array(v),3));g.setIndex(f);
 sky=new T.Mesh(g,mat({uniforms:{c0:{value:new T.Vector3},c1:{value:new T.Vector3},c2:{value:new T.Vector3},uSun:{value:new T.Vector3},uSg:{value:new T.Vector3},uStar:{value:0}},side:T.DoubleSide,depthWrite:false,depthTest:false,
  vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
  fragmentShader:`uniform vec3 c0,c1,c2,uSun,uSg,uFog;uniform float uStar,uTime;varying vec3 vP;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){vec3 d=normalize(vP);float y=d.y;vec3 c=mix(c2,c1,smoothstep(.02,.24,y));c=mix(c,c0,smoothstep(.18,.75,y));c=mix(uFog,c,smoothstep(-.1,.05,y));
 float s=max(dot(d,uSun),0.);c+=uSg*(pow(s,9.)*.28+pow(s,90.)*.4+smoothstep(.9988,.9993,s)*.5*(1.-uStar));
 if(uStar>.5&&y>.12){vec2 q=vec2(atan(d.x,-d.z)*26.,y*44.),i=floor(q);float r=h(i);vec2 o=fract(q)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.7;c+=step(.86,r)*smoothstep(.09,.0,length(o))*smoothstep(.12,.4,y)*(.6+.4*sin(uTime*2.+r*90.));}
 gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-10;S.add(sky)}
function buildFar(){   // 먼 실루엣
 if(far){S.remove(far);far.geometry.dispose()}const sv=seed;seed=77;const v=[],c=[],f=[];
 const quad=(a0,a1,r,h0,h1,cc,lo=-14)=>{const b=v.length/3;for(const[a,y]of[[a0,lo],[a1,lo],[a1,h1],[a0,h0]]){v.push(Math.sin(a)*r,y,-Math.cos(a)*r);const k=cl((y+6)/16);c.push(...[0,1,2].map(i=>mix(fg[i],cc[i],k)))}f.push(b,b+1,b+2,b,b+2,b+3)};
 const fg=col(look.fog).toArray();look.far.forEach((h,l)=>{const cc=col(h).toArray(),r=142-(1-l)*0-l*8;if(look.kind){const n=70;const hh=i=>6+l*-2.5+9*Math.abs(Math.sin(i*.19+l*2))*(.6+.4*Math.sin(i*.07+l))+2.2*Math.sin(i*.9+l)+1.2*Math.sin(i*2.3);for(let i=0;i<n;i++)quad(-1.7+3.4*i/n,-1.7+3.4*(i+1)/n,r,hh(i),hh(i+1),cc)}
  else{let a=-1.7;while(a<1.7){const w=rr(.03,.075),y=rr(4,11)*(l?.75:1.15)*(Math.abs(a)<.1?.8:1);quad(a,a+w,r,y,y,cc);if(rnd()<.3)quad(a+w*.4,a+w*.46,r,y+rr(1,3),y+2,cc);if(look.fl)for(let q=0;q<5;q++)if(rnd()<.6){const x=a+rr(.1,.8)*w,z=rr(.5,y-.6);quad(x,x+.003,r-.6,z+.5,z+.5,col(look.fl).toArray(),z)}a+=w+rr(0,.02)}}});
 const g=new T.BufferGeometry;g.setAttribute("position",new T.BufferAttribute(new Float32Array(v),3));g.setAttribute("col",new T.BufferAttribute(new Float32Array(c),3));g.setIndex(f);
 far=new T.Mesh(g,mat({side:T.DoubleSide,depthWrite:false,depthTest:false,vertexShader:`attribute vec3 col;varying vec3 vC;uniform vec2 uBend;void main(){vC=col;vec3 p=position;p.x+=uBend.x*2600.;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);}`,fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`}));far.frustumCulled=false;far.renderOrder=-9;S.add(far);seed=sv}

/* ================= 글자, 불씨 ================= */
const uTint={value:new T.Vector4(1,1,1,0)};let mShard,mWeak,mHard,mDead,mBoss,emberI,wordGeo={},pieceGeo={};
const HMAX=70;
function buildThings(){
 const V=`attribute vec4 nrm,col;uniform float uS;varying vec3 vN,vV,vC;varying float vA,vG;${VC}void main(){vec4 w=modelMatrix*vec4(position/uS,1.);vN=mat3(modelMatrix)*nrm.xyz;vV=cameraPosition-w.xyz;vC=col.rgb;vA=col.a;vG=nrm.w;gl_Position=proj(w.xyz);}`,
 F=`uniform vec4 uTint;uniform float uEdge;uniform float uTime;varying vec3 vN,vV,vC;varying float vA,vG;${LIT}${FC}void main(){vec3 n=normalize(vN);vec3 c;if(vG>.9)c=vC*(1.05+.1*sin(uTime*9.));else c=lit(vC*uTint.rgb,n,normalize(vV),vA,vG);if(uEdge>.5){float fr=smoothstep(.3,.75,n.z);c=mix(c*vec3(.34,.28,.38),mix(c,uTint.rgb,.45)*1.03,fr);}c+=uTint.rgb*uTint.a*(.75+.25*sin(uTime*5.));gl_FragColor=vec4(fog(c),1.);}`;
 const M=(r,g,b,a,e=0)=>mat({uniforms:{uEdge:{value:e},uTint:{value:new T.Vector4(r,g,b,a)},uS:{value:8000}},vertexShader:V,fragmentShader:F,side:T.DoubleSide});
 mWeak=M(1,1,1,0,1);mShard=M(1,1,1,0);mHard=M(1,.24,.24,.05,1);mBoss=M(.93,.94,1,0,1);mDead=M(.55,.55,.62,0);
 const L=HEAD.letters;for(const c in L){pieceGeo[c]=[];for(let i=0;i<L[c].n;i++){const k="L"+c+i,g=new T.BufferGeometry;g.setAttribute("position",at(k+".p",3));g.setAttribute("nrm",at(k+".n",4,1));g.setAttribute("col",at(k+".c",4,1));g.setIndex(at(k+".i",1));g.boundingSphere=null;pieceGeo[c].push(g)}}
 for(const w of HEAD.words){const it=[];let x=0;for(const c of w){if(c===" "){x+=.34;continue}it.push([c,x+L[c].w/2]);x+=L[c].w+.07}x-=.07;const P=[],N=[],C=[],I=[];for(const[c,ox]of it)for(const g of pieceGeo[c]){const p=g.attributes.position.array,n=g.attributes.nrm.array,cc=g.attributes.col.array,b=P.length/3;for(let i=0;i<p.length;i+=3)P.push(p[i]+(ox-x/2)*8000,p[i+1],p[i+2]);for(const q of n)N.push(q);for(const q of cc)C.push(q);for(const q of g.index.array)I.push(q+b)}
  const g=new T.BufferGeometry;g.setAttribute("position",new T.BufferAttribute(new Float32Array(P),3));g.setAttribute("nrm",new T.BufferAttribute(new Int8Array(N),4,true));g.setAttribute("col",new T.BufferAttribute(new Uint8Array(C),4,true));g.setIndex(I);g.computeBoundingSphere();g.boundingSphere.radius=6;g.boundingSphere.center.set(0,.5,0);wordGeo[w]={g,w:x,it:it.map(([c,o])=>[c,o-x/2])}}
 const g=new T.InstancedBufferGeometry;g.setAttribute("position",at("ember.p",3));g.setAttribute("nrm",at("ember.n",4,1));g.setAttribute("col",at("ember.c",4,1));g.setIndex(at("ember.i",1));g.setAttribute("ip",new T.InstancedBufferAttribute(new Float32Array(HMAX*4),4).setUsage(T.DynamicDrawUsage));g.instanceCount=0;
 emberI=new T.Mesh(g,mat({vertexShader:`attribute vec4 nrm,col,ip;varying vec3 vN,vV,vC;uniform float uTime;${VC}void main(){float a=uTime*3.+ip.w,c=cos(a),s=sin(a);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 w=m*(position/16000.*1.15)+ip.xyz;w.y+=sin(uTime*3.+ip.w)*.06;vN=m*nrm.xyz;vV=cameraPosition-w;vC=col.rgb;gl_Position=proj(w);}`,fragmentShader:`varying vec3 vN,vV,vC;${FC}void main(){float f=1.-max(dot(normalize(vN),normalize(vV)),0.);vec3 c=mix(vec3(1.,.95,.62),vC,smoothstep(.0,.65,f));gl_FragColor=vec4(fog(c),1.);}`}));emberI.frustumCulled=false;S.add(emberI);
}
/* 부서지는 조각 */
const debris=[];
function shatter(w,mesh,pow,mt){
 const G=wordGeo[w],sc=mesh.scale.x;for(const[c,ox]of G.it)pieceGeo[c].forEach((g,i)=>{if(debris.length>70)return;const m=new T.Mesh(g,mt);m.position.set(mesh.position.x+ox*sc,mesh.position.y,mesh.position.z);m.scale.setScalar(sc);m.frustumCulled=false;const ce=HEAD.letters[c].c[i],dx=(ox+ce[0])*sc+(mesh.position.x-G_.x)*.6;S.add(m);debris.push({m,vx:dx*fr(2.5,5)+fr(-1,1),vy:fr(2,6.5)*(.6+pow*.4)+ce[1]*2,vz:-(G_.v||8)*fr(.7,1.5)*(.7+pow*.4),r:[fr(-9,9),fr(-9,9),fr(-7,7)],t:0,life:fr(.9,1.4),sc,fl:.0})})}
function stepDebris(dt){for(let i=debris.length;i--;){const d=debris[i],m=d.m;d.t+=dt;d.vy-=17*dt;m.position.x+=d.vx*dt;m.position.y+=d.vy*dt;m.position.z+=d.vz*dt;if(m.position.y<.05&&d.vy<0){m.position.y=.05;d.vy*=-.35;d.vx*=.6;d.vz*=.6;d.r=d.r.map(x=>x*.5)}m.rotation.x+=d.r[0]*dt;m.rotation.y+=d.r[1]*dt;m.rotation.z+=d.r[2]*dt;const k=cl((d.life-d.t)*3);m.scale.setScalar(d.sc*k);if(d.t>d.life){S.remove(m);debris.splice(i,1)}}}

/* ================= 입자, 숫자, 바닥 그림자 ================= */
class Quads{constructor(n,m,r){this.n=n;this.c=0;const g=new T.InstancedBufferGeometry;g.setAttribute("position",new T.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3]);this.a=["ia","ib","ic"].map(k=>{const b=new T.InstancedBufferAttribute(new Float32Array(n*4),4);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b});g.instanceCount=0;this.g=g;this.m=new T.Mesh(g,m);this.m.frustumCulled=false;this.m.renderOrder=r;S.add(this.m)}
 put(a,b,c){if(this.c>=this.n)return;const i=this.c++*4;this.a[0].array.set(a,i);this.a[1].array.set(b,i);this.a[2].array.set(c,i)}
 end(){this.g.instanceCount=this.c;this.m.visible=this.c>0;for(const a of this.a)a.needsUpdate=true;this.c=0}}
let qAdd,qMix,qDec,qTxt;const parts=[];
function buildQuads(){
 // ia: 위치,회전  ib: 가로,세로,모양,- ic: 색,투명
 const v=`attribute vec4 ia,ib,ic;varying vec2 vQ;varying vec4 vC;varying float vS;${VC}void main(){vQ=position.xy*2.;vC=ic;vS=ib.z;vec4 p=viewMatrix*vec4(ia.xyz,1.);float d=max(0.,-p.z-5.);p.y-=d*d*uBend.y;p.x+=d*d*uBend.x;vD=-p.z;float c=cos(ia.w),s=sin(ia.w);vec2 q=position.xy*ib.xy;p.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c);gl_Position=projectionMatrix*p;if(vS>1.5&&vS<2.5)gl_Position.z=-gl_Position.w*.9;}`,
 f=`varying vec2 vQ;varying vec4 vC;varying float vS;void main(){float a;if(vS<.5){a=max(0.,1.-length(vQ));a*=a;}else if(vS<1.5)a=1.;else if(vS<2.5){float r=length(vQ);a=smoothstep(1.,.9,r)*smoothstep(.62,.85,r);}else a=(1.-abs(vQ.x))*(1.-abs(vQ.y));gl_FragColor=vec4(vC.rgb,vC.a*a);}`;
 qAdd=new Quads(420,mat({vertexShader:v,fragmentShader:f,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),6);
 qMix=new Quads(260,mat({vertexShader:v,fragmentShader:f,transparent:true,depthWrite:false}),5);
 qDec=new Quads(60,mat({vertexShader:`attribute vec4 ia,ib,ic;varying vec2 vQ;varying vec4 vC;${VC}void main(){vQ=position.xy*2.;vC=ic;gl_Position=proj(ia.xyz+vec3(position.x*ib.x,.018,position.y*ib.y));}`,fragmentShader:`varying vec2 vQ;varying vec4 vC;void main(){vec2 q=abs(vQ);float a=smoothstep(1.,.35,q.x)*smoothstep(1.,.1,q.y);gl_FragColor=vec4(vC.rgb,vC.a*a);}`,transparent:true,depthWrite:false}),2);
 const c=document.createElement("canvas");c.width=1024;c.height=128;const x=c.getContext("2d");x.font="104px BH";x.textAlign="center";x.textBaseline="middle";x.lineJoin="round";x.fillStyle="#fff";x.strokeStyle="#000";x.lineWidth=20;[..."0123456789+-×÷"].forEach((s,i)=>{x.strokeText(s,i*73+36,66);x.fillText(s,i*73+36,66)});const t=new T.CanvasTexture(c);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
 qTxt=new Quads(150,mat({uniforms:{map:{value:t}},transparent:true,depthWrite:false,depthTest:false,vertexShader:v.replace("varying vec2 vQ;","varying vec2 vQ,vT;").replace("vQ=position.xy*2.;","vQ=position.xy*2.;vT=vec2((ib.w*73.+36.+position.x*72.)/1024.,.5-position.y*.98);").replace("vec2 q=position.xy*ib.xy;","vec2 q=position.xy*ib.xy+vec2(ib.z,0.);"),fragmentShader:`uniform sampler2D map;varying vec2 vT;varying vec4 vC;void main(){vec4 t=texture2D(map,vT);gl_FragColor=vec4(mix(vec3(.1,.07,.13),vC.rgb,t.r/max(t.a,.01)),t.a*vC.a);}`}),8);
}
const DG="0123456789+-×÷";
function number(s,x,y,z,h,c,a=1){s=String(s);const w=h*.52,n=s.length;for(let i=0;i<n;i++)qTxt.put([x,y,z,0],[h*.62,h*1.1,(i-(n-1)/2)*w,DG.indexOf(s[i])],[c[0],c[1],c[2],a])}
function part(o){if(parts.length<430)parts.push(Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,r:0,vr:0,w:.2,h:0,gr:0,k:0,c:[1,1,1],a:1,t:0,l:.5,add:1,dr:0},o))}
const FIRE=[1,.55,.16],HOT=[1,.86,.5];
function burst(x,y,z,n,c,sp=5,w=.3,l=.6,add=1){for(let i=0;i<n;i++){const a=fr(0,TAU),b=fr(-.3,1),q=fr(.3,1)*sp;part({x,y,z,vx:Math.cos(a)*q,vy:b*q,vz:Math.sin(a)*q-(G_.v||0)*.55,g:5,w:w*fr(.5,1.4),gr:-.8,c,l:l*fr(.6,1.2),add,dr:2})}}
function stepParts(dt){for(let i=parts.length;i--;){const p=parts[i];p.t+=dt;if(p.t>=p.l){parts[i]=parts[parts.length-1];parts.pop();continue}const k=1-p.t/p.l,d=Math.exp(-p.dr*dt);p.vx*=d;p.vy=p.vy*d-p.g*dt;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.vr*dt;const s=1+p.gr*(1-k),w=p.w*s;(p.add?qAdd:qMix).put([p.x,p.y,p.z,p.r],[w,(p.h||p.w)*s,p.k,0],[...p.c,p.a*Math.min(1,k*2)])}}

/* ================= 소리 ================= */
let ac,gM,gS,buf={},stems=null,pno=null,save={v:1,ch:0,st:[0,0,0,0,0],best:0,end:0};const KEY="teto3d";
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
let wantM="piano",tier=0,rainN=null,muf=null;
const deco=k=>buf[k]||(buf[k]=new Promise((r,j)=>{const p=ac.decodeAudioData(raw(SND[k]).buffer,r,j);p&&p.catch&&p.catch(j)}));
function audio(){
 if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{ac=new C}catch(e){return}gM=ac.createGain();gS=ac.createGain();muf=ac.createBiquadFilter();muf.type="lowpass";muf.frequency.value=20000;const c=ac.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=4;gM.connect(muf);muf.connect(c);gS.connect(c);c.connect(ac.destination);vol();music(wantM);deco("sfx").then(b=>buf.S=b).catch(()=>{})}
 if(ac.state!=="running"&&!document.hidden)ac.resume().catch(()=>{})}
function vol(){if(ac){gM.gain.value=save.v*.72;gS.gain.value=save.v*.8}$("snd").textContent=save.v?"소리 켬":"소리 끔"}
const loopSrc=(b,L,g)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=.05+L;s.connect(g);return s};
function music(k){wantM=k;if(!ac)return;const t=ac.currentTime;
 if(k==="run"){if(pno){const o=pno;pno=null;o.g.gain.setTargetAtTime(0,t,.25);o.s.stop(t+1.6)}if(!stems){const me=stems={g:[0,1,2].map(()=>{const g=ac.createGain();g.gain.value=0;g.connect(gM);return g}),s:[]};Promise.all(["s1","s2","s3"].map(deco)).then(b=>{if(stems!==me)return;const w=ac.currentTime+.08;me.s=b.map((q,i)=>{const s=loopSrc(q,LOOPS.run,me.g[i]);s.start(w,.05);return s});tiers(tier,.3)}).catch(()=>{})}else tiers(tier,.3)}
 else{if(stems){const o=stems;stems=null;o.g.forEach(g=>g.gain.setTargetAtTime(0,t,.35));o.s.forEach(s=>s.stop(t+2))}if(k==="piano"&&!pno){const me=pno={g:ac.createGain(),s:null};me.g.gain.value=0;me.g.connect(gM);deco("piano").then(b=>{if(pno!==me)return;me.s=loopSrc(b,LOOPS.piano,me.g);me.s.start(0,.05);me.g.gain.setTargetAtTime(.9,ac.currentTime,.5)}).catch(()=>{pno=null})}if(!k&&pno){const o=pno;pno=null;o.g.gain.setTargetAtTime(0,t,.3);o.s&&o.s.stop(t+2)}}}
function tiers(n,k=.6){tier=n;if(!ac||!stems)return;const v=[[1,0,0],[1,.85,0],[1,1,.62],[1,1,1],[0,.75,0]][n];stems.g.forEach((g,i)=>g.gain.setTargetAtTime(v[i],ac.currentTime,k))}
const lastS={};function snd(k,v=1,rate=1,d=0){if(!ac||!buf.S||!buf.S.duration||!save.v)return;const m=SFX[k],t=ac.currentTime;if(!m||t-(lastS[k]||0)<.025)return;lastS[k]=t;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf.S;s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(gS);s.start(t+d,m[0],m[1]);return s}
function rain(on){if(!ac)return;if(on&&!rainN){deco("rain").then(b=>{if(rainN)return;const g=ac.createGain();g.gain.value=0;g.connect(gS);g.gain.setTargetAtTime(.35,ac.currentTime,.6);const s=loopSrc(b,5.5,g);s.start(0,.05);rainN={s,g}}).catch(()=>{})}if(!on&&rainN){rainN.g.gain.setTargetAtTime(0,ac.currentTime,.3);rainN.s.stop(ac.currentTime+1.5);rainN=null}}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ================= 단계 만들기 ================= */
const PENTA=[0,2,4,7,9,12,14,16,19,21,24];
let G_={x:0,z:0,v:0},state="load",mode=0,ci=0;
function build(c,endless){   // 줄 단위로 재미있는 배치를 이어 붙인다
 const C=CHAP[c],ob=[];let z=26,Pe=endless?12:10,last="",g=0,n=0;const L=endless?1e9:C.len;
 const W=(w,x,N,h,o={})=>{const q=wordGeo[w];let s=h;if(q.w*s>(o.mw||2.9))s=(o.mw||2.9)/q.w;ob.push({k:"w",Pr:Pe,w,x,z:-z,N:Math.max(1,Math.round(N)),s,hw:q.w*s/2,...o});return ob[ob.length-1]};
 const E=(x,dz=0)=>ob.push({k:"e",x:cl(x,-2.5,2.5),z:-(z+dz)});
 const weak=()=>Math.max(1,Pe*rr(.09,.2)),hard=()=>Pe*rr(1.35,2)+3,shortW=C.words.filter(w=>w.length<=3),wd=()=>pick(C.words),ws=()=>pick(shortW.length?shortW:C.words);
 const gen=()=>{const pz=endless?cl(z/900):z/L,z0=z;let t;const bag=n<2?["orb"]:n<4?["one","row"]:n%7===5?["gate"]:["two","two","three","row","slalom",...(pz>.35?["move","wall"]:[]),...(c>1||endless?["move","three"]:[]),...(c>2?["slalom"]:[]),"orb"];do t=pick(bag);while(t===last&&bag.length>1);last=t;n++;
  if(t==="orb"){const a=rr(-1.6,1.6),b=rr(-1.6,1.6),w=rr(.3,.7);for(let i=0;i<8;i++)E(mix(a,b,sm(i/7))+Math.sin(i*w)*.5,i*1.35);Pe+=6;z+=16}
  if(t==="one"){const x=pick([-1.5,0,1.5]);W(wd(),x,weak(),.8);for(let i=0;i<3;i++)E(x,2.5+i*1.3);Pe*=1.14;z+=13}
  if(t==="row"){const x=pick([-1.6,-.5,.5,1.6]);for(let i=0;i<3;i++){W(ws(),x,weak()*.8,.72,{mw:2});Pe*=1.11;z+=11}z+=2}
  if(t==="two"){const s=rnd()<.5?-1:1;W(wd(),s*1.55,weak()*1.3,.78,{mw:2.5});W(wd(),-s*1.55,hard(),1.05,{mw:2.8});E(s*1.55,2.2);E(s*1.55,3.5);Pe*=1.18;z+=14-pz*2}
  if(t==="three"){const o=[0,1,2].sort(()=>rnd()-.5),x=[-2,0,2],a=[weak()*1.4,hard(),hard()*1.2];o.forEach((q,i)=>W(ws(),x[q],a[i],i?.8:.62,{mw:1.75}));E(x[o[0]],2);E(x[o[0]],3.3);Pe*=1.2;z+=15-pz*2}
  if(t==="slalom"){let s=rnd()<.5?-1:1;for(let i=0;i<3;i++){W(wd(),s*1.35,hard()*1.1,1,{mw:3});for(let k=0;k<3;k++)E(-s*1.75,-1.2+k*1.2);s=-s;z+=16-pz}Pe+=8;z+=4}
  if(t==="move"){W(wd(),0,hard(),.95,{mw:2.3,mv:rr(.75,1.05)*(rnd()<.5?-1:1),am:1.75});z+=14;W(ws(),pick([-1.5,1.5]),weak(),.7,{mw:2});Pe*=1.12;z+=12}
  if(t==="wall"){for(let i=0;i<3;i++){W(ws(),rnd()<.5?-1.3:1.3,weak()*.9,.8,{mw:2.3});Pe*=1.09;z+=13}z+=3}
  if(t==="gate"){z+=9;const q=C.gates[g++%C.gates.length],s=rnd()<.5?-1:1,m=rnd()<.4;const good=m?["×",1.5]:["+",Math.max(5,Math.round(Pe*.4))],bad=rnd()<.5?["-",Math.max(3,Math.round(Pe*.3))]:["÷",2];ob.push({k:"g",Pr:Pe,z:-z,s,q,good,bad});Pe=good[0]==="×"?Pe*1.5:Pe+good[1];z+=15}
  z=z0+(z-z0)*(1.12-.02*c)+(t==="orb"?3:11-c*.6);
 };
 while(z<L-34&&z<(endless?700:1e9))gen();
 return{ob,gen:()=>{gen()},z:()=>z,end:-L,Pe:()=>Pe}}
/* 선택문 */
function gateTex(q){const c=document.createElement("canvas");c.width=1024;c.height=512;const x=c.getContext("2d");x.textAlign="center";x.textBaseline="middle";
 [[q.s<0?q.good:q.bad,q.s<0?q.q[0]:q.q[1],q.s<0],[q.s<0?q.bad:q.good,q.s<0?q.q[1]:q.q[0],q.s>0]].forEach(([v,t,ok],i)=>{const X=i*512;const g=x.createLinearGradient(0,0,0,512);if(ok){g.addColorStop(0,"rgba(255,122,24,.95)");g.addColorStop(1,"rgba(255,176,46,.62)")}else{g.addColorStop(0,"rgba(58,66,96,.95)");g.addColorStop(1,"rgba(92,104,140,.62)")}x.fillStyle=g;x.fillRect(X+8,8,496,496);x.fillStyle="#fff";const W=t.split(" "),ls=W.length>1?[W.slice(0,-1).join(" "),W[W.length-1]]:[t];let f=150;x.font=f+"px BH";while(Math.max(...ls.map(q=>x.measureText(q).width))>455)x.font=--f+"px BH";ls.forEach((q,j)=>x.fillText(q,X+256,(ls.length>1?88:140)+j*(f*.98+6)));x.font="150px BH";x.fillText(v[0]+(v[1]===1.5?"1.5":v[1]),X+256,415)});
 const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=4;return t}
const gGeo=new T.BufferGeometry;gGeo.setAttribute("position",new T.BufferAttribute(new Float32Array([-3,.05,0,3,.05,0,3,3.05,0,-3,3.05,0]),3));gGeo.setAttribute("uv",new T.BufferAttribute(new Float32Array([0,1,1,1,1,0,0,0]),2));gGeo.setIndex([0,1,2,0,2,3]);
let nearPr=10;
/* 에겐의 크기는 지금의 나를 따라온다: 잘하면 에겐도 커지고, 못하면 살짝 봐준다 */
function rate(o){if(!o.Pr)return;const k=Math.pow(cl(G_.P/nearPr,.35,40),G_.P>nearPr?.93:.8);const sl=G_.endless?1/(1+G_.P/500):1/(1+Math.max(0,G_.P-600)/900);if(o.k==="w")o.N=Math.max(1,Math.round(o.N*k*(o.N<o.Pr?sl:1)));else for(const v of[o.good,o.bad])if(v[0]==="+"||v[0]==="-")v[1]=Math.max(3,Math.round(v[1]*k*(v[0]==="+"?sl:1)));else if(v[0]==="×"&&G_.P>1500){v[0]="+";v[1]=Math.max(3,Math.round(G_.P*.4*sl))}}
function spawn(o){
 if(o.k==="w"){const m=new T.Mesh(wordGeo[o.w].g,mWeak);m.scale.setScalar(o.s);m.position.set(o.x,.02,o.z);S.add(m);o.m=m}
 if(o.k==="g"){const t=gateTex(o);o.m=new T.Mesh(gGeo,mat({uniforms:{map:{value:t},uA:{value:new T.Vector2(1,1)}},vertexShader:`varying vec2 vU;${VC}void main(){vU=uv;gl_Position=proj((modelMatrix*vec4(position,1.)).xyz);}`,fragmentShader:`uniform sampler2D map;uniform vec2 uA;varying vec2 vU;${FC}void main(){vec4 t=texture2D(map,vU);gl_FragColor=vec4(fog(t.rgb/max(t.a,.01)),t.a*(vU.x<.5?uA.x:uA.y));}`,transparent:true,depthWrite:false,side:T.DoubleSide}));o.m.position.z=o.z;o.m.renderOrder=4;S.add(o.m)}}
function kill(o){if(o.m){S.remove(o.m);if(o.k==="g"){o.m.material.uniforms.map.value.dispose();o.m.material.dispose()}o.m=null}o.dead=1}

/* ================= 달리기 ================= */
const BASE=[["A",0,.16],["B",.16,.36],["B",.36,.6],["C",.6,.82],["C",.82,1]];
function clearRun(){if(G_.L)for(const o of G_.L.ob)kill(o);if(G_.wall)S.remove(G_.wall);for(const d of debris)S.remove(d.m);debris.length=0;parts.length=0;floats.length=0;emberI.geometry.instanceCount=0}
function startRun(c,endless){
 clearRun();ci=c;mode=endless?1:0;seed=endless?(Date.now()&0xfffffff):1000+c*7;const L=build(c,endless);
 nearPr=endless?12:10;G_={hp:3,x:0,tx:0,z:0,v:0,V:0,P:endless?12:10,sP:10,L,i:0,live:[],t:0,combo:0,mxC:0,fev:0,inv:0,hit:0,hits:0,sm:0,ph:0,stop:0,shake:0,flash:0,step:0,next:0,pop:0,tilt:0,fade:0,o:BASE[c][0],tr:0,fin:0,perf:0,endless,fovK:0};
 const b=BASE[c];uBuff.value=endless?(save.end?1:.3):b[1];outfit(endless&&save.end?"C":b[0]);face("calm");state="run";music("run");tiers(c>2?1:0);rain(look.rain);U.uBend.value.set(0,.0011);
 ui("hud");$("ring").hidden=true;hearts();$("name").textContent=endless?"끝없는 새벽":CHAP[c].name;$("tip").hidden=!(c===0&&!endless);$("prog").hidden=!!endless}
function smash(o,big){
 const g=Math.min(o.N,Math.max(3,Math.round(G_.P*.25/(1+G_.P/1500))));G_.P+=g;G_.combo++;G_.mxC=Math.max(G_.mxC,G_.combo);G_.sm++;G_.pop=1;const hard=big?1:cl(o.s-.4);shatter(o.w,o.m,hard,mShard);burst(o.m.position.x,.7,o.z,12+hard*10,FIRE,6,.34,.55);burst(o.m.position.x,.5,o.z,7,[.85,.82,.78],4,.5,.6,0);part({x:o.m.position.x,y:.8,z:o.z,w:.8,k:2,gr:4,c:HOT,l:.3,a:.9});
 floats.push({s:"+"+g,x:o.m.position.x,y:1.7+o.s,z:o.z,t:0,c:HOT});G_.stop=Math.max(G_.stop,.028+hard*.05);G_.shake=Math.max(G_.shake,.10+hard*.16);snd("smash",.75+hard*.3,fr(.92,1.1));snd("ding",.35,Math.pow(2,PENTA[Math.min(10,G_.combo-1)]/12));buzz(hard>.4?28:14);kill(o);G_.punch=.34;
 if(!G_.fev&&G_.combo%6===0){G_.fev=4.2;if(G_.hp<3){G_.hp++;hearts(1)}snd("fever",.9);toast("폭주!");G_.flash=.5}
 if(!G_.tr&&!G_.endless&&(ci===0||ci===2)&&-G_.z>CHAP[ci].len*.52&&G_.P>25){G_.tr=1;G_.tT=1.15;snd("grow",1);buzz([20,40,60])}}
function bump(o){G_.combo=0;G_.hits++;G_.hit=1;G_.inv=1.1;const l=Math.min(G_.P-1,Math.max(2,Math.round(G_.P*.2)));G_.P-=l;G_.hp--;hearts();floats.push({s:"-"+l,x:G_.x,y:2.5,z:G_.z,t:0,c:[1,.4,.4]});shatter(o.w,o.m,.2,mDead);burst(o.m.position.x,.8,o.z,12,[.6,.6,.7],4,.4,.6,0);kill(o);G_.stop=.09;G_.shake=.42;G_.V*=.35;snd("thud",1);buzz(70);face("grit");if(G_.hp<=0)lose()}
function hearts(up){const e=$("hearts").children;for(let i=0;i<3;i++)e[i].setAttribute("class",i<G_.hp?(up&&i===G_.hp-1?"up":""):"off")}
const floats=[];let toT=0;function toast(s){const e=$("toast");e.textContent=s;e.className="";void e.offsetWidth;e.className="on";toT=1.1}
function stepRun(dt,rt){
 const g=G_,C=CHAP[ci];g.t+=dt;const max=(7+(g.endless?Math.min(4,g.t*.025):ci*.35))*(g.fev?1.25:1);g.V=damp(g.V,max,g.hit?2.4:3.2,dt);g.v=g.V;const oz=g.z;g.z-=g.V*dt;
 const ox=g.x;g.x=damp(g.x,g.tx,16,dt);g.tilt=damp(g.tilt,cl((g.x-ox)/Math.max(dt,.001)*3.6,-26,26),12,dt);
 if(g.fev){g.fev-=dt;if(g.fev<=0){g.fev=0;g.combo=0}for(let i=0;i<2;i++)part({x:g.x+fr(-.3,.3),y:fr(.2,1.5),z:g.z+fr(.1,.5),vy:fr(.5,2),vz:-g.V*.55,w:fr(.3,.6),gr:-.7,c:FIRE,l:fr(.25,.45),a:.8})}
 g.inv-=dt;if(g.hit)g.hit=Math.max(0,g.hit-dt*1.9);if(g.pop)g.pop=Math.max(0,g.pop-dt*4);if(g.punch)g.punch=Math.max(0,g.punch-dt);
 /* 장애물 */
 if(g.endless&&-g.z>g.L.z()-160)for(let i=0;i<4;i++)g.L.gen();
 const ob=g.L.ob;while(g.i<ob.length&&ob[g.i].z>g.z-95){rate(ob[g.i]);spawn(ob[g.i]);g.live.push(ob[g.i++])}
 let gz=-1e9;for(const o of g.live)if(o.k==="g"&&!o.ps&&!o.dead&&o.z>gz)gz=o.z;
 let en=0;const ea=emberI.geometry.attributes.ip;
 for(let i=g.live.length;i--;){const o=g.live[i];if(o.Pr&&o.z>g.z)nearPr=o.Pr;if(o.dead||o.z>g.z+7){kill(o);g.live.splice(i,1);continue}
  if(o.k==="e"){const mg=g.fev?1.7:.85;const dz=Math.abs(o.z-g.z);if(dz<.75&&Math.abs(o.x-g.x)<mg){o.dead=1;g.P++;g.pop=Math.max(g.pop,.45);snd("pick",.5,fr(.96,1.06));part({x:o.x,y:.7,z:o.z,vz:-g.V*.8,w:.7,gr:1,c:FIRE,l:.22,a:.7});for(let q=0;q<4;q++)part({x:o.x,y:.7,z:o.z,vx:fr(-2,2),vy:fr(1,3.5),vz:-g.V*.8,g:6,w:.12,c:HOT,l:.4});continue}if(en<HMAX){ea.array.set([o.x,.62,o.z,o.z],en*4);en++;if(dz<45)qAdd.put([o.x,.68,o.z,0],[1.0,1.0,0,0],[1,.5,.12,.38])}}
  if(o.k==="w"){if(o.mv){o.m.position.x=o.x+Math.sin(g.t*o.mv+o.z)*o.am}const ok=g.P>=o.N||g.fev;o.m.material=ok?mWeak:mHard;const px=o.m.position.x,dz=o.z-g.z;const near=cl(1-Math.abs(dz)/55);qDec.put([px,0,o.z+.12,0],[o.hw*2.25,1.0*o.s+.35,0,0],[.02,.02,.06,.5*cl(near*3)]);
   if(near>0&&o.z>gz&&!ok){const h=.44+.14*o.s+cl(Math.abs(dz)/45)*.75;number(o.N,px,o.s*1.02+.34+h*.3,o.z,h,ok?[1,1,1]:[1,.42,.38],cl(near*4))}
   if(!o.ps&&dz>-.62&&dz<.5&&Math.abs(px-g.x)<o.hw+(ok?.3:-.02)){if(ok)smash(o);else if(g.inv<=0)bump(o);else o.ps=1}
   else if(!o.ps&&dz>=.5){o.ps=1;if(!ok&&Math.abs(px-g.x)<o.hw+.75){snd("whoosh",.5,1.1)}}}
  if(o.k==="g"&&!o.ps&&o.z>g.z-.2){o.ps=1;const R_=g.x>0,ok=(o.s>0)===R_,v=ok?o.good:o.bad;const b=g.P;g.P=v[0]==="+"?b+v[1]:v[0]==="-"?Math.max(1,b-v[1]):v[0]==="×"?Math.round(b*v[1]):Math.max(1,Math.round(b/v[1]));o.m.material.uniforms.uA.value.set(R_?.35:0,R_?0:.35);g.pop=1;snd(ok?"good":"bad",.8);buzz(ok?20:45);floats.push({s:(g.P>=b?"+":"-")+Math.abs(g.P-b),x:g.x,y:2.4,z:g.z,t:0,c:ok?HOT:[.7,.75,1]});burst(g.x,1,g.z-.3,16,ok?FIRE:[.5,.55,.8],5,.35,.5);if(!ok)g.combo=0;else g.flash=.22}}
 ea.needsUpdate=true;emberI.geometry.instanceCount=en;
 /* 변신 */
 if(g.tT>0){const a=g.tT;g.tT-=rt;g.flash=Math.max(g.flash,sm(1-Math.abs(a-.55)/.5)*.95);if(a>.55&&g.tT<=.55){const k=ci===0?"B":"C";outfit(k);toast(ci===0?"머리띠 장착!":"소매가 터졌다!");burst(g.x,1,g.z,34,FIRE,8,.45,.8);g.shake=.4;tiers(Math.min(3,tier+1))}}
 const pr_=g.endless?0:cl(-g.z/-g.L.end),b=BASE[ci];if(!g.endless)uBuff.value=damp(uBuff.value,mix(b[1],b[2],sm(pr_*1.15)),2,dt);else uBuff.value=damp(uBuff.value,Math.max(uBuff.value,cl(g.P/400)),1,dt);
 const tn=g.fev?3:Math.min(3,(ci>2?1:0)+(pr_>.3||g.t>14?1:0)+(pr_>.62||g.t>34?1:0));if(tn!==tier&&!(tier>tn&&!g.fev&&tier<3))tiers(tn);
 if(g.t>7&&!$("tip").hidden)$("tip").hidden=true;$("bar").style.transform=`scaleX(${pr_})`;if(g.endless)$("dist").textContent=(-g.z|0)+" m";$("dist").hidden=!g.endless;
 /* 발자국, 먼지 */
 g.ph+=dt*(1.42+.028*g.V);if(Math.floor(g.ph*2)!==g.step){g.step=Math.floor(g.ph*2);const s=g.step%2?.1:-.1;if(look.rain){for(let i=0;i<5;i++)part({x:g.x+s,y:.05,z:g.z,vx:fr(-1.6,1.6),vy:fr(1,2.6),vz:-g.V*.4+fr(-1,1),g:9,w:.07,c:[.8,.9,1],l:.35,add:0,a:.8})}else part({x:g.x+s,y:.08,z:g.z+.1,vy:.5,vz:-1,w:.35,gr:1.4,c:look.kind?[.85,.68,.5]:[.75,.74,.78],l:.45,add:0,a:.28});snd("step",.16+uBuff.value*.14,fr(.9,1.1))}
 if(!g.endless&&g.z<g.L.end+13)startFinale();
}
/* 주인공 숫자 */
function heroNumber(){const g=G_;g.sP=damp(g.sP,g.P,14,1/60);if(Math.abs(g.sP-g.P)<.6)g.sP=g.P;number(Math.max(0,Math.round(g.sP)),g.x,2.1+uBuff.value*.1+g.pop*.1,g.z,.46*(1+g.pop*.3),g.fev?[1,.8,.3]:[1,1,1])}

/* ================= 마지막 한 방 ================= */
function startFinale(){toast("“"+CHAP[ci].boss.replace("/"," ")+"”");
 const g=G_,w=CHAP[ci].boss,rows=w.split("/").map(t=>{let x=0;const it=[];for(const c of t){if(c===" "){x+=.4;continue}it.push([c,x+HEAD.letters[c].w/2]);x+=HEAD.letters[c].w+.07}return{it,x:x-.07}}),s=Math.min(1.42,3.75/Math.max(...rows.map(q=>q.x)));state="fin";g.fin={n:0,t:-1.1,s,w,ps:[],pun:9,res:[],hold:0};g.v=0;const G=new T.Group;rows.forEach((q,ri)=>{const oy=(rows.length-1-ri)*1.08;for(const[c,o0]of q.it){const ox=o0-q.x/2;pieceGeo[c].forEach((geo,i)=>{const m=new T.Mesh(geo,mBoss);m.position.set(ox*s,oy*s,0);m.scale.setScalar(s);m.frustumCulled=false;G.add(m);const ce=HEAD.letters[c].c[i];g.fin.ps.push({m,ox:ox*s,oy:oy*s,d:[(ox+ce[0])*s*.5+fr(-.3,.3),(ce[1]+oy-.8)*.5,fr(-.5,.1)],r:[fr(-1,1),fr(-1,1),fr(-1,1)]})})}});G.position.set(0,.02,g.L.end);S.add(G);g.wall=G;tiers(4,.25);face("grit");emberI.geometry.instanceCount=0;$("tip").hidden=true;$("ring").hidden=true;g.tx=0;snd("riser",.6);$("tapmsg").textContent="원이 겹칠 때, 누르세요"}
const RT=[1.15,1.0,.86];
function tapFin(){const f=G_.fin;if(!f||f.t<0||f.n>=3||f.pun<.55)return;const u=f.t/RT[f.n],e=Math.abs(u-1);const r=e<.10?2:e<.25?1:0;hitWall(r)}
function hitWall(r){const g=G_,f=g.fin;f.res.push(r);f.n++;f.pun=0;f.pend=r;$("ring").hidden=true;f.t=-.75;if(f.n===3)f.t=-9}
function landHit(){const g=G_,f=g.fin,r=f.pend,last=f.n===3;f.pend=null;const p=.35+f.n*.35+r*.15;for(const q of f.ps){const k=f.n*.13+r*.05;q.m.position.set(q.ox+q.d[0]*k,q.oy+q.d[1]*k,q.d[2]*k);q.m.rotation.set(q.r[0]*k*.8,q.r[1]*k*.8,q.r[2]*k*.8)}
 g.shake=.3+p*.35;g.flash=.14+r*.08;g.stop=last?.0:.07;snd("smash",1.1,.8);snd("boom",.7+r*.2);buzz(r===2?60:35);burst(0,1.2,g.L.end+.5,26,FIRE,9,.5,.7);part({x:0,y:1.2,z:g.L.end+.6,w:1.4,k:2,gr:5,c:HOT,l:.35});const G=["좋아","강하다!","완벽한 한 방!"][r];toast(G);if(r===2)g.perf++;g.P=Math.round(g.P*(1.05+r*.12));g.pop=1;
 if(last){f.done=0;g.slow=.9;g.flash=.45;g.v=11;for(const q of f.ps){const m=q.m;m.position.z+=g.L.end;m.material=mShard;S.add(m);debris.push({m,vx:q.d[0]*fr(1.6,3.2)+fr(-1,1),vy:fr(1,6)+q.d[1]*3,vz:-fr(7,19),r:[fr(-9,9),fr(-9,9),fr(-7,7)],t:0,life:fr(1.1,1.7),sc:f.s})}S.remove(g.wall);g.wall=null;snd("shatter",1);face("shout");tiers(3,.1);for(let i=0;i<40;i++)part({x:fr(-3,3),y:fr(.2,3),z:g.L.end,vx:fr(-3,3),vy:fr(0,6),vz:fr(-9,2),g:5,w:fr(.15,.5),c:Math.random()<.5?FIRE:HOT,l:fr(.6,1.4)})}}
function stepFin(dt){
 const g=G_,f=g.fin;g.t+=dt;g.x=damp(g.x,f.done===undefined?-1.25:0,5,dt);g.tilt=damp(g.tilt,0,8,dt);const tz=g.L.end+2.15;if(f.done===undefined){const d=g.z-tz;g.V=Math.min(9,d*3.2);g.z=Math.max(tz,g.z-Math.max(0,g.V)*dt);g.run=g.V>1.2;if(g.run)g.ph+=dt*1.5}
 f.t+=dt;f.pun+=dt;if(f.pend!=null&&f.pun>.14)landHit();
 const R_=$("ring");if(f.t>=0&&f.n<3){const u=f.t/RT[f.n];R_.hidden=false;R_.style.setProperty("--s",Math.max(.2,mix(3.1,1,u)));R_.classList.toggle("ok",Math.abs(u-1)<.1);if(u>1.32)hitWall(0)}else if(f.n>=3||f.t<0)R_.hidden=true;
 if(f.done!==undefined){f.done+=dt;if(f.done>.35){g.V=damp(g.V,11,3,dt);g.z-=g.V*dt;g.run=1;g.ph+=dt*1.7;if(f.done>.9)face("smile")}if(f.done>2.6&&!f.out){f.out=1;afterRun()}}
}
/* ================= 이야기 장면 ================= */
let scn=null;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SHOT={ // 카메라 위치, 바라보는 곳 (주인공 기준; 주인공은 +z 를 본다)
 wide:[[1.7,1.15,4.6],[0,1.05,0],[1.2,1.05,4.2]],close:[[.62,1.5,1.75],[0,1.36,0],[.35,1.46,1.6]],low:[[-1.1,.35,2.8],[0,1.15,0],[-.7,.4,2.6]],side:[[-2.4,1.3,1.2],[0,1.2,.1],[-2.1,1.3,1.6]],hero:[[0,.55,3.3],[0,1.12,0],[0,.75,2.7]],back:[[.9,1.9,-3.1],[0,1.5,3],[.5,1.8,-2.7]],title:[[.55,1.15,3.5],[0,1.28,0],[.35,1.2,3.3]]};
function showScene(o){scn=Object.assign({t:0,pose:"slump",face:"calm",shot:"wide",z:-6,dur:7},o);state="scene";U.uBend.value.set(0,0);face(scn.face);if(o.out)outfit(o.out);if(o.buff!==undefined)uBuff.value=o.buff;G_.v=0}
function say(lines){const e=$("say");e.innerHTML="";lines.forEach((l,i)=>{const p=document.createElement("p");p.textContent=l;p.style.animationDelay=i*1.05+.25+"s";e.append(p)});$("skip").hidden=false;return new Promise(r=>{const t0=performance.now();tapWait=()=>{if(performance.now()-t0<450)return;const a=[...e.children].some(p=>performance.now()-t0<(+p.style.animationDelay.slice(0,-1)+.5)*1000);if(a){[...e.children].forEach(p=>{p.style.animation="none"});return}tapWait=null;e.innerHTML="";$("skip").hidden=true;r()};if(AUTO)setTimeout(()=>{tapWait&&tapWait();tapWait&&tapWait()},700)})}
let tapWait=null,AUTO=0,busy=0;
async function fade(on,c="#000",ms=380){const f=$("fade");f.style.background=c;f.style.transitionDuration=ms+"ms";f.style.opacity=on?1:0;await sleep(ms+20)}
async function prologue(){
 busy=1;await fade(1);ui("story");music("piano");await setEnv("school");showScene({shot:"wide",pose:"slump",out:"A",buff:0,z:-28});await fade(0);
 $("card").hidden=false;$("card").innerHTML="<h3>테토남 투표 결과</h3>"+[1,2,3,4,5].map(i=>`<div class=ot><span>${i}위</span><i style="width:${62-i*6}%"></i></div>`).join("")+"<div class=me><b>6위</b><b>주인공</b></div>";await say(["여섯 명 중에 6위였다.","사람들은 나를 에겐남이라고 불렀다."]);$("card").hidden=true;
 scn.shot="close";scn.t=0;await say(["괜찮은 줄 알았다.","그런데 자꾸, 맨 끝 자리가 생각났다."]);busy=0;await chapter(0)}
async function chapter(c){
 busy=1;ci=c;await fade(1);clearRun();ui("story");music("piano");const b=BASE[c];await setEnv(CHAP[c].id);rain(look.rain);showScene({shot:c%2?"side":"wide",pose:c<1?"slump":"stand",out:b[0],buff:b[1],z:-3});$("chap").hidden=false;$("chap").innerHTML=`<small>${c+1}장</small>${CHAP[c].name}`;await fade(0);await say(CHAP[c].intro);$("chap").hidden=true;
 clearRun();startRun(c,false);busy=0}
async function afterRun(){
 busy=1;const c=ci,g=G_,st=1+(g.hits===0?1:0)+(g.perf>=2?1:0);save.st[c]=Math.max(save.st[c]||0,st);save.ch=Math.max(save.ch,Math.min(4,c+1));store();await fade(1,"#fff2dc",520);clearRun();
 if(c===4){busy=0;return ending(st)}
 ui("story");music("piano");rain(0);showScene({shot:["low","close","low","hero"][c],pose:["stand","hips","stand","win"][c],face:["calm","smile","calm","shout"][c],z:-14,out:hero.out,buff:BASE[c][2]});await fade(0,"#fff2dc",600);await say(CHAP[c].outro);busy=0;result(st,g)}
function result(st,g){state="scene";ui("result");$("rN").textContent=mode?(-g.z|0)+" m":CHAP[ci].name+" 통과";$("stars").innerHTML=mode?"":[0,1,2].map(i=>`<i class="${i<st?"on":""}" style="animation-delay:${.2+i*.22}s"></i>`).join("");$("rS").textContent=mode?`최고 기록 ${save.best} m, 부순 에겐 ${g.sm}개`:`부순 에겐 ${g.sm}개`+(g.hits?`, 부딪힘 ${g.hits}번`:", 한 번도 안 부딪힘");$("next").textContent=mode?"한 번 더":"다음 장";if(!mode)for(let i=0;i<st;i++)snd("star",.7,1+i*.12,.25+i*.22)}
async function lose(){state="lose";G_.lt=0;music(null);snd("lose",.8);buzz(120);await sleep(1500);
 if(G_.endless){const m=-G_.z|0;save.best=Math.max(save.best,m);store()}
 busy=1;await fade(1);const g=G_;clearRun();rain(0);music("piano");showScene({shot:"low",pose:"cry",z:-14,out:hero.out,buff:uBuff.value});await fade(0);busy=0;if(g.endless)return result(0,g);ui("lose")}
async function ending(st){
 busy=1;ui("story");music("piano");showScene({shot:"close",pose:"stand",z:-28,out:"C",buff:1});await fade(0,"#fff2dc",700);await say(["투표용지를 받았다.","그날도 똑같은 종이였다."]);
 scn.shot="low";scn.t=0;await say(["누가 나를 뽑지 않았을까.","한 명은 처음부터 알고 있었다."]);
 scn.shot="close";scn.t=0;await say(["그날, 나는","나를 찍지 않았다."]);
 scn.pose="stamp";$("vote").hidden=false;await new Promise(r=>{$("mine").onclick=()=>{$("mine").onclick=null;r()};if(AUTO)setTimeout(()=>$("mine").click(),600)});$("vote").classList.add("done");snd("stamp",1);buzz(60);await sleep(1500);$("vote").hidden=true;$("vote").classList.remove("done");
 music("run");tiers(3,.05);G_.flash=1;scn.pose="win";scn.face="shout";face("shout");scn.shot="hero";scn.t=0;scn.conf=1;snd("cheer",.9);await say(["득표수, 1.","그걸로 충분했다."]);
 save.end=1;save.st[4]=Math.max(save.st[4]||0,st);store();face("smile");scn.pose="hips";$("fin").hidden=false;$("skip").hidden=false;await new Promise(r=>{const t0=performance.now();tapWait=()=>{if(performance.now()-t0<1500)return;tapWait=null;r()};if(AUTO)setTimeout(()=>tapWait&&tapWait(),1700)});$("fin").hidden=true;$("skip").hidden=true;busy=0;home()}
async function home(){busy=1;await fade(1);clearRun();rain(0);const c=save.end?4:Math.min(4,save.ch);await setEnv(CHAP[c].id);const b=BASE[c];ui("home");music("piano");showScene({shot:"title",pose:save.end?"hips":c?"stand":"slump",face:save.end?"smile":"calm",out:b[0],buff:save.end?1:b[1],z:-14});$("go").textContent=save.end?"다시 처음부터":save.ch||save.st[0]?`${save.ch+1}장 이어하기`:"시작";$("endl").hidden=!save.st[0];$("pick").hidden=!save.st[0];await fade(0);busy=0}
/* ================= 화면(UI) ================= */
const SCR=["home","hud","story","result","lose","pause","chaps"];
function ui(s){for(const k of SCR)$(k).hidden=k!==s;if(s!=="story"){$("skip").hidden=true;$("card").hidden=$("chap").hidden=$("vote").hidden=$("fin").hidden=true;$("say").innerHTML="";tapWait=null}if(s!=="hud")$("ring").hidden=true}
const on=(k,f)=>$(k).addEventListener("click",e=>{e.stopPropagation();audio();if(busy)return;snd("tap",.5);f(e)});
on("go",()=>{if(save.end||!(save.ch||save.st[0])){prologue()}else chapter(save.ch)});on("endl",()=>endless());async function endless(){busy=1;await fade(1);clearRun();await setEnv(CHAP[save.end?pick([0,1,2,3,4]):0].id);startRun(CHAP.findIndex(c=>LOOK[c.id]===look),true);await fade(0);busy=0}
on("pick",()=>{$("list").innerHTML=CHAP.map((c,i)=>`<button data-c="${i}" ${i>save.ch?"disabled":""}><span>${i+1}</span>${i>save.ch?"아직 못 간 곳":c.name}<em>${"●".repeat(save.st[i]||0)}</em></button>`).join("");ui("chaps")});
$("list").addEventListener("click",e=>{const b=e.target.closest("button");if(b&&!b.disabled&&!busy){snd("tap",.5);chapter(+b.dataset.c)}});on("cback",()=>ui("home"));
on("snd",()=>{save.v=save.v?0:1;vol();store()});on("next",()=>mode?endless():chapter(Math.min(4,ci+1)));on("again",()=>mode?endless():chapter(ci));on("rhome",home);on("retry",async()=>{busy=1;await fade(1);await setEnv(CHAP[ci].id);startRun(ci,false);await fade(0);busy=0});on("lhome",home);
let was="";on("pz",()=>{if(state!=="run"&&state!=="fin")return;was=state;state="pause";$("pause").hidden=false;ac&&ac.suspend()});on("rs",()=>{$("pause").hidden=true;state=was;ac&&ac.resume()});on("phome",()=>{ac&&ac.resume();$("pause").hidden=true;home()});
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(state==="run"||state==="fin")$("pz").click();ac&&ac.suspend()}else if(ac&&state!=="pause")ac.resume()});
let dr=null;
addEventListener("pointerdown",e=>{audio();if(e.target.closest("button"))return;if(tapWait){tapWait();return}if(state==="fin"){tapFin();return}if(state==="run")dr={id:e.pointerId,x:e.clientX,tx:G_.tx}});
addEventListener("pointermove",e=>{if(!dr||e.pointerId!==dr.id||state!=="run")return;const k=6.6/Math.min(W,H*.62);G_.tx=cl(dr.tx+(e.clientX-dr.x)*k,-2.55,2.55);if(Math.abs(e.clientX-dr.x)>25)$("tip").hidden=true;if(Math.abs(G_.tx)===2.55){dr.x=e.clientX;dr.tx=G_.tx}});
const up=e=>{if(dr&&e.pointerId===dr.id)dr=null};addEventListener("pointerup",up);addEventListener("pointercancel",up);addEventListener("contextmenu",e=>e.preventDefault());
const keys={};addEventListener("keydown",e=>{audio();keys[e.code]=1;if(e.code==="Space"||e.code==="Enter"){if(tapWait){tapWait();e.preventDefault()}else if(state==="fin"&&!e.repeat){tapFin();e.preventDefault()}}if(e.code==="Escape"&&(state==="run"||state==="fin"))$("pz").click()});addEventListener("keyup",e=>{keys[e.code]=0});

/* ================= 카메라와 반복 ================= */
const cp=new T.Vector3(0,3,6),ct=new T.Vector3(0,1,-4),tp=new T.Vector3,tt=new T.Vector3;let fov=56,tm=0,blink=2,hp={...P0};
function camera(dt){
 const g=G_,pt=cam.aspect<1;let F=pt?60:44,k=9;
 if(state==="scene"){const s=SHOT[scn.shot],u=sm(scn.t/scn.dur),z=scn.z,d=pt?1.12:.92;tp.set(mix(s[0][0],s[2][0],u)*d,mix(s[0][1],s[2][1],u),z+mix(s[0][2],s[2][2],u)*d);tt.set(s[1][0],s[1][1]-(pt?.06:.0),z+s[1][2]);if(scn.shot==="title"){tt.y=pt?1.22:1.0;if(!pt)tt.x=-.7}F=pt?46:36;k=scn.t<.05?1e3:8;scn.t+=dt}
 else if(state==="fin"&&g.fin.done===undefined){const u=sm((g.fin.t+1.1)/.9+g.fin.n);tp.set(mix(0,pt?.75:1.4,u),mix(3.3,2.75,u),g.z+mix(5.2,pt?5.6:4.9,u));tt.set(0,pt?.75:1.15,g.L.end+.4);k=5;F=pt?66:48}
 else if(state==="lose"){tp.set(g.x+1.2,1.6,g.z+3.4);tt.set(g.x,.9,g.z);k=4}
 else{const f=g.fev?1:0;g.fovK=damp(g.fovK||0,f,4,dt);tp.set(g.x*.62,pt?3.7:3.0,g.z+(pt?4.9:4.7));tt.set(g.x*.5,pt?1.05:1.15,g.z-(pt?6.2:6.5));F+=g.fovK*9;k=22}
 const a=1-Math.exp(-k*dt);if(state==="run"||(state==="fin"&&g.fin.done!==undefined)){cp.x=mix(cp.x,tp.x,1-Math.exp(-8*dt));cp.y=mix(cp.y,tp.y,1-Math.exp(-5*dt));cp.z=mix(cp.z,tp.z,1-Math.exp(-(state==="fin"?3:18)*dt))}else cp.lerp(tp,a);ct.lerp(tt,state==="run"?1-Math.exp(-16*dt):a);
 const sh=(g.shake||0);cam.position.copy(cp);cam.position.x+=(Math.random()-.5)*sh*.5;cam.position.y+=(Math.random()-.5)*sh*.5;cam.lookAt(ct);cam.rotateZ((Math.random()-.5)*sh*.04);fov=damp(fov,F,state==="scene"&&scn.t<.1?1e3:7,dt);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 if(g.shake)g.shake=Math.max(0,g.shake-dt*1.6)}
function animate(dt){
 const g=G_;let p,x=g.x||0,z=g.z||0,ry=180,k=14;
 if(state==="run"||state==="pause"&&was==="run"){p=pose("run",g.ph,g.fev?1:0);if(g.punch>0){const u=sm(g.punch/.34)*.85,a=pose("punch",0,.2);for(const q of["sR","eR","aR","chT","hipT"])p[q]=mix(p[q],a[q],u)}if(g.hit>0)p=lerpP(p,pose("hit",0,1-g.hit),Math.min(1,g.hit*2));p.roll-=g.tilt*.35;p.hipT+=g.tilt*.5;ry=180-g.tilt*.6;k=40;if(!g.hit&&hero.fc==="grit"&&g.inv<0)face("calm")}
 else if(state==="fin"||state==="pause"){const f=g.fin;p=g.run?pose("run",g.ph,.4):f.pun<.62?pose("punch",0,f.pun):pose("ready",tm);k=f.pun<.62?40:14}
 else if(state==="lose"){p=pose("cry",tm);k=5}
 else if(state==="scene"&&scn){p=pose(scn.pose,tm);x=0;z=scn.z;ry=0;k=scn.t<.08?1e3:7}
 else return;
 hp=lerpP(hp,p,1-Math.exp(-k*dt));setPose(hp,x,0,z,ry,1+(state==="run"?g.pop*.045:0));
 blink-=dt;if(blink<-.13)blink=fr(1.5,4.5);uFace.value.x=blink<0?.08:1;uFace.value.y=damp(uFace.value.y,hero.fc==="grit"||hero.fc==="shout"?-.02:hero.fc==="smile"?.036:.028,10,dt)}
function ambient(dt){
 const z=state==="scene"&&scn?scn.z:G_.z||0,f=state==="scene"?0:G_.V||0;
 if(look.rain){for(let i=0;i<90;i++){const s=i*7.31,q=((tm*(13+(i%5))+s*3.1)%9);const zz=z+3-((s*1.7+f*tm*.0)%26);qMix.put([Math.sin(s*3.3)*6.5+q*.12,9-q,zz-(f?((tm*f*.5+s)%4):0),.08+f*.0],[.018,.75,1,0],[.86,.93,1,.32])}for(let i=0;i<10;i++){const u=(tm*1.7+i*.37)%1,s=Math.floor(tm*1.7+i*.37)*13.7+i*31.1;qDec.put([Math.sin(s)*3,0,z-3-Math.abs(Math.sin(s*1.9))*14,0],[u*.7,u*.45,0,0],[.85,.95,1,(1-u)*.22])}}
 else if(look===LOOK.mount||look===LOOK.market)for(let i=0;i<16;i++){const s=i*9.17,q=(tm*.55+s)%7;qMix.put([Math.sin(s*2.1)*5+Math.sin(tm*1.1+s)*.7,6-q*.95,z-2-(s*2.3%22),tm*1.5+s],[.13,.09,1,0],look===LOOK.mount?[.95,.52+.1*Math.sin(s),.2,.9]:[1,.93,.75,.35])}
 else for(let i=0;i<14;i++){const s=i*5.7;qAdd.put([Math.sin(s*1.3+tm*.2)*4.5,1+((s+tm*.25)%4),z-2-(s*2.9%20),0],[.09,.09,0,0],look===LOOK.school?[1,.7,.9,.5]:[1,.85,.6,.35])}
 if(scn&&scn.conf&&state==="scene"&&Math.random()<.9)for(let i=0;i<2;i++)part({x:fr(-3,3),y:4.5,z:scn.z+fr(-3,1.6),vx:fr(-.5,.5),vy:-1.2,vr:fr(-7,7),r:fr(0,6),w:.09,h:.055,k:1,c:pick([[1,.4,.2],[1,.85,.3],[.3,.6,1],[1,1,1],[.4,.9,.6]]),l:3.4,add:0})}
let lt=0,slow=0,good=0,frames=0;
function frame(n){
 requestAnimationFrame(frame);const rt=Math.min(.05,(n-lt)/1000||.016),rw=n-lt;lt=n;if(!TT.man)tick(rt,rw)}
function tick(rt,rw){
 tm+=rt;U.uTime.value=tm;const g=G_;let dt=rt;
 if(g.stop>0){g.stop-=rt;dt=rt*.06}else if(g.tT>0)dt=rt*.3;if(g.slow>0){g.slow-=rt;dt=rt*.32}
 const nr=state==="run"?2.4:.1;if(cam.near!==nr){cam.near=nr;cam.updateProjectionMatrix()}
 if(state==="run"){const s=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0);if(s){g.tx=cl(g.tx+s*8*rt,-2.55,2.55);$("tip").hidden=true}stepRun(dt,rt)}else if(state==="fin")stepFin(dt);
 if(state==="pause"){R.render(S,cam);return}
 if(state==="run")heroNumber();
 if(g.flash)g.flash=Math.max(0,g.flash-rt*2.6);U.uFlash.value=g.flash||0;U.uLi.value=state==='scene'?1.75:1.2;
 stepDebris(dt);stepParts(dt);for(let i=floats.length;i--;){const f=floats[i];f.t+=dt;if(f.t>.8){floats.splice(i,1);continue}f.z-=(g.v||0)*dt*.85;number(f.s,f.x,f.y+f.t*1.3,f.z,.38+.14*sm(1-f.t*3),f.c,cl((.8-f.t)*4))}
 ambient(dt);animate(dt);camera(rt);moveChunks(state==="scene"&&scn?scn.z:g.z||0);
 if(state==="run")U.uBend.value.x=damp(U.uBend.value.x,Math.sin(g.z*.011+ci)*.0011*cl(-g.z/60),2,rt);
 qAdd.end();qMix.end();qDec.end();qTxt.end();if(toT>0&&(toT-=rt)<=0)$("toast").className="";
 if(!TT.nr)R.render(S,cam);frames++;
 if(rw>24&&rw<250)slow++;else if(slow>0)slow-=.4;if(slow>45&&cap>5e5&&state==="run"){cap*=.72;slow=0;size()}}
/* ================= 시작 ================= */
const TT=window.TT={man:0,tick,get G(){return G_},get state(){return state},get ci(){return ci},chapter,prologue,ending,home,endless,setEnv,startRun,showScene,tapFin,outfit,face,ui,save,R,cam,uBuff,look:()=>look,AUTO:v=>AUTO=v,busy:()=>busy,RT};
(async()=>{
 await sleep(30);BIN=inflate(raw(PACK));HEAD=JSON.parse(new TextDecoder().decode(BIN.subarray(4,4+new DataView(BIN.buffer,BIN.byteOffset).getUint32(0,true))));
 if(document.fonts)await Promise.all([document.fonts.load("40px BH","가0"),document.fonts.load("20px DH","가")]).catch(()=>{});
 size();buildSky();buildHero();buildThings();buildQuads();vol();hero.out="A";$("load").hidden=true;requestAnimationFrame(t=>{lt=t;frame(t)});await home();window.TTready=1;
})().catch(e=>{console.error(e);$("load").innerHTML="이 기기에서는 3D 화면을 열 수 없어요.<br>크롬이나 사파리 최신 버전으로 열어 주세요."});
})();

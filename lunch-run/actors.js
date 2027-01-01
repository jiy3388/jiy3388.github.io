/* 등장인물과 소품: 점토처럼 빚은 모델에 뼈를 넣고, 학교의 빛을 받아 그린다 */
window.makeActors=(SC,meta,bin)=>{const T=THREE,{U}=SC;
/* ---------- 모델 꺼내기 ---------- */
const geo={};const geom=(name,lod=0)=>{const k=name+lod;if(geo[k])return geo[k];const m=lod?{...meta[name],...meta[name].lod[Math.min(lod,meta[name].lod.length)-1]}:meta[name],G=new T.BufferGeometry(),n=m.nv,vb=bin.slice(m.o,m.o+n*16),i16=new T.InterleavedBuffer(new Int16Array(vb),8),i8=new T.InterleavedBuffer(new Int8Array(vb),16),u8=new T.InterleavedBuffer(new Uint8Array(vb),16);
 G.setAttribute('position',new T.InterleavedBufferAttribute(i16,3,0));G.setAttribute('ao',new T.InterleavedBufferAttribute(i16,1,3,true));G.setAttribute('nn',new T.InterleavedBufferAttribute(i8,3,8,true));G.setAttribute('mt',new T.InterleavedBufferAttribute(u8,1,11));G.setAttribute('ee',new T.InterleavedBufferAttribute(u8,4,12));
 G.setIndex(new T.BufferAttribute(m.w===2?new Uint16Array(bin.slice(m.io,m.io+m.ni*2)):new Uint32Array(bin.slice(m.io,m.io+m.ni*4)),1));G.boundingSphere=new T.Sphere(new T.Vector3(0,.8,0),1.6);return geo[k]=G;};
/* ---------- 빛 ---------- */
const LIGHT=`uniform samplerCube env;uniform float envOn,clipY,hit,glow;uniform vec3 eye;
vec3 E(vec3 d,float l){return envOn>.5?textureLod(env,vec3(-d.x,d.yz),l).rgb:vec3(.4);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
/* 둘레 반사 그림을 흐리게 읽어 은은한 빛으로, 천장 형광등은 부드러운 큰 등으로 */
vec3 shade(vec3 a,vec3 n,vec3 V,float ao,float gl,float sss,float fuzz){float nv=max(dot(n,V),0.),F=pow(1.-nv,5.);vec3 K=normalize(vec3(.28,1.,.18));
 vec3 am=(E(n,5.)*.6+E(normalize(n+vec3(0,.6,0)),6.)*.4);float lum=dot(am,vec3(.33));am=mix(am,vec3(lum),.35);am=max(am,vec3(.17));
 float w=clamp((dot(n,K)+.42)/1.42,0.,1.);w*=w;vec3 key=vec3(1.06,1.01,.94)*w*.62;vec3 l=(am*.82+.06)*mix(ao,1.,.12)+key*mix(ao,1.,.3);
 l+=sss*vec3(.40,.17,.11)*(1.-w)*(.25+.75*ao)*.6;vec3 c=a*l;
 float rim=pow(1.-nv,3.2);c+=rim*(.14+fuzz*.3)*mix(vec3(1.),a*2.,.5)*(E(-V,4.)*.5+.45)*ao;
 vec3 r=reflect(-V,n);c+=(E(r,mix(5.,1.2,gl))*(.02+.32*gl*gl+F*.5*gl)+pow(max(dot(n,normalize(K+V)),0.),mix(12.,160.,gl))*gl*.75)*ao;return c;}`;
const common=()=>({env:U.env,envOn:U.envOn,clipY:U.clipY,eye:U.eye});
/* ---------- 사람 ---------- */
const PV=`in vec3 nn;in float ao,mt;in vec4 ee;uniform mat4 B[15];uniform float S,flut,tm;out vec3 P,N,W;out float A;flat out float K;
void main(){vec3 p=position*S;P=p;K=mt;A=ao;int a=int(ee.x+.5),b=int(ee.y+.5);float w=ee.z/255.;mat4 M=B[a]*(1.-w)+B[b]*w;vec3 q=p;
 if(mt>4.5&&mt<5.5){float t=w*1.6;q+=nn*sin(tm*19.+atan(p.x,p.z)*3.)*.016*t*flut;q.z-=.07*t*flut;}
 vec4 g=modelMatrix*(M*vec4(q,1.));W=g.xyz;N=mat3(modelMatrix)*(mat3(M)*nn);gl_Position=projectionMatrix*viewMatrix*g;}`;
const PF=`precision highp float;in vec3 P,N,W;in float A;flat in float K;out vec4 O;uniform vec3 pal[14];uniform vec3 hd;uniform float blink,mouth,brow,tm,top;uniform vec2 look;${LIGHT}
float el(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}
float aa(float d){float w=fwidth(d);return smoothstep(w,-w,d);}
uniform float fade;void main(){if(fade>.01){vec2 q=mod(floor(gl_FragCoord.xy),4.);float b=mod(q.x*2.+q.y*3.+floor(q.x*.5)*1.+floor(q.y*.5)*3.,8.)/8.+.06;if(fade>b)discard;}int k=int(K+.5);vec3 a=pal[k],n=normalize(N),V=normalize(eye-W);if(dot(n,V)<-.25)n=-n;float gl=.12,ss=0.,fz=.5;
 if(k==0||k==1){ss=.55;gl=.24;fz=.12;a*=.97+.06*vn(P.xy*40.);}
 if(k==0){vec3 q=(P-vec3(0,hd.x,0))/hd.y;a=mix(a,a*vec3(1.05,.84,.82),.35*smoothstep(.02,.0,abs(abs(q.x)-.155)));
  if(q.z>.03){vec2 f=q.xy;float sx=sign(f.x);vec2 m=vec2(abs(f.x),f.y);
   a=mix(a,vec3(.93,.40,.36),.42*exp(-pow(el(m,vec2(.097,-.072),vec2(.036,.022)),2.)));
   a=mix(a,a*vec3(.93,.74,.7),.45*exp(-pow(el(f,vec2(0,-.062),vec2(.016,.006)),2.)));
   float op=max(1.-blink,.04);vec2 c=vec2(.0615,-.02),r=vec2(.0275,.0345*op);vec2 e=m-c;float d=el(m,c,r)-1.;
   a=mix(a,a*.82,.5*smoothstep(.55,.0,d));
   float in_=aa(d);vec3 w=mix(vec3(.97,.965,.95),vec3(.72,.74,.8),smoothstep(.1,1.,e.y/r.y));vec2 ic=vec2((c.x-.002)*sx,c.y+.0015)+look*vec2(.008,.007);float di=el(f,ic,vec2(.0228,.0312));
   vec3 ir=mix(vec3(.30,.155,.075),vec3(.075,.035,.025),smoothstep(-.6,.7,(f.y-ic.y)/.0285));ir=mix(ir,vec3(.02,.012,.012),aa(el(f,ic,vec2(.0105,.0145))-1.));ir*=mix(1.,.35,smoothstep(.78,1.,di));
   w=mix(w,ir,aa(di-1.));w=mix(w,vec3(2.2),aa(el(f,ic+vec2(-.007,.0115),vec2(.0068,.0078))-1.));w=mix(w,vec3(1.1),.8*aa(el(f,ic+vec2(.008,-.012),vec2(.0036,.0042))-1.));
   a=mix(a,w,in_);
   float ly=c.y+r.y*sqrt(max(1.-pow((m.x-c.x)/(r.x*1.1),2.),0.));float lash=abs(f.y-ly-.001)-(.0032+.0042*smoothstep(-.02,.032,m.x-c.x));float lm=step(abs(m.x-c.x-.001),.0292);a=mix(a,vec3(.045,.022,.02),aa(lash)*lm);
   float ll=abs(f.y-(c.y-r.y*sqrt(max(1.-pow((m.x-c.x)/r.x,2.),0.))))-.0009;a=mix(a,vec3(.35,.16,.13),.6*aa(ll)*step(abs(m.x-c.x),.02));
   float by=.040+brow*.012-pow((m.x-.064)/.045,2.)*.008-brow*.16*(.06-m.x);float bd=abs(f.y-by)-.0042*(1.-smoothstep(.02,.036,abs(m.x-.064))*.8);a=mix(a,pal[2]*.85+.02,.9*aa(bd)*step(abs(m.x-.064),.036));
   float mw=.021+.008*mouth;float my=-.0985+pow(f.x/mw,2.)*.0085;float mo=mouth*.022;
   if(mouth>.08){vec2 mq=vec2(f.x/mw,(f.y+.094)/mo);float md=max(length(vec2(mq.x,(mq.y+.15)*1.))-1.,mq.y-.35);float mi=aa(md*.5);vec3 mc=mix(vec3(.36,.05,.05),vec3(.93,.36,.36),smoothstep(-.3,-.75,mq.y));mc=mix(mc,vec3(.98),smoothstep(.1,.16,mq.y));a=mix(a,mc,mi);}
   else{float md=abs(f.y-my)-.0019;a=mix(a,vec3(.5,.15,.13),.9*aa(md)*step(abs(f.x),mw));}
  }}
 if(k==2){vec3 q=P-vec3(0,hd.x,0);float an=atan(q.x,q.z+.02);float tp=smoothstep(.07,.035,length(q.xz+vec2(0.,.02)));float st=vn(vec2(an*46.,q.y*9.))*.6+vn(vec2(an*130.,q.y*14.))*.4;st=mix(st,.5,tp);a*=.7+.6*st;
  vec3 t=normalize(vec3(q.x*.25,-1.,q.z*.25));vec3 tw=normalize(t-n*dot(t,n)+(st-.5)*.28*n);vec3 H=normalize(V+vec3(.2,1.,.15));float th=dot(tw,H);float s1=pow(max(1.-th*th,0.),44.),s2=pow(max(1.-pow(th+.16,2.),0.),14.);
  vec3 c=shade(a,n,V,A,.1,0.,.25);c+=(s1*.15*vec3(1.,.93,.86)+s2*.2*a*3.)*A*(.5+.5*max(n.y,0.)+.2)*(E(n,5.)*.6+.4);O=vec4(mix(c,vec3(1.6,.25,.15),hit*.5)+glow,1);return;}
 if(k==3||k==12){gl=.1;a*=.97+.04*vn(P.xy*260.);n=normalize(n+.05*(vec3(vn(P.xy*30.),vn(P.yz*30.),vn(P.zx*30.))-.5));}
 if(k==4){float kn=abs(fract(atan(P.x,P.z)*16.)-.5);a*=.86+.22*smoothstep(.1,.4,kn);a*=.94+.1*vn(P.xy*300.);fz=.9;gl=.05;if(top<.5){float vy=P.y-hd.z;float e=P.z>-.01?(abs(P.x)-(vy+.12)*.42)*.9:9.;float l1=step(.006,e)*step(e,.0125),l2=step(.0175,e)*step(e,.0235);a=mix(a,pal[10]*1.05,l1);a=mix(a,vec3(.9),l2);
   vec2 tg=vec2(P.x+.062,P.y-(hd.z-.125));if(P.z>0.){float b=max(abs(tg.x)-.021,abs(tg.y)-.0062);if(b<0.){a=vec3(.93,.92,.86);float tx=step(.45,h1(floor(tg*vec2(420.,300.))));if(abs(tg.x)<.015&&abs(tg.y)<.0036)a*=1.-.75*tx;gl=.5;}}}}
 if(k==5){float an=atan(P.x,P.z)/3.14159*11.;float yy=P.y*46.;float u=an*2.;vec2 g=vec2(fract(u*.5),fract(yy*.16));float l1=step(abs(g.x-.5),.17),l2=step(abs(g.y-.5),.2);a=mix(a,a*.45,(l1+l2)*.42);float w1=step(abs(fract(u*.5+.5)-.5),.035),w2=step(abs(fract(yy*.16+.5)-.5),.045);a=mix(a,vec3(.86,.83,.75),max(w1,w2)*.62);a=mix(a,pal[10],step(abs(fract(u*.5+.18)-.5),.02)*.7);float pl=abs(fract(an)-.5)*2.;a*=.72+.34*smoothstep(0.,.35,pl);gl=.08;fz=.6;}
 if(k==6){gl=.16;fz=.4;n=normalize(n+.10*(vec3(vn(P.zy*vec2(18.,34.)),0.,vn(P.xy*vec2(18.,34.)))-.5));if(top<.5&&abs(P.x)>.05){float d=abs(P.z);float s=step(d,.0045)+step(abs(d-.0125),.0032);a=mix(a,vec3(.92),min(s,1.)*step(.088,abs(P.x)));}}
 if(k==9&&top<.5){float z=(P.z-.055+.25*(P.y-.04))/.031;float s=step(abs(abs(z)-.52),.15)+step(abs(z),.15);a=mix(a,vec3(.94),min(s,1.));gl=.35;}
 if(k==9&&top>.5)gl=.55;if(k==8)gl=.35;if(k==10){gl=.4;fz=.5;}if(k==11)gl=1.;if(k==13)gl=.7;
 vec3 c=shade(a,n,V,A,gl,ss,fz);O=vec4(mix(c,vec3(1.6,.25,.15),hit*.5)+glow,1);}`;
const lin=h=>{const c=new T.Color(h);return new T.Vector3(c.r**2.2,c.g**2.2,c.b**2.2);};
const LOOK={skin:['#f6cdb0','#efbf9f','#f3c8a8','#e6b08d'],hair:['#2a1a15','#17120f','#3a2319','#4a2c1d'],vest:['#26365f','#26365f','#26365f','#7d2536'],sweat:['#26365f','#8a8f98','#d8d2c4','#2f4f48']};
const pal=(o={})=>[o.skin||'#f9d9c3',o.skin||'#f9d9c3',o.hair||'#2a1a15',o.shirt||'#f7f6f1',o.vest||'#26365f',o.skirt||'#3c5488',o.pants||'#232c49',o.sock||'#fbfaf6',o.sole||'#1d2b57',o.shoe||'#24418f',o.rib||'#c8283c','#d9dde0',o.apron||'#fbfbf8','#221d1c'].map(lin);
const SHp=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.45,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const shG=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const blob=(w,d,o)=>{const m=new T.Mesh(shG,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,uniforms:{a:{value:SHp},o:{value:o},clipY:U.clipY},vertexShader:'varying vec2 v;varying float y;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec2 v;varying float y;uniform sampler2D a;uniform float o,clipY;void main(){if(clipY>-50.)discard;gl_FragColor=vec4(.02,.015,.03,texture2D(a,v).a*o);}'}));m.scale.set(w,1,d);m.renderOrder=1;return m;};
/* 관절 값. 단위는 라디안. 앞으로 = 음수 */
const Z0={hy:0,hx:0,hr:0,hz:0,cx:0,cy:0,cz:0,nx:0,ny:0,nz:0,aL:0,aR:0,oL:.24,oR:.24,eL:.3,eR:.3,tL:0,tR:0,lL:0,lR:0,sL:.02,sR:.02,kL:0,kR:0,fL:0,fR:0,px:.1,pz:0,rx:0};
const person=(model,look={},x={})=>{const m=meta[model],J=m.J.map(a=>new T.Vector3(...a)),root=new T.Group(),B=Array.from({length:15},()=>new T.Matrix4()),tall=model==='teacher'||model==='cook';
 const uni={...common(),B:{value:B},S:{value:m.s},flut:{value:0},tm:{value:0},pal:{value:pal(look)},hd:{value:new T.Vector3(m.hc,m.hs,J[2].y-.055)},blink:{value:0},mouth:{value:0},brow:{value:0},look:{value:new T.Vector2()},top:{value:tall?1:0},hit:{value:0},glow:{value:0},fade:{value:0}};
 const mesh=new T.Mesh(geom(model),new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:PV,fragmentShader:PF,uniforms:uni,side:T.DoubleSide}));mesh.frustumCulled=false;root.add(mesh);const s1=blob(.62,.5,.62),s2=blob(.24,.34,.5),s3=blob(.24,.34,.5);root.add(s1,s2,s3);root.scale.setScalar(x.scale||1);
 const c={...Z0},W=B.map(()=>new T.Matrix4()),e=new T.Euler(),t=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),ax=new T.Vector3(),one=new T.Vector3(1,1,1),v=new T.Vector3(),PAR=[-1,0,1,1,3,1,5,0,7,8,0,10,11,2,13];
 const bind=J.map(j=>new T.Matrix4().makeTranslation(-j.x,-j.y,-j.z));let air=0,seed=Math.random()*9;
 const bone=(i,Q)=>{const p=PAR[i];v.copy(J[i]);if(p>=0)v.sub(J[p]);t.compose(v,Q,one);p<0?W[i].copy(t):W[i].multiplyMatrices(W[p],t);};
 const eu=(a,b,d,o='XYZ')=>q.setFromEuler(e.set(a,b,d,o));
 let lv=0;const api={root,uni,c,m,model,mesh,lod(n){if(n===lv)return;lv=n;mesh.geometry=m.lod?geom(model,n):mesh.geometry;s2.visible=s3.visible=n<2;},
  pose(p,k=1){for(const n in Z0){const g=p[n]??Z0[n];c[n]+=(g-c[n])*k;}},
  update(tm,dt){uni.tm.value=tm;const b=((tm+seed)%3.4);uni.blink.value=Math.max(api.shut||0,b<.14?Math.sin(b/.14*Math.PI):0);
   const y0=J[0].y;eu(c.hx,c.hr,c.hz);v.copy(J[0]);v.y+=c.hy;t.compose(v,q,one);W[0].copy(t);
   bone(1,eu(c.cx,c.cy,c.cz));bone(2,eu(c.nx-c.hx*.6-c.cx*.75,c.ny-c.hr*.6-c.cy*.7,c.nz));
   for(const s of[1,-1]){const L=s>0,i=L?3:5;q.setFromEuler(e.set(c[L?'aL':'aR'],0,0));q2.setFromEuler(e.set(0,0,(-.525+c[L?'oL':'oR'])*s));q.multiply(q2);q2.setFromEuler(e.set(0,c[L?'tL':'tR']*s,0));q.premultiply(q2);bone(i,q);ax.set(-.86,-.5*s,0).normalize();bone(i+1,q2.setFromAxisAngle(ax,c[L?'eL':'eR']));
    const g=L?7:10;bone(g,eu(c[L?'lL':'lR'],0,c[L?'sL':'sR']*s));bone(g+1,eu(c[L?'kL':'kR'],0,0));bone(g+2,eu(c[L?'fL':'fR'],0,0));}
   bone(13,eu(c.px,0,c.pz));bone(14,eu(c.px*.7,0,c.pz*1.2));for(let i=0;i<15;i++)B[i].multiplyMatrices(W[i],bind[i]);
   mesh.rotation.x=c.rx;
   for(const [s,i] of[[s2,9],[s3,12]]){v.setFromMatrixPosition(W[i]);s.position.set(v.x,.012-(api.lift||0),v.z+.03);s.material.uniforms.o.value=.55*Math.max(0,1-(v.y-.07+(api.lift||0))*4);}
   s1.position.set(0,.01-(api.lift||0),0);s1.material.uniforms.o.value=.5*Math.max(.15,1-(api.lift||0)*.8);}};return api;};
/* ---------- 몸짓 ---------- */
const sin=Math.sin,cos=Math.cos,mx=Math.max;
const POSE={
 stand:(t,s=0)=>({hy:-.004+.004*sin(t*2.1+s),cx:.02*sin(t*2.1+s),ny:.15*sin(t*.7+s),aL:.03*sin(t*1.7),aR:-.03*sin(t*1.7),eL:.22,eR:.22}),
 run:(p,g=1)=>{const s=sin(p),c=cos(p),f=u=>.22+.92*u;return {hy:-.035+.055*Math.abs(cos(p+.35)),hx:.13*g,hr:-.16*s,hz:.035*c,cx:.13*g,cy:.34*s,nx:-.02,lL:-f(s),lR:-f(-s),kL:.22+1.55*mx(0,cos(p-.25))**1.3,kR:.22+1.55*mx(0,-cos(p-.25))**1.3,fL:-.1+.5*mx(0,-s),fR:-.1+.5*mx(0,s),aL:.95*s-.1,aR:-.95*s-.1,oL:.20,oR:.20,eL:1.45-.35*s,eR:1.45+.35*s,px:-.75-.28*sin(p*2+.6),pz:.28*sin(p+.5)};},
 walk:(p,g=1)=>{const s=sin(p),c=cos(p);return {hy:-.012+.014*Math.abs(c),hr:-.08*s,cx:.03,cy:.12*s,lL:-.06-.44*s*g,lR:-.06+.44*s*g,kL:.1+.7*mx(0,c)*g,kR:.1+.7*mx(0,-c)*g,fL:.1*s,fR:-.1*s,aL:.42*s*g,aR:-.42*s*g,eL:.35,eR:.35,px:-.05-.08*sin(p*2)};},
 /* 선생님 앞 경보: 뛰는 건 아닌데 누가 봐도 급하다 */
 sneak:p=>{const s=sin(p),c=cos(p);return {hy:-.03+.02*Math.abs(c),hr:-.34*s,hz:.13*c,hx:-.03,cx:.02,cy:.42*s,cz:-.1*c,nx:-.08,lL:-.5*s-.05,lR:.5*s-.05,kL:.04+.55*mx(0,c),kR:.04+.55*mx(0,-c),fL:-.25*s,fR:.25*s,aL:.75*s,aR:-.75*s,oL:.42,oR:.42,eL:1.75,eR:1.75,px:-.1-.2*sin(p*2),pz:.3*s};},
 jump:u=>({hy:.02,hx:.12,cx:.05,lL:-1.35,kL:1.5,lR:-.25,kR:1.25,fR:.5,aL:-.5,aR:-2.5,oL:.9,oR:.5,eL:.9,eR:.5,px:.5-1.2*u,nx:-.1}),
 slide:t=>({hy:-.47,hx:-.62,cx:-.12,nx:.35,lL:-1.0,kL:.12,fL:-.3,lR:-1.25,kR:1.75,aL:.9,oL:.75,eL:.35,aR:-1.9,oR:.5,eR:.5,px:-1.1,rx:0}),
 trip:u=>{const k=sin(Math.min(u,1)*Math.PI);return {hy:-.06-.1*k,hx:.35+.5*k,cx:.3*k,lL:-.9+.9*u,kL:.5+k*.5,lR:.35,kR:.9*k,aL:-2.1+u,aR:-1.7+u,oL:1.,oR:1.1,eL:.35,eR:.4,nx:-.45,px:.8};},
 slip:t=>({hy:-.07,hx:-.22,hz:.16*sin(t*13),cz:-.3*sin(t*13),lL:-.5+.2*sin(t*17),lR:.1-.2*sin(t*17),kL:.5,kR:.5,aL:-1.3+.9*sin(t*19),aR:-1.3-.9*sin(t*19),oL:1.35,oR:1.35,eL:.3,eR:.3,nx:.1,px:-.5}),
 caught:t=>({hy:-.02,hx:.0,cx:.28,nx:.38+.03*sin(t*3),aL:-.42,aR:-.42,oL:.02,oR:.02,eL:.75,eR:.75,tL:-.35,tR:-.35,lL:0,lR:0,px:.2}),
 dash:p=>{const r=POSE.run(p);return {...r,hx:.34,cx:.2,nx:-.25,aL:1.25,aR:1.25,oL:.5,oR:.5,eL:.1,eR:.1,px:-1.35};},
 cheer:t=>{const j=Math.abs(sin(t*7));return {hy:j*.17-.03*(1-j),aL:-2.85,aR:-2.85,oL:.45+.15*sin(t*14),oR:.45-.15*sin(t*14),eL:.25,eR:.25,lL:-.3*j,lR:-.2*j,kL:.75*j,kR:.6*j,nx:-.15,cz:.08*sin(t*7),px:.6-j*1.3};},
 sad:t=>({hy:-.035,hx:.06,cx:.34,nx:.42,ny:.08*sin(t*1.3),aL:-.1,aR:-.1,oL:.05,oR:.05,eL:.12,eR:.12,lL:-.1,lR:-.1,kL:.2,kR:.2}),
 chat:(t,s=0)=>({hz:.03*sin(t*.9+s),hy:-.004,cx:.02,cy:.12*sin(t*1.1+s),ny:.3*sin(t*.8+s),nx:.1*sin(t*2.4+s),aL:-.55-.3*mx(0,sin(t*2.2+s)),eL:1.3,tL:-.2,aR:-.25-.2*mx(0,sin(t*1.7+s+2)),eR:1.1,oL:.3,oR:.3}),
 phone:p=>({...POSE.walk(p),nx:.42,aR:-.75,eR:1.45,tR:-.25,oR:.15}),
 hold:(t,s)=>({hy:-.006,aL:-1.5,aR:-1.5,eL:.35,eR:.35,oL:.1,oR:.1,ny:.5*s,cx:.02*sin(t*2)}),
 whistle:t=>({hx:.03,cx:.06,nx:.05,aR:-1.35,eR:1.75,tR:-.55,oR:.2,aL:-1.55+.08*sin(t*9),oL:.15,eL:.1}),
 guard:t=>({cx:-.03,nx:.06,ny:.32*sin(t*1.1),aL:-.45,aR:-.45,eL:1.9,eR:1.9,tL:-.75,tR:-.75,oL:.35,oR:.35,hy:.003*sin(t*2)}),
 scold:t=>({hx:.09,cx:.08,nx:.12,ny:.1*sin(t*5),aL:-.2,eL:1.7,oL:.9,tL:.3,aR:-1.25+.16*sin(t*11),eR:.45,oR:.1}),
 sit:t=>({hy:-.24,lL:-1.5,lR:-1.5,kL:1.5,kR:1.5,aL:-.75,aR:-.75,eL:.95,eR:.95,tL:-.25,tR:-.25,cx:.12+.01*sin(t*2),nx:.18}),
 queue:(t,s)=>({hy:-.004,hz:.04*sin(t*1.3+s),ny:.25*sin(t*.9+s*2),cx:.03,aL:-.05,aR:-.05,eL:.3,eR:.3}),
 serve:t=>({cx:.16,nx:.22,aR:-.95+.25*sin(t*3),eR:.9+.2*sin(t*3),aL:-.6,eL:1.1,tL:-.2}),
 tray:t=>({hy:.004*sin(t*2),aL:-.62,aR:-.62,eL:1.12,eR:1.12,tL:-.28,tR:-.28,oL:.18,oR:.18,nx:.16,cx:-.02})};
/* ---------- 소품 ---------- */
const DV=`in vec3 nn;in float ao,mt;in vec4 ee;uniform float S;out vec3 P,N,W;out float A;out vec4 C;
void main(){vec3 p=position*S;P=p;A=ao;C=ee/255.;mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec4 g=M*vec4(p,1.);W=g.xyz;N=mat3(M)*nn;gl_Position=projectionMatrix*viewMatrix*g;}`;
const DF=`precision highp float;in vec3 P,N,W;in float A;in vec4 C;out vec4 O;uniform float milk;${LIGHT}
void main(){vec3 a=pow(C.rgb,vec3(2.2)),n=normalize(N),V=normalize(eye-W);float gl=C.a;
 if(milk>.5){float y=P.y;vec3 g=vec3(.02,.33,.62);if(y<.055||abs(y-.165)<.004)a=g;if(abs(P.x)>abs(P.z)){float d=length((vec2(P.z,y)-vec2(0.,.11))/vec2(.042,.036));a=mix(a,g,smoothstep(1.02,.98,d));d=length((vec2(P.z,y)-vec2(0.,.108))/vec2(.016,.021))+max(0.,(y-.108))*9.;a=mix(a,vec3(1.),smoothstep(1.05,.95,d));}else{float s=step(.5,fract((y+P.x*.5)*22.));if(y>.06&&y<.155)a=mix(vec3(.95),vec3(.55,.8,.95),s);}}
 a*=.95+.1*vn(P.xz*60.+P.y*40.);O=vec4(shade(a,n,V,A,gl,0.,.1)+glow*vec3(.8,.95,1.2)*(.3+pow(1.-max(dot(n,V),0.),2.)),1);}`;
const pmat=(name,g=0)=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:DV,fragmentShader:DF,uniforms:{...common(),S:{value:meta[name].s},hit:{value:0},glow:{value:g},milk:{value:name==='milk'?1:0}}});
const mats={};const prop=(name,sw=.7,sd=.7)=>{const g=new T.Group(),m=new T.Mesh(geom(name),mats[name]||(mats[name]=pmat(name,name==='milk'?.5:0)));m.frustumCulled=false;g.add(m);g.body=m;if(sw){const b=blob(sw,sd,.75);b.position.y=.008;g.add(b);g.sh=b;}return g;};
/* 그림이 붙는 판 (현수막, 식권, 말풍선) */
const tex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;return t;};
const card=(t,o={})=>new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,transparent:!!o.tr,depthWrite:!o.tr,uniforms:{...common(),a:{value:t},hit:{value:0},glow:{value:o.glow||0},tm:{value:0},wave:{value:o.wave||0}},vertexShader:`out vec2 v;out vec3 W,N;uniform float tm,wave;void main(){v=uv;vec3 p=position;mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
float w=sin(p.x*3.2+tm*3.)*.5+sin(p.x*7.1-tm*4.3)*.25;p.z+=w*wave*(1.-uv.y*.55);vec3 n=normalize(vec3(-cos(p.x*3.2+tm*3.)*wave*1.6,0.,1.));vec4 g=M*vec4(p,1.);W=g.xyz;N=mat3(M)*n;gl_Position=projectionMatrix*viewMatrix*g;}`,
 fragmentShader:`precision highp float;in vec2 v;in vec3 W,N;out vec4 O;uniform sampler2D a;${LIGHT}
void main(){vec2 u=v;if(!gl_FrontFacing)u.x=1.-u.x;vec4 t=texture(a,u);if(t.a<.35)discard;vec3 n=normalize(N),V=normalize(eye-W);if(dot(n,V)<0.)n=-n;vec3 b=pow(t.rgb,vec3(2.2));O=vec4(shade(b,n,V,1.,.35,0.,.2)+b*glow,${o.tr?'t.a':'1.'});}`});
return {meta,geom,person,POSE,LOOK,prop,pmat,blob,tex,card,lin,SHp};};

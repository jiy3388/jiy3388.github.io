// 그림 도구: 햇빛과 그늘, 모델 읽기, 하늘, 빛번짐
'use strict';
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},TAU=Math.PI*2,mod=(a,n)=>((a%n)+n)%n;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C3=c=>{c=new THREE.Color(c);return c.setRGB(...[c.r,c.g,c.b].map(x=>x*x*(x*.305+.682)+x*.0125))};
const G={geo:{},q:2};
const tx1=()=>{const t=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat);t.needsUpdate=true;return t};
G.U={time:{value:0},expo:{value:1},tex:{value:null},sunD:{value:V3(.4,.7,.3).normalize()},sunC:{value:C3('#ffffff')},ambU:{value:C3('#9fc0e8')},ambD:{value:C3('#8a7a60')},fogC:{value:C3('#c8dcec')},fogS:{value:C3('#ffe8c0')},fogK:{value:new THREE.Vector4(.004,0,40,1)},
 shT:{value:tx1()},shM:{value:new THREE.Matrix4()},shK:{value:0},shS:{value:1024},lmT:{value:tx1()},lmB:{value:new THREE.Vector4(0,0,.001,0)},wet:{value:0},caK:{value:0},kl:{value:new THREE.Vector4(0,-99,0,1)},klC:{value:new THREE.Color(0,0,0)}};
G.noise=()=>{const S=256,R=rng(7),o=new Uint8Array(S*S*4),grid=n=>{const g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=R();return(x,y)=>{x*=n;y*=n;const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),q=v*v*(3-2*v),h=(i,j)=>g[((j%n+n)%n)*n+((i%n+n)%n)];return lerp(lerp(h(a,b),h(a+1,b),s),lerp(h(a,b+1),h(a+1,b+1),s),q)}};
 const g1=[grid(4),grid(8),grid(16),grid(32),grid(64)],g2=[grid(5),grid(11),grid(23),grid(47)],P=[];for(let i=0;i<64;i++)P.push([((i%8)+.12+.76*R())/8,((i/8|0)+.12+.76*R())/8,R()]);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S;let a=0,w=.5;for(const g of g1){a+=g(u,v)*w;w*=.5}let b=0;w=.53;for(const g of g2){b+=g(u,v)*w;w*=.5}let f1=9,f2=9,id=0;const uu=u+.01*Math.sin(v*TAU*3),vv=v+.01*Math.sin(u*TAU*4);for(const p of P){let dx=Math.abs(uu-p[0])%1,dy=Math.abs(vv-p[1])%1;dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);const q=Math.hypot(dx,dy);if(q<f1){f2=f1;f1=q;id=p[2]}else if(q<f2)f2=q}
  const i=(y*S+x)*4;o[i]=a*255;o[i+1]=b*255;o[i+2]=255*clamp((f2-f1)*13);o[i+3]=id*255}
 const n=new THREE.DataTexture(o,S,S,THREE.RGBAFormat);n.wrapS=n.wrapT=THREE.RepeatWrapping;n.minFilter=THREE.LinearMipmapLinearFilter;n.magFilter=THREE.LinearFilter;n.generateMipmaps=true;n.anisotropy=8;n.needsUpdate=true;G.U.tex.value=n};
G.COMMON=`
precision highp float;
#define SOFT
uniform float time,expo,shK,shS,wet,caK;uniform sampler2D tex,shT,lmT;uniform vec3 sunD,sunC,ambU,ambD,fogC,fogS,klC;uniform vec4 fogK,lmB,kl;uniform mat4 shM;
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
vec3 tone(vec3 c){c*=expo;c=(c*(2.51*c+.02))/(c*(2.43*c+.62)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
float shd(vec3 w){if(shK<.5)return 1.;vec3 p=(shM*vec4(w,1.)).xyz*.5+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 1.;
 vec2 t=p.xy*shS-.5;float z=p.z-.0011;const vec3 K=vec3(1.,1./255.,1./65025.);
#ifdef SOFT
 t+=.5;vec2 f=fract(t);t=(floor(t)+.5)/shS;float e=1./shS;vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);float r=0.;
 for(int j=0;j<3;j++){float y=t.y+e*(float(j)-1.);vec3 s=vec3(dot(texture2D(shT,vec2(t.x-e,y)).rgb,K),dot(texture2D(shT,vec2(t.x,y)).rgb,K),dot(texture2D(shT,vec2(t.x+e,y)).rgb,K));r+=dot(step(vec3(z),s),wx)*(j==0?wy.x:j==1?wy.y:wy.z);}return smoothstep(0.,1.,r*.25);
#else
 vec2 f=fract(t);t=(floor(t)+.5)/shS;vec2 e=vec2(1./shS,0.);
 vec4 s=vec4(dot(texture2D(shT,t).rgb,K),dot(texture2D(shT,t+e).rgb,K),dot(texture2D(shT,t+e.yx).rgb,K),dot(texture2D(shT,t+e.xx).rgb,K));s=step(vec4(z),s);return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y);
#endif
}
vec3 lmap(vec3 w,vec3 n){vec2 u=(w.xz-lmB.xy)*lmB.z;if(lmB.w<.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);vec4 c=texture2D(lmT,u);float y=c.a*255.-60.;return c.rgb*c.rgb*2.2*(1.-clamp(abs(w.y-y-1.)/7.,0.,1.))*(.65+.35*n.y);}
float caus(vec3 w){vec2 p=w.xz*.06+w.y*.04;float a=1.-texture2D(tex,p+time*vec2(.011,.007)).b,b=1.-texture2D(tex,p*1.13-time*vec2(.009,.012)+.37).b;return pow(min(a,b),3.)*2.5;}
vec3 light(vec3 n,vec3 w,float s){float d=dot(n,sunD);vec3 l=mix(ambD,ambU,n.y*.5+.5)+sunC*s*smoothstep(-.12,1.,d)*1.05;
 l+=lmap(w,n);vec3 q=kl.xyz-w;float r=length(q);r=clamp(1.-r/kl.w,0.,1.);l+=klC*r*r*(.4+.6*max(dot(n,normalize(q)),0.));if(caK>0.)l+=ambU*caK*caus(w)*clamp(n.y+.5,0.,1.);return l;}
vec3 fog(vec3 c,vec3 w){vec3 v=w-cameraPosition;float r=length(v);v/=r;float h=exp(-max(w.y-fogK.y,0.)/fogK.z);float f=(1.-exp(-pow(r*fogK.x,1.35)))*mix(1.,h,.55)*fogK.w;float s=pow(max(dot(v,sunD),0.),5.);return mix(c,mix(fogC,fogS,s),clamp(f,0.,1.));}
`;
// 모델 재질. 알파: 0 보통, 0.02~0.2 잎(색 입히기, 흔들림), 0.3 넘으면 스스로 빛남
G.mat=(d={},o={})=>new THREE.ShaderMaterial({uniforms:Object.assign({},G.U,{hit:{value:0},hitC:{value:new THREE.Color(1,1,1)},glow:{value:1},alpha:{value:1},spin:{value:0}},o.u),defines:d,side:o.side||THREE.FrontSide,transparent:!!o.t,depthWrite:!o.t,
 vertexShader:G.COMMON+`
attribute vec4 color;varying vec3 vC,vN,vW;varying float vG;
void main(){vec3 p=position,n=normal;
#ifdef USE_INSTANCING
 mat4 m=modelMatrix*instanceMatrix;
#else
 mat4 m=modelMatrix;
#endif
 vec4 w=m*vec4(p,1.);float a=color.a;vC=lin(color.rgb);
 if(a>.015&&a<.25){
#ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
#endif
  float s=sin(time*1.6+w.x*.35+w.z*.3)+.5*sin(time*3.1+w.x*.9);w.x+=s*.035*p.y;w.z+=s*.02*p.y;a=0.;}
#ifdef FLAG
 {float k=clamp(FLAG,0.,1.);w.xyz+=mat3(m)*vec3(0.,0.,sin(time*5.+p.x*3.+p.y*1.3+m[3].x)*.16*k);}
#endif
 vN=normalize(mat3(m)*n);vW=w.xyz;vG=a;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:G.COMMON+`
varying vec3 vC,vN,vW;varying float vG;uniform float hit,glow,alpha;uniform vec3 hitC;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(cameraPosition-vW);float s=shd(vW+n*.25);vec3 c=vC*light(n,vW,s);float f=1.-clamp(dot(n,v),0.,1.);
 c+=(ambU*.4+sunC*.2*s)*pow(f,3.5)*(.25+.75*clamp(n.y+.5,0.,1.))*(.25+vC);
#ifdef SHINY
 {vec3 h=normalize(sunD+v);float q=max(dot(n,h),0.);c+=sunC*s*(pow(q,60.)*.9+pow(q,12.)*.1);vec3 r=reflect(-v,n);c+=mix(ambD,ambU*1.4,smoothstep(-.1,.5,r.y))*(.02+.3*pow(f,4.));c+=ambU*.06*pow(f,2.);}
#endif
#ifdef ICE
 c+=ambU*.35*(1.-f)*vC+vec3(.1,.35,.5)*pow(f,1.5);
#endif
 c=mix(c,vC*2.4+.05,clamp(vG,0.,1.)*glow);c=mix(c,hitC*1.5,hit);
 gl_FragColor=vec4(tone(fog(c,vW)),alpha);}`});
G.depth=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`void main(){
#ifdef USE_INSTANCING
 vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
#else
 vec4 w=modelMatrix*vec4(position,1.);
#endif
 gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`void main(){vec3 e=fract(gl_FragCoord.z*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(e,1.);}`});
// 온 길의 그림자를 한 번만 굽는다
G.shadow=(r,scene,box,size)=>{const c=box.getCenter(V3()),R=box.getSize(V3()).length()/2,cam=new THREE.OrthographicCamera(-R,R,R,-R,1,R*2+200);cam.position.copy(c).addScaledVector(G.U.sunD.value,R+100);cam.up.set(0,1,.01);cam.lookAt(c);cam.updateMatrixWorld();
 // 네모를 햇빛 방향에서 본 크기에 꼭 맞추기
 const iv=cam.matrixWorldInverse.copy(cam.matrixWorld).invert(),b=new THREE.Box3();for(let i=0;i<8;i++)b.expandByPoint(V3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).applyMatrix4(iv));cam.left=b.min.x;cam.right=b.max.x;cam.bottom=b.min.y;cam.top=b.max.y;cam.near=Math.max(.1,-b.max.z-5);cam.far=-b.min.z+5;cam.updateProjectionMatrix();
 if(G.sh)G.sh.dispose();const t=G.sh=new THREE.WebGLRenderTarget(size,size,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const pc=r.getClearColor(new THREE.Color()).clone(),pa=r.getClearAlpha();r.setClearColor(0xffffff,1);r.setRenderTarget(t);r.clear();scene.overrideMaterial=G.depth;r.render(scene,cam);scene.overrideMaterial=null;r.setRenderTarget(null);r.setClearColor(pc,pa);
 G.U.shT.value=t.texture;G.U.shM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);G.U.shK.value=1;G.U.shS.value=size};
G.load=async(url,prog)=>{const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const total=+r.headers.get('content-length')||0;let buf;
 if(r.body&&prog){const rd=r.body.getReader(),cs=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;cs.push(value);n+=value.length;prog(Math.min(1,n/(total||3e6)))}const u=new Uint8Array(n);n=0;for(const c of cs){u.set(c,n);n+=c.length}buf=u.buffer}else buf=await r.arrayBuffer();
 const hl=new Uint32Array(buf,0,1)[0],hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)).trim()),b=4+hl;
 for(const k in hd){const h=hd[k],q=new Uint16Array(buf,b+h.o,h.v*4),n=new Int8Array(buf,b+h.o+h.v*8,h.v*4),c=new Uint8Array(buf,b+h.o+h.v*12,h.v*4),ix=new Uint16Array(buf,b+h.o+h.v*16,h.i),p=new Float32Array(h.v*3);for(let i=0;i<h.v;i++)for(let j=0;j<3;j++)p[i*3+j]=h.lo[j]+q[i*4+j]/65535*h.s[j];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));g.setAttribute('color',new THREE.BufferAttribute(c,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=new THREE.Sphere(V3(h.lo[0]+h.s[0]/2,h.lo[1]+h.s[1]/2,h.lo[2]+h.s[2]/2),Math.hypot(...h.s)/2);g.size=h.s;g.lo=h.lo;G.geo[k]=g}};
// 하늘: 빛깔, 구름, 먹빛 산줄기, 별, 오로라, 은하수, 달
G.sky=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:Object.assign({},G.U,{a:{value:C3('#3a86d8')},b:{value:C3('#a8d4f0')},cl:{value:new THREE.Vector4(.5,.5,0,0)},clC:{value:C3('#ffffff')},mt:{value:new THREE.Vector4(.16,0,0,1)},m1:{value:C3('#8fb0c8')},m2:{value:C3('#4f7f78')},nt:{value:new THREE.Vector4(0,0,0,0)},moon:{value:new THREE.Vector4(0,.4,1,0)}}),
 vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:G.COMMON+`varying vec3 d;uniform vec3 a,b,clC,m1,m2;uniform vec4 cl,mt,nt,moon;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 v=normalize(d);float y=v.y;float az=atan(v.x,v.z)/6.28318;float sd=max(dot(v,sunD),0.);
 vec3 hz=mix(fogC,fogS,pow(sd,5.));vec3 c=mix(hz,b,smoothstep(0.,.18,y));c=mix(c,a,smoothstep(.1,.75,y));
 if(nt.x>0.){vec2 g=vec2(az*260.,y*120.);vec2 i=floor(g);float r=h21(i);vec2 o=fract(g)-.5-(vec2(h21(i+3.),h21(i+7.))-.5)*.7;float tw=.6+.4*sin(time*2.+r*60.);c+=nt.x*step(.86,r)*smoothstep(.12,0.,length(o*vec2(1.,1.)))*tw*(r-.8)*9.*smoothstep(0.,.2,y)*mix(vec3(.7,.85,1.),vec3(1.,.85,.7),h21(i+9.));}
 if(nt.y>0.){vec3 ax=normalize(vec3(.55,.62,-.3));float k=dot(v,ax);vec2 u=vec2(atan(v.z,v.x)*.6,v.y*1.3);float n1=texture2D(tex,u*.7).r,n2=texture2D(tex,u*1.9+.3).g;float m=exp(-pow((k+(n1-.5)*.35)*4.2,2.));float dk=smoothstep(.45,.7,n2)*exp(-pow((k-.02)*9.,2.));c+=nt.y*m*(mix(vec3(.16,.2,.62),vec3(.95,.55,.85),n2)*(.35+n1*.9)+vec3(.9,.8,.6)*pow(m,4.)*.35)*(1.-dk*.7);vec2 g=u*210.;vec2 i=floor(g);float r=h21(i);c+=nt.y*m*step(.8,r)*smoothstep(.3,0.,length(fract(g)-.5))*.8;}
 if(nt.z>0.){for(int i=0;i<3;i++){float f=float(i);float x=az*(7.+f*3.)+f*.37;float n=texture2D(tex,vec2(x*.11+time*.006,f*.3)).r;float base=.16+f*.1+(n-.5)*.36;float h=(y-base);float str=texture2D(tex,vec2(x*.9+time*.012,.2*f)).g;float e=smoothstep(0.,.02,h)*exp(-h*(7.-f))*(.25+str*1.1);c+=nt.z*e*mix(vec3(.12,1.,.55),vec3(.55,.3,1.),clamp(h*3.2,0.,1.))*.8;}}
 if(moon.w>0.){vec3 mp=normalize(vec3(moon.x,.42,moon.z));float k=dot(v,mp);float R=moon.w;float q=acos(clamp(k,-1.,1.))/R;vec3 t=normalize(cross(mp,vec3(0.,1.,0.)));vec2 u=vec2(dot(v,t),dot(v,cross(t,mp)))/R;
  float cr=texture2D(tex,u*.16+.5).r,c2=texture2D(tex,u*.33+.1).g;vec3 mc=mix(vec3(1.25,1.12,.82),vec3(.86,.76,.62),smoothstep(.42,.66,cr)*.8+.2*c2);c=mix(c,mc,smoothstep(1.,.985,q));c+=vec3(1.,.82,.5)*(exp(-max(q-1.,0.)*2.2)*.3+exp(-max(q-1.,0.)*.7)*.1)*step(1.,q);}
 c+=sunC*(pow(sd,900.)*6.+pow(sd,60.)*.18+pow(sd,8.)*.08)*mt.w;
 if(cl.x>0.&&y>.0){vec2 p=v.xz/(y+.16);float n=texture2D(tex,p*.07+time*.0012).r*.62+texture2D(tex,p*.21+.2+time*.002).g*.3+texture2D(tex,p*.6).r*.1;float n2=texture2D(tex,(p+sunD.xz*.5)*.07+time*.0012).r*.62+texture2D(tex,(p+sunD.xz*.5)*.21+.2+time*.002).g*.3;float k=smoothstep(1.-cl.y-.12,1.-cl.y+.16,n)*smoothstep(.0,.2,y)*cl.x;vec3 cc=clC*(.78+.6*clamp((n-n2)*3.+.3,0.,1.))+fogS*pow(sd,4.)*.3;c=mix(c,cc,clamp(k,0.,1.));}
 if(mt.x>0.){for(int i=0;i<4;i++){float f=float(i)/3.;float u=az*(2.+float(i));float n=texture2D(tex,vec2(u*.5+f*.37,.13+f*.21)).r*.7+texture2D(tex,vec2(u*2.,.6+f*.3)).g*.24+texture2D(tex,vec2(u*7.,.9)).r*.07;float h=mt.x*(1.2-f*.75)*(pow(clamp(n*1.5-.22,0.,1.),1.6)*1.9+.08);float e=smoothstep(h+.002,h-.002,y);vec3 mc=mix(m1,m2,f);
   if(mt.y>0.){float sn=texture2D(tex,vec2(u*6.,y*9.)).r+texture2D(tex,vec2(u*19.,y*24.)).g*.5;float l=smoothstep(-.1,.12,texture2D(tex,vec2(u*.5+f*.37+.006,.13+f*.21)).r-texture2D(tex,vec2(u*.5+f*.37-.006,.13+f*.21)).r);mc=mix(mc,mix(vec3(.55,.68,.95),sunC*.5+vec3(.45),l),smoothstep(.5,.85,sn*.6+y/max(h,.01)*.45)*mt.y);}
   mc=mix(hz,mc,clamp(smoothstep(-.02,h+.02,y)*.75+f*.25,0.,1.));c=mix(c,mc,e);}}
 gl_FragColor=vec4(tone(mix(hz,c*moon.y,smoothstep(-.06,.01,y+mt.z))),1.);}`});
G.Post=class{
 constructor(r){this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.m.frustumCulled=false;this.sc.add(this.m);
  const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(f,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false});
  this.bright=M(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);vec3 s=texture2D(t,u+o*px).rgb;float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.8,1.05,l);}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()}});
  this.blur=M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
  this.out=M(`uniform sampler2D t,b1,b2;uniform float k,spd,time,fade,gray,asp;uniform vec3 fc,tint;
float hs(float n){return fract(sin(n*91.7)*43758.5);}
void main(){vec2 q=u-vec2(.5,.52);float v=dot(q,q);vec3 c=texture2D(t,u).rgb;
 if(spd>.02){float s=spd*smoothstep(.02,.45,v)*.085;vec3 a=c;for(int i=1;i<6;i++)a+=texture2D(t,u-q*s*float(i)/5.*1.6).rgb;c=a/6.;
  float an=atan(q.y,q.x*asp)*26.;float id=floor(an),r=hs(id+floor(time*14.)*3.);float ln=smoothstep(.5,.0,abs(fract(an)-.5)*2.2)*step(.72,r)*smoothstep(.14+.2*hs(id),.62,length(q*vec2(asp,1.)/max(asp,1.)));c+=ln*spd*.22;}
 vec3 b=texture2D(b1,u).rgb*.45+texture2D(b2,u).rgb*.6;c=1.-(1.-c)*(1.-clamp(b*k,0.,1.));c*=(1.-v*.42);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14-gray);c*=tint;c=mix(c,fc,fade);gl_FragColor=vec4(c,1.);}`,{t:{value:null},b1:{value:null},b2:{value:null},k:{value:.55},spd:{value:0},time:G.U.time,fade:{value:0},gray:{value:0},asp:{value:1},fc:{value:new THREE.Color(0,0,0)},tint:{value:new THREE.Color(1,1,1)}})}
 size(w,h,aa){for(const k of['a','b','c','d','e'])this[k]&&this[k].dispose();const o={depthBuffer:false};this.a=new THREE.WebGLRenderTarget(w,h,{samples:aa?4:0});const q=n=>new THREE.WebGLRenderTarget(Math.max(2,w/n|0),Math.max(2,h/n|0),o);this.b=q(4);this.c=q(4);this.d=q(10);this.e=q(10);this.w=w;this.h=h;this.out.uniforms.asp.value=w/h}
 pass(m,to){this.m.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
 render(s,c){const r=this.r;r.setRenderTarget(this.a);r.clear();r.render(s,c);this.tri=r.info.render.triangles;this.calls=r.info.render.calls;
  this.bright.uniforms.t.value=this.a.texture;this.bright.uniforms.px.value.set(1/this.w,1/this.h);this.pass(this.bright,this.b);const B=(f,t,x,y)=>{this.blur.uniforms.t.value=f.texture;this.blur.uniforms.d.value.set(x/f.width,y/f.height);this.pass(this.blur,t)};
  B(this.b,this.c,1,0);B(this.c,this.b,0,1);B(this.b,this.d,1,0);B(this.d,this.e,0,1.4);B(this.e,this.d,1.8,0);B(this.d,this.e,0,1.8);const u=this.out.uniforms;u.t.value=this.a.texture;u.b1.value=this.b.texture;u.b2.value=this.e.texture;this.pass(this.out,null)}};

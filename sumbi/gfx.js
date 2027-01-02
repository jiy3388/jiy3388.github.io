// 그림 도구: 바닷물 빛 셰이더, 모델 읽기, 빛번짐
'use strict';
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},TAU=Math.PI*2;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const G={NL:5,geo:{},q:2};
G.U={time:{value:0},lamp:{value:new THREE.Vector4(0,0,1.5,7)},lampC:{value:new THREE.Color(1.25,1.05,.72)},ramp:{value:null},tex:{value:null},gl:{value:[]},gc:{value:[]},expo:{value:.86},sunC:{value:new THREE.Color(1,1,1)},skyA:{value:new THREE.Color()},skyB:{value:new THREE.Color()},me:{value:new THREE.Vector4(0,0,0,0)},gloom:{value:0}};
for(let i=0;i<G.NL;i++){G.U.gl.value.push(new THREE.Vector4(0,0,0,.01));G.U.gc.value.push(new THREE.Color(0,0,0))}
// 깊이마다 물빛: [깊이, 안개색, 둘레빛, 햇빛 세기]
G.RAMP=[[6,[.50,.80,.88],[.62,.72,.80],1.1],[0,[.11,.55,.70],[.36,.55,.62],.95],[-12,[.045,.40,.60],[.25,.44,.54],.8],[-26,[.035,.31,.52],[.20,.37,.50],.55],[-38,[.06,.22,.47],[.25,.31,.50],.42],[-56,[.055,.13,.36],[.20,.23,.42],.24],[-70,[.02,.13,.24],[.11,.22,.28],.14],[-92,[.012,.075,.16],[.07,.13,.20],.05],[-106,[.03,.03,.14],[.09,.09,.24],.0],[-132,[.035,.025,.13],[.09,.08,.22],.0],[-142,[.03,.11,.17],[.17,.27,.30],.05],[-175,[.03,.09,.14],[.15,.24,.26],.03]];
G.init=()=>{
  const N=256,d=new Float32Array(N*2*4);for(let i=0;i<N;i++){const y=6-i/(N-1)*181;let k=0;while(k<G.RAMP.length-2&&y<G.RAMP[k+1][0])k++;const a=G.RAMP[k],b=G.RAMP[k+1],t=ss(0,1,(a[0]-y)/(a[0]-b[0]));for(let r=0;r<2;r++){for(let c=0;c<3;c++)d[(r*N+i)*4+c]=lerp(a[1+r][c],b[1+r][c],t);d[(r*N+i)*4+3]=lerp(a[3],b[3],t)}}
  const u8=new Uint8Array(d.length);for(let i=0;i<d.length;i++)u8[i]=clamp(Math.sqrt(d[i]/1.2))*255;G.rampD=d;
  const t=new THREE.DataTexture(u8,N,2,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;G.U.ramp.value=t;
  // 잡음(rg), 물그물(b), 잔무늬(a): 이어지는 256 텍스처
  const S=256,R=rng(7),o=new Uint8Array(S*S*4),grid=(n)=>{const g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=R();return(x,y)=>{x*=n;y*=n;const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),q=v*v*(3-2*v),h=(i,j)=>g[((j%n+n)%n)*n+((i%n+n)%n)];return lerp(lerp(h(a,b),h(a+1,b),s),lerp(h(a,b+1),h(a+1,b+1),s),q)}};
  const g1=[grid(4),grid(8),grid(16),grid(32),grid(64)],g2=[grid(5),grid(11),grid(23),grid(47)];const P=[];for(let i=0;i<36;i++)P.push([((i%6)+.15+.7*R())/6,((i/6|0)+.15+.7*R())/6]);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S;let a=0,w=.5;for(const g of g1){a+=g(u,v)*w;w*=.5}let b=0;w=.53;for(const g of g2){b+=g(u,v)*w;w*=.5}
    let f1=9,f2=9;const uu=u+.03*Math.sin(v*TAU*2)+.02*Math.sin(v*TAU*5),vv=v+.03*Math.sin(u*TAU*3);for(const p of P){let dx=Math.abs(uu-p[0])%1,dy=Math.abs(vv-p[1])%1;dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);const q=Math.hypot(dx,dy);if(q<f1){f2=f1;f1=q}else if(q<f2)f2=q}
    const i=(y*S+x)*4;o[i]=a*255;o[i+1]=b*255;o[i+2]=255*Math.pow(clamp(1-(f2-f1)*11),2);o[i+3]=255*g1[4](u*1,v*1)*.5+127*g2[3](u,v)}
  const n=new THREE.DataTexture(o,S,S,THREE.RGBAFormat);n.wrapS=n.wrapT=THREE.RepeatWrapping;n.minFilter=THREE.LinearMipmapLinearFilter;n.magFilter=THREE.LinearFilter;n.generateMipmaps=true;n.anisotropy=4;n.needsUpdate=true;G.U.tex.value=n};
G.rampAt=(y,r=0)=>{const i=clamp(Math.round((6-y)/181*255),0,255)+r*256;return[G.rampD[i*4],G.rampD[i*4+1],G.rampD[i*4+2],G.rampD[i*4+3]]};
G.COMMON=`
precision highp float;
uniform float time,expo,gloom;uniform vec4 lamp,me;uniform vec3 lampC,sunC,skyA,skyB;uniform sampler2D ramp,tex;uniform vec4 gl[${G.NL}];uniform vec3 gc[${G.NL}];
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
vec3 tone(vec3 c){c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
vec4 rmp(float y,float r){vec4 c=texture2D(ramp,vec2((6.-y)/181.*.996+.002,r));return c*c*1.2;}
float caus(vec3 w){vec2 p=w.xz*.085+w.y*vec2(.03,.05);float a=texture2D(tex,p+time*vec2(.011,.007)).b,b=texture2D(tex,p*1.13-time*vec2(.009,.012)+.37).b;return min(a,b)*3.2+a*b*2.;}
vec3 light(vec3 n,vec3 w){
  vec4 A=rmp(w.y,1.);float up=n.y*.5+.5;vec3 l=A.rgb*(.42+.75*up)*(1.-gloom*.4);
  float s=clamp(n.y*.8+.3+n.z*.15,0.,1.);float ab=step(.0,w.y);
  l+=A.a*sunC*s*(ab>.5?vec3(1.):vec3(.62,.85,.86)*(.34+caus(w)*.85*(1.-gloom)));
  vec3 q=lamp.xyz-w;float r=length(q),a=clamp(1.-r/lamp.w,0.,1.);l+=lampC*a*a*(.3+.7*clamp(dot(n,q/max(r,.01)),0.,1.))*(1.-.62*min(A.a,1.));
  for(int i=0;i<${G.NL};i++){q=gl[i].xyz-w;r=length(q);a=clamp(1.-r/gl[i].w,0.,1.);l+=gc[i]*a*a*(.4+.6*clamp(dot(n,q/max(r,.01)),0.,1.));}
  return l;}
vec3 water(vec3 c,vec3 w){
  if(w.y>.02){float d=clamp((-w.z-10.)/190.,0.,1.);return mix(c,mix(skyB,skyA,.35),d*.5);}
  vec4 F=rmp(w.y+ (w.z<-4.?(-w.z-4.)*.12:0.),0.);float d=max(0.,1.5-w.z);float f=1.-exp(-d*.052-d*d*.0006);
  vec3 q=lamp.xyz-w;float a=clamp(1.-length(q.xy)/lamp.w/1.25,0.,1.);
  vec3 fc=F.rgb*(1.-gloom*.45)+lampC*F.rgb*a*a*.5;
  return mix(c,fc,f);}
`;
// 모델 재질. d: SWAY 물풀, SWIM 헤엄, INST 여러 개, JEL 해파리
G.mat=(d={},o={})=>new THREE.ShaderMaterial({uniforms:Object.assign({},G.U,{hit:{value:0},glow:{value:1},tint:{value:new THREE.Color(1,1,1)},swim:{value:new THREE.Vector4(0,0,1,0)},alpha:{value:1}},o.u),defines:d,side:o.side||THREE.FrontSide,transparent:!!o.t,depthWrite:!o.t,blending:o.b||THREE.NormalBlending,
 vertexShader:G.COMMON+`
attribute vec4 color;varying vec3 vC,vN,vW;varying float vG;uniform vec4 swim;
#ifdef INST
attribute vec4 fx;varying vec4 vF;
#endif
void main(){vec3 p=position,n=normal;
#ifdef INST
 mat4 m=modelMatrix*instanceMatrix;vF=fx;
#else
 mat4 m=modelMatrix;
#endif
#ifdef SWIM
 #ifdef INST
 float ph=fx.x,am=fx.y;
 #else
 float ph=swim.x,am=swim.y;
 #endif
 {float k=clamp((.35*swim.z-p.x)/swim.z,0.,1.6);float s=sin(ph-k*3.)*am*k*k;
 #ifdef VERT
 p.y+=s;
 #else
 p.z+=s;n.x+=cos(ph-k*3.)*am*1.5*k;
 #endif
 }
#endif
#ifdef WING
 {float k=abs(p.z);p.y+=sin(swim.x-k*.9)*swim.y*k*k*.3;}
#endif
 vec4 w=m*vec4(p,1.);
#ifdef SWAY
 {vec3 o=(m*vec4(0.,0.,0.,1.)).xyz;float h=max(p.y,0.);float s=sin(time*.9+o.x*.35+o.y*.2)+.45*sin(time*1.9+o.x*.8+h);w.x+=s*.055*h*h*float(SWAY);w.z+=cos(time*.8+o.x*.5)*.03*h*h*float(SWAY);
  vec2 q=w.xy-me.xy;float r=length(q);float k=clamp(1.-r/2.2,0.,1.)*clamp(h*.8,0.,1.);w.x+=(q.x/(r+.2)*.6+me.z*.05)*k;}
#endif
 vN=normalize(mat3(m)*n);vW=w.xyz;vC=lin(color.rgb);vG=color.a;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:G.COMMON+`
varying vec3 vC,vN,vW;varying float vG;uniform float hit,glow,alpha;uniform vec3 tint;
#ifdef INST
varying vec4 vF;
#endif
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(cameraPosition-vW);vec3 al=vC*tint;
#ifdef INST
 al*=vF.z;
#endif
 vec3 L=light(n,vW);vec3 c=al*L*1.15;float f=1.-clamp(dot(n,v),0.,1.);vec4 F=rmp(vW.y+3.,0.);
 c+=(F.rgb*1.5+lampC*.12*clamp(1.-distance(lamp.xyz,vW)/lamp.w,0.,1.))*pow(f,2.6)*(.35+.65*clamp(n.y+.4,0.,1.))*(.35+al);
#ifdef SHINY
 {vec3 h=normalize(vec3(-.2,.9,.5)+v);c+=(rmp(vW.y,1.).a*.5+.12)*sunC*pow(clamp(dot(n,h),0.,1.),40.)*.7;}
#endif
#ifdef SWAY
 c+=al*rmp(vW.y,1.).a*pow(clamp(dot(-v,normalize(vec3(0.,.5,-.8))),0.,1.),2.)*.5;
#endif
 c=mix(c,al*2.3+.06,vG*glow);c=mix(c,vec3(1.6,1.3,1.),hit*.7);
#ifdef INST
 c+=vec3(1.,.82,.4)*vF.w*(.25+pow(f,1.6)*1.1);
#endif
 gl_FragColor=vec4(tone(water(c,vW)),alpha);}`});
G.load=async(url,prog)=>{
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const total=+r.headers.get('content-length')||0;let buf;
  if(r.body&&prog){const rd=r.body.getReader(),cs=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;cs.push(value);n+=value.length;prog(Math.min(1,n/(total||2e6)))}const u=new Uint8Array(n);n=0;for(const c of cs){u.set(c,n);n+=c.length}buf=u.buffer}else buf=await r.arrayBuffer();
  const hl=new Uint32Array(buf,0,1)[0],hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)).trim()),b=4+hl;
  for(const k in hd){const h=hd[k],q=new Uint16Array(buf,b+h.o,h.v*4),n=new Int8Array(buf,b+h.o+h.v*8,h.v*4),c=new Uint8Array(buf,b+h.o+h.v*12,h.v*4),ix=new Uint16Array(buf,b+h.o+h.v*16,h.i);
    const p=new Float32Array(h.v*3);for(let i=0;i<h.v;i++)for(let j=0;j<3;j++)p[i*3+j]=h.lo[j]+q[i*4+j]/65535*h.s[j];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));g.setAttribute('color',new THREE.BufferAttribute(c,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));
    g.boundingSphere=new THREE.Sphere(V3(h.lo[0]+h.s[0]/2,h.lo[1]+h.s[1]/2,h.lo[2]+h.s[2]/2),Math.hypot(...h.s)/2);g.size=h.s;g.lo=h.lo;G.geo[k]=g}
};
// 빛번짐과 마무리 색
G.Post=class{
  constructor(r){this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.m.frustumCulled=false;this.sc.add(this.m);
    const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';const M=(f,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false});
    this.bright=M(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);vec3 s=texture2D(t,u+o*px).rgb;float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.72,1.02,l);}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()}});
    this.blur=M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
    this.out=M(`uniform sampler2D t,b1,b2;uniform float k,low,hurt,time,wob,fade;uniform vec3 fc;void main(){vec2 p=u;p+=wob*.0016*vec2(sin(u.y*19.+time*1.7),cos(u.x*16.+time*1.3));vec2 q=p-.5;float v=dot(q,q);vec3 c=texture2D(t,p).rgb;
      c.r=mix(c.r,texture2D(t,p-q*v*.018).r,.9);c.b=mix(c.b,texture2D(t,p+q*v*.018).b,.9);
      vec3 b=texture2D(b1,p).rgb*.45+texture2D(b2,p).rgb*.65;c=1.-(1.-c)*(1.-clamp(b*k,0.,1.));
      c*=1.-v*(.55+low*1.5);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16-low*.75);c=mix(c,vec3(.7,.08,.12),hurt*smoothstep(.08,.5,v)*.7);c=mix(c,fc,fade);gl_FragColor=vec4(c,1.);}`,{t:{value:null},b1:{value:null},b2:{value:null},k:{value:.6},low:{value:0},hurt:{value:0},time:G.U.time,wob:{value:1},fade:{value:0},fc:{value:new THREE.Color(0,0,0)}});
  }
  size(w,h,aa){for(const k of['a','b','c','d','e'])this[k]&&this[k].dispose();const o={depthBuffer:false};this.a=new THREE.WebGLRenderTarget(w,h,{samples:aa?4:0});const q=n=>new THREE.WebGLRenderTarget(Math.max(2,w/n|0),Math.max(2,h/n|0),o);this.b=q(4);this.c=q(4);this.d=q(10);this.e=q(10);this.w=w;this.h=h}
  pass(m,to){this.m.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(s,c){const r=this.r;r.setRenderTarget(this.a);r.clear();r.render(s,c);
    this.bright.uniforms.t.value=this.a.texture;this.bright.uniforms.px.value.set(1/this.w,1/this.h);this.pass(this.bright,this.b);
    const B=(f,t,x,y)=>{this.blur.uniforms.t.value=f.texture;this.blur.uniforms.d.value.set(x/f.width,y/f.height);this.pass(this.blur,t)};
    B(this.b,this.c,1,0);B(this.c,this.b,0,1);B(this.b,this.d,1,0);B(this.d,this.e,0,1.4);B(this.e,this.d,1.8,0);B(this.d,this.e,0,1.8);
    const u=this.out.uniforms;u.t.value=this.a.texture;u.b1.value=this.b.texture;u.b2.value=this.e.texture;this.pass(this.out,null)}
};

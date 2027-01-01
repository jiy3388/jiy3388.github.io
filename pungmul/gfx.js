// 그림 도구: 모델 읽기, 공통 빛 셰이더, 빛번짐
'use strict';
const G={U:{
  time:{value:0},beat:{value:0},moon:{value:new THREE.Vector3(-.45,.8,.4).normalize()},moonC:{value:new THREE.Color(.62,.74,1.15)},
  sky:{value:new THREE.Color(.20,.25,.50)},gnd:{value:new THREE.Color(.16,.10,.20)},
  lamp:{value:new THREE.Vector4(0,1.2,0,9)},lampC:{value:new THREE.Color(1.5,.85,.38)},
  fl:{value:new THREE.Vector4(0,2,0,10)},flC:{value:new THREE.Color(0,0,0)},
  lmap:{value:null},lsize:{value:72},fogC:{value:new THREE.Color(.05,.06,.16)},fog:{value:new THREE.Vector2(26,60)},joy:{value:0},expo:{value:1.12},smap:{value:null},eye0:{value:new THREE.Vector3()},cut:{value:0}},geo:{},q:2};
G.COMMON=`
uniform float time,beat,lsize,joy,expo;uniform vec3 moon,moonC,sky,gnd,lampC,flC,fogC;uniform vec4 lamp,fl;uniform vec2 fog;uniform sampler2D lmap;
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
vec3 tone(vec3 c){c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
vec3 pools(vec3 w){vec3 m=texture2D(lmap,w.xz/lsize+.5).rgb;return m*m*3.4*exp(-max(w.y-.6,0.)*.28);}
#ifdef ENV
#define LK 1.
#define FK 1.
#else
#ifdef GROUND
#define LK 1.
#define FK 1.
#else
#define LK .5
#define FK .3
#endif
#endif
vec3 light(vec3 n,vec3 w,vec3 v,float shade){
  float d=dot(n,moon);float k=smoothstep(-.25,.75,d);
  vec3 l=mix(gnd,sky,n.y*.5+.5)+moonC*k*shade;
  vec3 q=lamp.xyz-w;float r=length(q);float a=clamp(1.-r/lamp.w,0.,1.);l+=LK*lampC*a*a*(.45+.55*clamp(dot(n,q/max(r,.01)),0.,1.));
  q=fl.xyz-w;r=length(q);a=clamp(1.-r/fl.w,0.,1.);l+=FK*flC*a*a*(.35+.65*clamp(dot(n,q/max(r,.01)),0.,1.));
  l+=pools(w)*(.55+.45*clamp(1.-n.y*.5,0.,1.));return l;}
vec3 fogged(vec3 c,float d){return mix(c,fogC,smoothstep(fog.x,fog.y,d));}
`;
G.charMat=(inst,o={})=>new THREE.ShaderMaterial({uniforms:Object.assign({},G.U,{hit:{value:0},ghost:{value:0}},o.u),defines:Object.assign(inst?{INST:1}:{},o.d),transparent:!!o.t,side:o.side||THREE.FrontSide,
 vertexShader:G.COMMON+`
attribute vec4 color;
#ifdef INST
attribute vec4 fx;
#endif
uniform sampler2D smap;varying float vS;
varying vec3 vC,vN,vW;varying float vG;varying vec3 vF;uniform float hit;
void main(){vec3 p=position,n=normal;vF=vec3(hit,0.,0.);
#ifdef INST
 // fx: 번쩍임, 통통 뛰는 박자, 사라짐, 색
 float s=sin(fx.y);float hop=abs(s);p.y*=1.+(hop-.5)*.22;p.xz*=1.-(hop-.5)*.13;p.y+=hop*.22*fx.w;p.x+=p.y*sin(fx.y)*.16*fx.w;
 p*=1.+fx.z*.5;vF=vec3(fx.x,fx.z,0.);
 mat4 m=modelMatrix*instanceMatrix;
#elif defined(USE_INSTANCING)
 mat4 m=modelMatrix*instanceMatrix;
#else
 mat4 m=modelMatrix;
#endif
#ifdef SWAY
 {vec3 o=(m*vec4(0.,0.,0.,1.)).xyz;float w=sin(time*1.3+o.x*.7+o.z*.5)+.5*sin(time*2.7+o.x);p.x+=w*.012*p.y*p.y;p.z+=w*.007*p.y*p.y;}
#endif
 vec4 w=m*vec4(p,1.);vec3 o0=(m*vec4(0.,0.,0.,1.)).xyz;vS=1.;
#ifndef ENV
 vS=1.-texture2D(smap,o0.xz/lsize+.5).r*.75;
#endif
 vN=normalize(mat3(m)*n);vW=w.xyz;vC=lin(color.rgb);vG=color.a;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:G.COMMON+`
varying vec3 vC,vN,vW;varying float vG,vS;varying vec3 vF;uniform float ghost;uniform vec3 eye0;uniform float cut;
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float d=distance(cameraPosition,vW);
#ifdef ENV
 if(cut>0.&&vW.y>.9){vec3 a=cameraPosition-eye0;float t=dot(vW-eye0,a)/dot(a,a);if(t>.02){float r=length(vW-eye0-a*t);float k=smoothstep(1.3,2.9,r);
  float di=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(k<di*.95+.03)discard;}}
#endif
 vec3 c=vC*light(n,vW,v,vS);
#ifdef ENV
 c*=.74;
#endif
float f=1.-clamp(dot(n,v),0.,1.);
#ifndef ENV
 c+=moonC*vS*pow(f,3.)*.55*smoothstep(-.3,.6,n.y+.25)*(.3+vC);
 vec3 h=normalize(moon+v);c+=moonC*pow(max(dot(n,h),0.),38.)*.16;
#endif
 c=mix(c,vC*2.6,vG);c=mix(c,vec3(1.5,1.2,.85),clamp(vF.x,0.,1.)*.6);c=fogged(c,d);
 float a=1.;
#ifdef FADE
 a=1.-vF.y;
#endif
 gl_FragColor=vec4(tone(c),a*(1.-ghost));}`});
G.load=async(url,prog)=>{
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const total=+r.headers.get('content-length')||0;let buf;
  if(r.body&&prog){const rd=r.body.getReader(),cs=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;cs.push(value);n+=value.length;prog(Math.min(1,n/(total||2e6)))}const u=new Uint8Array(n);n=0;for(const c of cs){u.set(c,n);n+=c.length}buf=u.buffer}else buf=await r.arrayBuffer();
  const hl=new Uint32Array(buf,0,1)[0],hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)).trim()),b=4+hl;
  for(const k in hd){const h=hd[k],q=new Uint16Array(buf,b+h.o,h.v*4),n=new Int8Array(buf,b+h.o+h.v*8,h.v*4),c=new Uint8Array(buf,b+h.o+h.v*12,h.v*4),ix=new Uint16Array(buf,b+h.o+h.v*16,h.i);
    const p=new Float32Array(h.v*3);for(let i=0;i<h.v;i++)for(let j=0;j<3;j++)p[i*3+j]=h.lo[j]+q[i*4+j]/65535*h.s[j];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));g.setAttribute('color',new THREE.BufferAttribute(c,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(h.lo[0]+h.s[0]/2,h.lo[1]+h.s[1]/2,h.lo[2]+h.s[2]/2),Math.hypot(...h.s)/2);g.size=h.s;g.lo=h.lo;G.geo[k]=g}
};
// 빛번짐: 밝은 곳만 작게 줄여 흐린 뒤 더하기
G.Post=class{
  constructor(r){this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.m.frustumCulled=false;this.sc.add(this.m);
    const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';const M=(f,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false});
    this.bright=M(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);vec3 s=texture2D(t,u+o*px).rgb;float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.8,1.05,l);}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()}});
    this.blur=M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
    this.out=M(`uniform sampler2D t,b1,b2;uniform float k,hurt,joy,asp;void main(){vec3 c=texture2D(t,u).rgb;vec3 b=texture2D(b1,u).rgb*.5+texture2D(b2,u).rgb*.6;c=1.-(1.-c)*(1.-clamp(b*k,0.,1.));
      vec2 q=(u-.5);float v=dot(q,q);c*=1.-v*.75;c=mix(c,c*vec3(1.1,1.02,.92)+vec3(.02,.005,.0),joy);c=mix(c,vec3(.75,.05,.12),hurt*smoothstep(.12,.5,v)*.7);
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.13);gl_FragColor=vec4(c,1.);}`,{t:{value:null},b1:{value:null},b2:{value:null},k:{value:.9},hurt:{value:0},joy:{value:0},asp:{value:1}});
  }
  size(w,h,aa){for(const k of['a','b','c','d','e'])this[k]&&this[k].dispose();const o={depthBuffer:false};this.a=new THREE.WebGLRenderTarget(w,h,{samples:aa?4:0});const q=(n)=>new THREE.WebGLRenderTarget(Math.max(2,w/n|0),Math.max(2,h/n|0),o);this.b=q(4);this.c=q(4);this.d=q(10);this.e=q(10);this.w=w;this.h=h}
  pass(m,to){this.m.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(s,c){const r=this.r;r.setRenderTarget(this.a);r.clear();r.render(s,c);
    this.bright.uniforms.t.value=this.a.texture;this.bright.uniforms.px.value.set(1/this.w,1/this.h);this.pass(this.bright,this.b);
    const B=(f,t,x,y)=>{this.blur.uniforms.t.value=f.texture;this.blur.uniforms.d.value.set(x/f.width,y/f.height);this.pass(this.blur,t)};
    B(this.b,this.c,1,0);B(this.c,this.b,0,1);B(this.b,this.d,1,0);B(this.d,this.e,0,1.4);B(this.e,this.d,1.8,0);B(this.d,this.e,0,1.8);
    const u=this.out.uniforms;u.t.value=this.a.texture;u.b1.value=this.b.texture;u.b2.value=this.e.texture;this.pass(this.out,null)}
};

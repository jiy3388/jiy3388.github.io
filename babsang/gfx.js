// 그림 도구: 모델 읽기, 관절 셰이더, 먹선, 빛번짐과 미니어처 흐림
'use strict';
const V3=THREE.Vector3,C3=THREE.Color;
const G={geo:{},U:{time:{value:0},night:{value:0},snow:{value:0},leafC:{value:new C3(1,1,1)},grassC:{value:new C3(1,1,1)},rimC:{value:new C3(1,1,1)},fogC:{value:new C3()},fogD:{value:new THREE.Vector2(40,90)},expo:{value:1},sunD:{value:new V3(0,1,0)},lamp:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4(0,-99,0,0))}}};
G.GL=`uniform float time,night,snow,expo;uniform vec3 leafC,grassC,rimC,fogC,sunD;uniform vec2 fogD;uniform vec4 lamp[6];
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
vec3 tone(vec3 c){c*=expo*1.15;c=c*(1.+c*.16)/(1.+c*.6);float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,1.2);return pow(clamp(c,0.,1.),vec3(.4545));}
vec3 lamps(vec3 al,vec3 n,vec3 p){vec3 s=vec3(0.);if(night>.01)for(int i=0;i<6;i++){vec3 q=lamp[i].xyz-p;float d=length(q);s+=(.35+.65*clamp(dot(n,q/d),0.,1.))*lamp[i].w/(1.+d*d*.55);}return al*s*vec3(1.,.55,.24)*night*3.4;}`;
// 관절: 정점마다 적힌 부위 번호대로 다리, 머리, 꼬리, 날개를 흔든다. iA=(걸음, 배부름, 웃음, 번쩍) iB=(먹기, 차가움, 매움, 켜짐)
G.AN=`attribute float aP;attribute vec4 iA,iB;uniform vec3 pv[9];
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
void anim(inout vec3 P,inout vec3 N){int k=int(aP+.5);
#ifdef COOK
 float to=iA.x;float id=time*2.2+iA.y;
 if(k==2){float a=-to*2.5-.1*sin(id);P=rx(P-pv[2],a)+pv[2];N=rx(N,a);}
 if(k==1){float a=-to*1.5+.14*sin(id+1.);P=rx(P-pv[1],a)+pv[1];N=rx(N,a);}
 if(k==5||k>8){float a=.07*sin(id*.5+1.);P=rz(P-pv[5],a)+pv[5];N=rz(N,a);}
 if((k==9&&iA.z>.5)||(k==10&&iA.z<.5))P=pv[5];
 P.y*=1.+.03*sin(id)-.06*to;
#elif defined(TOOL)
 float to=iA.x;if(k==6){float a=to*ANG;P=rx(P-pv[6],a)+pv[6];N=rx(N,a);}if(k==7){float a=time*1.7*step(.5,iB.w);P=rx(P-pv[7],a)+pv[7];N=rx(N,a);}
#else
 float h=iA.x,f=iA.y;
 if(k>=1&&k<=4){float a=sin(h+((k==1||k==4)?0.:3.14159))*.62;P=rx(P-pv[k],a)+pv[k];N=rx(N,a);P.x*=1.+.3*f;}
 else if(k==6){float a=sin(h*.5)*.35;P=ry(P-pv[6],a)+pv[6];N=ry(N,a);}
 else if(k==7||k==8){float a=sin(h*1.7)*.75*(k==7?-1.:1.);P=rz(P-pv[k],a)+pv[k];N=rz(N,a);}
 else if(k>=5){if((k==9&&iA.z>.5)||(k==10&&iA.z<.5))P=pv[5];vec3 q=P-pv[5];float c=iB.x*sin(time*24.);q.y*=1.+c*.09;q.xz*=1.-c*.05+.06*f;float a=sin(h*2.)*.055;q=rx(q,a);N=rx(N,a);P=q+pv[5];}
 else{float b=f*(1.+.05*sin(time*9.)*iB.x);P.x*=1.+.42*b;P+=N*b*.06;P.y-=b*.02;}
 P.y*=1.+.045*sin(h*2.)*(1.-iA.z);
#endif
}`;
G.mat=(o={})=>{const d=Object.assign({},o.d),an=d.ANIM;const m=new THREE.MeshLambertMaterial({transparent:!!o.tr,side:o.side||THREE.FrontSide});const u={tintC:{value:new C3(1,1,1)},alpha:{value:1}};if(an)u.pv={value:o.pv};if(o.u)Object.assign(u,o.u);m.u=u;m.defines=d;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,G.U,u);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform float time;attribute vec4 aC;varying vec4 vA;varying vec3 vWN,vWP;
#ifdef ANIM
varying vec4 vF;
${G.AN}
#endif`).replace('#include <beginnormal_vertex>',`vec3 aPos=position;vec3 objectNormal=normal;
#ifdef ANIM
anim(aPos,objectNormal);vF=vec4(iA.w,iB.yzw);
#endif`).replace('#include <begin_vertex>',`vec3 transformed=aPos;vA=aC;
#ifdef USE_INSTANCING
 mat4 mm=modelMatrix*instanceMatrix;
#else
 mat4 mm=modelMatrix;
#endif
 vWN=normalize(mat3(mm)*objectNormal);vec3 wo=(mm*vec4(0.,0.,0.,1.)).xyz;
 if(aC.a>.02&&aC.a<.16){float w=sin(time*1.4+wo.x*.8+wo.z*.6)+.5*sin(time*2.9+wo.x*2.);float h=min(max(position.y,0.),1.5);transformed.x+=w*.016*h;transformed.z+=w*.009*h;}
 vWP=(mm*vec4(transformed,1.)).xyz;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
${G.GL}varying vec4 vA;varying vec3 vWN,vWP;uniform vec3 tintC;uniform float alpha;
#ifdef ANIM
varying vec4 vF;
#endif
#ifdef GROUND
uniform sampler2D gm,nt;uniform vec4 grc;uniform vec3 wa,wb;uniform vec4 ring,ring2;uniform vec3 ringC;
#endif`)
   .replace('#include <color_fragment>',`vec3 al=lin(vA.rgb);float ga=vA.a;vec3 wn=normalize(vWN);float wat=0.;
#ifdef GROUND
 vec2 gu=(vWP.xz-grc.xy)/grc.zw;vec4 g=texture2D(gm,gu);al=lin(g.rgb);vec3 nz=texture2D(nt,vWP.xz*.21).rgb;vec3 n2=texture2D(nt,vWP.xz*1.3).rgb;al*=.86+.28*nz.r*(.6+.8*n2.g);wat=1.-g.a;
 if(wat>.02){vec2 p=vWP.xz;float a=texture2D(nt,p*.16+vec2(time*.02,time*.045)).r,b=texture2D(nt,p*.33-vec2(time*.03,-time*.02)).g;float q=abs(a-b);vec3 w=mix(wa,wb,smoothstep(.0,.5,a));w+=vec3(.9)*smoothstep(.035,.0,q)*.55;w+=vec3(1.)*smoothstep(.45,.62,wat+.16*sin(time*1.6+p.x*3.+p.y*3.))*smoothstep(.86,.62,wat)*.5;al=mix(al,w,smoothstep(.35,.6,wat));}
#else
 if(ga>.02&&ga<.075)al*=leafC;else if(ga>=.075&&ga<.16)al*=grassC;
#endif
#ifndef NOSN
 float sn=smoothstep(.45,.85,wn.y+.12*sin(vWP.x*7.)*sin(vWP.z*6.))*snow;al=mix(al,vec3(.72,.79,.92),sn*.9);
#endif
#ifdef ANIM
 al=mix(al,vec3(.35,.72,1.)*(.35+dot(al,vec3(.5))),vF.y*.6);al=mix(al,vec3(1.,.2,.06)*(.4+dot(al,vec3(.4))),vF.z*(.35+.2*sin(time*12.)));
#endif
 diffuseColor.rgb=al*tintC;float glow=ga>.3?(ga-.3)*1.43:0.;`)
   .replace('#include <output_fragment>',`vec3 vv=normalize(cameraPosition-vWP);float fr=pow(1.-clamp(dot(wn,vv),0.,1.),3.);
 vec3 oc=outgoingLight;
#ifndef GROUND
 oc+=rimC*fr*(.2+.8*smoothstep(-.2,.7,dot(wn,sunD)+wn.y*.4))*(.3+al)*.8;
#endif
 oc+=lamps(al,wn,vWP);oc=mix(oc,al*mix(1.5,2.7,night),glow);
#ifdef ANIM
 oc=mix(oc,vec3(1.35,1.2,.95),vF.x*.7);
#endif
#ifdef GROUND
 {float r=distance(vWP.xz,ring.xy);float e=ring.z;float l=smoothstep(.07,.03,abs(r-e));float in1=step(r,e);float a=atan(vWP.z-ring.y,vWP.x-ring.x);l*=.55+.45*step(0.,sin(a*18.+time*2.));oc=mix(oc,ringC,(l*.95+in1*.08)*ring.w);r=distance(vWP.xz,ring2.xy);oc=mix(oc,vec3(1.,.85,.35),(smoothstep(.06,.02,abs(r-ring2.z))+.2*step(r,ring2.z))*ring2.w);}
#endif
 float fd=smoothstep(fogD.x,fogD.y,distance(cameraPosition,vWP));oc=mix(oc,fogC,fd);
 gl_FragColor=vec4(tone(oc),alpha);`).replace('#include <tonemapping_fragment>','').replace('#include <encodings_fragment>','').replace('#include <fog_fragment>','');
 };m.customProgramCacheKey=()=>'t'+JSON.stringify(d);return m};
// 관절 모델의 그림자와 먹선
G.depth=(pv,d)=>{const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.defines=Object.assign({},d);m.onBeforeCompile=s=>{s.uniforms.time=G.U.time;s.uniforms.pv={value:pv};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float time;'+G.AN).replace('#include <begin_vertex>','vec3 transformed=position;vec3 nn=normal;anim(transformed,nn);')};m.customProgramCacheKey=()=>'d'+JSON.stringify(d);return m};
G.ink=(pv,d,w=.014)=>{const an=d.ANIM;const m=new THREE.ShaderMaterial({side:THREE.BackSide,defines:Object.assign({},d),uniforms:Object.assign({pv:{value:pv},w:{value:w}},G.U),vertexShader:`uniform float time,w;${an?G.AN:''}varying vec3 vP;void main(){vec3 P=position,N=normal;${an?'anim(P,N);':''}vec4 q=modelMatrix*instanceMatrix*vec4(P,1.);vec3 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*N);q.xyz+=n*w*(.55+distance(cameraPosition,q.xyz)*.03);vP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,fragmentShader:`${G.GL}varying vec3 vP;void main(){gl_FragColor=vec4(mix(vec3(.19,.10,.09),vec3(.05,.05,.12),night),1.);}`});return m};
// 여러 마리를 한 번에 그리는 묶음
G.Herd=class{constructor(scene,key,max,d={},ink=true){const g0=G.geo[key],g=new THREE.BufferGeometry();for(const n in g0.attributes)g.setAttribute(n,g0.attributes[n]);g.setIndex(g0.index);this.max=max;this.a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.a.setUsage(THREE.DynamicDrawUsage);this.b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.a);g.setAttribute('iB',this.b);
  const D=Object.assign({ANIM:1,NOSN:1},d);this.m=new THREE.InstancedMesh(g,G.mat({d:D,pv:g0.pv}),max);this.m.customDepthMaterial=G.depth(g0.pv,D);this.m.castShadow=this.m.receiveShadow=true;this.m.frustumCulled=false;this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(this.m);
  if(ink){this.o=new THREE.InstancedMesh(g,G.ink(g0.pv,D),max);this.o.instanceMatrix=this.m.instanceMatrix;this.o.frustumCulled=false;scene.add(this.o)}this.n=0;this.M=new THREE.Matrix4();this.e=new THREE.Euler();this.q=new THREE.Quaternion();this.p=new V3();this.s=new V3()}
 begin(){this.n=0}
 add(x,y,z,ry,sx,sy,sz,A,B,rx=0,rz=0){if(this.n>=this.max)return;const i=this.n++;this.q.setFromEuler(this.e.set(rx,ry,rz,'YXZ'));this.M.compose(this.p.set(x,y,z),this.q,this.s.set(sx,sy,sz));this.M.toArray(this.m.instanceMatrix.array,i*16);this.a.array.set(A,i*4);this.b.array.set(B,i*4)}
 end(){const v=this.n>0;this.m.visible=v;this.m.count=this.n;if(this.o){this.o.visible=v;this.o.count=this.n}if(v){this.m.instanceMatrix.needsUpdate=true;this.a.needsUpdate=true;this.b.needsUpdate=true}}
};
G.load=async(url,prog)=>{
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const total=+r.headers.get('content-length')||0;let buf;
  if(r.body&&prog){const rd=r.body.getReader(),cs=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;cs.push(value);n+=value.length;prog(Math.min(1,n/(total||2e6)))}const u=new Uint8Array(n);n=0;for(const c of cs){u.set(c,n);n+=c.length}buf=u.buffer}else buf=await r.arrayBuffer();
  const hl=new Uint32Array(buf,0,1)[0],hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)).trim()),b=4+hl;
  for(const k in hd){const h=hd[k],q=new Uint16Array(buf,b+h.o,h.v*4),n=new Int8Array(buf,b+h.o+h.v*8,h.v*4),c=new Uint8Array(buf,b+h.o+h.v*12,h.v*4),ix=new Uint16Array(buf,b+h.o+h.v*16,h.i);
    const p=new Float32Array(h.v*3);for(let i=0;i<h.v;i++)for(let j=0;j<3;j++)p[i*3+j]=h.lo[j]+q[i*4+j]/65535*h.s[j];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));g.setAttribute('aC',new THREE.BufferAttribute(c,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));
    const pt=new Float32Array(h.v);for(let i=0;i<h.v;i++)pt[i]=n[i*4+3];g.setAttribute('aP',new THREE.BufferAttribute(pt,1));g.pv=(h.pv||Array(9).fill([0,0,0])).map(a=>new V3(...a));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(h.lo[0]+h.s[0]/2,h.lo[1]+h.s[1]/2,h.lo[2]+h.s[2]/2),Math.hypot(...h.s)/2);g.size=h.s;g.lo=h.lo;G.geo[k]=g}
};
// 빛번짐: 밝은 곳만 흐려 더하고, 위아래는 미니어처처럼 흐리게
G.Post=class{
  constructor(r){this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.m.frustumCulled=false;this.sc.add(this.m);
    const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';const M=(f,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false});
    this.bright=M(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);vec3 s=texture2D(t,u+o*px).rgb;float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.86,1.05,l);}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()}});
    this.blur=M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
    this.out=M(`uniform sampler2D t,b1,b2,s1;uniform float k,asp,foc,tilt;void main(){vec3 c=texture2D(t,u).rgb;float fy=abs(u.y-foc);float bl=smoothstep(.17,.46,fy)*tilt;c=mix(c,texture2D(s1,u).rgb,bl);vec3 b=texture2D(b1,u).rgb*.5+texture2D(b2,u).rgb*.6;c=1.-(1.-c)*(1.-clamp(b*k,0.,1.));
      vec2 q=(u-.5);float v=dot(q,q);c*=1.-v*.55;c=mix(c,c*c*(3.-2.*c),.18);
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);gl_FragColor=vec4(c,1.);}`,{t:{value:null},b1:{value:null},b2:{value:null},k:{value:.55},s1:{value:null},foc:{value:.5},tilt:{value:.85},asp:{value:1}});
  }
  size(w,h,aa){for(const k of['a','b','c','d','e','f','g'])this[k]&&this[k].dispose();const o={depthBuffer:false};this.a=new THREE.WebGLRenderTarget(w,h,{samples:aa?4:0});const q=(n)=>new THREE.WebGLRenderTarget(Math.max(2,w/n|0),Math.max(2,h/n|0),o);this.b=q(4);this.c=q(4);this.d=q(10);this.e=q(10);this.f=q(3);this.g=q(3);this.w=w;this.h=h}
  pass(m,to){this.m.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(s,c){const r=this.r;r.setRenderTarget(this.a);r.clear();r.render(s,c);
    this.bright.uniforms.t.value=this.a.texture;this.bright.uniforms.px.value.set(1/this.w,1/this.h);this.pass(this.bright,this.b);
    const B=(f,t,x,y)=>{this.blur.uniforms.t.value=f.texture;this.blur.uniforms.d.value.set(x/f.width,y/f.height);this.pass(this.blur,t)};
    B(this.b,this.c,1,0);B(this.c,this.b,0,1);B(this.b,this.d,1,0);B(this.d,this.e,0,1.4);B(this.e,this.d,1.8,0);B(this.d,this.e,0,1.8);
    if(this.out.uniforms.tilt.value>.01){B(this.a,this.f,1,0);B(this.f,this.g,0,1);B(this.g,this.f,1.3,0);B(this.f,this.g,0,1.3)}const u=this.out.uniforms;u.s1.value=this.g.texture;u.t.value=this.a.texture;u.b1.value=this.b.texture;u.b2.value=this.e.texture;this.pass(this.out,null)}
};

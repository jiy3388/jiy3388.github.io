// 그림 도구: 모델 읽기, 빛과 계절 셰이더, 빛번짐과 미니어처 흐림
'use strict';
const V3=THREE.Vector3,C3=THREE.Color;
const G={geo:{},U:{time:{value:0},night:{value:0},snow:{value:0},leafC:{value:new C3(1,1,1)},grassC:{value:new C3(1,1,1)},rimC:{value:new C3(1,1,1)},
 fogC:{value:new C3()},fogH:{value:new THREE.Vector2(-21,-13)},fogD:{value:new THREE.Vector2(40,150)},expo:{value:1},sunD:{value:new V3(0,1,0)}}};
G.GL=`uniform float time,night,snow,expo;uniform vec3 leafC,grassC,rimC,fogC,sunD;uniform vec2 fogH,fogD;
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
vec3 tone(vec3 c){c*=expo*1.12;c=c*(1.+c*.16)/(1.+c*.62);float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,1.16);return pow(clamp(c,0.,1.),vec3(.4545));}`;
// kind: 'item' 칸 위 물건, 'big' 할미와 섬
G.mat=(o={})=>{const m=new THREE.MeshLambertMaterial({transparent:!!o.ghost,side:o.side||THREE.FrontSide});const u={pop:{value:0},alpha:{value:o.ghost?.72:1},tintC:{value:new C3(1,1,1)}};m.u=u;m.defines=Object.assign({},o.d);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,G.U,u);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aC;varying vec4 vA;varying vec3 vWN,vWP;uniform float time;`)
   .replace('#include <begin_vertex>',`vec3 transformed=position;vA=aC;
#ifdef USE_INSTANCING
 mat4 mm=modelMatrix*instanceMatrix;
#else
 mat4 mm=modelMatrix;
#endif
 vWN=normalize(mat3(mm)*normal);vec3 wo=(mm*vec4(0.,0.,0.,1.)).xyz;
 if(aC.a>.02&&aC.a<.16){float w=sin(time*1.4+wo.x*.8+wo.z*.6)+.5*sin(time*2.9+wo.x*2.);float h=max(position.y,0.);h=min(h,1.5);
#ifndef BIG
 transformed.x+=w*.014*h;transformed.z+=w*.008*h;
#endif
 }
 vWP=(mm*vec4(transformed,1.)).xyz;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
${G.GL}varying vec4 vA;varying vec3 vWN,vWP;uniform float pop,alpha;uniform vec3 tintC;`)
   .replace('#include <color_fragment>',`vec3 al=lin(vA.rgb);float ga=vA.a;vec3 wn=normalize(vWN);
 if(ga>.02&&ga<.075)al*=leafC;else if(ga>=.075&&ga<.16)al*=grassC;
#ifdef BIG
 al*=1.+.10*(sin(vWP.x*2.1+sin(vWP.z*1.7))*sin(vWP.z*2.3+1.)*.5);
#endif
 float sn=smoothstep(.35,.8,wn.y+.12*sin(vWP.x*9.)*sin(vWP.z*8.))*snow;
#ifdef NOSN
 sn*=float(NOSN);
#else
#ifndef BIG
 sn*=.5;
#endif
#endif
 al=mix(al,vec3(.60,.68,.82),sn);diffuseColor.rgb=al*tintC;float glow=ga>.3?(ga-.3)*1.43:0.;`)
   .replace('#include <output_fragment>',`vec3 vv=normalize(cameraPosition-vWP);float fr=pow(1.-clamp(dot(wn,vv),0.,1.),3.);
 vec3 oc=outgoingLight+rimC*fr*(.25+.75*smoothstep(-.2,.7,dot(wn,sunD)+wn.y*.4))*(.35+al);
 {vec3 q=vec3(0.,1.2,0.)-vWP;float e=length(q);q/=e;oc+=al*vec3(1.,.5,.2)*night*night*(.35+.65*clamp(dot(wn,q),0.,1.))*2.3*smoothstep(1.,6.5,e)/(1.+e*e*.006);
#ifndef BIG
 oc+=al*vec3(1.,.6,.3)*night*.16;
#endif
 }
 oc=mix(oc,al*(ga>.9?2.1:mix(.95,2.6,night)),glow);oc=mix(oc,vec3(1.5,1.25,.8),pop);
 float fh=1.-smoothstep(fogH.x,fogH.y,vWP.y);float fd=smoothstep(fogD.x,fogD.y,distance(cameraPosition,vWP));oc=mix(oc,fogC,max(fh,fd*.75));
 gl_FragColor=vec4(tone(oc),alpha);`).replace('#include <tonemapping_fragment>','').replace('#include <encodings_fragment>','').replace('#include <fog_fragment>','');
 };m.customProgramCacheKey=()=>'t'+JSON.stringify(o);return m};
G.load=async(url,prog)=>{
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const total=+r.headers.get('content-length')||0;let buf;
  if(r.body&&prog){const rd=r.body.getReader(),cs=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;cs.push(value);n+=value.length;prog(Math.min(1,n/(total||2e6)))}const u=new Uint8Array(n);n=0;for(const c of cs){u.set(c,n);n+=c.length}buf=u.buffer}else buf=await r.arrayBuffer();
  const hl=new Uint32Array(buf,0,1)[0],hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)).trim()),b=4+hl;
  for(const k in hd){const h=hd[k],q=new Uint16Array(buf,b+h.o,h.v*4),n=new Int8Array(buf,b+h.o+h.v*8,h.v*4),c=new Uint8Array(buf,b+h.o+h.v*12,h.v*4),ix=new Uint16Array(buf,b+h.o+h.v*16,h.i);
    const p=new Float32Array(h.v*3);for(let i=0;i<h.v;i++)for(let j=0;j<3;j++)p[i*3+j]=h.lo[j]+q[i*4+j]/65535*h.s[j];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));g.setAttribute('aC',new THREE.BufferAttribute(c,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(h.lo[0]+h.s[0]/2,h.lo[1]+h.s[1]/2,h.lo[2]+h.s[2]/2),Math.hypot(...h.s)/2);g.size=h.s;g.lo=h.lo;G.geo[k]=g}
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

// 무대: 구름바다, 마고할미의 손, 하루의 빛, 계절
'use strict';
const col=h=>{const c=new C3(h);return c.convertSRGBToLinear?c.convertSRGBToLinear():c};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// 하루: 새벽, 한낮, 해질녘, 땅거미, 밤
const DAY=[
 {t:0,  sun:[-.55,.42,-.35],sc:'#ffc79a',si:2.5,sk:'#b9c8f2',gd:'#c98f86',hi:1.05,top:'#7fa6df',mid:'#ffd3c0',cl:'#ffe3d6',cs:'#a79bc9',n:.25},
 {t:.22,sun:[-.5,.85,.12],sc:'#fff0d2',si:2.9,sk:'#bfdcff',gd:'#a9b886',hi:1.15,top:'#4f9be6',mid:'#c9ebff',cl:'#ffffff',cs:'#9dbbe2',n:0},
 {t:.58,sun:[.4,.85,.2],sc:'#fff0d0',si:2.9,sk:'#bfdcff',gd:'#b3ad7f',hi:1.12,top:'#4b94e0',mid:'#d4efff',cl:'#ffffff',cs:'#a0bbe0',n:0},
 {t:.78,sun:[.72,.42,-.12],sc:'#ffb066',si:3.0,sk:'#c9b6ea',gd:'#c27a66',hi:.98,top:'#5f78c9',mid:'#ffc48a',cl:'#ffd9a8',cs:'#b07fae',n:.35},
 {t:.9, sun:[.7,.34,-.3],sc:'#ff8f78',si:1.9,sk:'#a99ae6',gd:'#7a5a92',hi:.95,top:'#3b4397',mid:'#f29aa8',cl:'#e9a5c0',cs:'#6a5aa6',n:.75},
 {t:1,  sun:[-.35,.8,-.25],sc:'#a9c2ff',si:1.55,sk:'#7f93e8',gd:'#54508f',hi:.95,top:'#101a4e',mid:'#3f58a8',cl:'#7f9be0',cs:'#2b3a80',n:1}];
DAY.push(Object.assign({},DAY[0],{t:1.14,sun:DAY[0].sun.slice()}));
for(const d of DAY){for(const k of['sc','sk','gd','top','mid','cl','cs'])d[k]=col(d[k]);d.sun=new V3(...d.sun).normalize()}
const SEA=[{leaf:'#ffb9d2',grass:'#8fd05a',snow:0},{leaf:'#6fca4e',grass:'#69bd4a',snow:0},{leaf:'#ff8a3a',grass:'#b3b850',snow:0},{leaf:'#9fc7d6',grass:'#a9b98e',snow:1}];
for(const s of SEA){s.leaf=col(s.leaf);s.grass=col(s.grass)}
const W={day:.2,season:0,wake:0,look:{}};
W.build=(scene,hi)=>{W.s=scene;const q=G.geo;
 // 잡음 무늬
 const N=128,d=new Uint8Array(N*N*4);const grid=(n,sd)=>{const g=new Float32Array(n*n);let r=sd;for(let i=0;i<g.length;i++){r=(r*16807)%2147483647;g[i]=r/2147483647}return(x,y)=>{x=x/N*n;y=y/N*n;const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const f=(i,j)=>g[((j%n+n)%n)*n+(i%n+n)%n];return lerp(lerp(f(a,b),f(a+1,b),u),lerp(f(a,b+1),f(a+1,b+1),u),v)}};
 const os=[grid(4,11),grid(8,23),grid(16,37),grid(32,51)],o2=[grid(6,71),grid(12,83),grid(24,97),grid(48,101)];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;let a=0,b=0,w=.5;for(let k=0;k<4;k++){a+=os[k](x,y)*w;b+=o2[k](x,y)*w;w*=.5}d[i]=a*272;d[i+1]=b*272;d[i+2]=os[3](x,y)*255;d[i+3]=255}
 const nt=new THREE.DataTexture(d,N,N);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.minFilter=nt.magFilter=THREE.LinearFilter;nt.needsUpdate=true;
 const su=W.su=Object.assign({nt:{value:nt},top:{value:new C3()},mid:{value:new C3()},cl:{value:new C3()},cs:{value:new C3()},iv:{value:new THREE.Matrix4()},sunC:{value:new C3()}},G.U);
 // 하늘과 구름바다를 한 장으로
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:su,depthWrite:false,depthTest:false,vertexShader:'varying vec3 d;uniform mat4 iv;void main(){gl_Position=vec4(position.xy,1.,1.);vec4 p=iv*vec4(position.xy,1.,1.);d=p.xyz/p.w-cameraPosition;}',
 fragmentShader:G.GL+`varying vec3 d;uniform sampler2D nt;uniform vec3 top,mid,cl,cs,sunC;
 void main(){vec3 r=normalize(d);float h=r.y;vec3 c=mix(mid,top,smoothstep(0.,.5,h));float sd=max(dot(r,normalize(vec3(sunD.x,sunD.y*.35,-abs(sunD.z)-.6))),0.);c+=sunC*(pow(sd,60.)*.5+pow(sd,7.)*.12);
 if(night>.4&&h>.0){vec2 q=r.xz/(h+.35)*7.;vec2 g=floor(q),f=fract(q)-.5;float k=fract(sin(dot(g,vec2(12.98,78.2)))*43758.5);c+=step(.82,k)*smoothstep(.12,.0,length(f-(k-.9)*3.))*(night-.4)*1.6*(.6+.4*sin(time*2.+k*90.));}
 if(h<.06){float t=(cameraPosition.y+10.)/max(-h,.012);vec2 p=(cameraPosition+r*t).xz*.011;vec2 m=vec2(time*.0016,time*.0009);
  vec2 wq=texture2D(nt,p*.6-m).rg-.5;float a=texture2D(nt,p+wq*.35+m).r,b=texture2D(nt,p*2.7+wq*.6-m*2.2).g;float n=a*.66+b*.34;
  vec2 L=normalize(sunD.xz+.001)*.03;float a2=texture2D(nt,p+wq*.35+m+L).r,b2=texture2D(nt,p*2.7+wq*.6-m*2.2+L*1.6).g;float n2=a2*.66+b2*.34;
  float li=clamp(.55+(n-n2)*3.4,0.,1.);vec3 k=mix(cs,cl,smoothstep(.28,.72,n)*.55+li*.5);k+=sunC*.10*smoothstep(.6,.85,n)*li;
  float f=exp(-t*.006);c=mix(mix(mid,c,.2),k,f*smoothstep(.06,-.03,h));}
 gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}`}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);W.sky=sky;
 // 빛
 W.sun=new THREE.DirectionalLight(0xffffff,2);W.sun.castShadow=true;W.sun.shadow.mapSize.set(hi?2048:1024,hi?2048:1024);const sc=W.sun.shadow.camera;sc.left=-10;sc.right=10;sc.top=10;sc.bottom=-10;sc.near=5;sc.far=60;W.sun.shadow.bias=-.0006;W.sun.shadow.normalBias=.035;W.sun.shadow.radius=3;scene.add(W.sun,W.sun.target);
 W.hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);scene.add(W.hemi);
 const big=G.mat({d:{BIG:1}}),skin=G.mat({d:{NOSN:.0}}),item=W.item=G.mat({});W.big=big;
 const M=(k,m,x=0,y=0,z=0,p=scene)=>{const e=new THREE.Mesh(q[k],m);e.position.set(x,y,z);e.castShadow=e.receiveShadow=true;p.add(e);return e};
 W.isle=M('isle',big);W.hand=M('hand',big,0,-.1,0);
 // 할미
 const g=W.granny=new THREE.Group();g.position.set(0,-2.6,-21);scene.add(g);const H=W.head=new THREE.Group();g.add(H);
 M('face',skin,0,0,0,H);M('robe',G.mat({d:{NOSN:.5}}),0,0,0,g);W.eye=[];W.lid=[];W.brow=[];
 for(const s of[-1,1]){M('lidb',skin,s*2.75,.72,4.5,H);const e=M('eye',skin,s*2.75,.72,4.5,H);e.scale.setScalar(1.02);e.rotation.y=s*.1;W.eye.push(e);const l=M('lid',skin,s*2.75,.72,4.5,H);W.lid.push(l);const b=M('brow',skin,s*2.85,2.75,5.0,H);b.scale.set(s,1,1);b.rotation.y=s*.18;if(s<0)b.material=G.mat({d:{NOSN:0},side:THREE.BackSide,f:1});W.brow.push(b)}
 W.mouth=[M('mouth0',skin,0,0,0,H),M('mouth1',skin,0,0,0,H)];W.tear=M('tear',skin,2.9,-.6,5.9,H);W.tear.visible=false;
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 // 섬 가장자리 꾸밈
 W.deco=new THREE.Group();scene.add(W.deco);const P=(k,a,r,s=1,ry=0,y=0)=>{const e=M(k,item,Math.cos(a)*r,y,Math.sin(a)*r,W.deco);e.rotation.y=ry;e.scale.setScalar(s);return e};
 P('pine',-2.02,5.95,1.15,1);P('pine',-1.15,5.9,1.3,3);P('pine',-2.62,6.0,.9,2);P('pine',-.42,6.0,.85,5);P('rock',-1.55,5.95,.75,1);P('rock',.15,6.1,.5,2);P('lamp',.98,5.95,1);P('lamp',2.16,5.95,1);P('lamp',-2.3,5.95,1);P('lamp',-.84,5.95,1);P('rock',3.0,6.1,.55,4);
 const pf=(x,y,z,s,r)=>{const e=M('pine',item,x,y,z,W.deco);e.scale.setScalar(s);e.rotation.set(0,r,0)};
 // 풀포기
 const tg=new THREE.BufferGeometry(),tp=[],tn=[],tc=[];for(let i=0;i<5;i++){const a=i*1.26,w=.022,h=.13+.05*(i%2),cx=Math.cos(a),cz=Math.sin(a);tp.push(-cz*w+cx*.02,0,cx*w+cz*.02,cz*w+cx*.02,0,-cx*w+cz*.02,cx*.085,h,cz*.085);for(let k=0;k<3;k++)tn.push(cx*.3,.95,cz*.3);tc.push(.62,.62,.62,.1,.62,.62,.62,.1,1.2,1.2,1.1,.1)}
 tg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tg.setAttribute('normal',new THREE.Float32BufferAttribute(tn,3));tg.setAttribute('aC',new THREE.Float32BufferAttribute(tc,4));
 W.tuft=new THREE.InstancedMesh(tg,G.mat({side:THREE.DoubleSide}),420);W.tuft.receiveShadow=true;scene.add(W.tuft);
 // 구름 덩이
 W.cl=new THREE.InstancedMesh(q.cloud,W.cm=G.mat({d:{CLOUD:1,NOSN:0.}}),14);W.cl.frustumCulled=false;W.cd=[];for(let i=0;i<14;i++){const a=i*2.39,r=13+((i*7)%9)*1.6;W.cd.push({x:Math.cos(a)*r,y:-6.5+(i%4)*1.1,z:Math.sin(a)*r*.9-6,s:1+((i*5)%4)*.45,v:.12+((i*3)%5)*.05,r:(i%2)*3.14})}scene.add(W.cl);
 // 학
 W.cr=[];for(let i=0;i<4;i++){const c=new THREE.Group(),b=new THREE.Mesh(q.crane,item),l=new THREE.Mesh(q.cwing,item),r=new THREE.Mesh(q.cwing,G.mat({side:THREE.BackSide}));r.scale.x=-1;c.add(b,l,r);c.l=l;c.r=r;c.a=i*.35;c.scale.setScalar(1.25);scene.add(c);W.cr.push(c)}
 // 떠다니는 꽃잎, 잎, 눈, 반딧불
 const n=90,ap=[],as=[];for(let i=0;i<n;i++){ap.push(Math.random(),Math.random(),Math.random());as.push(Math.random())}const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(ap,3));pg.setAttribute('sd',new THREE.Float32BufferAttribute(as,1));
 W.air=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:Object.assign({sz:{value:10},pc:{value:new C3()},fire:{value:0},fall:{value:.5}},G.U),vertexShader:`attribute float sd;uniform float time,sz,fire,fall;varying float vS,vR;void main(){vec3 p=position;float t=time*(.04+.03*sd)*fall;p.y=1.-fract(p.y+t);p.x=fract(p.x+t*.6);vec3 w=vec3((p.x-.5)*20.+sin(time*.8+sd*40.)*.6,mix(p.y*9.-.5,.4+p.y*2.5,fire),(p.z-.5)*18.-1.+cos(time*.7+sd*30.)*.5);vS=sd;vR=time*(1.+sd*2.)+sd*20.;vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;gl_PointSize=sz*(.6+.7*sd)/-v.z;}`,
 fragmentShader:G.GL+`varying float vS,vR;uniform vec3 pc;uniform float fire;void main(){vec2 u=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);vec2 q=vec2(c*u.x-s*u.y,s*u.x+c*u.y);q.y*=1.4+.9*sin(vR*.7);float d=length(q);if(fire>.5){float k=exp(-dot(u,u)*26.)*(.5+.5*sin(time*2.+vS*50.));gl_FragColor=vec4(1.,.95,.45,k);}else{if(d>.42)discard;gl_FragColor=vec4(tone(pc*(.8+.3*vS)),snow>.5?.9:.95);}}`}));W.air.frustumCulled=false;scene.add(W.air);
};
W.scatter=B=>{const o=new THREE.Object3D();let n=0;for(let i=0;n<420&&i<4000;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*6.35,x=Math.cos(a)*r,z=Math.sin(a)*r;let m=9;for(const c of B)m=Math.min(m,Math.hypot(c.x*W.hs-x,c.z*W.hs-z));if(m<.82)continue;o.position.set(x,0,z);o.rotation.y=Math.random()*6;o.scale.setScalar(.7+Math.random()*.8);o.updateMatrix();W.tuft.setMatrixAt(n++,o.matrix)}W.tuft.count=n;W.tuft.instanceMatrix.needsUpdate=true};
W.hs=.985;
W.light=()=>{const t=clamp(W.day,0,1.14),i=Math.max(0,DAY.findIndex(d=>d.t>=t)-1),a=DAY[i],b=DAY[Math.min(i+1,DAY.length-1)],k=ss(a.t,b.t,t),u=W.su,m=(x,y,o)=>o.copy(x).lerp(y,k);
 const d=new V3().copy(a.sun).lerp(b.sun,k).normalize();G.U.sunD.value.copy(d);W.sun.position.copy(d).multiplyScalar(30);m(a.sc,b.sc,W.sun.color);W.sun.intensity=lerp(a.si,b.si,k)*.6;m(a.sk,b.sk,W.hemi.color);m(a.gd,b.gd,W.hemi.groundColor);W.hemi.intensity=lerp(a.hi,b.hi,k)*.5;
 m(a.top,b.top,u.top.value);m(a.mid,b.mid,u.mid.value);m(a.cl,b.cl,u.cl.value);m(a.cs,b.cs,u.cs.value);u.sunC.value.copy(W.sun.color);G.U.night.value=lerp(a.n,b.n,k);G.U.rimC.value.copy(W.sun.color).multiplyScalar(.5);G.U.fogC.value.copy(u.cl.value).lerp(u.cs.value,.35).multiplyScalar(.95);
 const s=((W.season%4)+4)%4,p=SEA[Math.floor(s)],q=SEA[(Math.floor(s)+1)%4],f=s-Math.floor(s);G.U.leafC.value.copy(p.leaf).lerp(q.leaf,f);G.U.grassC.value.copy(p.grass).lerp(q.grass,f);G.U.snow.value=lerp(p.snow,q.snow,f);
 const A=W.air.material.uniforms,sm=s>.5&&s<1.5;A.pc.value.copy(G.U.leafC.value);if(s>2.5&&s<3.5)A.pc.value.setRGB(1,1,1);A.fire.value=sm&&G.U.night.value>.5?1:0;W.air.visible=!sm||A.fire.value>0;A.fall.value=s>2.5&&s<3.5?1.5:1};
const _o=new THREE.Object3D();
W.tick=(t,dt,cam)=>{G.U.time.value=t;cam.updateMatrixWorld();W.su.iv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
 W.cd.forEach((c,i)=>{c.x+=c.v*dt;if(c.x>24)c.x=-24;_o.position.set(c.x,c.y+Math.sin(t*.3+i)*.25,c.z);_o.rotation.set(0,c.r,0);_o.scale.setScalar(c.s*Math.min(1,(24-Math.abs(c.x))/5));_o.updateMatrix();W.cl.setMatrixAt(i,_o.matrix)});W.cl.instanceMatrix.needsUpdate=true;
 W.cr.forEach((c,i)=>{const a=t*.11+c.a+1.5,r=14+i*.5;c.position.set(Math.cos(a)*r,3.6+i*.45+Math.sin(t*.5+i)*.4,Math.sin(a)*r*.7-9);c.rotation.set(0,-a,Math.sin(t*.4)*.1-.15);const f=Math.sin(t*3.2+i*1.3)*.5+.12;c.l.rotation.z=f;c.r.rotation.z=-f});
 // 할미: wake 0 잠듦 .. 1 깸
 const w=W.wake,br=Math.sin(t*.9)*.5+.5;W.head.position.y=br*.12;W.head.rotation.x=-.3+w*.02+br*.012+(W.look.x||0);W.head.rotation.z=(1-w)*.07+Math.sin(t*.35)*.012;W.head.rotation.y=W.look.y||0;
 const bl=w>.9?(Math.sin(t*.7)>.985?0:1):1;for(let i=0;i<2;i++){const op=(i?ss(.72,.85,w):ss(.86,1,w))*bl;W.lid[i].rotation.x=.2-op*.85;W.brow[i].position.y=2.75+w*.35+br*.03}
 W.mouth[0].visible=w<.18;W.mouth[1].visible=!W.mouth[0].visible};

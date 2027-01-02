// 무대: 민화 산수, 땅 그림, 계절과 빛, 잔칫상
'use strict';
const col=h=>new C3(h).convertSRGBToLinear();
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const LK=[
 {sun:[-.55,.78,.42],sc:'#ffe9c8',si:2.5,sk:'#cfe4ff',gd:'#a3b07a',hi:.95,leaf:'#ff9ec2',grass:'#8fcf5a',rim:'#ffe6b0',fog:'#cfe6dc',top:'#6fb4cf',mid:'#f4ecd2',g:['#8fbe5c','#79ad50','#a8cf6e'],p:['#dcb878','#c49a5c'],snow:0,n:0,air:'petal',tree:['tree1','tree2']},
 {sun:[-.45,.9,.3],sc:'#fff3d6',si:2.7,sk:'#c4e6ff',gd:'#8fae7a',hi:1,leaf:'#5fbf4e',grass:'#6fc24e',rim:'#fff0c0',fog:'#bfe6ea',top:'#4aa6d6',mid:'#e2f4ea',g:['#62ad4c','#4f9a48','#84c45c'],p:['#d9b87c','#c09a60'],snow:0,n:0,air:'seed',tree:['tree1','tree2'],wa:'#1f8fb0',wb:'#63cfd6'},
 {sun:[-.72,.6,.35],sc:'#ffd29a',si:2.7,sk:'#d8d6f2',gd:'#b08a5a',hi:.9,leaf:'#ff7a2a',grass:'#c9a93e',rim:'#ffd08a',fog:'#f0d9b8',top:'#5f9ac0',mid:'#ffe6bd',g:['#a8a04e','#8f8e46','#c9b65c'],p:['#e6c48c','#c0905a'],snow:0,n:0,air:'leaf',tree:['tree1','gam']},
 {sun:[-.6,.7,.4],sc:'#ffe3d0',si:2.05,sk:'#cddcff',gd:'#b6bedd',hi:1.05,leaf:'#9ab8b0',grass:'#b6c6c0',rim:'#fff',fog:'#dfe6f4',top:'#86a8d6',mid:'#fbe9e4',g:['#e6edf6','#d3deee','#f6f9ff'],p:['#c9b79c','#a8947c'],snow:1,ex:.74,n:0,air:'snow',tree:['tree2','pine2']},
 {sun:[-.5,.8,-.1],sc:'#9fb8ff',si:1.55,sk:'#6f8be0',gd:'#4a4a86',hi:.85,leaf:'#5f9a7a',grass:'#5a9a78',rim:'#a9c4ff',fog:'#2b3c78',top:'#0f1f52',mid:'#4a68b0',g:['#3f7a62','#35695c','#568f70'],p:['#b9a88c','#8f7f72'],snow:0,ex:1.1,n:1,air:'fire',tree:['pine1','gam']}];
for(const k of LK){for(const q of['sc','sk','gd','leaf','grass','rim','fog','top','mid'])k[q]=col(k[q]);k.sun=new V3(...k.sun).normalize()}
const W={k:-1,junk:[]};
W.rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
W.init=(scene,hi)=>{W.s=scene;
 const N=128,d=new Uint8Array(N*N*4);const grid=(n,sd)=>{const g=new Float32Array(n*n);let r=sd;for(let i=0;i<g.length;i++){r=(r*16807)%2147483647;g[i]=r/2147483647}return(x,y)=>{x=x/N*n;y=y/N*n;const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const f=(i,j)=>g[((j%n+n)%n)*n+(i%n+n)%n];return lerp(lerp(f(a,b),f(a+1,b),u),lerp(f(a,b+1),f(a+1,b+1),u),v)}};
 const os=[grid(4,11),grid(8,23),grid(16,37),grid(32,51)],o2=[grid(6,71),grid(12,83),grid(24,97),grid(48,101)];W.noise=(x,y)=>{let a=0,w=.5;for(let k=0;k<4;k++){a+=os[k](x,y)*w;w*=.5}return a};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;let b=0,w=.5;for(let k=0;k<4;k++){b+=o2[k](x,y)*w;w*=.5}d[i]=W.noise(x,y)*272;d[i+1]=b*272;d[i+2]=os[3](x,y)*255;d[i+3]=255}
 const nt=W.nt=new THREE.DataTexture(d,N,N);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.minFilter=THREE.LinearMipmapLinearFilter;nt.generateMipmaps=true;nt.magFilter=THREE.LinearFilter;nt.needsUpdate=true;
 W.sun=new THREE.DirectionalLight(0xffffff,2);W.sun.castShadow=true;W.sun.shadow.mapSize.setScalar(hi?2048:1024);const c=W.sun.shadow.camera;c.left=-9.5;c.right=9.5;c.top=10;c.bottom=-10;c.near=5;c.far=60;W.sun.shadow.bias=-.0005;W.sun.shadow.normalBias=.03;W.sun.shadow.radius=2.5;scene.add(W.sun,W.sun.target);W.hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);scene.add(W.hemi);
 // 하늘: 해와 달, 층구름
 W.su={top:{value:new C3()},mid:{value:new C3()},fog:G.U.fogC,night:G.U.night,time:G.U.time};
 const sky=W.sky=new THREE.Mesh(new THREE.SphereGeometry(90,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:W.su,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',fragmentShader:`varying vec3 d;uniform vec3 top,mid,fog;uniform float night,time;
 float cl(vec2 p,float s){vec2 q=vec2(p.x*s,p.y*s*2.6);float m=9.;for(int i=0;i<5;i++){float f=float(i);vec2 c=vec2((f-2.)*.62,abs(f-2.)*-.16+.1*sin(f*2.3));float r=.52-.1*abs(f-2.);m=min(m,length(q-c)-r);}m=max(m,-q.y-.34);return m;}
 void main(){vec3 v=normalize(d);float a=atan(v.x,-v.z),y=v.y;vec3 c=mix(mid,top,smoothstep(.02,.62,y));c=mix(fog,c,smoothstep(-.02,.12,y));
 vec2 p=vec2(a,y);float s=length(p-vec2(.36,.40));c=mix(c,mix(vec3(.86,.12,.06),vec3(.5,.06,.08),night),smoothstep(.088,.084,s)*(1.-night));c+=vec3(1.,.6,.3)*exp(-s*9.)*.25*(1.-night);c=mix(c,vec3(1.,.97,.85)*1.25,smoothstep(.112,.107,length(p-vec2(-.34,.42)))*mix(.75,1.,night));c+=vec3(.8,.85,1.)*exp(-length(p-vec2(-.34,.42))*6.)*.5*night;
 if(night>.5){vec2 q=vec2(a*34.,y*38.);vec2 g=floor(q);float k=fract(sin(dot(g,vec2(12.98,78.2)))*43758.5);c+=step(.86,k)*smoothstep(.14,.0,length(fract(q)-.5-(k-.93)*4.))*(.6+.4*sin(time*2.+k*90.))*.9;}
 for(int i=0;i<5;i++){float f=float(i);vec2 o=vec2(mod(f*.77+time*.004*(1.+f*.3)+1.4,2.8)-1.4,.26+.11*mod(f*1.7,3.));float m=cl(p-o,5.5+mod(f,2.)*2.);vec3 k=mix(vec3(.97,.95,.9),vec3(.35,.45,.8),night);k=mix(k,k*.82,smoothstep(.0,-.22,m)*.0+smoothstep(-.05,-.3,(p.y-o.y)*5.));c=mix(c,k,smoothstep(.012,-.012,m)*.92);c=mix(c,mix(vec3(.25,.45,.6),vec3(.7,.8,1.),night),smoothstep(.035,.0,abs(m+.03))*.55);}
 gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}`}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 W.gu={gm:{value:null},nt:{value:nt},grc:{value:new THREE.Vector4(-13,-15,26,28)},wa:{value:new C3()},wb:{value:new C3()},ring:{value:new THREE.Vector4(0,0,0,0)},ring2:{value:new THREE.Vector4(0,0,0,0)},ringC:{value:new C3(1,1,1)}};
 W.gmat=G.mat({d:{GROUND:1,NOSN:1},u:W.gu});
 W.item=G.mat({});W.nos=G.mat({d:{NOSN:1}});W.ink=G.ink(null,{},.016);
};
W.h=(x,z)=>{const M=W.M;const e=Math.max(ss(5,11,-x),ss(5.2,11,x)*.55,ss(7.6,13,-z),ss(8.5,14,z)*.25);const n=W.noise(x*3+500,z*3+500);let h=e*(.6+2.6*n)+(n-.5)*.12*ss(4,6,Math.abs(x));if(M&&M.R){const d=W.rd(x,z);h=h*ss(.9,3.5,d)-.34*(1-ss(.35,1.0,d))}return h};
W.rd=(x,z)=>{let m=1e9;for(const q of W.M.R.p){const d=Math.hypot(q[0]-x,q[1]-z);if(d<m)m=d}const p=W.M.R.p,a=p[0],b=p[p.length-1];if(x<a[0])m=Math.min(m,Math.abs(z-a[1]-.1*(x-a[0])));if(x>b[0])m=Math.min(m,Math.abs(z-b[1]-.15*(x-b[0])));return m};
W.paint=(k,rnd)=>{const S=G.lo?1024:2048,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),L=LK[k],r=W.gu.grc.value,sx=S/r.z,sz=S/r.w,X=v=>(v-r.x)*sx,Z=v=>(v-r.y)*sz;x.fillStyle=L.g[0];x.fillRect(0,0,S,S);const M=W.M;
 x.save();x.scale(S/2048,S/2048);const B=2048;const X2=v=>(v-r.x)*B/r.z,Z2=v=>(v-r.y)*B/r.w,U=B/r.z;
 for(let i=0;i<260;i++){const a=rnd()*B,b=rnd()*B,q=60+rnd()*190,g=x.createRadialGradient(a,b,0,a,b,q);const t=L.g[1+(i%2)];g.addColorStop(0,t+'88');g.addColorStop(.7,t+'44');g.addColorStop(1,t+'00');x.fillStyle=g;x.fillRect(a-q,b-q,q*2,q*2)}
 // 붓 자국 풀잎
 for(let i=0;i<5200;i++){const a=rnd()*B,b=rnd()*B,l=7+rnd()*13;x.strokeStyle=L.g[rnd()<.5?1:2]+(rnd()<.3?'cc':'77');x.lineWidth=2+rnd()*2.5;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+(rnd()-.5)*5,b-l*.6,a+(rnd()-.5)*12,b-l);x.stroke()}
 x.lineCap=x.lineJoin='round';
 const path=(w,cs,j=0)=>{for(const P of M.P){x.strokeStyle=cs;x.lineWidth=w*U;x.beginPath();P.p.forEach((q,i)=>{const o=j?(rnd()-.5)*j:0;if(!i)x.moveTo(X2(q[0]),Z2(-16));x.lineTo(X2(q[0]+o),Z2(q[1]+o))});x.stroke()}};
 path(1.36,L.g[1]+'88');path(1.16,k==4?'#4a4034':'#8a6a44');path(1.06,L.p[1]);path(.9,L.p[0]);
 for(const P of M.P){for(let s=0;s<P.L;s+=.05){const q=SIM.at(P,s),w=(rnd()-.5)*.85,a=X2(q[0]+Math.cos(q[2])*w),b=Z2(q[1]-Math.sin(q[2])*w);x.fillStyle=rnd()<.5?L.p[1]+'66':'#ffffff2c';x.beginPath();x.ellipse(a,b,5+rnd()*16,3+rnd()*6,rnd()*3,0,7);x.fill()}
  for(let s=0;s<P.L;s+=.2)for(const e of[-1,1]){if(rnd()<.25)continue;const q=SIM.at(P,s+rnd()*.1),w=e*(.54+rnd()*.07),px=q[0]+Math.cos(q[2])*w,pz=q[1]-Math.sin(q[2])*w;if(M.P.some(R=>SIM.near(R,px,pz)<.47))continue;const a=X2(px),b=Z2(pz),u=6+rnd()*7;x.fillStyle='#00000040';x.beginPath();x.ellipse(a+3,b+4,u,u*.75,0,0,7);x.fill();x.fillStyle=k==3?'#e9eef6':['#b9b1a0','#d0c8b6','#9d968a'][rnd()*3|0];x.beginPath();x.ellipse(a,b,u,u*.78,rnd()*3,0,7);x.fill();x.fillStyle='#ffffff55';x.beginPath();x.ellipse(a-u*.25,b-u*.3,u*.45,u*.25,0,0,7);x.fill()}}
 // 꽃과 잎, 눈
 const ds=[['#ff9ec2','#ffffff','#ffd94a'],['#ffffff','#ffe14a','#ff8a5a'],['#e8502a','#ffb52e','#c8381e'],['#ffffff','#cfdcf0','#ffffff'],['#9fc8ff','#ffe9a0','#7fb0a0']][k];
 for(let i=0;i<(k==2?1500:750);i++){const a=rnd()*B,b=rnd()*B,u=3+rnd()*4;x.fillStyle=ds[i%3]+(k==3?'aa':'dd');if(k==2){x.save();x.translate(a,b);x.rotate(rnd()*6);x.beginPath();x.ellipse(0,0,u*1.5,u*.8,0,0,7);x.fill();x.restore()}else for(let j=0;j<5;j++){x.beginPath();x.arc(a+u*Math.cos(j*1.257),b+u*Math.sin(j*1.257),u*.62,0,7);x.fill()}}
 if(k==3)for(let i=0;i<120;i++){const a=rnd()*B,b=rnd()*B,q=30+rnd()*80,g=x.createRadialGradient(a,b,0,a,b,q);g.addColorStop(0,'#ffffffaa');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(a-q,b-q,q*2,q*2)}
 // 가장자리는 한 가지 색으로
 for(const[a,b,w,h,gx,gy,hx2,hy]of[[0,0,90,B,0,0,90,0],[B-90,0,90,B,B,0,B-90,0],[0,0,B,90,0,0,0,90],[0,B-90,B,90,0,B,0,B-90]]){const g=x.createLinearGradient(gx,gy,hx2,hy);g.addColorStop(0,L.g[0]);g.addColorStop(.15,L.g[0]);g.addColorStop(1,L.g[0]+'00');x.fillStyle=g;x.fillRect(a,b,w,h)}
 if(M.R){const R=M.R.p,dr=()=>{x.beginPath();x.moveTo(X2(-16),Z2(R[0][1]-.1*(16+R[0][0])));R.forEach(q=>x.lineTo(X2(q[0]),Z2(q[1])));const e=R[R.length-1];x.lineTo(X2(18),Z2(e[1]+.15*(18-e[0])));x.stroke()};x.strokeStyle='#d9c48e';x.lineWidth=1.9*U;dr();x.globalCompositeOperation='destination-out';for(let i=0;i<9;i++){x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=(1.72-i*.085)*U;dr()}x.globalCompositeOperation='source-over'}
 x.restore();return c};
W.add=(key,list,o={})=>{if(!list.length)return;const g=G.geo[key],im=new THREE.InstancedMesh(g,o.nos?W.nos:W.item,list.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();list.forEach((a,i)=>{const[x,z,s=1,r=0,y]=a;m.compose(new V3(x,y==null?W.h(x,z):y,z),q.setFromEuler(e.set(0,r,0)),new V3(s,s,s));im.setMatrixAt(i,m)});im.castShadow=!o.ns;im.receiveShadow=true;im.frustumCulled=false;W.root.add(im);if(/^(pk|cloud)/.test(key))W.far.push(im);if(o.ink){const k=new THREE.InstancedMesh(g,W.ink,list.length);k.instanceMatrix=im.instanceMatrix;k.frustumCulled=false;W.root.add(k)}};
W.build=k=>{if(W.k==k)return;W.k=k;const M=W.M=SIM.map(k),L=LK[k],rnd=W.rng(31+k*17);if(W.root){W.s.remove(W.root);W.root.traverse(o=>o.isInstancedMesh&&o.dispose())}W.junk.forEach(j=>j.dispose());W.junk=[];W.root=new THREE.Group();W.far=[];W.s.add(W.root);
 const g=new THREE.PlaneGeometry(64,64,100,100);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,W.h(p.getX(i),p.getZ(i)));g.computeVertexNormals();g.setAttribute('aC',new THREE.BufferAttribute(new Float32Array(p.count*4),4));const gm=new THREE.Mesh(g,W.gmat);gm.receiveShadow=true;gm.frustumCulled=false;W.root.add(gm);
 const t=new THREE.CanvasTexture(W.paint(k,rnd));t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;W.gu.gm.value=t;W.junk.push(g,t);if(L.wa){W.gu.wa.value.copy(col(L.wa));W.gu.wb.value.copy(col(L.wb))}
 const U=G.U;U.leafC.value.copy(L.leaf);U.grassC.value.copy(L.grass);U.rimC.value.copy(L.rim);U.fogC.value.copy(L.fog);U.snow.value=L.snow;U.expo.value=L.ex||.8;U.night.value=L.n;U.sunD.value.copy(L.sun);W.su.top.value.copy(L.top);W.su.mid.value.copy(L.mid);W.sun.color.copy(L.sc);W.sun.intensity=L.si;W.hemi.color.copy(L.sk);W.hemi.groundColor.copy(L.gd);W.hemi.intensity=L.hi;W.sun.position.copy(L.sun).multiplyScalar(28);W.E=M.E;
 // 자리 고르기
 const E=M.E,used=[],ok=(x,z,r,pr=.62)=>{for(const P of M.P)if(SIM.near(P,x,z)<pr+r)return false;for(const q of M.pads)if(Math.hypot(q.x-x,q.z-z)<.62+r)return false;if(M.R&&W.rd(x,z)<.9+r)return false;if(Math.abs(x-E[0])<2.7+r&&z>E[1]-1.2-r&&z<E[1]+2.2)return false;for(const u of used)if(Math.hypot(u[0]-x,u[1]-z)<u[2]+r)return false;used.push([x,z,r]);return true};
 const far=[];// 봉우리
 W.add('pk1',[[0,-16.5,1.15,.3,-.4],[-15.5,-1,1.05,2,-.3]],{ns:1});W.add('pk2',[[-5.2,-15.6,1,1.2,-.3],[5.4,-15.9,1.08,3,-.3],[-14.8,-7,1,.4,-.3],[-15.2,6,1.05,2.6,-.3]],{ns:1});W.add('pk3',[[-10.4,-14,1.1,.8,-.3],[10.2,-14.3,1.15,4,-.3],[-2.6,-13,.62,2,-.1],[2.9,-13.2,.7,1,-.1],[-12.6,2.6,.7,3,-.1],[-12.8,-3.8,.66,1,-.1],[14,-9,1.2,2,-.3]],{ns:1});
 // 집과 마당
 const hx=E[0]>0?-1:1,ho=[];W.add(k==4?'i8':k==1?'i6':'i5',[[-4.9,8.6,k==4?2.2:2.5,Math.PI*.75-(k==1?.3:0)]],{nos:0});used.push([-4.9,8.6,2.2]);W.add('i4',[[-8.6,5.4,2.3,1.9],[6.8,-9.6,2.2,-.5]]);used.push([-8.6,5.4,1.8],[6.8,-9.6,1.7]);
 W.add('jars',[[E[0]+3.25>4.6?E[0]-3.2:E[0]+3.25,E[1]+.9,.92,-.25]],{ink:1});used.push([E[0]+3.25>4.6?E[0]-3.2:E[0]+3.25,E[1]+.9,.9]);
 W.add('mat',[[E[0],E[1]+.55,.86,0,.0]],{nos:1,ns:1});
 const wl=[];for(let i=0;i<5;i++)wl.push([5.4,7.9-i*2.06,1,Math.PI/2]);if(k!=1)W.add('wall',wl.slice(0,k==4?5:2));const fe=[];for(let i=0;i<4;i++)fe.push([5.3,-5.4-i*1.95+2*(k%2),1,Math.PI/2]);W.add('fence',fe,{ink:1});for(const a of[...(k!=1?wl.slice(0,k==4?5:2):[]),...fe])used.push([a[0],a[1],.9]);
 const pick=(n,x0,x1,z0,z1,r,s0,s1,pr)=>{const o=[];for(let i=0;i<n*14&&o.length<n;i++){const x=lerp(x0,x1,rnd()),z=lerp(z0,z1,rnd());if(ok(x,z,r,pr))o.push([x,z,lerp(s0,s1,rnd()),rnd()*6.28])}return o};
 const T=L.tree;W.add(T[0],[...pick(9,-10.5,-5,-9,9,.95,1,1.45),...pick(7,-9,9,-12,-7.9,.95,1.1,1.5)],{ink:1});W.add(T[1],[...pick(6,-9,-4.9,-8,8,.7,.9,1.25),...pick(4,-8,8,-10.5,-7.5,.7,.9,1.3),...pick(3,6.2,9,-8,5,.7,.8,1)],{ink:1});
 W.add(k==4?'pine2':'pine1',[...pick(5,-11,-5,-10,9,.8,1,1.4),...pick(4,-8,8,-12,-8,.8,1,1.5),...pick(2,6.5,9,-10,-4,.8,.9,1.1)],{ink:1});
 W.add('bush',[...pick(5,-5.5,5.5,-8,7.5,.34,.5,.75),...pick(10,-9,9,-9,10,.4,.8,1.3)],{ink:1});
 W.add('rock1',[...pick(5,-5,5,-7,7,.3,.4,.65),...pick(6,-9,9,-10,10,.4,.8,1.3)],{ink:1});W.add('rock2',pick(6,-8,8,-9,8,.4,.7,1.2),{ink:1});
 if(k<3||k==4){W.add('fl1',pick(k==4?8:16,-5.5,6,-8,9,.14,.9,1.3,.58),{ns:1});W.add('fl2',pick(12,-5.5,6,-8,9,.14,.9,1.3,.58),{ns:1});W.add('fl3',pick(k==2?16:8,-5.5,6,-8,9,.14,.9,1.3,.58),{ns:1})}
 if(k==2){W.add('hay',pick(5,-7,7,-8,8,.55,.9,1.2),{ink:1});W.add('scare',pick(2,-5,5,-7,4,.45,1,1),{ink:1})}if(k==1)W.add('scare',pick(1,-5,5,-7,-2,.45,1,1),{ink:1});
 if(k==3){W.add('snowman',pick(3,-5,5.5,-7,7,.4,1,1.2),{ink:1,nos:1});W.add('cab',[...pick(5,-5,5.5,-2,8,.45,1,1.3)],{ink:1,nos:1})}if(k==0)W.add('cab',pick(4,-5,5.5,1,8,.45,.9,1.1),{ink:1});
 if(M.R){const o=[];for(let i=0;i<8;i++){const q=M.R.p[Math.floor((i+.5)/8*M.R.p.length)];if(SIM.near(M.P[0],q[0],q[1])>1.1)o.push([q[0]+(rnd()-.5)*.3,q[1]+(rnd()-.5)*.3,.95,rnd()*6,-.2])}W.add('lotus',o,{nos:1});let b=null,bd=9;for(let s=0;s<M.P[0].L;s+=.05){const q=SIM.at(M.P[0],s),d=W.rd(q[0],q[1]);if(d<bd){bd=d;b=q}}W.br=b;W.add('bridge',[[b[0],b[1],1.05,b[2]-Math.PI/2,-.02]],{ink:1})}else W.br=null;
 // 청사초롱
 const la=[[E[0]-2.3,E[1]-.5,1.05,.3],[E[0]+2.15,E[1]-.7,1.05,2.6]];if(k==4)la.push(...pick(3,-5.4,5.3,-7,4,.25,1.1,1.1));W.add('lantp',la,{ink:1});for(let i=0;i<6;i++){const a=la[i]||[0,0];U.lamp.value[i].set(a[0]+Math.cos(a[3]||0)*.34,1.15,a[1]-Math.sin(a[3]||0)*.34,la[i]?.8:0)}if(k==4)U.lamp.value[5].set(E[0],1.5,E[1]+.5,.5);
 const tf=[];for(let i=0;i<900&&tf.length<420;i++){const x=lerp(-7,7,rnd()),z=lerp(-9,9,rnd());if(M.P.some(P=>SIM.near(P,x,z)<.62)||M.pads.some(q=>Math.hypot(q.x-x,q.z-z)<.6)||M.R&&W.rd(x,z)<1)continue;tf.push([x,z,.7+rnd()*.7,rnd()*6])}if(k!=3)W.add('tuft',tf,{ns:1});else W.add('tuft',tf.slice(0,120),{ns:1,nos:1});
 W.add('cloud',[[-8,-13,1.3,0,1.6],[7.5,-12.5,1.5,1,1.3],[1,-14,1.1,2,2.4],[-13,-5,1.2,1.5,1.5],[-13,5,1.3,1.2,1.6]],{ns:1,nos:1});
};

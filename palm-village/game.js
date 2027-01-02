'use strict';
const $=i=>document.getElementById(i),T_={},LOW=matchMedia('(pointer:coarse)').matches;
const g={mode:'load',cells:[],t:0,busy:0,hov:-1,sug:-1,idle:0,shake:0,smile:0,q:0};
const SV={clear:{},best:0,bestT:0,seen:{},snd:1,q:-1,cur:null,intro:0};try{Object.assign(SV,JSON.parse(localStorage.palm1||'{}'))}catch(e){}
const save=()=>{try{localStorage.palm1=JSON.stringify(SV)}catch(e){}};
const DESC={1:'손톱만 한 시작',2:'나비가 먼저 아는 곳',3:'그늘 하나가 생겼어요',4:'첫 아궁이에 불이 들어와요',5:'장독대가 익어 가요',6:'바람 쐬기 좋은 자리',7:'멀리서도 보여요',8:'마을의 큰 어른',9:'달이 내려와 앉았어요',11:'잠든 꼬마 도깨비가 쌓은 것',12:'마을을 지키는 두 얼굴',13:'소원을 다는 나무',14:'복을 물고 와요',20:'무엇이든 되어 합쳐져요',21:'칸 하나를 뿅 비워요',30:'한 칸씩 돌아다녀요',31:'머물다 선물을 두고 가요',40:'방망이로 깨요',41:'옆에서 합치면 녹아요'};
const SC={1:1.55,2:1.42,3:1.3,4:1.34,5:1.18,6:1.2,7:1.14,8:1.02,9:1.1,11:1.4,12:1.32,13:1.1,14:1.25,20:1.35,21:1.35,30:1.6,31:1.95,40:1.25,41:1.3};
const GK=t=>t<10?'i'+t:t<20?'a'+(t-10):{20:'orb',21:'bat',30:'imp',31:'mag',40:'rock',41:'snow'}[t];
const PY=.07;
// ---------- 준비 ----------
const cv=$('c'),rd=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false});rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFShadowMap;rd.shadowMap.autoUpdate=false;rd.info.autoReset=false;
const scn=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,1,400),post=new G.Post(rd);
const CV={p:new V3(0,9,40),t:new V3(0,0,0),o:0},CT={p:new V3(),t:new V3(),o:0};
let dirty=2,ghost,rings,pads,ppl=[],fxp,items=new THREE.Group();
const pick=a=>a[Math.random()*a.length|0],rr=(a,b)=>a+Math.random()*(b-a);
// 움직임: 끝나면 알려 주는 짧은 시간표
const TW=[];const tw=(d,f,dl=0)=>new Promise(r=>TW.push({t:-dl,d,f,r}));const wait=d=>tw(d,()=>{});
const eo=x=>1-Math.pow(1-x,3),eb=x=>{const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)},el=x=>x>=1?1:1-Math.pow(2,-9*x)*Math.cos(x*13);
// ---------- 그림 도장(아이콘) ----------
const ICON={};
function icons(){const S=192,rt=new THREE.WebGLRenderTarget(S,S),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(20,1,.1,50),d=new THREE.DirectionalLight(0xfff0d8,1.75),h=new THREE.HemisphereLight(0xd8e6ff,0xc9a98a,.75);d.position.set(-3,6,4);s.add(d,h);const m=G.mat({icon:1}),b=new Uint8Array(S*S*4),K=document.createElement('canvas'),k=K.getContext('2d'),o=document.createElement('canvas'),x=o.getContext('2d');K.width=K.height=S;o.width=o.height=112;x.imageSmoothingQuality='high';
 G.U.leafC.value.copy(SEA[0].leaf);G.U.grassC.value.copy(SEA[0].grass);G.U.snow.value=0;G.U.night.value=0;G.U.sunD.value.set(-.4,.7,.5).normalize();G.U.rimC.value.set(.5,.45,.4);G.U.fogD.value.set(900,999);rd.setClearColor(0,0);
 for(const t of[1,2,3,4,5,6,7,8,9,11,12,13,14,20,21,30,31,40,41]){const q=G.geo[GK(t)],e=new THREE.Mesh(q,m);e.rotation.y=t==31?-.9:t==7?.5:.28;const r=q.boundingSphere.radius,y=q.lo[1]+q.size[1]/2;s.add(e);const D=r/Math.sin(.1745)*.93;c.position.set(0,y+D*.38,D*.92);c.lookAt(0,y,0);if(t==31){const w=new THREE.Mesh(G.geo.wing,m);w.position.set(.08,.3,0);w.rotation.z=-.5;e.add(w)}
  rd.setRenderTarget(rt);rd.clear();rd.render(s,c);rd.readRenderTargetPixels(rt,0,0,S,S,b);const im=k.createImageData(S,S);for(let j=0;j<S;j++)im.data.set(b.subarray((S-1-j)*S*4,(S-j)*S*4),j*S*4);k.putImageData(im,0,0);x.clearRect(0,0,112,112);x.drawImage(K,0,0,112,112);ICON[t]=o.toDataURL();s.remove(e)}
 rd.setRenderTarget(null);rt.dispose();G.U.fogD.value.set(40,150)}
// ---------- 칸 바닥 ----------
const hexR=(a,r)=>{const k=Math.PI/3;let b=((a%k)+k)%k-k/2;return Math.min(r/Math.cos(b)*.866,r*.945)}; // 모서리를 둥글린 육각형
function buildPads(B){if(pads){scn.remove(pads,rings);pads.geometry.dispose()}const N=24,p=[],n=[],c=[],ix=[],prof=[[.82,PY,0,1],[.89,PY-.015,.5,.86],[.925,.02,.95,.3],[.925,-.03,1,0]];
 B.forEach((q,k)=>{const b=p.length/3;q.v0=b;q.X=q.x*W.hs;q.Z=q.z*W.hs;p.push(q.X,PY,q.Z);n.push(0,1,0);c.push(1,1,1,.1);for(const[r,y,o,u]of prof)for(let i=0;i<N;i++){const a=i/N*Math.PI*2+Math.PI/2,R=hexR(a-Math.PI/2+Math.PI/6-Math.PI/6,r);p.push(q.X+Math.cos(a)*R,y,q.Z+Math.sin(a)*R);n.push(Math.cos(a)*o,u,Math.sin(a)*o);c.push(1,1,1,.1)}
  for(let i=0;i<N;i++){const j=(i+1)%N;ix.push(b,b+1+j,b+1+i);for(let z=0;z<3;z++){const s=b+1+z*N,e=s+N;ix.push(s+i,s+j,e+i,s+j,e+j,e+i)}}q.v1=p.length/3});
 const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(p,3));e.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));e.setAttribute('aC',new THREE.Float32BufferAttribute(c,4));e.setIndex(ix);pads=new THREE.Mesh(e,G.mat({d:{PAD:1,NOSN:.8}}));pads.receiveShadow=true;scn.add(pads);
 const rp=[],ri=[];for(let i=0;i<=36;i++){const a=i/36*Math.PI*2+Math.PI/2;for(const r of[.5,.9]){const R=hexR(a-Math.PI/2,r);rp.push(Math.cos(a)*R,0,Math.sin(a)*R)}if(i<36)ri.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3)}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));rg.setIndex(ri);const ra=[];for(let i=0;i<rp.length/3;i++)ra.push(i%2);rg.setAttribute('e',new THREE.Float32BufferAttribute(ra,1));const st=new THREE.InstancedBufferAttribute(new Float32Array(B.length*2),2);rg.setAttribute('st',st);
 rings=new THREE.InstancedMesh(rg,new THREE.ShaderMaterial({uniforms:G.U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'attribute float e;attribute vec2 st;varying float E;varying vec2 S;void main(){E=e;S=st;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying float E;varying vec2 S;uniform float time;void main(){vec3 c=S.y>1.5?vec3(1.,.36,.26):S.y>.5?vec3(1.,1.,1.):vec3(1.,.80,.18);float k=S.y>.5?1.:.62+.38*sin(time*4.);gl_FragColor=vec4(c,S.x*k*(.22+.78*smoothstep(.45,.85,E)));}'}),B.length);rings.st=st;rings.frustumCulled=false;rings.renderOrder=2;const o=new THREE.Object3D();B.forEach((q,i)=>{o.position.set(q.X,PY+.02,q.Z);o.updateMatrix();rings.setMatrixAt(i,o.matrix)});scn.add(rings)}
const YARD={4:1,5:1,6:2,7:2,8:2,14:2,12:1,11:3,13:3};
function paint(i,t){const q=g.B[i],c=pads.geometry.attributes.aC,k=YARD[t],h=((q.q*7+q.r*13)%5+5)%5*.018,base=k==1?[.86,.72,.5,0]:k==2?[.78,.74,.66,0]:k==3?[.72,.72,.66,.1]:[.99-h,.99-h,.96-h,.1];for(let v=q.v0;v<q.v1;v++){const e=v-q.v0>24?.86:1,w=k&&k<3&&v-q.v0>48;w?c.setXYZW(v,.8,.8,.78,.1):c.setXYZW(v,base[0]*e,base[1]*e,base[2]*e,base[3])}c.needsUpdate=true}
// ---------- 물건 ----------
function mk(t,mat){const o=new THREE.Group(),b=new THREE.Mesh(G.geo[GK(t)],mat||W.item);b.castShadow=!mat;b.receiveShadow=true;o.add(b);o.b=b;o.t=t;o.s=SC[t];o.ph=Math.random()*6;o.scale.setScalar(o.s);if(t==31){o.w=[1,-1].map(s=>{const w=new THREE.Mesh(G.geo.wing,s>0?W.item:W.back);w.position.set(s*.08,.3,0);w.scale.x=s;b.add(w);return w})}
 o.ry=t==1||t==2||t==3||t==40||t==41||t==11?rr(0,6):t==30||t==31?rr(-.5,.5):t>3&&t<9?rr(-.3,.3):rr(-.12,.12);o.rotation.y=o.ry;return o}
function setC(i,t,an){const q=g.B[i];if(q.o){items.remove(q.o);q.o=null}if(t){const o=mk(t);o.position.set(q.X,PY,q.Z);items.add(o);q.o=o;if(an){o.scale.setScalar(.01);tw(.5,k=>o.scale.setScalar(Math.max(.01,o.s*el(k))))}seen(t)}paint(i,t);dirty=8}
const seen=t=>{if(!SV.seen[t]){SV.seen[t]=1;save()}};
function syncAll(an){g.B.forEach((q,i)=>{const t=g.s.c[i];if((q.o?q.o.t:0)!=t)setC(i,t,an);else paint(i,t)})}
// ---------- 반짝이와 연기 ----------
const PN=260,P={i:0,p:new Float32Array(PN*3),c:new Float32Array(PN*4),z:new Float32Array(PN),d:[]};for(let i=0;i<PN;i++)P.d.push({l:0});
function initP(){const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.BufferAttribute(P.p,3));e.setAttribute('cl',new THREE.BufferAttribute(P.c,4));e.setAttribute('sz',new THREE.BufferAttribute(P.z,1));P.m=new THREE.Points(e,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1}},vertexShader:'attribute vec4 cl;attribute float sz;uniform float k;varying vec4 C;void main(){C=cl;vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=sz*k/-v.z;}',fragmentShader:'varying vec4 C;void main(){vec2 u=gl_PointCoord*2.-1.;float d=length(u);float a=C.a>1.?exp(-d*d*3.)*(C.a-1.)+step(d,.3)*(C.a-1.):smoothstep(1.,.5,d)*C.a;if(a<.01)discard;gl_FragColor=vec4(C.rgb,min(a,1.));}'}));P.m.frustumCulled=false;P.m.renderOrder=5;scn.add(P.m)}
// glow>0 이면 빛나는 것
const puff=(x,y,z,o)=>{const d=P.d[P.i];P.i=(P.i+1)%PN;Object.assign(d,{x,y,z,vx:0,vy:0,vz:0,g:0,dr:1,l:1,m:1,s:.2,s1:null,c:[1,1,1],a:1,glow:0},o);d.m=d.l};
function tickP(dt){for(let i=0;i<PN;i++){const d=P.d[i];if(d.l<=0){P.z[i]=0;continue}d.l-=dt;d.vy-=d.g*dt;const k=Math.exp(-d.dr*dt);d.vx*=k;d.vy*=k;d.vz*=k;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const t=1-Math.max(0,d.l)/d.m,a=d.a*Math.min(1,t*9)*(1-t*t);P.p[i*3]=d.x;P.p[i*3+1]=d.y;P.p[i*3+2]=d.z;P.c.set([d.c[0],d.c[1],d.c[2],d.glow?1.001+a:a*.99],i*4);P.z[i]=d.s1!=null?lerp(d.s,d.s1,t):d.s*(d.glow?1:1-t*.5)}const a=P.m.geometry.attributes;a.position.needsUpdate=a.cl.needsUpdate=a.sz.needsUpdate=true}
const PAL=[[1,.72,.85],[1,.9,.45],[.65,.9,.5],[1,.98,.9],[1,.6,.35]];
function burst(q,n,pw=1){for(let i=0;i<n;i++){const a=rr(0,6.28),v=rr(1,3.4)*pw;puff(q.X,PY+.35,q.Z,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:rr(2,5)*pw,g:7,dr:1.4,l:rr(.6,1.2),s:rr(.13,.26),c:pick(PAL),glow:i%3==0?1:0})}}
const dust=(q,n=7)=>{for(let i=0;i<n;i++){const a=i/n*6.28+rr(0,.5);puff(q.X+Math.cos(a)*.4,PY+.08,q.Z+Math.sin(a)*.4,{vx:Math.cos(a)*1.5,vz:Math.sin(a)*1.5,vy:.5,dr:4,l:.55,s:.2,s1:.5,c:[1,.97,.88],a:.55})}};
const lantern=()=>{const a=rr(0,6.28),r=rr(1,6);puff(Math.cos(a)*r,rr(-.2,.6),Math.sin(a)*r,{vx:rr(-.2,.2),vy:rr(.7,1.5),vz:rr(-.5,.1),dr:.02,l:rr(5,8),s:rr(.5,.85),c:[1,.68,.3],glow:1})};
// ---------- 마을 사람 ----------
function buildPeople(){const m={},V=[];g.B.forEach((q,i)=>{for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6,x=q.X+Math.cos(a)*.985,z=q.Z+Math.sin(a)*.985,key=Math.round(x*9)+','+Math.round(z*9);q.vn=q.vn||[];if(m[key]==null){m[key]=V.length;V.push({x,z,n:[]})}q.vn[k]=m[key]}for(let k=0;k<6;k++){const a=q.vn[k],b=q.vn[(k+1)%6];if(!V[a].n.includes(b)){V[a].n.push(b);V[b].n.push(a)}}});g.V=V;g.pp=[];
 if(!ppl.length)for(const k of['p1','p2','p3']){const e=new THREE.InstancedMesh(G.geo[k],W.item,6);e.castShadow=false;e.receiveShadow=true;e.frustumCulled=false;scn.add(e);ppl.push(e)}}
function popTarget(){const H={4:1,5:2,6:2,7:2,8:4,9:3};let n=0;for(const v of g.s.c)n+=H[v]||0;return Math.min(18,n)}
const _m=new THREE.Object3D();
function tickPeople(dt){const n=g.s?popTarget():0,homes=[];if(g.pp.length<n){g.B.forEach((q,i)=>{if(g.s.c[i]>3&&g.s.c[i]<10)homes.push(q)});if(homes.length){const a=pick(pick(homes).vn);g.pp.push({a,b:pick(g.V[a].n),k:0,v:rr(.3,.5),s:0,ph:rr(0,6),w:0})}}else if(g.pp.length>n)g.pp.pop();
 const ct=[0,0,0];g.pp.forEach((p,i)=>{p.s=Math.min(1,p.s+dt*3);if(p.w>0)p.w-=dt;else{p.k+=p.v*dt;if(p.k>=1){const c=p.a;p.a=p.b;const o=g.V[p.a].n.filter(x=>x!=c);p.b=o.length?pick(o):c;p.k=0;if(Math.random()<.25)p.w=rr(.5,2.5)}}const A=g.V[p.a],B=g.V[p.b],mv=p.w<=0,h=mv?Math.abs(Math.sin(g.t*9+p.ph)):0;let an=Math.atan2(B.x-A.x,B.z-A.z);_m.position.set(lerp(A.x,B.x,p.k),.02+h*.06,lerp(A.z,B.z,p.k));_m.rotation.set(0,an,mv?Math.sin(g.t*9+p.ph)*.09:0);_m.scale.setScalar(1.05*p.s);_m.updateMatrix();const z=i%3;ppl[z].setMatrixAt(ct[z]++,_m.matrix)});ppl.forEach((e,i)=>{e.count=ct[i];e.instanceMatrix.needsUpdate=true})}
// ---------- 카메라 ----------
function frame(){const w=innerWidth,h=innerHeight,a=w/h,pt=a<1,tn=Math.tan(14*Math.PI/180);
 const el=.76,D=pt?Math.max(6.15/(tn*a),6.2/tn*.8):Math.max(7.4/tn,6.9/(tn*a)*1.25);g.play={p:new V3(0,Math.sin(el)*D,Math.cos(el)*D),t:new V3(0,0,0),o:pt?-.035:-.0,x:pt?0:Math.min(.09,110/w)};
 const D2=pt?Math.max(8.8/(tn*a),30):Math.max(36,9/(tn*a));g.ttl={p:new V3(0,Math.sin(.5)*D2,Math.cos(.5)*D2),t:new V3(0,-.6,-6),o:pt?-.02:.03,x:0};
 const D3=pt?Math.max(9/(tn*a),30):34;g.face={p:new V3(0,Math.sin(.42)*D3*.72,Math.cos(.42)*D3*.72-4),t:new V3(0,0,-15),o:pt?.0:.0,x:0}}
function size(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,[2,1.6,1.25,1][g.q]);rd.setPixelRatio(d);rd.setSize(w,h,false);cam.aspect=w/h;frame();g.post=g.q<3;if(g.post)post.size(Math.round(w*d),Math.round(h*d),g.q<2);post.out.uniforms.tilt.value=g.q<2?.8:0;P.m.material.uniforms.k.value=W.air.material.uniforms.sz.value=h*d/(2*Math.tan(14*Math.PI/180));W.air.material.uniforms.sz.value*=.1;CUT=1;dirty=2}
let CUT=1;const camTo=(k,now)=>{g.cam=k;if(now)CUT=1};
function tickCam(dt){const o=g[g.cam];{const D=CV.p.distanceTo(CV.t);G.U.fogD.value.set(D+14,D+130)}const _=0,k=CUT?1:1-Math.exp(-dt*2.1);CUT=0;CV.p.lerp(o.p,k);CV.t.lerp(o.t,k);CV.o=lerp(CV.o,o.o,k);CV.x=lerp(CV.x||0,o.x,k);const s=g.shake;g.shake*=Math.exp(-dt*7);cam.position.copy(CV.p);const sw=Math.sin(g.t*.23)*(g.cam=='play'?.25:1.1);cam.position.x+=sw+Math.sin(g.t*61)*s*.16;cam.position.y+=Math.sin(g.t*53)*s*.16+Math.sin(g.t*.31)*.15;cam.lookAt(CV.t);const w=innerWidth,h=innerHeight;cam.setViewOffset(w,h,w*CV.x,-h*CV.o,w,h);cam.updateMatrixWorld()}
// ---------- 글자 ----------
const fx=$('fx'),pv=new V3();const scr=(x,y,z)=>{pv.set(x,y,z).project(cam);return[(pv.x*.5+.5)*innerWidth,(-pv.y*.5+.5)*innerHeight]};
function pts(q,txt,big){const e=document.createElement('div');e.className='pts'+(big?' big':'');e.textContent=txt;const[x,y]=scr(q.X,1.3,q.Z);e.style.left=clamp(x,50,innerWidth-50)+'px';e.style.top=y+'px';fx.append(e);setTimeout(()=>e.remove(),1150)}
function say(a,b){const e=$('say');e.className='';e.innerHTML='';e.append(a);if(b){const s=document.createElement('small');s.textContent=b;e.append(s)}void e.offsetWidth;e.className='on'}
let tipT=0;const tip=(s,d=3.2)=>{$('tip').textContent=s||'';$('tip').hidden=!s;tipT=s?d:0};
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xac00;return w+(c>=0&&c%28?a:b)};
function hud(){const s=g.s,st=g.st;$('sn').textContent=st.id==9?'마을':st.name;$('seal').className=st.name.length>1||st.id==9?'two':'';$('dl').textContent=st.moves?'해 질 때까지':'지은 지';$('mv').textContent=st.moves?s.left+'수':s.turn+'수';$('day').className=st.moves&&s.left<=8?'low':'';$('sunp').style.left=(st.moves?clamp(1-s.left/Math.max(st.moves,s.left)):(s.turn%50)/50)*96+2+'%';$('pt').textContent=s.score.toLocaleString();
 const gl=$('goal');gl.innerHTML='';for(const x of R.goals(s,st)){const l=document.createElement('li');l.className=x.ok?'ok':'';const m=new Image;m.src=ICON[x.t];m.alt='';const b=document.createElement('b');b.textContent=x.ok?'다 됐어요':x.have+'/'+x.n;l.append(m,NAMES[x.t]+' ',b);gl.append(l)}
 if(st.id==9){const l=document.createElement('li');l.style.paddingLeft='12px';l.textContent='최고 '+Math.max(SV.best,s.score).toLocaleString()+'점';gl.append(l)}
 const p=s.q[0];if(g.shown!=p+'/'+s.turn){$('ci').src=ICON[p];$('cur').classList.remove('pop');void $('cur').offsetWidth;$('cur').classList.add('pop');g.shown=p+'/'+s.turn}$('cn').textContent=NAMES[p];$('cs').textContent=p==ORB?'둘이 모인 곳 옆에 놓으면 셋이 돼요':p==BAT?'없앨 것을 눌러요':p==IMP?'둘레를 다 막으면 잠들어요':p==MAG?'조금 뒤 선물을 두고 가요':R.top(p)?'더 자랄 수 없어요':'셋이면 '+NAMES[p+1];
 $('ni').src=ICON[s.q[1]];$('hi').hidden=!s.hold;if(s.hold)$('hi').src=ICON[s.hold];$('un').textContent=s.undo;$('undo').disabled=!s.undo||!g.past.length;$('bk').textContent=s.bok;$('borb').disabled=s.bok<COST[20]||s.q[0]==ORB;$('bbat').disabled=s.bok<COST[21]||s.q[0]==BAT;marks()}
// 놓으면 합쳐지는 칸은 늘 금빛으로
function marks(){const a=rings.st.array;a.fill(0);const s=g.s;if(s&&g.mode=='play'&&!s.over){g.B.forEach((q,i)=>{if(g.hov<0){const l=R.look(g.B,s,i,s.q[0]);if(l&&l.ev.length)a.set([.95,0],i*2)}});
  if(g.hov>=0){const l=R.look(g.B,s,g.hov,s.q[0]);a.set([1,l?(l.hit?2:1):2],g.hov*2);if(l)for(const e of l.ev)for(const k of e.from)a.set([1,0],k*2)}else if(g.sug>=0&&a[g.sug*2]==0)a.set([.9,1],g.sug*2)}rings.st.needsUpdate=true}
// ---------- 좋은 자리 찾기 ----------
const suggest=()=>R.hint(g.B,g.s);
// ---------- 손길 ----------
let bub,finger;const rc=new THREE.Raycaster(),pl=new THREE.Plane(new V3(0,1,0),-.1),hit=new V3();
function cellAt(x,y){rc.setFromCamera({x:x/innerWidth*2-1,y:-(y/innerHeight)*2+1},cam);if(!rc.ray.intersectPlane(pl,hit))return-1;let b=-1,m=1.05;g.B.forEach((q,i)=>{const d=Math.hypot(q.X-hit.x,q.Z-hit.z);if(d<m){m=d;b=i}});return b}
function hover(i){if(i==g.hov)return;g.hov=i;if(ghost){scn.remove(ghost);ghost=null}if(bub){bub.remove();bub=null}for(const q of g.B)if(q.o)q.o.lean=0;if(i<0){marks();return}const s=g.s,p=s.q[0],q=g.B[i],l=R.look(g.B,s,i,p);bub=document.createElement('div');bub.className='bub';
 const add=(t,x)=>{const m=new Image;m.src=ICON[t];m.alt='';bub.append(m,x)};
 if(l){if(p!=BAT){ghost=mk(p,W.gm);ghost.position.set(q.X,PY,q.Z);scn.add(ghost)}for(const e of l.ev)for(const k of e.from)if(g.B[k].o)g.B[k].o.lean=i+1;if(l.ev.length)add(l.t,josa(NAMES[l.t],'이','가')+' 돼요');else if(p==BAT)add(21,s.c[i]==IMP?'재우기':josa(NAMES[s.c[i]],'을','를')+' 없애기');else if(l.plain)add(1,'그냥 새싹이 돼요');else{bub.remove();bub=null}}
 else{const t=s.c[i];if(t){add(t,NAMES[t]+' · '+(t<20?R.top(t)?'다 자랐어요':'셋이면 '+NAMES[t+1]:DESC[t]))}else{bub.className='bub no';bub.append(p==BAT?'없앨 것이 없어요':'여기엔 놓을 수 없어요')}}
 if(bub){fx.append(bub);bubAt(i)}marks()}
const bubAt=i=>{const q=g.B[i],t=g.s.c[i],hh=Math.max(t?G.geo[GK(t)].size[1]*SC[t]:0,ghost?G.geo[GK(ghost.t)].size[1]*ghost.s:0,.8),[x,y]=scr(q.X,hh+.45,q.Z);const w=bub.offsetWidth/2+6;bub.style.left=clamp(x,w,innerWidth-w)+'px';bub.style.top=Math.max(y,150)+'px'};
let pid=null;
cv.addEventListener('pointerdown',e=>{A.init();if(g.mode!='play'||g.busy||pid!=null)return;pid=e.pointerId;try{cv.setPointerCapture(pid)}catch(x){}g.idle=0;hover(cellAt(e.clientX,e.clientY));A.x('deok',.12,1.5)});
cv.addEventListener('pointermove',e=>{if(g.mode!='play'||g.busy)return;if(pid==null){if(e.pointerType=='mouse')hover(cellAt(e.clientX,e.clientY));return}if(e.pointerId==pid){const c=cellAt(e.clientX,e.clientY);if(c!=g.hov){hover(c);A.x('deok',.07,1.7)}}});
cv.addEventListener('pointerup',e=>{if(e.pointerId!=pid)return;pid=null;if(g.mode!='play'||g.busy)return;const i=cellAt(e.clientX,e.clientY);hover(-1);if(i>=0)act(i)});
cv.addEventListener('pointercancel',()=>{pid=null;hover(-1)});cv.addEventListener('pointerleave',()=>{if(pid==null)hover(-1)});
async function act(i){const s=g.s,st=g.st,p=s.q[0];if(g.busy||s.over)return;if(!R.can(g.B,s,i,p)){const o=g.B[i].o;if(o){tw(.35,k=>{o.rotation.z=Math.sin(k*22)*(1-k)*.14});A.x('gung',.3,1.4)}if(p!=BAT&&s.c[i])tip(s.c[i]==SNOW?'눈더미는 바로 옆에서 무언가를 합치면 녹아요.':'빈 칸에 놓아 주세요.',2.4);else if(p==BAT)tip('없애고 싶은 것을 눌러 주세요.');return}
 const old=JSON.stringify(s);if(g.tut>=0&&st.id==0)g.tut++;if(finger){finger.remove();finger=null}tip('');g.busy=1;g.sug=-1;g.idle=0;const ev=R.play(g.B,s,st,i);g.past.push(old);if(g.past.length>3)g.past.shift();marks();await show(ev,i);syncAll();g.busy=0;SV.cur=s.over?null:{s,id:st.id};if(st.id==9&&s.score>SV.best){SV.best=s.score;SV.bestT=Math.max(SV.bestT,s.best)}save();hud();if(s.over)finish();else{tutor();warn()}}
function warn(){const s=g.s,f=s.c.filter(v=>!v).length;if(!f&&s.q[0]!=BAT){tip(s.hold==BAT?'빈 칸이 없어요. 보따리에서 방망이를 꺼내 한 칸을 비워요.':'빈 칸이 없어요. 아래의 방망이를 사서 한 칸을 비워요.',9);return}if(f<=3&&f>0&&!g.w1){g.w1=1;tip('빈 칸이 얼마 없어요. 복으로 방망이를 사면 한 칸을 비울 수 있어요.',5)}if(f>6)g.w1=0;if(g.st.moves&&s.left==10)tip('해가 지고 있어요. 열 수 남았어요.',4)}
// 일어난 일을 차례로 보여 준다
async function show(ev,last){let hops=[];for(const e of ev){const q=g.B[e.i];
 if(e.e=='hop'||e.e=='fly'){const o=q.o,z=g.B[e.j];if(!o)continue;q.o=null;z.o=o;paint(e.i,0);const a=o.position.clone(),H=e.e=='fly'?2.2:.55,dr=Math.atan2(z.X-q.X,z.Z-q.Z);hops.push(tw(e.e=='fly'?.6:.34,k=>{const t=k*k*(3-2*k);o.position.set(lerp(a.x,z.X,t),PY+Math.sin(k*Math.PI)*H,lerp(a.z,z.Z,t));o.rotation.y=lerp(o.ry,dr,Math.min(1,k*3));o.fl=e.e=='fly'&&k<1;if(k>=1){o.ry=dr*.5;dirty=6}},hops.length*.03));if(e.e=='hop')A.x('deok',.14,.8+Math.random()*.3,.04);else A.x('wh',.22,1.4);continue}
 if(hops.length){await Promise.all(hops);hops=[]}
 if(e.e=='put'){setC(e.i,e.t);const o=q.o;tw(.3,k=>{const s=k<.45?1+.0*k:1-.2*Math.sin((k-.45)/.55*Math.PI);o.position.y=PY+(k<.45?(1-k/.45)**2*1.1:0);o.scale.set(o.s*(2-s),o.s*s,o.s*(2-s))});await wait(.13);dust(q);A.x('buk',.34,1.25+Math.random()*.1,.01,{rev:.1});A.x('gung',.25,1.5,.01);if(ev.some(x=>x.e=='merge'))await wait(.14)}
 else if(e.e=='turn'){await wait(.15);setC(e.i,e.t,1)}
 else if(e.e=='merge'){const os=e.from.map(k=>{const o=g.B[k].o;g.B[k].o=null;paint(k,0);return o}).filter(o=>o);if(q.o){const c=q.o;tw(.24,k=>c.scale.setScalar(c.s*(1+.16*Math.sin(k*3.14))))}
  await Promise.all(os.map((o,n)=>{const a=o.position.clone();return tw(.27,k=>{const t=k*k;o.position.set(lerp(a.x,q.X,t),PY+Math.sin(k*Math.PI)*.75,lerp(a.z,q.Z,t));o.scale.setScalar(o.s*(1-.6*t));o.rotation.y=o.ry+k*3;dirty=3},n*.035)}));
  os.forEach(o=>items.remove(o));setC(e.i,e.t,1);const L=e.t%10;W.item.u.pop.value=0;if(q.o){const m=q.o.b,fm=W.flash;m.material=fm;tw(.35,k=>{fm.u.pop.value=(1-k)*.9;if(k>=1)m.material=W.item})}burst(q,8+L*4,.8+L*.07);for(let i=0;i<L;i++)puff(q.X,PY+.4,q.Z,{l:.5,s:1.2,s1:2+L*.3,c:[1,.9,.55],glow:1,a:.28});pts(q,'+'+e.pts.toLocaleString(),L>=4);A.up(L,e.ch-1);g.shake=Math.max(g.shake,L>=4?L*.12:0);if(L>=4)g.smile=2.6;if(navigator.vibrate&&LOW)try{navigator.vibrate(L>=4?30:12)}catch(x){}
  const first=!g.s0.has(e.t);g.s0.add(e.t);if(e.ch>=2)say(['','','두 번','세 번','네 번','다섯 번'][Math.min(5,e.ch)]+' 이어 합치기!');else if(e.n>=5)say('한꺼번에 '+e.n+'개!');else if(first&&e.t>=4)say(NAMES[e.t]+'!',DESC[e.t]);hudLite();await wait(ev.indexOf(e)<ev.length-1?.34:.16)}
 else if(e.e=='melt'){if(q.o){const o=q.o;q.o=null;burst(q,8,.6);tw(.3,k=>{o.scale.setScalar(o.s*(1-k));if(k>=1)items.remove(o);dirty=3});paint(e.i,0);A.x('bell',.18,1.6)}}
 else if(e.e=='sleep'){const o=q.o;if(o&&o.t==IMP){tw(.3,k=>{o.rotation.z=k*1.2;o.scale.setScalar(o.s*(1-k*.3))});await wait(.26)}setC(e.i,11,1);dust(q,9);pts(q,'쿨쿨');A.x('dae',.25,.7,.1,{d:.3,rev:.5});await wait(.2)}
 else if(e.e=='gift'){const o=q.o;q.o=null;if(o)tw(1,k=>{o.fl=k<1;o.position.set(q.X+k*5,PY+k*6,q.Z-k*6);if(k>=1)items.remove(o)});setC(e.i,e.t,1);burst(q,10,.7);pts(q,'까치 선물!');A.x('bell',.25,1.3);await wait(.3)}
 else if(e.e=='bat'){const b=mk(BAT);b.position.set(q.X+.5,PY+1.7,q.Z+.2);items.add(b);await tw(.28,k=>{const t=k<.5?-k*1.2:-.6+(k-.5)*4.4;b.rotation.z=.4+t;b.position.y=PY+1.7-Math.max(0,k-.5)*2;dirty=3});items.remove(b);A.x('buk',.8,1.5);A.x('boom',.25,1.6);g.shake=.5;burst(q,16);if(e.t!=IMP){const o=q.o;q.o=null;if(o)tw(.22,k=>{o.scale.set(o.s*(1+k*.4),o.s*(1-k),o.s*(1+k*.4));if(k>=1)items.remove(o);dirty=3});paint(e.i,0)}await wait(.15)}
 else if(e.e=='bok')pts(q,'복 +'+e.n)}
 if(hops.length)await Promise.all(hops)}
const hudLite=()=>{$('pt').textContent=g.s.score.toLocaleString();$('bk').textContent=g.s.bok};
// ---------- 단추 ----------
const clk=(id,f)=>$(id).onclick=e=>{A.init();A.x('deok',.25,1.2);f(e)};
clk('hold',()=>{if(g.busy||g.mode!='play')return;R.swap(g.s,g.st);g.shown='';hover(-1);hud();SV.cur={s:g.s,id:g.st.id};save()});
clk('undo',()=>{if(g.busy||!g.past.length||!g.s.undo)return;const u=g.s.undo-1;g.s=JSON.parse(g.past.pop());g.s.undo=u;g.past=g.past.map(x=>{const o=JSON.parse(x);o.undo=Math.min(o.undo,u);return JSON.stringify(o)});g.shown='';syncAll(1);hud();SV.cur={s:g.s,id:g.st.id};save();A.x('wh',.3,.8)});
for(const[id,p]of[['borb',ORB],['bbat',BAT]])clk(id,()=>{if(g.busy||g.mode!='play')return;if(R.buy(g.s,p)){g.shown='';hover(-1);hud();A.x('bell',.3,1.2);tip(p==BAT?'비우고 싶은 칸을 눌러요. 도깨비를 누르면 바로 잠들어요.':'같은 것 둘이 모인 곳 옆에 놓아 보세요.');SV.cur={s:g.s,id:g.st.id};save()}});
const box=(h,fill,btns)=>{$('bh').textContent=h;const b=$('bb');b.innerHTML='';b.scrollTop=0;fill(b);const f=$('bf');f.innerHTML='';for(const[t,fn,m]of btns){const e=document.createElement('button');e.type='button';e.textContent=t;if(m)e.className='main';e.onclick=()=>{A.init();A.x('deok',.25,1.2);fn()};f.append(e)}$('box').hidden=false;const m=$('box').firstElementChild;m.tabIndex=-1;m.focus({preventScroll:true})},shut=()=>$('box').hidden=true;
const H=(b,t)=>{const d=document.createElement('div');d.innerHTML=t;while(d.firstChild)b.append(d.firstChild)};
clk('mn',()=>{if(g.mode!='play')return;g.mode='pause';box('잠깐 쉬어 가요',b=>H(b,'<p>하던 마을은 저절로 저장돼요.</p>'),[['이어서 하기',()=>{shut();g.mode='play';marks()},1],['하는 방법',()=>how(()=>$('mn').onclickBack())],[A.on?'소리 끄기':'소리 켜기',()=>{sound();shut();g.mode='play'}],['처음부터 다시',()=>{shut();begin(g.st)}],['첫 화면으로',()=>{shut();title()}]])});$('mn').onclickBack=()=>{g.mode='play';$('mn').onclick()};
function sound(){A.mute(A.on);SV.snd=A.on?1:0;save();$('snd').textContent='소리 '+(A.on?'켜짐':'꺼짐')}clk('snd',sound);
const QN=['좋게','보통','가볍게'];const qlabel=()=>$('ql').textContent='화질 '+(SV.q<0?'자동':QN[SV.q]);
clk('ql',()=>{SV.q=SV.q>=2?-1:SV.q+1;g.q=SV.q<0?0:[0,1,3][SV.q];g.qt=0;qlabel();size();save()});
function how(back){box('하는 방법',b=>H(b,`<ul class="how"><li><img src="${ICON[1]}" alt=""><p><b>빈 칸에 놓아요</b>누르면 미리 보이고, 손을 떼면 놓여요.</p></li><li><img src="${ICON[2]}" alt=""><p><b>같은 것 셋이 붙으면 합쳐져요</b>마지막에 놓은 자리에 한 단계 큰 것이 생겨요. 금빛 칸에 놓으면 바로 합쳐져요.</p></li><li><img src="${ICON[30]}" alt=""><p><b>꼬마 도깨비는 재워요</b>갈 곳이 없게 둘레를 막으면 잠들어 돌탑이 돼요.</p></li><li><img src="${ICON[31]}" alt=""><p><b>까치는 기다려요</b>여섯 수쯤 머물다 꽃덤불이나 꽃나무를 두고 가요.</p></li><li><img src="${ICON[20]}" alt=""><p><b>복으로 도움을 사요</b>구슬은 모자란 하나가 되어 주고, 방망이는 칸 하나를 비워요.</p></li><li><img src="${ICON[5]}" alt=""><p><b>보따리에 하나 넣어 둬요</b>지금 쓰기 아까운 것을 넣었다가 나중에 꺼내요.</p></li></ul>`),[['알겠어요',()=>{shut();back&&back()},1]])}
clk('hw',()=>how());
clk('bk1',()=>{const L=[1,2,3,4,5,6,7,8,9,11,12,13,14,30,31];box('마을 도감',b=>{H(b,`<p>${L.filter(t=>SV.seen[t]).length}/${L.length}가지를 만났어요</p><div class="dex">${L.map(t=>SV.seen[t]?`<div><img src="${ICON[t]}" alt="">${NAMES[t]}<span>${DESC[t]}</span></div>`:`<div class="no"><img src="${ICON[t]}" alt="">아직 몰라요</div>`).join('')}</div>`)},[['닫기',shut,1]])});
// ---------- 이야기 ----------
const TALE={intro:['아주 먼 옛날,\n산과 강을 빚은 거인 할미가\n손바닥을 편 채 깊이 잠들었어요.','어느 봄날, 그 손바닥 위에\n작은 씨앗 하나가 내려앉았어요.','마을이 자라면\n마고할미의 얼굴에도 웃음이 돌아올까요?'],
 0:['초가집에 첫 불이 켜지자,\n할미의 입꼬리가 살짝 올라갔어요.'],1:['도깨비들의 웃음소리가 간지러웠는지\n할미의 눈썹이 꿈틀했어요.'],2:['누각에서 부르는 노래에 맞춰\n할미가 작게 콧노래를 불렀어요.'],3:['눈이 그친 아침,\n할미가 한쪽 눈을 살며시 떴어요.\n새해가 오면 정말 깨어날지도 몰라요.'],
 4:['설날 밤, 궁궐의 불빛이\n할미의 두 눈에 가득 담겼어요.','“손바닥이 따뜻해서 깼단다.”','“여기 있었구나, 내 작은 마을.”','할미는 마을이 놀라지 않게\n오래오래 손을 펴고 있기로 했어요.']};
const WK=[.0,.2,.4,.58,.86,1];const stageN=()=>{let n=0;while(n<5&&SV.clear[n])n++;return n};
function tale(k,cam_,then){const L=TALE[k];let i=0;g.mode='tale';$('hud').hidden=$('title').hidden=true;camTo(cam_);$('tale').hidden=false;const sh=()=>{const e=$('tt');e.style.animation='none';e.textContent=L[i];void e.offsetWidth;e.style.animation='';$('tn').textContent=i<L.length-1?'다음':'좋아요';A.x('gaya',.3,semi(nt(3+i*2)-9),.05,{rev:.6})};sh();$('tn').onclick=()=>{A.init();if(++i<L.length)sh();else{$('tale').hidden=true;then()}}}
// ---------- 시작과 끝 ----------
function board(st){if(g.B)for(const q of g.B)if(q.o)items.remove(q.o);g.B=R.board(st.shape);buildPads(g.B);W.scatter(g.B);buildPeople()}
function begin(st,s){g.st=st;g.tut=-1;g.hov=-1;g.sug=-1;g.w1=0;g.smile=0;g.past=[];g.shown='';board(st);g.s=s||R.start(st,(Math.random()*2**31)|0);g.s0=new Set(Object.keys(g.s.made).map(Number));if(st.id==0&&!s&&!SV.clear[0]){g.tut=0;g.s.q=[1,1]}
 g.B.forEach((q,i)=>{q.o=null;paint(i,0);const t=g.s.c[i];if(t)setTimeout(()=>{if(g.s.c[i]==t&&!q.o)setC(i,t,1)},300+i*18)});g.busy=1;setTimeout(()=>{syncAll();g.busy=0;tutor()},1050);
 g.mode='play';$('title').hidden=$('tale').hidden=$('box').hidden=true;$('hud').hidden=false;camTo('play');W.wT=WK[Math.min(st.id==9?stageN():st.id,4)];hud();light(1);if(!s)say(st.name,st.sub);SV.cur={s:g.s,id:st.id};save();document.body.dataset.m='play'}
function light(now){const s=g.s,st=g.st;if(st.id==9){g.dayT=(s.turn%50)/50*1.14;g.seaT=Math.floor(s.turn/50)+ss(.86,1,(s.turn%50)/50)}else{const u=clamp(1-s.left/Math.max(st.moves,s.left));g.dayT=st.night?.8+.2*u:.13+u*.86;g.seaT=st.season}if(now){W.day=g.dayT;W.season=g.seaT}}
function tutor(){if(finger){finger.remove();finger=null}if(g.st.id!=0||g.tut<0||g.mode!='play')return;const T=['새싹을 빛나는 칸에 놓아 볼까요?','좋아요! 같은 것끼리 모아 보세요.','금빛 칸은 놓으면 바로 합쳐지는 곳이에요.','꽃덤불 셋은 꽃나무, 꽃나무 셋은 초가집이 돼요.'];if(g.tut<T.length){tip(T[g.tut],99);if(g.tut<3){g.sug=suggest();marks();finger=document.createElement('div');finger.className='finger';fx.append(finger)}}else{g.tut=-1;tip('초가집 두 채를 지으면 봄이 완성돼요.',5)}}
function finish(){const s=g.s,st=g.st;g.mode='end';hover(-1);marks();tip('');
 if(s.over==1){const n=R.stars(s,st),w=!SV.clear[st.id];SV.clear[st.id]=Math.max(SV.clear[st.id]||0,n);save();W.wT=WK[st.id+1];for(let i=0;i<60;i++)setTimeout(lantern,i*55);A.up(7,1);g.smile=99;say(st.name+' 완성!');
  const done=()=>{const nx=STAGES[st.id+1];box(st.name+' 마을이 완성됐어요',b=>H(b,`<div class="stars" role="img" aria-label="별 ${n}개">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}" style="animation-delay:${i*.18}s">★</i>`).join('')}</div><div class="num"><p><b>${s.score.toLocaleString()}</b><span>점수</span></p><p><b>${s.left}수</b><span>남은 수</span></p></div>${n<3?'<p>수를 더 남기면 별이 늘어요.</p>':''}${st.id==4&&w?'<p>끝없는 마을이 열렸어요!</p>':''}`),nx?[['다음 날, '+nx.name,()=>{shut();begin(nx)},1],['첫 화면으로',()=>{shut();title()}]]:[['끝없는 마을 짓기',()=>{shut();begin(FREE)},1],['첫 화면으로',()=>{shut();title()}]])};
  setTimeout(()=>{if(g.mode=='end')tale(st.id,'face',()=>{g.mode='end';done()})},2300)}
 else{const full=s.over==3;if(s.help){setTimeout(()=>box(full?'빈 칸이 없어요':'해가 졌어요',b=>H(b,`<p>할미가 잠결에 후 하고 입김을 불어 줄 수 있어요.<br>작은 것들이 날아가 자리가 나고${st.moves?', 열다섯 수가 늘어나요':''}.</p><p>한 판에 한 번만 돼요.</p>`),[['할미 입김 받기',()=>{shut();breath()},1],['여기서 마치기',()=>{shut();s.help=0;lose(full)}]]),700)}else setTimeout(()=>lose(full),700)}}
async function breath(){g.busy=1;g.mode='play';g.smile=3;A.x('wh',.9,.35,0,{rev:.5});A.x('wh',.6,.5,0,{rev:.5});const x=R.breath(g.B,g.s,g.st);for(let i=0;i<50;i++)setTimeout(()=>puff(rr(-6,6),rr(.3,2.5),-8,{vz:rr(9,15),vx:rr(-1,1),vy:.3,dr:.3,l:1.1,s:.35,c:[1,1,1],a:.5}),i*16);await wait(.35);for(const i of x){const o=g.B[i].o;g.B[i].o=null;paint(i,0);if(o){const a=o.position.clone(),v=rr(-3,3);tw(.9,k=>{o.position.set(a.x+v*k,a.y+k*5-k*k*2,a.z+k*11);o.rotation.set(k*6,k*4,0);o.scale.setScalar(o.s*(1-k*.6));if(k>=1)items.remove(o);dirty=3})}}await wait(1);g.past=[];syncAll();g.busy=0;SV.cur={s:g.s,id:g.st.id};save();hud();say('후우~','할미가 자리를 내주었어요')}
function lose(full){const s=g.s,st=g.st;g.mode='end';SV.cur=null;save();const fr=st.id==9,gl=R.goals(s,st).filter(x=>!x.ok);box(fr?'마을이 가득 찼어요':full?'빈 칸이 없어요':'해가 졌어요',b=>H(b,`<div class="num"><p><b>${s.score.toLocaleString()}</b><span>점수</span></p><p><b>${fr?Math.max(SV.best,s.score).toLocaleString():s.turn+'수'}</b><span>${fr?'최고 점수':'놓은 수'}</span></p></div>${s.best?`<p><img src="${ICON[s.best]}" width="96" height="96" alt=""><br>가장 크게 키운 것은 ${NAMES[s.best]}</p>`:''}${gl.length?`<p>모자란 것: ${gl.map(x=>NAMES[x.t]+' '+(x.n-x.have)+'개').join(', ')}</p>`:''}<p>큰 것을 한쪽에 모으고, 작은 것은 가까이 이어 놓아 보세요.</p>`),[['다시 짓기',()=>{shut();begin(st)},1],['첫 화면으로',()=>{shut();title()}]])}
const DEMO={id:8,shape:'c'};
function title(now){g.mode='title';document.body.dataset.m='title';if(finger){finger.remove();finger=null}tip('');hover(-1);$('hud').hidden=$('tale').hidden=$('box').hidden=true;$('title').hidden=false;camTo('ttl',now);g.smile=0;const n=stageN();W.wT=WK[n];
 // 첫 화면의 마을은 지금까지 깬 만큼 자라 있다
 board(DEMO);g.st=FREE;const c=g.B.map(()=>0);const big=[[8,0,0],[6,2,-1],[7,-2,0],[5,-1,1],[5,1,1],[6,-1,-1],[5,1,-2],[4,2,0],[4,-2,2],[4,0,2],[5,-3,2],[13,3,-2],[4,-1,3],[3,0,-2],[3,2,-3],[3,-3,1],[3,1,2],[2,-2,3],[3,3,-1],[2,-1,2],[12,0,1],[3,-2,-1],[2,1,0],[1,0,3],[2,3,-3],[3,-3,0],[30,-1,0],[3,0,-3],[2,2,1],[3,1,-3],[2,-3,3]];
 const cap=[5,6,6,8,8,9][n];for(const[t,q,r]of big){const i=g.B.findIndex(b=>b.q==q&&b.r==r);if(i>=0)c[i]=t<10&&t>cap?Math.min(t,cap-1):t}g.s={c,turn:0,made:{},q:[1,1],over:1,mag:{}};syncAll();g.dayT=n>=5?.86:.34;g.seaT=0;if(now){W.day=g.dayT;W.season=0}
 const S=$('sts');S.innerHTML='';[...STAGES,FREE].forEach((st,i)=>{const e=document.createElement('button');e.type='button';const op=i==0||SV.clear[i-1]||SV.clear[i]||(i==5&&SV.clear[0]);e.disabled=!op;e.className=i==n&&i<5?'now':'';e.innerHTML=`<b>${i==5?'끝없이':st.name}</b>`+(i==5?`<span>${op?(SV.best?'최고 '+SV.best.toLocaleString():'기록 도전'):'봄을 지으면 열려요'}</span>`:op?(SV.clear[i]?`<span class="st" aria-label="별 ${SV.clear[i]}개">${'★'.repeat(SV.clear[i])}</span>`:`<span>지으러 가기</span>`):'<span>아직 잠겼어요</span>');e.onclick=()=>{A.init();A.x('deok',.25,1.2);if(i==0&&!SV.intro){SV.intro=1;save();tale('intro','face',()=>begin(st))}else begin(st)};S.append(e)});
 const cu=SV.cur;$('cont').hidden=!(cu&&cu.s&&cu.s.turn>0);if(cu)$('cont').onclick=()=>{A.init();begin([...STAGES,FREE].find(x=>x.id==cu.id),cu.s)}}
// ---------- 한 장면 ----------
let lt=0,ft=0,fn=0;
function step(now){requestAnimationFrame(step);let dt=(now-lt)/1000;lt=now;if(dt>.5)dt=.016;if(document.hidden)return;
 if(SV.q<0&&g.mode!='load'&&dt<.4){ft+=dt;if(++fn>=70){const a=ft/fn;ft=fn=0;if(g.skip>0)g.skip--;else if(a>.027&&g.q<3){g.q++;size();g.skip=1}}}
 tick(Math.min(dt,.05))}
function tick(dt){g.t+=dt;g.fr=(g.fr||0)+1;for(let i=TW.length-1;i>=0;i--){const w=TW[i];w.t+=dt;if(w.t<0)continue;const k=Math.min(1,w.t/w.d);w.f(k);if(k>=1){TW.splice(TW.indexOf(w),1);w.r()}}
 if(tipT>0&&tipT<90){tipT-=dt;if(tipT<=0)tip('')}
 if(g.mode=='play'&&!g.busy){if(g.hov<0)g.idle+=dt;if(g.idle>7&&g.sug<0&&g.tut<0){g.sug=suggest();marks()}}
 if(g.mode=='play'||g.mode=='end'&&g.st.id!=8)g.s.left!=null&&light();
 // 하루와 계절을 부드럽게 따라가기
 if(g.dayT!=null){let d=g.dayT-W.day;if(d<-.6)d+=1.14;W.day+=d*(1-Math.exp(-dt*.9));if(W.day>1.14)W.day-=1.14;let s=g.seaT-W.season;W.season+=s*(1-Math.exp(-dt*.8))}
 W.light();W.wake+=((W.wT||0)-W.wake)*(1-Math.exp(-dt*.8));g.smile-=dt;tickCam(dt);W.tick(g.t,dt,cam);if(g.smile>0){W.mouth[0].visible=false;W.mouth[1].visible=true}W.tear.visible=g.mode=='tale'&&g.st.id==4&&W.wake>.97;
 for(const q of g.B||[]){const o=q.o;if(!o)continue;if(o.t==IMP&&!g.busy){const h=Math.abs(Math.sin(g.t*3+o.ph));o.position.y=PY+h*.09;o.b.scale.set(1+.05*(1-h),1-.06*(1-h),1+.05*(1-h));o.rotation.y=o.ry+Math.sin(g.t*.8+o.ph)*.5}
  if(o.w){const f=o.fl?Math.sin(g.t*38)*1.1:-1.25;o.w[0].rotation.z=o.fl?f:-1.1;o.w[1].rotation.z=o.fl?-f:1.1;if(!o.fl&&!g.busy)o.position.y=PY+Math.max(0,Math.sin(g.t*5+o.ph))*.06}
  const L=o.lean;if(L){const c=g.B[L-1],d=Math.hypot(c.X-q.X,c.Z-q.Z)||1,k=.12+.05*Math.sin(g.t*9);o.position.x=q.X+(c.X-q.X)/d*k;o.position.z=q.Z+(c.Z-q.Z)/d*k;o.was=1}else if(o.was&&!g.busy){o.position.x=q.X;o.position.z=q.Z;o.was=0}
  if((o.t==4||o.t==5)&&Math.random()<dt*.8)puff(q.X+(o.t==4?-.5:.1),PY+(o.t==4?.72:1.05),q.Z-.2,{vy:.5,vx:rr(.05,.25),dr:.2,l:2.6,s:.14,s1:.6,c:[1,.98,.96],a:.34});if((o.t==9||o.t==14||o.t==8)&&Math.random()<dt*2)puff(q.X+rr(-.7,.7),PY+rr(.2,1.8),q.Z+rr(-.5,.7),{vy:.4,l:1,s:.16,c:[1,.9,.5],glow:1})}
 if(ghost){ghost.position.y=PY+.12+Math.sin(g.t*6)*.05}if(finger&&g.sug>=0){const q=g.B[g.sug],[x,y]=scr(q.X,.1,q.Z);finger.style.left=x+'px';finger.style.top=y+'px'}
 if(g.B)tickPeople(dt);tickP(dt);A.tick(G.U.night.value>.6);if(g.mode=='title'&&W.day>.8&&Math.random()<dt*2)lantern();
 if(dirty>0||g.fr%(g.q>1?40:12)==0){rd.shadowMap.needsUpdate=true;dirty--}rd.info.reset();
 if(!g.nodraw){if(g.post)post.render(scn,cam);else{rd.setRenderTarget(null);rd.render(scn,cam)}}}
addEventListener('resize',()=>{size();if(bub&&g.hov>=0)bubAt(g.hov)});document.addEventListener('visibilitychange',()=>{if(A.c)document.hidden?A.c.suspend():A.c.resume()});document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.key=='Escape'&&g.mode=='play')$('mn').onclick();if(g.mode=='play'&&(e.key=='z'||e.key=='Z'))$('undo').onclick();if(g.mode=='play'&&e.key==' '&&document.activeElement.tagName!='BUTTON')$('hold').onclick()});
(async()=>{try{await G.load('models.bin?v=1',k=>$('bar').style.width=k*90+'%')}catch(e){$('load').querySelector('p').textContent='불러오지 못했어요. 새로고침해 주세요.';throw e}
 rd.setSize(64,64,false);icons();W.build(scn,!LOW);W.back=G.mat({side:THREE.BackSide});W.gm=G.mat({ghost:1});W.flash=G.mat({fl:1});scn.add(items);initP();$('oi').src=ICON[20];$('bi').src=ICON[21];A.on=!!SV.snd;$('snd').textContent='소리 '+(A.on?'켜짐':'꺼짐');qlabel();g.q=SV.q<0?0:[0,1,3][SV.q];g.skip=2;W.wake=WK[stageN()];size();title(1);tick(.016);
 if(document.fonts&&document.fonts.ready)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]);$('bar').style.width='100%';$('load').classList.add('bye');setTimeout(()=>$('load').hidden=true,800);requestAnimationFrame(t=>{lt=t;step(t)});g.ready=1;if(location.hostname=='localhost')window.__g=Object.assign(g,{tick,begin,title,act,R,W,STAGES,FREE,SV,suggest,rd,size,tale,TW,finish,say,hover,scr,camTo})})();

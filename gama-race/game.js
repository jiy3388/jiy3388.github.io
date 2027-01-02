// 화면, 조작, 카메라, 메뉴
'use strict';
(()=>{
const $=q=>document.getElementById(q),KEY='gama1',S=Object.assign({coin:0,own:['bun','dok','tur'],c:'bun',cc:0,best:{},cup:{},tut:{},q:0,snd:1,ez:1,gh:{}},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return{}}})()),save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const IDS=Object.keys(CHAR),PRICE={rab:150,tig:250,mag:400},ABOUT={bun:'시집가는 날, 꽃가마를 몰고 나온 새색시',dok:'가마솥에 도깨비불을 지핀 장난꾸러기',tur:'용궁에서 온 사신. 노도 젓고 불도 뿜어요',rab:'달에서 떡방아 찧다 내려온 토끼',tig:'떡 하나 주면 안 잡아먹는다는 호랑이',mag:'오작교 놓던 까치, 이번엔 내가 탈래'};
const HEAD={bun:[1.78,-.12],tig:[1.86,-.05],rab:[1.75,-.1],dok:[1.88,-.1],tur:[1.88,-.1],mag:[1.76,-.05]},JET={bun:[.5,.34,-1.24],tig:[.45,.36,-1.18],rab:[.34,.36,-1.1],dok:[.42,.42,-1.26],tur:[.4,.42,-1.56],mag:[.42,.4,-1.18]};
const LC=[[.25,.72,1.5],[.2,.9,1.7],[1.6,.75,.15],[1.7,.3,1.15]],LH=['#7fe3ff','#54d8ff','#ffa02e','#ff6ad0'];
const canvas=$('c');let ren;try{ren=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch(e){$('lp').textContent='이 기기에서는 3D 화면을 열 수 없어요.';return}
ren.info.autoReset=false;ren.setClearColor(0x1b1436,1);const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(66,1,.3,1300),post=new G.Post(ren);
let W=null,tr=null,race=null,mode='load',Q=2,res=1,portrait=true,hud={},ui={},shake=0,flash=0,T=0,cup=null,solo=false,mir=false,paused=false,ghost=null,rec=null,hitstop=0,slow=1;
const parts=new Parts(520),flames=new Flames(16),dec=new Decals(40),amb=new Ambient();let karts=[],pool={},boxM,coinM,hzM=[];
const mob=matchMedia('(pointer:coarse)').matches;
// ---- 크기와 화질
const fit=()=>{const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,Q>1?2:Q>0?1.5:1.1)*res;ren.setPixelRatio(1);ren.setSize(Math.round(w*d),Math.round(h*d),false);post.size(Math.round(w*d),Math.round(h*d),Q>0);cam.aspect=w/h;portrait=w<h;cam.updateProjectionMatrix();parts.m.material.uniforms.h.value=h*d;if(amb.m)amb.m.material.uniforms.h.value=h*d};
addEventListener('resize',fit);
const setQ=()=>{Q=S.q?S.q-1:(mob?1:2);res=1;G.COMMON=G.COMMON.replace(/#define (NO)?SOFT/,Q>1?'#define SOFT':'#define NOSOFT');$('ql').textContent='화질 '+['자동','낮게','보통','높게'][S.q];fit()};
const setS=()=>{for(const i of['snd','snd2'])$(i).textContent=S.snd?'소리 켜짐':'소리 꺼짐';A.mute(!S.snd)};
// ---- 가마
const mkKart=(c,sol)=>{const m=G.mat({SHINY:1}),g=new THREE.Group(),b=new THREE.Group(),k=new THREE.Mesh(G.geo[c+'_k'],m),h=new THREE.Mesh(G.geo[c+'_h'],m);h.position.set(0,...HEAD[c]);b.add(k,h);g.add(b);g.matrixAutoUpdate=true;const o={c,m,g,b,h,j:JET[c],kt:[],f:0};for(let i=0;i<3;i++){const q=new THREE.Mesh(G.geo.kite,m);q.visible=false;q.scale.setScalar(.62);g.add(q);o.kt.push(q)}scene.add(g);return o};
const free=o=>{scene.remove(o.g);o.m.dispose()};
const inst=(n,c,mat)=>{const m=new THREE.InstancedMesh(G.geo[n],mat||G.mat({SHINY:1}),c);m.frustumCulled=false;m.count=0;scene.add(m);return m};
const world=(id,m)=>{if(W&&W.key==id+m+Q)return;if(W){scene.remove(W.g);W.free()}tr=new Track(TRACKS[id],m);W=buildWorld(tr,Q,ren);W.key=id+m+Q;scene.add(W.g);if(amb.m)scene.remove(amb.m);scene.add(amb.set(W.th.amb,Q));post.out.uniforms.tint.value.setRGB(...W.th.tint);
 // 발판과 널판
 for(const j of tr.jumps){const e=new THREE.Mesh(G.geo.ramp,W.B.mats.n),f=tr.frame(j.s,Track.F);e.matrixAutoUpdate=false;e.matrix.makeBasis(f.r.clone().negate(),f.u,f.t).scale(V3(j.hw*2-.3,1,1)).setPosition(f.p.clone().addScaledVector(f.r,j.d));e.matrixWorldNeedsUpdate=true;W.g.add(e)}
 drawMap();fit()};
// ---- 작은 지도
let mmb;const drawMap=()=>{const P=tr.P,N=tr.N;let a=[1e9,1e9,-1e9,-1e9];for(let i=0;i<N;i++){const x=-P[i*3],z=-P[i*3+2];a=[Math.min(a[0],x),Math.min(a[1],z),Math.max(a[2],x),Math.max(a[3],z)]}const s=190/Math.max(a[2]-a[0],a[3]-a[1]);mmb={x:110-s*(a[0]+a[2])/2,y:110-s*(a[1]+a[3])/2,s,c:document.createElement('canvas')};mmb.c.width=mmb.c.height=220;const g=mmb.c.getContext('2d');g.lineJoin='round';for(const[w,c]of[[19,'#1b1436cc'],[10,'#ffffff']]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();for(let i=0;i<N;i+=4)g[i?'lineTo':'moveTo'](mmb.x-P[i*3]*s,mmb.y-P[i*3+2]*s);g.closePath();g.stroke()}g.fillStyle='#e5392d';g.fillRect(mmb.x-P[0]*s-9,mmb.y-P[2]*s-3,18,6)};
const KC={bun:'#ff5f93',dok:'#ff8a2a',tur:'#3fc070',rab:'#ffd84a',tig:'#c9683e',mag:'#4a66ff'};
const mini=()=>{const g=$('mm').getContext('2d');g.clearRect(0,0,220,220);g.drawImage(mmb.c,0,0);for(const k of[...race.K].sort((a,b)=>(a==me)-(b==me))){const i=tr.i(k.s)*3,x=mmb.x-tr.P[i]*mmb.s,y=mmb.y-tr.P[i+2]*mmb.s;g.beginPath();g.arc(x,y,k==me?11:7.5,0,7);g.fillStyle=KC[k.c];g.fill();g.lineWidth=k==me?5:2.5;g.strokeStyle=k==me?'#fff':'#1b1436';g.stroke()}};
// ---- 경주 준비
let me=null;const clearRace=()=>{karts.forEach(free);karts=[];for(const k in pool){pool[k].forEach(m=>scene.remove(m))}pool={};hzM.forEach(m=>scene.remove(m));hzM=[];for(const m of[boxM,coinM])if(m){scene.remove(m);m.material.dispose();m.dispose()}boxM=coinM=null;if(ghost&&ghost.o){free(ghost.o)}ghost=null};
const HZ={jang:['jangs',.62],cow:['cow',1.05],crab:['crab',1.15],ball:['sball',1.25],sman:['sman',.95],met:['meteor',1.5],gey:[null,1]};
const setup=(o)=>{clearRace();const rs=[];if(o.demo){IDS.forEach((c,i)=>rs.push({c,ai:1,sk:.4,of:[-.7,.6,-.2,.3,0,.5][i]}))}else if(solo)rs.push({c:S.c});else{const ot=(cup&&cup.ot)||IDS.filter(c=>c!=S.c).sort(()=>Math.random()-.5);if(cup)cup.ot=ot;ot.forEach((c,i)=>rs.push({c,ai:1,sk:[1,.5,0,-.4,-1][i],of:[-.6,.5,-.2,.7,0][i]}))
  if(cup&&cup.pt){rs.sort((a,b)=>cup.pt[b.c]-cup.pt[a.c])}rs.push({c:S.c})}
 race=new Race(tr,{racers:rs,cc:o.demo?1:S.cc,laps:o.demo?99:3,seed:Math.random()*1e6|0,solo,easy:S.ez});me=race.K[race.K.length-1];if(o.demo)me=race.K[0];if(solo){me.item='chili';me.n=3}
 karts=race.K.map(k=>mkKart(k.c));boxM=inst('bok',24);coinM=inst('coin',90);const hm=G.mat({SHINY:1});for(const h of race.haz){const[n,s]=HZ[h.k];let m;if(n){m=new THREE.Mesh(G.geo[n],hm);m.scale.setScalar(s)}else{m=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.3,9,14,1,true).translate(0,4.5,0),geyM())}scene.add(m);hzM.push(m)}
 pool={top:[0,1,2,3,4,5].map(()=>{const m=new THREE.Mesh(G.geo.top,hm);m.visible=false;scene.add(m);return m}),tteok:[...Array(12)].map(()=>{const m=new THREE.Mesh(G.geo.tteok,hm);m.visible=false;scene.add(m);return m})};
 if(solo){const g=S.gh[tr.def.id+S.cc+(mir?'m':'')];if(g)ghost={d:g.d,o:mkKart(g.c)};if(ghost){ghost.o.m.transparent=true;ghost.o.m.uniforms.alpha.value=.42}rec=[]}else rec=null;
 cm.s=null;hud={};shake=0};
const geyM=()=>new THREE.ShaderMaterial({uniforms:G.U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;varying vec2 u;uniform float time;uniform sampler2D tex;void main(){float n=texture2D(tex,vec2(u.x*1.,u.y*.5-time*1.5)).r;float a=smoothstep(.3,.6,n+.25-u.y*.25);gl_FragColor=vec4(mix(vec3(.35,.8,.85),vec3(1.),n*1.3-.2),a*.85*smoothstep(1.,.8,u.y));}'});
// ---- 카메라
const cm={s:null,d:0,fov:66,y:0,p:V3(),l:V3(),sw:0},_a=V3(),_b=V3();
const chase=(k,dt,snap)=>{if(cm.s==null||snap){cm.d=k.d;cm.s=1;cm.y=0;cm.sw=0}const e=1-Math.exp(-dt*6);cm.d+=(k.d-cm.d)*e;cm.y+=(Math.max(k.y,-1.5)*.55-cm.y)*(1-Math.exp(-dt*5));cm.sw+=((k.dr?k.dr*1.5:0)+k.a*1.6-cm.sw)*(1-Math.exp(-dt*3.5));const bk=(portrait?7.9:6.7)+(k.bo>0?.9:0),hi=portrait?3.9:3.05;
 tr.pos(k.s-bk,cm.d*.92-cm.sw*.75,hi+cm.y,_a);tr.pos(k.s+7,cm.d*.72+cm.sw*.9,(portrait?1.9:1.45)+cm.y,_b);if(snap){cm.p.copy(_a);cm.l.copy(_b)}cm.p.copy(_a);cm.l.copy(_b);cam.position.copy(cm.p);if(shake>0){cam.position.x+=Math.sin(T*71)*shake*.25;cam.position.y+=Math.sin(T*93)*shake*.25}cam.lookAt(cm.l);const f=tr.frame(k.s,Track.F);cam.rotateZ(Math.asin(clamp(f.r.y,-.5,.5))*-.45+cm.sw*-.025);
 const bf=(portrait?76:62)+(k.bo>0?10*k.bp:0)+k.v/race.top*3;cm.fov+=(bf-cm.fov)*(1-Math.exp(-dt*(k.bo>0?7:2.5)));if(mode=='res')cm.rs=Math.min(1,(cm.rs||0)+dt*1.5);else cm.rs=0;if(cm.rs&&portrait)cam.rotateX(-.42*ss(0,1,cm.rs));cam.fov=cm.fov;cam.updateProjectionMatrix()};
// 첫 화면 카메라: 여러 자리에서 바라본다
const SH=[[6,.2,2.2,7],[-9,1.1,1.6,9],[11,-.6,5.5,8],[7,.85,1.3,6],[-6,0,7,14]];const cine=(dt)=>{const q=(T/5.2|0)%SH.length,f=T%5.2,[a,b,h,l]=SH[q],k=me;tr.pos(k.s+a*(a>0?1.15:1),clamp(k.d*.5+b*tr.w*.8,-tr.w+1,tr.w-1)+f*.25,h,cam.position);tr.pos(k.s+(a>0?-2:l),k.d*.6,1.6,_b);cam.lookAt(_b);cam.fov=portrait?74:50;if(portrait)cam.rotateX(.03);cam.updateProjectionMatrix()};
// ---- 그리기
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=V3(1,1,1),_r=V3(),_t=V3(),_u=V3(),_p=V3(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
const poseKart=(o,k,dt,i)=>{const f=tr.frame(k.s,Track.F),spin=k.stun>0?(1-k.stun/(k.st0||1))*TAU*(k.st0>1?2:1):0,yaw=clamp(k.a+k.vis,-1.1,1.1)+spin;const c=Math.cos(yaw),s=Math.sin(yaw);_t.copy(f.t).multiplyScalar(c).addScaledVector(f.r,s);_r.copy(f.r).multiplyScalar(c).addScaledVector(f.t,-s).negate();_m.makeBasis(_r,f.u,_t);o.g.quaternion.setFromRotationMatrix(_m);const bob=Math.sin(T*5+i*1.7)*.05+(k.v<2?Math.sin(T*23+i)*.012:0);o.g.position.copy(f.p).addScaledVector(f.r,k.d).addScaledVector(f.u,k.y+bob+.12+(k.hop&&race.t<0?.06*Math.abs(Math.sin(T*26)):0));
 const sq=k.sq>0?Math.sin(k.sq/.3*Math.PI)*.22:0;o.b.scale.set(1+sq*.6,1-sq,1+sq*.6);const ro=-(k.st*.16+(k.dr||0)*.15)*1,pt=k.air?clamp(-k.vy*.035,-.3,.3):(k.bo>0?-.1:0);const tk=k.trick&&k.tk<1?ss(0,1,k.tk)*TAU:0;o.b.rotation.set(pt,tk,-ro*-1*1);o.b.rotation.z=-ro*-1;o.h.rotation.set(0,-(k.st*.4+(k.dr||0)*.25),Math.sin(T*9+i)*.03);if(k.dr)o.h.rotation.y=-k.dr*.5;
 const st=k.star>0,fl=st?.32+.2*Math.sin(T*22):k.inv>0&&k.stun<=0?(Math.sin(T*40)>0?.35:0):0;o.m.uniforms.hit.value=fl;if(st){const h=T*2.2;o.m.uniforms.hitC.value.setRGB(.6+.5*Math.sin(h*3),.6+.5*Math.sin(h*3+2.1),.6+.5*Math.sin(h*3+4.2))}else o.m.uniforms.hitC.value.setRGB(1,1,1);
 o.kt.forEach((q,j)=>{q.visible=k.kite>0&&(k.kite>2||Math.sin(T*18)>0);if(q.visible){const a=T*2.6+j*TAU/3;q.position.set(Math.sin(a)*1.9,1.45,Math.cos(a)*1.9);q.rotation.set(0,a,0)}});
 if(k!=me&&i<6&&mode!='title'){const q=k.s<me.s+1?clamp((o.g.position.distanceTo(cam.position)-4)/2.6,.12,1):1;o.m.uniforms.alpha.value=q;o.m.transparent=q<.99}
 o.g.updateMatrixWorld(true);
 // 불꽃
 const lv=k.dr?k.lv:0,bo=k.bo>0,len=(.55+k.v/race.top*.9+(bo?1.7:0)+(lv?.35*lv:0))*(k.stun>0?.3:1)*(k.air?1.15:1),w=(bo?1.05:.62)+lv*.08,col=bo?LC[2]:LC[lv];for(let j=0;j<2;j++){_m.makeTranslation((j?1:-1)*o.j[0],o.j[1],o.j[2]+.02);_m.premultiply(o.b.matrixWorld);flames.set(i*2+j,_m,len*(.9+.2*Math.random()),w,col)}
 if(Q>0||k==me){if(k.dr&&!k.air&&Math.random()<dt*(k==me?75:28)){const j=Math.random()<.5?-1:1;_p.set(j*.7,.1,-.9).applyMatrix4(o.g.matrixWorld);const c=k.lv?LC[k.lv]:[.9,.85,.75];if(k.lv)parts.add(_p.x,_p.y,_p.z,(Math.random()-.5)*5-_t.x*6,1.5+Math.random()*4.5,(Math.random()-.5)*5-_t.z*6,.35+Math.random()*.25,.35+.1*k.lv,c,1,12);else parts.add(_p.x,_p.y,_p.z,(Math.random()-.5)*2,1,(Math.random()-.5)*2,.5,.6,c,2,-.5,.35)}
  if(bo&&Math.random()<dt*(k==me?55:20)){_p.set((Math.random()-.5)*1.2,.4,-1.7).applyMatrix4(o.g.matrixWorld);parts.add(_p.x,_p.y,_p.z,-_t.x*4+(Math.random()-.5)*3,Math.random()*2.5,-_t.z*4+(Math.random()-.5)*3,.45,.4,[1.5,.6+Math.random()*.5,.2],0,-1)}
  if(k.v>race.top*.55&&!k.air&&!W.def&&Math.random()<dt*(k==me?16:7)&&tr.def.id!='star'){_p.set((Math.random()-.5)*1.4,.05,-1.2).applyMatrix4(o.g.matrixWorld);const c={dano:[.85,.74,.56],sea:[.95,.8,.62],snow:[1,1,1]}[tr.def.id];parts.add(_p.x,_p.y,_p.z,-_t.x*2,.9,-_t.z*2,.7,.7,c,2,-.3,.3)}
  if(k.wind>.25&&Math.random()<dt*40){_p.set((Math.random()-.5)*2.4,.5+Math.random()*1.5,2.5).applyMatrix4(o.g.matrixWorld);parts.add(_p.x,_p.y,_p.z,-_t.x*18,0,-_t.z*18,.25,.3,[.7,1,1],0)}}
 // 그늘
 const gp=tr.gap[tr.i(k.s)]&&k.y<9&&k.air;if(!gp)dec.add(tr,k.s,k.d-.12,.05+(k.air?tr.ramp(k.s,k.d):k.y),2.9/(1+k.y*.12),3.7/(1+k.y*.12),0,.62/(1+k.y*.25),-yaw)};
const draw=(dt)=>{const U=G.U;dec.begin();race.K.forEach((k,i)=>poseKart(karts[i],k,dt,i));
 if(ghost){const t=clamp(race.t,0,1e9)*10,i=Math.min(ghost.d.length/4-2,t|0),f=clamp(t-i),D=ghost.d,g=j=>lerp(D[i*4+j],D[i*4+4+j],f)/100;poseKart(ghost.o,{s:race.t<0?-7:g(0),d:g(1),y:g(2),a:g(3),vis:0,st:0,v:race.top,stun:0,bo:0,kite:0,star:0,inv:0,sq:0,lv:0},dt,6)}else{flames.set(12,null);flames.set(13,null)}for(let i=race.K.length*2;i<12;i++)flames.set(i,null);flames.set(14,null);flames.set(15,null);flames.up();
 for(const p of tr.pads)dec.add(tr,p.s,p.d,.07,4.6,5,2,1);
 // 복주머니와 엽전
 let n=0;for(const b of race.box)if(b.off<=0&&near(b.s,150)){tr.pos(b.s,b.d,.95+Math.sin(T*2.5+b.d)*.15,_p);_m.compose(_p,_q.setFromEuler(_e.set(0,T*1.6+b.d,0)),_s.set(1.15,1.15,1.15));boxM.setMatrixAt(n++,_m);dec.c<30&&dec.add(tr,b.s,b.d,.05,2,2,0,.4)}boxM.count=n;boxM.instanceMatrix.needsUpdate=true;
 n=0;for(const c of race.coin)if(c.off<=0&&near(c.s,130)&&n<90){tr.pos(c.s,c.d,c.y+.2,_p);_m.compose(_p,_q.setFromEuler(_e.set(0,T*3+c.s*.2,0)),_s.set(1.15,1.15,1.15));coinM.setMatrixAt(n++,_m)}coinM.count=n;coinM.instanceMatrix.needsUpdate=true;
 // 길 위의 것들
 race.haz.forEach((h,i)=>{const m=hzM[i];m.visible=!(h.off>0)&&near(h.s,190);if(!m.visible)return;const f=tr.frame(h.s,Track.F),hd=Math.atan2(f.t.x,f.t.z);let y=0;m.rotation.set(0,hd+Math.PI,0);
  if(h.k=='cow'){m.rotation.y=Math.atan2(f.r.x,f.r.z)+(h.dir>0?-Math.PI/2:Math.PI/2);y=Math.abs(Math.sin(T*6))*.14}if(h.k=='crab'){m.rotation.y=hd+Math.PI;y=Math.abs(Math.sin(T*16))*.16;m.rotation.z=Math.sin(T*16)*.07}if(h.k=='ball'){m.rotation.set(T*-5.5,0,0);m.rotation.order='YXZ';m.rotation.y=hd;y=1.9;if(Math.random()<dt*22){tr.pos(h.s+1.6,h.d+(Math.random()-.5)*2.5,.2,_p);parts.add(_p.x,_p.y,_p.z,0,1.2,0,.7,.9,[1,1,1],2,0,.6)}}
  if(h.k=='gey'||h.k=='met'){const R=h.k=='gey'?4.6:6.6;if(h.w>0)dec.add(tr,h.s,h.d,.09,R,R,1,h.w);m.visible=h.k=='gey'?!!h.on:h.w>.45||(h.on&&h.q<.16);if(h.k=='gey'){m.scale.set(1,.4+Math.min(1,h.q*5)*.75,1)}else{const q=h.on?1:(h.w-.45)/.55;y=(1-q)*34+.6;m.rotation.set(T*6,T*5,0);if(Math.random()<dt*60){tr.pos(h.s+(1-q)*13,h.d,y+1,_p);parts.add(_p.x+(Math.random()-.5),_p.y,_p.z+(Math.random()-.5),0,6,0,.5,1.1,[1.6,.8,.3],0)}tr.pos(h.s+(1-q)*13,h.d,y,m.position);return}}
  else dec.add(tr,h.s,h.d,.05,h.k=='cow'?4.6:3.4,h.k=='cow'?4.6:3.4,0,.5);
  if(h.k=='ball'){m.position.copy(f.p).addScaledVector(f.r,h.d).addScaledVector(f.u,y);_u.set(0,-1.5*1.25,0).applyEuler(m.rotation);m.position.add(_u)}else tr.pos(h.s,h.d,y,m.position)});
 pool.top.forEach((m,i)=>{const p=race.pr[i];m.visible=!!p;if(p){tr.pos(p.s,p.d,.1+Math.abs(Math.sin(T*13))*.2,m.position);m.rotation.set(Math.sin(T*9)*.16,T*26,Math.cos(T*9)*.16);dec.add(tr,p.s,p.d,.05,2.2,2.2,0,.5);if(Math.random()<dt*40)parts.add(m.position.x,m.position.y+.2,m.position.z,(Math.random()-.5)*4,2,(Math.random()-.5)*4,.3,.3,[1.5,1.2,.4],1,6)}});
 pool.tteok.forEach((m,i)=>{const p=race.tt[i];m.visible=!!p&&near(p.s,150);if(m.visible){tr.pos(p.s,p.d,.03+p.y,m.position);const q=1+Math.sin(T*6+i)*.05;m.scale.set(1.5*q,1.5/q,1.5*q);const f=tr.frame(p.s,Track.F);m.rotation.y=Math.atan2(f.t.x,f.t.z)+Math.PI}});
 dec.end();parts.tick(dt);if(amb.m){amb.m.material.uniforms.o.value.copy(cam.position)}
 W.tick(U.time.value,dt,cam);if(W.th.lm){const k=karts[race.K.indexOf(me)];U.kl.value.set(k.g.position.x,k.g.position.y+.8,k.g.position.z,9);const c=me.bo>0?LC[2]:LC[me.dr?me.lv:0];U.klC.value.setRGB(c[0]*.55,c[1]*.55,c[2]*.55)}
 const o=post.out.uniforms;o.spd.value+=((me.bo>0&&mode!='title'?.95*me.bp:clamp(me.v/race.top-.9)*.5)-o.spd.value)*(1-Math.exp(-dt*7));o.fade.value=flash;o.gray.value+=((me.slow>0||me.stun>0?.3:0)-o.gray.value)*.1;ren.info.reset();post.render(scene,cam)};
const near=(s,r)=>{const q=race.rel(s,me.s);return q>-16&&q<r};
// ---- 물건 그림
const IC={};const icons=()=>{const sz=168,rt=new THREE.WebGLRenderTarget(sz,sz,{samples:4}),sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(30,1,.1,50),m=G.mat({SHINY:1}),U=G.U;U.shK.value=0;U.fogK.value.set(0,0,1,0);U.sunD.value.set(.4,.8,.7).normalize();U.sunC.value.setRGB(1.7,1.6,1.4);U.ambU.value.setRGB(.65,.7,.85);U.ambD.value.setRGB(.45,.38,.35);U.expo.value=.8;U.lmB.value.w=0;
 const shot=(k,fn,z)=>{const g=new THREE.Group();fn(g);sc.add(g);const b=new THREE.Box3().setFromObject(g),q=b.getCenter(V3()),s=b.getSize(V3());c.position.set(q.x,q.y+z*.35,q.z+Math.max(s.x,s.y)*2.15);c.lookAt(q);ren.setClearColor(0,0);ren.setRenderTarget(rt);ren.clear();ren.render(sc,c);const d=new Uint8Array(sz*sz*4);ren.readRenderTargetPixels(rt,0,0,sz,sz,d);ren.setRenderTarget(null);ren.setClearColor(0x1b1436,1);const e=document.createElement('canvas');e.width=e.height=sz;const x=e.getContext('2d'),im=x.createImageData(sz,sz);for(let y=0;y<sz;y++)im.data.set(d.subarray((sz-1-y)*sz*4,(sz-y)*sz*4),y*sz*4);x.putImageData(im,0,0);IC[k]=e;sc.remove(g)};
 const ad=(g,n,p=[0,0,0],r=[0,0,0],s=1)=>{const q=new THREE.Mesh(G.geo[n],m);q.position.set(...p);q.rotation.set(...r);q.scale.setScalar(s);g.add(q);return q};
 shot('chili',g=>ad(g,'chili',[0,0,0],[.5,Math.PI/2+.3,.55]),.3);shot('top',g=>ad(g,'top',[0,0,0],[.25,0,-.2]),1.2);shot('tteok',g=>ad(g,'tteok'),1.4);shot('kite',g=>ad(g,'kite',[0,0,0],[0,.25,.12]),.2);
 m.defines.X=1;shot('gong',g=>{const k=new THREE.Mesh(new THREE.CylinderGeometry(1,1.08,.28,36).rotateX(Math.PI/2)),f=(q,c)=>{const n=q.geometry.attributes.position.count,a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([...c,0],i*4);q.geometry.setAttribute('color',new THREE.BufferAttribute(a,4));q.material=m;g.add(q)};f(k,[1,.72,.2]);const b=new THREE.Mesh(new THREE.TorusGeometry(.62,.05,8,36).translate(0,0,.15));f(b,[.85,.5,.1]);const s=new THREE.Mesh(new THREE.TorusGeometry(.3,.07,8,20).translate(0,1.2,0));f(s,[.9,.2,.15]);g.rotation.y=-.35},.3);
 shot('moon',g=>{const k=new THREE.Mesh(new THREE.SphereGeometry(1,28,20)),n=k.geometry.attributes.position.count,a=new Float32Array(n*4);for(let i=0;i<n;i++){const q=Math.sin(i*.37)*.04;a.set([1,.86+q,.45+q,.45],i*4)}k.geometry.setAttribute('color',new THREE.BufferAttribute(a,4));k.material=m;g.add(k)},.2);rt.dispose()};
// ---- 알림
const big=(t,c)=>{const e=$('big');e.textContent=t;e.style.color=c||'#fff';e.classList.remove('a');void e.offsetWidth;e.classList.add('a')},pop=(t,c)=>{const e=$('pop');e.textContent=t;e.style.color=c||'#fff';e.classList.remove('a');void e.offsetWidth;e.classList.add('a')};
const IH={chili:'쓰면 불꽃을 뿜으며 쌩 달려요',top:'앞으로 굴러가 앞 가마를 맞혀요',tteok:'뒤에 놓으면 밟은 가마가 미끄러져요',kite:'연이 맴돌며 한 번 막아 줘요',gong:'앞에 있는 가마를 모두 놀래켜요',moon:'잠깐 아무도 못 막아요. 부딪혀도 이겨요'};
// ---- 배우기 도움말
let tip={k:0,t:0,el:0};const TIP=(a,b)=>{$('tip').hidden=!a;if(a){$('t1').textContent=a;$('t2').textContent=b}};
const coach=dt=>{if(mode!='race'||me.ft){TIP();return}const u=S.tut;tip.el-=dt;if(tip.hold>0){tip.hold-=dt;if(tip.hold<=0){TIP();tip.cur=null}return}
 const K=Math.abs(tr.K[tr.i(me.s+me.v*.8)]),dir=tr.K[tr.i(me.s+me.v*.8)]>0?'오른쪽':'왼쪽',key=!touch;
 if(!u.st){TIP('좌우로 밀어 방향을 잡아요',key?'왼쪽, 오른쪽 방향키를 눌러 보세요. 가마는 저절로 달려요.':'화면 아무 데나 누른 채 왼쪽, 오른쪽으로 끌어 보세요. 가마는 저절로 달려요.');if(race.t>0&&Math.abs(me.st)>.3)tip.t+=dt;if(tip.t>.7){u.st=1;save();TIP();tip.el=1.5}return}
 if(!u.it&&me.item){TIP('복주머니에서 '+ITEM[me.item]+'!',IH[me.item]+'. '+(key?'위 방향키를 눌러 써 보세요.':'오른쪽 아래 단추를 눌러 써 보세요.'));return}
 if(!u.dr&&tip.el<=0&&race.t>4&&(K>.022||me.dr)){if(!me.dr)TIP(dir+' 굽은 길이에요!',key?'방향키와 스페이스를 함께 누르고 있으면 미끄러져요.':dir+'으로 끝까지 밀어 보세요. 미끄러지며 불꽃이 튀어요.');else if(!me.lv)TIP('좋아요, 그대로!','불꽃이 생길 때까지 계속 미끄러져요.');else TIP('불꽃이 생겼어요!',key?'스페이스를 놓으면 확 튀어 나가요.':'이제 가운데로 되돌리거나 손을 놓아요. 확 튀어 나가요.');return}
 if(!u.dr&&!me.dr)TIP()};
// ---- 사건
const EV=e=>{const k=e.k,mine=k==me&&mode!='title',o=k&&karts[k.i],near_=k&&Math.abs(race.rel(k.s,me.s))<40,vol=mine?1:near_?.3:0,pan=k&&!mine?clamp((me.d-k.d)*-.12,-1,1):0,P=o&&o.g.position,ti=mode=='title';const snd=(n,v=1,r=1,g)=>{if(!ti&&vol)A.x(n,v*vol,r,g,{pan})};
 const burst=(n,c,sp,sz,kd,g=9,l=.7)=>{if(P&&near_)for(let i=0;i<n;i++){const a=Math.random()*TAU,q=Math.random();parts.add(P.x,P.y+.9,P.z,Math.cos(a)*sp*q+_t.x*k.v*.3,sp*.5*(.4+Math.random()),Math.sin(a)*sp*q+_t.z*k.v*.3,l*(.6+.6*Math.random()),sz,typeof c=='function'?c():c,kd,g)}};
 switch(e.t){
 case'go':if(!ti){big('출발!','#ffc63d');A.x('kk',.9);A.x('jing',.7);A.p('cheer',.35,1,0,{fx:1})}break;
 case'start':if(mine){pop('번개 출발!','#ffc63d');shake=.5}snd('boost',.6);break;
 case'boost':snd('boost',.55,1+.15*(e.x-1));if(mine)shake=Math.max(shake,.35);burst(10,()=>[1.6,.7+Math.random()*.5,.2],7,.5,0,0,.5);break;
 case'drift':snd('wh',.35,1.3);break;case'lv':snd('lv',.4,[1,1,1.25,1.5][e.x]);if(mine)document.body.style.setProperty('--c',LH[e.x]);burst(8*e.x,LC[e.x],7,.45,1,8,.5);break;
 case'mini':if(mine){S.tut.dr||(S.tut.dr=1,save(),TIP('바로 그거예요!','굽은 길마다 미끄러졌다 놓으면 훨씬 빨라요.'),tip.hold=2.6);}break;
 case'wall':snd('bump',.5*clamp(e.x*2),.9,.15);if(mine)shake=Math.max(shake,e.x*.8);burst(8,[1.4,1.1,.6],6,.35,1,10,.4);break;
 case'bump':if(k==me||e.x==me){A.x('bump',ti?0:.5,1.2,.15);shake=Math.max(shake,ti?0:.25)}break;
 case'hit':snd('hit',.9);burst(18,()=>[1.5,1.1,.3],9,.55,1,10,.8);if(mine){shake=1.1;if(navigator.vibrate&&S.snd)try{navigator.vibrate(60)}catch(x){}for(let i=0;i<e.x;i++)parts.add(P.x,P.y+1,P.z,(Math.random()-.5)*9,7+Math.random()*4,(Math.random()-.5)*9,1,.5,[1.5,1.1,.25],1,16)}break;
 case'hitby':if(e.x==me&&!ti&&k!=me)pop(CHAR[k.c].n+'를 맞혔어요!','#ffc63d');break;
 case'block':snd('pop',.8);if(mine)pop('방패연이 막았어요!','#7fe3ff');burst(14,[1,1,1],7,.4,3,5,1);break;
 case'coin':snd('coin',mine?.35:0,1+Math.min(.5,me.coin*.03),.03);if(mine)burst(3,[1.5,1.2,.4],4,.35,1,6,.4);break;
 case'box':snd('pop',.55);burst(12,()=>[[1.3,.3,.3],[1.4,1.1,.3],[1,1,1]][Math.random()*3|0],8,.35,3,8,.9);break;
 case'item':if(mine){A.x('get',.5);S.tut['i_'+me.item]||(S.tut.it&&(pop(ITEM[me.item]+': '+IH[me.item],'#fff'),0));S.tut['i_'+me.item]=1}break;
 case'use':if(mine&&!S.tut.it){S.tut.it=1;save();TIP()}if(e.x=='tteok')snd('splat',.5,1.3);if(e.x=='top')snd('wh',.7,1.2);if(e.x=='kite')snd('wh',.6,.8);break;
 case'moon':snd('get',.7,.8);if(mine)pop('보름달 기운!','#ffe98a');break;
 case'gong':if(!ti){A.x('kk',1,.8);A.x('jing',.9);A.x('thun',.7);flash=.75;post.out.uniforms.fc.value.setRGB(1,1,.9);if(k!=me&&me.stun>0)pop(CHAR[k.c].n+'의 꽹과리!','#fff')}break;
 case'splat':snd('splat',.8);burst(14,[1,.92,.95],6,.6,2,9,.7);break;
 case'jump':snd('jump',.5);break;case'trick':snd('wh',.6,1.5);if(mine){pop('재주넘기!','#7fe3ff');S.tut.tk=1}burst(12,()=>[Math.random()*1.5,1,1.5],6,.4,1,2,.6);break;
 case'land':snd('bump',.45,.7);if(mine)shake=Math.max(shake,.4);burst(10,[1,.95,.85],6,.8,2,1,.5);break;
 case'fall':if(mine){A.x('wh',.8,.6);pop('까치가 건져 줬어요','#fff')}break;
 case'wind':if(mine)pop('바람 탔다!','#7fe3ff');break;
 case'puff':snd('pop',.8,.7);burst(22,[1,1,1],8,.9,2,6,.8);break;
 case'boom':{const h=e.x;if(Math.abs(race.rel(h.s,me.s))<70&&!ti)A.x(h.k=='met'?'boom':'splat',.5*clamp(1-Math.abs(race.rel(h.s,me.s))/70),1);if(near(h.s,120)){tr.pos(h.s,h.d,.5,_p);for(let i=0;i<22;i++){const a=Math.random()*TAU;parts.add(_p.x,_p.y,_p.z,Math.cos(a)*9*Math.random(),4+Math.random()*(h.k=='gey'?15:8),Math.sin(a)*9*Math.random(),.9,.6,h.k=='gey'?[.8,1,1]:[1.6,.9,.3],h.k=='gey'?2:1,14)}if(h.k=='met'&&Math.abs(race.rel(h.s,me.s))<25)shake=Math.max(shake,.6)}}break;
 case'lap':if(mine){if(me.lap==race.laps){big('마지막 바퀴','#ffc63d');$('big').style.fontSize='min(21vw,120px)';setTimeout(()=>$('big').style.fontSize='',1000);A.x('kk',.8,1.1);A.fast=1}else pop(me.lap+'바퀴째','#fff');A.x('get',.35,1.2)}break;
 case'finish':if(mine)finish();break}};
// ---- 끝
const PT=[10,7,5,3,2,1],PAY=[60,40,28,18,12,8],fmt=t=>(t/60|0)+':'+(t%60<10?'0':'')+(t%60).toFixed(1),RK=['','첫째','둘째','셋째','넷째','다섯째','여섯째'];
const finish=()=>{mode='fin';ui.finT=0;const r=me.rank;big(solo?'완주!':me.rank+'등',r==1?'#ffc63d':'#fff');A.p('cheer',r<4?.6:.3,1,0,{fx:1});A.x('jing',.7);A.fast=0;TIP();$('warn').hidden=true;$('st').hidden=true;if(r<4||solo)for(let i=0;i<70;i++){tr.pos(me.s+8+Math.random()*14,(Math.random()-.5)*16,5+Math.random()*8,_p);parts.add(_p.x,_p.y,_p.z,(Math.random()-.5)*3,-1-Math.random(),(Math.random()-.5)*3,3,.45,[[1.2,.25,.2],[1.2,1,.3],[.3,.6,1.2],[1,1,1]][i%4],3,.4)}};
const key=()=>tr.def.id+S.cc+(mir?'m':'');
const results=()=>{mode='res';$('hud').hidden=true;$('res').hidden=false;const K=race.K,sorted=[...K].sort((a,b)=>a.rank-b.rank);
 // 아직 달리는 선수는 남은 거리로 어림
 let last=me.ft;for(const k of sorted){k.tt=k.ft||Math.max(last+.4,race.t+(race.laps*race.L-k.s)/(race.top*.97));last=k.tt}
 let earn=me.got||0,msg='';const kb=key();
 if(solo){const g=S.gh[kb],nw=!g||me.ft<g.t;if(nw){S.gh[kb]={t:me.ft,c:me.c,d:rec}}$('rh').textContent=nw?'새 기록!':'완주!';$('rs').textContent=tr.def.name+', '+CC[S.cc].n;$('rl').innerHTML=`<tr class="me"><td>이번</td><td>세 바퀴</td><td>${fmt(me.ft)}</td></tr><tr><td></td><td>가장 빠른 한 바퀴</td><td>${fmt(me.bl)}</td></tr>${g?`<tr><td></td><td>지난 최고 기록</td><td>${fmt(g.t)}</td></tr>`:''}`}
 else{earn+=PAY[me.rank-1];const b=S.best[kb];if(!b||me.rank<b.r||(me.rank==b.r&&me.ft<b.t))S.best[kb]={r:me.rank,t:me.ft};$('rh').textContent=me.rank==1?'일등!':RK[me.rank]+'로 도착';$('rs').textContent=tr.def.name+', '+CC[S.cc].n;
  if(cup){sorted.forEach((k,i)=>cup.pt[k.c]=(cup.pt[k.c]||0)+PT[i])}
  $('rl').innerHTML=sorted.map(k=>`<tr class="${k==me?'me':''}"><td>${k.rank}</td><td>${CHAR[k.c].n}</td>${cup?`<td class="pt">${cup.pt[k.c]}점</td>`:''}<td>${fmt(k.tt)}</td></tr>`).join('')}
 S.coin+=earn;const nc=IDS.find(c=>PRICE[c]&&!S.own.includes(c)&&S.coin>=PRICE[c]);msg='엽전 '+earn+'닢을 받았어요. 모두 '+S.coin+'닢.'+(nc?' '+CHAR[nc].n+'를 데려올 수 있어요!':'');$('rp').textContent=msg;
 $('nx').textContent=cup?(cup.i<3?'다음 길로':'시상식 보기'):'다른 길 고르기';$('ag').hidden=!!cup;$('hm').hidden=false;save()};
const podium=()=>{const o=Object.entries(cup.pt).sort((a,b)=>b[1]-a[1]),r=o.findIndex(a=>a[0]==S.c)+1,earn=[120,80,50,30,20,10][r-1];S.coin+=earn;const ck=''+S.cc;if(!S.cup[ck]||r<S.cup[ck])S.cup[ck]=r;save();clearKarts();const top=o.slice(0,3).map(a=>a[0]);karts=top.map(c=>mkKart(c));ui.pod=top;mode='pod';cam.fov=portrait?60:38;
 $('rh').textContent=r==1?'잔치컵 우승!':r<4?'시상대에 올랐어요':'잔치컵 '+r+'등';$('rs').textContent=r==1?'보름달이 소원 하나를 들어준대요. 거꾸로 길이 열렸어요.':'네 길을 모두 달렸어요.';$('rl').innerHTML=o.map(([c,p],i)=>`<tr class="${c==S.c?'me':''}"><td>${i+1}</td><td>${CHAR[c].n}</td><td>${p}점</td></tr>`).join('');$('rp').textContent='엽전 '+earn+'닢을 상으로 받았어요. 모두 '+S.coin+'닢.';$('nx').textContent='첫 화면으로';$('ag').hidden=true;$('hm').hidden=true;cup.done=1;A.song('title');A.p('cheer',.7,1,0,{fx:1});A.x('jing',.8)};
const clearKarts=()=>{karts.forEach(free);karts=[];if(race){race.haz.length=0;hzM.forEach(m=>m.visible=false);pool.top.forEach(m=>m.visible=false);pool.tteok.forEach(m=>m.visible=false);boxM.count=coinM.count=0}};
const showroom=(dt)=>{// 시상대, 선수 고르기
 dec.begin();const pod=mode=='pod',L=pod?ui.pod:[ui.c],s0=22;L.forEach((c,i)=>{const o=karts[i];if(!o)return;const d=pod?[0,3.4,-3.4][i]:0,y=pod?[1.6,1.0,.5][i]:0;tr.pos(s0,d,y+.12+Math.sin(T*3+i)*.06+(pod?Math.abs(Math.sin(T*4+i))*.35:0),o.g.position);const f=tr.frame(s0,Track.F);o.g.rotation.set(0,Math.atan2(-f.t.x,-f.t.z)+(pod?Math.sin(T+i)*.25:ui.rot),0);o.b.scale.setScalar(1);o.b.rotation.set(0,0,0);o.h.rotation.set(0,Math.sin(T*1.1+i)*.2,0);o.m.uniforms.hit.value=ui.lock&&!pod?.0:0;o.g.updateMatrixWorld(true);for(let j=0;j<2;j++){_m.makeTranslation((j?1:-1)*o.j[0],o.j[1],o.j[2]+.02).premultiply(o.b.matrixWorld);flames.set(i*2+j,_m,.8+Math.random()*.15,.65,LC[0])}dec.add(tr,s0,d,.05,3.1,3.6,0,.6)});for(let i=L.length*2;i<16;i++)flames.set(i,null);flames.up();dec.end();
 if(pod){if(Math.random()<dt*26){tr.pos(s0-1+Math.random()*3,(Math.random()-.5)*11,7,_p);parts.add(_p.x,_p.y,_p.z,(Math.random()-.5)*2,-1.5,(Math.random()-.5)*2,4,.4,[[1.2,.25,.2],[1.2,1,.3],[.3,.6,1.2],[1,1,1]][Math.random()*4|0],3,.3)}tr.pos(s0-(portrait?20:12),Math.sin(T*.3)*2,2.8,cam.position);tr.pos(s0,portrait?0:-2.6,portrait?-1.6:1.7,_b)}else{ui.rot+=dt*.55+(ui.rv||0)*dt;ui.rv=(ui.rv||0)*.94;tr.pos(s0-(portrait?8.6:7.2),.6,2.9,cam.position);tr.pos(s0,portrait?0:-1.5,portrait?.55:1.2,_b);cam.fov=portrait?50:38}
 cam.lookAt(_b);cam.updateProjectionMatrix();parts.tick(dt);if(amb.m)amb.m.material.uniforms.o.value.copy(cam.position);W.tick(G.U.time.value,dt,cam);const o=post.out.uniforms;o.spd.value=0;o.fade.value=flash;ren.info.reset();post.render(scene,cam)};
// ---- 화면 옮기기
const hideAll=()=>{for(const i of['title','who','map','help','pause','res','hud'])$(i).hidden=true;$('st').hidden=true;TIP()};
const toTitle=()=>{cup=null;solo=false;mir=false;hideAll();world(0,0);setup({demo:1});for(let i=0;i<60*9;i++){race.step(1/60,{});race.ev.length=0}mode='title';$('title').hidden=false;A.song('title');A.fast=0;paused=false};
const toWho=()=>{hideAll();clearRace0();mode='who';$('who').hidden=false;ui.c=S.c;ui.rot=.5;pick(0)};
const clearRace0=()=>{clearKarts()};
const pick=n=>{const i=mod(IDS.indexOf(ui.c)+n,IDS.length);ui.c=IDS[i];karts.forEach(free);karts=[mkKart(ui.c)];const c=CHAR[ui.c],own=S.own.includes(ui.c);ui.lock=!own;$('wn').textContent=c.n;$('wd').textContent=ABOUT[ui.c]+'. 타는 것은 '+c.v+'.';const b=(t,v)=>`<dt>${t}</dt><dd><i style="width:${Math.round(clamp(v,.12,1)*100)}%"></i></dd>`;$('ws').innerHTML=b('빠르기',.58+c.sp*17)+b('힘',.5+c.ac*2)+b('돌기',.5+c.tn*4.5)+b('무게',c.w/1.6);for(const e of document.querySelectorAll('.won'))e.textContent=S.coin;const w=$('wo');w.disabled=!own&&S.coin<PRICE[ui.c];w.textContent=own?'이 선수로 달리기':S.coin>=PRICE[ui.c]?'엽전 '+PRICE[ui.c]+'닢으로 데려오기':'엽전 '+PRICE[ui.c]+'닢이 필요해요';A.x('wh',.4,1.3)};
const GR={dano:'linear-gradient(#6fc3f2,#8fc95a)',sea:'linear-gradient(#f2a58a,#16808c)',snow:'linear-gradient(#5f86d8,#dfeaff)',star:'linear-gradient(#141a5c,#8a4fd0)'};
const toMap=()=>{hideAll();mode='map';$('map').hidden=false;const un=Object.values(S.cup).includes(1);if(!un)mir=false;$('mi').disabled=!un;$('mi').textContent=un?'거꾸로 길':'거꾸로 길은 우승하면';$('mi').setAttribute('aria-pressed',mir);$('ez').setAttribute('aria-pressed',!!S.ez);$('cs').innerHTML=CC.map((c,i)=>`<button type="button" aria-pressed="${i==S.cc}" data-c="${i}">${c.n}</button>`).join('');
 const cr=S.cup[S.cc];$('tl').innerHTML=`<button type="button" class="cup" data-t="cup"><span class="nm">보름달 잔치컵</span><span class="rec">${cr?'최고 '+cr+'등':''}</span><span class="su">네 길을 이어 달리고 점수를 모아 겨뤄요</span></button>`+TRACKS.map((t,i)=>{const P=t.pts,x=P.map(p=>-p[0]*(mir?-1:1)),z=P.map(p=>-p[1]),T=new Track(t,mir),pp=[];for(let j=0;j<T.N;j+=12)pp.push((-T.P[j*3]).toFixed(0)+','+(-T.P[j*3+2]).toFixed(0));const a=Math.min(...x)-14,b=Math.min(...z)-14,k=t.id+S.cc+(mir?'m':''),r=solo?S.gh[k]:S.best[k];return`<button type="button" data-t="${i}"><span class="pic" style="--g:${GR[t.id]}"><svg viewBox="${a} ${b} ${Math.max(...x)-a+14} ${Math.max(...z)-b+14}"><polygon points="${pp.join(' ')}"/></svg></span><span class="nm">${t.name}</span><span class="su">${t.sub}</span><span class="rec">${r?(solo?fmt(r.t):'최고 '+r.r+'등, '+fmt(r.t)):'아직 안 달렸어요'}</span></button>`}).join('')+`<button type="button" class="tt" data-t="solo" aria-pressed="${solo}"><span class="nm">${solo?'혼자 기록 재기 켜짐':'혼자 기록 재기'}</span><span class="su">상대 없이 달려요. 가장 빨랐던 내 가마가 함께 달려요</span></button>`};
const start=(id)=>{hideAll();$('load').classList.remove('off');$('load').hidden=false;$('lp').textContent=TRACKS[id].name+' 가는 중';$('lb').style.width='60%';mode='wait';setTimeout(()=>{world(id,mir);setup({});mode='race';paused=false;ui.cd=9;$('hud').hidden=false;$('load').classList.add('off');chase(me,.01,1);A.song(tr.def.id);A.fast=0;big(tr.def.name,'#fff');$('big').style.fontSize='min(19vw,110px)';setTimeout(()=>$('big').style.fontSize='',950);tip={k:0,t:0,el:0};inp.on=0;last=performance.now()},60)};
const pause=p=>{if(mode!='race'&&p)return;paused=p;$('pause').hidden=!p;if(p)A.engine(0,0,0,0);last=performance.now()};
// ---- 조작
let touch=mob;const inp={on:0,id:null,x:0,y:0,st:0,dr:false,tap:0,item:0,press:0,k:{}},R0=82;
canvas.addEventListener('pointerdown',e=>{A.init();touch=e.pointerType!='mouse'||touch;if(mode=='who'){ui.dx=e.clientX;return}if(mode!='race')return;inp.tap=1;if(inp.on)return;inp.on=1;inp.id=e.pointerId;inp.x=e.clientX;inp.y=e.clientY;inp.st=0;inp.press=1;try{canvas.setPointerCapture(e.pointerId)}catch(x){}const s=$('st');s.hidden=false;s.style.left=inp.x+'px';s.style.top=clamp(inp.y,60,innerHeight-60)+'px';nub(0)});
const nub=dx=>{$('nub').style.transform=`translateX(${clamp(dx,-92,92)}px)`};
canvas.addEventListener('pointermove',e=>{if(mode=='who'&&ui.dx!=null&&e.buttons){ui.rv=(e.clientX-ui.dx)*.35;ui.dx=e.clientX;return}if(!inp.on||e.pointerId!=inp.id)return;let dx=e.clientX-inp.x;if(Math.abs(dx)>118){inp.x+=dx-Math.sign(dx)*118;dx=Math.sign(dx)*118;$('st').style.left=inp.x+'px'}inp.dx=dx;inp.st=clamp(Math.sign(dx)*Math.pow(clamp(Math.abs(dx)/R0),1.25),-1,1);const a=Math.abs(dx);inp.dr=me&&me.dr?(Math.sign(dx)==me.dr?a>24:false):a>=R0;if(me&&me.dr)inp.st=me.dr*clamp((a-62)/42*(Math.sign(dx)==me.dr?1:-1),-1,1);nub(dx)});
const up=e=>{ui.dx=null;if(e.pointerId!=inp.id)return;inp.on=0;inp.id=null;inp.st=0;inp.dr=false;inp.press=0;inp.dx=0;$('st').hidden=true};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
$('it').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();A.init();inp.item=1});
addEventListener('keydown',e=>{if(e.repeat&&mode=='race'){e.preventDefault();return}A.init();const c=e.code;if(mode=='race'){if(c=='Escape'||c=='KeyP'){pause(!paused);return}if(paused)return;touch=false;inp.k[c]=1;if(['ArrowUp','KeyX','KeyW','Enter','ControlLeft'].includes(c))inp.item=1;if(c=='Space'||c=='ShiftLeft')inp.tap=1;if(/Arrow|Space|Enter/.test(c))e.preventDefault()}else if(mode=='who'){if(c=='ArrowLeft')pick(-1);if(c=='ArrowRight')pick(1)}});
addEventListener('keyup',e=>{inp.k[e.code]=0});addEventListener('blur',()=>{inp.k={};if(mode=='race'&&!paused&&race.t>-3)pause(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode=='race'&&!paused)pause(true);A.c&&A.c.suspend&&A.c.suspend()}else A.c&&A.c.resume&&A.c.resume()});addEventListener('contextmenu',e=>e.preventDefault());
const read=()=>{const k=inp.k,l=(k.ArrowLeft||k.KeyA)?1:0,r=(k.ArrowRight||k.KeyD)?1:0,sp=k.Space||k.ShiftLeft;let st=inp.st,dr=inp.dr;if(l||r||sp){st=r-l;dr=!!sp}const u={st,dr,tap:inp.tap,item:inp.item,press:inp.press||sp||l||r};inp.tap=inp.item=0;return u};
const btn=(i,f)=>$(i).addEventListener('click',()=>{A.init();A.x('pop',.4,1.2);f()});
btn('go',toWho);btn('hw',()=>$('help').hidden=false);btn('hw2',()=>$('help').hidden=false);for(const i of['snd','snd2'])btn(i,()=>{S.snd=S.snd?0:1;setS();save()});btn('ql',()=>{S.q=(S.q+1)%4;setQ();save();const d=race;world(0,0)});btn('pz',()=>pause(true));
btn('wl',()=>pick(-1));btn('wr',()=>pick(1));btn('wo',()=>{if(!S.own.includes(ui.c)){S.coin-=PRICE[ui.c];S.own.push(ui.c);A.x('get',.7);A.p('cheer',.4,1,0,{fx:1});S.c=ui.c;save();pick(0);return}S.c=ui.c;save();toMap()});
btn('ez',()=>{S.ez=S.ez?0:1;save();toMap()});btn('mi',()=>{mir=!mir;toMap()});$('cs').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){A.x('pop',.4);S.cc=+b.dataset.c;save();toMap()}});
$('tl').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;A.init();A.x('pop',.5);const t=b.dataset.t;if(t=='solo'){solo=!solo;toMap();return}if(t=='cup'){solo=false;cup={i:0,pt:{}};start(0)}else{cup=null;start(+t)}});
btn('nx',()=>{if(mode=='pod'){toTitle();return}if(cup){if(cup.i<3){cup.i++;start(cup.i)}else{$('res').hidden=false;podium()}}else{clearKarts();toMap()}});btn('ag',()=>start(TRACKS.indexOf(tr.def)));btn('hm',toTitle);btn('re',()=>{$('pause').hidden=true;if(cup&&cup.i==0)cup.pt={};start(TRACKS.indexOf(tr.def))});btn('qt',toTitle);
document.querySelectorAll('.back').forEach(b=>b.addEventListener('click',()=>{A.x('pop',.4);b.dataset.back=='who'?toWho():toTitle()}));document.querySelectorAll('[data-x]').forEach(b=>b.addEventListener('click',()=>{const s=b.closest('.scr');s.hidden=true;if(s.id=='pause')pause(false)}));
// ---- 달리는 화면 글자
const set=(k,v,f)=>{if(hud[k]!==v){hud[k]=v;f(v)}};
const hudUp=dt=>{const k=me;set('r',k.rank,v=>{$('rn').textContent=v;if(hud.r0&&v<hud.r0){const e=$('rk');e.classList.remove('up');void e.offsetWidth;e.classList.add('up')}hud.r0=v});$('rk').style.visibility=solo?'hidden':'';set('l',Math.min(k.lap,race.laps)+'/'+race.laps,v=>$('ln').textContent=v);set('t',fmt(Math.max(0,k.ft||race.t)),v=>$('tm').textContent=v);set('c',k.coin,v=>$('cc').textContent=v);
 const ro=k.roll>0?['chili','top','tteok','kite','moon','gong'][(T*14|0)%6]:k.item;set('i',ro||'',v=>{const g=$('ic').getContext('2d');g.clearRect(0,0,168,168);if(v)g.drawImage(IC[v],0,0);if(k.roll>0)A.x('roll',.25,1,.04)});set('io',!!k.item,v=>$('it').classList.toggle('on',v));set('ix',k.item&&k.n>1?'x'+k.n:'',v=>$('ix').textContent=v);set('in',k.item?ITEM[k.item]:'',v=>$('iname').textContent=v);
 set('d',k.dr?1:0,v=>{$('st').classList.toggle('d',!!v);document.body.style.setProperty('--c',LH[0])});
 const th=race.pr.find(p=>p.tg==k&&p.o!=k&&p.gap<55);set('w',th?'뒤에서 팽이가 와요! 옆으로!':'',v=>{$('warn').hidden=!v;$('warn').textContent=v;if(v)A.x('lv',.5,.6)});
 if(race.t<0){const n=Math.ceil(-race.t);if(n<4&&n!=ui.cd&&race.t>-3){ui.cd=n;big(['','하나','둘','셋'][n],'#fff');A.x('buk',1,1.1);if(n==1&&S.tut.st)pop('지금 꾹 누르면 번개 출발!','#7fe3ff')}}
 if((ui.mt=(ui.mt||0)+dt)>.08){ui.mt=0;mini()}};
// ---- 반복
let last=0,slowT=0,fr=0,ft=0;const loop=now=>{requestAnimationFrame(loop);let dt=Math.min(.05,(now-last)/1000||.016);last=now;if(mode=='load'||mode=='wait'||document.hidden)return;if(paused){return}frame(dt);
 // 느리면 화질을 낮춘다
 if(!S.q&&mode=='race'&&race.t>1){ft+=dt;if(++fr>=45){const a=ft/fr;fr=ft=0;if(a>.0265&&res>.62){slowT++;if(slowT>1){res=Math.max(.6,res*.85);slowT=0;if(res<.8)W.lk=.45;fit()}}else slowT=0}}A.tick()};
const frame=dt=>{T+=dt;G.U.time.value=T%3600;flash=Math.max(0,flash-dt*2.6);shake=Math.max(0,shake-dt*2.6);
 if(mode=='who'||mode=='map'||mode=='pod'){if(mode!='map')showroom(dt);A.engine(0,0,0,0);return}
 const u=mode=='race'?read():{st:0};const n=Math.max(1,Math.ceil(dt*60-.2)),h=dt/n;for(let i=0;i<n;i++){race.step(h,i?{...u,tap:0,item:0}:u);if(rec&&!me.ft&&race.t>=rec.length/40&&race.t>=0)rec.push(Math.round(me.s*100),Math.round(me.d*100),Math.round(me.y*100),Math.round((me.a+me.vis)*100))}
 const ev=race.ev.splice(0);if(mode=='title')cine(dt);else chase(me,dt);for(const e of ev)EV(e);
 if(mode=='race'||mode=='fin'){hudUp(dt);coach(dt);A.engine(1,me.v/race.top,me.dr?me.lv+1:0,me.bo>0?1:0)}else A.engine(0,0,0,0);
 if(mode=='fin'&&(ui.finT+=dt)>2.6)results();if(mode=='res'){A.engine(0,0,0,0)}
 draw(dt)};
// ---- 시작
(async()=>{try{G.noise();await G.load('w.bin?v=1',p=>$('lb').style.width=p*72+'%');await G.load('r.bin?v=1',p=>$('lb').style.width=72+p*13+'%');if(document.fonts){const all=Promise.all(['40px "East Sea Dokdo"','20px "Do Hyeon"','16px "Gothic A1"'].map(f=>document.fonts.load(f,'날아라꽃가마출발일등')));await Promise.race([all,new Promise(r=>setTimeout(r,2500))])}
 scene.add(parts.m,flames.m,dec.m);icons();$('ih').innerHTML=Object.keys(IH).map(k=>`<canvas width="168" height="168" data-i="${k}"></canvas><div><b>${ITEM[k]}</b><span>${IH[k]}</span></div>`).join('');document.querySelectorAll('[data-i]').forEach(c=>c.getContext('2d').drawImage(IC[c.dataset.i],0,0));
 setQ();setS();$('lb').style.width='95%';await new Promise(r=>setTimeout(r,30));toTitle();last=performance.now();requestAnimationFrame(loop);$('lb').style.width='100%';setTimeout(()=>$('load').classList.add('off'),60);
 if(location.hostname=='localhost')window.__g={get S(){return S},get race(){return race},get me(){return me},get mode(){return mode},set mode(v){mode=v},start,frame,inp,cam,post,ren,world,setup,get tr(){return tr},get W(){return W},results,toWho,toMap,toTitle,podium,setCup:c=>cup=c,clampQ:q=>{S.q=q;setQ()},pause,finish}}
 catch(e){console.error(e);$('lp').textContent='불러오지 못했어요. 새로고침해 주세요.'}})();
})();

/* 3판부터 8판까지 */
'use strict';
const FC=f=>floorY(f);
/* 공중으로 튀어나오는 조각 */
const pop=(S,k,p,sc,vy,sp)=>{const it=S.add(k,p.x,p.y,p.z,Math.random()*TAU,sc);it.st=ST.FALL;it.lock=.6;it.fl=.4;const a=Math.random()*TAU;it.v=new V3(Math.cos(a)*sp,vy,Math.sin(a)*sp);it.w=new V3(Math.random()*8-4,Math.random()*8-4,Math.random()*8-4);S.falls.push(it);const iv=Main.iv;if(iv)iv.late(it);return it;};
const _k=new V3();
/* ═════ 3판: 체육관 결전 ═════ */
const GYM=[16.55,-15.78];
STAGES.push({id:'s3',name:'체육관 결전',where:'3층 체육관',env:['f3'],D:.95,goal:3,goalText:'대왕보다 커져서 붙여라',time:200,music:'boss',cell:1.5,seed:31,maxStuck:220,kind:'event',cap:6,hue:325,extra:700,late:['gumbit','gumking','bball','soccer','vball','onigiri','teddy'],
 key:{c:[.62,.56,.66],d:[.3,.85,.35]},amb:[.85,.78,.8],add:[.035,.035,.085],fog:['#150f35','#3a2a68',.008],
 failText:'대왕이 씩 웃고 있다. 어질어질할 때를 노려 들이받자!',
 intro:[['g','크하하! 거기 서라, 하얀 녀석. 이 학교 책상 밑은 30년째 내 구역이다!','panic'],['r','껌딱지 대왕이다! 우리 달을 자기 껌으로 만들 셈이야!','point'],['g','붙는 건 떡이 아니라 껌이지. 덤벼라!'],['r','대왕이 돌진하면 피하고, 어질어질할 때 들이받아! 그다음엔 우리가 더 커지면 돼.','talk']],
 outro:[['g','으악! 내가… 붙어 버렸다…! 근데 폭신하네?'],['r','다음은 아래층이야. 어? 뒤에서 쿵쿵 소리가…','panic']],
 start(){return {x:GYM[0]-9,z:GYM[1]+7,yaw:-Math.PI*.25+Math.PI*1.0};},
 build(S,K,M){const r=K.r;K.y0=FC(2);const disc=(q=15.5)=>()=>{const a=r.r(0,TAU),d=Math.sqrt(r.n())*q;return [GYM[0]+Math.cos(a)*d,GYM[1]+Math.sin(a)*d];};
  const at=(a,d)=>[GYM[0]+Math.cos(a)*d,GYM[1]+Math.sin(a)*d];
  for(const a of[.8,3.95]){const [x,z]=at(a,14);K.put('hoop',x,z,{ry:Math.atan2(GYM[0]-x,GYM[1]-z)});}
  for(let i=0;i<6;i++){const [x,z]=at(i/6*TAU+.3,12.5);K.free(['vault','ballcart','pong','mat','ballcart','vault'][i],x,z,{ry:-i/6*TAU});}
  for(let i=0;i<10;i++)K.free('bowlp',...((j)=>{const row=j<1?0:j<3?1:j<6?2:3,c=j-[0,1,3,6][row];return at(-1.0+(c-row/2)*.075,9+row*.95);})(i),{sc:1});
  K.ring(['bball','soccer','vball'],GYM[0],GYM[1],4.5,22);K.ring(['cone'],GYM[0],GYM[1],8,16);K.scatter(['bball','soccer','vball'],60,disc());K.scatter(['cone','hurdle','bag','bag2','bag3','cushion','mic'],34,disc());K.scatter(['chair','chairN','speaker','drum','bench','gong','hurdle'],24,disc());K.scatter(['mat','pong','ballcart','vault','bench'],9,disc(12));K.scatter([...T_.hand,...T_.book],60,disc());K.scatter(['shoe','shoe2','slip','slip2','tumbler'],30,disc());
  K.yeot(...at(.8,16.2),{sc:.35,size:.2});K.yeot(...at(3.95,16),{sc:.35,size:.2});K.yeot(...at(5.4,15.8),{sc:.35,size:.2});
  const a=at(5.5,6),k=M.king=new Ball(S,a[0],FC(2),a[1],2.2,{grow:.16});k.look={king:true,skin:{c:'#ff86bd',d:'#d4307e',wb:1}};k.isKing=true;k.spd=.92;S.balls.push(k);M.ks={st:'roam',t:3,cd:0};M.k0=2.2;M.caught=false;this.refill=0;
  for(let i=0;i<5;i++){const p=disc()();K.mover('gumling',...p,new Walker({spd:.8,range:6,mode:'chase',see:5}),{sc:2.6});}},
 prog(M){if(M.caught)return 1;const k=M.king,b=M.sim.player;return k?clamp(b.Rt*2*PICK/(k.Rt*2)*.98,0,.98):1;},
 gradeFn(M){if(!M.caught)return M.king&&M.sim.player.Rt>M.king.Rt?6:M.king&&M.king.Rt*2<M.k0?7:8;const t=M.el;return t<60?1:t<90?2:t<125?3:t<165?4:5;},
 guide(M,b){const k=M.king;return k&&Math.hypot(k.p.x-b.p.x,k.p.z-b.p.z)>b.R*8?{x:k.p.x,z:k.p.z,t:'대왕'}:null;},
 hudTick(M){const k=M.king;if(k)$('goalTxt').textContent=M.sim.player.Rt*PICK>=k.Rt?'지금이야! 대왕을 붙여!':`대왕 크기 ${fmt(k.R*2)}`;},
 tick(dt,M,S){const b=S.player,k=M.king;if(!k)return;const s=M.ks;s.t-=dt;s.cd-=dt;_k.subVectors(b.p,k.p);_k.y=0;const d=_k.length()||1;_k.divideScalar(d);const weak=b.Rt*PICK>=k.Rt;
  // 대왕의 머리
  if(weak&&s.st!=='dizzy'&&s.st!=='flee'){s.st='flee';Snd.play('scare');UI.say('대왕이 도망간다! 쫓아가서 붙여!','point');}if(!weak&&s.st==='flee')s.st='roam';
  let x=0,z=0;k.in.b=false;const W=S.world;
  if(s.st==='roam'){if(!(s.tt>0)||!s.tg||s.tg.st>1){s.tt=1.2;let best=null,bs=1e9;for(const i of S.items){if(i.st!==0||!k.canPick(i)||i.size<k.D*.1)continue;const q=Math.hypot(i.c.x-k.p.x,i.c.z-k.p.z);if(q<bs&&Math.hypot(i.c.x-GYM[0],i.c.z-GYM[1])<15){bs=q;best=i;}}s.tg=best;}s.tt-=dt;const g=s.tg;const gx=g?g.c.x:GYM[0],gz=g?g.c.z:GYM[1],q=Math.hypot(gx-k.p.x,gz-k.p.z)||1;x=(gx-k.p.x)/q*.75;z=(gz-k.p.z)/q*.75;if(s.t<0&&d<13){s.st='aim';s.t=.85;Snd.play('kingtalk',.2);if(!M.said.aim){M.said.aim=1;UI.say('돌진하려고 몸을 웅크린다. 옆으로 피해!','panic');}}else if(s.t<0)s.t=.5;}
  else if(s.st==='aim'){k.in.b=true;k.v.x*=.9;k.v.z*=.9;k.fwd.set(_k.x,0,_k.z);if(s.t<.2)k.in.b=true;if(s.t<0){s.dx=_k.x;s.dz=_k.z;s.st='dash';s.t=1.05;k.in.b=false;x=s.dx;z=s.dz;Snd.play('whoosh');k.spd=1.35;}}
  else if(s.st==='dash'){x=s.dx;z=s.dz;const w=W.wall(k.p.x+x*k.R*1.4,k.p.z+z*k.R*1.4,k.p.y-k.R*.6);if(s.t<0||w<k.R*.3){s.st='dizzy';s.t=1.9;k.spd=.92;if(w<k.R*.6){Snd.play('bump');M.shake=.5;s.t=2.5;}}}
  else if(s.st==='dizzy'){if(Math.random()<dt*14){const a=M.time*6+Math.random();Particles.add({x:k.p.x+Math.cos(a)*k.R*.8,y:k.p.y+k.R*1.35,z:k.p.z+Math.sin(a)*k.R*.8},{x:0,y:.2,z:0},k.R*.35,.5,[2.4,2,.6],1);}if(s.t<0){s.st='roam';s.t=2.2+Math.random()*1.6;}}
  else if(s.st==='flee'){x=-_k.x;z=-_k.z;const cx=GYM[0]-k.p.x,cz=GYM[1]-k.p.z,cr=Math.hypot(cx,cz);if(cr>11){const e=(cr-11)/4;x+=cx/cr*e*1.6+(-_k.z)*.8;z+=cz/cr*e*1.6+_k.x*.8;const q=Math.hypot(x,z)||1;x/=q;z/=q;}k.spd=.74;}
  k.in.x=x;k.in.z=z;k.view&&(k.view.lookFwd=s.st==='dash');
  // 박치기
  const dx=b.p.x-k.p.x,dy=b.p.y-k.p.y,dz=b.p.z-k.p.z,D=Math.hypot(dx,dy,dz),R=b.R+k.R;if(D<R){const nx=dx/D,ny=dy/D,nz=dz/D;
   if(weak){this.catch_(M,S);return;}
   const pv=Math.max(0,-(b.v.x*nx+b.v.y*ny+b.v.z*nz)),kv=Math.max(0,k.v.x*nx+k.v.y*ny+k.v.z*nz),pw=pv*(b.dash>0?1.35:1)*Math.sqrt(b.R)*(b.slam?1.5:1)*(s.st==='dizzy'?2.2:1),kw=(s.st==='dizzy'?0:kv)*Math.sqrt(k.R)*(s.st==='dash'?1.25:.8);const pen=R-D,mk=k.R**3,mb=b.R**3,q=mk/(mk+mb);b.p.x+=nx*pen*q;b.p.z+=nz*pen*q;b.p.y+=Math.max(0,ny)*pen*q;k.p.x-=nx*pen*(1-q);k.p.z-=nz*pen*(1-q);
   if(s.cd<=0&&Math.max(pw,kw)>b.vmax()*.42*Math.sqrt(b.R)){s.cd=.75;M.slow=.22;M.shake=1;const c={x:b.p.x-nx*b.R,y:b.p.y-ny*b.R,z:b.p.z-nz*b.R};Particles.burst(c,18,b.R*.7,CONF,1,1.2,.9,7);
    if(pw>kw){Snd.play('big');k.vol*=.82;k.Rt=Math.cbrt(k.vol*3/(4*Math.PI));const n=k.stuck.length;_k.set(-nx,0,-nz);k.lose(Math.min(5,n),_k);for(let i=0;i<5;i++)pop(S,'gumbit',k.p,8+Math.random()*4,4+Math.random()*2,2+Math.random()*2);k.v.set(-nx*b.vmax()*1.5,2.5,-nz*b.vmax()*1.5);b.v.x=nx*b.vmax()*.4;b.v.z=nz*b.vmax()*.4;s.st='dizzy';s.t=1.1;k.spd=.92;UI.toast(pick_(['찰싹!!','한 방 먹였다!','껌이 튄다!']),'hot');M.view.rab.play('cheer',1);}
    else{Snd.play('attack');b.lose(Math.min(5,b.stuck.length),_k.set(nx,0,nz));b.v.set(nx*b.vmax()*1.7,3,nz*b.vmax()*1.7);b.inv=1;M.view.face.type='ow';M.view.face.mood=1;M.view.rab.play('panic',1);UI.toast('으악! 힘에서 밀렸다');s.st='roam';s.t=2.5;k.spd=.92;}}
   else{const vn=(b.v.x-k.v.x)*nx+(b.v.z-k.v.z)*nz;if(vn<0){b.v.x-=nx*vn*1.2*q;b.v.z-=nz*vn*1.2*q;k.v.x+=nx*vn*(1-q);k.v.z+=nz*vn*(1-q);}}}
  // 물건이 바닥나지 않게 위에서 공이 쏟아진다
  this.refill+=dt;if(this.refill>14){this.refill=0;UI.toast('공이 쏟아진다!');for(let i=0;i<12;i++){const a=Math.random()*TAU,q=Math.random()*9;pop(S,pick_(['bball','soccer','vball','onigiri','teddy']),{x:GYM[0]+Math.cos(a)*q,y:FC(2)+5+Math.random()*2,z:GYM[1]+Math.sin(a)*q},1.6,0,1);}}},
 catch_(M,S){const k=M.king,b=S.player;M.king=null;S.balls=S.balls.filter(x=>x!==k);while(k.stuck.length)k.lose(1,_k.set(0,0,1));k.view.dispose();const it=S.add('gumking',k.p.x,k.p.y-k.R,k.p.z,0,k.D/Models.m.gumking.h[1]/2);M.iv.late(it);b.stick(it);M.caught=true;M.slow=1;M.shake=1;Particles.burst(b.p,50,b.R,CONF,1,1.6,1.6,6);},
 bot(M,b){const k=M.king;if(!k||M.ks.st!=='dizzy'&&M.ks.st!=='flee'){if(k&&M.ks.st==='dash'){const s=M.ks;return {x:-s.dz,z:s.dx};}return null;}const d=Math.hypot(k.p.x-b.p.x,k.p.z-b.p.z);return {x:(k.p.x-b.p.x)/d,z:(k.p.z-b.p.z)/d,b:(M.el%1.2)<.5};}
});
const pick_=l=>l[Math.random()*l.length|0];
/* ═════ 4판: 계단 대탈출 ═════ */
/* 계단으로 한 층 내려가는 길 */
const downStair=(i,f)=>{const q=STAIRS[i],fl=i===0||i===2,ud=fl?.25:.75,uu=1-ud,P=(u,v)=>{const p=bil(q,u,v);return [p[0],-p[1]];},a=FC(f),m=a-FH/2,b=FC(f-1);return [[...P(ud,1.12),a],[...P(ud,.74),a],[...P(ud,.2),m],[...P(ud,.1),m],[...P(uu,.1),m],[...P(uu,.2),m],[...P(uu,.74),b],[...P(uu,1.12),b]];};
const RUN=[[[40.6,5.7],[38.8,7.2],[37.0,8.4],[35.2,9.4],[33.4,10.2],[31.6,11.0],[29.8,11.6],[28.0,12.1],[26.2,12.5],[24.4,12.9],[22.6,13.1],[20.8,13.2],[19.0,13.1],[17.2,13.0],[15.4,12.8],[13.6,12.3],[11.8,11.8],[10.0,11.2],[8.2,10.6],[6.4,10.0],[4.6,9.3],[2.8,8.5],[1.0,8.1],[-0.8,7.4],[-2.6,6.7],[-4.4,6.3],[-6.2,6.3],[-8.0,6.2],[-9.8,5.8],[-11.6,6.2],[-13.4,6.0],[-15.2,6.2],[-17.0,6.4],[-18.8,6.8],[-20.6,7.4],[-22.4,7.8],[-24.2,8.4],[-26.0,9.0],[-27.8,9.9],[-29.6,10.9],[-31.4,12.1],[-33.2,13.3],[-35.0,14.6],[-36.8,15.5],[-38.6,15.5],[-40.4,15.2],[-41.8,13.8],[-43.4,12.6],[-45.2,12.3],[-47.0,11.6],[-48.8,11.1],[-50.7,10.7],[-51.5,10.2]],[[-49.5,11.4],[-47.6,11.5],[-45.8,11.9],[-44.0,11.9],[-42.2,10.6],[-40.5,8.9],[-38.9,7.2],[-37.3,5.4],[-35.8,3.6],[-34.1,1.9],[-32.3,0.4],[-30.5,-1.2],[-28.7,-2.4],[-26.9,-3.7],[-25.1,-5.0],[-23.3,-5.7],[-21.5,-6.6],[-19.7,-7.5],[-17.9,-8.6],[-16.1,-9.0],[-14.3,-9.5],[-12.5,-10.2],[-10.7,-11.1],[-10.1,-11.4]],[[-11.9,-10.8],[-10.7,-9.1],[-8.9,-7.9],[-7.1,-7.5],[-5.3,-5.7],[-3.5,-3.9],[-1.7,-2.1],[0.1,-0.4],[1.9,1.2],[3.7,2.5],[5.5,3.3],[7.3,4.1],[9.1,4.4],[10.9,4.5],[12.7,4.5],[14.5,4.5],[16.3,4.5],[18.1,4.4],[19.9,3.9],[21.7,3.9],[23.5,3.9],[25.3,3.9],[27.1,3.9],[28.9,3.9],[30.7,3.9],[32.5,3.9],[34.3,3.9],[36.1,3.8],[37.9,3.2],[39.4,1.5],[38.7,-0.3],[37.0,-1.5],[37.0,-1.5]]];
STAGES.push({id:'s4',name:'계단 대탈출',where:'3층에서 1층까지',env:['f3','f2','f1'],stairs:true,D:.95,grow:.12,goal:1,goalText:'정문까지 도망쳐라',time:110,music:'chase',cell:1.5,seed:41,maxStuck:140,kind:'event',cap:1.25,hue:350,noyeot:false,camD:7.2,nofree:true,
 key:{c:[.6,.54,.68],d:[.35,.8,.45]},amb:[.82,.76,.8],add:[.03,.035,.09],fog:['#0c1434','#3a2a6a',.012],
 failText:'껌에 꿀꺽! 모퉁이에서는 안쪽으로 붙어서 돌자.',
 intro:[['r','대왕이 사라지니까 학교에 있던 껌이 전부 뭉쳤어!','panic'],['r','복도만 한 왕껌이 굴러온다! 화살표를 따라 1층 정문까지 달려!','point']],
 outro:[['r','살았다! 왕껌은 문에 끼어서 못 나와. 헤헤.','cheer'],['r','뛰었더니 배고프다. 킁킁, 급식실에서 맛있는 냄새가…','talk']],
 path(){if(this.P)return this.P;const p=[];const c=(l,y)=>l.forEach(([x,z])=>p.push([x,z,y]));RUN.forEach((l,i)=>{c(l,FC(2-i));if(i<2)p.push(...downStair(i,2-i));});
  const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2]));this.L=L;this.len=L[L.length-1];return this.P=p;},
 at(s,o){const P=this.path(),L=this.L;s=clamp(s,0,this.len-.01);let i=1;while(L[i]<s)i++;const t=(s-L[i-1])/(L[i]-L[i-1]);return o.set(lerp(P[i-1][0],P[i][0],t),lerp(P[i-1][2],P[i][2],t),lerp(P[i-1][1],P[i][1],t));},
 start(){const a=this.at(4,new V3()),b=this.at(8,new V3());return {x:a.x,y:FC(2),z:a.z,yaw:Math.atan2(a.x-b.x,a.z-b.z)};},
 build(S,K,M){const r=K.r,a=new V3(),b=new V3(),n=[];M.sp=4;M.hits=0;M.slowC=0;const W=S.world;
  const flat=s=>{this.at(s,a);this.at(s+.6,b);return Math.abs(a.y-b.y)<.01&&!W.stair(a.x,a.z);};let side=1;
  for(let s=13;s<this.len-6;s+=6.6){if(!flat(s)||!flat(s+2)||!flat(s-3))continue;this.at(s,a);this.at(s+.6,b);const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;side=-side;const k=r.pick(['shelfS','locker','desk','deskN','vend','table','sofa','water','ballcart','copier']);const m=Models.m[k];let w=1.05;const x=a.x+nx*w*side,z=a.z+nz*w*side;K.y0=a.y;K.free(k,x,z,{y:a.y,ry:Math.atan2(-nx*side,-nz*side),gap:.35});
   for(let j=0;j<5;j++){this.at(s+j*.8-1.4,b);K.free(r.pick(T_.food),b.x-nx*side*.75,b.z-nz*side*.75,{y:b.y,sc:1.5});}
   this.at(s+3.3,b);for(let j=0;j<3;j++)K.free(r.pick(['chair','bin','bucket','cone','bag','box','fan','plant']),b.x+r.r(-1,1),b.z+r.r(-1,1),{y:b.y});}
  // 다른 길 막기: 올라가는 계단과 지나친 계단
  const block=(i,f)=>{const q=STAIRS[i];for(const v of[.8])for(const u of[.13,.38,.62,.87]){const p=bil(q,u,v);S.add('mat',p[0],FC(f)+.02,-p[1],Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]),1,{fixed:true,rx:Math.PI/2*.96});}};
  const up=(i,f)=>{const q=STAIRS[i],fl=i===0||i===2;for(const u of fl?[.62,.87]:[.13,.38]){const p=bil(q,u,.84);S.add('locker',p[0],FC(f),-p[1],Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]),1,{fixed:true});}};
  up(0,2);up(1,1);
  // 아치와 화살표
  const g=M.extra=new THREE.Group();this.ar=[];const sh=new THREE.Shape();sh.moveTo(0,.5);sh.lineTo(.55,-.15);sh.lineTo(.22,-.15);sh.lineTo(0,.1);sh.lineTo(-.22,-.15);sh.lineTo(-.55,-.15);const ge=paint(new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false}).rotateX(-Math.PI/2),'#ffd23f',3);for(let i=0;i<5;i++){const m=new THREE.Mesh(ge,G.faceMat);g.add(m);this.ar.push(m);}
  const gate=new THREE.Mesh(paint(new THREE.TorusGeometry(1.7,.16,10,40),'#ffd23f',3),G.faceMat);this.at(this.len-1,a);this.at(this.len-3,b);gate.position.copy(a);gate.position.y+=1.1;gate.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);g.add(gate);Gfx.scene.add(g);
  const y=(s,sd)=>{this.at(s,a);this.at(s+.5,b);const l=Math.hypot(b.x-a.x,b.z-a.z);K.free('yeot',a.x-(b.z-a.z)/l*sd,a.z+(b.x-a.x)/l*sd,{y:a.y,sc:.35,size:.2,tag:'yeot'});};y(47,1.15);y(this.len*.6,-1.1);y(this.len-22,1.2);
  const c=M.king=new Ball(S,0,0,0,2.5,{});c.look={king:true,skin:{c:'#ff86bd',d:'#c42a78',wb:1.4}};c.step=()=>{};c.sc=-5;S.balls.push(c);this.at(0,a);c.p.set(a.x,a.y+1.25,a.z);},
 yawTo(M){const b=M.sim.player;this.at(M.sp+3.2,_k);return Math.atan2(b.p.x-_k.x,b.p.z-_k.z);},
 prog(M){return M.sp>=this.len-2?1:M.sp/this.len*.99;},gradeFn(M){return M.reached?clamp(1+M.hits+(M.el>75?1:0)+(M.el>92?1:0),1,5):M.sp/this.len>.7?6:M.sp/this.len>.45?7:8;},
 guide:false,hudTick(M){$('goalTxt').textContent=`정문까지 ${Math.max(0,Math.round(this.len-2-M.sp))}m, 기회 ${3-M.hits}번`;},
 tick(dt,M,S){const b=S.player,c=M.king;b.spd=1.5;
  let bs=1e9,s0=M.sp;for(let s=M.sp-1.5;s<M.sp+5;s+=.25){this.at(s,_k);const d=Math.hypot(_k.x-b.p.x,(_k.y+b.R-b.p.y)*1.5,_k.z-b.p.z);if(d<bs){bs=d;s0=s;}}M.sp=Math.max(M.sp-.05,s0);
  const gap=M.sp-c.sc;let v=M.el<1?0:4.7+Math.min(M.el,60)*.01;if(gap>11)v*=1.5;else if(gap<5)v*=.76;if(M.slowC>0){M.slowC-=dt;v*=.25;}c.sc+=v*dt;const o=_k.copy(c.p);this.at(c.sc,c.p);c.p.y+=c.R;c.v.subVectors(c.p,o).divideScalar(dt);const hs=Math.hypot(c.v.x,c.v.z);if(hs>.1){_a.set(c.v.z/hs,0,-c.v.x/hs);_q.setFromAxisAngle(_a,hs*dt/c.R);c.q.premultiply(_q);c.fwd.set(c.v.x/hs,0,c.v.z/hs);c.view&&(c.view.lookFwd=true);}
  $('danger').style.opacity=clamp((8-gap)/7)*(.6+.4*Math.sin(M.time*9));if(gap<9){M.shake=Math.max(M.shake,.16);this.rm=(this.rm||0)-dt;if(this.rm<0){this.rm=.34;Snd.play('boom',.3);}}
  if(gap<c.R+b.R*.5&&M.slowC<=0){M.hits++;Snd.play('attack');M.shake=1.2;M.slow=.3;b.lose(Math.min(6,b.stuck.length),_k.set(0,0,0));this.at(M.sp+3,_k);const d=Math.hypot(_k.x-b.p.x,_k.z-b.p.z)||1;b.v.set((_k.x-b.p.x)/d*9,3.4,(_k.z-b.p.z)/d*9);b.ground=false;b.dash=1;b.air=.2;c.sc=M.sp-9;M.slowC=1.6;M.view.rab.play('panic',1.4);UI.toast(M.hits<3?`덥석! 남은 기회 ${3-M.hits}번`:'꿀꺽…','hot');if(M.hits>=3){M.finish(false);}}
  else if(gap<6&&!M.said.near){M.said.near=1;UI.say('바로 뒤야! 꾹 눌렀다 떼면 확 튀어 나가!','panic');}},
 draw(dt,t,M){const y=M.sim.player.p.y;M.envs.forEach((e,i)=>{e.g.visible=y>e.c-2.4&&y<e.c+4.6;});const cur=M.envs.find(e=>y-M.sim.player.R>e.c-.9)||M.envs[2];if(cur!==this.le){this.le=cur;useLight(cur);}if(U.lmT.value!==cur.tex)useLight(cur);
  this.ar.forEach((m,i)=>{const s=(Math.floor(M.sp/4)+i+1)*4;m.visible=s<this.len-2&&s>M.sp+1.4;this.at(s,_k);m.position.copy(_k);m.position.y+=.12+Math.abs(Math.sin(t*4-i))*.12;const p=m.position.clone();this.at(s+.4,_k);m.rotation.y=Math.atan2(-(_k.x-p.x),-(_k.z-p.z));m.rotation.order='YXZ';m.scale.setScalar(.9);});},
 bot(M,b){this.at(M.sp+1.9,_k);const d=Math.hypot(_k.x-b.p.x,_k.z-b.p.z)||1;let x=(_k.x-b.p.x)/d,z=(_k.z-b.p.z)/d;for(const it of M.sim.grid.near(b.p.x+x*1.2,b.p.z+z*1.2,1.2,[])){if(it.st===0&&!b.canPick(it)&&Math.abs(it.c.y-b.p.y)<1.5){const ex=b.p.x-it.c.x,ez=b.p.z-it.c.z,e=Math.hypot(ex,ez)||1;if(e<1.9){x+=ex/e*.8;z+=ez/e*.8;}}}const q=Math.hypot(x,z)||1;return {x:x/q,z:z/q,b:!M.sim.world.stair(b.p.x,b.p.z)&&!M.sim.world.stair(_k.x,_k.z)&&(M.el%2.4)>1.9};}
});
/* ═════ 5판: 급식실 습격 ═════ */
STAGES.push({id:'s5',name:'급식실 습격',where:'1층 로비와 급식실',env:['f1'],D:1.0,goal:1,need:150,goalText:'먹을 것 150개',time:220,music:'lunch',cell:1.5,seed:53,maxStuck:240,cap:2.7,hue:28,
 key:{c:[.52,.46,.52],d:[.35,.8,.45]},amb:[.74,.67,.66],add:[.035,.035,.08],fog:['#0f1434','#3a3568',.007],
 failText:'배가 덜 찼다! 식탁을 통째로 붙이면 음식이 우르르 떨어진다.',
 intro:[['r','여기가 바로 급식실! 떡도 식후경이지.','cheer'],['r','식탁마다 음식이 가득해. 내려찍기를 하면 위에 있던 게 우르르 떨어져!','point']],
 outro:[['r','꺼억. 이제 문밖으로 나가도 되겠다. 우리, 문보다 커졌거든!','cheer']],
 say:[[1.4,'의자째로 붙이자. 앉아서 먹으면 되잖아.'],[1.8,'식탁이 붙는다! 뷔페가 됐어!'],[2.3,'냉장고도 되겠다. 문 닫아, 전기세 나가.']],
 guide(M,b){const i=M.near(i=>DEF[i.k][2]==='food');if(i&&Math.hypot(i.c.x-b.p.x,i.c.z-b.p.z)<b.R*7)return null;if(Math.hypot(b.p.x-GYM[0],b.p.z-GYM[1])>18.5)return {x:.7,z:-5.3,t:'급식실 입구'};return i?{x:i.c.x,z:i.c.z,t:'먹을 것'}:null;},
 prog(M){return M.foods/this.need;},hudTick(M){$('goalTxt').textContent=`먹을 것 ${M.foods} / ${this.need}`;},
 start(){return {x:-17,z:2.5,yaw:-Math.PI*.42};},
 build(S,K){const r=K.r;K.y0=FC(0);const F=T_.food;
  const cw=()=>{for(;;){const x=r.r(-38,38),z=r.r(-8,13);if(S.world.wall(x,z,FC(0)+.3)>1&&Math.hypot(x-GYM[0],z-GYM[1])>20)return [x,z];}};
  // 급식실 식탁 줄
  const A=-Math.PI/4;for(let i=-3;i<=2;i++)for(let j=-3;j<=2;j++){const u=i*3.1,v=j*2.35,x=11.5+u*Math.cos(A)+v*Math.sin(A),z=-15.5-u*Math.sin(A)+v*Math.cos(A);if(S.world.wall(x,z,FC(0)+.3)<1.6)continue;const t=K.free('ctable',x,z,{ry:A,gap:.5});if(!t)continue;for(const s of[-1,1])for(const e of[-.72,0,.72]){const cx=x+e*Math.cos(A)+s*.62*Math.sin(A),cz=z-e*Math.sin(A)+s*.62*Math.cos(A);K.put('chairR',cx,cz,{ry:A+(s>0?Math.PI:0)});K.on('tray',t,e,s*.18,{ry:A+(s>0?0:Math.PI),sc:.8});if(r.n()<.75)K.on(r.pick(F),t,e+.2,s*.1);}}
  const caf=()=>{for(;;){const a=r.r(0,TAU),d=Math.sqrt(r.n())*17,x=GYM[0]+Math.cos(a)*d,z=GYM[1]+Math.sin(a)*d;if(S.world.wall(x,z,FC(0)+.3)>.5)return [x,z];}};
  const kit=()=>{for(;;){const x=r.r(15,32),z=r.r(-33,-19);if(S.world.wall(x,z,FC(0)+.3)>.4&&(x-GYM[0])-(z-GYM[1])*1>8)return [x,z];}};
  K.scatter(['fridge','fridge','ricec','pot','pot','kimchi','table','pot','ricec','kimchi'],26,kit);K.scatter(['ladle','spoon','chop','cup','egg','kimbap','songp','dumpling'],50,kit,{sc:1.5});
  K.scatter(F,150,caf,{sc:1.4});K.scatter(['bin','pot','ladle','chairR','kimchi','vend','water'],26,caf);
  for(let i=0;i<9;i++){const p=caf();K.free(r.pick(['ramen','kimbap','onigiri','macaron','gyul','songp','bread','tteokb','milk2']),...p,{sc:6});}
  // 로비
  K.scatter(F,90,cw,{sc:1.5});K.scatter(['sofa','bench','plant','vend','piano','easel','statue','wboard','gong','locker','table','shelfS','speaker','drum'],34,cw,{gap:1});K.scatter(['bin','box','umb','fan','bag','bag2','teddy','cone','globe','stack','chair','guitar','cushion','bust'],60,cw);K.scatter(T_.book,40,cw);
  for(let i=0;i<4;i++)K.spiral(F,...cw(),1.6,16,{sc:1.4});K.heart(['macaron','songp'],-20,5.5,1.5,24,{sc:1.6});
  K.yeot(-49.2,14.4,{sc:.5,size:.3});K.yeot(29.5,-29,{sc:.5,size:.3});K.yeot(39.5,3,{sc:.5,size:.3});
  for(let i=0;i<9;i++)K.mover('gumling',...(i%2?cw():caf()),new Walker({spd:.7,range:5,mode:'chase',see:4}),{sc:3.4});for(let i=0;i<8;i++)K.mover('chick',...caf(),new Walker({spd:.45,range:4,see:7}),{sc:3});for(let i=0;i<5;i++)K.mover(r.pick(['cat','cat2']),...cw(),new Walker({spd:.8,range:6}),{sc:1.3});for(let i=0;i<4;i++)K.mover('robovac',...caf(),new Walker({spd:.5,range:7,hop:0}),{sc:2.2});for(let i=0;i<3;i++)K.mover('skel',...cw(),new Walker({spd:.7,range:5,hop:.1}));}
});
/* ═════ 6판: 운동장 ═════ */
const townPut=(K,o={})=>{const r=K.r;PLAN.b.forEach(([x,y,a],i)=>{const z=-y;if(Math.hypot(x,z)>(o.max||240))return;const w=Math.sqrt(a);let k,s;if(a>620){k=['apt','apt2','apt3'][i%3];}else if(a>300)k=['shop','cvs','church','villa3'][i%4];else k=['villa','villa2','villa4','shop'][i%4];const m=Models.m[k];s=clamp(w/Math.sqrt(4*m.h[0]*m.h[2]),.7,1.5);K.put(k,x,z,{sc:s,ry:r.pick([0,.3,-.4,1.57])});});};
STAGES.push({id:'s6',name:'한밤의 운동회',where:'운동장과 주차장',env:['out','bld'],D:1.9,goal:14,time:210,grow:.62,music:'yard',cell:6,seed:67,maxStuck:240,outdoor:true,bound:[-2,14,104],cap:20,far:420,hue:150,shR:R=>Math.max(R*11,26),
 key:{c:[1.15,1.1,1.45],d:[.45,.62,.5]},amb:[1.0,.92,.95],add:[.07,.085,.19],fog:['#141c50','#4a4f9a',.0035],sky:['#0b1445','#2b3b8c','#c77a9a'],
 intro:[['r','밖이다! 달빛이 희미해. 달이 텅 비어서 그래.','point'],['r','운동회 천막이랑 자동차가 잔뜩 있어. 전부 네 옷이야!','cheer']],
 outro:[['r','이제 학교보다 조금 작은 떡이 됐다. 그럼… 다음에 뭘 붙일지 알겠지?','point']],
 say:[[2.6,'골대도 붙겠는데? 골!'],[3.6,'자동차다! 부릉부릉 찰싹!'],[5.5,'나무를 뽑아 붙이자. 나중에 다시 심어 줄게.'],[7.5,'버스랑 UFO까지 노려보자!']],
 start(){return {x:9,z:48,yaw:0};},
 build(S,K){const r=K.r;K.y0=0;const W=S.world,H=(x,z)=>W.gy(x,z,0),fl=()=>[r.r(-25,44),r.r(29,67)],inS=p=>{let c=false;const q=PLAN.site;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if(a[1]>-p[1]!==b[1]>-p[1]&&p[0]<(b[0]-a[0])*(-p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;},an=()=>{for(;;){const p=[r.r(-76,76),r.r(-48,84)];if(W.wall(p[0],p[1],1)>2.5&&inS(p))return p;}},lot=()=>[r.r(-70,-24),r.r(-26,22)];
  townPut(K,{max:215});
  for(const [x,y,h0,s] of PLAN.trees){const z=-y;if(W.wall(x,z,1)<1.5)continue;K.free(r.pick(['tree','tree','tree2','tree3','pine']),x,z,{sc:clamp(s||1,.7,1.5),gap:.4});}
  const q=PLAN.site;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),fw=Models.m.fence.h[0]*2,n=Math.max(1,Math.round(L/fw));for(let j=0;j<n;j++){const t=(j+.5)/n,x=lerp(a[0],b[0],t),z=-lerp(a[1],b[1],t);if(L>6&&r.n()<.06)continue;K.put('fence',x,z,{ry:Math.atan2(b[1]-a[1],b[0]-a[0])});}}
  for(const [x,z] of Main.envs[0].head.lamps)K.free('slamp',x,z,{});
  // 운동장
  K.put('goal',-25,48,{ry:Math.PI/2,sc:1.4});K.put('goal',44,48,{ry:-Math.PI/2,sc:1.4});for(let i=0;i<7;i++){K.free('tent',-20+i*10,71,{ry:0});K.free('table',-20+i*10,71,{gap:.3});if(i<6)K.free('tent',-17+i*10,29.6,{ry:Math.PI});}
  for(let i=0;i<30;i++){const a=i/30*TAU;K.free(i%2?'cone':'hurdle',9.5+Math.cos(a)*27,48+Math.sin(a)*13.5,{ry:-a});}K.text('합격',['cone','bucket','bball','vball','soccer','box'],10,48,13,0,{res:16,sc:1.3});
  K.scatter(['bball','soccer','vball','box','bag','bag2','bag3','cone','umb','bin','bucket','teddy','chair','fireext','trashcan'],150,fl,{sc:1.15});K.scatter(['bench','ballcart','vault','speaker','drum','hoop','gong','bike','mat','easel'],36,fl);
  for(let i=0;i<4;i++)K.free('flagp',-12+i*7,25.3,{});
  // 주차장
  for(let i=0;i<9;i++)for(let j=0;j<3;j++)if(r.n()<.85)K.free(r.pick(['car','car2','taxi','van','suv','police','car','car2']),-66+i*5,-20+j*13,{ry:(j%2?Math.PI:0)+r.r(-.06,.06),gap:.6});K.free('bus',-68,14,{ry:0});K.free('truck',-30,17,{ry:.4});K.free('bus',58,30,{ry:.8});
  K.scatter(['bike','bike','cone','trashcan','bin','box','bench','kimchi','tlight'],60,lot);K.scatter(['flower','flower','flower','bush','bush','bench','trashcan','cone','bike','bball','box','umb'],260,an,{sc:1.2});K.scatter(['statue','gazebo','slide','kiosk','busstop','bush','tlight','tent'],24,an);K.scatter(['car','car2','van','suv','taxi'],12,an);
  for(let i=0;i<30;i++)K.free(r.pick(['car','car2','taxi','van','suv','police','truck','bus']),...(()=>{const a=r.r(0,TAU);return [-2+Math.cos(a)*r.r(86,102),14+Math.sin(a)*r.r(86,102)];})(),{});
  K.free('kiosk',0,24,{ry:Math.PI});K.free('kiosk',30,24.5,{ry:Math.PI});
  K.yeot(-50.5,54.5,{sc:1,size:.8});K.yeot(56,-24,{sc:1,size:.8});K.yeot(-68,-36,{sc:1,size:.8});
  for(let i=0;i<26;i++)K.mover('pigeon',...(i%2?fl():an()),new Walker({spd:.9,range:7,see:7,fly:7}),{sc:2.2});for(let i=0;i<8;i++)K.mover(r.pick(['cat','cat2']),...an(),new Walker({spd:1.3,range:9}),{sc:2.2});for(let i=0;i<9;i++)K.mover('gumling',...(i%2?fl():an()),new Walker({spd:1.2,range:9,mode:'chase',see:4}),{sc:6});for(let i=0;i<7;i++)K.mover('eraserman',...fl(),new Walker({spd:.9,range:9}),{sc:4});
  const loop=[[-10,24],[-20,26],[-56,26],[-73,10],[-72,-24],[-46,-32],[-52,-44],[-20,-46],[20,-44],[60,-40],[66,-10],[60,24],[30,25.5]].filter(p=>W.wall(p[0],p[1],1)>2);for(let i=0;i<4;i++)K.mover(['taxi','police','bus','car'][i],...loop[0],new Driver(loop,5.5,{s:i*62}));
  const u=[];for(let i=0;i<10;i++){const a=i/10*TAU;u.push([10+Math.cos(a)*22,48+Math.sin(a)*12]);}K.mover('ufo',...u[0],new Driver(u,6,{y:4,bob:.6}));}
});
/* ═════ 7판: 학교째로 붙어라 ═════ */
const SCH=['급식실 한 입','복도 한 토막','교실 한 조각','도서관 한 모퉁이','과학실 한 칸','교무실 한 켠'],SCQ=['학교 속이 무지개떡이었어?!','수업은 떡 속에서 계속된다','지각할 일이 없어졌다','벽돌 맛이 난다','칠판까지 같이 왔다'];
function schoolParts(){const e=envCache.bld,C={};if(Models.sch)return Models.sch;for(const [tr,nv,ni,off,sc,kind,cell] of e.head.chunks)(C[cell]??=[]).push([nv,ni,off,sc]);const out=[],T=[0,32,32,0,0,0,96,32,96];for(const c in C){let NV=0,NI=0;for(const l of C[c]){NV+=l[0];NI+=l[1];}const P=new Float32Array(NV*3),N=new Int8Array(NV*3),A=new Uint8Array(NV*4),I=new Uint16Array(NI),Uu=new Uint16Array(NV*2);let v=0,ii=0;const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  for(const [nv,ni,off,sc] of C[c]){const q=new Int16Array(e.buf,e.mb+off,nv*4),n=new Int8Array(e.buf,e.mb+off+nv*8,nv*4),a=new Uint8Array(e.buf,e.mb+off+nv*12,nv*4),ix=new Uint32Array(e.buf,e.mb+off+nv*16,ni);for(let i=0;i<nv;i++){for(let k=0;k<3;k++){const x=q[i*4+k]*sc;P[(v+i)*3+k]=x;mn[k]=Math.min(mn[k],x);mx[k]=Math.max(mx[k],x);N[(v+i)*3+k]=n[i*4+k];A[(v+i)*4+k]=a[i*4+k];}A[(v+i)*4+3]=T[a[i*4+3]]||0;Uu[(v+i)*2]=5.5/8*65535;Uu[(v+i)*2+1]=6.5/8*65535;}for(let i=0;i<ni;i++)I[ii+i]=ix[i]+v;v+=nv;ii+=ni;}
  const o=[(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2];for(let i=0;i<NV;i++)for(let k=0;k<3;k++)P[i*3+k]-=o[k];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('acol',new THREE.BufferAttribute(A,4,true));g.setAttribute('auv',new THREE.BufferAttribute(Uu,2,true));g.setIndex(new THREE.BufferAttribute(I,1));
  const w=mx[0]-mn[0],h=mx[1]-mn[1],l=mx[2]-mn[2],k='sch'+c,mxx=Math.max(w,h,l),md=w+h+l-mxx-Math.min(w,h,l),b=[-w/2,0,-l/2,w/2,h,l/2];Models.m[k]={g,mn:b.slice(0,3),mx:b.slice(3),c:[0,h/2,0],h:[w/2,h/2,l/2],vol:w*h*l*.75,top:h,cols:[b],r:Math.hypot(w,h,l)/2,size:Math.cbrt(w*h*l)*.6+mxx*.28+md*.12};DEF[k]=[SCH[c%SCH.length],SCQ[c%SCQ.length],'build'];out.push({k,x:o[0],y:o[1],z:o[2],l:c%3});}return Models.sch=out;}
STAGES.push({id:'s7',name:'학교째로 붙어라',where:'학교와 온 동네',env:['out'],pre:['bld'],nowall:true,D:9,goal:110,time:210,music:'city',cell:26,seed:71,maxStuck:230,outdoor:true,bound:[0,0,300],cap:150,far:1400,hue:262,camD:5.6,grow:1.5,shR:R=>Math.max(R*9,60),
 key:{c:[1.45,1.05,1.05],d:[-.55,.5,.45]},amb:[.5,.44,.56],add:[.08,.07,.17],fog:['#4a3f8a','#d98a8f',.0009],sky:['#1b2a7a','#7a6ad0','#ffb08a'],flat:true,tint:[1.05,.97,.95],
 intro:[['r','저기 봐, 하늘이 밝아진다. 해가 뜨면 달이 져 버려!','panic'],['r','시간이 없어. 학교째로! 동네째로! 전부 붙이는 거야!','cheer']],
 outro:[['r','크다! 이제 달만큼 크다! 남은 건 하나, 달까지 날아가는 것!','cheer']],
 say:[[11,'학교가 조각조각 떨어진다. 어? 속이 무지개떡이야!'],[18,'빌라째로 이사 갑니다. 꽉 잡으세요!'],[30,'아파트다! 101동부터 차례대로 줄 서!'],[48,'대관람차랑 황금 빌딩도 붙여!'],[62,'구름까지 손이 닿아! 다음은 산이야!']],
 start(){return {x:9,z:50,yaw:0};},
 build(S,K,M){const r=K.r;K.y0=0;const parts=schoolParts();for(const p of parts)S.add(p.k,p.x,p.y,p.z,0,1,{});
  townPut(K);const an=(a=0,b=200)=>()=>{const t=r.r(0,TAU),d=Math.sqrt(r.r(a*a,b*b));return [Math.cos(t)*d,Math.sin(t)*d];};
  for(const [x,y,h0,s] of PLAN.trees)K.free(r.pick(['tree','tree2','tree3','pine']),x,-y,{sc:clamp(s||1,.8,1.5)*1.15,gap:.3});K.scatter(['tree','tree2','tree3','pine'],190,an(60,200),{sc:1.3,gap:.4});K.scatter(['car','car2','taxi','van','suv','police','bus','truck'],150,an(0,200),{sc:1.35,gap:.5});K.scatter(['tent','kiosk','goal','busstop','gazebo','slide','slamp','tlight','bush'],110,an(0,150),{sc:1.4,gap:.5});K.scatter(['villa','villa2','villa3','villa4','cvs','shop'],36,an(85,200),{gap:.6});K.scatter(['apt','apt2','apt3','church'],16,an(115,200),{gap:.6});
  const big=(k,x,z,s,o={})=>K.put(k,x,z,{sc:s,...o});big('gold',150,-110,1);big('gold',-160,90,.8);big('dome',-140,-110,1);big('wheelF',120,130,1);big('wheelF',-90,150,.8);big('crane',90,-150,1);big('crane',-60,-160,1);big('crane',175,30,1);big('ship',-20,178,1,{ry:1.57});big('church',-120,20,1.4);
  // 동네를 둘러싼 산과 탑
  for(let i=0;i<17;i++){const a=i/17*TAU+.1,d=258+(i*37%50);K.put(i%3===1?'mount2':'mount',Math.cos(a)*d,Math.sin(a)*d,{sc:.8+(i*7%5)*.11,ry:i});}for(let i=0;i<5;i++){const a=i/5*TAU+.6;K.put('towerN',Math.cos(a)*222,Math.sin(a)*222,{sc:.75});}
  K.scatter(['villa','villa2','villa3','villa4','cvs','shop','church'],46,an(205,250),{gap:.6});K.scatter(['tree','tree2','tree3','pine'],110,an(200,290),{sc:1.6,gap:.4});
  for(let i=0;i<16;i++){const [x,z]=an(30,190)();S.add('cloud',x,r.r(34,60),z,r.r(0,6),r.r(.7,1.3)*1,{});}
  const lp=(R,n=16)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return [Math.cos(a)*R,Math.sin(a)*R];});for(let i=0;i<10;i++)K.mover(r.pick(['bus','truck','taxi','police','van']),0,0,new Driver(lp(80+i*11),14+i,{s:i*77}),{sc:1.5});for(let i=0;i<3;i++)K.mover('train',0,0,new Driver(lp(185,24),32,{s:i*385}),{sc:.9});for(let i=0;i<4;i++)K.mover('plane',0,0,new Driver(lp(70+i*30),34,{s:i*130,y:26+i*13,bob:2}),{});for(let i=0;i<3;i++)K.mover('ufo',0,0,new Driver(lp(40+i*45,9),20,{s:i*90,y:12+i*8,bob:2}),{sc:2});for(let i=0;i<14;i++)K.mover('pigeon',...an(0,150)(),new Walker({spd:2,range:30,see:4,fly:5}),{sc:14});
  K.put('yeot',9,-3,{y:22.4,sc:5,size:5,tag:'yeot'});K.yeot(-178,-60,{sc:5,size:5});K.yeot(150,-148,{sc:5,size:5});},
 tick(dt,M){const k=clamp(M.el/this.time);U.keyC.value.setRGB(lerp(.8,1.6,k),lerp(.66,1.1,k),lerp(.95,.8,k));U.night.value=lerp(1,.35,k);const s=M.sky.material.uniforms;s.stars.value=1-k;s.mid.value.setRGB(lerp(.2,.45,k),lerp(.15,.4,k),lerp(.6,.8,k));U.fogD.value=.0011/Math.max(1,M.sim.player.R/14);}
});
/* ═════ 8판: 달까지 ═════ */
STAGES.push({id:'s8',H:2700,name:'달까지 찰떡',where:'하늘, 그리고 달',env:['out'],nowall:true,D:26,goal:1,goalText:'별을 모으며 달까지',time:400,music:'moon',cell:40,seed:83,maxStuck:200,outdoor:true,kind:'event',far:5000,hue:48,nofree:true,grow:.0,flat:true,shR:R=>90,
 key:{c:[1.3,1.0,1.05],d:[-.4,.7,.5]},amb:[.52,.46,.58],add:[.08,.07,.17],fog:['#4a3f8a','#d98a8f',.0011],sky:['#1b2a7a','#7a6ad0','#ffb08a'],
 intro:[['r','해가 뜨기 전에 달까지 날아가자! 별을 붙이면 더 높이, 더 빨리 갈 수 있어.','point'],['r','준비됐지? 단추를 마구 두드려서 납작하게 힘을 모아!','cheer']],
 start(){return {x:9,z:10,yaw:0};},
 build(S,K,M){const r=K.r,b=S.player;M.ph=0;M.pow=0;M.stars=0;M.tot=0;M.H=2700;M.mz=0;
  townPut(K);K.scatter(['tree','tree2','tree3','pine','bush'],140,()=>{const t=r.r(0,TAU),d=r.r(40,190);return [Math.cos(t)*d,Math.sin(t)*d];},{sc:1.6});
  // 별길: 나선으로 올라간다
  let ax=0,az=0;const at=(x,y,z,k,s,o={})=>S.add(k,x,y,z,r.r(0,TAU),s,{rx:o.rx||0,rz:o.rz||0});const sq=k=>Models.m[k].size;for(let y=140,i=0;y<this.H-240;y+=26,i++){const t=y/this.H,R=30+34*Math.sin(t*9);const a=t*24;ax=Math.cos(a)*R;az=Math.sin(a)*R;if(i%9<6){at(ax,y,az,'star',9/sq('star'),{rx:0});M.tot++;}if(i%4===1){const w=a+Math.PI+r.r(-.9,.9),q=r.r(12,70);at(Math.cos(w)*q,y,Math.sin(w)*q,t<.32?'cloud':t<.42?r.pick(['plane','ufo']):'rock',(t<.32?26:t<.42?20:r.r(20,34))/sq(t<.32?'cloud':t<.42?'plane':'rock'),{rx:r.r(0,1)});}if(i%13===6)at(ax*.2,y,az*.2,t<.3?'plane':'sat',18/sq(t<.3?'plane':'sat'));}
  for(let j=0;j<3;j++){const y=[620,1350,2080][j],a=j*2.2+1;S.add('yeot',Math.cos(a)*62,y,Math.sin(a)*62,0,9/Models.m.yeot.size*1,{tag:'yeot'});}
  const g=M.extra=new THREE.Group();const mm=this.mm=new THREE.ShaderMaterial({uniforms:{k:{value:0},l:{value:new V3(-.5,.2,.85).normalize()}},vertexShader:'varying vec3 n,p;void main(){n=normalize(mat3(modelMatrix)*normal);p=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n,p;uniform float k;uniform vec3 l;float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}void main(){float c=0.;for(int i=0;i<14;i++){float f=float(i);vec3 d=normalize(vec3(h(vec3(f,1.,2.)),h(vec3(f,3.,4.)),h(vec3(f,5.,6.)))*2.-1.);float r=.12+.22*h(vec3(f,9.,1.));float a=acos(clamp(dot(p,d),-1.,1.));c=max(c,smoothstep(r,r*.82,a)*(.5+.5*h(vec3(f,2.,8.))));}float w=max(dot(n,l),0.)*.6+.5;vec3 dark=mix(vec3(.10,.11,.26),vec3(.06,.07,.18),c)*w;vec3 lit=mix(vec3(.98,.88,.62),vec3(.60,.50,.32),c)*(.55+.6*w);gl_FragColor=vec4(mix(dark,lit,k),1.);}'});
  const mo=new THREE.Mesh(new THREE.SphereGeometry(170,64,40),mm);mo.position.set(0,this.H+150,0);mo.frustumCulled=false;g.add(mo);this.mo=mo;Gfx.scene.add(g);M.sky.material.uniforms.moonS.value=.0001;
  // 땅에서는 눌러서 힘 모으기, 뜬 다음에는 직접 난다
  const st=this,old=b.step.bind(b);b.step=dt=>{if(M.ph===0){b.in.x=b.in.z=0;const p=b.in.b;b.in.b=false;old(dt);b.in.b=p;b.v.x=b.v.z=0;b.sq=-.36*M.pow+Math.sin(M.time*40)*.02*M.pow;return;}
    if(M.ph>=2)return;const sp=M.vy=damp(M.vy,Math.min(74,52+M.stars*.45),.8,dt);const I=b.in,ac=150;b.v.x+=I.x*ac*dt;b.v.z+=I.z*ac*dt;const k=Math.exp(-2.4*dt);b.v.x*=k;b.v.z*=k;b.v.y=sp;if(M.hitT>0){M.hitT-=dt;b.v.y*=.35;}if(M.boost>0){M.boost-=dt;b.v.y*=1.7;}const bo=I.b&&!M.wb;M.wb=I.b;if(bo&&!(M.bcd>0)){M.bcd=2.2;M.boost=.55;Snd.play('whoosh');b.sqv=6;}M.bcd-=dt;b.p.addScaledVector(b.v,dt);const r0=Math.hypot(b.p.x,b.p.z);if(r0>78){b.p.x*=78/r0;b.p.z*=78/r0;}b.ground=false;b.R=damp(b.R,b.Rt,4,dt);b.sq=damp(b.sq,.1,3,dt);const h=Math.hypot(b.v.x,b.v.z);_a.set(1,0,0);_q.setFromAxisAngle(_a,-dt*1.1);b.q.premultiply(_q).normalize();
    for(const it of S.grid.near(b.p.x,b.p.z,b.R+16,S.tmp)){if(it.st!==0)continue;const d=it.c.distanceTo(b.p),q=it.k==='star'||it.tag==='yeot'?13:it.r*.62;if(d>b.R+q)continue;if(it.k==='rock'){it.st=ST.GONE;S.grid.del(it);S.ev('gone',b,it);M.iv.stat.setVisibleAt(it.si,false);M.hitT=.7;b.sqv=-9;M.shake=1;Snd.play('bump');Particles.burst(it.c,26,b.R*.7,[[1,.8,.9],[.7,.6,.8]],0,.4,.8);b.lose(2,_k.set(0,-1,0));UI.toast('쿵! 운석이다');M.view.face.type='ow';M.view.face.mood=1;continue;}if(it.k==='star')M.stars++;b.stick(it);b.vol=4/3*Math.PI*b.Rt**3;b.Rt=Math.min(22,b.Rt+(it.k==='star'?.075:.03));}};
  M.vy=0;M.camFn=(dt,t,c)=>st.cam(dt,t,c,M);},
 prog(M){return M.ph>=3?1:clamp(M.sim.player.p.y/this.H)*.99;},gradeFn(M){const q=M.stars/M.tot;return q>.7?1:q>.5?2:q>.3?3:q>.12?4:5;},
 // 위를 올려다보는 화면: 오른쪽은 +x, 화면 위쪽은 +z
 steer(b,ax,az){b.in.x=ax;b.in.z=az;},
 guide:false,hudTick(M){$('goalTxt').textContent=M.ph===0?'단추를 마구 두드려!':`별 ${M.stars}개`;$('clock').hidden=true;$('dnow').textContent=M.ph===0?`힘 ${Math.round(M.pow*100)}%`:`${Math.max(0,Math.round((this.H-M.sim.player.p.y)*142))}km`;},
 tick(dt,M,S){const b=S.player,s=M.sky.material.uniforms;if(M.ph===0){M.left=400;M.pow=Math.max(0,M.pow-dt*.09);const p=b.in.b;if(p&&!M.wb){M.pow=Math.min(1,M.pow+.095);Snd.play('stick',M.pow*10|0,.4);b.sqv-=3;M.shake=Math.max(M.shake,M.pow*.4);Particles.burst({x:b.p.x,y:b.p.y-b.R*.8,z:b.p.z},4,b.R*.5,[1.2,1.1,1],0,.3,.6);}M.wb=p;if(M.pow>=1){M.ph=1;M.vy=120;b.p.y+=2;Snd.play('boom',1);Snd.play('go');M.shake=1.6;Gfx.fx.flash=.8;UI.big('발사!','hot');Particles.burst({x:b.p.x,y:b.p.y-b.R,z:b.p.z},60,b.R*1.1,[[1.3,1.2,1.1],[1.4,.9,.7]],0,.3,1.6);S.maxStuck=200;setTimeout(()=>UI.say('노란 별을 따라가! 단추를 누르면 쭉 치고 나가.','point'),1300);}}
  else{const k=clamp(b.p.y/900);U.fogD.value=.0011*(1-k)**2;s.stars.value=.2+2*k;s.top.value.setRGB(lerp(.011,.004,k),lerp(.023,.005,k),lerp(.19,.03,k));s.mid.value.setRGB(lerp(.19,.012,k),lerp(.14,.012,k),lerp(.63,.07,k));s.hor.value.setRGB(lerp(1,.03,k),lerp(.43,.02,k),lerp(.25,.12,k));
   if(M.ph===1){if(Math.random()<dt*24)Particles.add({x:b.p.x+(Math.random()-.5)*b.R,y:b.p.y-b.R*1.1,z:b.p.z+(Math.random()-.5)*b.R},{x:0,y:-b.R*2,z:0},b.R*.45,.8,pick_(CONF),1);if(b.p.y>1200&&!M.said.h){M.said.h=1;UI.say('운석은 피해! 떡에 콕콕 박히면 아파.','panic');}if(b.p.y>this.H-20-b.R){M.ph=2;M.mz=0;Snd.play('goal');Gfx.fx.flash=1.6;b.view.root.visible=false;M.shake=1.2;UI.big('찰~싹!','hot');}}
   if(M.ph===2){M.mz+=dt;this.mm.uniforms.k.value=ease(clamp((M.mz-1)/3.2));if(M.mz>1&&!M.said.m){M.said.m=1;Snd.play('star');}if(Math.random()<dt*30){const a=Math.random()*TAU,q=Math.random()*200;Particles.add({x:Math.cos(a)*q,y:this.H+Math.random()*120,z:190},{x:0,y:-14,z:10},14,2.4,pick_(CONF),1,0,1);}if(M.mz>5.6)M.ph=3;}}},
 cam(dt,t,c,M){const b=M.sim.player,R=b.R,s=M.shake*R*.14*Save.d.opt.shake;M.shake=Math.max(0,M.shake-dt*2.4);const sh=()=>(Math.random()-.5)*s;const pt=innerWidth<innerHeight;
  if(M.state==='intro'||M.state==='done'&&M.ph<2||M.ph===0){c.up.set(0,1,0);const a=t*.1+.6;c.position.set(b.p.x+Math.sin(a)*R*6+sh(),b.p.y+R*1.6+sh(),b.p.z+Math.cos(a)*R*6);c.lookAt(b.p.x,b.p.y+R*.9,b.p.z);c.fov=pt?70:52;}
  else if(M.ph===1){const k=M.cb=damp(M.cb||0,1,1.6,dt);M.cx=damp(M.cx||0,b.p.x,5,dt);M.cz=damp(M.cz||0,b.p.z,5,dt);c.up.set(0,1-k,k).normalize();c.position.set(M.cx*.82+sh(),b.p.y-R*6.2*k-(1-k)*-R*1.6,M.cz*.82+R*(1.6+4.4*(1-k))+sh());c.lookAt(M.cx*.9,b.p.y+R*lerp(.9,7,k),M.cz*.9);c.fov=damp(c.fov,(pt?84:66)+(M.boost>0?16:0),6,dt);Gfx.fx.warp=damp(Gfx.fx.warp,M.boost>0?.8:.12,6,dt);}
  else{c.up.set(0,1,0);const a=Math.sin(t*.2)*.35;c.position.set(Math.sin(a)*640,this.H+190,Math.cos(a)*(pt?900:640));c.lookAt(0,this.H+140,0);c.fov=50;Gfx.fx.warp=0;}
  c.near=M.ph>1?20:R*.3;c.far=6000;c.updateProjectionMatrix();M.fd=M.ph>1?500:c.position.distanceTo(b.p);},
 draw(dt,t,M){const b=M.sim.player;for(let i=0;i<M.sim.items.length;i++){const it=M.sim.items[i];if(it.k==='star'&&it.st===0&&Math.abs(it.c.y-b.p.y)<500){it.q.setFromEuler(_e.set(-1.2+Math.sin(t+i)*.2,0,Math.sin(t*2+i)*.4));M.iv.stat.setMatrixAt(it.si,M.iv.mat(it));}}
  if(M.ph>=2&&!M.mr){const r=M.mr=new Rabbit({mallet:true});r.g.scale.setScalar(95);r.g.position.set(0,this.H+318,0);M.extra.add(r.g);}if(M.mr)M.mr.update(dt,t,{act:0,yaw:Math.sin(t*.2)*.35}),M.mr.at<=0&&M.mr.play('pound',9);if(M.ph>=2)this.mo.rotation.y+=dt*.03;},
 outro:[['r','붙었다! 떡이 달에 딱 붙었어! 밤하늘이 다시 환해졌다!','cheer'],['r','아래를 봐. 내일 시험 보는 언니 오빠들 창가에도 달빛이 들었네.','point'],['r','다들 찰떡같이 붙어라! 학교는… 음, 아침까지 도로 붙여 놓을게!','wave']],
 bot(M,b){if(M.ph===0)return {x:0,z:0,b:(M.sim.t*8|0)%2===0};let g=null,bd=1e9;for(const i of M.sim.items){if(i.st!==0||i.k!=='star'&&i.tag!=='yeot')continue;const d=i.c.y-b.p.y;if(d>4&&d<bd){bd=d;g=i;}}if(!g)return {x:0,z:0};const x=g.c.x-b.p.x-b.v.x*.35,z=g.c.z-b.p.z-b.v.z*.35,l=Math.hypot(x,z);return {x:x/Math.max(l,8),z:z/Math.max(l,8)};}
});

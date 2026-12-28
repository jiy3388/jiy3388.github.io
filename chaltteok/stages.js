/* 판 꾸미기: 물건 놓기 도구와 여덟 판 */
'use strict';
let PLAN=null;
const T_={ // 크기 묶음
 dust:['coin','coin2','candy','candy2','jelly','button','clip','dice','bean','eraser','usb','ring','pin','key'],
 mini:['chalk','chalk2','battery','eraser','gumbit','postit','postit2','macaron','gyul','pencil','pencil2','pencil3','highl','pen'],
 hand:['glue','milk','milk2','milk3','cup','tape','egg','stapler','calc','songp','aclock','duck','cube','pcase','juice','onigiri','cberase','scissor','bread','kimbap','tteokb','phone','tumbler','shut'],
 book:['bookM','bookE','bookK','bookS','bookX','note','note2','ramen','snack','snack2','snack3','slip','slip2','ruler','shoe','shoe2','hphone','trophy'],
 knee:['bag','bag2','bag3','teddy','bball','soccer','vball','globe','laptop','bin','box','plant','cushion','wclock','bucket','cactus','micros','flask','kboard','stack','pot','bust'],
 waist:['chair','fan','guitar','monitor','fireext','broom','mop','umb','cone','ricec','kimchi'],
 body:['desk','easel','skel','wboard','water','shelfS','hurdle','drum','speaker','bench','door','gong'],
 big:['shelf','locker','sofa','vend','copier','piano','fridge','table','podium','bed','vault','mat','ballcart'],
 food:['candy','candy2','jelly','macaron','gyul','milk','milk2','milk3','egg','songp','juice','onigiri','bread','kimbap','tteokb','ramen','snack','snack2','snack3','tray']};
class Kit{ // 놓기 도우미
 constructor(S,rng){this.S=S;this.r=rng;}
 put(k,x,z,o={}){const S=this.S,y=o.y??S.world.gy(x,z,o.lv??(this.y0??0)+.3);return S.add(k,x,y,z,o.ry??this.r.r(0,TAU),o.sc??1,o);}
 on(k,par,lx=0,lz=0,o={}){const m=par.m,s=par.sc;_v0.set(lx,0,lz).applyQuaternion(par.q);const y=par.p.y+(o.top??m.top)*s;return this.S.add(k,par.p.x+_v0.x,y,par.p.z+_v0.z,o.ry??this.r.r(0,TAU),o.sc??1,{...o,on:par});}
 pick(l){return typeof l==='string'?l:this.r.pick(l);}
 line(l,x0,z0,x1,z1,n,o={}){for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;this.free(this.pick(l),lerp(x0,x1,t),lerp(z0,z1,t),o);}}
 ring(l,x,z,r,n,o={}){for(let i=0;i<n;i++){const a=i/n*TAU;this.free(this.pick(l),x+Math.cos(a)*r,z+Math.sin(a)*r,{ry:-a,...o});}}
 spiral(l,x,z,r,n,o={}){for(let i=0;i<n;i++){const a=i*.62,q=r*Math.sqrt((i+1)/n);this.free(this.pick(l),x+Math.cos(a)*q,z+Math.sin(a)*q,o);}}
 heart(l,x,z,r,n,o={}){for(let i=0;i<n;i++){const a=i/n*TAU,X=16*Math.sin(a)**3,Y=13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a);this.free(this.pick(l),x+X/16*r,z-Y/16*r,o);}}
 grid(l,x,z,nx,nz,d,ry=0,o={}){for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=(i-(nx-1)/2)*d,b=(j-(nz-1)/2)*d;this.free(this.pick(l),x+a*Math.cos(ry)+b*Math.sin(ry),z-a*Math.sin(ry)+b*Math.cos(ry),{ry,...o});}}
 /* 글자 모양으로 놓기 */
 text(s,l,x,z,h,ry=0,o={}){const c=document.createElement('canvas'),H=o.res||14;c.height=H;c.width=H*s.length;const g=c.getContext('2d',{willReadFrequently:true});g.font=`bold ${H*.95}px Jua, sans-serif`;g.textBaseline='middle';g.textAlign='center';g.fillText(s,c.width/2,H*.53);const d=g.getImageData(0,0,c.width,H).data,k=h/H;let n=0;for(let i=0;i<c.width;i++)for(let j=0;j<H;j++)if(d[(j*c.width+i)*4+3]>140){const a=(i-c.width/2)*k,b=(j-H/2)*k;this.free(this.pick(l),x+a*Math.cos(ry)+b*Math.sin(ry),z-a*Math.sin(ry)+b*Math.cos(ry),{ry,...o});n++;}return n;}
 /* 벽이나 큰 물건과 겹치지 않는 곳에만 */
 ok(k,x,z,o={}){const S=this.S,m=Models.m[k],r=Math.max(m.h[0],m.h[2])*(o.sc||1)*(o.gap??.9),y=o.y??S.world.gy(x,z,o.lv??(this.y0??0)+.3);if(S.world.wall(x,z,y+.05)<r)return false;for(const it of S.grid.near(x,z,r,S.tmp)){const d=Math.hypot(it.c.x-x,it.c.z-z);if(it.p.y>y+m.top*(o.sc||1)||it.p.y+it.m.top*it.sc<y)continue;const c=it.m.cols;if(c.length>1&&m.top*(o.sc||1)<c[c.length-1][1]*it.sc){let hit=false;const cs=Math.cos(-it.ry),sn=Math.sin(-it.ry),lx=(x-it.p.x)*cs+(z-it.p.z)*sn,lz=-(x-it.p.x)*sn+(z-it.p.z)*cs;for(const b of c)if(b[1]*it.sc<m.top&&lx>b[0]*it.sc-r&&lx<b[3]*it.sc+r&&lz>b[2]*it.sc-r&&lz<b[5]*it.sc+r)hit=true;if(hit)return false;continue;}if(d<r+Math.max(it.m.h[0],it.m.h[2])*it.sc*(o.gap??.9))return false;}return true;}
 free(k,x,z,o={}){return this.ok(k,x,z,o)?this.put(k,x,z,o):null;}
 scatter(l,n,fn,o={}){let c=0;for(let i=0;i<n*6&&c<n;i++){const [x,z]=fn();const k=this.pick(l);if(this.free(k,x,z,{...o,sc:(o.sc||1)*this.r.r(.92,1.1)}))c++;}return c;}
 mover(k,x,z,ai,o={}){const it=this.put(k,x,z,{...o});return this.S.mover(it,ai);}
 yeot(x,z,o={}){return this.put('yeot',x,z,{sc:.1,size:.03,ry:.4,tag:'yeot',...o});}
}
const _v0=new V3();
const inQ=(q,r,a=.06,b=.94)=>()=>{const p=bil(q,r.r(a,b),r.r(a,b));return [p[0],-p[1]];};
const qAng=q=>Math.atan2(q[1][1]-q[0][1]+q[2][1]-q[3][1],q[1][0]-q[0][0]+q[2][0]-q[3][0]);
/* 교실 하나 꾸미기 */
function classroom(K,q,o={}){const t=qAng(q),r=K.r,P=(u,v)=>{const p=bil(q,u,v);return [p[0],-p[1]];},w=Math.hypot(...[0,1].map(i=>(q[1][i]+q[2][i]-q[0][i]-q[3][i])/2)),ch=o.chair||'chair',dk=o.desk||'desk',n=o.n||Math.max(3,Math.min(5,Math.floor(w*.62/1.3))),desks=[];
 for(const [j,v] of (o.cols||[.14,.37,.61,.84]).entries())for(let i=0;i<n;i++){const [x,z]=P(.22+.52*(i+.5)/n,v),a=t+Math.PI/2+r.r(-.06,.06);if(!K.ok(dk,x,z,{gap:.5}))continue;const d=K.put(dk,x,z,{ry:a});desks.push(d);const c=[x-Math.cos(t)*.42,z+Math.sin(t)*.42];if(!o.nochair)K.put(ch,...c,{ry:a+r.r(-.25,.25)});
  if(o.clutter){const m=o.clutter;for(let k=0;k<m;k++){const l=r.pick([T_.mini,T_.hand,T_.hand,T_.book]);K.on(r.pick(l),d,r.r(-.24,.24),r.r(-.15,.15));}}}
 return {desks,P,t,w};}

/* 2~5층 복도 줄기(세계 좌표): 북쪽, 다리, 남쪽, 동쪽 */
const CORR=[[[-40.7,9.6],[-35,2.5],[-28.8,-2.6],[-22,-6.8],[-15.2,-9.9],[-11,-10.6]],[[-11,-10.6],[-10.2,1],[-9.8,5.8]],[[-44,12.3],[-36,15.6],[-30.7,11.8],[-21.6,7.5],[-15.2,6.2],[-9.8,5.8],[-1.2,7.5],[3.4,9.1]],[[3.4,9.1],[7.4,10.6],[15.5,12.8],[22.9,13.2],[30.2,11.9],[37.4,8.6],[41.3,5.4]]];
const STAGES=[];
/* ═════ 1판 ═════ */
STAGES.push({id:'s1',name:'한밤의 교실',where:'5층 3학년 3반',env:['s5'],D:.06,goal:.5,time:210,music:'class',cell:.35,seed:11,maxStuck:260,
 key:{c:[.62,.55,.72],d:[.35,.75,.55]},amb:[.72,.66,.72],add:[.03,.035,.085],fog:['#0d1230','#2a3568',.02],camK:1,tint:[1.04,1,.97],
 intro:[['r','어라? 달에서 찧던 찹쌀떡이 떨어졌다!','panic'],['r','여기는… 학교? 그것도 수능 전날 밤이잖아.','point'],['r','달이 떡만큼 비어서 캄캄해졌어. 네가 다시 커져서 달을 채워야 해!','talk'],['r','작은 것부터 굴려서 붙이자. 떡이니까 뭐든 찰싹!','cheer']],
 start(){const q=PLAN.rooms[4][this.room],p=bil(q,.87,.2);return {x:p[0],z:-p[1],yaw:Math.PI/2+qAng(q)+Math.PI};},room:9,
 build(S,K){const q=PLAN.rooms[4][this.room],r=K.r;K.y0=floorY(4);const c=classroom(K,q,{chair:'chairN',desk:'deskN',n:5}),{P,t}=c,F=t+Math.PI/2;
  const pd=K.put('podium',...P(.93,.5),{ry:F+Math.PI});K.put('locker',...P(.075,.2),{ry:F});K.put('locker',...P(.075,.32),{ry:F});K.put('shelf',...P(.07,.47),{ry:F});K.put('shelfS',...P(.07,.62),{ry:F});K.put('water',...P(.94,.08),{ry:F+Math.PI});K.put('wboard',...P(.12,.86),{ry:F+.4});
  // 자로 만든 다리: 바닥 → 책상 → 책상
  const D=c.desks,top=.735,ru=(x,z,y0,x1,z1,y1)=>{const L=Math.hypot(x1-x,z1-z,y1-y0),a=Math.atan2(x1-x,z1-z);K.S.add('ruler',(x+x1)/2,(y0+y1)/2-.004,(z+z1)/2,a,L/.31,{rx:-Math.asin((y1-y0)/L),size:.75});};
  const fl=floorY(4),dir=[Math.cos(t),-Math.sin(t)],rt=[Math.sin(t),Math.cos(t)];
  if(D.length>=20){for(const i of[4,14]){const d=D[i],a=[d.p.x+dir[0]*.2,d.p.z+dir[1]*.2];ru(a[0]+dir[0]*1.62,a[1]+dir[1]*1.62,fl+.01,a[0],a[1],fl+top+.006);}
   for(const [a,b] of[[4,3],[3,2],[2,1],[14,13],[13,12],[12,11],[3,8],[8,13],[12,17],[1,6]]){const A=D[a].p,B=D[b].p,L=Math.hypot(A.x-B.x,A.z-B.z),k=.17/L;ru(lerp(A.x,B.x,k),lerp(A.z,B.z,k),fl+top+.004,lerp(A.x,B.x,1-k),lerp(A.z,B.z,1-k),fl+top+.004);}
   K.on('yeot',D[1],.1,0,{sc:.1,size:.03,tag:'yeot'});}
  K.on('yeot',pd,.3,0,{sc:.1,size:.03,tag:'yeot'});K.yeot(...P(.02,.97));
  K.on('globe',pd,-.35,0);K.on('trophy',pd,.05,.05);
  D.forEach((d,i)=>{const n=3+r.i(4);for(let k=0;k<n;k++)K.on(r.pick(r.pick([T_.dust,T_.mini,T_.mini,T_.hand,T_.hand,T_.book])),d,r.r(-.25,.25),r.r(-.16,.16));if(i%3===0){for(let k=0;k<7;k++)K.on(r.pick(T_.dust),d,r.r(-.28,.28),r.r(-.18,.18));}});
  // 바닥: 출발점 앞은 사탕 길
  const [sx,sz]=P(.87,.2),st=this.start();const W=(a,b)=>{const p=P(a,b);return p;};
  K.line(T_.dust,...W(.86,.26),...W(.86,.44),14);K.line(['candy','candy2'],...W(.86,.56),...W(.86,.9),20);K.ring(T_.dust,...W(.86,.2),.32,16);K.heart(['jelly','candy'],...W(.8,.75),.3,22);K.spiral(['coin','coin2'],...W(.8,.36),.3,18);
  K.text('떡',['eraser','button','dice','bean'],...W(.16,.5),.95,F+Math.PI/2,{res:16});
  K.grid(T_.mini,...W(.5,.255),9,3,.13,t);K.grid(['milk','milk2','milk3'],...W(.5,.49),5,2,.16,t);K.line(['postit','postit2','macaron'],...W(.25,.725),...W(.72,.725),14);
  K.line(['bookM','bookE','bookK','bookS'],...W(.2,.97),...W(.7,.97),9,{gap:.6});K.line(['snack','ramen','snack2','snack3'],...W(.25,.03),...W(.72,.03),9);
  K.scatter(T_.dust,150,inQ(q,r));K.scatter(T_.mini,110,inQ(q,r));K.scatter(T_.hand,75,inQ(q,r));K.scatter(T_.book,42,inQ(q,r));
  K.scatter(['bag','bag2','bag3','teddy','bball','cushion','globe','box','laptop','plant','cactus','stack'],22,inQ(q,r,.1,.92));
  for(let i=0;i<7;i++){const [x,z]=W(.8+.012*i,.62+.03*i);K.mover('chick',x,z,new Walker({spd:.16,range:.9,see:5}));}
  for(let i=0;i<7;i++){const [x,z]=inQ(q,r)();K.mover('eraserman',x,z,new Walker({spd:.22,range:1.5,see:6}));}
  for(let i=0;i<4;i++){const [x,z]=inQ(q,r,.2,.8)();K.mover('gumling',x,z,new Walker({spd:.16,range:1.6,mode:'chase',see:4}));}
  K.mover('hedgehog',...W(.3,.1),new Walker({spd:.2,range:2}));K.mover('robovac',...W(.5,.5),new Walker({spd:.28,range:4,mode:'idle',hop:0}));},
 say:[[.1,'좋아! 이제 연필이랑 지우개도 붙어.'],[.16,'우유갑이다! 우유와 떡은 단짝이지.'],[.24,'교과서도 붙는다. 드디어 공부가 몸에 붙었어!'],[.33,'책가방까지! 거의 다 왔어!']]});
/* ═════ 2판 ═════ */
STAGES.push({id:'s2',name:'복도 대소동',where:'4층 전체',env:['f4'],D:.36,goal:2,time:240,music:'hall',cell:1.2,seed:23,maxStuck:240,
 key:{c:[.55,.52,.7],d:[.35,.8,.45]},amb:[.75,.7,.75],add:[.03,.04,.095],fog:['#0c1434','#26407a',.008],
 intro:[['r','복도다! 창문마다 달빛이 들어오네.','point'],['r','저기 분홍색 꼬마들 보이지? 껌딱지들이야. 책상 밑에서 30년을 버틴 끈질긴 녀석들!','talk'],['g','떡 따위가 우리 학교를 붙이겠다고? 여긴 껌의 구역이다!'],['r','무시해! 단추를 길게 눌렀다 떼면 멀리 튀어. 부딪쳐서 이겨 버려!','cheer']],
 start(){return {x:24.5,z:13.1,yaw:Math.PI/2};},
 build(S,K){const r=K.r,R4=PLAN.rooms[3],k4=PLAN.kinds[3];K.y0=floorY(3);
  R4.forEach((q,i)=>{if(k4[i]===1){const c=classroom(K,q,{clutter:3});const F=c.t+Math.PI/2;K.free('podium',...c.P(.92,.5),{ry:F+Math.PI});K.free('locker',...c.P(.07,.25),{ry:F});K.free('shelf',...c.P(.07,.5),{ry:F});K.free('shelfS',...c.P(.07,.75),{ry:F});K.scatter([...T_.hand,...T_.book],16,inQ(q,r));K.scatter(['bag','bag2','bag3','bball','teddy','cushion','box','bin','fan'],9,inQ(q,r));}
   else{const t=qAng(q),P=(u,v)=>{const p=bil(q,u,v);return [p[0],-p[1]];};K.free('copier',...P(.12,.2),{ry:t+Math.PI/2});for(let j=0;j<4;j++){const d=K.free('table',...P(.32+.36*(j%2),.3+.4*(j>>1)),{ry:t});if(d){for(const s of[-1,1])K.free('chair',d.p.x+Math.sin(t)*s*.75,d.p.z+Math.cos(t)*s*.75,{ry:t+(s>0?Math.PI:0),gap:.4});K.on('monitor',d,-.4,0,{ry:t});K.on('laptop',d,.45,0,{ry:t});K.on('cup',d,0,.2);}}K.scatter(['box','plant','bin','stack','fan','cactus'],8,inQ(q,r));K.scatter(T_.book,8,inQ(q,r));}});
  // 끝 교실, 상담실, 편집실
  const sw=()=>[r.r(-44,-34),r.r(20.5,30)];K.scatter(['drum','guitar','speaker','mic','drum','guitar','piano'],12,sw);K.scatter([...T_.hand,...T_.book],26,sw);K.scatter(T_.knee,14,sw);
  const wee=()=>[r.r(-9,-1.5),r.r(-6,1)];K.scatter(['sofa','teddy','teddy','cushion','cushion','plant','table'],16,wee);K.scatter(['cup','bread','macaron','teddy'],18,wee);
  // 복도: 문짝, 자판기, 소화기, 길게 늘어선 간식
  const [cor,br,c2,c3]=CORR;
  for(const c of CORR)for(let i=0;i<c.length-1;i++){const [a,b]=[c[i],c[i+1]];K.line(r.pick([['milk','milk2','milk3'],T_.food,['bookM','bookE','bookK','bookS'],['slip','slip2']]),a[0],a[1],b[0],b[1],16);}
  for(const d of PLAN.doors)if(d[0]===3){const a=Math.atan2(d[4]-d[2],d[3]-d[1]);for(const u of[.02,.98]){const x=lerp(d[1],d[3],u),y=lerp(d[2],d[4],u);const it=K.put('door',x,-y,{ry:a+(u<.5?1.35:-1.35)+(r.n()-.5)*.3});}}
  const cw=()=>{const c=r.pick(CORR),i=r.i(c.length-1),t=r.n();return [lerp(c[i][0],c[i+1][0],t)+r.r(-1.3,1.3),lerp(c[i][1],c[i+1][1],t)+r.r(-1.3,1.3)];};
  K.scatter(['vend','water','locker','shelfS','bench','bench','wboard','vend'],14,cw,{gap:1});K.scatter(['fireext','bin','umb','broom','mop','bucket','cone','plant','bust','box'],50,cw);K.scatter([...T_.hand,...T_.book],90,cw);K.scatter(T_.knee,26,cw);
  const hub=()=>[r.r(-9,5),r.r(3.8,9.5)];K.scatter(['skel','easel','easel','bust','gong','sofa','plant','cone','drum'],16,hub);K.scatter(T_.book,24,hub);
  const drum=()=>{const a=r.r(0,TAU),q=Math.sqrt(r.n())*15;return [16.55+Math.cos(a)*q,-15.8+Math.sin(a)*q];};
  K.yeot(-49,6.6,{sc:.3,size:.1});K.yeot(-5.6,-8.4,{sc:.3,size:.1});K.yeot(43.2,11,{sc:.3,size:.1});
  for(let i=0;i<12;i++)K.mover('gumling',...cw(),new Walker({spd:.55,range:4,mode:'chase',see:4,hop:.5}),{sc:2});
  for(let i=0;i<5;i++)K.mover('robovac',...cw(),new Walker({spd:.7,range:7,mode:'flee',hop:0}));for(let i=0;i<6;i++)K.mover(r.pick(['cat','cat2']),...cw(),new Walker({spd:.8,range:5,see:7}));for(let i=0;i<4;i++)K.mover('skel',...cw(),new Walker({spd:.7,range:5,see:5,hop:.1}));for(let i=0;i<10;i++)K.mover('eraserman',...cw(),new Walker({spd:.5,range:3,see:6}),{sc:1.6});},
 say:[[.5,'이제 의자도 휴지통도 붙겠어!'],[.75,'책상까지! 서랍에 빵 들어 있던데.'],[1.0,'교실 문짝을 떼자. 노크는 안 해도 돼.'],[1.25,'자판기, 소파, 피아노! 다 붙여!']]});

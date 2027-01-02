// 규칙: 길, 손님, 음식 수레. 그림 없이도 돌아간다
'use strict';
const SIM=(()=>{
const H=Math.hypot;
// 음식 수레. lv 0~2, 3은 둘 중 하나로 갈라진다. d 배부름, r 사거리, c 쉬는 시간
const TW=[
 {n:'주먹밥 새총',s:'주먹밥',d1:'싸고 빠르게 한 마리씩',cost:60,air:1,lv:[{d:12,r:2.5,c:.68},{d:21,r:2.7,c:.62,$:55},{d:34,r:2.9,c:.56,$:95}],
  sp:[{n:'김밥 연발',t:'김밥을 쉴 새 없이 쏴요',d:25,r:3,c:.2,$:170},{n:'왕주먹밥',t:'커다란 한 방, 아주 멀리',d:205,r:4.3,c:1.15,$:180,big:1}]},
 {n:'뻥튀기 대포',s:'뻥튀기',d1:'뻥! 둘레의 여럿을 한꺼번에',cost:110,air:1,lv:[{d:24,r:3.1,c:2,a:.95},{d:42,r:3.3,c:1.9,a:1.05,$:95},{d:70,r:3.5,c:1.8,a:1.15,$:150}],
  sp:[{n:'팝콘 잔치',t:'터진 자리에서 또 터져요',d:78,r:3.6,c:1.7,a:1.15,$:250,multi:4},{n:'왕뻥튀기',t:'넓게 터지고 깜짝 놀라 멈춰요',d:140,r:3.8,c:2.1,a:1.8,$:260,stun:.8}]},
 {n:'동치미 항아리',s:'동치미',d1:'시원해서 걸음이 느려져요',cost:80,lv:[{d:7,r:2.2,c:1,a:.8,slow:.35},{d:12,r:2.4,c:.95,a:.9,slow:.42,$:70},{d:20,r:2.6,c:.9,a:1,slow:.5,$:115}],
  sp:[{n:'살얼음 동치미',t:'가끔 꽁꽁 얼려요',d:30,r:2.7,c:.9,a:1,slow:.5,freeze:.3,$:190},{n:'폭포 국자',t:'아주 넓게 퍼부어요',d:38,r:3.3,c:.85,a:1.7,slow:.58,$:200}]},
 {n:'찰떡 투석기',s:'찰떡',d1:'아주 든든하고 발이 달라붙어요',cost:140,air:1,lv:[{d:80,r:3.5,c:2.5,root:.45},{d:140,r:3.8,c:2.4,root:.55,$:125},{d:230,r:4.1,c:2.3,root:.65,$:195}],
  sp:[{n:'콩고물 찰떡',t:'여럿이 한꺼번에 달라붙어요',d:270,r:4.1,c:2.4,root:1.15,a:1.1,$:290},{n:'꿀떡 저격',t:'가장 배고픈 손님에게 아주 멀리',d:720,r:6,c:2.7,root:.5,$:300,strong:1}]},
 {n:'떡볶이 화로',s:'떡볶이',d1:'가까이 지나는 모두를 화끈하게',cost:120,lv:[{d:10,r:1.65,c:.6,burn:5},{d:17,r:1.75,c:.58,burn:9,$:100},{d:28,r:1.85,c:.55,burn:15,$:165}],
  sp:[{n:'불닭 떡볶이',t:'매운맛이 오래오래 남아요',d:36,r:1.95,c:.5,burn:62,$:270},{n:'치즈 떡볶이',t:'치즈가 늘어나 걸음도 느려져요',d:58,r:2.25,c:.5,burn:18,slow:.3,$:270}]},
 {n:'엿장수 수레',s:'엿장수',d1:'도토리를 벌고 옆 수레를 신나게',cost:100,lv:[{r:2,hs:.14,inc:22},{r:2.2,hs:.2,inc:36,$:80},{r:2.4,hs:.26,inc:54,$:120}],
  sp:[{n:'가위 장단',t:'둘레 수레가 훨씬 빨라져요',r:2.8,hs:.48,inc:60,$:190},{n:'대목 장사',t:'판마다 도토리를 듬뿍 벌어요',r:2.4,hs:.28,inc:130,$:190}]}];
// 손님. hp 배고픔, v 빠르기, $ 고마움 도토리, e 먹어 치우는 접시, like/hate 수레 번호
const EN={
 squ:{n:'다람쥐',hp:24,v:1.4,$:3,e:1,like:1,hate:3,sz:.72,t:'작고 빠르게 우르르'},
 rac:{n:'너구리',hp:60,v:.9,$:7,e:1,like:4,hate:-1,sz:.72,t:'가장 자주 오는 단골'},
 deer:{n:'고라니',hp:85,v:1.05,$:9,e:1,like:2,hate:4,sz:.66,t:'갑자기 내달려요'},
 mag:{n:'까치',hp:55,v:1,$:8,e:1,like:0,hate:-1,sz:.8,fly:1,t:'길을 무시하고 날아와요. 동치미와 떡볶이는 안 닿아요'},
 boar:{n:'멧돼지',hp:250,v:.62,$:18,e:2,like:3,hate:0,sz:.72,t:'덩치가 커서 많이 먹여야 해요'},
 fox:{n:'여우',hp:135,v:.98,$:12,e:1,like:3,hate:2,sz:.72,t:'재주를 넘는 동안은 못 맞혀요'},
 bear:{n:'반달곰',hp:850,v:.45,$:45,e:3,like:4,hate:2,sz:.72,t:'배가 아주 커요'},
 boarK:{n:'멧돼지 대장',hp:780,v:.46,$:120,e:8,like:3,hate:0,sz:1.15,boss:1,t:'씩씩거리다 돌진해요'},
 deerK:{n:'사슴 대왕',hp:1500,v:.5,$:150,e:8,like:2,hate:4,sz:1.05,boss:1,t:'훌쩍 뛰어넘어요'},
 bearK:{n:'큰 반달곰',hp:3300,v:.4,$:200,e:10,like:4,hate:2,sz:1.15,boss:1,m:'bear',t:'배가 반쯤 차면 다람쥐를 불러요'},
 foxK:{n:'백여우',hp:4300,v:.5,$:220,e:10,like:3,hate:2,sz:1.2,boss:1,t:'가짜 여우를 만들어요'},
 tig:{n:'산군 호랑이',hp:9000,v:.36,$:300,e:20,like:3,hate:1,sz:1.05,boss:1,t:'어흥! 둘레 수레가 얼어붙어요'}};
// 궁합: 이웃한 두 수레
const PAIR=[[2,4,'맵고 시원'],[0,4,'김떡 단짝'],[2,3,'떡 먹고 김칫국'],[1,5,'장날 단짝'],[3,5,'엿이야 떡이야'],[0,2,'소풍 도시락']];
const ST=[
 {n:'봄나물 마당',q:'봄',gold:170,
  path:[[[-2.3,-9.5],[-2.3,-5.6],[.2,-4.6],[2.7,-3.6],[2.5,-1.2],[-.2,-.3],[-2.7,.8],[-2.5,3.1],[.1,3.7],[1,4.5],[.9,6.1]]],np:11,
  w:['rac5/1.5','rac7/1.2','squ10/.55','rac6/1.1 squ8/.5','boar2/3 rac5/1.2','squ14/.45 boar1/1','boar3/2.5 rac8/.9','rac6/.9 squ10/.4 boarK1/1']},
 {n:'여름 물가',q:'여름',gold:190,river:[[-9,-.6],[-5,-1.3],[-1.5,-.5],[1.5,.4],[5,-.2],[9,.9]],
  path:[[[2.4,-9.5],[2.6,-6],[.4,-5.2],[-2.5,-4.6],[-2.9,-2.9],[-.9,-1.9],[.2,-.1],[1.1,1.5],[2.9,2.5],[2.2,4.1],[-.3,3.7],[-2.1,4],[-1.6,5.4],[-.5,6.2]]],np:12,
  w:['rac7/1.2','squ12/.5','mag5/1.3','deer5/1.3 rac5/1','boar3/2.4 mag4/1.2','deer8/.9','squ18/.35 mag5/1','boar4/2 deer5/1','mag12/.7 rac6/.8','deer8/.8 boar3/2 deerK1/1']},
 {n:'단풍 고개',q:'가을',gold:210,
  path:[[[-3,-9.5],[-3,-5.8],[-1.4,-4.2],[-2.8,-2.4],[-1.6,-.6],[.6,.2],[2.4,1.6],[1.8,3.6],[-.6,3.5],[-2.3,4.2],[-1.6,5.5],[-.4,6.2]],[[3,-9.5],[3.1,-5.6],[1.5,-4],[2.7,-2.2],[1.9,-.6],[.6,.2],[2.4,1.6],[1.8,3.6],[-.6,3.5],[-2.3,4.2],[-1.6,5.5],[-.4,6.2]]],np:13,
  w:['rac8/1.1','squ16/.4','fox4/1.6 rac5/1','deer7/1 mag5/1','boar5/1.8','fox8/1.1','squ24/.28 mag6/.9','bear1/1 rac8/.8','deer10/.7 fox5/1','boar6/1.5 mag8/.8','bear2/4 squ16/.3','fox8/.8 boar4/1.5 bearK1/1']},
 {n:'눈 오는 김장날',q:'겨울',gold:230,
  path:[[[2.8,-9.5],[2.9,-6],[0,-5.6],[-2.8,-5],[-2.9,-2.7],[-.3,-2.5],[2.3,-2.8],[3,-.8],[1,.3],[-2,.2],[-3.1,1.7],[-1.6,3.1],[1.2,2.7],[2.7,3.9],[1.3,5.2],[.3,6.1]]],np:14,
  w:['rac10/.9','squ20/.35','deer9/.9','fox8/1 mag5/1','boar7/1.4','bear2/4 rac8/.8','mag14/.6','deer12/.6 fox6/.9','squ34/.22','boar8/1.2 mag8/.8','bear4/2.6 fox6/1','deer14/.5 boar6/1.2','fox10/.7 bear2/3 foxK1/1']},
 {n:'달밤의 큰 잔치',q:'달밤',gold:260,
  path:[[[-3.1,-9.5],[-3.1,-6],[-.9,-5.2],[-1.1,-3.3],[-3.1,-2.3],[-2.9,-.2],[-.3,.3],[2.2,.9],[3.1,2.5],[1.5,3.7],[-1,3.2],[-2.9,3.9],[-2.2,5.5],[-.5,6.2]],[[3.1,-9.5],[3.1,-5.8],[1.2,-4.7],[1.5,-2.8],[3.1,-1.7],[2.2,-.1],[-.3,.3],[-2.4,1],[-2.9,3.9],[-2.2,5.5],[-.5,6.2]]],np:15,
  w:['rac12/.8','squ26/.3','fox8/.9 mag6/.9','deer12/.7','boar9/1.2','bear3/3 mag8/.8','squ40/.2','fox14/.6','deer14/.5 boar5/1.2','mag20/.45 rac10/.6','bear5/2.2','boar12/.9 fox8/.8','deer20/.4 mag12/.6','bear6/1.8 squ30/.2','fox10/.6 boar6/1 tig1/1']}];
const HPM=[.8,.92,1.2,1.55,1.5];
function spline(p){const o=[];const n=p.length;for(let i=0;i<n-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(n-1,i+2)];for(let j=0;j<16;j++){const t=j/16,t2=t*t,t3=t2*t,f=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3);o.push([f(0),f(1)])}}o.push(p[n-1].slice());
 const s=[0];for(let i=1;i<o.length;i++)s.push(s[i-1]+H(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));return{p:o,s,L:s[s.length-1]}}
function at(P,d){const s=P.s;if(d<=0)d=0;if(d>=P.L)d=P.L-1e-4;let a=0,b=s.length-1;while(b-a>1){const m=a+b>>1;if(s[m]<=d)a=m;else b=m}const t=(d-s[a])/(s[b]-s[a]),p=P.p[a],q=P.p[b];return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,Math.atan2(q[0]-p[0],q[1]-p[1])]}
const near=(P,x,z)=>{let m=1e9;for(const q of P.p){const d=H(q[0]-x,q[1]-z);if(d<m)m=d}return m};
const maps=[];
function map(i){if(maps[i])return maps[i];const S=ST[i],P=S.path.map(spline),R=S.river?spline(S.river):null,E=P[0].p[P[0].p.length-1];
 const c=[];for(let x=-4;x<=4.01;x+=.2)for(let z=-6.5;z<=4.9;z+=.2){const d=Math.min(...P.map(q=>near(q,x,z)));if(d<1.02||d>1.75)continue;if(R&&near(R,x,z)<1.25)continue;if(H(x-E[0],z-E[1]-.4)<2.3)continue;let s=0;const seen=new Set();for(const q of P)for(let k=0;k<q.p.length;k++){const key=q.p[k].map(v=>v.toFixed(2)).join();if(seen.has(key)||q.p[k][1]<-6.8)continue;seen.add(key);if(H(q.p[k][0]-x,q.p[k][1]-z)<2.5)s+=k?q.s[k]-q.s[k-1]:0}c.push({x,z,s})}
 const pads=[];while(pads.length<S.np){let b=null,bs=-1;for(const q of c){let m=1e9,nb=0;for(const p of pads){const d=H(p.x-q.x,p.z-q.z);if(d<m)m=d;if(d<1.75)nb++}if(m<1.4)continue;const s=q.s+Math.min(nb,2)*.9-(nb>2?1.5:0)+Math.min(m,4)*.35;if(s>bs){bs=s;b=q}}if(!b)break;pads.push({x:b.x,z:b.z})}
 pads.sort((a,b)=>a.z-b.z||a.x-b.x);pads.forEach((p,i)=>{p.i=i;p.nb=pads.filter(q=>q!=p&&H(q.x-p.x,q.z-p.z)<1.78).map(q=>pads.indexOf(q))});
 const fly=P.map(q=>{const a=q.p[0];return spline([[a[0],a[1]],[a[0]*.35,-4.5],[-a[0]*.25,0],[E[0]*.6,3.5],[E[0],E[1]]])});
 return maps[i]={P,R,E,pads,fly,S}}
function parse(s){return s.split(' ').map(q=>{const m=q.match(/^([a-zK]+)(\d+)\/([\d.]+)$/);return{k:m[1],n:+m[2],g:+m[3]}})}
function endless(w){ // 끝없는 잔치
 const pool=[['rac',1],['squ',.45],['mag',1.1],['deer',1.3],['fox',1.9],['boar',3.2],['bear',9]].slice(0,Math.min(7,3+(w>>1)));let b=6+w*2.1;const o=[];const n=2+(w%3==2);for(let i=0;i<n;i++){const[k,c]=pool[Math.floor(Math.random()*pool.length)];const m=Math.max(1,Math.round(b/n/c));o.push({k,n:Math.min(m,40),g:Math.max(.18,Math.min(3,7/m))})}if(w%5==4)o.push({k:['boarK','deerK','bearK','foxK','tig'][Math.floor(w/5)%5],n:1,g:1});return o}
class Sim{
 constructor(st,o={}){this.st=st;this.o=o;this.M=map(st);const u=this.u=o.up||{};this.end=!!o.endless;this.hard=!!o.hard;this.gold=ST[st].gold+(u.basket||0)*30;this.maxD=20+(u.table||0)*3;this.dish=this.maxD;this.wn=this.end?1e9:ST[st].w.length;this.w=-1;this.q=[];this.E=[];this.T=[];this.S=[];this.ev=[];this.t=0;this.nx=-1;this.cd={bowl:0,dog:0};this.cdm={bowl:28*(1-.14*(u.bowl||0)),dog:40*(1-.14*(u.dog||0))};this.dm=1+.07*(u.hand||0);this.rw=1+.07*(u.guest||0);this.fed=0;this.over=0;this.id=1;this.pre=null}
 wave(i){if(i>=this.wn)return[];if(this.end){if(this.pre&&this.pre.i==i)return this.pre.v;this.pre={i,v:endless(i)};return this.pre.v}return parse(ST[this.st].w[i])}
 hpm(){const w=Math.max(0,this.w);return(this.end?1.1*Math.pow(1.1,w):HPM[this.st]*(1+.075*w))*(this.hard?1.42:1)}
 // 다음 손님 부르기
 call(){if(this.w+1>=this.wn||this.over)return 0;let b=0;if(this.nx>0&&this.w>=0){b=Math.round(this.nx*1.2);this.gold+=b}this.w++;const g=this.wave(this.w);let t=.2;for(const a of g){for(let i=0;i<a.n;i++){this.q.push({t:this.t+t,k:a.k,p:i%this.M.P.length});t+=a.g}t+=.8}this.q.sort((a,b)=>a.t-b.t);this.nx=-1;if(this.w>0)for(const T of this.T)if(T.k==5){const v=this.sd(T).inc;this.gold+=v;this.ev.push({t:'inc',T,v})}this.ev.push({t:'wave',w:this.w,b,boss:g.some(a=>EN[a.k].boss)});return b}
 sd(T){return T.sp<0?TW[T.k].lv[T.lv]:TW[T.k].sp[T.sp]}
 tower(i){return this.T.find(T=>T.i==i)}
 cost(k){return TW[k].cost}
 build(i,k){const c=TW[k].cost;if(this.gold<c||this.tower(i))return 0;this.gold-=c;const p=this.M.pads[i],T={i,k,x:p.x,z:p.z,lv:0,sp:-1,cd:.3,stun:0,pay:c,a:Math.PI,to:0,hs:0,sy:1,pr:[]};this.T.push(T);this.link();this.ev.push({t:'build',T});return T}
 upc(T,s){if(T.sp>=0)return 0;return T.lv<2?TW[T.k].lv[T.lv+1].$:TW[T.k].sp[s||0].$}
 up(T,s=0){const c=this.upc(T,s);if(!c||this.gold<c)return 0;this.gold-=c;T.pay+=c;if(T.lv<2)T.lv++;else T.sp=s;this.link();this.ev.push({t:'up',T});return 1}
 sellv(T){return Math.round(T.pay*.7)}
 sell(T){this.gold+=this.sellv(T);this.T.splice(this.T.indexOf(T),1);this.link();this.ev.push({t:'sell',T})}
 pair(a,b){return PAIR.find(p=>(p[0]==a&&p[1]==b)||(p[0]==b&&p[1]==a))}
 link(){this.links=[];for(const T of this.T){T.hs=0;T.sy=1;T.pr=[]}for(const T of this.T)for(const j of this.M.pads[T.i].nb){const q=this.tower(j);if(q&&j>T.i){const p=this.pair(T.k,q.k);if(p){this.links.push([T,q,p[2]]);T.pr.push(p[2]);q.pr.push(p[2])}}}for(const T of this.T){T.sy=1+.2*Math.min(2,T.pr.length);if(T.k==5){const s=this.sd(T);for(const q of this.T)if(q.k!=5&&H(q.x-T.x,q.z-T.z)<s.r)q.hs=Math.max(q.hs,s.hs*(1+.2*Math.min(2,T.pr.length)))}}}
 spawn(k,p,d=0,o={}){const e=EN[k],P=e.fly?this.M.fly[p]:this.M.P[p];const hp=e.hp*this.hpm()*(o.hp||1);const E=Object.assign({id:this.id++,k,e,P,pi:p,d,hp,max:hp,o:e.boss?0:(Math.random()-.5)*.5,v:e.v*(this.hard?1.08:1),sl:0,slt:0,root:0,frz:0,bn:0,bt:0,ch:0,h:0,inv:0,ab:4+Math.random()*3,st:0,push:0,x:0,z:0,a:0},o);this.place(E);this.E.push(E);return E}
 place(E){const q=at(E.P,E.d);E.x=q[0]+Math.cos(q[2])*E.o;E.z=q[1]-Math.sin(q[2])*E.o;E.a=q[2]}
 feed(E,v,k,T){if(E.hp<=0||E.inv>0)return;let m=this.dm*(T?T.sy:1);let g=0;if(k===E.e.like){m*=1.5;g=1}else if(k===E.e.hate){m*=.6;g=-1}v*=m;E.hp-=v;E.ch=.5;this.ev.push({t:'eat',E,v,g,k});if(E.hp<=0){this.fed++;const c=E.fake?0:Math.max(1,Math.round(E.e.$*this.rw*(this.end?.7:1)));this.gold+=c;this.ev.push({t:'full',E,c})}}
 eff(E,s){const B=E.e.boss;if(s.slow&&E.e.hate!=2){const v=s.slow*(B?.5:1);if(v>=E.sl||E.slt<=0)E.sl=v;E.slt=1.5}if(s.root)E.root=Math.max(E.root,s.root*(B?.3:1));if(s.stun)E.root=Math.max(E.root,s.stun*(B?.25:1));if(s.freeze&&Math.random()<s.freeze)E.frz=Math.max(E.frz,B?.35:1.1);if(s.burn){E.bn=Math.max(E.bt>0?E.bn:0,s.burn);E.bt=2.6}}
 hit(x,z,s,T,tg,m=1){if(s.a){for(const E of this.E)if(E.hp>0&&(!E.e.fly||TW[T.k].air)&&H(E.x-x,E.z-z)<s.a+(E.e.boss?.3:.12)){this.feed(E,s.d*m*(E==tg?1:.85),T.k,T);this.eff(E,s)}}else if(tg&&tg.hp>0){this.feed(tg,s.d*m,T.k,T);this.eff(tg,s)}}
 cast(n,x,z){if(this.cd[n]>0||this.over)return 0;this.cd[n]=this.cdm[n];if(n=='bowl'){this.S.push({bowl:1,x,z,t:0,L:.75});this.ev.push({t:'bowl',x,z})}else{for(const E of this.E)if(!E.e.fly)E.push=E.e.boss?.35:1;this.ev.push({t:'dog'})}return 1}
 step(dt){if(this.over)return;this.t+=dt;for(const k in this.cd)this.cd[k]=Math.max(0,this.cd[k]-dt);
  while(this.q.length&&this.q[0].t<=this.t){const a=this.q.shift();const E=this.spawn(a.k,a.p);if(E.e.boss)this.ev.push({t:'boss',E})}
  if(this.w>=0&&!this.q.length&&this.w+1<this.wn){if(this.nx<0)this.nx=16;if(!this.E.length)this.nx=Math.min(this.nx,5);this.nx-=dt;if(this.nx<=0){this.nx=0;this.call()}}
  for(const E of this.E){if(E.hp<=0)continue;const k=E.k;E.ch=Math.max(0,E.ch-dt);E.slt-=dt;if(E.slt<=0)E.sl=0;if(E.bt>0){E.bt-=dt;E.bq=(E.bq||0)+dt;if(E.bq>.5){E.bq-=.5;this.feed(E,E.bn*.5,4,null);if(E.hp<=0)continue}}
   let v=E.v*(1-E.sl);if(E.inv>0)E.inv-=dt;E.ab-=dt;
   if(k=='deer'){if(E.ab<=0){E.run=1.1;E.ab=4.5}if(E.run>0){E.run-=dt;v*=2}}
   if(k=='fox'&&E.ab<=0){E.inv=.8;E.ab=4.6;this.ev.push({t:'flip',E})}
   if(k=='boarK'){if(E.ab<=0){E.wind=.9;E.ab=8.5;this.ev.push({t:'warn',E,s:'씩씩!'})}if(E.wind>0){E.wind-=dt;v=0;if(E.wind<=0)E.run=1.5}else if(E.run>0){E.run-=dt;v*=3}}
   if(k=='deerK'){if(E.ab<=0){E.wind=.8;E.ab=8;this.ev.push({t:'warn',E,s:'훌쩍!'})}if(E.wind>0){E.wind-=dt;v=0;if(E.wind<=0){E.jmp=.9;E.inv=.9}}else if(E.jmp>0){E.jmp-=dt;v=2.6}}
   if(k=='bearK'&&!E.st&&E.hp<E.max*.5){E.st=1;this.ev.push({t:'warn',E,s:'얘들아!'});for(let i=0;i<10;i++)this.q.push({t:this.t+i*.25,k:'squ',p:i%this.M.P.length})}
   if(k=='foxK'&&E.ab<=0){E.ab=10;this.ev.push({t:'warn',E,s:'재주넘기!'});E.inv=.8;for(let i=0;i<3;i++)this.spawn('fox',E.pi,Math.max(0,E.d-.5+i*.7),{fake:1,hp:.55})}
   if(k=='tig'){if(E.ab<=0){E.wind=1.3;E.ab=10;this.ev.push({t:'warn',E,s:'어흥!',r:2.9})}if(E.wind>0){E.wind-=dt;v=0;if(E.wind<=0){for(const T of this.T)if(H(T.x-E.x,T.z-E.z)<2.9){T.stun=2.6}this.ev.push({t:'roar',E})}}if((E.st<1&&E.hp<E.max*.66)||(E.st<2&&E.hp<E.max*.33)){E.st++;for(let i=0;i<8;i++)this.q.push({t:this.t+i*.3,k:'mag',p:i%this.M.P.length})}}
   if(E.root>0){E.root-=dt;v=0}if(E.frz>0){E.frz-=dt;v=0}if(E.push>0){const a=Math.min(dt,E.push);E.push-=dt;v=-4.2*a/dt}
   E.mv=v;E.d=Math.max(0,E.d+v*dt);E.h+=Math.abs(v)*dt*7.5;this.place(E);
   if(E.d>=E.P.L-.15){E.hp=0;E.out=1;const n=E.fake?0:Math.min(this.dish,E.e.e);this.dish-=n;this.ev.push({t:'leak',E,n});if(this.dish<=0){this.over=-1;this.ev.push({t:'lose'});return}}}
  for(let i=this.E.length-1;i>=0;i--)if(this.E[i].hp<=0)this.E.splice(i,1);
  for(const T of this.T){T.to=Math.max(0,T.to-dt*3);if(T.stun>0){T.stun-=dt;continue}if(T.k==5)continue;T.cd-=dt*(1+T.hs);const s=this.sd(T);if(T.cd>0)continue;const air=TW[T.k].air;
   if(T.k==4){let any=0;for(const E of this.E)if(!E.e.fly&&H(E.x-T.x,E.z-T.z)<s.r+(E.e.boss?.2:0)){any=1;this.feed(E,s.d,4,T);if(E.hp>0)this.eff(E,{burn:s.burn*this.dm*T.sy,slow:s.slow})}if(any){T.cd=s.c;T.to=1;this.ev.push({t:'pan',T,s})}else T.cd=.06;continue}
   let b=null,bs=-1e9;for(const E of this.E){if(E.e.fly&&!air||E.inv>0)continue;const d=H(E.x-T.x,E.z-T.z);if(d>s.r)continue;let v=E.d-E.P.L;if(s.strong)v=E.hp;else if(E.soon&&E.soon>=E.hp&&!s.a)v-=50;if(v>bs){bs=v;b=E}}
   if(!b){T.cd=.06;continue}T.cd=s.c;T.to=1;T.a=Math.atan2(b.x-T.x,b.z-T.z);const sp=[9,6.5,8,7][T.k]*(s.strong?1.6:1),L=Math.max(.12,H(b.x-T.x,b.z-T.z)/sp);const dm=s.d*T.sy*this.dm;b.soon=(b.soon||0)+dm;this.S.push({T,k:T.k,s,E:b,x0:T.x,z0:T.z,x:b.x,z:b.z,t:0,L,dm});this.ev.push({t:'shot',T,s})}
  for(let i=this.S.length-1;i>=0;i--){const p=this.S[i];p.t+=dt;if(p.E&&p.E.hp>0){p.x=p.E.x;p.z=p.E.z}if(p.t<p.L)continue;this.S.splice(i,1);
   if(p.bowl){const v=(150+40*this.st)*this.hpm()*.75*(1+.25*(this.u.bowl||0));for(const E of this.E)if(E.hp>0&&H(E.x-p.x,E.z-p.z)<1.45){this.feed(E,E.e.boss?v*.8:v,-9,null);E.root=Math.max(E.root,.6)}this.ev.push({t:'bowlhit',x:p.x,z:p.z});continue}
   if(p.E)p.E.soon=Math.max(0,(p.E.soon||0)-p.dm);if(!p.mini&&p.E&&p.E.hp<=0&&!p.s.a){this.ev.push({t:'miss',x:p.x,z:p.z,p});continue}
   this.hit(p.x,p.z,p.s,p.T,p.E,p.mini?.4:1);this.ev.push({t:'hit',x:p.x,z:p.z,p});
   if(p.s.multi&&!p.mini)for(let j=0;j<p.s.multi;j++){const a=j/p.s.multi*6.283+Math.random(),r=.9;this.S.push({T:p.T,k:p.k,s:p.s,E:null,mini:1,x0:p.x,z0:p.z,x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,t:0,L:.3+j*.05,dm:0})}}
  if(!this.over&&!this.q.length&&!this.E.length&&this.w>=this.wn-1){this.over=1;this.ev.push({t:'win'})}}
 stars(){const r=this.dish/this.maxD;return r>=.9?3:r>=.5?2:1}
}
return{TW,EN,ST,PAIR,Sim,map,at,near,spline,parse,H}})();
if(typeof module!='undefined')module.exports=SIM;

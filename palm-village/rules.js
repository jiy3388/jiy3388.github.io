// 손바닥 마을 규칙: 화면과 따로 움직이는 순수한 계산
'use strict';
const ORB=20,BAT=21,IMP=30,MAG=31,ROCK=40,SNOW=41,S3=Math.sqrt(3);
const NAMES={1:'새싹',2:'꽃덤불',3:'꽃나무',4:'초가집',5:'기와집',6:'누각',7:'오층 목탑',8:'궁궐',9:'달궁',11:'돌탑',12:'장승',13:'당산나무',14:'황금 두꺼비',20:'무지개 구슬',21:'도깨비방망이',30:'꼬마 도깨비',31:'까치',40:'바위',41:'눈더미'};
const PTS={1:5,2:20,3:80,4:300,5:1000,6:3500,7:12000,8:40000,9:150000,11:50,12:400,13:3000,14:20000};
const SHAPES={
 a:(q,r,x)=>x<=3&&!(Math.abs(q)==3&&(r==0||q+r==0))&&!(q==0&&Math.abs(r)==3), // 귀퉁이 없는 둥근 섬
 b:(q,r,x)=>x<=3&&!(q==0&&r==0),c:(q,r,x)=>x<=3,d:(q,r,x)=>x<=2||(x==3&&(r==-3||r==3||r==0||q+r==0))};
const STAGES=[
 {id:0,season:0,name:'봄',sub:'씨앗이 내려앉은 날',shape:'a',moves:46,goal:[[4,2]],seed:{1:5,2:3,3:1},w:{1:70,2:24,3:4},bok:60},
 {id:1,season:1,name:'여름',sub:'꼬마 도깨비가 놀러 온 날',shape:'a',moves:76,goal:[[5,1],[11,1]],seed:{1:4,2:3,3:3,4:1},w:{1:58,2:27,3:6,20:3,30:8},bok:60},
 {id:2,season:2,name:'가을',sub:'까치가 선물을 물고 온 날',shape:'c',moves:92,goal:[[6,1],[11,2]],seed:{1:3,2:3,3:3,4:3,5:1,40:2},w:{1:50,2:29,3:9,20:3,21:1,30:9,31:3},bok:80},
 {id:3,season:3,name:'겨울',sub:'눈이 소복이 쌓인 날',shape:'c',moves:95,goal:[[6,1],[12,1]],seed:{2:3,3:3,4:3,5:1,11:1,41:7},w:{1:44,2:31,3:10,4:1,20:3,21:1,30:10,31:3},bok:80},
 {id:4,season:0,name:'설날',sub:'마고할미가 눈을 뜨는 날',shape:'c',moves:115,goal:[[8,1]],seed:{2:3,3:3,4:2,5:2,6:2,7:2},w:{1:38,2:32,3:13,4:2,20:3,21:1,30:8,31:3},bok:100,night:1},
];
const FREE={id:9,season:0,name:'끝없는 마을',sub:'자리가 찰 때까지',shape:'c',moves:0,goal:[],seed:{1:6,2:4,3:2,4:1},w:{1:60,2:18,3:3,4:.5,20:2,21:1.5,30:12,31:3},bok:60};
const COST={20:60,21:40};
const VAL=[0,1];for(let i=2;i<10;i++)VAL[i]=VAL[i-1]*4.6;let WE=3,MB=.3;
const R={
 rnd(s){let t=s.r=(s.r+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296},
 board(k){const B=[];for(let r=-3;r<=3;r++)for(let q=-3;q<=3;q++){const x=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));if(x<=3&&SHAPES[k](q,r,x))B.push({q,r,x:S3*(q+r/2),z:1.5*r})}
  const m={};B.forEach((c,i)=>m[c.q+','+c.r]=i);B.forEach(c=>c.n=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]].map(d=>m[(c.q+d[0])+','+(c.r+d[1])]).filter(v=>v!=null));return B},
 draw(s,st){const w=st.w;let n=0;for(const k in w)n+=w[k];let x=R.rnd(s)*n,p=1;for(const k in w){x-=w[k];if(x<0){p=+k;break}}
  // 도깨비와 까치가 너무 몰리지 않게
  if(p==IMP&&(s.turn<4||s.c.filter(v=>v==IMP).length>=4))p=1;if(p==MAG&&s.c.includes(MAG))p=1;return p},
 start(st,seed){const B=R.board(st.shape),s={id:st.id,r:seed|0,c:B.map(()=>0),turn:0,left:st.moves,score:0,bok:st.bok,made:{},hold:0,undo:3,help:1,mag:{},over:0,best:0,chain:0};
  const keys=Object.keys(st.seed).map(Number).sort((a,b)=>b-a);
  for(const k of keys)for(let n=0;n<st.seed[k];n++)for(let t=0;t<60;t++){const i=R.rnd(s)*B.length|0;if(s.c[i])continue;s.c[i]=k;if(k<20&&R.group(B,s.c,i,k).length>2){s.c[i]=0;continue}break}
  s.q=[1,1];if(st.id==0)s.q=[1,1];else s.q=[R.draw(s,st),R.draw(s,st)];return s},
 group(B,c,i,t){const g=[i],seen=new Set(g);for(let k=0;k<g.length;k++)for(const n of B[g[k]].n)if(!seen.has(n)&&c[n]==t){seen.add(n);g.push(n)}return g},
 top(t){return t==9||t==14},
 // i 자리에 t를 놓으면 어떻게 합쳐지나
 chain(B,c,i,t){const ev=[],d=c.slice();d[i]=t;while(t<20&&!R.top(t)){const g=R.group(B,d,i,t);if(g.length<3)break;for(const k of g)d[k]=0;ev.push({e:'merge',i,from:g.slice(1),was:t,t:t+1,n:g.length});t++;d[i]=t}return{ev,c:d,t}},
 look(B,s,i,p){if(s.c[i]&&p!=BAT)return null;if(p==ORB){let b=null;for(const n of B[i].n){const t=s.c[n];if(!t||t>=20||R.top(t))continue;const r=R.chain(B,s.c,i,t);if(r.ev.length&&(!b||r.t>b.t))b=r}return b||{ev:[],t:1,plain:1}}
  if(p==BAT)return s.c[i]?{ev:[],t:0,hit:1}:null;if(p>=30)return{ev:[],t:p};return R.chain(B,s.c,i,p)},
 merge(B,s,i,t,ev,ch=0){const r=R.chain(B,s.c,i,t);s.c=r.c;for(const e of r.ev){ch++;e.ch=ch;e.pts=Math.round(PTS[e.t]*(1+.5*(e.n-3))*(1+.25*(ch-1)));e.bok=Math.min(40,e.t%10*2+(e.n-3)*4+(ch-1)*3);s.score+=e.pts;s.bok+=e.bok;s.made[e.t]=(s.made[e.t]||0)+1;if(e.t<10)s.best=Math.max(s.best,e.t);ev.push(e);
   const near=new Set();for(const k of[i,...e.from])for(const n of B[k].n)if(s.c[n]==SNOW)near.add(n);for(const n of near){s.c[n]=0;s.score+=30;ev.push({e:'melt',i:n})}}
  s.chain=Math.max(s.chain,ch);return ch},
 can(B,s,i,p){return p==BAT?!!s.c[i]:!s.c[i]},
 play(B,s,st,i){const p=s.q[0],ev=[];if(s.over||!R.can(B,s,i,p))return null;s.turn++;let imps=1;
  if(p==BAT){const t=s.c[i];s.c[i]=0;delete s.mag[i];ev.push({e:'bat',i,t});if(t==IMP){s.c[i]=11;s.made[11]=(s.made[11]||0)+1;s.score+=50;ev.push({e:'sleep',i,d:0});R.merge(B,s,i,11,ev)}else if(t==ROCK||t==SNOW){s.bok+=10;ev.push({e:'bok',i,n:10})}}
  else{let t=p;if(p==ORB){let b=null;for(const n of B[i].n){const x=s.c[n];if(!x||x>=20||R.top(x))continue;const r=R.chain(B,s.c,i,x);if(r.ev.length&&(!b||r.t>b.t))b={t:r.t,x}}t=b?b.x:1;ev.push({e:'put',i,t:p});if(!b)ev.push({e:'turn',i,t})}else ev.push({e:'put',i,t});
   s.c[i]=t;if(t==MAG)s.mag[i]=6;if(t<20){if(PTS[t])s.score+=PTS[t]/5|0;R.merge(B,s,i,t,ev)}}
  R.critters(B,s,ev,i);s.q.shift();while(s.q.length<2)s.q.push(R.draw(s,st));if(st.moves)s.left--;
  const g=R.goals(s,st);if(st.goal.length&&g.every(x=>x.ok)){s.over=1;if(st.moves){s.score+=s.left*100}}
  else if(st.moves&&s.left<=0)s.over=2;else if(!s.c.includes(0)&&s.q[0]!=BAT&&s.hold!=BAT&&s.bok<COST[BAT])s.over=3;
  return ev},
 critters(B,s,ev,last){const moved=new Set(),L=[];s.c.forEach((v,i)=>{if(v==IMP)L.push(i)});
  for(let i of L){if(s.c[i]!=IMP||moved.has(i)||i==last)continue;const f=B[i].n.filter(n=>!s.c[n]);if(f.length&&R.rnd(s)<.8){const j=f[R.rnd(s)*f.length|0];s.c[j]=IMP;s.c[i]=0;moved.add(j);ev.push({e:'hop',i,j})}}
  // 갇힌 도깨비는 잠들어 돌탑이 된다
  const done=new Set(),zz=[];s.c.forEach((v,i)=>{if(v!=IMP||done.has(i))return;const g=R.group(B,s.c,i,IMP);g.forEach(k=>done.add(k));if(!g.some(k=>B[k].n.some(n=>!s.c[n])))zz.push(...g)});
  zz.forEach((k,d)=>{s.c[k]=11;s.score+=50;s.made[11]=(s.made[11]||0)+1;ev.push({e:'sleep',i:k,d})});
  if(zz.length){zz.sort((a,b)=>(a==last)-(b==last));for(const k of zz.reverse())if(s.c[k]==11)R.merge(B,s,k,11,ev)}
  for(const k of Object.keys(s.mag).map(Number)){if(s.c[k]!=MAG){delete s.mag[k];continue}let n=s.mag[k]-1;delete s.mag[k];if(k==last)n++;
   if(n<=0){const t=R.rnd(s)<.25?3:2;s.c[k]=t;ev.push({e:'gift',i:k,t});R.merge(B,s,k,t,ev);continue}
   const f=[];s.c.forEach((v,i)=>{if(!v)f.push(i)});if(k!=last&&f.length>1){const j=f[R.rnd(s)*f.length|0];s.c[k]=0;s.c[j]=MAG;s.mag[j]=n;ev.push({e:'fly',i:k,j})}else s.mag[k]=n}},
 goals(s,st){return st.goal.map(([t,n])=>({t,n,have:Math.min(n,s.made[t]||0),ok:(s.made[t]||0)>=n}))},
 swap(s,st){const h=s.hold;s.hold=s.q[0];if(h)s.q[0]=h;else{s.q.shift();s.q.push(R.draw(s,st))}},
 buy(s,p){if(s.bok<COST[p])return false;s.bok-=COST[p];s.q.unshift(p);return true},
 // 할미 입김: 낮은 것부터 쓸어 내고 하루를 늘린다
 breath(B,s,st){s.help=0;s.over=0;const o=[];s.c.forEach((v,i)=>{if(v)o.push([v==IMP||v==ROCK||v==SNOW?0:v==MAG?0:v>10&&v<20?v-9:v,i])});o.sort((a,b)=>a[0]-b[0]);const n=s.c.filter(v=>!v).length,k=Math.max(3,Math.min(9,10-n)),x=o.slice(0,k).map(v=>v[1]);for(const i of x){s.c[i]=0;delete s.mag[i]}if(st.moves)s.left+=15;return x},
 // 좋은 자리 찾기: 합쳐지는 것 먼저, 그다음 짝이 가까운 곳, 도깨비는 막는 쪽
 worth(B,c){let v=0,e=0;for(let i=0;i<c.length;i++){const t=c[i];if(!t){e++;continue}if(t<10||(t>10&&t<14)){const k=t<10?VAL[t]:[0,6,25,90][t-10];let m=0;for(const n of B[i].n){if(c[n]==t)m+=MB;else if(t<9&&c[n]==t+1)m+=.2;else if(!c[n])m+=.02}v+=k*(1+Math.min(m,1.1))}else if(t==IMP){let x=0;for(const n of B[i].n)if(!c[n])x++;v-=3+x*1.6}else if(t>=30)v-=5}return v+Math.min(e,16)*WE},
 hint(B,s){const p=s.q[0];let b=-1,bv=-1e9;for(let i=0;i<B.length;i++){if(!R.can(B,s,i,p))continue;const d=s.c.slice(),l=R.look(B,s,i,p);if(p==BAT)d[i]=d[i]==IMP?11:0;else if(!l.c)d[i]=p==ORB?1:p;const v=R.worth(B,l.c||d);if(v>bv){bv=v;b=i}}return b},
 stars(s,st){return s.over!=1?0:1+(s.left>=st.moves*.12)+(s.left>=st.moves*.28)}
};
if(typeof module!='undefined')module.exports={R,STAGES,FREE,ORB,BAT,IMP,MAG,ROCK,SNOW,NAMES,PTS,COST,setW:(w,b,m)=>{WE=w;MB=m;for(let i=2;i<10;i++)VAL[i]=VAL[i-1]*b}};

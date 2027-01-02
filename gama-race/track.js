// 길: 점을 이어 부드러운 고리로 만들고, 길 위 좌표(s 앞으로, d 오른쪽으로)를 쓴다
'use strict';
const TRACKS=[
{id:'dano',name:'단오 장터길',sub:'그네 아래를 지나 냇물을 뛰어넘어요',w:8.5,lv:1,
 pts:[[0,-70,0],[0,-20,0],[0,40,0],[8,92,1],[45,126,3],[92,124,5],[126,92,8],[122,46,11],[150,10,13],[192,-6,13],[207,-46,11],[176,-78,7],[132,-78,4.5],[98,-70,3],[72,-90,2],[74,-128,2],[46,-162,1.5],[10,-152,.6],[-3,-114,0]],
 jump:[[597,.5,0,1]],gap:[[604,620]],pad:[[120,0],[330,3.5],[404,-3],[580,0],[760,0]],box:[90,290,500,700],
 coin:[[40,-4,8],[170,4,8],[250,-4,7],[360,4,7],[460,-4,8],[545,0,7],[601,0,8],[690,3,6],[800,-3,7]],
 haz:[{k:'jang',s:205,d:0},{k:'jang',s:212,d:-4.5},{k:'cow',s:478,a:6,v:.55},{k:'cow',s:530,a:6,v:-.6},{k:'jang',s:735,d:0}]},
{id:'sea',name:'갈라진 바닷길',sub:'물벽 사이로 고래와 나란히 달려요',w:9,lv:2,
 pts:[[-60,-22,3],[0,-24,3],[60,-22,3],[112,-8,3],[138,32,-3],[128,76,-11],[94,100,-15],[62,132,-16],[72,176,-16],[112,202,-15],[106,246,-15],[60,262,-16],[12,236,-17],[-14,192,-17],[-50,166,-16],[-95,176,-14],[-132,146,-9],[-128,98,-9],[-96,62,-5],[-112,18,2],[-98,-12,3]],
 jump:[[178,.45,0,1],[690,.5,-3.5,.5]],gap:[],pad:[[165,0],[300,-3],[430,3],[560,0],[672,-3.5],[850,0]],box:[110,345,590,800],
 coin:[[30,4,8],[184,0,9],[260,-4,8],[400,4,8],[480,-4,8],[620,3,7],[698,-3.5,8],[760,4,8],[900,0,8]],
 haz:[{k:'crab',s:245,a:6.5,v:.8},{k:'crab',s:385,a:6.5,v:-.9},{k:'crab',s:395,a:6.5,v:.7},{k:'gey',s:520,d:-3.5,p:0},{k:'gey',s:532,d:3.5,p:.5},{k:'crab',s:655,a:6.5,v:.9},{k:'gey',s:745,d:0,p:.3}]},
{id:'snow',name:'눈 덮인 산길',sub:'얼음 굴을 지나, 잠든 산군은 깨우지 말아요',w:8.5,lv:2,
 pts:[[0,-62,0],[0,0,0],[6,58,2],[42,98,6],[90,98,11],[122,62,16],[160,40,21],[200,66,25],[206,116,28],[166,144,28],[114,150,25],[70,166,21],[28,190,17],[-22,186,14],[-52,148,11],[-44,104,9],[-76,74,7],[-112,40,4],[-106,-10,2],[-72,-36,1],[-66,-82,0],[-34,-110,0],[-5,-100,0]],
 jump:[[490,.55,0,1],[700,.4,3.5,.5]],gap:[[498,513]],pad:[[100,0],[250,3],[476,0],[590,-3],[684,3.5],[880,0]],box:[70,330,545,815],
 coin:[[30,-4,8],[150,4,8],[220,-4,8],[300,0,7],[420,0,10],[495,0,9],[620,3,8],[708,3.5,8],[770,-4,7],[900,4,8]],
 haz:[{k:'ball',s:200,d:-4,v:9,r:1},{k:'ball',s:280,d:3,v:9,r:1},{k:'sman',s:360,d:0},{k:'ball',s:570,d:3,v:10,r:1},{k:'ball',s:640,d:-3,v:10,r:1},{k:'sman',s:745,d:3},{k:'sman',s:752,d:-3}]},
{id:'star',name:'은하수 오작교',sub:'별을 밟고 까치 다리를 건너요',w:9,lv:3,night:1,
 pts:[[0,-62,10],[0,0,10],[0,58,12],[30,106,18],[84,112,25],[114,72,29],[86,28,29],[32,14,27],[-34,20,23],[-86,50,18],[-102,104,14],[-142,140,10],[-190,116,6],[-192,62,4],[-152,26,4],[-146,-24,5],[-110,-64,6],[-100,-114,8],[-56,-146,10],[-10,-122,10]],
 jump:[[318,.6,0,1],[585,.55,0,1]],gap:[[326,342],[593,609]],pad:[[95,0],[215,3],[302,0],[440,-3],[500,-3],[568,0],[700,0],[850,0]],box:[65,265,480,770],
 coin:[[30,0,8],[130,-4,8],[240,4,7],[322,0,10],[400,4,8],[520,-4,8],[589,0,10],[680,-4,8],[830,-4,8]],
 haz:[{k:'met',s:180,d:3,p:0},{k:'met',s:190,d:-3,p:.5},{k:'met',s:395,d:0,p:.2},{k:'met',s:520,d:3,p:.6},{k:'met',s:532,d:-3,p:.1},{k:'met',s:640,d:0,p:.4},{k:'met',s:810,d:3,p:.3},{k:'met',s:818,d:-3,p:.8}]}
];
class Track{
 constructor(def,mir){this.def=def;this.mir=mir?-1:1;const P=def.pts.map(p=>[p[0]*this.mir,p[2],p[1]]),n=P.length,raw=[];
  for(let i=0;i<n;i++){const p0=P[mod(i-1,n)],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];for(let k=0;k<60;k++){const t=k/60;raw.push([0,1,2].map(j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t*t*t)))}}
  const cum=[0];for(let i=1;i<=raw.length;i++){const a=raw[i-1],b=raw[i%raw.length];cum.push(cum[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]))}
  const L=cum[cum.length-1],N=this.N=Math.round(L);this.ds=L/N;this.L=L;this.w=def.w;const F=()=>new Float32Array(N*3);this.P=F();this.T=F();this.R=F();this.U=F();this.K=new Float32Array(N);let j=0;
  for(let i=0;i<N;i++){const s=i*this.ds;while(cum[j+1]<s)j++;const t=(s-cum[j])/(cum[j+1]-cum[j]),a=raw[j],b=raw[(j+1)%raw.length];for(let k=0;k<3;k++)this.P[i*3+k]=lerp(a[k],b[k],t)}
  const sm=(A,st,r)=>{for(let q=0;q<r;q++){const o=A.slice();for(let i=0;i<N;i++)for(let k=0;k<st;k++)A[i*st+k]=(o[mod(i-1,N)*st+k]+2*o[i*st+k]+o[(i+1)%N*st+k])/4}};sm(this.P,3,30);
  for(let i=0;i<N;i++){const a=mod(i-1,N)*3,b=(i+1)%N*3,v=[0,1,2].map(k=>this.P[b+k]-this.P[a+k]),l=Math.hypot(...v);for(let k=0;k<3;k++)this.T[i*3+k]=v[k]/l}
  for(let i=0;i<N;i++){const a=mod(i-1,N)*3,b=(i+1)%N*3,T=this.T,h1=Math.atan2(T[a],T[a+2]),h2=Math.atan2(T[b],T[b+2]);let d=h2-h1;d=mod(d+Math.PI,TAU)-Math.PI;this.K[i]=-d/(2*this.ds)}sm(this.K,1,40);
  this.B=this.K.map(k=>clamp(k*(def.night?13:8),-.42,.42));sm(this.B,1,60);
  for(let i=0;i<N;i++){const t=V3().fromArray(this.T,i*3),r=V3().crossVectors(t,V3(0,1,0)).normalize(),u=V3().crossVectors(r,t),b=this.B[i];/*오른쪽으로 굽으면 오른쪽이 낮다*/const R=r.clone().multiplyScalar(Math.cos(b)).addScaledVector(u,-Math.sin(b)),U=u.multiplyScalar(Math.cos(b)).addScaledVector(r,Math.sin(b));R.toArray(this.R,i*3);U.toArray(this.U,i*3)}
  // 빠른 길(상대 선수용)
  const line=this.K.map(k=>clamp(k*260,-1,1));sm(line,1,300);this.line=line.map((v,i)=>clamp(v*1.5,-1,1)*(this.w-3.4));
  this.gap=new Uint8Array(N);for(const g of def.gap)for(let i=g[0];i<g[1];i++)this.gap[i%N]=1;
  this.jumps=def.jump.map(j=>({s:j[0],h:1.75,d:j[2]*this.mir,hw:j[3]*this.w,len:7}));this.pads=def.pad.map(p=>({s:p[0],d:p[1]*this.mir}))}
 i(s){return mod(Math.floor(s/this.ds),this.N)}
 at(A,s){s=mod(s,this.L)/this.ds;const i=Math.floor(s)%this.N;return lerp(A[i],A[(i+1)%this.N],s-Math.floor(s))}
 // 자리와 세 방향
 frame(s,o){s=mod(s,this.L)/this.ds;const i=Math.floor(s)%this.N,f=s-Math.floor(s),a=i*3,b=(i+1)%this.N*3;for(const[k,A]of[['p',this.P],['t',this.T],['r',this.R],['u',this.U]])o[k].set(lerp(A[a],A[b],f),lerp(A[a+1],A[b+1],f),lerp(A[a+2],A[b+2],f));o.t.normalize();o.r.normalize();o.u.normalize();return o}
 pos(s,d,y,v){const f=this.frame(s,Track.F);return v.copy(f.p).addScaledVector(f.r,d).addScaledVector(f.u,y)}
 // 널판 위의 높이
 ramp(s,d){for(const j of this.jumps){const q=mod(s-j.s+this.L/2,this.L)-this.L/2;if(q>-3.5&&q<3.5&&Math.abs(d-j.d)<j.hw)return 1.75*Math.pow((q+3.5)/7,1.5)}return 0}
 near(x,z,y){let b=1e9,bi=0;const P=this.P;for(let i=0;i<this.N;i++){const q=(P[i*3]-x)**2+(P[i*3+2]-z)**2;if(q<b){b=q;bi=i}}return[Math.sqrt(b),bi]}
}
Track.F={p:0,t:0,r:0,u:0};
if(typeof THREE!='undefined')for(const k in Track.F)Track.F[k]=new THREE.Vector3();

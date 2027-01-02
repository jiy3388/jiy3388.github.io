// 바닷속 지도: 물인 곳의 거리장 하나로 지형, 부딪힘, 길찾기를 모두 만든다
'use strict';
const M={X0:-70,Y0:-178,W:140,H:184,C:.5};
M.NX=M.W/M.C+1;M.NY=M.H/M.C+1;
M.ZN=[{n:'앞바다',y:0,d:'햇살이 내려앉는 바다'},{n:'산호 정원',y:-31,d:'연산호가 꽃처럼 피는 곳'},{n:'가라앉은 배',y:-63,d:'보물과 상어가 있는 곳'},{n:'빛나는 골짜기',y:-99,d:'스스로 빛나는 것들의 바다'},{n:'용궁',y:-139,d:'바다 가장 깊은 집'}];
M.zone=y=>{let k=0;for(let i=1;i<5;i++)if(y<M.ZN[i].y)k=i;return k};
M.caps=[ // 굴: x1,y1,x2,y2,반지름
 [22,-14,24,-25,3.4],[24,-25,19,-37,3.2],[-10,-14,-13,-24,2.5],[-13,-24,-6,-36,2.6],
 [-44,-15,-51,-24,2.6],[-51,-24,-47,-29,3.6],[-47,-29,-36,-30,2.8],
 [36,-45,43,-50,3.4],[-28,-47,-33,-57,3.1],[-33,-57,-26,-68,3.2],[26,-50,33,-60,2.6],[33,-60,22,-70,2.7],
 [26,-82,36,-90,3.3],[36,-90,33,-102,3.0],[-50,-82,-54,-92,2.8],[-54,-92,-42,-106,2.7],
 [22,-109,8,-114,3.2],[-10,-116,-22,-112,3.0],[-34,-116,-24,-126,3.0],[20,-113,26,-126,2.7],[26,-126,14,-130,2.8],[-10,-129,8,-131,3.3],[8,-130,8,-143,2.9],
 [44,-152,56,-153,3.0],[-43,-107,-50,-112,2.9],[-46,-113,-38,-114,2.7]];
M.ells=[[6,-44,42,9.5],[-36,-43,14,7],[43.5,-51,6.5,5.5],[-12,-78,44,12],[28,-83,10,6],[30,-108,16,7],[2,-116,15,6.5],[-30,-114,13,8],[-50,-113,8,5],[-14,-128,15,5.5],[4,-153,45,12.5]];
M.rocks=[[-21,-9,3.4],[12,-9.5,2.2],[15.5,-12.5,2],[41,-9,4],[46,-12,3],[-2,-46,3.2],[22,-43,2.6],[-28,-43,2.4],[-36,-77,3],[14,-71,2.6],[26,-109,2],[-29,-113,2.2],[2,-117,1.8],[-27,-153,3],[36,-148,2.5]];
M.shaft=[[56,-153],[59,-140],[55,-124],[60,-106],[56,-88],[60,-70],[56,-52],[60,-34],[58,-9]];
M.floor=x=>-17.5-3*Math.sin(x*.07+1)-1.3*Math.sin(x*.19+2)+ss(48,64,Math.abs(x))*6;
M.noise=(()=>{const R=rng(11),p=new Float32Array(4096);for(let i=0;i<4096;i++)p[i]=R()*2-1;const h=(i,j)=>p[((i*73^j*151)%4096+4096)%4096];return(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v);return lerp(lerp(h(a,b),h(a+1,b),s),lerp(h(a,b+1),h(a+1,b+1),s),t)}})();
M.raw=(x,y)=>{
  const n=M.noise(x*.22,y*.22)*.9+M.noise(x*.6+40,y*.6)*.4,sm=(a,b,k)=>{const h=clamp(.5+.5*(a-b)/k);return lerp(b,a,h)+k*h*(1-h)};
  let d=Math.min(y-M.floor(x),64.5-Math.abs(x)+ss(-7,-2,y)*14);
  const seg=(ax,ay,bx,by,r)=>{const dx=bx-ax,dy=by-ay,h=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return r-Math.hypot(x-ax-h*dx,y-ay-h*dy)};
  for(const e of M.ells){const q=Math.hypot((x-e[0])/e[2],(y-e[1])/e[3]),g=Math.hypot((x-e[0])/e[2]**2,(y-e[1])/e[3]**2);d=sm(d,q<.02?e[3]:Math.min(e[3],q*(1-q)/g),1.2)}
  for(const c of M.caps)d=sm(d,seg(...c),1);
  for(const r of M.rocks)d=-sm(-d,r[2]-Math.hypot(x-r[0],(y-r[1])*1.15),.8);
  let s=-99;for(let i=1;i<M.shaft.length;i++)s=Math.max(s,seg(...M.shaft[i-1],...M.shaft[i],4.1));
  d=sm(d,s,.8);return d+n*ss(0,-3,y)};
M.build=()=>{const{NX,NY,C,X0,Y0}=M;M.D=new Float32Array(NX*NY);M.Z=new Float32Array(NX*NY);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=X0+i*C,y=Y0+j*C,d=M.raw(x,y),k=j*NX+i;M.D[k]=d;
   const r1=M.noise(x*.16+9,y*.24),r2=1-Math.abs(M.noise(x*.42,y*.5+30)),r3=M.noise(x*1.1,y*1.3);
   M.Z[k]=d>0?-(.9*d+.11*Math.min(d,20)**2)*(1+1.3*ss(2,7,d)*ss(-34,-24,y))-(r1*1.3+r2*.9+r3*.3)*ss(.4,5,d)*(1+d*.06):2.5*(1-Math.exp(1.15*d))+(r2*.5+r3*.28)*ss(0,-1.5,d)}
  // 길찾기 격자 (1m)
  M.gw=M.W+1;M.gh=M.H+1;M.pass=new Uint8Array(M.gw*M.gh);for(let j=0;j<M.gh;j++)for(let i=0;i<M.gw;i++){const x=X0+i,y=Y0+j;let sh=0;for(let q=1;q<M.shaft.length;q++){const a=M.shaft[q-1],b=M.shaft[q];if(y<=Math.max(a[1],b[1])&&y>=Math.min(a[1],b[1])&&y<-17){const t=(y-a[1])/((b[1]-a[1])||1);if(Math.abs(x-lerp(a[0],b[0],t))<6&&x>50)sh=1}}M.pass[j*M.gw+i]=y>.5||M.d(x,y)<.75?0:sh?2:1}
  M.up=M.field(null)};
M.s=(A,x,y)=>{const u=clamp((x-M.X0)/M.C,0,M.NX-1.001),v=clamp((y-M.Y0)/M.C,0,M.NY-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*M.NX+i;return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+M.NX]*(1-a)+A[k+M.NX+1]*a)*b};
M.d=(x,y)=>M.s(M.D,x,y);M.z=(x,y)=>M.s(M.Z,x,y);
M.g=(x,y)=>{const e=.35,a=M.d(x+e,y)-M.d(x-e,y),b=M.d(x,y+e)-M.d(x,y-e),l=Math.hypot(a,b)||1;return[a/l,b/l]};
M.n=(x,y)=>{const e=.5,a=(M.z(x+e,y)-M.z(x-e,y))/(2*e),b=(M.z(x,y+e)-M.z(x,y-e))/(2*e);return V3(-a,-b,1).normalize()};
M.cell=(x,y)=>{let i=Math.round(x-M.X0),j=Math.round(Math.min(y,0)-M.Y0);if(M.pass[j*M.gw+i])return j*M.gw+i;let best=-1,bd=99;for(let q=-3;q<=3;q++)for(let p=-3;p<=3;p++){const a=i+p,b=j+q;if(a<0||b<0||a>=M.gw||b>=M.gh||!M.pass[b*M.gw+a])continue;const d=p*p+q*q;if(d<bd){bd=d;best=b*M.gw+a}}return best};
// 목표(없으면 수면)까지 헤엄 거리
M.field=(t,op)=>{const N=M.gw*M.gh,F=new Float32Array(N).fill(1e6),W=M.gw;let cur=[];const B=[];const add=(k,d)=>{const b=Math.round(d*2);(B[b]=B[b]||[]).push(k)};
  if(t){const k=M.cell(t[0],t[1]);if(k<0)return F;F[k]=0;add(k,0)}else for(let i=0;i<W;i++){const k=(-M.Y0)*W+i;if(M.pass[k]){F[k]=0;add(k,0)}}
  for(let b=0;b<B.length;b++){const L=B[b];if(!L)continue;for(let q=0;q<L.length;q++){const k=L[q],f=F[k];if(Math.round(f*2)<b)continue;const x=k%W,y=k/W|0;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=M.gh)continue;const n=Y*W+X;if(!M.pass[n]||M.pass[n]==2&&!op)continue;const c=f+(dx&&dy?1.5:1);if(c<F[n]){F[n]=c;add(n,c)}}}}return F};
M.dist=(F,x,y)=>{const k=M.cell(x,y);return k<0?1e6:F[k]};
M.dir=(F,x,y,n=6)=>{let k=M.cell(x,y);if(k<0)return null;const W=M.gw;for(let s=0;s<n&&F[k]>0;s++){let b=k;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const m=k+dy*W+dx;if(F[m]<F[b])b=m}if(b==k)break;k=b}const X=k%W+M.X0,Y=(k/W|0)+M.Y0,dx=X-x,dy=Y-y,l=Math.hypot(dx,dy);return l<.3?[0,1,0]:[dx/l,dy/l,l]};

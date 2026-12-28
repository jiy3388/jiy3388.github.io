/* 물리와 붙이기. 화면과 분리되어 있어 화면 없이도 돌아간다 */
'use strict';
const _a=new V3(),_b=new V3(),_c=new V3(),_d=new V3(),_q=new Q4(),_q2=new Q4(),UP=new V3(0,1,0);
const STAIRS=[[[-54.67,-14.75],[-50.54,-16.52],[-48.58,-12.39],[-52.71,-10.23]],[[-15.54,18.88],[-10.96,19.96],[-9.54,12.78],[-13.28,11.7]],[[.64,-16.72],[3.25,-17.9],[6.39,-11.55],[3.54,-10.23]],[[54.48,-3.54],[51.33,-7.38],[45.63,-3.05],[46.5,1.0]]];
class World{
 constructor(o){this.lv=o.levels.sort((a,b)=>a.c-b.c);this.stairs=!!o.stairs;this.hgt=o.hgt;this.base=o.base??0;this.out=new V3();this.gn=new V3(0,1,0);this.bound=o.bound;
  this.sq=STAIRS.map((q,s)=>{const m=(i,j)=>[(q[i][0]+q[j][0])/2,(q[i][1]+q[j][1])/2],o0=m(0,1),o1=m(3,2),l=m(0,3),r=m(1,2);return {o:[(l[0]+r[0]+o0[0]+o1[0])/4,(l[1]+r[1]+o0[1]+o1[1])/4],U:[r[0]-l[0],r[1]-l[1]],V:[o1[0]-o0[0],o1[1]-o0[1]],flip:s===0||s===2};});}
 level(y){const l=this.lv;let b=l[0];for(const e of l)if(e.c<=y+.35&&e.c>=b.c)b=e;return b;}
 /* 벽까지의 거리와 방향 */
 raw(g,x,z){let u=(x-g.x0)/g.s-.5,v=(z-g.z0)/g.s-.5;u=clamp(u,0,g.w-1.001);v=clamp(v,0,g.h-1.001);const i=u|0,j=v|0,a=u-i,b=v-j,k=j*g.w+i,A=g.a;return((A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+g.w]*(1-a)+A[k+g.w+1]*a)*b)*g.k;}
 wall(x,z,y){const g=this.hgt?this.lv[0].sdf:this.level(y).sdf;return g?this.raw(g,x,z):99;}
 wallN(x,z,y){const g=this.hgt?this.lv[0].sdf:this.level(y).sdf,e=g.s;const a=this.raw(g,x+e,z)-this.raw(g,x-e,z),b=this.raw(g,x,z+e)-this.raw(g,x,z-e),l=Math.hypot(a,b)||1;return this.out.set(a/l,0,b/l);}
 stair(x,z){for(const s of this.sq){const dx=x-s.o[0],dy=-z-s.o[1],D=s.U[0]*s.V[1]-s.U[1]*s.V[0];let u=(dx*s.V[1]-dy*s.V[0])/D+.5,v=(s.U[0]*dy-s.U[1]*dx)/D+.5;if(u>-.03&&u<1.03&&v>-.05&&v<.74){if(s.flip)u=1-u;return [u,v];}}return null;}
 /* 바닥 높이 */
 gy(x,z,y){if(this.hgt){const g=this.hgt;if(x<g.x0||z<g.z0||x>g.x0+g.w*g.s||z>g.z0+g.h*g.s)return this.base;return this.raw(g,x,z);}
  if(this.stairs){const s=this.stair(x,z);if(s){const [u,v]=s,t=clamp((.72-v)/.52);let r=-1e9,lo=1e9;const top=this.lv[this.lv.length-1],Y=y+.35;const try_=h=>{if(h<=Y&&h>r)r=h;if(h<lo)lo=h;};for(const l of this.lv){const up=l!==top;if(v<.2){if(up)try_(l.c+FH/2);}else if(u<.5)try_(up?l.c+t*FH/2:l.c);else if(up)try_(l.c+FH-t*FH/2);if(l===this.lv[0]&&l.f>0&&v>=.2&&u>=.5)try_(l.c-t*FH/2);}if(r<-1e8)r=lo;return r;}}
  return this.level(y).c;}
 gnorm(x,z,y,e){const a=this.gy(x+e,z,y)-this.gy(x-e,z,y),b=this.gy(x,z+e,y)-this.gy(x,z-e,y);return this.gn.set(-a,2*e,-b).normalize();}
}
const ST={IDLE:0,STUCK:1,FALL:2,GONE:3,MOVE:4};
class Item{
 constructor(k,x,y,z,ry=0,sc=1,o={}){this.k=k;const m=Models.m[k];this.m=m;this.sc=sc;this.p=new V3(x,y,z);this.q=new Q4().setFromAxisAngle(UP,ry);if(o.rx||o.rz){_q.setFromEuler(new THREE.Euler(o.rx||0,0,o.rz||0));this.q.multiply(_q);}this.ry=ry;this.size=(o.size??m.size)*(o.size?1:sc);this.vol=m.vol*sc**3*(o.fill||1);this.r=m.r*sc;this.st=ST.IDLE;this.fixed=o.fixed;this.tint=o.tint;this.tag=o.tag;this.kids=null;this.wob=0;this.lock=0;this.o=o;this.c=new V3();this.ctr();this.v=null;}
 ctr(){const c=this.m.c,s=this.sc;return this.c.set(c[0]*s,c[1]*s,c[2]*s).applyQuaternion(this.q).add(this.p);}
}
/* 공간 칸 나누기 */
class Grid{constructor(s){this.s=s;this.m=new Map();}
 key(i,j){return i*73856093^j*19349663;}
 add(it){const r=it.r,s=this.s,a=Math.floor((it.c.x-r)/s),b=Math.floor((it.c.x+r)/s),c=Math.floor((it.c.z-r)/s),d=Math.floor((it.c.z+r)/s);it.cells=[];for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const k=this.key(i,j);let l=this.m.get(k);if(!l)this.m.set(k,l=[]);l.push(it);it.cells.push(k);}}
 del(it){if(it.cells)for(const k of it.cells){const l=this.m.get(k),i=l.indexOf(it);if(i>=0){l[i]=l[l.length-1];l.pop();}}it.cells=null;}
 near(x,z,r,out){out.length=0;const s=this.s,a=Math.floor((x-r)/s),b=Math.floor((x+r)/s),c=Math.floor((z-r)/s),d=Math.floor((z+r)/s),t=++Grid.t;for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=this.m.get(this.key(i,j));if(l)for(const it of l)if(it.gt!==t){it.gt=t;out.push(it);}}return out;}}
Grid.t=0;
const PICK=.82,GROW=.62;
class Ball{
 constructor(sim,x,y,z,D,o={}){this.sim=sim;this.R=this.Rt=D/2;this.vol=4/3*Math.PI*this.R**3;this.p=new V3(x,y+this.R,z);this.v=new V3();this.q=new Q4();this.stuck=[];this.ground=true;this.air=0;this.sq=0;this.sqv=0;this.charge=0;this.dash=0;this.lump=0;this.fwd=new V3(0,0,-1);this.in={x:0,z:0,b:false};this.was=false;this.slam=false;this.inv=0;this.me=!!o.me;this.perk=o.perk||{};this.count=0;this.hold=0;this.grow=o.grow||1;this.spd=1;}
 get D(){return this.R*2;}
 vmax(){return 5.6*Math.pow(this.R,.66)*(this.perk.spd||1)*this.spd;}
 grav(){return 24*Math.pow(this.R,.72);}
 canPick(it){return !it.fixed&&it.size<=this.Rt*2*PICK&&it.lock<=0;}
 step(dt){const n=Math.min(6,Math.max(1,Math.ceil(this.v.length()*dt/(this.R*.45))));for(let i=0;i<n;i++)this.sub(dt/n);}
 sub(dt){const S=this.sim,W=S.world,p=this.p,v=this.v,I=this.in,R=this.R,vm=this.vmax(),g=this.grav();this.inv=Math.max(0,this.inv-dt);this.dash=Math.max(0,this.dash-dt);
  // 단추: 누르면 납작, 떼면 튀어 오름, 공중에서 누르면 내려찍기
  if(I.b&&!this.was){if(this.ground||this.air<.12)this.hold=1e-6;else if(!this.slam&&this.air>.12){this.slam=true;v.y=-Math.sqrt(g*R)*3.4;v.x*=.35;v.z*=.35;S.ev('slamStart',this);}}
  if(this.hold>0){this.hold+=dt;this.charge=clamp(this.hold/.55);if(!I.b){const c=.25+.75*this.charge,m=Math.hypot(I.x,I.z);if(m>.15)_a.set(I.x/m,0,I.z/m);else _a.copy(this.fwd);v.x+=_a.x*vm*(.35+1.0*c);v.z+=_a.z*vm*(.35+1.0*c);const hs=Math.hypot(v.x,v.z),mx=vm*(1.15+.9*c);if(hs>mx){v.x*=mx/hs;v.z*=mx/hs;}v.y=Math.sqrt(2*g*R*(.5+2.5*c*(this.perk.jump||1)));this.ground=false;this.air=.13;this.dash=.45+.5*c;this.hold=0;this.charge=0;this.sqv=5;S.ev('jump',this,c);}}
  this.was=I.b;
  const m=Math.min(1,Math.hypot(I.x,I.z)),ctl=this.ground?1:.45,slow=this.hold>0?.45:1;
  if(m>.05){const tx=I.x*vm*slow,tz=I.z*vm*slow,a=vm/.42*ctl*dt,dx=tx-v.x,dz=tz-v.z,d=Math.hypot(dx,dz),hs=Math.hypot(v.x,v.z);const over=hs>vm*slow*1.02&&(v.x*tx+v.z*tz)>0;const aa=over?a*.55:a;if(d>aa){v.x+=dx/d*aa;v.z+=dz/d*aa;}else{v.x=tx;v.z=tz;}const f=damp(0,1,9,dt);this.fwd.x+=(I.x/m-this.fwd.x)*f;this.fwd.z+=(I.z/m-this.fwd.z)*f;this.fwd.normalize();}
  else if(this.ground){const k=Math.exp(-2.2*dt);v.x*=k;v.z*=k;}
  v.y-=g*dt;p.addScaledVector(v,dt);
  // 바닥
  const Re=R*(1-.0*this.charge)+this.lump,gh=W.gy(p.x,p.z,p.y-R*.6);this.gh=gh;let gr=false;
  if(p.y-Re<gh){const im=-v.y;p.y=Math.max(p.y,Math.min(gh+Re,p.y+Math.max(R*.5,vm*dt*2)));if(p.y<gh+Re*.4)p.y=gh+Re;gr=true;this.land(im,g);const e=Math.max(R*.5,.02);const n=W.gnorm(p.x,p.z,p.y-R*.6,e);if(n.y<.999&&n.y>.3){v.x+=n.x*g*.45*dt;v.z+=n.z*g*.45*dt;const vn=v.dot(n);if(vn<0)v.addScaledVector(n,-vn);}}
  // 벽
  const wd=W.wall(p.x,p.z,p.y-R*.6);if(wd<R*.97){const n=W.wallN(p.x,p.z,p.y-R*.6),nx=n.x,nz=n.z;const push=Math.min(R*.97-wd,R*.6+.02);p.x+=nx*push;p.z+=nz*push;const vn=v.x*nx+v.z*nz;if(vn<0){v.x-=vn*nx*1.25;v.z-=vn*nz*1.25;if(-vn>vm*.8)this.bump(-vn/vm,_d.set(nx,0,nz),null);}}
  if(W.bound){const b=W.bound,r=Math.hypot(p.x-b[0],p.z-b[1]);if(r>b[2]){const nx=(b[0]-p.x)/r,nz=(b[1]-p.z)/r;p.x+=nx*(r-b[2]);p.z+=nz*(r-b[2]);const vn=v.x*nx+v.z*nz;if(vn<0){v.x-=vn*nx;v.z-=vn*nz;}S.ev('edge',this);}}
  // 물건
  const L=S.grid.near(p.x,p.z,R*1.15,S.tmp);for(let i=0;i<L.length;i++){const it=L[i];if(it.st===ST.STUCK||it.st===ST.GONE)continue;_a.subVectors(p,it.c);const rr=R*1.06+it.r;if(_a.lengthSq()>rr*rr)continue;this.touch(it,vm)&&(gr=true);}
  if(gr){this.ground=true;this.air=0;}else{this.air+=dt;if(this.air>.08)this.ground=false;}
  // 구르기
  const hs=Math.hypot(v.x,v.z);if(hs>1e-4){_a.set(v.z/hs,0,-v.x/hs);_q.setFromAxisAngle(_a,hs*dt/Math.max(Re,1e-3)*(this.ground?1:.7));this.q.premultiply(_q).normalize();}
  // 울퉁불퉁
  let lu=0;if(this.stuck.length&&this.ground){_q.copy(this.q).invert();_b.set(0,-1,0).applyQuaternion(_q);for(let i=Math.max(0,this.stuck.length-90);i<this.stuck.length;i++){const s=this.stuck[i],d=s.lp.x*_b.x+s.lp.y*_b.y+s.lp.z*_b.z;if(d>s.ll*.75){const e=d+s.rm*.55-R;if(e>lu)lu=e;}}}
  this.lump=damp(this.lump,Math.min(lu,R*.22)*(this.perk.smooth?.3:1),14,dt);
  this.R=damp(this.R,this.Rt,5,dt);
  // 찌그러짐 용수철
  const tg=this.hold>0?-.34*this.charge:this.ground?0:clamp(Math.abs(v.y)/(Math.sqrt(g*R)*4),0,.16);this.sqv+=((tg-this.sq)*190-this.sqv*13)*dt;this.sq=clamp(this.sq+this.sqv*dt,-.45,.4);
 }
 land(im,g){const v=this.v,k=im/Math.sqrt(g*this.R);if(this.slam){this.slam=false;this.sqv=-9;v.y=Math.sqrt(2*g*this.R*.35);this.sim.ev('slam',this);this.sim.slam(this);return;}if(k>1.2){v.y=im*.22;this.sqv-=clamp(k*2.2,0,7);this.sim.ev('land',this,k);}else v.y=0;}
 /* 물건에 닿음. 위에 올라섰으면 참 */
 touch(it,vm){const p=this.p,R=this.R,cols=it.m.cols,s=it.sc;_q.copy(it.q).invert();_a.subVectors(p,it.p).applyQuaternion(_q);let best=1e9,bx=0,by=0,bz=0,ins=null;
  for(const c of cols){const x=clamp(_a.x,c[0]*s,c[3]*s),y=clamp(_a.y,c[1]*s,c[4]*s),z=clamp(_a.z,c[2]*s,c[5]*s),d=(x-_a.x)**2+(y-_a.y)**2+(z-_a.z)**2;if(d<best){best=d;bx=x;by=y;bz=z;ins=d<1e-12?c:null;}}
  const pk=this.canPick(it);if(best>(pk?R*1.03:R)**2)return false;
  if(pk){this.stick(it);return false;}
  const d=Math.sqrt(best);let pen;if(ins){const c=ins,o=[[_a.x-c[0]*s,-1,0,0],[c[3]*s-_a.x,1,0,0],[c[4]*s-_a.y,0,1,0],[_a.z-c[2]*s,0,0,-1],[c[5]*s-_a.z,0,0,1]].sort((a,b)=>a[0]-b[0])[0];_b.set(o[1],o[2],o[3]);pen=o[0]+R;}else{_b.set(_a.x-bx,_a.y-by,_a.z-bz).divideScalar(d);pen=R-d;}
  _b.applyQuaternion(it.q);const v=this.v,vn=v.dot(_b);p.addScaledVector(_b,Math.min(pen,R));if(vn<0){v.addScaledVector(_b,-vn*(_b.y>.6?1:1.3));if(_b.y>.6)this.land(-vn,this.grav());else if(-vn>vm*.62)this.bump(-vn/vm,_d.copy(_b),it);}
  if(!it.fixed&&vn<-vm*.12&&it.wob<=.2){it.wob=1;this.sim.wake(it);this.sim.ev('nudge',this,it);}if(it.ai)it.ai.hit&&it.ai.hit(this);return _b.y>.5;}
 stick(it){const S=this.sim;S.grid.del(it);if(it.kids)S.release(it);if(it.ai&&it.ai.dead)it.ai.dead(this);it.st=ST.STUCK;it.owner=this;_q.copy(this.q).invert();const c=it.c;_a.subVectors(c,this.p);const h=it.m.h,mn=Math.min(h[0],h[1],h[2])*it.sc,len=_a.length()||1e-6,L=Math.min(len,this.R*.97+mn*.55);_a.multiplyScalar(L/len);it.lp=_a.clone().applyQuaternion(_q);it.ll=L;it.rm=Math.cbrt(h[0]*h[1]*h[2])*it.sc;it.lq=_q2.copy(_q).multiply(it.q).clone();this.stuck.push(it);this.count++;
  this.vol+=it.vol*GROW*this.grow;this.Rt=Math.cbrt(this.vol*3/(4*Math.PI));this.sqv+=clamp(it.size/this.D*2.4,.2,2);S.ev('stick',this,it);
  // 너무 많거나 떡 속에 묻힌 것은 치운다
  const mx=S.maxStuck;while(this.stuck.length>mx){const o=this.stuck.shift();o.st=ST.GONE;S.ev('gone',this,o);}}
 bump(k,n,it){if(this.inv>0)return;this.inv=.7;const cnt=Math.min(this.stuck.length,Math.round(clamp((k-.65)*6,0,4)*(this.perk.hold||1)));this.lose(cnt,n);this.sqv-=6;this.sim.ev('bump',this,{k,n,it,cnt});}
 lose(n,dir){const S=this.sim;for(let i=0;i<n&&this.stuck.length;i++){const it=this.stuck.pop();_a.copy(it.lp).applyQuaternion(this.q);it.c.copy(this.p).addScaledVector(_a,1.1);it.q.copy(this.q).multiply(it.lq);const c=it.m.c,s=it.sc;_b.set(c[0]*s,c[1]*s,c[2]*s).applyQuaternion(it.q);it.p.copy(it.c).sub(_b);const vs=this.vmax()*.7;it.v=new V3(_a.x/it.ll*vs*.6+dir.x*vs,Math.sqrt(this.grav()*this.R)*(1+Math.random()),_a.z/it.ll*vs*.6+dir.z*vs);it.w=new V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(12);it.lock=.9;it.st=ST.FALL;it.owner=null;it.fl=this.R;S.falls.push(it);S.grid.add(it);this.vol=Math.max(this.vol*.8,this.vol-it.vol*GROW*this.grow*.6);S.ev('unstick',this,it);}this.Rt=Math.cbrt(this.vol*3/(4*Math.PI));}
}
class Sim{
 constructor(o){this.world=o.world;this.grid=new Grid(o.cell||1);this.items=[];this.falls=[];this.movers=[];this.wobs=[];this.balls=[];this.tmp=[];this.t=0;this.h=o.on||(()=>{});this.maxStuck=o.maxStuck||240;this.rng=new Rng(o.seed||7);}
 ev(t,a,b){this.h(t,a,b);}
 add(k,x,y,z,ry,sc,o){const it=k instanceof Item?k:new Item(k,x,y,z,ry,sc,o);it.id=this.items.length;this.items.push(it);this.grid.add(it);if(it.o.on){(it.o.on.kids??=[]).push(it);}return it;}
 mover(it,ai){it.ai=ai;it.st=ST.MOVE;ai.it=it;this.movers.push(it);ai.init&&ai.init(this);return it;}
 wake(it){if(it.st===ST.IDLE&&!this.wobs.includes(it))this.wobs.push(it);}
 release(it){for(const k of it.kids)if(k.st===ST.IDLE||k.st===ST.MOVE){if(k.ai)continue;k.v=new V3((Math.random()-.5)*.6,.4,(Math.random()-.5)*.6);k.w=new V3((Math.random()-.5)*3,(Math.random()-.5)*3,(Math.random()-.5)*3);k.st=ST.FALL;k.fl=0;this.falls.push(k);this.ev('fall',null,k);}it.kids=null;}
 /* 내려찍기: 둘레의 작은 것을 끌어당기고 큰 것은 흔든다 */
 slam(b){const r=b.R*(4.2*(b.perk.slam||1)),L=[...this.grid.near(b.p.x,b.p.z,r,[])];for(const it of L){const d=Math.hypot(it.c.x-b.p.x,it.c.z-b.p.z)-it.r*.5;if(d>r||Math.abs(it.c.y-b.p.y)>b.R*3||it.st===ST.STUCK||it.st===ST.GONE)continue;if(b.canPick(it)&&d<r*.9){this.pull(it,b);}else if(!it.fixed){it.wob=1;this.wake(it);if(it.kids)this.release(it);}if(it.ai&&it.ai.stun)it.ai.stun(1.6);}}
 pull(it,b){if(it.ai&&it.ai.nopull)return;if(it.kids)this.release(it);it.st=ST.FALL;it.pull=b;it.pt=0;it.v=new V3(0,Math.sqrt(b.grav()*b.R)*.9,0);it.w=new V3(4,5,3);this.falls.push(it);this.ev('fall',null,it);}
 step(dt){this.t+=dt;for(const b of this.balls)b.step(dt);
  for(let i=this.falls.length-1;i>=0;i--){const it=this.falls[i];if(it.st!==ST.FALL){this.falls.splice(i,1);continue;}it.lock-=dt;const g=it.pull?it.pull.grav():Math.max(9.8*Math.pow(Math.max(it.r,.01),.35),it.fl?24*Math.pow(it.fl,.72):0);
   if(it.pull){it.pt+=dt;const b=it.pull;_a.subVectors(b.p,it.c);const d=_a.length();const sp=(b.vmax()*1.2+b.R*4)*Math.min(1,it.pt*3);it.v.lerp(_a.multiplyScalar(sp/d),1-Math.exp(-7*dt));if(b.canPick(it)&&d<b.R*1.1+it.r*.4){it.pull=null;b.stick(it);this.falls.splice(i,1);continue;}if(it.pt>2.5)it.pull=null;}
   else it.v.y-=g*dt;
   it.c.addScaledVector(it.v,dt);if(it.w){_a.copy(it.w);const a=_a.length();if(a>.01){_q.setFromAxisAngle(_a.divideScalar(a),a*dt);it.q.premultiply(_q);}}
   const gh=this.world.gy(it.c.x,it.c.z,it.c.y),mn=Math.min(...it.m.h)*it.sc;let rest=false;if(!it.pull&&it.c.y-mn<gh&&it.v.y<0){it.c.y=gh+mn;it.v.y*=-.32;it.v.x*=.55;it.v.z*=.55;it.w&&it.w.multiplyScalar(.5);if(Math.abs(it.v.y)<g*.06)rest=true;const wd=this.world.wall(it.c.x,it.c.z,it.c.y);if(wd<mn){const n=this.world.wallN(it.c.x,it.c.z,it.c.y);it.c.x+=n.x*(mn-wd);it.c.z+=n.z*(mn-wd);}}
   const c=it.m.c,s=it.sc;_b.set(c[0]*s,c[1]*s,c[2]*s).applyQuaternion(it.q);it.p.copy(it.c).sub(_b);this.grid.del(it);this.grid.add(it);it.moved=true;
   if(rest){it.st=ST.IDLE;it.lock=Math.min(it.lock,.2);it.lock=0;this.falls.splice(i,1);this.ev('rest',null,it);}}
  for(let i=this.wobs.length-1;i>=0;i--){const it=this.wobs[i];it.wob-=dt*1.8;it.moved=true;if(it.wob<=0||it.st!==ST.IDLE){it.wob=0;this.wobs.splice(i,1);this.ev('rest',null,it);}}
  for(const it of this.movers)if(it.st===ST.MOVE){it.ai.step(dt,this,it);it.ctr();this.grid.del(it);this.grid.add(it);it.moved=true;if(it.lock>0)it.lock-=dt;}
  if(this.movers.length&&(this.frame=(this.frame||0)+1)%120===0)this.movers=this.movers.filter(i=>i.st===ST.MOVE);
 }
}
/* ───── 움직이는 녀석들의 머리 ───── */
class Walker{ // 어슬렁, 도망, 쫓기
 constructor(o={}){Object.assign(this,{spd:.3,range:2,mode:'flee',hop:.3,see:6},o);this.t=Math.random()*9;this.dir=Math.random()*TAU;this.st=0;}
 init(S){this.home=this.it.p.clone();}
 stun(t){this.st=t;}
 step(dt,S,it){this.t+=dt;if(this.st>0){this.st-=dt;it.q.setFromAxisAngle(UP,this.st*14);return;}const b=S.player;let sp=this.spd,want=null;if(b&&b.p){const dx=b.p.x-it.p.x,dz=b.p.z-it.p.z,d=Math.hypot(dx,dz)-b.R,near=d<this.see*Math.max(it.r,b.R*.35)&&Math.abs(b.p.y-b.R-it.p.y)<b.R*2+it.r*3;const big=b.canPick(it);if(near){if(big&&this.mode!=='idle'){want=Math.atan2(-dx,-dz);sp*=2.1;this.scare=.6;if(!this.seen){this.seen=1;S.ev('scare',b,it);}}else if(this.mode==='chase'){want=Math.atan2(dx,dz);sp*=1.7;if(d<it.r*1.1&&b.inv<=0){b.inv=1;_d.set(dx,0,dz).normalize();b.lose(Math.min(2,b.stuck.length),_d);b.v.addScaledVector(_d,b.vmax()*.6);b.sqv-=5;S.ev('attack',b,it);}}}else this.seen=0;}
  if(want===null){if(this.t>1.6){this.t=0;const hx=this.home.x-it.p.x,hz=this.home.z-it.p.z;this.dir=Math.hypot(hx,hz)>this.range?Math.atan2(hx,hz):Math.random()*TAU;this.pause=Math.random()<.35?1:0;}want=this.dir;if(this.pause)sp=0;}
  const w=S.world.wall(it.p.x,it.p.z,it.p.y);if(w<it.r*1.2){const n=S.world.wallN(it.p.x,it.p.z,it.p.y);want=Math.atan2(n.x+Math.sin(want)*.5,n.z+Math.cos(want)*.5);it.p.x+=n.x*Math.max(0,it.r*.6-w);it.p.z+=n.z*Math.max(0,it.r*.6-w);this.dir=want;}
  it.ry+=wrapA(want-it.ry)*Math.min(1,dt*7);const s=sp*(it.sc||1);it.p.x+=Math.sin(it.ry)*s*dt;it.p.z+=Math.cos(it.ry)*s*dt;this.ph=(this.ph||0)+dt*(sp>0?sp/it.r*2.2:2);const hy=Math.abs(Math.sin(this.ph))*(sp>0?this.hop:.03)*it.r;const gy=S.world.gy(it.p.x,it.p.z,it.p.y+.1);if(!this.fly)it.p.y=gy+hy;else{const T=gy+(this.scare>0?this.fly*it.r:0);it.p.y=damp(it.p.y,T+hy,3,dt);if(this.scare>0)this.scare-=dt*.35;}
  it.q.setFromAxisAngle(UP,it.ry);_q.setFromAxisAngle(_a.set(0,0,1),Math.sin(this.ph)*(sp>0?.13:.04));it.q.multiply(_q);}
}
class Driver{ // 정해진 길을 빙빙 도는 탈것
 constructor(path,spd,o={}){this.path=path;this.spd=spd;this.s=o.s||0;Object.assign(this,o);const L=this.L=[0];for(let i=1;i<=path.length;i++){const a=path[i-1],b=path[i%path.length];L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}}
 stun(t){this.w=t;}
 step(dt,S,it){if(this.w>0){this.w-=dt;return;}this.s=(this.s+this.spd*dt)%this.L[this.L.length-1];let i=1;while(this.L[i]<this.s)i++;const a=this.path[i-1],b=this.path[i%this.path.length],t=(this.s-this.L[i-1])/(this.L[i]-this.L[i-1]);it.p.x=a[0]+(b[0]-a[0])*t;it.p.z=a[1]+(b[1]-a[1])*t;const w=Math.atan2(b[0]-a[0],b[1]-a[1]);it.ry+=wrapA(w-it.ry)*Math.min(1,dt*4);it.p.y=(this.y||0)+S.world.gy(it.p.x,it.p.z,it.p.y)+(this.bob?Math.sin(S.t*2+this.s)*this.bob:Math.abs(Math.sin(this.s*3))*.02);it.q.setFromAxisAngle(UP,it.ry);}
}

// 경주 규칙: 그림과 상관없이 혼자 돌아간다
'use strict';
const CHAR={bun:{n:'꽃분이',v:'꽃가마',sp:0,ac:.1,tn:.06,w:1},tig:{n:'어흥이',v:'떡시루',sp:.022,ac:-.12,tn:-.05,w:1.5},rab:{n:'달토끼',v:'초승달',sp:-.012,ac:.22,tn:.1,w:.8},dok:{n:'돌쇠',v:'가마솥',sp:.016,ac:-.04,tn:-.02,w:1.35},tur:{n:'별주부',v:'거북선',sp:.01,ac:0,tn:0,w:1.25},mag:{n:'까치',v:'날갓',sp:-.004,ac:.14,tn:.04,w:.75}};
const ITEM={chili:'매운 고추',chili3:'고추 세 개',top:'팽이',tteok:'찰떡',kite:'방패연',gong:'꽹과리',moon:'보름달'};
const CC=[{n:'느긋하게',v:27,ai:.865},{n:'신나게',v:32,ai:.93},{n:'번개처럼',v:37,ai:.975}];
const LV=[.5,1.15,2],BT=[.6,1.05,1.7];
class Race{
 constructor(tr,o){this.tr=tr;this.o=o;this.t=-3.6;this.ev=[];this.R=rng(o.seed||7);this.laps=o.laps||3;this.L=tr.L;this.cc=CC[o.cc||0];this.top=this.cc.v;this.K=o.racers.map((r,i)=>this.kart(r,i,o.racers.length));this.pr=[];this.tt=[];this.fin=0;
  this.box=[];if(!o.solo)for(const s of tr.def.box)for(const d of[-.66,-.22,.22,.66])this.box.push({s,d:d*tr.w,off:0});
  this.coin=[];for(const[s,d,n]of tr.def.coin)for(let i=0;i<n;i++){const j=tr.jumps.find(j=>Math.abs(j.s-s)<12);this.coin.push({s:s+i*(j?2.9:2.6),d:d*tr.mir,y:j?1.1+4.2*Math.sin(Math.min(1,(i+.6)/n)*Math.PI):.9,off:0})}
  this.haz=tr.def.haz.map((h,i)=>Object.assign({i,d:0,y:0,off:0},h,{d:(h.d||0)*tr.mir,s0:h.s}))}
 kart(r,i,n){const c=CHAR[r.c];return{i,c:r.c,ai:r.ai,sk:r.sk||0,st:0,s:-7-i*4.6,d:(i%2?-1:1)*3.1,y:0,vy:0,a:0,v:0,air:0,dr:0,chg:0,lv:0,bo:0,bp:0,stun:0,inv:0,star:0,kite:0,slow:0,item:null,n:0,roll:0,coin:0,rank:i+1,ft:0,lap:1,bl:0,lt:0,vis:0,sq:0,C:c,wall:0,dd:0,trick:0,tk:0,resc:0,wind:0,ait:2+i,of:(r.of||0),start:0,pg:0,hop:0,cd:0,best:0}}
 e(t,k,x){this.ev.push({t,k,x})}
 rel(a,b){return mod(a-b+this.L/2,this.L)-this.L/2}
 boost(k,t,p=1){k.bo=Math.max(k.bo,t);k.bp=Math.max(k.bp,p);this.e('boost',k,p)}
 hit(k,ty='spin'){if(k.inv>0||k.star>0||k.resc>0||k.stun>0)return false;if(k.kite>0){k.kite=0;k.inv=.8;this.e('block',k);return false}k.stun=ty=='soft'?.7:1.15;k.st0=k.stun;k.inv=k.stun+1.5;k.v*=ty=='soft'?.55:.4;k.bo=0;k.dr=0;k.chg=0;const c=Math.min(3,k.coin);k.coin-=c;this.e('hit',k,c);return true}
 give(k){const n=this.K.length,f=n>1?(k.rank-1)/(n-1):0,W={chili:20+16*f,chili3:f>.5?22*f:0,top:26-4*f,tteok:30*(1-f)+3,kite:24*(1-f)+4,gong:f>.55&&!this.K.some(q=>q.item=='gong')?13*f:0,moon:f>.5?20*f:0};let s=0;for(const q in W)s+=W[q];let r=this.R()*s;for(const q in W){r-=W[q];if(r<=0){k.item=q=='chili3'?'chili':q;k.n=q=='chili3'?3:1;break}}k.ait=1.2+this.R()*3.5;this.e('item',k)}
 use(k){if(!k.item||k.stun>0||k.resc>0||k.ft)return;const t=k.item;if(--k.n<=0){k.item=null}this.e('use',k,t);
  if(t=='chili')this.boost(k,1.45,1.15);else if(t=='kite')k.kite=10;else if(t=='moon'){k.star=6;k.stun=0;this.e('moon',k)}
  else if(t=='tteok')this.tt.push({s:k.s-3.6,d:k.d,t:45,o:k,im:.8,y:k.y});
  else if(t=='top')this.pr.push({s:k.s+3.2,d:k.d,v:Math.max(k.v,this.top*.8)+21,a:Math.sin(k.a)*.3,t:5.5,o:k,im:.25});
  else if(t=='gong'){for(const q of this.K)if(q!=k&&q.s>k.s&&!q.ft){if(this.hit(q,'soft'))q.slow=2.2}this.e('gong',k)}}
 step(dt,inp){this.t+=dt;const go=this.t>=0;if(go&&!this.went){this.went=1;this.e('go')}
  for(const k of this.K){const u=k.ai||k.ft?this.think(k,dt):inp;this.move(k,u,dt,go)}
  this.things(dt);this.touch(dt);
  const o=[...this.K].sort((a,b)=>(a.ft&&b.ft)?a.ft-b.ft:a.ft?-1:b.ft?1:b.s-a.s);o.forEach((k,i)=>{if(!k.ft||!k.done){k.rank=i+1;if(k.ft)k.done=1}})}
 move(k,u,dt,go){const tr=this.tr,C=k.C;
  if(!go){if(u.press&&!k.pr0)k.pt=this.t;k.pr0=u.press;k.hop=u.press?1:0;return}
  if(!k.go){k.go=1;const q=k.ai?(this.R()<.45?-.2:-9):(k.pt==null?-9:k.pt);if(q>-.62)this.boost(k,1.0,1.1),this.e('start',k)}
  for(const q of['inv','star','kite','slow','sq','cd','wall'])if(k[q]>0)k[q]=Math.max(0,k[q]-dt);
  if(k.roll>0&&(k.roll-=dt)<=0){k.roll=0;this.give(k)}
  if(k.resc>0){k.resc-=dt;k.y=Math.max(0,k.resc*3.2);k.v=0;k.a=0;if(k.resc<=0){k.resc=0;k.y=0;k.air=0;k.vy=0;k.inv=1.5}return}
  const n0=tr.i(k.s),K=tr.K[n0],ap=k.ai||k.ft?.25:this.o.easy?.62:.42;
  let top=this.top*(1+C.sp+k.coin*.005)*(k.f||1);if(k.star>0)top*=1.2;if(k.slow>0)top*=.68;
  if(k.bo>0){k.bo-=dt;top*=1+.34*k.bp;if(k.bo<=0){k.bp=0}}
  if(k.stun>0){k.stun-=dt;top*=.22;if(k.stun<=0)k.stun=0}
  const st=k.stun>0?0:clamp(u.st||0,-1,1);k.st+=(st-k.st)*Math.min(1,dt*10);
  if(k.v<top)k.v+=Math.min(top-k.v,dt*(k.bo>0?46:(9+C.ac*12)*(1.25-k.v/top)+3));else if(!k.air)k.v+=(top-k.v)*Math.min(1,dt*1.5);
  // 미끄러지기
  const air=k.air;if(!air&&k.stun<=0){if(!k.dr&&u.dr&&Math.abs(st)>.25&&k.v>this.top*.5&&k.cd<=0){k.dr=Math.sign(st);k.chg=0;k.lv=0;this.e('drift',k)}
   if(k.dr){if(!u.dr||k.v<this.top*.42){if(k.lv>0){this.boost(k,BT[k.lv-1],.75+.13*k.lv);this.e('mini',k,k.lv)}k.dr=0;k.chg=0;k.lv=0;k.cd=.12}else{k.chg+=dt*(.72+.5*Math.max(0,st*k.dr))*(1+C.tn);const l=k.chg>LV[2]?3:k.chg>LV[1]?2:k.chg>LV[0]?1:0;if(l>k.lv){k.lv=l;this.e('lv',k,l)}}}}
  const TR=1.22*(1+C.tn);let w=k.st*TR;if(k.dr)w=k.dr*TR*(.82+.72*k.st*k.dr);if(air)w*=.35;
  const cs=Math.cos(k.a),sd=k.v*cs/clamp(1-K*k.d,.45,1.8);if(!air)k.a+=(w-K*sd*(1-ap))*dt;k.a-=k.a*dt*(Math.abs(st)<.12&&!k.dr?2.6:.7);k.a=clamp(k.a,-.72,.72);
  if(Math.abs(k.st)>.8&&!k.dr&&k.bo<=0)k.v-=k.v*dt*.1;
  const s0=k.s;k.s+=sd*dt;k.d+=k.v*Math.sin(k.a)*dt;k.dd=sd;
  const lim=tr.w-1.05;if(Math.abs(k.d)>lim){const g=Math.sign(k.d);k.d=g*lim;if(k.a*g>0){const h=Math.abs(Math.sin(k.a));if(h>.16&&k.wall<=0){k.v*=1-h*.5;this.e('wall',k,h);k.wall=.35;if(k.dr&&k.dr!=-g){k.dr=0;k.chg=0;k.lv=0}}k.v-=k.v*dt*.35;k.a=-k.a*.3;k.sc=1}}else k.sc=0;
  // 널판과 하늘
  const r0=k.rh||0,r=tr.ramp(k.s,k.d);k.rh=r;
  if(!air){if(r0>.9&&r<.3){k.air=1;k.y=r0;k.vy=7.2+Math.min(3,k.v*.08);k.at=0;k.trick=0;k.dr=0;k.lv=0;k.chg=0;k.v=Math.max(k.v,this.top*.9);this.e('jump',k)}else if(tr.gap[tr.i(k.s)]){k.air=1;k.y=0;k.vy=0;k.at=0;k.trick=0}else k.y=r}
  else{k.at+=dt;k.vy-=25*dt;k.y+=k.vy*dt;if((u.tap||k.ai&&this.R()<dt*2.2)&&!k.trick&&k.at>.06&&k.y>.3&&k.stun<=0){k.trick=1;k.tk=0;this.e('trick',k)}if(k.trick)k.tk=Math.min(1,k.tk+dt*2.3);const gp=tr.gap[tr.i(k.s)];if(k.y<=r&&!gp&&k.y>-2.2){k.y=r;k.air=0;k.sq=.3;k.vy=0;this.e('land',k,k.trick);if(k.trick)this.boost(k,.95,.95);k.trick=0}else if(k.y<-9){this.e('fall',k);k.stun=0;k.air=0;let g=k.s;while(tr.gap[tr.i(g)])g+=1;k.s=g+5;k.d*=.3;k.resc=1.5;k.y=5;k.v=0;k.coin=Math.max(0,k.coin-2);k.trick=0}}
  const vt=k.dr?k.dr*(.42+.2*k.st*k.dr):k.st*.1;k.vis+=(vt-k.vis)*Math.min(1,dt*(k.dr?7:9));
  // 발판, 엽전, 복주머니
  if(k.y<.7)for(const p of tr.pads){const q=this.rel(k.s,p.s);if(q>-1&&q<Math.max(2.6,sd*dt+1)&&Math.abs(k.d-p.d)<2.5&&k.pg<=0){this.boost(k,.85,1);k.pg=.5}}k.pg-=dt;
  for(const c of this.coin)if(c.off<=0&&Math.abs(c.d-k.d)<1.75&&Math.abs(c.y-.8-k.y)<1.9){const q=this.rel(k.s,c.s);if(q>-1.7&&q<1.7){c.off=k.ai?5:9;if(k.coin<12)k.coin++;k.got=(k.got||0)+1;k.v+=.35;this.e('coin',k)}}
  for(const b of this.box)if(b.off<=0&&Math.abs(b.d-k.d)<2&&k.y<2){const q=this.rel(k.s,b.s);if(q>-1.9&&q<1.9){b.off=3.2;if(!k.item&&!k.roll)k.roll=k.ai?.8:1.15;this.e('box',k)}}
  if(u.item)this.use(k);
  // 바퀴
  const l=Math.floor(k.s/this.L)+1;if(l>k.lap&&!k.ft){const t=this.t-k.lt;k.lt=this.t;if(!k.bl||t<k.bl)k.bl=t;k.lap=l;if(l>this.laps){k.ft=this.t;k.coinF=k.coin;k.dr=0;k.lv=0;this.e('finish',k)}else this.e('lap',k,t)}}
 things(dt){const tr=this.tr,L=this.L;for(const c of this.coin)if(c.off>0)c.off-=dt;for(const b of this.box)if(b.off>0)b.off-=dt;
  for(const p of this.pr){p.t-=dt;p.im-=dt;p.s+=p.v*dt;let g=null,b=80;for(const k of this.K){if(k==p.o||k.ft)continue;const q=this.rel(k.s,p.s);if(q>-1&&q<b){b=q;g=k}}const want=g?g.d:0;if(g&&b<46)p.d+=clamp(want-p.d,-9*dt,9*dt);else p.d+=clamp(this.tr.line[tr.i(p.s)]*.6-p.d,-5*dt,5*dt);p.tg=g;p.gap=b;for(const k of this.K){if(k==p.o&&p.im>-1)continue;if(Math.abs(this.rel(k.s,p.s))<2.3&&Math.abs(k.d-p.d)<1.7&&k.y<2.4){p.t=0;if(this.hit(k))this.e('hitby',k,p.o)}}for(let i=0;i<this.tt.length;i++)if(Math.abs(this.rel(this.tt[i].s,p.s))<2&&Math.abs(this.tt[i].d-p.d)<1.8){this.tt[i].t=0;p.t=0}}
  for(const x of this.pr)if(x.t<=0)this.e('popTop',null,x);this.pr=this.pr.filter(p=>p.t>0);
  for(const p of this.tt){p.t-=dt;p.im-=dt;p.y=Math.max(0,p.y-dt*6);for(const k of this.K){if(k==p.o&&p.im>0)continue;if(Math.abs(this.rel(k.s,p.s))<1.9&&Math.abs(k.d-p.d)<1.75&&k.y<1){p.t=0;if(this.hit(k))this.e('hitby',k,p.o);this.e('splat',k)}}}this.tt=this.tt.filter(p=>p.t>0);
  const T=Math.max(0,this.t);for(const h of this.haz){let on=1,r=1.5,rs=1.7,top=3;if(h.off>0){h.off-=dt;continue}
   if(h.k=='cow'||h.k=='crab'){const q=T*Math.abs(h.v);h.d=Math.sin(q+h.i)*(tr.w-2.2);h.dir=Math.cos(q+h.i);r=h.k=='cow'?1.8:1.6;rs=h.k=='cow'?1.6:1.3;top=2}
   else if(h.k=='ball'){const q=(T*h.v*.95+h.i*23)%95;h.s=h.s0+62-q;h.d=h.d0==null?(h.d0=h.d):h.d0+Math.sin(q*.07+h.i)*2.6;r=rs=1.9}
   else if(h.k=='gey'||h.k=='met'){const P=h.k=='gey'?3.4:3.9,q=((T/P+h.p)%1)*P,w=h.k=='gey'?1.3:1.7;h.w=q<w?q/w:0;on=h.on=q>=w&&q<w+(h.k=='gey'?.75:.4);h.q=q-w;r=rs=h.k=='gey'?2.1:3.1;if(h.on&&!h.was)this.e('boom',null,h);h.was=h.on;top=h.k=='gey'?9:2.4}
   if(!on)continue;for(const k of this.K){if(k.y>top||k.resc>0)continue;const a=this.rel(k.s,h.s),b=k.d-h.d;if(Math.abs(a)>rs+1||Math.abs(b)>r+.9)continue;
    if(h.k=='jang'){if(k.star>0){continue}const g=b>=0?1:-1;if(Math.abs(b)<r+.75){if(a<-1.0){if(k.wall<=0){k.v*=.5;this.e('wall',k,.6);k.wall=.4}k.d+=g*9*dt;k.a+=g*2.5*dt;k.dr=0;k.lv=0}else k.d=h.d+g*(r+.75)}}
    else if(h.k=='sman'){h.off=7;k.v*=k.star>0?1:.72;this.e('puff',k,h)}
    else if(h.k=='gey'){if(k.air)continue;k.air=1;k.y=.5;k.vy=11;k.at=0;k.trick=0;k.dr=0;k.lv=0;k.v*=.85;this.e('jump',k)}
    else if(k.star>0&&h.k=='ball'){h.off=3;this.e('puff',k,h)}else this.hit(k)}}}
 touch(dt){const K=this.K;for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=K[i],b=K[j],q=this.rel(b.s,a.s),e=b.d-a.d;if(Math.abs(q)>16)continue;
   if(!this.went)continue;
   if(Math.abs(q)<2.5&&Math.abs(e)<1.95&&Math.abs(a.y-b.y)<1.4&&!a.resc&&!b.resc){if(a.star>0&&!(b.star>0)){if(this.hit(b))this.e('hitby',b,a);continue}if(b.star>0&&!(a.star>0)){if(this.hit(a))this.e('hitby',a,b);continue}
    const g=e>=0?1:-1,ov=1.95-Math.abs(e),wa=b.C.w/(a.C.w+b.C.w);if(Math.abs(q)<1.9){a.d-=g*ov*wa*.5;b.d+=g*ov*(1-wa)*.5;a.a-=g*.9*wa*dt*6;b.a+=g*.9*(1-wa)*dt*6}else{const f=q>0?b:a,r=q>0?a:b;f.v+=1.2*dt*20*.3;r.v-=1.2*dt*20*.3}if((a.bump||0)<this.t){a.bump=b.bump=this.t+.35;this.e('bump',a,b)}}
   // 바람 타기
   for(const[f,r,x]of[[b,a,q],[a,b,-q]])if(x>3&&x<14&&Math.abs(e)<1.7&&r.v>this.top*.7&&!r.air){r.wd=this.t;if((r.wind+=dt)>1.05){r.wind=0;this.boost(r,.7,.8);this.e('wind',r)}}}
  for(const k of K)if((k.wd||-9)<this.t-.05)k.wind=Math.max(0,k.wind-dt*2)}
 think(k,dt){const tr=this.tr,u={st:0,dr:false,item:false,tap:false},P=this.K.find(q=>!q.ai)||this.K[0];if(k.v<1)k.ln=this.R()*2-1;
  const look=k.v*.55+5,i=tr.i(k.s+look*.8);let T=clamp(tr.line[i]*(.8+k.sk*.2)+k.of*2.6+Math.sin(this.t*.37+k.i*2)*1.2,-tr.w+1.9,tr.w-1.9);
  if(!k.item&&!k.roll){let bb=null,bd=1e9;for(const b of this.box){const q=this.rel(b.s,k.s);if(q>3&&q<46&&b.off<.8){const e=Math.abs(b.d-k.d)+Math.abs(b.d-T)*.5;if(e<bd){bd=e;bb=b}}}if(bb)T=bb.d}
  const av=[];for(const h of this.haz){if(h.off>0)continue;const q=this.rel(h.s,k.s);if(q>-1&&q<34&&!((h.k=='gey'||h.k=='met')&&!h.on&&h.w<.15))av.push([h.d+(h.dir?h.dir*3*Math.abs(h.v||0):0),h.k=='met'?4.4:3.5])}for(const p of this.tt){const q=this.rel(p.s,k.s);if(q>0&&q<26&&(p.o!=k||p.im<0))av.push([p.d,2.9])}
  if(k.sk>-.9||this.R()<.5)for(const[d,r]of av)if(Math.abs(T-d)<r){const a=d-r,b=d+r,la=-tr.w+1.3,lb=tr.w-1.3;T=(Math.abs(k.d-a)<Math.abs(k.d-b)&&a>la)||b>lb?a:b}
  const Kf=tr.K[tr.i(k.s+k.v*.18)],want=clamp((T-k.d)/(Math.max(k.v,6)*.42),-.5,.5),TR=1.22*(1+k.C.tn),ff=Kf*k.v*.75/TR;let s=(want-k.a)*3.2+ff;
  const Ka=tr.K[tr.i(k.s+k.v*.35)];if(k.dr){const q=k.dr;u.dr=Ka*q>.011&&!(k.a*q>.5);const w0=s*TR;s=((w0*q/TR)-.82)/.72*q}else if(Math.abs(Ka)*k.v>.68&&Math.sign(Ka)==Math.sign(s)&&Math.abs(s)>.45&&k.v>this.top*.7&&this.R()<dt*(5+k.sk*4)){u.dr=true}
  u.st=clamp(s,-1,1);
  if(k.ai){const gap=P&&P!=k?(P.ft?0:P.s-k.s):0;k.f=(this.cc.ai+k.sk*.016)*(1+clamp(gap/(this.o.cc?260:170),this.o.cc?-.05:-.11,.075))}else k.f=1;
  if(k.item&&!k.ft&&this.t>2&&(k.ait-=dt)<0){const ah=this.K.filter(q=>q!=k).map(q=>this.rel(q.s,k.s)),t=k.item;let g=true;if(t=='top')g=ah.some(q=>q>4&&q<60);else if(t=='tteok')g=ah.some(q=>q<-4&&q>-28);else if(t=='chili')g=Math.abs(Ka)<.02&&k.bo<=0;else if(t=='kite')g=k.rank<4||this.pr.some(p=>p.tg==k);if(g||k.ait<-9){u.item=true;k.ait=1+this.R()*3}}
  return u}
}

// 국악 장단: 모든 소리를 계산으로 만든다
'use strict';
const A={on:true,ready:false,b:{},vol:{},last:{}};
A.init=()=>{if(A.c)return A.c.resume&&A.c.resume();const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{A.c=new AC({latencyHint:'interactive'})}catch(e){return}const c=A.c,R=c.sampleRate;
  A.m=c.createGain();A.m.gain.value=A.on?.85:0;const k=c.createDynamicsCompressor();k.threshold.value=-16;k.ratio.value=5;k.attack.value=.004;k.release.value=.16;A.m.connect(k);const fg=c.createGain();fg.gain.value=.72;k.connect(fg);fg.connect(c.destination);
  A.bus=c.createGain();A.bus.connect(A.m);A.fxb=c.createGain();A.fxb.gain.value=.8;A.fxb.connect(A.m);
  const mk=(s,f)=>{const n=s*R|0,b=c.createBuffer(1,n,R),d=b.getChannelData(0);f(d,n);let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));const e=Math.min(200,n>>2);for(let i=0;i<n;i++)d[i]*=.9/m*(i>n-e?(n-i)/e:1);return b},T=6.28318530718,nz=()=>Math.random()*2-1;
  const ir=c.createBuffer(2,R*1.5|0,R);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let l=0;for(let i=0;i<d.length;i++){const t=i/d.length;l+=(nz()-l)*(.5-.35*t);d[i]=l*Math.pow(1-t,3)*.7}}const cv=c.createConvolver();cv.buffer=ir;const cg=c.createGain();cg.gain.value=.55;cv.connect(cg);cg.connect(A.m);A.rev=cv;
  const B=A.b;
  B.buk=mk(.7,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(62+95*Math.exp(-t*26))/R;l+=(nz()-l)*.16;d[i]=Math.sin(p)*Math.exp(-t*6.5)+Math.sin(p*2.3)*.25*Math.exp(-t*16)+l*1.1*Math.exp(-t*55)}});
  B.gung=mk(.5,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(98+40*Math.exp(-t*34))/R;l+=(nz()-l)*.2;d[i]=Math.sin(p)*Math.exp(-t*8.5)+.35*Math.sin(p*1.59)*Math.exp(-t*15)+l*.7*Math.exp(-t*80)}});
  B.deok=mk(.22,(d,n)=>{let l=0,h=0;for(let i=0;i<n;i++){const t=i/R,x=nz();l+=(x-l)*.55;h+=(l-h)*.12;d[i]=(l-h)*1.2*Math.exp(-t*42)+.7*Math.sin(T*455*t*(1-t*.3))*Math.exp(-t*34)+.35*Math.sin(T*910*t)*Math.exp(-t*55)}});
  const met=(s,f,ps,dk,bend,at)=>mk(s,(d,n)=>{const ph=ps.map(()=>Math.random()*6);for(let i=0;i<n;i++){const t=i/R,F=f*(1+bend*(1-Math.exp(-t*9)));let v=0;for(let j=0;j<ps.length;j++){ph[j]+=T*F*ps[j][0]/R;v+=Math.sin(ph[j]+.6*Math.sin(ph[j]*.5))*ps[j][1]*Math.exp(-t*dk*ps[j][2])}d[i]=v*Math.min(1,t/at)+(nz()*.5*Math.exp(-t*190))}});
  const kp=[[1,1,1],[1.48,.8,1.1],[1.91,.62,1.3],[2.46,.6,1.5],[3.17,.42,1.9],[4.02,.3,2.4],[5.1,.2,3]];B.kk=met(.75,705,kp,5,.045,.001);B.kt=met(.14,705,kp,26,.03,.001);
  B.jing=mk(3.2,(d,n)=>{const ps=[[1,1,.9],[1.5,.55,1.1],[2.01,.6,1.2],[2.7,.34,1.7],[3.4,.24,2.3],[4.6,.14,3.6]],ph=ps.map(()=>0);for(let i=0;i<n;i++){const t=i/R,F=134*(1+.05*(1-Math.exp(-t*2.2))+.007*Math.sin(t*T*3.1));let v=0;for(let j=0;j<6;j++){ph[j]+=T*F*ps[j][0]/R;v+=Math.sin(ph[j])*ps[j][1]*Math.exp(-t*1.25*ps[j][2])}d[i]=v*Math.min(1,t/.012)*(1+.18*Math.sin(t*T*5.2))}});
  B.gaya=mk(1.5,(d,n)=>{const N=Math.round(R/220),q=new Float32Array(N);let l=0;for(let i=0;i<N;i++){l+=(nz()-l)*.6;q[i]=l}let y=0;for(let i=0;i<n;i++){const k=i%N,a=q[k],b=q[(k+1)%N];q[k]=(a*.56+b*.44)*.9965;y+=(a-y)*.55;d[i]=y*Math.exp(-i/R*1.6)}});
  B.taep=mk(1.1,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R,F=440*(1+.018*Math.min(1,t*4)*Math.sin(t*T*6.2)-.05*Math.exp(-t*30));p+=T*F/R;let v=0;for(let h=1;h<13;h++)v+=Math.sin(p*h)*(h==2||h==3?1:h==4||h==5?.75:.5)/Math.pow(h,.75);d[i]=v*Math.min(1,t/.02)+nz()*.05}});
  B.dae=mk(1.8,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R,F=440*(1+.011*Math.min(1,t*1.5)*Math.sin(t*T*4.6));p+=T*F/R;l+=(nz()-l)*.3;d[i]=(Math.sin(p)+.32*Math.sin(p*2)+.13*Math.sin(p*3)+l*.16)*Math.min(1,t/.07)}});
  B.pad=mk(6,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;let v=0;for(const[f,a]of[[110,1],[110.4,.8],[165,.7],[165.5,.5],[220.3,.35],[329.8,.12]])v+=Math.sin(T*f*t)*a*(1+.3*Math.sin(t*T*f/660));d[i]=v*Math.min(1,t/1.4)*Math.min(1,(6-t)/2)}});
  B.sh=mk(.09,(d,n)=>{let l=0;for(let i=0;i<n;i++){const x=nz();l+=(x-l)*.35;d[i]=(x-l)*Math.exp(-i/R*60)*Math.min(1,i/R/.008)}});
  B.bell=mk(.5,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;d[i]=(Math.sin(T*880*t)+.5*Math.sin(T*2640*t)*Math.exp(-t*12)+.3*Math.sin(T*4750*t)*Math.exp(-t*22))*Math.exp(-t*8)}});
  B.boom=mk(1,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(38+70*Math.exp(-t*12))/R;l+=(nz()-l)*(.03+.25*Math.exp(-t*9));d[i]=Math.sin(p)*Math.exp(-t*4)+l*2*Math.exp(-t*5)}});
  B.zap=mk(.35,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/R,x=nz();l+=(x-l)*.5;d[i]=(x-l*.5)*Math.exp(-t*13)*(Math.random()<.3+.7*Math.exp(-t*30)?1:.15)}});
  B.wh=mk(.4,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/n,k=.02+.3*Math.sin(t*Math.PI);l+=(nz()-l)*k;m+=(l-m)*k;d[i]=(l-m*.6)*Math.sin(t*Math.PI)}});
  B.hurt=mk(.3,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(210-380*t)/R;d[i]=(Math.sin(p)+.4*Math.sign(Math.sin(p*1.5))+nz()*.4*Math.exp(-t*40))*Math.exp(-t*12)}});
  A.ready=true};
A.p=(n,v=1,rate=1,when=0,o)=>{if(!A.ready||!A.on||A.c.state!='running')return;const c=A.c,s=c.createBufferSource();s.buffer=A.b[n];s.playbackRate.value=rate;const g=c.createGain(),t=Math.max(when||0,c.currentTime);g.gain.value=v;if(o&&o.d){g.gain.setValueAtTime(v,t+o.d);g.gain.exponentialRampToValueAtTime(.001,t+o.d+(o.r||.12));}s.connect(g);let e=g;if(o&&o.pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=o.pan;g.connect(p);e=p}e.connect(o&&o.fx?A.fxb:A.bus);if(o&&o.rev){const r=c.createGain();r.gain.value=o.rev;e.connect(r);r.connect(A.rev)}s.start(t);if(o&&o.d)s.stop(t+o.d+(o.r||.12)+.02)};
// 같은 효과음이 한꺼번에 쏟아지지 않게
A.x=(n,v=1,r=1,gap=.05,o)=>{if(!A.ready)return;const t=A.c.currentTime;if(t-(A.last[n]||-9)<gap)return;A.last[n]=t;A.p(n,v,r,0,Object.assign({fx:1},o))};
A.mute=m=>{A.on=!m;if(A.m)A.m.gain.value=m?0:.85};
const semi=n=>Math.pow(2,n/12);
// 계면조 라도레미솔: 음 번호 -> 라 기준 반음
const KEY=[0,3,5,7,10],nt=i=>Math.floor(i/5)*12+KEY[((i%5)+5)%5];
// 한 장단 = 12칸(자진모리). 한 줄이 네 장단
const BASS=[[0,,,0,,2,3,,2,0,,,],[0,,,0,,2,3,,4,3,,2],[2,,,2,,3,4,,3,2,,0],[3,,,2,,0,-1,,0,0,,,]];
const MEL=[[5,,,7,,8,7,,5,7,,,],[8,,9,10,,9,8,,7,8,,,],[10,,,10,9,8,9,,8,7,,5],[7,,8,7,,5,5,,,,,]];
const MEL2=[[10,,,12,,11,10,,9,10,,8],[9,,8,7,,8,9,,10,8,,,],[10,,12,13,,12,10,,9,8,,7],[8,,7,5,,7,5,,,,,]];
const AIR=[[5,,,,,,7,,8,,,,],[7,,,5,,,3,,,,,],[5,,,7,,8,10,,,9,8,],[7,,,,,,,,,,,]];
// 악기가 늘면 장단이 풍성해진다. own: {buk:세기,...}
A.step=(st,when,spb,own,mode,fever)=>{const s=st%12,bar=Math.floor(st/12),L=bar%4,o3=mode=='title';const d=spb*.9;
  const b=BASS[L][s];if(b!=null)A.p('gaya',o3?.4:.5,semi(nt(b)-12),when,{rev:.25});
  if(s==0&&bar%2==0)A.p('pad',o3?.34:.2,semi([0,0,-4,-2][(bar>>1)%4]),when);
  if(o3){const m=AIR[L][s];if(m!=null&&bar>=1)A.p('dae',.3,semi(nt(m)-0),when,{d:spb*(s%6?1.8:4.5),r:.35,rev:.8});if(s==0)A.p('buk',.35,1,when,{rev:.3});if(s==6)A.p('gung',.25,1,when,{rev:.3});if(s==8||s==10)A.p('deok',.14,1,when,{rev:.3});if(st%48==0)A.p('jing',.25,1,when,{rev:.6});return}
  if(s%3==0)A.p('sh',.16,1,when);else A.p('sh',.07,1.2,when);
  const k=fever?1.15:1;
  if(s==0||s==6)A.p('buk',(own.buk?.85:.38)*k,1,when,{rev:.12});if(own.buk&&(s==3||s==9))A.p('buk',.42*k,1.12,when);if(own.buk>3&&(s==8||s==11))A.p('buk',.26,1.22,when);
  if(own.janggu){if(s==0||s==3||s==6||s==9)A.p('gung',.55*k,1,when,{pan:-.25});if(s==0||s==3||s==6||s==8||s==10)A.p('deok',(s==8||s==10?.42:.34)*k,1,when,{pan:.3,rev:.1})}else if(s==8||s==10)A.p('deok',.16,1,when);
  if(own.kkwaeng||fever){if(s==0||s==3||s==6||s==9)A.p('kk',(s%6?.2:.25)*k,1,when,{pan:.35,rev:.15,d:spb*1.6,r:.1});if(s==2||s==5||s==7||s==8||s==11)A.p('kt',.15*k,s==7?1.06:1,when,{pan:.35})}
  if(s==0&&(own.jing||fever)&&(bar%2==0||own.jing>3))A.p('jing',.5*k,1,when,{rev:.4});
  if(own.sangmo&&(s==2||s==5||s==8||s==11))A.p('deok',.13,1.7,when,{pan:-.5});
  if(own.buna&&s==6)A.p('wh',.14,1.5,when,{pan:-.4});
  if(fever){const m=(bar>>2)%2?MEL2[L][s]:MEL[L][s];if(m!=null)A.p('taep',.2,semi(nt(m)),when,{d:spb*1.7,r:.1,rev:.4})}
  else if(own.taep){const m=(bar%8<4)?MEL[L][s]:null;if(m!=null)A.p('taep',.115,semi(nt(m)),when,{d:spb*1.4,r:.1,rev:.5})}
  else if(bar%8>=4){const m=AIR[L][s];if(m!=null)A.p('dae',.15,semi(nt(m)),when,{d:spb*3,r:.3,rev:.8})}
};

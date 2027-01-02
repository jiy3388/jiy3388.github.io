// 잔칫날 가락과 먹는 소리: 모든 소리를 계산으로 만든다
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
  B.gaya=mk(1.5,(d,n)=>{const N=Math.round(R/220),q=new Float32Array(N);let l=0;for(let i=0;i<N;i++){l+=(nz()-l)*.6;q[i]=l}let y=0;for(let i=0;i<n;i++){const k=i%N,a=q[k],b=q[(k+1)%N];q[k]=(a*.56+b*.44)*.9965;y+=(a-y)*.55;d[i]=y*Math.exp(-i/R*1.6)}});
  B.dae=mk(1.8,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R,F=440*(1+.011*Math.min(1,t*1.5)*Math.sin(t*T*4.6));p+=T*F/R;l+=(nz()-l)*.3;d[i]=(Math.sin(p)+.32*Math.sin(p*2)+.13*Math.sin(p*3)+l*.16)*Math.min(1,t/.07)}});
  B.pad=mk(6,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;let v=0;for(const[f,a]of[[110,1],[110.4,.8],[165,.7],[165.5,.5],[220.3,.35],[329.8,.12]])v+=Math.sin(T*f*t)*a*(1+.3*Math.sin(t*T*f/660));d[i]=v*Math.min(1,t/1.4)*Math.min(1,(6-t)/2)}});
  B.bell=mk(.5,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;d[i]=(Math.sin(T*880*t)+.5*Math.sin(T*2640*t)*Math.exp(-t*12)+.3*Math.sin(T*4750*t)*Math.exp(-t*22))*Math.exp(-t*8)}});
  B.boom=mk(1,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(38+70*Math.exp(-t*12))/R;l+=(nz()-l)*(.03+.25*Math.exp(-t*9));d[i]=Math.sin(p)*Math.exp(-t*4)+l*2*Math.exp(-t*5)}});
  B.wh=mk(.4,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/n,k=.02+.3*Math.sin(t*Math.PI);l+=(nz()-l)*k;m+=(l-m)*k;d[i]=(l-m*.6)*Math.sin(t*Math.PI)}});
  B.nom=mk(.13,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/R,q=Math.floor(t*R/90);l+=(nz()-l)*.5;d[i]=l*(((q*7919)%5)/5+.25)*Math.exp(-t*26)+.5*Math.sin(T*(240-700*t)*t)*Math.exp(-t*34)}});
  B.pop=mk(.9,(d,n)=>{let p=0,l=0,h=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(70+260*Math.exp(-t*30))/R;const x=nz();l+=(x-l)*(.08+.8*Math.exp(-t*22));h+=(x-h)*.5;d[i]=Math.sin(p)*Math.exp(-t*9)*1.1+l*1.5*Math.exp(-t*8)+(Math.random()<.012*Math.exp(-t*4)?x*1.2:0)}});
  B.burp=mk(.42,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=(88+26*Math.sin(t*9)+nz()*14-30*t)/R;const s=((p%1)*2-1);l+=(s-l)*(.12+.1*Math.sin(t*14));d[i]=l*Math.min(1,t/.03)*Math.min(1,(.42-t)/.12)}});
  B.boing=mk(.4,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(210+330*t+60*Math.sin(t*60)*Math.exp(-t*6))/R;d[i]=(Math.sin(p)+.3*Math.sin(p*2))*Math.exp(-t*7)}});
  B.bark=mk(.2,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=(430-900*t+nz()*30)/R;l+=(((p%1)*2-1)+nz()*.5-l)*.4;d[i]=l*Math.sin(Math.min(1,t/.2)*3.14)}});
  B.roar=mk(1.5,(d,n)=>{let p=0,l=0,q=0;for(let i=0;i<n;i++){const t=i/R;p+=(74+34*Math.sin(t*2.1)+nz()*22)/R;q+=(nz()-q)*.3;l+=((((p%1)*2-1)*(.7+.3*Math.sin(T*27*t))+q*.9)-l)*.22;d[i]=Math.tanh(l*2.4)*Math.min(1,t/.12)*Math.min(1,(1.5-t)/.7)}});
  B.pl=mk(.3,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(380+900*t*t*6)/R;d[i]=Math.sin(p)*Math.exp(-t*16)+.2*nz()*Math.exp(-t*60)}});
  B.siz=mk(.4,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/R,x=nz();l+=(x-l)*.35;d[i]=(x-l)*(.5+.5*((i>>7)*2654435761%7)/7)*Math.sin(t/.4*3.14)}});
  B.tae=mk(1.1,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R,F=440*(1+.018*Math.min(1,t*3)*Math.sin(t*T*6));p+=F/R;const w=p%1,s=(w<.28?1:-.4)+.4*Math.sin(T*3*p);l+=(s-l)*.45;d[i]=l*Math.min(1,t/.025)}});
  A.ready=true};
A.p=(n,v=1,rate=1,when=0,o)=>{if(!A.ready||!A.on||A.c.state!='running')return;const c=A.c,s=c.createBufferSource();s.buffer=A.b[n];s.playbackRate.value=rate;const g=c.createGain(),t=Math.max(when||0,c.currentTime);g.gain.value=v;if(o&&o.d){g.gain.setValueAtTime(v,t+o.d);g.gain.exponentialRampToValueAtTime(.001,t+o.d+(o.r||.12));}s.connect(g);let e=g;if(o&&o.pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=o.pan;g.connect(p);e=p}e.connect(o&&o.fx?A.fxb:A.bus);if(o&&o.rev){const r=c.createGain();r.gain.value=o.rev;e.connect(r);r.connect(A.rev)}s.start(t);if(o&&o.d)s.stop(t+o.d+(o.r||.12)+.02)};
// 같은 효과음이 한꺼번에 쏟아지지 않게
A.x=(n,v=1,r=1,gap=.05,o)=>{if(!A.ready)return;const t=A.c.currentTime;if(t-(A.last[n]||-9)<gap)return;A.last[n]=t;A.p(n,v,r,0,Object.assign({fx:1},o))};
A.mute=m=>{A.on=!m;if(A.m)A.m.gain.value=m?0:.85};
const semi=n=>Math.pow(2,n/12);
// 평조 도레미솔라
const KEY=[0,2,4,7,9],nt=i=>Math.floor(i/5)*12+KEY[((i%5)+5)%5];
// 굿거리 네 마디가 한 도막
const TUNE=[[5,,5,7,,8,10,,8,7,,5],[7,,,8,,7,5,,3,5,,,],[5,,5,7,,8,10,,11,12,,10],[8,,7,5,,7,8,,,,,,],[12,,12,10,,8,10,,12,10,,8],[7,,8,10,,8,7,,5,3,,,],[5,,7,8,,7,5,,3,2,,3],[5,,,,,7,5,,,,,,]];
const ARP=[[0,,3,5,,3,2,,5,3,,2],[-2,,1,3,,1,0,,3,1,,0],[1,,4,6,,4,3,,6,4,,3],[0,,3,5,,7,5,,3,2,,0]];
A.step=(st,when,sp,m)=>{const s=st%12,b=Math.floor(st/12),sec=Math.floor(b/8)%4,t=TUNE[b%8][s],g=ARP[b%4][s];
 if(m!=2&&s==0&&b%2==0)A.p('pad',.13,semi([-7,-7,-5,-7][(b>>1)%4]+3),when);
 if(g!=null)A.p('gaya',s%6?.15:.22,semi(nt(g)-9),when,{rev:.25});
 if(t!=null){if(m==2)A.p('tae',.11,semi(nt(t)-9-2),when,{d:sp*(s%3?1:1.7),r:.06,rev:.4});else if(sec==0||sec==2)A.p('gaya',.32,semi(nt(t)+3),when,{rev:.4});else if(sec==1)A.p('dae',.12,semi(nt(t)-9),when,{d:sp*1.6,r:.15,rev:.7})}
 if(m>0){const K=[3,0,0,1,0,2,3,0,1,1,0,2][s];if(K==3||(m==2&&K==1))A.p('gung',m==2?.3:.2,1,when,{rev:.2});if(K==3||K==2)A.p('deok',m==2?.13:.08,1.05,when,{rev:.2});if(m==2&&s%3==0)A.p('buk',.22,1.1,when)}
 else if(s==0)A.p('gung',.1,1,when,{rev:.3})};
A.tick=m=>{if(!A.ready||!A.on||A.c.state!='running')return;const sp=m==2?.118:m?.152:.19;if(A.nx==null||A.nx<A.c.currentTime-.5){A.nx=A.c.currentTime+.1;A.st=A.st||0}while(A.nx<A.c.currentTime+.25){A.step(A.st++,A.nx,sp,m);A.nx+=sp}};
A.run=(a,v=.4,g=.07)=>{if(!A.ready)return;const t=A.c.currentTime;a.forEach((n,i)=>A.p('gaya',v,semi(nt(n)+3),t+i*g,{fx:1,rev:.4}))};

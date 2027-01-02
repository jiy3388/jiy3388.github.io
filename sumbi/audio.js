// 소리: 모두 계산으로 만든다
'use strict';
const A={on:true,ready:false,b:{},last:{},deep:0,chase:0,sea:0};
A.init=()=>{if(A.c){A.c.state!='running'&&A.c.resume&&A.c.resume();return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{A.c=new AC({latencyHint:'interactive'})}catch(e){return}const c=A.c,R=c.sampleRate,T=6.28318530718,nz=()=>Math.random()*2-1;
  A.m=c.createGain();A.m.gain.value=A.on?.85:0;const k=c.createDynamicsCompressor();k.threshold.value=-16;k.ratio.value=4;k.attack.value=.005;k.release.value=.2;A.m.connect(k);k.connect(c.destination);
  A.lp=c.createBiquadFilter();A.lp.type='lowpass';A.lp.frequency.value=12000;A.lp.Q.value=.3;A.lp.connect(A.m);A.bus=c.createGain();A.bus.gain.value=.8;A.bus.connect(A.lp);A.fxb=c.createGain();A.fxb.gain.value=.9;A.fxb.connect(A.m);
  const mk=(s,f)=>{const n=s*R|0,b=c.createBuffer(1,n,R),d=b.getChannelData(0);f(d,n);let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));const e=Math.min(400,n>>2);for(let i=0;i<n;i++)d[i]*=.9/m*(i>n-e?(n-i)/e:1);return b};
  const ir=c.createBuffer(2,R*2.6|0,R);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let l=0;for(let i=0;i<d.length;i++){const t=i/d.length;l+=(nz()-l)*(.45-.38*t);d[i]=l*Math.pow(1-t,2.6)*.6}}const cv=c.createConvolver();cv.buffer=ir;const cg=c.createGain();cg.gain.value=.6;cv.connect(cg);cg.connect(A.m);A.rev=cv;
  const B=A.b;
  B.gaya=mk(2.2,(d,n)=>{const N=Math.round(R/220),q=new Float32Array(N);let l=0;for(let i=0;i<N;i++){l+=(nz()-l)*.45;q[i]=l}let y=0;for(let i=0;i<n;i++){const k=i%N,a=q[k],b=q[(k+1)%N];q[k]=(a*.54+b*.46)*.9975;y+=(a-y)*.5;d[i]=y*Math.exp(-i/R*1.2)}});
  B.dae=mk(3,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R,F=440*(1+.011*Math.min(1,t*1.2)*Math.sin(t*T*4.4)-.02*Math.exp(-t*14));p+=T*F/R;l+=(nz()-l)*.3;d[i]=(Math.sin(p)+.3*Math.sin(p*2)+.12*Math.sin(p*3)+l*.14)*Math.min(1,t/.1)}});
  B.pad=mk(8,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;let v=0;for(const[f,a]of[[110,1],[110.5,.8],[165,.6],[164.6,.5],[220.4,.4],[330.3,.14],[440.7,.07]])v+=Math.sin(T*f*t)*a*(1+.3*Math.sin(t*T*f/700));d[i]=v*Math.min(1,t/2.2)*Math.min(1,(8-t)/3)}});
  B.bell=mk(1.4,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;d[i]=(Math.sin(T*880*t)+.4*Math.sin(T*2640*t)*Math.exp(-t*9)+.2*Math.sin(T*4750*t)*Math.exp(-t*18))*Math.exp(-t*4)}});
  B.sumbi=mk(1.9,(d,n)=>{let p=0,l=0,h=0;const f=t=>t<.55?1180+620*Math.sin(t/.55*1.57):t<.8?1800-90*Math.sin((t-.55)*25):1710*Math.pow(.62,(t-.8)/1.1)+0;for(let i=0;i<n;i++){const t=i/R,x=nz();p+=T*f(t)*(1+.008*Math.sin(t*T*6.5))/R;l+=(x-l)*.3;h+=(l-h)*.1;const e=Math.min(1,t/.08)*Math.pow(1-t/1.9,1.1)*(t>.5&&t<.62?.55:1);d[i]=(Math.sin(p)+.18*Math.sin(p*2)+(l-h)*.55)*e}});
  B.splash=mk(.9,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/R,x=nz();l+=(x-l)*(.5*Math.exp(-t*4)+.05);m+=(l-m)*.03;d[i]=(l-m)*Math.min(1,t/.02)*Math.exp(-t*4.5)}});
  B.bub=mk(.16,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(420+2600*t)/R;d[i]=Math.sin(p)*Math.sin(Math.min(1,t/.16)*Math.PI)}});
  B.pick=mk(.35,(d,n)=>{for(let i=0;i<n;i++){const t=i/R,f=t<.07?660:990;d[i]=(Math.sin(T*f*t)+.3*Math.sin(T*f*2*t))*Math.exp(-(t<.07?t*8:(t-.07)*11))}});
  B.tick=mk(.07,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/R;l+=(nz()-l)*.5;d[i]=(l+Math.sin(T*900*t))*Math.exp(-t*80)}});
  B.hurt=mk(.4,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(190-260*t)/R;l+=(nz()-l)*.2;d[i]=(Math.sin(p)+.3*Math.sign(Math.sin(p*1.5))+l)*Math.exp(-t*9)}});
  B.beat=mk(.5,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(48+40*Math.exp(-t*30))/R;d[i]=Math.sin(p)*(Math.exp(-t*14)+(t>.2?.7*Math.exp(-(t-.2)*16):0))}});
  B.wh=mk(.7,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/n,k=.02+.22*Math.sin(t*Math.PI);l+=(nz()-l)*k;m+=(l-m)*k;d[i]=(l-m*.6)*Math.sin(t*Math.PI)}});
  B.dol=mk(.6,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(3200+1500*Math.sin(t*16))/R;d[i]=Math.sin(p)*(.5+.5*Math.sign(Math.sin(t*T*(18+40*t))))*Math.sin(Math.min(1,t/.6)*Math.PI)}});
  B.roar=mk(2.6,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R,F=(62+44*Math.sin(Math.min(1,t/1.3)*Math.PI))*(1+.04*Math.sin(t*T*23));p+=T*F/R;l+=(nz()-l)*.12;let v=0;for(let h=1;h<9;h++)v+=Math.sin(p*h+Math.sin(p*.5))/h;d[i]=Math.tanh(v*1.6+l*2.2)*Math.min(1,t/.18)*Math.pow(1-t/2.6,1.3)}});
  B.whale=mk(4,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(150+90*Math.sin(t*1.5)+30*Math.sin(t*4.1))/R;d[i]=(Math.sin(p)+.3*Math.sin(p*2.01))*Math.sin(t/4*Math.PI)}});
  B.buk=mk(.7,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(62+95*Math.exp(-t*26))/R;l+=(nz()-l)*.16;d[i]=Math.sin(p)*Math.exp(-t*6.5)+l*1.1*Math.exp(-t*55)}});
  B.deok=mk(.22,(d,n)=>{let l=0,h=0;for(let i=0;i<n;i++){const t=i/R,x=nz();l+=(x-l)*.55;h+=(l-h)*.12;d[i]=(l-h)*1.2*Math.exp(-t*42)+.6*Math.sin(T*455*t)*Math.exp(-t*34)}});
  const loop=(s,f,g)=>{const b=mk(s,f);const src=c.createBufferSource();src.buffer=b;src.loop=true;const G=c.createGain();G.gain.value=0;src.connect(G);G.connect(A.m);src.start();return G};
  A.wav=loop(7,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(nz()-l)*(.06+.1*Math.pow(.5-.5*Math.cos(t*T),2));d[i]=l*(.25+.75*Math.pow(.5-.5*Math.cos(t*T),1.5))*Math.min(1,t*20,(1-t)*20)}});
  A.und=loop(6,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/n;l+=(nz()-l)*.02;m+=(l-m)*.05;d[i]=m*(.7+.3*Math.sin(t*T*3))*Math.min(1,t*12,(1-t)*12)}});
  A.next=c.currentTime+.1;A.st=0;A.ready=true};
A.p=(n,v=1,rate=1,when=0,o)=>{if(!A.ready||!A.on||A.c.state!='running')return;const c=A.c,s=c.createBufferSource();s.buffer=A.b[n];s.playbackRate.value=rate;const g=c.createGain(),t=Math.max(when||0,c.currentTime);g.gain.value=v;if(o&&o.d){g.gain.setValueAtTime(v,t+o.d);g.gain.exponentialRampToValueAtTime(.001,t+o.d+(o.r||.12))}s.connect(g);g.connect(o&&o.fx?A.fxb:A.bus);if(o&&o.rev){const r=c.createGain();r.gain.value=o.rev;g.connect(r);r.connect(A.rev)}s.start(t);if(o&&o.d)s.stop(t+o.d+(o.r||.12)+.02)};
A.x=(n,v=1,r=1,gap=.05,o)=>{if(!A.ready)return;const t=A.c.currentTime;if(t-(A.last[n]||-9)<gap)return;A.last[n]=t;A.p(n,v,r,0,Object.assign({fx:1,rev:.25},o))};
A.mute=m=>{A.on=!m;if(A.m)A.m.gain.value=m?0:.85};
const semi=n=>Math.pow(2,n/12);
// 평조(도레미솔라)와 계면조(라도레미솔)
const MJ=[0,2,4,7,9],MN=[0,3,5,7,10],nt=(K,i)=>Math.floor(i/5)*12+K[((i%5)+5)%5];
const ROOT=[3,0,-4,-2],ARP=[[0,2,3,5,3,2,7,5],[0,3,5,6,5,3,2,3],[0,2,4,5,7,5,4,2],[1,3,5,8,7,5,3,1]];
const MELO=[[7,,,,8,,,,5,,,,,,,],[8,,10,,9,,8,,7,,,,,,,],[10,,,,12,,10,,9,,8,,7,,,],[5,,7,,8,,7,,5,,,,,,,]];
A.tick=()=>{if(!A.ready||A.c.state!='running')return;const c=A.c,n=c.currentTime;const d=A.deep;A.lp.frequency.setTargetAtTime(A.sea?9000:lerp(5200,1900,d),n,.4);A.wav.gain.setTargetAtTime(A.sea?.3:.0,n,.5);A.und.gain.setTargetAtTime(A.sea?.05:.34,n,.5);
  if(A.next<n-.3)A.next=n+.05;const ch=A.chase;const spb=ch?.15:.30+.05*d;
  while(A.next<n+.25){const t=A.next,s=A.st%16,bar=Math.floor(A.st/16),K=ch||d>.45?MN:MJ,r=ch?[0,0,-4,-2][bar%4]:ROOT[bar%4]-(d>.45?3:0);
    if(ch){if(s%4==0)A.p('buk',s%8?.5:.8,1,t,{rev:.1});if(s==3||s==6||s==11||s==14)A.p('deok',.32,1,t);if(s==7||s==15)A.p('buk',.35,1.25,t);if(s%2==0)A.p('gaya',.42,semi(nt(K,[0,2,3,2,5,3,2,3][s/2])+r-12),t);if(s==0)A.p('pad',.3,semi(r),t);const m=MELO[bar%4][s];if(m!=null&&bar%8>3)A.p('dae',.2,semi(nt(K,m-5)),t,{d:spb*2.5,r:.2,rev:.5})}
    else{if(s==0&&bar%2==0)A.p('pad',.3+.1*d,semi(r-(d>.7?5:0)),t,{rev:.4});
      if(s%2==0){const q=ARP[bar%4][s/2];if(!(d>.45&&s%4))A.p('gaya',(s%8?.2:.3)*(1-.3*d),semi(nt(K,q)+r-(d>.45?12:0)),t,{rev:.45})}
      const m=MELO[bar%4][s];if(m!=null&&bar%8>=4)A.p('dae',.13,semi(nt(K,m-5)+3-(d>.45?3:0)),t,{d:spb*(s%4?1.8:4),r:.6,rev:1});
      if(d>.6&&(s==4||s==10)&&Math.random()<.5)A.p('bell',.05,semi(nt(MN,5+(Math.random()*6|0))),t,{rev:1})}
    A.next+=spb;A.st++}};

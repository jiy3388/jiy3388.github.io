// 소리: 모두 계산으로 만든다
'use strict';
const A={on:true,ready:false,b:{},last:{},mode:'title',fast:0,duck:1};
A.init=()=>{if(A.c){A.c.state!='running'&&A.c.resume&&A.c.resume();return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{A.c=new AC({latencyHint:'interactive'})}catch(e){return}const c=A.c,R=c.sampleRate,T=TAU,nz=()=>Math.random()*2-1;
 A.m=c.createGain();A.m.gain.value=A.on?.8:0;const k=c.createDynamicsCompressor();k.threshold.value=-15;k.ratio.value=4;k.attack.value=.004;k.release.value=.18;A.m.connect(k);k.connect(c.destination);A.bus=c.createGain();A.bus.gain.value=.62;A.bus.connect(A.m);A.fxb=c.createGain();A.fxb.gain.value=.95;A.fxb.connect(A.m);
 const mk=(s,f)=>{const n=s*R|0,b=c.createBuffer(1,n,R),d=b.getChannelData(0);f(d,n);let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));const e=Math.min(300,n>>2);for(let i=0;i<n;i++)d[i]*=.9/m*(i>n-e?(n-i)/e:1);return b},B=A.b;
 const ir=c.createBuffer(2,R*1.6|0,R);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let l=0;for(let i=0;i<d.length;i++){const t=i/d.length;l+=(nz()-l)*(.5-.4*t);d[i]=l*Math.pow(1-t,2.8)*.6}}const cv=c.createConvolver();cv.buffer=ir;const cg=c.createGain();cg.gain.value=.5;cv.connect(cg);cg.connect(A.m);A.rev=cv;
 // 악기
 B.gaya=mk(1.5,(d,n)=>{const N=Math.round(R/220),q=new Float32Array(N);let l=0;for(let i=0;i<N;i++){l+=(nz()-l)*.55;q[i]=l}let y=0;for(let i=0;i<n;i++){const k=i%N,a=q[k],b=q[(k+1)%N];q[k]=(a*.53+b*.47)*.996;y+=(a-y)*.6;d[i]=y*Math.exp(-i/R*1.8)}});
 B.taep=mk(2.2,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R,F=440*(1-.05*Math.exp(-t*26)+.010*Math.min(1,t*3)*Math.sin(t*T*6));p+=T*F/R;let v=0;for(let h=1;h<9;h++)v+=Math.sin(p*h)*[1,.9,1.15,.8,.55,.4,.25,.15][h-1]/1.5;d[i]=Math.tanh(v*.8)*Math.min(1,t/.02)}});
 B.dae=mk(2.4,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R,F=440*(1+.009*Math.min(1,t*1.5)*Math.sin(t*T*4.8)-.02*Math.exp(-t*18));p+=T*F/R;l+=(nz()-l)*.3;d[i]=(Math.sin(p)+.3*Math.sin(p*2)+.12*Math.sin(p*3)+l*.14)*Math.min(1,t/.05)}});
 B.bass=mk(.8,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*110/R;let v=0;for(let h=1;h<6;h++)v+=Math.sin(p*h)/h*Math.exp(-t*(3+h*3));d[i]=Math.tanh(v*1.6)*Math.exp(-t*2.5)}});
 B.pad=mk(5,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;let v=0;for(const[f,a]of[[220,1],[220.9,.8],[330,.6],[329.2,.5],[440.6,.4],[660.5,.12]])v+=Math.sin(T*f*t)*a;d[i]=v*Math.min(1,t/.8)*Math.min(1,(5-t)/2)}});
 B.bell=mk(1.2,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;d[i]=(Math.sin(T*880*t)+.4*Math.sin(T*2640*t)*Math.exp(-t*9)+.2*Math.sin(T*4750*t)*Math.exp(-t*18))*Math.exp(-t*5)}});
 B.buk=mk(.5,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(58+120*Math.exp(-t*32))/R;l+=(nz()-l)*.16;d[i]=Math.tanh((Math.sin(p)*Math.exp(-t*8)+l*1.1*Math.exp(-t*60))*1.5)}});
 B.deok=mk(.2,(d,n)=>{let l=0,h=0;for(let i=0;i<n;i++){const t=i/R,x=nz();l+=(x-l)*.55;h+=(l-h)*.12;d[i]=(l-h)*1.2*Math.exp(-t*38)+.6*Math.sin(T*455*t)*Math.exp(-t*34)}});
 B.kk=mk(.3,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;let v=0;for(const[f,a,q]of[[523,.6,16],[1210,1,13],[1785,.7,18],[2960,.6,24],[4310,.4,30]])v+=Math.sin(T*f*t)*a*Math.exp(-t*q);d[i]=v+nz()*.3*Math.exp(-t*90)}});
 B.jing=mk(3,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(168-14*Math.exp(-t*2))/R;d[i]=(Math.sin(p)+.6*Math.sin(p*2.02)*Math.exp(-t*2)+.5*Math.sin(p*2.98)*Math.exp(-t*3)+.3*Math.sin(p*4.1)*Math.exp(-t*6))*Math.exp(-t*1.4)*Math.min(1,t/.01)}});
 B.hat=mk(.06,(d,n)=>{let l=0;for(let i=0;i<n;i++){const x=nz();l+=(x-l)*.5;d[i]=(x-l)*Math.exp(-i/R*70)}});
 // 효과
 B.boost=mk(1.0,(d,n)=>{let l=0,m=0,p=0;for(let i=0;i<n;i++){const t=i/n,k=.08+.5*Math.pow(1-t,2);l+=(nz()-l)*k;m+=(l-m)*k*.5;p+=T*(130+420*Math.pow(1-t,3)+80*t)/R;d[i]=(l-m*.5)*Math.pow(1-t,1.6)+.35*Math.sin(p)*Math.pow(1-t,2)}});
 B.coin=mk(.3,(d,n)=>{for(let i=0;i<n;i++){const t=i/R,f=t<.05?1180:1760;d[i]=(Math.sin(T*f*t)+.35*Math.sin(T*f*2.01*t))*Math.exp(-(t<.05?t*6:(t-.05)*13))}});
 B.lv=mk(.35,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(500+1500*t)/R;d[i]=(Math.sin(p)+.3*Math.sin(p*2))*Math.exp(-t*9)+nz()*.2*Math.exp(-t*40)}});
 B.hit=mk(.6,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(260*Math.exp(-t*5)+60)/R;l+=(nz()-l)*.3;d[i]=Math.tanh((Math.sin(p+3*Math.sin(t*50))*Math.exp(-t*5)+l*1.5*Math.exp(-t*14))*1.6)}});
 B.bump=mk(.2,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(140-200*t)/R;l+=(nz()-l)*.3;d[i]=(Math.sin(p)+l)*Math.exp(-t*24)}});
 B.splat=mk(.45,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(180+500*t*t*6)/R;l+=(nz()-l)*(.1+.3*t);d[i]=(Math.sin(p)*.7+l)*Math.sin(Math.min(1,t/.45)*3.14)}});
 B.pop=mk(.3,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/R;l+=(nz()-l)*.4;d[i]=l*Math.exp(-t*18)+.5*Math.sin(T*(700-900*t)*t)*Math.exp(-t*16)}});
 B.roll=mk(.07,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;d[i]=Math.sin(T*900*t)*Math.exp(-t*60)}});
 B.get=mk(.6,(d,n)=>{for(let i=0;i<n;i++){const t=i/R;let v=0;[659,784,988,1319].forEach((f,j)=>{const q=t-j*.06;if(q>0)v+=(Math.sin(T*f*q)+.3*Math.sin(T*f*2*q))*Math.exp(-q*8)});d[i]=v}});
 B.jump=mk(.5,(d,n)=>{let p=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(260+900*t)/R;d[i]=(Math.sin(p)+.4*Math.sin(p*3))*Math.exp(-t*5)*Math.min(1,t/.01)}});
 B.wh=mk(.5,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/n,k=.04+.3*Math.sin(t*3.14);l+=(nz()-l)*k;m+=(l-m)*k;d[i]=(l-m*.6)*Math.sin(t*3.14)}});
 B.boom=mk(1.2,(d,n)=>{let p=0,l=0;for(let i=0;i<n;i++){const t=i/R;p+=T*(40+70*Math.exp(-t*12))/R;l+=(nz()-l)*(.35*Math.exp(-t*4)+.02);d[i]=Math.tanh((Math.sin(p)*Math.exp(-t*4)+l*1.6*Math.exp(-t*4.5))*1.6)}});
 B.thun=mk(2.2,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/R;l+=(nz()-l)*(.6*Math.exp(-t*6)+.03);m+=(l-m)*.5;d[i]=Math.tanh(m*3)*Math.exp(-t*1.8)*(.7+.3*Math.sin(t*37))}});
 B.cheer=mk(2.6,(d,n)=>{let l=0,m=0;const v=[...Array(16)].map(()=>[240+Math.random()*420,Math.random()*6,2+Math.random()*4]);const ph=v.map(()=>0);for(let i=0;i<n;i++){const t=i/R;let s=0;v.forEach((q,j)=>{ph[j]+=T*q[0]*(1+.1*Math.sin(t*q[2]+q[1]))/R;s+=Math.sin(ph[j])+.5*Math.sin(ph[j]*2)+.3*Math.sin(ph[j]*3)});const x=nz();l+=(x-l)*.25;m+=(l-m)*.06;d[i]=(s*.05+(l-m)*1.2)*Math.min(1,t/.25)*Math.pow(1-t/2.6,1.1)}});
 const loop=(s,f)=>{const b=mk(s,f),q=c.createBufferSource();q.buffer=b;q.loop=true;const g=c.createGain();g.gain.value=0;q.connect(g);g.connect(A.fxb);q.start();return{g:g.gain,r:q.playbackRate}};
 A.eng=loop(1,(d,n)=>{let l=0;const P=[];for(let h=1;h<12;h++)P.push([h,1/Math.pow(h,.9),Math.random()*6]);for(let i=0;i<n;i++){const t=i/R;let v=0;for(const[h,a,p]of P)v+=Math.sin(T*h*60*t+p)*a;l+=(nz()-l)*.2;d[i]=(v*.5+l*.9*Math.sin(i/n*3.14))*(.8+.2*Math.sin(T*15*t))}});
 A.slide=loop(1.5,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/n;l+=(nz()-l)*.6;m+=(l-m)*.25;d[i]=(l-m)*(.7+.3*Math.sin(T*40*t))*Math.min(1,t*30,(1-t)*30)}});
 A.wind=loop(4,(d,n)=>{let l=0,m=0;for(let i=0;i<n;i++){const t=i/n;l+=(nz()-l)*.12;m+=(l-m)*.03;d[i]=(l-m)*(.7+.3*Math.sin(T*t*3))*Math.min(1,t*20,(1-t)*20)}});
 A.next=c.currentTime+.1;A.st=0;A.ready=true};
A.p=(n,v=1,rate=1,when=0,o)=>{if(!A.ready||!A.on||A.c.state!='running')return;const c=A.c,s=c.createBufferSource();s.buffer=A.b[n];s.playbackRate.value=rate;const g=c.createGain(),t=Math.max(when||0,c.currentTime);g.gain.value=v;if(o&&o.d){g.gain.setValueAtTime(v,t+o.d);g.gain.exponentialRampToValueAtTime(.001,t+o.d+(o.r||.08))}s.connect(g);let e=g;if(o&&o.pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=clamp(o.pan,-1,1);g.connect(p);e=p}e.connect(o&&o.fx?A.fxb:A.bus);if(o&&o.rev){const r=c.createGain();r.gain.value=o.rev;e.connect(r);r.connect(A.rev)}s.start(t);if(o&&o.d)s.stop(t+o.d+(o.r||.08)+.02)};
A.x=(n,v=1,r=1,gap=.04,o)=>{if(!A.ready)return;const t=A.c.currentTime;if(t-(A.last[n]||-9)<gap)return;A.last[n]=t;A.p(n,v,r,0,Object.assign({fx:1},o))};
A.mute=m=>{A.on=!m;if(A.m)A.m.gain.value=m?0:.8};
A.engine=(on,v,sl,bo)=>{if(!A.ready)return;const t=A.c.currentTime;A.eng.g.setTargetAtTime(on?.05+.05*v+bo*.05:0,t,.08);A.eng.r.setTargetAtTime(.7+1.15*v+bo*.35,t,.07);A.slide.g.setTargetAtTime(on&&sl?.13:0,t,.04);A.slide.r.setTargetAtTime(.8+.25*sl,t,.05);A.wind.g.setTargetAtTime(on?.1*v*v+bo*.12:0,t,.15)};
// 곡: 길마다 음계와 빠르기가 다르다. 숫자는 음계 칸
const SONG={
title:{bpm:118,K:[0,2,4,7,9],r:0,ch:[0,0,-5,-3],lead:'dae',M:['7...8.7.5...4...','5...7.5.4...2...','4...5.7.8...7...','5.......5.......']},
dano:{bpm:152,K:[0,2,4,7,9],r:2,ch:[0,-3,-5,-3],lead:'taep',M:['7.78..7.5.57..5.','4.45..4.2.24..2.','5.57..8.a.a8..7.','8.7.5.7.5.......','a.a8..a.c.ca..8.','7.78..7.5.57..5.','4.5.7.8.7.5.4.2.','5.......5.5.5...']},
sea:{bpm:140,K:[0,3,5,7,10],r:-2,ch:[0,-4,-2,-5],lead:'dae',M:['5...7.8.7...5...','7...8.a.8.......','a..8..7.5...7...','5.......3...5...','8...a.b.a...8...','7...8.7.5.......','3..5..7.8..7..5.','5...............']},
snow:{bpm:146,K:[0,2,4,7,9],r:5,ch:[0,-5,-3,-7],lead:'dae',bell:1,M:['5.7.8...7.5.7...','8.a.8.7.5.......','4.5.7...5.4.5...','7.......7.8.a...','c...a.8.a...8.7.','8...7.5.7.......','4.5.7.8.a.8.7.5.','5...............']},
star:{bpm:160,K:[0,3,5,7,10],r:0,ch:[0,-4,-2,3],lead:'taep',bell:1,M:['5.5.8.8.a.a.8...','7.7.5.5.7.......','8.8.a.a.c.c.a...','8.7.5.7.8.......','c...a.c.d...c.a.','8...a.8.7.......','5.7.8.a.c.a.8.7.','8...8...8.......']}};
const semi=n=>Math.pow(2,n/12),nt=(K,i)=>Math.floor(i/5)*12+K[mod(i,5)];
A.song=m=>{if(A.mode!=m){A.mode=m;A.st=0;if(A.ready)A.next=A.c.currentTime+.12}};
A.tick=()=>{if(!A.ready||A.c.state!='running')return;const S=SONG[A.mode];if(!S)return;const n=A.c.currentTime;if(A.next<n-.3)A.next=n+.05;const spb=60/S.bpm/4/(1+A.fast*.1),up=A.fast?2:0;
 while(A.next<n+.22){const t=A.next,s=A.st%16,bar=(A.st/16)|0,r=S.ch[(bar>>1)%4]+S.r+up,sec=(bar>>3)%3,full=A.mode!='title',mel=S.M[bar%S.M.length],ch=mel[s],g=(s%4==2?.06:0)*spb;
  if(full){if(s==0||s==8||(s==6&&bar%2)||s==10)A.p('buk',s==0?.9:.65,s==10?1.15:1,t+g);if(s==4||s==12)A.p('deok',.5,1,t);if(s%2==0)A.p('hat',s%4?.16:.09,1,t+g);if(sec>0&&(s==3||s==7||s==11||s==14))A.p('deok',.2,1.3,t+g);if(s%4==2||s==15)A.p('kk',.07+.04*(s==15),1,t+g);if(s==0&&bar%4==0)A.p('jing',.22,1,t,{rev:.3});
   if([0,3,6,8,11,14].includes(s))A.p('bass',.5,semi(r+(s==6||s==14?12:0)+(r>4?-12:0)),t,{d:spb*1.6,r:.05})}else if(s%8==0)A.p('buk',.25,.9,t,{rev:.3});
  const ar=[0,2,4,5,7,5,4,2,1,4,5,7,9,7,5,4];if(full?(s%2==0||sec==2):s%2==0)A.p('gaya',full?.24:.3,semi(nt(S.K,ar[(s+bar*3)%16]%10)+S.r+up),t+g,{rev:.25});
  if(s==0&&bar%2==0)A.p('pad',full?.16:.22,semi(r),t,{rev:.4});
  if(ch!='.'&&(sec!=1||!full)){let L=1;while(s+L<16&&mel[s+L]=='.')L++;L=Math.min(L,8);const q=parseInt(ch,16);A.p(S.lead,S.lead=='taep'?.13:.2,semi(nt(S.K,q-5)+S.r+up+(S.lead=='taep'?0:0)),t,{d:spb*L*.85,r:.1,rev:.35});if(S.bell)A.p('bell',.07,semi(nt(S.K,q-5)+S.r+up),t,{rev:.5})}
  if(sec==1&&full&&s%2==0&&[0,1,3,4,6].includes(s/2))A.p('gaya',.3,semi(nt(S.K,[5,7,8,7,10,8,7,5][(s/2+bar)%8])+S.r+up),t,{rev:.35});
  A.next+=spb;A.st++}};

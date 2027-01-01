/* 소리는 전부 그 자리에서 만든다: 종소리, 슬리퍼 소리, 음악 */
window.makeSound=()=>{let C=null,out,mus,fxb,lp,on=true,noise;const store=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};on=store('lunch.sound')!=='0';
const f=n=>440*2**((n-69)/12);
const start=()=>{if(C){C.state==='suspended'&&C.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A();out=C.createGain();out.gain.value=on?.8:0;const cp=C.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;out.connect(cp).connect(C.destination);
 mus=C.createGain();mus.gain.value=0;lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=14000;mus.connect(lp).connect(out);fxb=C.createGain();fxb.gain.value=.9;fxb.connect(out);
 /* 복도 울림 */
 const len=C.sampleRate*1.3,ir=C.createBuffer(2,len,C.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**3.2;}const cv=C.createConvolver();cv.buffer=ir;const w=C.createGain();w.gain.value=.17;fxb.connect(cv).connect(w).connect(out);
 noise=C.createBuffer(1,C.sampleRate,C.sampleRate);const n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;};
const env=(g,t,a,d,v)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);};
const tone=(type,fr,t,d,v,to,o={})=>{const s=C.createOscillator(),g=C.createGain();s.type=type;s.frequency.setValueAtTime(fr,t);if(o.slide)s.frequency.exponentialRampToValueAtTime(o.slide,t+(o.st||d));env(g,t,o.a||.004,d,v);let n=s;if(o.lp){const b=C.createBiquadFilter();b.type='lowpass';b.Q.value=o.q||1;b.frequency.setValueAtTime(o.lp,t);b.frequency.exponentialRampToValueAtTime(Math.max(120,o.lp*.25),t+d);n=s.connect(b);}n.connect(g).connect(to||fxb);s.start(t);s.stop(t+d+(o.a||0)+.05);};
const hiss=(t,d,v,fr,q,to,type='bandpass',sl)=>{const s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain();s.buffer=noise;s.loop=true;b.type=type;b.frequency.setValueAtTime(fr,t);if(sl)b.frequency.exponentialRampToValueAtTime(sl,t+d);b.Q.value=q;env(g,t,.003,d,v);s.connect(b).connect(g).connect(to||fxb);s.start(t,Math.random()*.5);s.stop(t+d+.05);};
let pl=0,plT=0;const now=()=>C.currentTime;
const FX={
 bell(){/* 딩동댕동 */[76,72,74,67,0,67,74,76,72].forEach((n,i)=>{if(!n)return;const t=now()+i*.46;for(const [m,v,d] of[[1,.2,1.7],[2.01,.07,1.1],[3.02,.035,.7],[.5,.05,1.9]])tone('sine',f(n)*m,t,d,v);});},
 step(l){const t=now();hiss(t,.045,.13,l?1500:1900,1.1);tone('sine',l?150:170,t,.05,.10,null,{slide:80});hiss(t+.055,.03,.05,3600,2);},
 jump(){const t=now();tone('triangle',320,t,.2,.16,null,{slide:760});hiss(t,.16,.06,900,1,null,'bandpass',2400);},
 land(){const t=now();hiss(t,.07,.2,800,.9);tone('sine',130,t,.09,.24,null,{slide:60});},
 slide(){hiss(now(),.5,.2,2600,.8,null,'bandpass',900);},
 lane(){hiss(now(),.09,.07,1700,1.4,null,'bandpass',3000);},
 ticket(){const t=now();pl=t-plT<.7?Math.min(pl+1,9):0;plT=t;const n=[79,81,84,86,88,91,93,96,98,100][pl];tone('sine',f(n),t,.22,.13);tone('triangle',f(n+12),t+.03,.16,.05);},
 milk(){const t=now();[60,64,67,72,76,79].forEach((n,i)=>tone('square',f(n),t+i*.045,.22,.06,null,{lp:3500}));hiss(t,1.1,.13,500,.7,null,'bandpass',5200);},
 hit(){const t=now();tone('sine',190,t,.24,.5,null,{slide:48});hiss(t,.2,.36,700,.6);[.07,.14,.24].forEach((d,i)=>hiss(t+d,.06,.13,1800+i*700,3));},
 bump(){const t=now();tone('sine',240,t,.14,.3,null,{slide:90});tone('triangle',520,t+.03,.12,.1,null,{slide:300});},
 smash(){const t=now();hiss(t,.3,.34,1100,.5);tone('sawtooth',300,t,.2,.14,null,{slide:70,lp:1800});tone('sine',f(84),t+.05,.3,.08);},
 pass(){const t=now();tone('triangle',f(84),t,.09,.10);tone('triangle',f(91),t+.06,.16,.10);},
 clear(){tone('sine',f(88),now(),.12,.06);},
 leap(){const t=now();[72,79,84,91].forEach((n,i)=>tone('triangle',f(n),t+i*.05,.24,.11));},
 slip(){const t=now();tone('sine',500,t,.6,.16,null,{slide:1500});tone('sine',720,t+.1,.5,.07,null,{slide:1900});},
 zone(){const t=now();tone('triangle',f(52),t,.3,.2);tone('triangle',f(51),t+.18,.5,.2);},
 good(){const t=now();[76,81,85,88].forEach((n,i)=>tone('sine',f(n),t+i*.07,.35,.11));},
 whistle(){const t=now();for(const [d,l] of[[0,.13],[.19,.62]]){const s=C.createOscillator(),m=C.createOscillator(),mg=C.createGain(),g=C.createGain();s.type='square';s.frequency.value=2750;m.frequency.value=42;mg.gain.value=190;m.connect(mg).connect(s.frequency);g.gain.setValueAtTime(.0001,t+d);g.gain.linearRampToValueAtTime(.085,t+d+.015);g.gain.setValueAtTime(.085,t+d+l-.05);g.gain.linearRampToValueAtTime(.0001,t+d+l);s.connect(g).connect(fxb);s.start(t+d);m.start(t+d);s.stop(t+d+l);m.stop(t+d+l);hiss(t+d,l,.05,5200,2);}},
 tick(){tone('triangle',f(72),now(),.12,.2);},go(){const t=now();tone('triangle',f(84),t,.4,.22);tone('square',f(72),t,.3,.06,null,{lp:3000});},
 ui(){tone('triangle',f(79),now(),.08,.12);},
 snore(){const t=now();hiss(t,.8,.09,260,2,null,'bandpass',420);hiss(t+1.1,.7,.05,900,3,null,'bandpass',500);},
 wake(){const t=now();tone('triangle',300,t,.25,.2,null,{slide:1100});},
 door(){const t=now();tone('sine',95,t,.28,.5,null,{slide:40});hiss(t,.3,.3,420,.7);},
 win(n){const t=now(),L=n?[[72,0],[72,.14],[72,.28],[76,.42],[79,.7],[76,.98],[84,1.12]]:[[67,0],[66,.24],[65,.48],[64,.8]];L.forEach(([k,d],i)=>{const l=i===L.length-1?1.1:.2;tone('square',f(k),t+d,l,.08,null,{lp:3800});tone('triangle',f(k-12),t+d,l,.14);if(n)tone('square',f(k-5),t+d,l,.045,null,{lp:3000});});}};
/* 음악: 16분음표 표를 미리미리 걸어 둔다 */
const BPM=152,ST=60/BPM/4;let mode='',nxt=0,pos=0,tm=0;
const CH=[[57,60,64],[53,57,60],[60,64,67],[55,59,62],[57,60,64],[53,57,60],[50,53,57],[52,56,59]];
const ME=['a..c..e.d.c.a...','c..a..f.e.d.c...','e..g..c5..g.e.g.','d..b..g.a.b.d...','a..c..e.a5.g.e.c','f..a..c5.a.f.a..','d.f.a.f.d.e.f.a.','g#.b.e5.d5.b.g#.'];
const NN={c:72,'c5':84,d:74,'d5':86,e:76,'e5':88,f:77,g:79,'g#':80,a:69,'a5':81,b:71};
const mel=ME.map(s=>{const o=[];let i=0;while(i<s.length){if(s[i]==='.'){o.push(0);i++;continue;}let t=s[i++];if(s[i]==='#')t+=s[i++];if(s[i]==='5')t+=s[i++];o.push(NN[t]);}while(o.length<16)o.push(0);return o.slice(0,16);});
const seq=()=>{if(!C||!mode)return;while(nxt<now()+.16){const b=(pos>>4)%8,s=pos%16,t=Math.max(nxt,now()+.005),c=CH[b],second=(pos>>7)%2;
 if(mode==='run'||mode==='title'){const q=mode==='title'?.55:1;
  if(mode==='run'){if(s%4===0){tone('sine',150,t,.16,.55,mus,{slide:44,st:.09});}if(s%8===4){hiss(t,.13,.26,1900,.7,mus);tone('triangle',210,t,.08,.16,mus,{slide:120});}hiss(t,s%4===2?.07:.025,s%4===2?.11:.06,8500,.8,mus,'highpass');}
  else if(s%8===0)tone('sine',120,t,.14,.3,mus,{slide:48});
  const bs=[1,0,0,1,0,0,1,0,1,0,0,1,0,1,0,0][s];if(bs)tone('sawtooth',f(c[0]-24+(s===13?7:0)),t,.16,.24*q,mus,{lp:900,q:4});
  if([2,6,10,14].includes(s))for(const n of c)tone('square',f(n+12),t,.07,.028*q,mus,{lp:2600});
  const m=mel[b][s];if(m){tone('square',f(m+(second?0:0)),t,.17,.062*q,mus,{lp:4200});tone('triangle',f(m+(second?12:0)),t,.2,.06*q,mus);}}
 else if(mode==='sneak'){if(s%4===0)tone('triangle',f([45,48,51,50][(s>>2)%4]+(b%2?-2:0)),t,.13,.3,mus);if(s%8===6)tone('triangle',f(c[1]+12),t,.07,.1,mus);if(s%4===2)hiss(t,.02,.05,6000,2,mus);}
 nxt+=ST;pos++;}};
setInterval(seq,45);
const music=m=>{if(m===mode)return;if(!C){mode=m;return;}const t=now();if(!mode){nxt=t+.06;pos=0;}mode=m;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(m?(m==='title'?.5:m==='sneak'?.75:.62):0,t,.08);};
const api={start,music,get on(){return on;},toggle(){on=!on;try{localStorage.setItem('lunch.sound',on?'1':'0');}catch(e){}if(C)out.gain.setTargetAtTime(on?.8:0,now(),.03);return on;},hush(v){if(C)lp.frequency.setTargetAtTime(v?500:14000,now(),.1);},pause(v){if(C)v?C.suspend():C.resume();}};
for(const k in FX)api[k]=(...a)=>{if(C&&on)try{FX[k](...a);}catch(e){}};return api;};

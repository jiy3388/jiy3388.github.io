/* 소리: 전부 Web Audio로 그 자리에서 만든다 */
'use strict';
const Snd={on:false,
 init(){if(this.on)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{const c=this.c=new A();this.on=true;const o=this.out=c.createDynamicsCompressor();o.threshold.value=-14;o.ratio.value=5;o.connect(c.destination);this.sfx=c.createGain();this.mus=c.createGain();this.sfx.connect(o);this.mus.connect(o);
  const n=c.sampleRate,b=this.nz=c.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const ir=c.createBuffer(2,n*1.1|0,n);for(let k=0;k<2;k++){const e=ir.getChannelData(k);for(let i=0;i<e.length;i++)e[i]=(Math.random()*2-1)*Math.pow(1-i/e.length,3.2);}const rv=c.createConvolver();rv.buffer=ir;this.rev=c.createGain();this.rev.gain.value=.22;this.rev.connect(rv);rv.connect(o);this.vol();
  const r=this.roll={s:c.createBufferSource(),f:c.createBiquadFilter(),g:c.createGain()};r.s.buffer=b;r.s.loop=true;r.f.type='lowpass';r.f.frequency.value=200;r.g.gain.value=0;r.s.connect(r.f).connect(r.g).connect(this.sfx);r.s.start();setInterval(()=>this.tick(),50);}catch(e){this.on=false;}},
 vol(){if(!this.on)return;this.sfx.gain.value=Save.d.opt.snd;this.mus.gain.value=Save.d.opt.mus*.5;},
 wakeUp(){if(this.on&&this.c.state==='suspended')this.c.resume();},
 tone(f,t,d,o={}){const c=this.c,a=c.createOscillator(),g=c.createGain();a.type=o.w||'sine';a.frequency.setValueAtTime(f,t);if(o.to)a.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t+(o.sl||d));const v=o.v??.3;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0008,t+d);let n=a;if(o.lp){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=o.lp;n.connect(l);n=l;}n.connect(g);g.connect(o.bus||this.sfx);if(o.rv)g.connect(this.rev);a.start(t);a.stop(t+d+.03);},
 noise(t,d,o={}){const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nz;s.loop=true;f.type=o.t||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);f.Q.value=o.q||1;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v??.3,t+(o.a||.002));g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f).connect(g).connect(o.bus||this.sfx);if(o.rv)g.connect(this.rev);s.start(t,Math.random());s.stop(t+d+.03);},
 last:{},
 play(k,a=0,b=0){if(!this.on||this.c.state!=='running')return;const t=this.c.currentTime,L=this.last;if(k==='stick'){if(t-(L.s||0)<.028)return;L.s=t;}else if(t-(L[k]||0)<.05)return;L[k]=t;const T=(...x)=>this.tone(...x),N=(...x)=>this.noise(...x);
  switch(k){
   case'stick':{const sc=[0,2,4,7,9,12,14,16,19,21,24],n=sc[Math.min(a,10)];const big=clamp(b);const f=(big>.55?230:440)*Math.pow(2,n/12);T(f*.7,t,.13,{to:f*1.5,sl:.05,w:'sine',v:.26});T(f*2.02,t+.02,.09,{w:'triangle',v:.09,rv:1});N(t,.05,{f:900+big*-500,q:2,v:.2});if(big>.5)T(110,t,.2,{to:55,v:.45*big});break;}
   case'big':T(82,t,.5,{to:38,v:.7});N(t,.35,{t:'lowpass',f:900,to:120,v:.5});[0,4,7,12].forEach((n,i)=>T(330*2**(n/12),t+i*.05,.35,{w:'triangle',v:.16,rv:1}));break;
   case'jump':T(190,t,.28,{to:190+430*a+150,sl:.18,v:.35});N(t,.12,{f:600,to:2400,v:.15});break;
   case'land':T(150,t,.16,{to:60,v:clamp(a*.22,0,.5)});N(t,.08,{t:'lowpass',f:500,v:clamp(a*.15,0,.3)});break;
   case'slam':T(120,t,.45,{to:32,v:.85});N(t,.3,{t:'lowpass',f:1600,to:100,v:.55});T(520,t+.03,.25,{to:130,w:'triangle',v:.2});break;
   case'bump':T(260,t,.22,{to:70,w:'square',lp:900,v:.28});T(90,t,.25,{to:45,v:.6});N(t,.12,{f:1800,v:.25});break;
   case'nudge':T(170,t,.07,{to:120,w:'triangle',v:.16});N(t,.04,{f:2400,v:.08});break;
   case'scare':T(900,t,.09,{to:1500,w:'triangle',v:.12});T(1300,t+.1,.1,{to:1900,w:'triangle',v:.1});break;
   case'attack':[0,1,2].forEach(i=>T(420-i*90,t+i*.06,.12,{w:'sawtooth',lp:1400,v:.18}));break;
   case'yeot':[0,4,7,11,14,19].forEach((n,i)=>T(523*2**(n/12),t+i*.07,.6,{w:'triangle',v:.2,rv:1}));break;
   case'goal':[0,4,7,12,7,12,16].forEach((n,i)=>{T(392*2**(n/12),t+i*.11,.5,{w:'square',lp:2400,v:.13,rv:1});T(196*2**(n/12),t+i*.11,.4,{w:'triangle',v:.14});});break;
   case'fail':[7,6,5,4,0].forEach((n,i)=>T(220*2**(n/12),t+i*.2,.45,{w:'triangle',v:.22,rv:1}));break;
   case'tick':T(1200,t,.04,{w:'square',lp:3000,v:.08});break;case'tock':T(900,t,.05,{w:'square',lp:3000,v:.1});break;
   case'ui':T(660,t,.07,{to:990,w:'triangle',v:.2});break;case'back':T(660,t,.08,{to:440,w:'triangle',v:.18});break;
   case'talk':{const f=520+a*160;T(f*(1+Math.random()*.25),t,.055,{w:'triangle',to:f*1.25,v:.12});break;}
   case'kingtalk':T(110+Math.random()*50,t,.08,{w:'sawtooth',lp:700,v:.2});break;
   case'stamp':T(100,t,.3,{to:40,v:.9});N(t,.12,{t:'lowpass',f:2500,v:.6});break;
   case'count':T(440,t,.18,{w:'triangle',v:.3,rv:1});break;case'go':T(880,t,.5,{w:'triangle',v:.35,rv:1});T(1320,t,.5,{w:'triangle',v:.2,rv:1});break;
   case'whoosh':N(t,.6,{f:300,to:2400,q:.8,v:.3});break;case'boom':if(a<1){T(82,t,.24,{to:34,v:a});N(t,.12,{t:'lowpass',f:500,to:90,v:a*.35});break;}T(70,t,1.4,{to:22,v:1});N(t,1.1,{t:'lowpass',f:1400,to:60,v:.8,rv:1});break;
   case'meow':T(520,t,.32,{to:380,w:'sawtooth',lp:1500,v:.12});break;case'star':T(1046*2**([0,2,4,7,9][a%5]/12),t,.4,{w:'triangle',v:.2,rv:1});break;
   case'gong':[1,1.48,2.02,2.7].forEach((m,i)=>T(130*m,t,2.2-i*.3,{v:.25/(i+1),rv:1}));break;}},
 rolling(sp,R,gr){if(!this.on)return;const r=this.roll,t=this.c.currentTime;r.g.gain.setTargetAtTime(gr?clamp(sp)*.11:0,t,.06);r.f.frequency.setTargetAtTime(90+380/(1+R*3)+sp*160,t,.08);},
 /* ── 배경 음악: 오음계 가락 + 장구 장단 ── */
 songs:{
  title:{bpm:92,key:57,ch:[0,5,3,4],mel:'0-2-4---|7-4-2---|0-2-4-2-|0---4---',bass:'0---7---',dr:'k--t--k-|k-ts-tkt',lead:'bell'},
  class:{bpm:112,key:60,ch:[0,3,4,0,0,3,4,4],mel:'4-4279-7|4-2-0---|2-24579-|9-7-4---|4-4279-7|9-c-9---|7-4-2-42|0---0---',bass:'0--00-7-',dr:'k-tsk-ts|k-tskkts',lead:'pluck'},
  hall:{bpm:124,key:57,ch:[0,0,5,5,3,3,4,4],mel:'0-0-4-7-|97-47---|9-9-c-9-|7-4-2---|5-5-9-c-|c-9-7-4-|2-4-7-9-|7---4-2-',bass:'0-0-7-0-',dr:'k-skk-st|k-skkkst',lead:'square'},
  boss:{bpm:138,key:50,ch:[0,0,1,0,0,0,6,5],mel:'0-00-3-0|5-3-0-a-|1-11-5-1|0---7---|0-00-3-5|7-5-3-5-|a-a-7-5-|3-1-0---',bass:'00-00-0-',dr:'k-tkk-st|kktkk-ss',lead:'saw',minor:1},
  chase:{bpm:156,key:52,ch:[0,0,3,3,5,5,4,4],mel:'7-7-7-57|3-0-3-5-|8-8-8-78|5-3-5---|c-c-a-c-|a-8-7-5-|7-7-b-7-|5---7---',bass:'0-000-00',dr:'k-tkk-tk|k-tkkskk',lead:'square',minor:1},
  lunch:{bpm:118,key:62,ch:[0,4,5,3],mel:'7--4-79-|9-7-4-2-|4--7-9c-|c-9-7---',bass:'0-7-0-7-',dr:'k--sk-s-|k-tsktst',lead:'pluck'},
  yard:{bpm:128,key:55,ch:[0,3,0,4,5,3,4,0],mel:'0-4-7-9-|c-9-7---|7-9-7-4-|2---2-4-|9-9-c-e-|c-9-7-9-|7-4-2-4-|0---7---',bass:'0-7-0-7-',dr:'k-tsk-ts|kkts-kst',lead:'brass'},
  city:{bpm:134,key:58,ch:[0,5,3,4,0,5,3,4],mel:'c--c-9-7|9-7-4---|5-7-9-c-|b-9-7---|c--c-e-c|9-7-9---|c-9-7-5-|7---7-9-',bass:'0-00-0-7',dr:'k-tskkts|k-tsk-ss',lead:'brass'},
  moon:{bpm:84,key:64,ch:[0,5,3,4,0,5,3,0],mel:'7---4---|9---7---|c---9-7-|4---2---|7---9---|c---e---|c---7---|0-------',bass:'0-------',dr:'--------|--------',lead:'bell'}},
 cur:null,step:0,next:0,
 music(k){if(this.want===k)return;this.want=k;this.cur=this.songs[k]||null;this.step=0;if(this.on)this.next=this.c.currentTime+.08;},
 tempo:1,
 tick(){if(!this.on||!this.cur||this.c.state!=='running')return;const s=this.cur,t0=this.c.currentTime,d=60/(s.bpm*this.tempo)/2;if(this.next<t0-.5)this.next=t0+.05;while(this.next<t0+.32){const t=this.next,b=this.step>>3,i=this.step&7,B=this.mus,ch=s.ch[b%s.ch.length],rt=s.minor?[0,1,3,5,7,8,10][ch]:[0,2,4,5,7,9,11][ch];const hz=n=>440*2**((n-69)/12);
   const P=s.mel.split('|'),D=s.dr.split('|'),part=(b/s.ch.length|0)%4,m=P[b%P.length][i],o={bus:B};
   if(m&&m!=='-'&&part!==3){const n=parseInt(m,16),f=hz(s.key+12+n+(part===2?0:0));if(s.lead==='pluck'){this.tone(f,t,.42,{...o,w:'triangle',v:.34,rv:1});this.tone(f*2,t,.12,{...o,v:.12});this.tone(f*1.03,t,.05,{...o,to:f,w:'sawtooth',lp:2500,v:.1});}else if(s.lead==='bell'){this.tone(f,t,1.3,{...o,v:.26,rv:1});this.tone(f*3.01,t,.5,{...o,v:.06,rv:1});}else if(s.lead==='square')this.tone(f,t,.2,{...o,w:'square',lp:2200,v:.15,rv:1});else if(s.lead==='brass'){this.tone(f,t,.27,{...o,w:'sawtooth',lp:1900,a:.02,v:.17,rv:1});this.tone(f*.5,t,.25,{...o,w:'square',lp:900,v:.09});}else this.tone(f,t,.22,{...o,w:'sawtooth',lp:1500,v:.2});}
   const q=s.bass[i];if(q&&q!=='-')this.tone(hz(s.key-24+rt+(+q)),t,.24,{...o,w:'triangle',v:.42,lp:700});
   if(i%4===2||(part>0&&i%2===0&&i)){const tri=s.minor?[0,3,7]:[0,4,7];tri.forEach((n,k)=>this.tone(hz(s.key+(rt>7?-12:0)+rt+(ch===1||ch===5||ch===2?n===4?3:n:n)),t,.16,{...o,w:'triangle',v:.075}));}
   const r=D[b%D.length][i];if(r==='k'){this.tone(125,t,.18,{...o,to:46,v:.65});}if(r==='t')this.noise(t,.05,{...o,f:3200,q:3,v:.32});if(r==='s'){this.noise(t,.11,{...o,f:1700,q:.8,v:.4});this.tone(210,t,.08,{...o,to:140,v:.2});}if(i%2&&s.dr[0]!=='-')this.noise(t,.025,{...o,t:'highpass',f:7000,v:.12});
   if(part===3&&i===0&&b%2===0)this.tone(hz(s.key+24+[0,7,4,9][b%4]),t,.6,{...o,v:.12,rv:1});this.step++;this.next+=d*(i%2?.94:1.06);}}
};

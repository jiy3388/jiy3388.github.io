// 소개 영상 장면표. 가상 시간으로 한 장씩 그린다
(()=>{const G$=s=>document.querySelector(s);const BT=.4;
const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;width:1280px;height:720px;z-index:200;pointer-events:none;overflow:hidden';document.body.append(ov);
const bgd=document.createElement('div');bgd.style.cssText='position:fixed;inset:0;width:1280px;height:720px;z-index:-1';document.body.prepend(bgd);
const S=h=>`<svg viewBox="0 0 1280 720" style="position:absolute;inset:0;width:1280px;height:720px">${h}</svg>`;
const big=(x,y,s,t,c=PA,r=-5)=>{const w=t.split(' '),L=w.map(v=>[...v].length*.86*s),tot=L.reduce((a,b)=>a+b,0)+(w.length-1)*s*.4;let p=-tot/2;return`<g transform="translate(${x} ${y}) rotate(${r})">${w.map((v,i)=>{const h=sfx(p+L[i]/2,0,s,v,c,0,.86);p+=L[i]+s*.4;return h}).join('')}</g>`};
const bar=t=>P('M0 566H1280V676H0Z',K,0,0)+T(640,642,64,t,PA);
const bg=(c,x,y,f)=>F('M0 0H1280V720H0Z',c)+`<g transform="translate(${x} ${y}) scale(2)">${focus(0,0,150,130,90,f,.75)}</g>`;
const ph=(x,y,s,r=0)=>{const g=G$('#g');g.style.display='';g.style.left=x+'px';g.style.top=y+'px';g.style.transform=`scale(${s}) rotate(${r}deg)`};const no=()=>G$('#g').style.display='none';
const zoomTop=()=>ph(-2,-66*3.3-6,3.3);
const run=n=>{for(let i=0;i<n;i++)__tick()};
const go=(i,a)=>{G$('#g').style.display='';G$('#mfx').replaceChildren();G$('#tfx').replaceChildren();ssaem.start(i,false);G$('#tip').hidden=true;if(a!=null)ssaem.setAct(a);ssaem.g.left=50;ssaem.g.talk=50;run(7);return ssaem.g};
const act=(i,a,lab,c,f,side,pre,at)=>({d:BT,set(){const g=go(i,a);pre?.(g);const L=side?0:648;ph(L,-262*1.622,1.622);bgd.innerHTML=S(bg(c,side?960:320,360,f));ov.innerHTML=S(big(side?956:324,350,170,lab,YE==c?PA:YE,-7))},at});
const T1=(k,a,b,c,f)=>({d:BT,set(){no();bgd.innerHTML=S(bg(c,890,360,f)+who(k+'-face',890,790,640));ov.innerHTML=S(big(320,230,84,a,PA,-4)+big(320,430,b.length>4?122:126,b,YE,-4))}});
const com=(i,a,n,l1,l2,c,f)=>({d:.8,set(){const g=go(i,a);g.dd=[0,1];g.done=[5,0,1,2,3,4];g.strikes=n-1;ssaem.caught();run(75);document.querySelectorAll('.skip,#next').forEach(e=>e.remove());ph(830,0,.923);bgd.innerHTML=S(bg(c,420,360,f));ov.innerHTML=S(big(400,190,92,l1,PA,-4)+big(400,430,l2.length>4?118:200,l2,YE,-5))}});
const gag=(i,a,n,txt,x)=>({d:.6,set(){const g=go(i,a);g.dd=[0,1];g.done=[5];g.strikes=n-1;ssaem.caught();run(75);document.querySelectorAll('.skip').forEach(e=>e.remove());ph(-2,-487*3.32,3.32);bgd.innerHTML='';ov.innerHTML=S(bar(txt))}});
self.SHOTS=[
 {d:1.6,set(){const g=go(1,0);zoomTop();ov.innerHTML=S(bar('쌤이 칠판을 보는 동안만…'))}},
 {d:.8,set(){const g=go(1,0);ph(445,0,.923);ov.innerHTML=S(big(225,360,180,'자유',YE,-8)+big(1060,360,150,'시간!',YE,6));bgd.innerHTML=S(bg('#d8402f',640,360,'#f5bf3a'))},at:{.25:()=>ssaem.reply(ssaem.g.chat.o.findIndex(v=>v[1]))}},
 act(1,0,'채팅','#2f8076','#1f5a53',0,null,{.1:()=>ssaem.reply(ssaem.g.chat.o.findIndex(v=>v[1]))}),
 act(1,2,'간식','#d8402f','#8f2417',1,g=>{g.beat=ssaem.TUNE.beat*.72-.17},{.17:()=>ssaem.bite()}),
 act(0,1,'화장','#f08a8a','#b8405a',0,g=>{g.done=[5,0,1,2,3];g.li=4;ssaem.TUNE.drawSpeed=230;ssaem.setAct(1);run(12);g.draw={id:1,q:[...ssaem.samp[4][0]]}},{each:()=>{const g=ssaem.g;if(g.draw&&g.li==4){const s=ssaem.samp[4];g.draw.q=[...s[Math.min(s.length-1,Math.floor(g.prog)+8)]]}}}),
 act(2,3,'쪽지','#5a8f4a','#33602a',1,g=>{const q=g.sl[g.tg];ssaem.toss([(195-q.x)/2.3,(148-q.y)/2.3]);run(4)}),
 act(2,4,'낙서','#5b3f8a','#2b1a4a',0,g=>{g.dq=[0,1,2,3,4,5];ssaem.setAct(4);g.dn=5;const d=DOOD[0];self.dt=i=>{const y=DRAW.at('art',d),ys=d.p.map(q=>q[1]+y),cy=(Math.min(...ys)+Math.max(...ys))/2;ssaem.dotTap(195+d.p[i][0],88+d.p[i][1]+y-cy)};dt(5)},{.05:()=>dt(6),.13:()=>dt(7)}),
 act(3,5,'웹툰','#e07b2a','#a04a10',1,g=>{g.tn=2;ssaem.setAct(5);run(16)},{.1:()=>ssaem.toonDown()}),
 act(4,6,'졸기','#36456b','#141c38',0,g=>{g.nd=1.5;g.np=.52;g.nw=0},{.3:()=>ssaem.napTap()}),
 {d:.8,still:1,set(){no();bgd.innerHTML=S(F('M0 0H1280V720H0Z','#f5bf3a')+`<g transform="translate(640 380) scale(1.6)">${focus(0,0,210,170,130,'#1d1714')}</g>`+who('fash-panic',240,740,400)+who('sport-panic',1050,740,380)+who('ban-panic',640,830,480));ov.innerHTML=S(big(640,150,124,'멈칫!',RE,-3))}},
 {d:.8,set(){const g=go(1,0);run(3);g.left=0;run(1);const r=Math.random;Math.random=()=>.9;g.left=0;ssaem.press();g.hid=true;run(4);Math.random=r;g.left=9;zoomTop();bgd.innerHTML='';ov.innerHTML=''}},
 {d:1.2,set(){const g=go(1,2);g.t=30;run(3);g.left=0;run(1);g.left=.22;g.lateOK=1;ph(445,0,.923);bgd.innerHTML=S(bg('#f3d36a',640,360,'#fffaf0'));ov.innerHTML=S(big(222,360,120,'시치미',RE,-7)+big(1062,360,110,'뚝!',RE,6))},at:{.02:()=>{ssaem.TUNE.fake=0;ssaem.press();ssaem.g.hideIn=0},.4:()=>{ssaem.g.left=9}}},
 T1('sci','느긋한','과학 쌤','#9adcf0','#4a9ab8'),T1('home','깐깐한','담임 쌤','#7a4a8a','#3b1f4a'),T1('art','괴짜','미술 쌤','#5a8f4a','#33602a'),T1('pe','열혈','체육 쌤','#e07b2a','#a03010'),T1('cold','서늘한','역사 쌤','#6a5fa0','#1f1838'),T1('tiger','호랑이','인성부장','#d8402f','#4a0f0a'),
 com(0,1,1,'한 번 걸리면','주의!','#2f8076','#1f5a53'),com(2,4,2,'두 번이면','혼남!','#e07b2a','#a03010'),com(5,2,3,'세 번이면','학생인성부!','#4d4660','#15101f'),
 gag(0,1,2,'압수한 화장품, 쌤이 써 봤다',900),gag(2,4,2,'내 낙서, 쌤이 따라 했다',860),
 {d:.8,set(){const g=go(3,0);g.t=30;ssaem.press();g.st='look';g.hid=true;g.left=0;run(1);G$('#tip').hidden=true;run(6);zoomTop();bgd.innerHTML='';ov.innerHTML=S(bar('갑자기 교실 체육?!'))},at:{.2:()=>ssaem.gymTap(ssaem.g.gym.p),.4:()=>ssaem.gymTap(ssaem.g.gym.p),.6:()=>ssaem.gymTap(ssaem.g.gym.p)}},
 gag(4,6,2,'그리고 쌤도 졸리다',900),
 {d:1.6,set(){no();bgd.innerHTML=S(bg('#2c2540',900,360,'#15101f')+`<g transform="translate(610 -230) scale(1.46)">${ENDING[1].art().replace(/<path[^>]*fill="#8f2417"[^>]*\/>/,'')}</g>`);ov.innerHTML=S(T(330,300,60,'그런데 이 딴짓,',PA)+big(320,410,84,'전부 이유가',YE,-3)+big(320,540,100,'있다?!',YE,-3))}},
 {d:3.2,set(){no();bgd.innerHTML=S(F('M0 0H1280V720H0Z','#f5bf3a')+`<g transform="translate(640 330) scale(1.6)">${focus(0,0,185,140,150,'#d8402f')}</g>`+who('home-mad',640,640,500,-3)+who('cold-face',200,500,270,-5)+who('tiger-face',1080,500,290,5)+who('tough-happy',130,690,260)+who('fash-panic',1030,690,260)+who('sport-panic',1180,690,230)+who('lady-panic',285,690,230)+who('ban-calm',640,740,250));ov.innerHTML=S(`<g class="ttl">${big(640,150,128,'쌤 온다!',PA,-2)}</g>`+P('M0 600H1280V720H0Z',K,0,0)+T(640,646,44,'지금 바로! 설치 없이 무료',YE)+T(640,690,36,'jiy3388.github.io',PA))}}
];
let t=0;SHOTS.forEach(s=>{s.t=t;t=+(t+s.d).toFixed(3)});self.TOTAL=t;
self.frameAt=(s,f)=>{const u=f/30;for(const k in s.at||{}){if(k=='each')s.at.each();else if(!s.did?.[k]&&u>=+k-1e-6){(s.did??={})[k]=1;s.at[k]()}}if(f)__tick();G$('#tip').hidden=true;
 const z=1+.1*Math.max(0,1-u/.14)**2+.03*u/s.d,sh=s.still?[(f%2?5:-5),0]:[0,0];for(const e of[ov,bgd]){e.style.transform=`translate(${sh[0]}px,0) scale(${z})`;e.style.transformOrigin='640px 360px'}document.body.style.background=''};
})();

'use strict';
{
const $=s=>document.querySelector(s),R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],mix=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
const svg=(vb,c,x='')=>`<svg viewBox="${vb}" ${x}>${c}</svg>`,img=n=>`<img src="img/${n}.webp" alt="" draggable="false">`,cl=$('#g').classList;
// ==== 숫자 조절판: 난이도는 여기만 고치면 된다 ====
const TUNE={round:90,write:[3.4,6.6],hint:[1.05,.7],look:[1.1,2.4],grace:.2,fake:.2,hide:[.12,.3,.15],chew:1.2,near:.32,
 susDelay:2,susHold:9,susDecay:2.5,goal:[9,8,14],chatTime:7,beat:1.35,beatHit:.72,beatWin:.19,drawSpeed:115,safe:3};
const NAME=['채팅','화장','간식'];
const FR={별:'fash-happy',나래:'lady-happy',달음:'sport-happy',책희:'book-happy',도란:'tough-happy',해:'sleep-happy',남고:'food-happy'};
const CHAT=[['별','케이크 무슨 맛으로 해?','딸기 어때?','수학 맛','지우개 맛'],['나래','몇 명분 사야 해?','반 전체니까 스물넷','나 혼자 먹게 하나','만 명분'],['달음','체육관 언제 비어?','점심시간에 비어','300년 뒤에','체육관이 뭐야?'],['책희','롤링 페이퍼 누가 돌려?','내가 1분단 맡을게','쌤한테 부탁하자','종이는 먹는 거야'],['도란','쌤 얼굴 그리는 중. 안경 색?','은색이야','투명 망토색','안경이 쌤을 썼어'],['해','나 졸려…','5분만 버텨!','칠판에 가서 자','나도 네 꿈꿀래'],['남고','빵 몇 개 던져 줘?','던지지 말고 놓고 가','쌤한테 던져','냉장고째로'],['별','쌤 지금 어디 봐?','칠판! 지금이야','네 영혼을 보고 있어','우주를 봐'],['나래','초는 몇 개 꽂지?','하나만 크게 꽂자','산불 날 만큼','초대신 연필'],['달음','풍선 다 불었어','최고! 숨겨 둬','지금 터뜨려!','풍선한테 사과해'],['책희','편지 첫 줄 뭐라고 써?','사랑하는 선생님께','받아라, 도전장','가격표를 붙여'],['도란','쌤 웃는 얼굴 본 적 있어?','급식에 돈가스 나온 날','전설로만 들었어… 용처럼','거울 속에서'],['해','노래는 뭐 부를까?','스승의 은혜','자장가. 내가 잘게','교가 랩 버전'],['남고','담장 밑에서 기다린다','종 치면 갈게!','담장이랑 결혼해','쌤 보낼게'],['별','비밀 지키고 있지?','당연하지, 쉿!','현수막 걸었어','교장쌤만 알아'],['나래','리본은 무슨 색?','노란색이 예뻐','콧물색','안 보이는 색'],['달음','선물 숨길 데 있어?','청소함 뒤!','교탁 위!','내 콧구멍'],['해','칠판에 뭐라고 쓸까?','선생님, 고맙습니다','오늘 휴업','빌려 간 돈 갚아']];
const QUIZ=[['오늘의 시','진달래꽃','지은이 김소월','‘진달래꽃’은 누가 썼지?','김소월','김소금','진달래 본인'],['오늘의 시','서시','지은이 윤동주','‘서시’를 쓴 시인은?','윤동주','윤동생','서 씨'],['맞춤법','며칠 (O)','몇 일 (X)','바른 말은 어느 쪽이지?','며칠','몇 일','메칠'],['속담','가는 말이 고와야','오는 말이 곱다','가는 말이 고우면?','오는 말이 곱다','말이 안 돌아온다','말이 당근을 먹는다'],['오늘의 단어','시나브로: 모르는','사이에 조금씩','‘시나브로’의 뜻은?','모르는 사이에 조금씩','신난 브로콜리','빨리빨리']];
// 화장 선: ban-face 그림의 좌표
const LINE=[[[205,318],[190,300],[165,295],[140,304],[122,325],[92,308]],[[322,318],[340,300],[365,295],[392,304],[410,325],[442,308]],[[112,412],[126,392],[134,424],[150,396],[158,428],[174,402]],[[370,402],[386,428],[394,396],[410,424],[418,392],[432,412]],[[226,460],[246,478],[272,486],[298,478],[318,460]]];
const SHADE=[['#1d1714','#1d1714','#f08a8a','#f08a8a','#d8304a'],['#2a4fb0','#2a4fb0','#ff9d5c','#ff9d5c','#ff5a7a'],['#7a3fa0','#7a3fa0','#f77fb4','#f77fb4','#a3123f']],WD=[7,7,13,13,12];
const samp=LINE.map(p=>{const o=[];for(let i=0;i<p.length-1;i++){const[a,b]=[p[i],p[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3);for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}o.push(p[p.length-1]);return o});
// 분칠: 얼굴 살갗 모양(눈은 뺀다)과 그 안의 점들. 점이 다 칠해지면 끝
const POW=5,SKIN='M108 300Q104 380 122 428Q150 484 210 526L272 554L334 526Q392 484 420 428Q436 380 434 300Q350 272 272 276Q190 272 108 300Z',EYES=el(172,340,54,48)+el(370,340,54,48);
const FACE=[];for(let y=300;y<550;y+=34)for(let x=120;x<430;x+=34)if(((x-271)/160)**2+((y-385)/165)**2<1&&Math.hypot(x-172,y-340)>40&&Math.hypot(x-370,y-340)>40)FACE.push([x,y]);
const powder=id=>{const all=g.done.includes(POW);if(!all&&!g.pow.some(v=>v>0))return'';return`<clipPath id="${id}"><path d="${SKIN+EYES}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})" opacity="${all&&g.thick?.92:.5}">${all?F(SKIN,'#fff'):FACE.map((q,i)=>g.pow[i]?dot(q[0],q[1],14+12*Math.min(1,g.pow[i]),14+12*Math.min(1,g.pow[i]),'#fff'):'').join('')}</g>`};
const poly=a=>a.length>1?'M'+a.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L'):'';
// ==== 소리: 전부 즉석에서 만든다 ====
let AC,master,on=true,noise;try{on=localStorage.ssaemSnd!=='0'}catch{}
const audio=()=>{if(!AC){const C=self.AudioContext||self.webkitAudioContext;if(!C)return;AC=new C();master=AC.createGain();master.connect(AC.destination);noise=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}AC.resume();master.gain.value=on?.5:0};
const tone1=(f,d=.1,type='triangle',v=.3,at=0,to=f)=>{if(!AC||!on)return;const t=AC.currentTime+at,o=AC.createOscillator(),q=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);q.gain.setValueAtTime(v,t);q.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(q);q.connect(master);o.start(t);o.stop(t+d)};
const hiss=(f,d,v=.3,at=0,q=2)=>{if(!AC||!on)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(a);a.connect(master);s.start(t);s.stop(t+d)};
const S={tok:()=>hiss(2600,.04,.22),pop:()=>tone1(620,.08,'sine',.3,0,980),ok:()=>[660,880].forEach((f,i)=>tone1(f,.1,'triangle',.3,i*.07)),no:()=>tone1(200,.25,'sawtooth',.15,0,120),hint:()=>{tone1(1250,.09,'square',.18);tone1(1250,.12,'square',.18,.12)},look:()=>{hiss(900,.25,.5,0,.7);tone1(110,.5,'sawtooth',.25,0,70)},caught:()=>[392,370,349,196].forEach((f,i)=>tone1(f,i==3?.7:.17,'sawtooth',.22,i*.17)),chip:()=>[0,.05,.1].forEach(a=>hiss(3800,.04,.4,a)),loud:()=>[0,.05,.1,.16,.2].forEach(a=>hiss(2400,.08,.8,a,.8)),draw:()=>hiss(5200,.05,.05),buzz:()=>{tone1(95,.18,'square',.16);tone1(95,.18,'square',.16,.24)},bell:()=>[659,523,587,392,392,587,659,523].forEach((f,i)=>tone1(f,.5,'sine',.32,i*.28)),near:()=>[784,988,1319].forEach((f,i)=>tone1(f,.12,'square',.13,i*.06)),laugh:()=>[500,430,500,430,360].forEach((f,i)=>tone1(f,.09,'triangle',.3,i*.1))};
const BASS=[110,0,165,0,131,0,165,0,98,0,147,0,123,0,147,0],MEL=[440,0,0,523,0,494,0,0,392,0,0,494,0,440,415,0];let beatN=0,beatT=0;
const music=dt=>{beatT-=dt;if(beatT>0)return;beatT=.17-.03*g.t/TUNE.round;const i=beatN++%16;if(BASS[i])tone1(BASS[i],.12,'triangle',.22);if(MEL[i]&&beatN%64>16)tone1(MEL[i],.08,'square',.045);if(i%4==2)S.tok()};
const vib=p=>{try{navigator.vibrate?.(p)}catch{}};
// ==== 화면 그리기 ====
const fit=()=>{const s=Math.min(innerWidth/390,innerHeight/780);$('#g').style.transform=`scale(${s})`;$('#g').style.left=(innerWidth-390*s)/2+'px';$('#g').style.top=Math.max(0,(innerHeight-780*s)/2)+'px'};
addEventListener('resize',fit);fit();
$('#room').className=$('#look').className=$('#back').className='fill';
$('#room').innerHTML=svg('0 92 390 224',room({plain:1}),'preserveAspectRatio="none"');
const lk=(c,x)=>svg('0 0 390 224',F('M0 0H390V224H0Z',c)+focus(195,120,110,90,110,'#15101f')+focus(195,120,140,120,50,'#8d7ab3',.6)+x);
$('#look').innerHTML=lk('#4a3b66',who('home-face',195,318,268))+lk('#7a2f3c',who('home-happy',170,300,250)+bubble(318,60,130,54,'다 보인다~',21,PA,250,110))+lk('#2c2540',who('home-face',195,640,640)+sfx(330,180,32,'지그시',PA,-6));
$('#tea').innerHTML=img('home-full');
$('#back').innerHTML=svg('0 362 390 214',backwall(),'preserveAspectRatio="none"');
document.querySelectorAll('#girl img').forEach(i=>{i.src=`img/${i.dataset.k}.webp`;i.draggable=false});
$('#book').innerHTML=svg('58 486 274 184',G(292,556,.8,phoneBack(-120),17)+lunch(96,546,-18)+`<g class="bk b0">${book()}</g><g class="bk b1" transform="rotate(180 195 578)">${book()}</g><g class="bk b2">${book('ABC').replace(/#4f8a80/g,'#b8505a').replace(/#3f6e68|#3f6e66/g,'#93404a')}</g>`,'style="width:390px;height:262px"');
$('#frame').innerHTML=pen('M6 71H384V262L6 287Z',5)+pen('M6 296L384 271V474H6Z',5);
const icon=()=>{$('#snd').innerHTML=svg('0 0 24 24',`<path d="M3 9h4l6-5v16l-6-5H3z" fill="#fffaf0"/>${on?'<path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="#fffaf0" stroke-width="2"/>':'<path d="M16 9l6 6m0-6l-6 6" stroke="#f5bf3a" stroke-width="2.5"/>'}`)};icon();
$('#snd').onclick=()=>{on=!on;try{localStorage.ssaemSnd=on?1:0}catch{}audio();icon()};
const fx=(box,x,y,s,t,c=PA,r=-8)=>{const d=document.createElement('div');d.className='fx';d.style.cssText=`left:0;top:0;width:390px;height:220px;transform-origin:${x}px ${y}px`;d.innerHTML=svg('0 0 390 220',sfx(x,y,s,t,c,r),'width="390" height="220"');$(box).append(d);setTimeout(()=>d.remove(),900)};
let eyeV=-1;const eye=o=>{o=Math.round(o);if(o==eyeV)return;eyeV=o;const l=`M2 22Q45 ${22-o*2} 88 22Q45 ${22+o*2} 2 22Z`;$('#eye').innerHTML=F(l,'#fff')+`<clipPath id="ec"><path d="${l}"/></clipPath><g clip-path="url(#ec)">${dot(45,22,13,13,o>13?RE:TE)+dot(45,22,6)}</g>`};eye(5);
const tip=t=>{$('#tip').hidden=!t;if(t)$('#tip').textContent=t};
// ==== 한 판의 상태 ====
let g=null,run=false,first=true,holding=false,best=0;try{first=!localStorage.ssaemSeen;best=+localStorage.ssaemBest||0}catch{}
const fresh=()=>({t:0,st:'write',left:first?7:4.5,strikes:0,sus:0,score:0,combo:0,maxCombo:0,near:0,act:0,cnt:[0,0,0],gone:[0,0,0],hid:false,hideIn:0,hidAt:-9,hidFor:0,chew:0,after:0,quizAt:R(34,50),quizDone:false,pal:false,turns:0,caughtT:0,lookT:0,chat:null,deck:mix(CHAT),li:POW,shade:0,pow:FACE.map(()=>0),rub:0,dust:0,thick:0,done:[],smear:{},prog:0,draw:null,beat:0,tapped:false,q:pick(QUIZ),steps:0,lessons:first});
const PALS={tough:'happy',fash:'happy',lady:'happy',sport:'happy',book:'happy',sleep:'face'};
const seat=()=>mix(Object.keys(PALS)).slice(0,2).forEach((n,i)=>$('#m'+(i+1)).innerHTML=img(n+'-'+PALS[n])+img(n+'-panic'));
const LINES=['밑줄 쫙!','별표 세 개!','시험에 나온다~','졸지 말고~','여기가 중요해','자, 따라 읽자','작년에도 나왔다'];
const popup=(box,cls,h,ms)=>{const d=document.createElement('div');d.className=cls;d.innerHTML=h;$(box).append(d);setTimeout(()=>d.remove(),ms)};
const lecture=()=>popup('#tfx','talk',svg('0 0 170 46',bubble(85,23,160,38,pick(LINES),19)),1700);
const POSE=['모범생!','끄덕끄덕','초롱초롱','집중!','열공 중'];
const fever=v=>{if(cl.contains('fever')==v)return;cl.toggle('fever',v);if(v){fx('#mfx',195,80,46,'몰입!',YE,-5);S.near()}};
const add=(p)=>{g.combo++;g.maxCombo=Math.max(g.maxCombo,g.combo);g.score+=Math.round(p*Math.min(3,1+Math.floor(g.combo/5)*.5));$('#score').textContent=g.score;if(g.combo>=8)fever(true)};
const sus=v=>{g.sus=Math.max(0,Math.min(100,g.sus+v));$('#sus div i').style.transform=`scaleX(${g.sus/100})`;$('#sus').classList.toggle('hot',g.sus>=60);$('#pal').hidden=g.pal||g.sus<45||g.st!='write'};
const goal=k=>{g.cnt[k]++;if(g.cnt[k]==TUNE.goal[k]){g.score+=500;$('#score').textContent=g.score;fx('#mfx',195,90,42,NAME[k]+' 성공!',YE,-5);S.near()}tabs()};
const tabs=()=>{$('#tabs').innerHTML=NAME.map((n,i)=>`<button data-i="${i}" ${g.gone[i]?'disabled':''} class="${i==g.act?'on ':''}${g.cnt[i]>=TUNE.goal[i]?'done':''}">${n} ${g.gone[i]?'압수':g.cnt[i]>=TUNE.goal[i]?'★':g.cnt[i]+'/'+TUNE.goal[i]}</button>`).join('')};
const setAct=i=>{if(g.gone[i])return;endDraw();if(i&&g.st=='write')tip('');g.act=i;[0,1,2].forEach(k=>$('#a'+k).classList.toggle('on',k==i));tabs();if(!i&&!g.chat)nextChat();if(i==1)mirror();if(i==2)snack()};
const face=()=>{const f=g.hid||holding?'calm':g.st=='hint'?'panic':'happy';if($('#girl').dataset.f!=f)$('#girl').dataset.f=f};
const state=(s,left)=>{g.st=s;g.left=left;cl.remove('write','hint','look','quizz');cl.add(s=='quiz'?'quizz':s);if(s!='write')$('#tfx').replaceChildren();
 if(s=='write'){eye(5);board();g.talk=R(.8,1.8)}
 if(s=='hint'){eye(11);S.hint();fx('#tfx',300,60,64,'!',RE,8);fx('#tfx',300,150,42,'멈칫');vib(30)}
 if(s=='look'){const lv=g.patrol?2:Math.random()<.3?1:0;$('#look').dataset.v=lv;if(g.hid&&!g.chew&&!g.dust)fx('#mfx',Math.random()<.5?74:316,130,26,pick(POSE),YE,-4);eye(16);g.lookT=0;g.turns++;S.look();fx('#tfx',62,60,58,'홱');
  if(g.hid&&g.t-g.hidAt<TUNE.near)nearMiss();
  if(g.hid&&g.chew>0){sus(18);fx('#mfx',90,110,28,'볼 빵빵',YE)}
  const half=g.li==POW&&g.pow.some(v=>v>0)?1:0,m=Object.keys(g.smear).length+half;if(g.dust>0){sus(15);S.loud();fx('#tfx',300,170,40,'콜록!',PA,6)}else if(g.thick)fx('#tfx',300,170,36,'귀신?!',PA,6);if(m){sus(12*m);fx('#mfx',310,110,28,'얼굴이…?',YE,6)}}
 sus(0);face()};
const nearMiss=()=>{g.near++;g.score+=200;$('#score').textContent=g.score;fx('#mfx',195,70,44,'아슬아슬!',YE,-6);S.near()};
const board=()=>{$('#chalk').innerHTML=`<span></span><br><b></b><br><span></span>`;const e=$('#chalk').children;e[0].textContent=g.q[0];e[2].textContent=g.q[1];e[4].textContent=g.q[2]};
const newWrite=()=>{const p=g.t/TUNE.round,w=TUNE.write;state('write',(R(w[0],w[1])-p*1.1)*(g.t<g.after?.55:1))};
const hintLen=()=>g.lessons&&g.turns<2?2.1-g.turns*.4:TUNE.hint[0]+(TUNE.hint[1]-TUNE.hint[0])*g.t/TUNE.round;
// ==== 딴짓 1: 채팅 ====
const nextChat=()=>{if(!g.deck.length)g.deck=mix(CHAT);const m=g.deck.pop(),o=mix([[m[2],1],[m[3],0],[m[4],0]]);g.chat={m,o,left:TUNE.chatTime,lock:0};
 $('#a0').innerHTML=`<div class="av">${img(FR[m[0]])}</div><div class="q"></div><div class="tm"></div>${o.map((v,i)=>`<button class="ch" data-i="${i}" style="top:${51+i*42}px"></button>`).join('')}`;$('#a0 .q').textContent=m[1];document.querySelectorAll('#a0 .ch').forEach((b,i)=>b.textContent=o[i][0]);S.pop()};
const canAct=()=>run&&g&&!holding&&!g.hid&&(g.st=='write'||g.st=='hint'||(g.st=='look'&&g.lookT<TUNE.grace));
const reply=i=>{const c=g.chat;if(!canAct()||g.act||!c||c.lock)return;const ok=c.o[i][1],b=document.querySelectorAll('#a0 .ch')[i];b.classList.add(ok?'ok':'no');c.lock=ok?.4:1.1;g.said=[c.m[1],c.o[i][0]];if(ok){S.ok();add(100);goal(0)}else{S.no();g.combo=0;$('#a0 .q').textContent=pick(['…뭐?','잘못 보냈지?','읽고 말 잃음','무슨 소리야'])}};
$('#a0').addEventListener('pointerdown',e=>{const b=e.target.closest('.ch');if(b)reply(+b.dataset.i)});
// ==== 딴짓 2: 화장 ====
const strokes=(z=1)=>powder('pw'+(z>1?1:0))+g.done.filter(i=>i<POW).map(i=>`<path d="${poly(samp[i])}" stroke="${SHADE[g.shade][i]}" stroke-width="${WD[i]*z}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${i>1?.75:1}"/>`).join('')+Object.keys(g.smear).map(i=>{const[a,b]=samp[i][samp[i].length>>1],d=a<272?-1:1;return`<path d="M${a} ${b}l${8*d} 40l${14*d} -14l${4*d} 44l${16*d} -12l${2*d} 34" stroke="${SHADE[g.shade][i]}" stroke-width="${9*z}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`}).join('');
const paint=()=>{$('#paint').innerHTML=`<g transform="translate(27.8 0) scale(.7915)">${strokes(1.7)}</g>`+(g.chew>0?[132,340].map(x=>E(x,322,46,40,'#fbd0b4',5)+dot(x,326,20,10,'#f2a08e')).join(''):'');$('#puffy').innerHTML=g.chew>0?COMIC.cheeks(152,352,292,.95):''};
const mirror=()=>{const pw=g.li==POW,p=pw?[[271,415]]:samp[g.li],s=pw?.6:1.5,cx=p.reduce((a,q)=>a+q[0],0)/p.length,cy=p.reduce((a,q)=>a+q[1],0)/p.length;g.cam=[181-cx*s,(pw?82:66)-cy*s,s];
 if(!$('#a1 .cam'))$('#a1').innerHTML=`<div class="mir"><div class="cam">${img('ban-face')}<svg viewBox="0 0 539 640"></svg></div></div><div class="how"></div>`;$('#a1 .how').textContent=pw?'문질러서 뽀얗게!':'아래쪽을 누른 채 움직이면 붓이 선을 따라가요';$('#a1 .how').classList.toggle('side',pw);$('#a1 .how').hidden=g.cnt[1]>(pw?6:2);
 $('#a1 .cam').style.transform=`translate(${g.cam[0]}px,${g.cam[1]}px) scale(${s})`;drawMirror()};
// 붓: 붓끝이 (x,y), 손잡이는 손가락이 있는 아래쪽으로 뻗는다
const brush=(x,y,c)=>G(x,y,.62,P('M-4 24L22 14L100 218L72 228Z','#d8402f',4,4,0)+P('M-6 25L23 14L26 23L-3 34Z',YE,3,0)+P('M0 0Q-13 12 -6 25L23 14Q17 2 0 0Z',c,3.5,0));
const puff=(x,y)=>G(x,y,1.5,(g.dust>.4?Array.from({length:7},()=>dot(R(-60,60),R(-50,40),R(4,11),undefined,'#fff')).join(''):'')+P('M10 18L58 70L44 82L-2 30Z','#d8402f',4,3,3)+E(0,0,36,30,'#f7b6c2',4)+E(-4,-5,24,18,'#ffe3e8',0));
const drawMirror=()=>{if(g.li==POW){$('#a1 .cam svg').innerHTML=strokes()+`<path d="${SKIN}" stroke="#d8402f" stroke-width="6" stroke-dasharray="12 11" fill="none"/>`+puff(...(g.draw?g.draw.q:[271,430]));return}
 const p=samp[g.li],n=Math.floor(g.prog),t=p[Math.min(n,p.length-1)];$('#a1 .cam svg').innerHTML=strokes()+`<path d="${poly(p)}" stroke="#d8402f" stroke-width="4" stroke-dasharray="7 7" fill="none"/><path d="${poly(p.slice(0,n+1))}" stroke="${SHADE[g.shade][g.li]}" stroke-width="${WD[g.li]}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${dot(...p[p.length-1],7,7,RE)}${brush(...(g.draw?g.draw.q:t),SHADE[g.shade][g.li])}`};
const local=e=>{const r=$('#a1').getBoundingClientRect(),k=r.width/390;return[((e.clientX-r.left)/k-14-g.cam[0])/g.cam[2],((e.clientY-r.top)/k-10-g.cam[1])/g.cam[2]]};
const lineDone=()=>{g.draw=null;delete g.smear[g.li];g.done.push(g.li);g.prog=0;add(150);S.ok();goal(1);g.li=(g.li+1)%6;if(g.li==POW){g.done=[];g.pow.fill(0);g.rub=0;g.thick=0;g.shade=(g.shade+1)%3;fx('#mfx',195,80,38,'변신 완료!',YE)}paint();mirror()};
// 거의 다 그렸으면(85%) 손을 떼도 완성으로 친다
const endDraw=()=>{if(!g||!g.draw)return;if(g.li==POW){g.draw=null;paint();if(g.act==1)drawMirror();return}if(g.prog>samp[g.li].length*.85)return lineDone();g.draw=null;if(g.prog>5){g.smear[g.li]=1;g.combo=0;g.prog=0;S.no();fx('#mfx',90,90,36,'삐끗!',RE);paint()}else g.prog=0;if(g.act==1)drawMirror()};
$('#a1').addEventListener('pointerdown',e=>{if(!canAct()||g.draw)return;e.preventDefault();const f=local(e);if(g.li==POW){g.draw={id:e.pointerId,q:[f[0],f[1]-62],off:[0,-62],was:null};try{$('#a1').setPointerCapture(e.pointerId)}catch{}return}const a=samp[g.li][0];g.draw={id:e.pointerId,q:[...a],off:[a[0]-f[0],a[1]-f[1]]};try{$('#a1').setPointerCapture(e.pointerId)}catch{}});
$('#a1').addEventListener('pointermove',e=>{if(g?.draw?.id==e.pointerId){const f=local(e),o=g.draw.off;g.draw.q=[f[0]+o[0],f[1]+o[1]]}});
for(const n of['pointerup','pointercancel'])$('#a1').addEventListener(n,e=>{if(g?.draw?.id==e.pointerId)endDraw()});
// 분칠: 문지른 거리만큼 둘레의 점이 하얘진다. 너무 오래 문지르면 떡칠
const tickPow=()=>{const q=g.draw.q,w=g.draw.was;g.draw.was=[...q];const m=w?Math.hypot(q[0]-w[0],q[1]-w[1]):0;if(m<2)return;g.rub+=m;g.dust=.9;FACE.forEach((p,i)=>{if(Math.hypot(p[0]-q[0],p[1]-q[1])<64)g.pow[i]+=Math.min(m,60)/45});if(Math.random()<.25)hiss(1500,.09,.14,0,.8);
 if(g.pow.filter(v=>v>=1).length>=FACE.length*.8){g.thick=g.rub>2400?1:0;fx('#mfx',90,80,g.thick?40:34,g.thick?'떡칠 완성!':'뽀얗게!',PA);lineDone()}else drawMirror()};
const tickDraw=dt=>{if(g.li==POW)return tickPow();const p=samp[g.li],q=g.draw.q,max=g.prog+TUNE.drawSpeed*dt/3,d=i=>Math.hypot(p[i][0]-q[0],p[i][1]-q[1]);let n=g.prog;
 // 손가락이 앞서 있으면 천천히 따라간다. 선에서 멀어지면 삐끗한다.
 let b=Math.floor(n),bd=d(b);for(let i=b;i<Math.min(p.length,b+16);i++)if(d(i)<bd){bd=d(i);b=i}
 if(bd>46)return endDraw();g.prog=Math.min(max,Math.max(n,b));if(g.prog-n>.05&&Math.random()<.3)S.draw();
 if(g.prog>=p.length-1.5){lineDone()}else drawMirror()};
// ==== 딴짓 3: 간식 ====
const CHIP=P('M-46 -8Q-30 -46 6 -42Q46 -38 46 2Q42 40 0 42Q-44 36 -46 -8Z','#f7d26a',6,5,6)+dot(-14,-12,4,4,'#c98f2c')+dot(16,-4,4,4,'#c98f2c')+dot(-4,18,4,4,'#c98f2c');
const snack=()=>{$('#a2').innerHTML=`<div class="way"></div><div class="bag">${svg('-60 -66 120 130',lunch(0,8,-8))}</div><div class="mouth">${img('ban-panic')}</div><div class="zone"></div><div class="chip">${svg('-54 -54 108 108',CHIP)}</div><div class="n">과자가 동그라미에 들어오면 아래 ‘냠!’</div><button class="yum">냠!</button>`;moveChip()};
const inZone=()=>Math.abs(g.beat-TUNE.beat*TUNE.beatHit)<=TUNE.beatWin;
// 봉지(x 50)에서 떠나 beatHit 때 정확히 동그라미 한가운데(x 266)에 온다
const moveChip=()=>{const q=g.beat/TUNE.beat/TUNE.beatHit,e=$('#a2 .chip');if(!e)return;e.style.transform=`translate(${50+216*q-26}px,${74-14*Math.sin(Math.PI*Math.min(q,1))-26}px) rotate(${q*200}deg)`;e.style.opacity=g.tapped?0:Math.min(1,Math.max(0,(1.36-q)*5));$('#a2').classList.toggle('hot',inZone()&&!g.tapped&&!holding)};
const say=(t,ok)=>{const e=$('#a2 .n');e.textContent=t;e.className='n '+(ok?'good':'bad')};
$('#a2').addEventListener('pointerdown',()=>bite());
const bite=()=>{if(!canAct()||g.act!=2||g.tapped)return;const d=g.beat-TUNE.beat*TUNE.beatHit;if(d<-.6)return;const ok=inZone();g.tapped=true;if(ok){S.chip();add(40);g.chew=TUNE.chew;paint();say('바삭! 딱 맞았어',1);goal(2)}else{S.loud();sus(12);g.combo=0;fx('#mfx',90,90,40,'와그작!!',RE);say(d<0?'너무 빨랐어! 동그라미까지 기다려':'늦었어! 조금만 더 빨리')}moveChip()};
// ==== 숨기 ====
const press=()=>{if(!run||!g||holding||g.st=='quiz')return;holding=true;$('#book').dataset.v=Math.random()<.5?0:Math.random()<.5?1:2;cl.add('hiding','hid');endDraw();g.hideIn=TUNE.hide[g.act];$('#hide').textContent='시치미 떼는 중';face()};
const release=()=>{if(!holding)return;holding=false;cl.remove('hiding','hid');$('#hide').textContent='시치미!';if(g){g.hid=false;g.hidFor=0;face()}};
$('#hide').addEventListener('pointerdown',e=>{e.preventDefault();try{$('#hide').setPointerCapture(e.pointerId)}catch{}press()});for(const n of['pointerup','pointercancel','lostpointercapture'])$('#hide').addEventListener(n,release);
addEventListener('keydown',e=>{if(!run)return;if(e.code=='Space'){e.preventDefault();if(!e.repeat)press()}const n='123'.indexOf(e.key);if(e.key&&n>=0){if(g.st=='quiz')answer(n);else if(!g.act)reply(n);else if(g.act==2)bite()}const k=['KeyQ','KeyW','KeyE'].indexOf(e.code);if(k>=0&&canAct())setAct(k)});
addEventListener('keyup',e=>{if(e.code=='Space'){e.preventDefault();release()}});
addEventListener('contextmenu',e=>e.preventDefault());
$('#tabs').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&canAct())setAct(+b.dataset.i)});
// ==== 지목과 짝꿍 찬스 ====
const askQuiz=()=>{release();endDraw();g.quizDone=true;const o=mix([[g.q[4],1],[g.q[5],0],[g.q[6],0]]);g.qo=o;$('#quiz').innerHTML=`<p></p>${o.map((v,i)=>`<button class="ch" data-i="${i}" style="top:${50+i*42}px"></button>`).join('')}`;$('#quiz p').textContent='쌤: '+g.q[3];document.querySelectorAll('#quiz .ch').forEach((b,i)=>b.textContent=o[i][0]);$('#quiz').classList.add('on');state('quiz',7);S.buzz();fx('#tfx',310,60,40,'하루!');tip('답은 칠판에 적혀 있었다!');$('#look').style.visibility='hidden'};
const answer=i=>{if(g.st!='quiz'||g.qi)return;g.qi=1;const ok=i>=0&&g.qo[i][1];if(i>=0)document.querySelectorAll('#quiz .ch')[i].classList.add(ok?'ok':'no');if(ok){S.ok();g.score+=300;$('#score').textContent=g.score;sus(-g.sus/2);fx('#tfx',290,90,38,'정답!',YE)}else{S.no();sus(35);fx('#tfx',290,90,34,'땡!',RE)}g.left=.9};
$('#quiz').addEventListener('pointerdown',e=>{const b=e.target.closest('.ch');if(b)answer(+b.dataset.i)});
$('#pal').addEventListener('pointerdown',()=>{if(!run||g.pal||g.st!='write')return;g.pal=true;sus(-50);g.left=Math.max(g.left,4.5);fx('#mfx',130,80,34,'쌤! 질문이요!',YE);S.near()});
// ==== 걸림 ====
const page=(bg,c)=>svg('0 0 390 780',F('M0 0H390V780H0Z',bg)+c);
const show=(h)=>{$('#ov').innerHTML=h;$('#ov').classList.add('on')},hideOv=()=>$('#ov').classList.remove('on');
const caught=()=>{release();endDraw();fever(false);g.strikes++;g.combo=0;g.st='caught';g.left=6;cl.remove('look');eye(17);S.caught();vib([80,40,160]);tip('');document.querySelectorAll('#st i')[g.strikes-1].classList.add('on');
 const n=g.strikes,k=g.act,o={mk:strokes(1.7),q:g.said?g.said[0]:g.chat.m[1],a:g.said?.[1]};[.8,1.9].forEach(t=>{hiss(300,.18,.6,t,.7);tone1(90,.2,'square',.2,t)});
 if(n==1)show(COMIC.one(k,o));
 if(n==2){g.gone[k]=1;show(COMIC.two(k,NAME[k]))}
 if(n==3){run=false;show(COMIC.three(k));$('#next').onclick=()=>office(0)}
 else{const e=document.createElement('button');e.className='skip';e.textContent='눌러서 계속';e.onclick=()=>{if(g.left<4.6)g.left=0};$('#ov').append(e)}
};
const back=()=>{hideOv();g.after=g.t+10;if(g.gone[g.act])setAct([0,1,2].find(i=>!g.gone[i]));state('write',TUNE.safe+R(0,1.5))};
// ==== 학생인성부 반성문 ====
const SORRY=[['저는 오늘 수업 시간에','딴짓을 했습니다','전설이 되었습니다','쌤보다 바빴습니다'],['그래서 선생님과 친구들께','죄송한 마음입니다','사인을 해 드리겠습니다','과자를 못 나눠 아쉽습니다'],['앞으로는 수업 시간에','집중하겠습니다','안 들키겠습니다','눈 뜨고 자겠습니다'],['반성하는 뜻으로','교실을 청소하겠습니다','어깨춤을 추겠습니다','쌤 죽도를 닦겠습니다']],JOKE=[['tiger-face','…'],['tiger-nerv','이게… 안마봉인데 말이다'],['tiger-panic','앗, 담 걸렸다'],['tiger-nerv','쌤이 웃는 연습 중이다'],['tiger-mad','콧털이… 안 뽑힌다!'],['tiger-panic','급식 돈가스 벌써 끝났어?!']];
let of=null;const office=k=>{if(!k)of={set:mix(SORRY).slice(0,3),j:mix(JOKE.slice(1))};const s=of.set[k],o=mix([[s[1],1],[s[2],0],[s[3],0]]),j=k?of.j[k]:of.j[0];of.left=8;of.live=true;
 show(page('#6f6787',focus(195,210,150,150,60,'#2c2540')+who(j[0],195,430,j[0]=='tiger-mad'?390:330)+bubble(195,52,330,58,j[1],23)+`<g class="hold">${who('ban-calm',328,500,124)}</g>`)+`<div class="cap" style="height:344px"><div class="bar"><i></i></div><p>반성문 ${k+1}/3 : ${s[0]}</p>${o.map(v=>`<button class="ch">${v[0]}</button>`).join('')}<p style="font-size:16px;margin-top:10px">막대가 다 차면 웃음이 터진다. 바른 문장을 고르자.</p></div>`);S.pop();
 document.querySelectorAll('#ov .ch').forEach((b,i)=>b.onclick=()=>{if(!of.live)return;if(o[i][1]){S.ok();k<2?office(k+1):(of.live=false,finish(true))}else puhut()})};
const puhut=()=>{of.live=false;S.laugh();show(page('#f0b23c',focus(195,320,130,150,110,'#d8402f')+who('ban-happy',195,560,380,-5)+sfx(195,120,90,'풉!',PA,-8))+`<div class="cap ent"><h2>웃어 버렸다</h2>처음부터 다시 쓴다.<button class="go" id="next">다시 쓰기</button></div>`);$('#next').onclick=()=>office(0)};
// ==== 시작과 끝 ====
const HOW='<table><tr><td>쌤이 칠판을 볼 때</td><td>딴짓한다</td></tr><tr><td>쌤이 멈칫하면</td><td>‘시치미!’를 꾹 누른다</td></tr><tr><td>쌤이 다시 칠판을 보면</td><td>손을 뗀다</td></tr></table>';
const title=()=>{run=false;show(page('#f5bf3a',focus(195,250,150,150,110,'#d8402f')+who('home-mad',215,470,400,-4)+who('ban-calm',110,560,220)+who('fash-panic',310,560,190)+sfx(195,82,74,'쌤 온다!',PA,-5,.8))+`<div class="cap">${HOW}<button class="go" id="go">수업 시작</button><p style="font-size:16px;margin:8px 0 0;text-align:center">${best?`내 최고 점수 ${best}점 · `:''}컴퓨터는 스페이스로 숨기, 1·2·3으로 고르기</p></div>`);$('#go').onclick=start};
const start=()=>{audio();holding=false;cl.remove('hiding','hid','look','hint','quizz');g=fresh();$('#hide').textContent='시치미!';$('#score').textContent='0';$('#quiz').classList.remove('on');$('#look').style.visibility='';document.querySelectorAll('#st i').forEach(i=>i.classList.remove('on'));$('#a1').innerHTML='';hideOv();seat();fever(false);$('#book').dataset.v=0;setAct(0);paint();state('write',g.left);tip(first?'지금이 기회! 알맞은 답장을 골라요':'');sus(0);run=true;last=performance.now()};
const finish=off=>{run=false;release();tip('');const stars=off?1:g.cnt.filter((c,i)=>c>=TUNE.goal[i]).length,rec=g.score>best;if(rec)best=g.score;try{localStorage.ssaemSeen=1;localStorage.ssaemBest=best}catch{}first=false;if(!off)S.bell();
 const name=off?'반성문 작가':!g.strikes&&stars==3?'완전 범죄':g.near>=4?'심장이 강철':stars==3?'딴짓 만렙':g.strikes==2?'구사일생':stars?'제법인데?':'너무 착한 학생';
 const star=[0,1,2].map(i=>G(115+i*80,96,i<stars?1.5:1.2,P('M0 -24L7 -8L24 -7L11 4L15 21L0 12L-15 21L-11 4L-24 -7L-7 -8Z',i<stars?YE:'#7d7568',4,0))).join('');
 show(page(off?'#6f6787':'#9adcf0',focus(195,250,150,140,70,off?'#2c2540':'#fffaf0',.8)+star+who(off?'ban-cry':stars>1?'ban-happy':'ban-panic',195,440,off?290:240)+(stars>1&&!off?who('fash-happy',64,440,150)+who('lady-happy',326,440,160):''))+`<div class="cap" style="top:404px"><h2>${name}</h2><table><tr><td>점수${rec?' (신기록!)':''}</td><td>${g.score}</td></tr><tr><td>채팅 / 화장 / 간식</td><td>${g.cnt.map((c,i)=>c+'/'+TUNE.goal[i]).join(' · ')}</td></tr><tr><td>아슬아슬 / 걸린 횟수</td><td>${g.near}번 / ${g.strikes}번</td></tr><tr><td>최고 점수</td><td>${best}</td></tr></table><button class="go" id="go">한 판 더!</button><button class="go s" id="home">처음으로</button></div>`);$('#go').onclick=start;$('#home').onclick=title};
// ==== 시간 ====
let last=0,sec=-1;
const step=dt=>{
 if(g.st=='caught'){g.left-=dt;if(g.left<=0)back();return}
 g.t+=dt;g.left-=dt;const s=Math.max(0,Math.ceil(TUNE.round-g.t));if(s!=sec){sec=s;$('#time').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0')}
 if(g.t>=TUNE.round)return finish(false);
 if(g.dust>0)g.dust-=dt;
 if(g.chew>0&&(g.chew-=dt)<=0)paint();
 if(holding&&!g.hid&&(g.hideIn-=dt)<=0){g.hid=true;g.hidAt=g.t;if(g.st=='look'&&g.lookT<=TUNE.grace)nearMiss()}
 // 의심
 if(g.st=='write'&&g.hid){g.hidFor+=dt;if(g.hidFor>TUNE.susDelay)sus(TUNE.susHold*dt)}else{g.hidFor=0;if(g.st=='write')sus(-TUNE.susDecay*dt)}
 if(g.st=='write'&&(g.talk-=dt)<=0){g.talk=R(2.6,4);if(g.left>1.2)lecture()}
 if(!g.combo)fever(false);
 if(g.st=='write'&&!holding){music(dt);
  if(g.act==0){const c=g.chat;if(c.lock){if((c.lock-=dt)<=0)nextChat()}else{c.left-=dt;$('#a0 .tm').style.transform=`scaleX(${Math.max(0,c.left/TUNE.chatTime)})`;if(c.left<=0){S.buzz();sus(10);g.combo=0;fx('#mfx',310,90,38,'지잉~',RE,6);nextChat()}}}
 }
 if(!holding&&g.act==2){g.beat+=dt;if(g.beat>=TUNE.beat){g.beat-=TUNE.beat;g.tapped=false}moveChip()}
 if(g.draw)tickDraw(dt);
 if(g.st=='write'){if(g.sus>=100){sus(-60);g.patrol=true;fx('#tfx',240,80,34,'수상한데…',YE);g.left=0}
  if(g.left<=0){state('hint',hintLen());if(g.lessons&&g.turns<2)tip('멈칫! ‘시치미!’를 꾹 누르고 있어요')}}
 else if(g.st=='hint'){if(g.left<=0){if(!g.patrol&&!g.lessons&&g.t>22&&Math.random()<TUNE.fake){$('#tfx').replaceChildren();popup('#tfx','ach',img('home-panic'),900);fx('#tfx',310,60,46,'에취!',YE);S.loud();newWrite()}else{state('look',g.patrol?3.6:R(...TUNE.look));g.patrol=false;if(g.lessons)tip(holding?'그대로! 쌤이 돌아설 때까지 참아요':'')}}}
 else if(g.st=='look'){g.lookT+=dt;if(!g.hid&&g.lookT>TUNE.grace){caught();return}
  if(g.left<=0){if(!g.quizDone&&g.t>g.quizAt&&g.t<TUNE.round-12)askQuiz();else{if(g.lessons){if(g.turns>=2){g.lessons=false;tip('');setTimeout(()=>{if(run)tip('아래에서 화장과 간식도 골라 봐요');setTimeout(()=>tip(''),3500)},600)}else tip('이제 손을 떼고 딴짓!')}newWrite();fx('#mfx',300,80,32,'휴~',PA,6)}}}
 else if(g.st=='quiz'&&g.left<=0){if(!g.qi)answer(-1);else{g.qi=0;$('#quiz').classList.remove('on');$('#look').style.visibility='';tip('');g.q=pick(QUIZ.filter(q=>q!=g.q));newWrite()}}
};
const frame=n=>{const dt=Math.min(.05,(n-last)/1000);last=n;if(run&&!document.hidden)step(dt);else if(of?.live){of.left-=dt;const b=$('#ov .bar i');if(b)b.style.transform=`scaleX(${1-of.left/8})`;const h=$('#ov .hold');if(h){const p=1-of.left/8,a=p*p*7;h.setAttribute('transform',`translate(${R(-a,a).toFixed(1)} ${R(-a,a).toFixed(1)})`)}if(of.left<=0)puhut()}requestAnimationFrame(frame)};
// 다른 앱으로 나가면 멈춘다
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run&&g.st!='caught'){run=false;release();endDraw();show(`<div class="cap"><h2>잠깐 멈춤</h2><button class="go" id="go">이어서 하기</button></div>`);$('#go').onclick=()=>{audio();hideOv();run=true;last=performance.now()}}});
for(const n of ('home-face home-mad home-panic home-happy tiger-full tiger-face tiger-nerv tiger-panic tiger-mad ban-cry ban-panic '+Object.keys(PALS).map(p=>p+'-panic '+p+'-'+PALS[p]).join(' ')+' tough-cry fash-cry sport-cry lady-cry').split(' '))new Image().src=`img/${n}.webp`;
self.ssaem={get g(){return g},get run(){return run},TUNE,step,press,release,reply,setAct,bite,answer,samp,caught,FACE};
title();requestAnimationFrame(frame);
}

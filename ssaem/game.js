'use strict';
{
const $=s=>document.querySelector(s),R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],mix=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
const svg=(vb,c,x='')=>`<svg viewBox="${vb}" ${x}>${c}</svg>`,img=n=>`<img src="img/${n}.webp" alt="" draggable="false">`,cl=$('#g').classList;
// ==== 숫자 조절판: 난이도는 여기만 고치면 된다 ====
const TUNE={round:90,write:[3.4,6.6],hint:[1.05,.7],look:[1.1,2.4],grace:.2,fake:.2,hide:[.12,.3,.15,.15,.2,.2,.3],nap:[.7,.94],chew:1.2,near:.32,
 susDelay:2,susHold:9,susDecay:2.5,chatTime:7,beat:1.35,beatHit:.72,beatWin:.19,drawSpeed:115,safe:3};
let C=TUNE,stg=STAGE[0],stN=0,tea=TEACH.home;
const NAME=['채팅','화장','간식','쪽지','낙서','웹툰','졸기'];
const FR={별:'fash-happy',나래:'lady-happy',달음:'sport-happy',책희:'book-happy',도란:'tough-happy',해:'sleep-happy',남고:'food-happy'};
const CHAT=[['별','케이크 무슨 맛으로 해?','딸기 어때?','수학 맛','지우개 맛'],['나래','몇 명분 사야 해?','반 전체니까 스물넷','나 혼자 먹게 하나','만 명분'],['달음','체육관 언제 비어?','점심시간에 비어','300년 뒤에','체육관이 뭐야?'],['책희','롤링 페이퍼 누가 돌려?','내가 1분단 맡을게','쌤한테 부탁하자','종이는 먹는 거야'],['해','나 졸려…','5분만 버텨!','칠판에 가서 자','나도 네 꿈꿀래'],['남고','빵 몇 개 던져 줘?','던지지 말고 놓고 가','쌤한테 던져','냉장고째로'],['별','쌤 지금 어디 봐?','칠판! 지금이야','네 영혼을 보고 있어','우주를 봐'],['나래','초는 몇 개 꽂지?','하나만 크게 꽂자','산불 날 만큼','초대신 연필'],['달음','풍선 다 불었어','최고! 숨겨 둬','지금 터뜨려!','풍선한테 사과해'],['책희','편지 첫 줄 뭐라고 써?','사랑하는 선생님께','받아라, 도전장','가격표를 붙여'],['해','노래는 뭐 부를까?','스승의 은혜','자장가. 내가 잘게','교가 랩 버전'],['남고','담장 밑에서 기다린다','종 치면 갈게!','담장이랑 결혼해','쌤 보낼게'],['별','비밀 지키고 있지?','당연하지, 쉿!','현수막 걸었어','교장쌤만 알아'],['나래','리본은 무슨 색?','노란색이 예뻐','콧물색','안 보이는 색'],['달음','선물 숨길 데 있어?','청소함 뒤!','교탁 위!','내 콧구멍'],['해','칠판에 뭐라고 쓸까?','선생님, 고맙습니다','오늘 휴업','빌려 간 돈 갚아']];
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
const music=dt=>{beatT-=dt;if(beatT>0)return;beatT=.17-.03*g.t/C.round;const i=beatN++%16;if(BASS[i])tone1(BASS[i],.12,'triangle',.22);if(MEL[i]&&beatN%64>16)tone1(MEL[i],.08,'square',.045);if(i%4==2)S.tok()};
const vib=p=>{try{navigator.vibrate?.(p)}catch{}};
// ==== 화면 그리기 ====
const fit=()=>{const s=Math.min(innerWidth/390,innerHeight/780);$('#g').style.transform=`scale(${s})`;$('#g').style.left=(innerWidth-390*s)/2+'px';$('#g').style.top=Math.max(0,(innerHeight-780*s)/2)+'px'};
addEventListener('resize',fit);fit();
$('#room').className=$('#look').className=$('#back').className='fill';
$('#room').innerHTML=svg('0 92 390 224',room({plain:1}),'preserveAspectRatio="none"');
const lk=(c,x)=>svg('0 0 390 224',F('M0 0H390V224H0Z',c)+focus(195,120,110,90,110,'#15101f')+focus(195,120,140,120,50,'#8d7ab3',.6)+x);
const setTea=k=>{tea=TEACH[k];const f=k+'-face',hp=k+(tea.hp||'-happy'),b=k=='sci';
 $('#look').innerHTML=lk({sci:'#2f6f7a',art:'#3f6b3a',pe:'#8a3320',cold:'#2b2350',tiger:'#4a1f1a'}[k]||'#4a3b66',who(f,195,{sci:350,art:336,pe:330,cold:336,tiger:320}[k]||318,268))+lk('#7a2f3c',who(hp,160,300,250)+bubble(306,56,160,54,tea.see,tea.see.length>8?18:21,PA,250,110))+lk('#2c2540',who(f,195,{sci:700,pe:610,cold:620,tiger:615}[k]||640,640)+sfx(330,180,32,'지그시',PA,-6));
 $('#tea').innerHTML=img(k+'-full')+(b?svg('0 0 60 60',E(34,26,24,24,'#c9ecf5',3)+dot(26,18,5,7,'#fff'),'class="snot"'):'');$('#tea').dataset.k=k;$('#mir').dataset.k=k;$('#mir div').innerHTML=tea.walk?svg('0 380 390 196',backwall())+img(k+'-full')+img(k+'-face'):''};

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
let g=null,run=false,holding=false;
const save={star:[],best:[],learn:[]};try{Object.assign(save,JSON.parse(localStorage.ssaemSave||'{}'))}catch{}
if(!save.v){const h=a=>[0,1,2,3].map(i=>Math.max(a[i*2]||0,a[i*2+1]||0));save.star=h(save.star);save.learn=h(save.learn);save.best=[];save.v=2}
const keep=()=>{try{localStorage.ssaemSave=JSON.stringify(save)}catch{}};
const val=k=>k=='near'?g.near:k=='all'?g.cnt.filter(v=>v>0).length:k=='sum'?g.cnt.reduce((a,b)=>a+b,0):k=='safe'?+!g.strikes:g.cnt[k],starsNow=()=>stg.goals.filter(q=>val(q[0])>=q[1]).length;
const gName=(q)=>q[0]=='all'?`딴짓 ${q[1]}가지 해 보기`:q[0]=='sum'?`작전 준비 ${q[1]}개`:q[0]=='safe'?'한 번도 안 걸리기':q[0]=='near'?`아슬아슬 숨기 ${q[1]}번 성공`:[`알맞은 답장 ${q[1]}개`,`화장 ${q[1]}단계`,`과자 ${q[1]}개`,`쪽지 배달 ${q[1]}번`,`낙서 ${q[1]}개 완성`,`웹툰 ${q[1]}컷 읽기`,`몰래 졸기 ${q[1]}번`][q[0]];
const fresh=()=>({t:0,st:'write',left:4.5,strikes:0,sus:0,score:0,combo:0,maxCombo:0,near:0,act:0,cnt:[0,0,0,0,0,0,0],gone:[0,0,0,0,0,0,0],np:0,nd:2.4,nw:0,hs:0,hu:R(6,9),tw:0,fly:null,aim:null,sl:null,tg:0,dd:[],dq:mix([0,1,2,3,4,5]),dn:0,dz:0,tn:0,tT:0,walk:false,gym:null,hid:false,hideIn:0,hidAt:-9,hidFor:0,chew:0,after:0,quizzes:[...stg.quiz],lesson:0,pal:false,turns:0,caughtT:0,lookT:0,chat:null,deck:mix([...CHAT,...tea.chat]),li:POW,shade:0,pow:FACE.map(()=>0),rub:0,dust:0,thick:0,done:[],smear:{},prog:0,draw:null,beat:0,tapped:false,q:pick(tea.quiz)});
const PALS={tough:'happy',fash:'happy',lady:'happy',sport:'happy',book:'happy',sleep:'face'};
const seat=()=>(stg.seat||mix(Object.keys(PALS)).slice(0,2)).forEach((n,i)=>$('#m'+(i+1)).innerHTML=img(n+'-'+PALS[n])+img(n+'-panic'));
const popup=(box,cls,h,ms)=>{const d=document.createElement('div');d.className=cls;d.innerHTML=h;$(box).append(d);setTimeout(()=>d.remove(),ms)};
const lecture=()=>popup('#tfx','talk',svg('0 0 170 46',bubble(85,23,160,38,pick(tea.lines),19)),1700);
const POSE=['모범생!','끄덕끄덕','초롱초롱','집중!','열공 중'];
const fever=v=>{if(cl.contains('fever')==v)return;cl.toggle('fever',v);if(v){fx('#mfx',195,80,46,'몰입!',YE,-5);S.near()}};
const add=(p)=>{g.combo++;g.maxCombo=Math.max(g.maxCombo,g.combo);g.score+=Math.round(p*Math.min(3,1+Math.floor(g.combo/5)*.5));$('#score').textContent=g.score;if(g.combo>=8)fever(true)};
const sus=v=>{if(v>0&&C.ear)v*=C.ear;g.sus=Math.max(0,Math.min(100,g.sus+v));$('#sus div i').style.transform=`scaleX(${g.sus/100})`;$('#sus').classList.toggle('hot',g.sus>=60);$('#pal').hidden=g.pal||g.sus<45||g.st!='write'};
const goal=k=>{const was=starsNow();if(k!='near')g.cnt[k]++;else g.near++;if(starsNow()>was){g.score+=500;$('#score').textContent=g.score;setTimeout(()=>fx('#mfx',195,90,44,'별 획득!',YE,-5),350);S.near()}tabs()};
const next=k=>stg.goals.find(q=>q[0]==k&&val(k)<q[1]);
const pill=(k,n)=>{const q=next(k),has=stg.goals.some(q=>q[0]==k);return`${n} ${q?val(k)+'/'+q[1]:has?'★':''}`};
const tabs=()=>{const M=stg.acts.length>4;$('#badge').hidden=!M;if(M){$('#badge').textContent=stg.goals.some(q=>q[0]=='sum')?`준비 ${val('sum')}/${(next('sum')||[0,30])[1]} · 종류 ${val('all')}/7`:`딴짓 종류 ${val('all')}/7`;$('#tabs').innerHTML=stg.acts.map(i=>`<button data-i="${i}" ${g.gone[i]?'disabled':''} class="m ${i==g.act?'on ':''}${g.cnt[i]?'done':''}">${NAME[i]}</button>`).join('');return}$('#tabs').innerHTML=stg.acts.map(i=>`<button data-i="${i}" ${g.gone[i]?'disabled':''} class="${i==g.act?'on ':''}${stg.goals.some(q=>q[0]==i)&&!next(i)?'done':''}">${g.gone[i]?NAME[i]+' 압수':pill(i,NAME[i])}</button>`).join('')+(stg.goals.some(q=>q[0]=='near')?`<span class="${next('near')?'':'done'}">${pill('near',stg.acts.length>1?'보너스':'보너스 아슬아슬')}</span>`:'')};
const setAct=i=>{if(g.gone[i])return;endDraw();if(i&&g.st=='write')tip('');g.act=i;[0,1,2,3,4,5,6].forEach(k=>$('#a'+k).classList.toggle('on',k==i));tabs();if(!g.chat)nextChat();[,mirror,snack,notes,doodle,toon,nap][i]?.()};
const face=()=>{const f=g.hid||holding?'calm':g.st=='hint'?'panic':'happy';if($('#girl').dataset.f!=f)$('#girl').dataset.f=f};
const state=(s,left)=>{g.st=s;g.left=left;cl.remove('write','hint','look','quizz');cl.add(s=='quiz'?'quizz':s);if(s!='write')$('#tfx').replaceChildren();
 if(s=='write'){eye(5);board();g.talk=R(.8,1.8)}
 if(s=='hint'){g.hl=left;eye(6);if(!tea.mute){S.hint();fx('#tfx',300,60,64,'!',RE,8);vib(30)}fx('#tfx',300,tea.mute?110:150,42,tea.hint)}
 if(s=='look'){const lv=g.patrol?2:Math.random()<.3?1:0;$('#look').dataset.v=lv;if(g.hid&&!g.chew&&!g.dust)fx('#mfx',Math.random()<.5?74:316,130,26,pick(POSE),YE,-4);eye(16);g.lookT=0;g.turns++;S.look();fx('#tfx',62,60,58,'홱');
  if(g.hid&&!g.lesson&&g.t-g.hidAt<C.near)nearMiss();
  if(g.hid&&g.chew>0){sus(18);fx('#mfx',90,110,28,'볼 빵빵',YE)}
  const half=g.li==POW&&g.pow.some(v=>v>0)?1:0,m=Object.keys(g.smear).length+half;if(g.hid&&g.act==4&&g.dn){sus(10);fx('#mfx',90,110,26,'뭘 그리니?',YE)}if(g.hid&&g.act==6&&g.nz>.45){sus(8);fx('#mfx',90,110,28,'침 흘렸어?',YE)}
  if(g.dust>0){sus(15);S.loud();fx('#tfx',300,170,40,'콜록!',PA,6)}else if(g.thick)fx('#tfx',300,170,36,'귀신?!',PA,6);if(m){sus(12*m);fx('#mfx',310,110,28,'얼굴이…?',YE,6)}}
 sus(0);face()};
const nearMiss=()=>{goal('near');g.score+=200;$('#score').textContent=g.score;fx('#mfx',195,70,44,'아슬아슬!',YE,-6);fx('#mfx',195,192,28,'성공 +200',PA,3);S.near()};
const board=()=>{$('#chalk').innerHTML=`<span></span><br><b></b><br><span></span>`;const e=$('#chalk').children;e[0].textContent=g.q[0];e[2].textContent=g.q[1];e[4].textContent=g.q[2]};
const walk=v=>{if(g.walk==v)return;g.walk=v;cl.toggle('walk',v);if(v){fx('#tfx',300,70,36,'저벅저벅',PA,6);if(!save.mir){save.mir=1;keep();tip('쌤이 뒤로 갔다! 손거울로 살펴봐요');setTimeout(()=>tip(''),3200)}}};
const newWrite=()=>{walk(!!tea.walk&&!g.walk&&g.turns>0&&Math.random()<.65);const p=g.t/C.round,w=C.write;state('write',(R(w[0],w[1])-p*1.1)*(g.t<g.after?.55:1))};
const hintLen=()=>C.hint[0]+(C.hint[1]-C.hint[0])*g.t/C.round;
// ==== 딴짓 1: 채팅 ====
const nextChat=()=>{if(!g.deck.length)g.deck=mix([...CHAT,...tea.chat]);const m=g.deck.pop(),o=mix([[m[2],1],[m[3],0],[m[4],0]]);g.chat={m,o,left:C.chatTime,lock:0};
 $('#a0').innerHTML=`<div class="av">${img(FR[m[0]])}</div><div class="q"></div><div class="tm"></div>${o.map((v,i)=>`<button class="ch" data-i="${i}" style="top:${51+i*42}px"></button>`).join('')}`;$('#a0 .q').textContent=m[1];document.querySelectorAll('#a0 .ch').forEach((b,i)=>b.textContent=o[i][0]);S.pop()};
const canAct=()=>run&&g&&!hushOn()&&!holding&&!g.hid&&(g.st=='write'||g.st=='hint'||(g.st=='look'&&g.lookT<C.grace));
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
const endDraw=()=>{if(g){if(g.aim){g.aim=null;drawNote()}}if(!g||!g.draw)return;if(g.li==POW){g.draw=null;paint();if(g.act==1)drawMirror();return}if(g.prog>samp[g.li].length*.85)return lineDone();g.draw=null;if(g.prog>5){g.smear[g.li]=1;g.combo=0;g.prog=0;S.no();fx('#mfx',90,90,36,'삐끗!',RE);paint()}else g.prog=0;if(g.act==1)drawMirror()};
$('#a1').addEventListener('pointerdown',e=>{if(!canAct()||g.draw)return;e.preventDefault();const f=local(e);if(g.li==POW){g.draw={id:e.pointerId,q:[f[0],f[1]-62],off:[0,-62],was:null};try{$('#a1').setPointerCapture(e.pointerId)}catch{}return}const a=samp[g.li][0];g.draw={id:e.pointerId,q:[...a],off:[a[0]-f[0],a[1]-f[1]]};try{$('#a1').setPointerCapture(e.pointerId)}catch{}});
$('#a1').addEventListener('pointermove',e=>{if(g?.draw?.id==e.pointerId){const f=local(e),o=g.draw.off;g.draw.q=[f[0]+o[0],f[1]+o[1]]}});
for(const n of['pointerup','pointercancel'])$('#a1').addEventListener(n,e=>{if(g?.draw?.id==e.pointerId)endDraw()});
// 분칠: 문지른 거리만큼 둘레의 점이 하얘진다. 너무 오래 문지르면 떡칠
const tickPow=()=>{const q=g.draw.q,w=g.draw.was;g.draw.was=[...q];const m=w?Math.hypot(q[0]-w[0],q[1]-w[1]):0;if(m<2)return;g.rub+=m;g.dust=.9;FACE.forEach((p,i)=>{if(Math.hypot(p[0]-q[0],p[1]-q[1])<64)g.pow[i]+=Math.min(m,60)/45});if(Math.random()<.25)hiss(1500,.09,.14,0,.8);
 if(g.pow.filter(v=>v>=1).length>=FACE.length*.8){g.thick=g.rub>2400?1:0;fx('#mfx',90,80,g.thick?40:34,g.thick?'떡칠 완성!':'뽀얗게!',PA);lineDone()}else drawMirror()};
const tickDraw=dt=>{if(g.li==POW)return tickPow();const p=samp[g.li],q=g.draw.q,max=g.prog+C.drawSpeed*dt/3,d=i=>Math.hypot(p[i][0]-q[0],p[i][1]-q[1]);let n=g.prog;
 // 손가락이 앞서 있으면 천천히 따라간다. 선에서 멀어지면 삐끗한다.
 let b=Math.floor(n),bd=d(b);for(let i=b;i<Math.min(p.length,b+16);i++)if(d(i)<bd){bd=d(i);b=i}
 if(bd>46)return endDraw();g.prog=Math.min(max,Math.max(n,b));if(g.prog-n>.05&&Math.random()<.3)S.draw();
 if(g.prog>=p.length-1.5){lineDone()}else drawMirror()};
// ==== 딴짓 3: 간식 ====
const CHIP=P('M-46 -8Q-30 -46 6 -42Q46 -38 46 2Q42 40 0 42Q-44 36 -46 -8Z','#f7d26a',6,5,6)+dot(-14,-12,4,4,'#c98f2c')+dot(16,-4,4,4,'#c98f2c')+dot(-4,18,4,4,'#c98f2c');
const snack=()=>{$('#a2').innerHTML=`<div class="way"></div><div class="bag">${svg('-60 -66 120 130',lunch(0,8,-8))}</div><div class="mouth">${img('ban-panic')}</div><div class="zone"></div><div class="chip">${svg('-54 -54 108 108',CHIP)}</div><div class="n">과자가 동그라미에 들어오면 아래 ‘냠!’</div><button class="yum">냠!</button>`;moveChip()};
const inZone=()=>Math.abs(g.beat-C.beat*C.beatHit)<=C.beatWin;
// 봉지(x 50)에서 떠나 beatHit 때 정확히 동그라미 한가운데(x 266)에 온다
const moveChip=()=>{const q=g.beat/C.beat/C.beatHit,e=$('#a2 .chip');if(!e)return;e.style.transform=`translate(${50+216*q-26}px,${74-14*Math.sin(Math.PI*Math.min(q,1))-26}px) rotate(${q*200}deg)`;e.style.opacity=g.tapped?0:Math.min(1,Math.max(0,(1.36-q)*5));$('#a2').classList.toggle('hot',inZone()&&!g.tapped&&!holding)};
const say=(t,ok)=>{const e=$('#a2 .n');e.textContent=t;e.className='n '+(ok?'good':'bad')};
$('#a2').addEventListener('pointerdown',()=>bite());
const bite=()=>{if(!canAct()||g.act!=2||g.tapped)return;const d=g.beat-C.beat*C.beatHit;if(d<-.6)return;const ok=inZone();g.tapped=true;if(ok){S.chip();add(40);g.chew=C.chew;paint();say('바삭! 딱 맞았어',1);goal(2)}else{S.loud();sus(12);g.combo=0;fx('#mfx',90,90,40,'와그작!!',RE);say(d<0?'너무 빨랐어! 동그라미까지 기다려':'늦었어! 조금만 더 빨리')}moveChip()};
// ==== 딴짓 4: 쪽지. 아래로 당겼다 놓으면 반대쪽으로 날아간다 ====
const PW=2.3,notes=()=>{if(!g.sl)newNote();else notesHtml()};
const newNote=()=>{const ns=mix(Object.keys(PALS)).slice(0,3);g.sl=[66,195,324].map((x,i)=>({n:ns[i],x,y:pick([40,62,84])}));g.tg=Math.random()*3|0;g.nt=0;notesHtml()};
const notesHtml=()=>{$('#a3').innerHTML=g.sl.map((q,i)=>`<div class="fr ${i==g.tg?'tg':''}" style="left:${q.x-34}px;top:${q.y-34}px">${img(q.n+'-'+PALS[q.n])}</div>`).join('')+'<svg viewBox="0 0 390 176"></svg><div class="n">아래로 당겼다 놓기</div>';$('#a3 .n').hidden=g.cnt[3]>2;drawNote()};
const tgX=()=>g.sl[g.tg].x+(g.cnt[3]>=3?Math.sin(g.nt*1.7)*20:0);
const landing=v=>[195-v[0]*PW,148-v[1]*PW];
const drawNote=()=>{const e=$('#a3 svg');if(!e||!g.sl)return;let o='';if(g.fly){const p=Math.min(1,g.fly.t/.42),[x,y]=g.fly.to;o=NOTE(195+(x-195)*p,148+(y-148)*p-46*Math.sin(Math.PI*p),1-.25*p,p*500)}
 else if(g.aim){const v=g.aim.v,[x,y]=landing(v);for(let i=1;i<8;i++){const p=i/8;o+=dot(195+(x-195)*p,148+(y-148)*p-46*Math.sin(Math.PI*p),4,4,PA)}o+=`<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#fffaf0" stroke-width="4" stroke-dasharray="8 6"/>`+NOTE(195+v[0]*.25,148+v[1]*.25,1)}
 else o=NOTE(195,148,1);e.innerHTML=o};
const pos=(e,id)=>{const r=$(id).getBoundingClientRect(),k=r.width/390;return[(e.clientX-r.left)/k,(e.clientY-r.top)/k]};
const toss=v=>{if(!canAct()||g.act!=3||g.fly||Math.hypot(...v)<12)return;S.pop();g.fly={t:0,to:landing(v)};drawNote()};
$('#a3').addEventListener('pointerdown',e=>{if(!canAct()||g.fly||g.aim)return;g.aim={id:e.pointerId,o:pos(e,'#a3'),v:[0,0]};try{$('#a3').setPointerCapture(e.pointerId)}catch{}});
$('#a3').addEventListener('pointermove',e=>{if(g?.aim?.id==e.pointerId){const p=pos(e,'#a3');g.aim.v=[p[0]-g.aim.o[0],Math.max(-20,p[1]-g.aim.o[1])];drawNote()}});
$('#a3').addEventListener('pointerup',e=>{if(g?.aim?.id==e.pointerId){const v=g.aim.v;g.aim=null;toss(v);drawNote()}});
$('#a3').addEventListener('pointercancel',()=>{if(g?.aim){g.aim=null;drawNote()}});
const tickNote=dt=>{if(g.act==3&&!holding){g.nt+=dt;const e=$('#a3 .tg');if(e)e.style.left=tgX()-34+'px'}
 if(!g.fly)return;g.fly.t+=dt;if(g.act==3)drawNote();if(g.fly.t<.42)return;const[x,y]=g.fly.to;g.fly=null;
 const hit=g.sl.findIndex((q,i)=>Math.hypot((i==g.tg?tgX():q.x)-x,q.y-y)<38);
 if(hit==g.tg){S.ok();add(120);fx('#mfx',195,90,34,pick(['나이스!','받았다!','쏙!']),YE);goal(3);newNote();return}
 g.combo=0;if(hit>=0){S.no();fx('#mfx',195,90,32,'나 아닌데?',PA)}else if(y<-24){S.loud();sus(24);fx('#tfx',g.walk?195:120,80,48,'딱!',YE,-10);fx('#mfx',195,90,30,'앗, 너무 세!',RE)}else{S.tok();sus(8);fx('#mfx',195,90,34,'툭…',PA)}drawNote()};
// ==== 딴짓 5: 낙서. 번호대로 점을 잇는다 ====
const doodle=()=>{$('#a4').innerHTML='<svg viewBox="0 0 390 176"></svg><div class="n"></div>';drawDood()};
const drawDood=()=>{const e=$('#a4 svg');if(!e)return;const k=stg.t,f=FACEAT[k],d=DOOD[g.dq[0]],y=DRAW.at(k,d),ys=d.p.map(q=>q[1]+y),cy=(Math.min(...ys)+Math.max(...ys))/2,z=g.dz>0?.42:1,W=SZ[k+'-face'],s=95/f[2];
 e.innerHTML=`<g class="cam" transform="translate(195 ${g.dz>0?96:88-cy}) scale(${z})"><g transform="scale(${s}) translate(${-f[0]} ${-f[1]})">${who(k+'-face',W[0]/2,W[1],W[0])}${DRAW.doodles(k,g.dd)}</g>${g.dz>0?'':(g.dn>1?pen(DRAW.path(k,d,g.dn),7):'')+d.p.map((q,i)=>i<g.dn?dot(q[0],q[1]+y,6):dot(q[0],q[1]+y,i==g.dn?19:15,undefined,i==g.dn?RE:PA)+`<circle cx="${q[0]}" cy="${q[1]+y}" r="${i==g.dn?19:15}" fill="none" stroke="${K}" stroke-width="3"/>`+T(q[0],q[1]+y+7,19,i+1,i==g.dn?PA:K)).join('')}</g>`;
 const n=$('#a4 .n');n.textContent=g.dz>0?d.n+' 완성!':g.cnt[4]?d.n:'1번부터 차례대로 누르기'};
const dotTap=(x,yy)=>{if(!canAct()||g.act!=4||g.dz>0)return;const k=stg.t,d=DOOD[g.dq[0]],y=DRAW.at(k,d),ys=d.p.map(q=>q[1]+y),cy=(Math.min(...ys)+Math.max(...ys))/2,D=i=>Math.hypot(195+d.p[i][0]-x,88+d.p[i][1]+y-cy-yy);
 if(D(g.dn)<36){g.dn++;S.draw();tone1(420+g.dn*70,.07,'triangle',.25);if(g.dn>=d.p.length){g.dd.push(g.dq[0]);g.dn=0;g.dz=.95;add(200);S.ok();goal(4)}}
 else if(d.p.some((q,i)=>i>g.dn&&D(i)<26)){S.no();g.combo=0;sus(5);fx('#mfx',195,90,32,(g.dn+1)+'번 먼저!',PA)}drawDood()};
$('#a4').addEventListener('pointerdown',e=>dotTap(...pos(e,'#a4')));
const tickDood=dt=>{if(g.dz>0&&(g.dz-=dt)<=0){g.dz=0;g.dq.shift();if(!g.dq.length){g.dq=mix([0,1,2,3,4,5]);g.dd=[]}if(g.act==4)drawDood()}};
// ==== 딴짓 6: 웹툰. 웃긴 컷에서는 입 막기를 누르고 있는다 ====
const toon=()=>{const q=TOON[g.tn%TOON.length],[w,h]=SZ[q[0]],W=h>600?142:160;$('#a5').innerHTML=`<div class="ph">${svg('0 0 250 168',F('M0 0H250V168H0Z',q[3])+(q[2]?focus(170,90,70,60,50,'#fffaf0',.8):'')+who(q[0],178,h/w*W+(h>600?28:36),W)+bubble(q[1].length>9?92:80,34,q[1].length>9?172:146,q[1].length>9?54:44,q[1].length>9?wrap(q[1]):q[1],18,PA,122,74))}</div><button class="nx">다음 컷</button><div class="pg">${g.tn%TOON.length+1} / ${TOON.length}</div>`;g.tT=0;toonBtn();if(q[2])fx('#mfx',195,90,44,'ㅋㅋㅋ',YE)};
const wrap=t=>{const m=t.length/2;let b=-1;for(let i=0;i<t.length;i++)if(t[i]==' '&&(b<0||Math.abs(i-m)<Math.abs(b-m)))b=i;return b<0?t:[t.slice(0,b),t.slice(b+1)]};
const toonBtn=()=>$('#a5 .nx')?.classList.toggle('w',g.tT<.5);
const toonDown=()=>{if(!canAct()||g.act!=5||g.tT<.5)return;S.pop();add(70);g.tn++;goal(5);toon()};
$('#a5').addEventListener('pointerdown',()=>toonDown());
const tickToon=dt=>{if(g.act==5&&g.tT<.5&&(g.tT+=dt)>=.5)toonBtn()};
// ==== 딴짓 7: 졸기. 고개가 초록 칸에 왔을 때 번쩍 깬다 ====
const nap=()=>{$('#a6').innerHTML=`<div class="hd">${img('ban-face')}<svg viewBox="0 0 539 640">${SLEEPY}</svg></div><div class="zz">Z z z</div><div class="mt"><b></b><i></i></div><div class="n">고개가 초록 칸에 오면 번쩍!</div><button class="wk">번쩍!</button>`;const[a,b]=C.nap;$('#a6 .mt b').style.cssText=`top:${a*100}%;height:${(b-a)*100}%`;g.np=0;g.nw=.5;napDraw()};
const napDraw=()=>{const p=g.np,e=$('#a6 .hd');if(e){e.style.transform=`translateY(${p*30}px) rotate(${p*34}deg)`;$('#a6 .mt i').style.top=p*100+'%';$('#a6').classList.toggle('hot',p>=C.nap[0]&&p<=C.nap[1])}};
const lid=v=>{v=Math.round(v*50)/50;if(lid.v==v)return;lid.v=v;$('#lid').style.setProperty('--p',v)};
const napSay=(t,ok)=>{const e=$('#a6 .n');e.textContent=t;e.className='n '+(ok?'good':'bad')};
const napTap=()=>{if(!canAct()||g.act!=6||g.nw>0)return;const p=g.np;if(p<.3)return;g.np=0;g.nw=.55;g.nd=R(1.5,2.9);if(p>=C.nap[0]){S.near();add(130);napSay('꿀잠! 딱 맞게 깼어',1);goal(6)}else{S.no();g.combo=0;napSay('아직 덜 졸았어! 초록 칸까지',0)}napDraw()};
$('#a6').addEventListener('pointerdown',()=>napTap());
const tickNap=dt=>{if(g.act!=6||holding||g.st=='quiz'){if(g.np)g.np=0;lid(0);return}if(g.nw>0){g.nw-=dt;lid(0);return}g.np+=dt/g.nd*(.6+g.np*.8);if(g.np>=1){g.np=0;g.nw=.8;g.nd=R(1.5,2.9);S.loud();sus(18);g.combo=0;fx('#mfx',195,90,60,'쿵!',RE);napSay('책상에 박았다! 더 빨리',0)}lid(g.np);napDraw()};
// ==== 쉿! 귀 기울이기: 이때 무엇이든 누르면 들킨다 ====
const HL=2.2,hushOn=()=>g&&g.hs>0&&g.hs<=HL;
const hush=v=>{cl.toggle('hush',v>0&&v<=HL);cl.toggle('hwarn',v>HL)};
const tickHush=dt=>{if(g.hs>0){const a=g.hs>HL;g.hs-=dt;if(a&&g.hs<=HL){g.draw=null;g.aim=null;tone1(70,1.2,'sine',.3)}if(g.hs<=0){g.hu=R(7,11);fx('#mfx',195,90,34,'살았다…',PA);S.pop()}hush(g.hs);return}if(g.st=='write'&&!holding&&(g.hu-=dt)<=0&&g.left>3.5){g.hs=HL+.9;hush(g.hs);S.hint()}};
for(const id of['#act','#tabs'])$(id).addEventListener('pointerdown',e=>{if(!run||!hushOn())return;e.stopPropagation();e.preventDefault();if(g.hb>g.t)return;g.hb=g.t+.4;S.loud();sus(20);g.combo=0;fx('#mfx',195,90,42,'달그락!',RE)},true);
// ==== 교실 체육: 쌤 자세 따라 하기 ====
const GYM=[['만세!',0,0],['왼쪽!',-26,-46],['오른쪽!',26,46]];
const askGym=()=>{release();endDraw();walk(false);g.quizzes.shift();g.gym={n:0};$('#quiz').innerHTML='<p></p><div class="gy">'+GYM.map((v,i)=>`<button data-i="${i}">${v[0]}</button>`).join('')+'</div>';$('#quiz').classList.add('on');state('quiz',7);S.buzz();gymShow();tip('쌤 자세를 보고 똑같이!')};
const gymShow=()=>{const o=g.gym;let p;do p=Math.random()*3|0;while(p==o.p);o.p=p;$('#quiz p').textContent=`교실 체육! 따라 하기 ${o.n+1} / 4`;$('#look').style.visibility='hidden';const e=$('#tea');e.classList.add('gym');e.style.transform=`translate(${GYM[p][2]}px,${p?8:-6}px) rotate(${GYM[p][1]}deg)`;fx('#tfx',300,60,38,['하나!','둘!','셋!','넷!'][o.n],YE);hiss(2300,.12,.3)};
const gymTap=i=>{const o=g.gym;if(g.st!='quiz'||g.qi||!o)return;if(i==o.p){S.ok();o.n++;$('#girl').style.rotate=GYM[i][1]/2+'deg';if(o.n>=4){g.qi=1;g.score+=300;$('#score').textContent=g.score;sus(-g.sus/2);fx('#mfx',195,90,40,'완벽한 자세!',YE);g.left=.9}else gymShow()}else{g.qi=1;S.no();sus(30);fx('#mfx',195,90,38,'우두둑!',RE);g.left=.9}};
const gymEnd=()=>{g.gym=null;const e=$('#tea');e.classList.remove('gym');e.style.transform='';$('#girl').style.rotate=''};
// ==== 숨기 ====
const press=()=>{if(!run||!g||holding||g.st=='quiz')return;holding=true;$('#book').dataset.v=Math.random()<.5?0:Math.random()<.5?1:2;cl.add('hiding','hid');endDraw();g.nz=g.np;g.hideIn=C.hide[g.act]+(g.fly?.42-g.fly.t:0);$('#hide').textContent='시치미 떼는 중';face()};
const release=()=>{if(!holding)return;holding=false;cl.remove('hiding','hid');$('#hide').textContent='시치미!';if(g){g.hid=false;g.hidFor=0;face()}};
$('#hide').addEventListener('pointerdown',e=>{e.preventDefault();try{$('#hide').setPointerCapture(e.pointerId)}catch{}press()});for(const n of['pointerup','pointercancel','lostpointercapture'])$('#hide').addEventListener(n,release);
addEventListener('keydown',e=>{if(!run)return;if(e.code=='Space'){e.preventDefault();if(!e.repeat)press()}const n='123'.indexOf(e.key);if(e.key&&n>=0){if(g.st=='quiz')answer(n);else if(!g.act)reply(n);else if(g.act==2)bite();else if(g.act==5&&!e.repeat)toonDown();else if(g.act==6)napTap()}const k=['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU'].indexOf(e.code);if(k>=0&&canAct()&&k<stg.acts.length)setAct(stg.acts[k])});
addEventListener('keyup',e=>{if(e.code=='Space'){e.preventDefault();release()}});
addEventListener('contextmenu',e=>e.preventDefault());
$('#tabs').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&canAct())setAct(+b.dataset.i)});
// ==== 지목과 짝꿍 찬스 ====
const askQuiz=()=>{if(stg.gym)return askGym();release();walk(false);endDraw();g.quizzes.shift();const o=mix([[g.q[4],1],[g.q[5],0],[g.q[6],0]]);g.qo=o;$('#quiz').innerHTML=`<p></p>${o.map((v,i)=>`<button class="ch" data-i="${i}" style="top:${50+i*42}px"></button>`).join('')}`;$('#quiz p').textContent='쌤: '+g.q[3];document.querySelectorAll('#quiz .ch').forEach((b,i)=>b.textContent=o[i][0]);$('#quiz').classList.add('on');state('quiz',7);S.buzz();fx('#tfx',310,60,40,'하루!');tip('답은 칠판에 적혀 있었다!');$('#look').style.visibility='hidden'};
const answer=i=>{if(g.gym){if(i<0){g.qi=1;S.no();sus(30);g.left=.6}else gymTap(i);return}if(g.st!='quiz'||g.qi)return;g.qi=1;const ok=i>=0&&g.qo[i][1];if(i>=0)document.querySelectorAll('#quiz .ch')[i].classList.add(ok?'ok':'no');if(ok){S.ok();g.score+=300;$('#score').textContent=g.score;sus(-g.sus/2);fx('#tfx',290,90,38,'정답!',YE)}else{S.no();sus(35);fx('#tfx',290,90,34,'땡!',RE)}g.left=.9};
$('#quiz').addEventListener('pointerdown',e=>{const b=e.target.closest('.ch,.gy button');if(b)answer(+b.dataset.i)});
$('#pal').addEventListener('pointerdown',()=>{if(!run||g.pal||g.st!='write')return;g.pal=true;sus(-50);g.left=Math.max(g.left,4.5);fx('#mfx',130,80,34,'쌤! 질문이요!',YE);S.near()});
// ==== 걸림 ====
const page=(bg,c)=>svg('0 0 390 780',F('M0 0H390V780H0Z',bg)+c);
const show=(h)=>{$('#ov').innerHTML=h;$('#ov').classList.add('on')},hideOv=()=>$('#ov').classList.remove('on');
const caught=()=>{release();endDraw();fever(false);g.strikes++;g.combo=0;g.st='caught';g.left=6;cl.remove('look');eye(17);S.caught();vib([80,40,160]);tip('');document.querySelectorAll('#st i')[g.strikes-1].classList.add('on');
 const n=g.strikes,k=g.act,o={mk:strokes(1.7),dd:g.dd,q:g.said?g.said[0]:g.chat.m[1],a:g.said?.[1]};[.8,1.9].forEach(t=>{hiss(300,.18,.6,t,.7);tone1(90,.2,'square',.2,t)});
 COMIC.t=stg.t;COMIC.dd=g.dd.length?g.dd.slice(-3):[0,4];walk(false);lid(0);g.hs=0;hush(0);if(n==1)show(COMIC.one(k,o));
 if(n==2){const other=stg.acts.some(i=>i!=k&&!g.gone[i]);if(other)g.gone[k]=1;else g.sus=70;show(COMIC.two(k,other?`${NAME[k]} 압수! 이번 시간에는 못 써요`:'빌고 빌어 돌려받았지만 의심이 가득!'))}
 if(n==3){run=false;show(COMIC.three(k));$('#next').onclick=()=>office(0)}
 else{const e=document.createElement('button');e.className='skip';e.textContent='눌러서 계속';e.onclick=()=>{if(g.left<4.6)g.left=0};$('#ov').append(e)}
};
const back=()=>{hideOv();tabs();g.after=g.t+10;if(g.gone[g.act])setAct(stg.acts.find(i=>!g.gone[i]));state('write',C.safe+R(0,1.5))};
// ==== 학생인성부 반성문 ====
const SORRY=[['저는 오늘 수업 시간에','딴짓을 했습니다','전설이 되었습니다','쌤보다 바빴습니다'],['그래서 선생님과 친구들께','죄송한 마음입니다','사인을 해 드리겠습니다','과자를 못 나눠 아쉽습니다'],['앞으로는 수업 시간에','집중하겠습니다','안 들키겠습니다','눈 뜨고 자겠습니다'],['반성하는 뜻으로','교실을 청소하겠습니다','어깨춤을 추겠습니다','쌤 죽도를 닦겠습니다']],JOKE=[['tiger-face','…'],['tiger-nerv','이게… 안마봉인데 말이다'],['tiger-panic','앗, 담 걸렸다'],['tiger-nerv','쌤이 웃는 연습 중이다'],['tiger-mad','콧털이… 안 뽑힌다!'],['tiger-panic','급식 돈가스 벌써 끝났어?!']];
let of=null;const office=k=>{if(!k)of={set:mix(SORRY).slice(0,3),j:mix(JOKE.slice(1))};const s=of.set[k],o=mix([[s[1],1],[s[2],0],[s[3],0]]),j=k?of.j[k]:of.j[0];of.left=8;of.live=true;
 show(page('#6f6787',focus(195,210,150,150,60,'#2c2540')+who(j[0],195,430,j[0]=='tiger-mad'?390:330)+bubble(195,52,330,58,j[1],23)+`<g class="hold">${who('ban-calm',328,500,124)}</g>`)+`<div class="cap" style="height:344px"><div class="bar"><i></i></div><p>반성문 ${k+1}/3 : ${s[0]}</p>${o.map(v=>`<button class="ch">${v[0]}</button>`).join('')}<p style="font-size:16px;margin-top:10px">막대가 다 차면 웃음이 터진다. 바른 문장을 고르자.</p></div>`);S.pop();
 document.querySelectorAll('#ov .ch').forEach((b,i)=>b.onclick=()=>{if(!of.live)return;if(o[i][1]){S.ok();k<2?office(k+1):(of.live=false,finish(true))}else puhut()})};
const puhut=()=>{of.live=false;S.laugh();show(page('#f0b23c',focus(195,320,130,150,110,'#d8402f')+who('ban-happy',195,560,380,-5)+sfx(195,120,90,'풉!',PA,-8))+`<div class="cap ent"><h2>웃어 버렸다</h2>처음부터 다시 쓴다.<button class="go" id="next">다시 쓰기</button></div>`);$('#next').onclick=()=>office(0)};
// ==== 시작과 끝 ====
const HOW='<table><tr><td>쌤이 안 볼 때</td><td>딴짓한다</td></tr><tr><td>쌤이 멈칫하면</td><td>‘시치미!’를 꾹 누른다</td></tr><tr><td>쌤이 다시 돌아서면</td><td>손을 뗀다</td></tr></table>';
const starSvg=(on,s=30)=>svg('-28 -28 56 54',P('M0 -24L7 -8L24 -7L11 4L15 21L0 12L-15 21L-11 4L-24 -7L-7 -8Z',on?YE:'#b9ad9b',4,0),`width="${s}" height="${s}" style="position:static"`);
const title=()=>{run=false;show(page('#f5bf3a',focus(195,250,150,150,110,'#d8402f')+who('home-mad',215,470,400,-4)+who('ban-calm',110,560,220)+who('fash-panic',310,560,190)+sfx(195,82,74,'쌤 온다!',PA,-5,.8))+`<div class="cap">${HOW}<button class="go" id="go">등교하기</button><p style="font-size:16px;margin:8px 0 0;text-align:center">컴퓨터는 스페이스로 숨기, 1·2·3으로 고르기</p></div>`);$('#go').onclick=()=>{audio();S.pop();map()}};
const open=i=>!i||(save.star[i-1]||0)>0;
const map=()=>{run=false;of=null;const sum=STAGE.reduce((a,_,i)=>a+(save.star[i]||0),0),all=STAGE,fin=save.star[STAGE.length-1]>0;
 show(`<div class="map"><header><h2>작전 지도</h2><b>별 ${sum} / ${STAGE.length*3}</b></header><div class="grid">${all.map((q,i)=>{const o=open(i);return`<button class="card" data-i="${i}" ${o?'':'disabled'}><span class="pic">${img(q.t+(o?'-face':'-mad'))}</span><span class="tx"><i>${i+1}교시</i><b>${q.title}</b><em>${o?TEACH[q.t].name:'앞 교시에서 별을 따면 열려요'}</em>${`<span class="ss">${[0,1,2].map(j=>starSvg(j<(save.star[i]||0),24)).join('')}</span>`}</span></button>`}).join('')}</div><p>${fin?'모든 교시를 열었어요! 별을 더 모아 봐요':'별을 하나만 따도 다음 교시가 열려요'}</p><div class="bt"><button class="go s" id="home">처음 화면</button>${fin?'<button class="go s" id="fin">결말 다시 보기</button>':''}</div></div>`);if(fin)$('#fin').onclick=()=>ending(0);
 document.querySelectorAll('.card').forEach(b=>b.onclick=()=>{audio();S.pop();intro(+b.dataset.i)});$('#home').onclick=title};
const load=k=>['-face','-full',TEACH[k].hp||'-happy','-mad','-panic'].forEach(v=>new Image().src=`img/${k}${v}.webp`);
const ending=n=>{run=false;of=null;const E=ENDING[n];if(!n)ENDING.imgs.forEach(v=>new Image().src=`img/${v}.webp`);const sum=save.star.reduce((a,b)=>a+(b||0),0);
 show(page(E.bg,E.art())+`<div class="cap end"><p>${E.text}</p><button class="go" id="go">${n<ENDING.length-1?'다음':'작전 지도'}</button>${n<ENDING.length-1?'':`<p class="st">모은 별 ${sum} / ${STAGE.length*3}</p>`}</div>`);$('#ov>svg').classList.add('ent');[S.tok,S.loud,S.pop,S.bell,S.near,S.ok,S.laugh][n]?.();$('#go').onclick=()=>n<ENDING.length-1?ending(n+1):map()};
const intro=i=>{const q=STAGE[i],old=save.learn[i];load(q.t);if(q.acts.includes(5))TOON.forEach(v=>new Image().src=`img/${v[0]}.webp`);show(page({sci:'#9adcf0',art:'#bfe0a8',pe:'#f7c08a',cold:'#b9b0d6',tiger:'#e8a48c'}[q.t]||'#f7b6c2',focus(195,240,150,140,80,'#fffaf0',.9)+who(q.t+'-face',290,470,230)+who(q.who,110,470,240)+bubble(195,66,352,92,q.say,22,PA,120,190))+`<div class="cap" style="top:374px"><h2>${i+1}교시 ${q.title}</h2><p>${q.goals.map((v,j)=>`<span class="gl">${starSvg(1,24)} ${gName(v)}</span>`).join('')}</p>${q.goals.some(v=>v[0]=='near')?'<p class="nb">아슬아슬은 걸린 게 아니라 보너스! 맨 위 눈이 다 커지기 직전에 숨으면 성공이에요.</p>':''}<button class="go" id="go">수업 시작</button><button class="go s" id="home">작전 지도</button>${q.lesson!==null&&old?'<button class="again" id="learn">배우기부터 다시</button>':''}</div>`);$('#go').onclick=()=>start(i,q.lesson!==null&&!old);$('#home').onclick=map;if($('#learn'))$('#learn').onclick=()=>start(i,true)};
const start=(i=stN,learn=false)=>{audio();stN=i;stg=STAGE[i];setTea(stg.t);C={...TUNE,...tea.tune,...stg.tune,round:stg.round};holding=false;cl.remove('hiding','hid','look','hint','quizz','walk','hush','hwarn');lid(0);cl.toggle('rain',!!stg.rain);if(g?.gym)gymEnd();g=fresh();$('#hide').textContent='시치미!';$('#score').textContent='0';$('#quiz').classList.remove('on');$('#look').style.visibility='';document.querySelectorAll('#st i').forEach(i=>i.classList.remove('on'));$('#a1').innerHTML='';hideOv();seat();fever(false);$('#book').dataset.v=0;setAct(learn&&stg.lesson>0?stg.lesson:stg.acts[0]);paint();state('write',g.left);tip('');sec=-1;sus(0);
 if(learn){g.lesson=stg.lesson=='basic'?1:6;tip(g.lesson==1?'톡이 왔다! 알맞은 답장을 골라요':stg.ltip)}
 run=true;last=performance.now()};
const finish=off=>{run=false;release();tip('');const stars=off?Math.max(1,starsNow()):starsNow(),was=save.star[stN]||0,rec=g.score>(save.best[stN]||0);if(rec)save.best[stN]=g.score;save.star[stN]=Math.max(was,stars);keep();if(!off)S.bell();const news=stars&&!was,nx=STAGE[stN+1]&&open(stN+1);
 const name=off?'반성문 작가':!g.strikes&&stars==3?'완전 범죄':stars==3?'딴짓 만렙':g.near>=4?'심장이 강철':g.strikes==2?'구사일생':stars?'제법인데?':'너무 착한 학생';
 const star=[0,1,2].map(i=>G(115+i*80,62,i<stars?1.4:1.1,P('M0 -24L7 -8L24 -7L11 4L15 21L0 12L-15 21L-11 4L-24 -7L-7 -8Z',i<stars?YE:'#7d7568',4,0))).join('');
 show(page(off?'#6f6787':'#9adcf0',focus(195,230,150,130,70,off?'#2c2540':'#fffaf0',.8)+star+who(off?'ban-cry':stars>1?'ban-happy':'ban-panic',195,364,off?230:180)+(stars>1&&!off?who('fash-happy',64,364,140)+who('lady-happy',326,364,150):''))+`<div class="cap res" style="top:340px"><h2>${name}</h2>${stg.goals.map(q=>`<div class="gl ${val(q[0])>=q[1]?'':'no'}">${starSvg(val(q[0])>=q[1],24)} ${gName(q)} <i>${val(q[0])}/${q[1]}</i></div>`).join('')}<div class="gl">점수 ${g.score}${rec?' <i>신기록!</i>':` <i>최고 ${save.best[stN]||0}</i>`}</div>${news?`<div class="msg"><span class="pic">${img(stg.end[2])}</span><span><b>${stg.end[0]}</b>${stg.end[1]}</span></div>`:!stars?'<div class="msg">별 하나만 따면 다음 교시가 열려요!</div>':''}<div class="bt">${nx?'<button class="go" id="nx">다음 교시</button>':stN==STAGE.length-1&&stars?'<button class="go" id="fn">결말 보기</button>':''}<button class="go ${nx||(stN==STAGE.length-1&&stars)?'s':''}" id="go">한 번 더!</button></div><button class="go s" id="home">작전 지도</button></div>`);$('#go').onclick=()=>start(stN);$('#home').onclick=map;if(nx)$('#nx').onclick=()=>intro(stN+1);if($('#fn'))$('#fn').onclick=()=>ending(0)};
// ==== 배우기: 따라 할 때까지 시간이 멈춘다 ====
let lt=0;const learnDone=()=>{g.lesson=0;save.learn[stN]=1;keep();g.left=5;tip('잘했어요! 이제부터 진짜예요');setTimeout(()=>tip(''),2200)};
const lessonStep=dt=>{const L=g.lesson;
 if(L==1&&g.cnt[0]>=2){state('hint',99);g.lesson=2;tip(tea.hintTip)}
 else if(L==2&&g.hid){state('look',99);lt=0;g.lesson=3;tip('그대로! 쌤이 다시 돌아설 때까지 참아요')}
 else if(L==3){lt+=dt;if(!holding){state('hint',99);g.lesson=2;tip('앗, 아직! 다시 꾹 누르고 있어요')}else if(lt>2.4){state('write',99);g.lesson=4;tip('쌤이 다시 돌아섰다! 이제 손을 떼요')}}
 else if(L==4&&!holding)learnDone();
 else if(L==6&&g.cnt[stg.lesson]>=2)learnDone()};
// ==== 시간 ====
let last=0,sec=-1;
const step=dt=>{
 if(g.st=='caught'){g.left-=dt;if(g.left<=0)back();return}
 if(stg.hush&&!g.lesson)tickHush(dt);if(g.lesson)lessonStep(dt);else{g.t+=dt;if(!(g.hs>0))g.left-=dt}const s=Math.max(0,Math.ceil(C.round-g.t));if(s!=sec){sec=s;$('#time').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0')}
 if(g.t>=C.round)return finish(false);
 if(g.dust>0)g.dust-=dt;
 if(g.chew>0&&(g.chew-=dt)<=0)paint();
 if(holding&&!g.hid&&(g.hideIn-=dt)<=0){g.hid=true;g.hidAt=g.t;if(g.st=='look'&&g.lookT<=C.grace)nearMiss()}
 // 의심
 if(g.lesson);else if(g.st=='write'&&g.hid){g.hidFor+=dt;if(g.hidFor>C.susDelay)sus(C.susHold*dt)}else{g.hidFor=0;if(g.st=='write')sus(-C.susDecay*dt)}
 if(g.st=='write'&&(g.talk-=dt)<=0){g.talk=R(2.6,4);if(g.left>1.2)lecture()}
 if(!g.combo)fever(false);
 if(hushOn())return;
 if(g.st=='write'&&!holding){music(dt);
  if(g.act==0){const c=g.chat;if(c.lock){if((c.lock-=dt)<=0)nextChat()}else{if(!g.lesson)c.left-=dt;$('#a0 .tm').style.transform=`scaleX(${Math.max(0,c.left/C.chatTime)})`;if(c.left<=0){S.buzz();sus(10);g.combo=0;fx('#mfx',310,90,38,'지잉~',RE,6);nextChat()}}}
 }
 if(!holding&&g.act==2){g.beat+=dt;if(g.beat>=C.beat){g.beat-=C.beat;g.tapped=false}moveChip()}
 if(g.draw)tickDraw(dt);tickNote(dt);tickDood(dt);tickToon(dt);tickNap(dt);
 if(g.lesson)return;
 if(g.st=='write'){if(g.sus>=100){sus(-60);g.patrol=true;fx('#tfx',240,80,34,'수상한데…',YE);g.left=0}
  if(g.left<=0){state('hint',hintLen())}}
 else if(g.st=='hint'){eye(6+9*(1-g.left/g.hl)); // 눈이 다 커지면 돌아본다
  if(g.left<=0){if(!g.patrol&&g.t>22&&Math.random()<C.fake){$('#tfx').replaceChildren();popup('#tfx','ach',img(stg.t+({sci:'-happy',art:'-happy',cold:'-happy',tiger:'-nerv'}[stg.t]||'-panic')),900);fx('#tfx',310,60,46,tea.fake,YE);if(stg.t=='home'||stg.t=='pe')S.loud();newWrite()}else{state('look',g.patrol?3.6:R(...C.look));g.patrol=false}}}
 else if(g.st=='look'){g.lookT+=dt;if(!g.hid&&g.lookT>C.grace){caught();return}
  if(g.left<=0){if(g.quizzes.length&&g.t>g.quizzes[0]&&g.t<C.round-10)askQuiz();else if(C.twice&&!g.tw&&g.t>12&&Math.random()<C.twice){g.tw=1;state('write',1.5);fx('#mfx',300,80,28,'진짜 갔나…?',PA,6)}else{g.tw=0;newWrite();fx('#mfx',300,80,32,'휴~',PA,6)}}}
 else if(g.st=='quiz'&&g.left<=0){if(!g.qi)answer(-1);else{g.qi=0;if(g.gym)gymEnd();$('#quiz').classList.remove('on');$('#look').style.visibility='';tip('');g.q=pick(tea.quiz.filter(q=>q!=g.q));newWrite()}}
};
const frame=n=>{const dt=Math.min(.05,(n-last)/1000);last=n;if(run&&!document.hidden)step(dt);else if(of?.live){of.left-=dt;const b=$('#ov .bar i');if(b)b.style.transform=`scaleX(${1-of.left/8})`;const h=$('#ov .hold');if(h){const p=1-of.left/8,a=p*p*7;h.setAttribute('transform',`translate(${R(-a,a).toFixed(1)} ${R(-a,a).toFixed(1)})`)}if(of.left<=0)puhut()}requestAnimationFrame(frame)};
// 다른 앱으로 나가면 멈춘다
const pause=()=>{if(!run||g.st=='caught')return;run=false;release();endDraw();show(`<div class="cap"><h2>잠깐 멈춤</h2><button class="go" id="go">이어서 하기</button><button class="go s" id="home">그만하고 지도로</button></div>`);$('#go').onclick=()=>{audio();hideOv();run=true;last=performance.now()};$('#home').onclick=map};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});$('#pz').onclick=pause;
for(const n of ('home-mad tiger-full tiger-face tiger-nerv tiger-panic tiger-mad ban-cry ban-panic '+Object.keys(PALS).map(p=>p+'-panic '+p+'-'+PALS[p]).join(' ')+' tough-cry fash-cry sport-cry lady-cry').split(' '))new Image().src=`img/${n}.webp`;
self.ssaem={get g(){return g},get run(){return run},get TUNE(){return C},get stage(){return stg},save,start,map,intro,finish,step,press,release,reply,setAct,bite,answer,samp,caught,FACE,toss,dotTap,toonDown,gymTap,tgX,napTap,hushOn,ending};
title();requestAnimationFrame(frame);
}

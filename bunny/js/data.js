'use strict';
// ---------- 무기 ----------
// n 한 번에 나가는 탄 수, gap 탄 사이 각도, spread 흔들림, rate 초당 발사, mag 탄창, rl 장전(초)
const GUNS = [
  {id:'pistol',  name:'권총',        price:0,   dmg:17, rate:4.5, mag:12, rl:.9, spd:640, life:.75, spread:.03, kind:'b', col:'#ffe14d', snd:'pop', desc:'정확하고 장전이 빠른 기본 총'},
  {id:'shotgun', name:'샷건',        price:0,   dmg:12, rate:1.5, mag:6,  rl:1.3,spd:620, life:.38, spread:.09, n:8, gap:.075, kind:'b', knock:240, col:'#ffb03b', snd:'boom', shake:5, desc:'가까이서 쏘면 여덟 발이 전부 꽂힌다'},
  {id:'dual',    name:'쌍권총',      price:200, dmg:13, rate:8,   mag:24, rl:1.2,spd:640, life:.7,  spread:.08, kind:'b', dual:1, col:'#ffe14d', snd:'pop', desc:'양손으로 번갈아 두 배 빠르게'},
  {id:'smg',     name:'기관단총',    price:300, dmg:10, rate:13,  mag:36, rl:1.2,spd:680, life:.6,  spread:.13, kind:'b', col:'#fff07a', snd:'tick', desc:'쉴 새 없이 쏟아지는 작은 탄'},
  {id:'revolver',name:'리볼버',      price:450, dmg:52, rate:2.3, mag:6,  rl:1.3,spd:820, life:.8,  spread:.01, pierce:1, crit:.25, kind:'b', knock:200, col:'#ffd9a0', snd:'heavy', shake:4, desc:'치명타가 자주 터지는 묵직한 한 방'},
  {id:'rifle',   name:'돌격소총',    price:500, dmg:18, rate:8.5, mag:30, rl:1.3,spd:780, life:.8,  spread:.05, kind:'b', col:'#ffe98a', snd:'shot', desc:'어떤 거리에서도 믿을 만하다'},
  {id:'burst',   name:'3점사 소총',  price:600, dmg:22, rate:2.8, mag:10, rl:1.2,spd:860, life:.85, spread:.025, burst:3, kind:'b', col:'#9dffb0', snd:'shot', desc:'한 번 당기면 세 발이 연달아'},
  {id:'sniper',  name:'저격총',      price:800, dmg:135,rate:1.1, mag:5,  rl:1.6,spd:1500,life:.9,  spread:0, pierce:99, crit:.2, kind:'b', knock:300, col:'#a8f0ff', snd:'heavy', shake:7, desc:'일렬로 선 적을 모조리 관통'},
  {id:'bounce',  name:'도탄총',      price:900, dmg:21, rate:6,   mag:20, rl:1.2,spd:560, life:2,   spread:.06, bounce:4, kind:'b', col:'#ff8ae2', snd:'boing', desc:'장애물에 튕기며 네 번 더 날아간다'},
  {id:'flame',   name:'화염방사기',  price:1000,dmg:8,  rate:22,  mag:70, rl:1.6,spd:330, life:.52, spread:.2, pierce:99, burn:3, kind:'flame', col:'#ff8a1f', snd:'fire', desc:'짧은 거리의 모두를 불태운다'},
  {id:'freeze',  name:'냉동총',      price:1000,dmg:13, rate:9,   mag:32, rl:1.3,spd:560, life:.62, spread:.1, ice:1, kind:'b', big:1.4, col:'#8fe9ff', snd:'ice', desc:'맞을수록 느려지다가 꽁꽁 언다'},
  {id:'saw',     name:'톱날 발사기', price:1200,dmg:30, rate:2.2, mag:6,  rl:1.2,spd:520, life:1.5, spread:.02, pierce:99, kind:'saw', col:'#dfe7ef', snd:'saw', desc:'날아갔다 돌아오며 두 번 벤다'},
  {id:'grenade', name:'유탄발사기',  price:1200,dmg:70, rate:1.7, mag:6,  rl:1.6,spd:430, life:.8,  spread:.04, aoe:85, kind:'nade', col:'#8bd45a', snd:'thump', shake:3, desc:'통통 굴러가 무리 한가운데서 펑'},
  {id:'rocket',  name:'로켓포',      price:1500,dmg:130,rate:.95, mag:3,  rl:1.9,spd:480, life:1.4, spread:.01, aoe:115, kind:'rocket', col:'#ff5b45', snd:'thump', shake:6, desc:'느리지만 화면을 뒤흔드는 폭발'},
  {id:'zap',     name:'번개총',      price:1600,dmg:27, rate:4.2, mag:18, rl:1.3,range:300, chain:4, kind:'zap', col:'#b9a2ff', snd:'zap', desc:'적에서 적으로 번개가 옮겨 간다'},
  {id:'laser',   name:'레이저포',    price:1800,dmg:15, rate:15,  mag:60, rl:1.7,range:520, kind:'laser', col:'#ff4fa0', snd:'laser', desc:'빛줄기 위의 모든 적을 지진다'},
  {id:'mini',    name:'미니건',      price:2000,dmg:14, rate:22,  mag:120,rl:2.6,spd:760, life:.75, spread:.12, spin:.5, slow:.72, kind:'b', col:'#ffdf5e', snd:'tick', shake:1.5, desc:'예열이 끝나면 총알 폭풍, 대신 발이 느려진다'},
  {id:'black',   name:'블랙홀포',    price:2500,dmg:24, rate:.55, mag:2,  rl:2.2,spd:300, life:3,   spread:0, aoe:150, kind:'hole', col:'#7a4dff', snd:'hole', shake:4, desc:'적을 한곳에 빨아들인 뒤 터진다'},
];
const GUN = Object.fromEntries(GUNS.map(g => [g.id, g]));

// ---------- 적 ----------
const FOES = {
  pea:     {name:'완두콩 떼', hp:16,  spd:128,r:10, dmg:6,  cost:1,   coin:1, col:'#6fcf3a', desc:'작고 빠르다. 떼로 몰려와 정신을 빼놓는다.'},
  carrot:  {name:'당근 돌격병',hp:42, spd:84, r:14, dmg:9,  cost:1.6, coin:2, col:'#ff8a2b', desc:'곧장 달려드는 기본 병사. 숫자가 무기다.'},
  potato:  {name:'감자 탱크', hp:170, spd:46, r:23, dmg:16, cost:4,   coin:5, mass:3, col:'#c99655', desc:'느리지만 단단하다. 다른 적의 방패가 되어 준다.'},
  onion:   {name:'양파',      hp:62,  spd:74, r:17, dmg:9,  cost:2.6, coin:3, col:'#d98be0', desc:'쓰러지면 껍질이 벗겨져 작은 양파 둘이 된다.'},
  onionS:  {name:'새끼 양파', hp:20,  spd:122,r:10, dmg:6,  cost:1,   coin:1, col:'#f0c4f2', hide:1},
  corn:    {name:'옥수수 사수',hp:50, spd:62, r:15, dmg:9,  cost:2.6, coin:3, col:'#ffd23c', desc:'거리를 벌리며 알갱이를 부채꼴로 쏜다.'},
  chili:   {name:'자폭 고추', hp:30,  spd:138,r:12, dmg:24, cost:2.2, coin:2, col:'#ff3b30', desc:'붙어서 터진다. 멀리서 쏘면 다른 적까지 함께 날아간다.'},
  mush:    {name:'독버섯',    hp:60,  spd:52, r:16, dmg:8,  cost:3,   coin:3, col:'#e8443f', desc:'발밑에 독구름을 깐다. 멈춰 있지 말 것.'},
  egg:     {name:'가지 돌진병',hp:88, spd:66, r:17, dmg:18, cost:3.4, coin:4, mass:1.6, col:'#7b3fb0', desc:'몸을 떨면 곧 돌진한다. 옆으로 굴러 피하자.'},
  garlic:  {name:'마늘 의무병',hp:58, spd:70, r:15, dmg:6,  cost:3,   coin:4, col:'#fff4e0', desc:'주변 적을 치료한다. 가장 먼저 노려야 한다.'},
  leek:    {name:'대파 저격수',hp:44, spd:56, r:12, dmg:22, cost:3.2, coin:4, col:'#8ed06a', desc:'빨간 조준선이 굳는 순간 발사한다.'},
  broc:    {name:'브로콜리 방패병',hp:95,spd:52,r:18,dmg:13,cost:4,   coin:5, mass:2, col:'#3a9d4a', desc:'냄비 뚜껑이 정면의 탄을 막는다. 옆을 노리거나 폭발로.'},
  radish:  {name:'땅굴 무',   hp:80,  spd:105,r:16, dmg:14, cost:3.6, coin:4, col:'#ff7fa8', desc:'땅속으로 숨어 와 발밑에서 솟구친다.'},
  bPump:   {name:'호박 대왕', hp:2300,spd:52, r:50, dmg:24, boss:1, coin:120, mass:99, col:'#ff8a1f', pats:['slam','spiral','summon','slam','ring'], kids:'pea', desc:'농장의 보스. 높이 뛰어 내리찍는다. 그림자를 보고 피하자.'},
  bCact:   {name:'선인장 장군',hp:2800,spd:58,r:46, dmg:24, boss:1, coin:150, mass:99, col:'#4caf50', pats:['ring','charge','rain','ring','summon'], kids:'carrot', desc:'사막의 보스. 가시를 사방으로 뿜고 연달아 돌진한다.'},
  bCabb:   {name:'얼음 배추 여왕',hp:3200,spd:48,r:50,dmg:24,boss:1,coin:180, mass:99, col:'#9fe6c0', pats:['spiral','frost','summon','fan','frost'], kids:'onion', desc:'설원의 보스. 서리에 닿으면 발이 묶인다.'},
  bDrag:   {name:'불고추 마룡',hp:3800,spd:66,r:50, dmg:28, boss:1, coin:250, mass:99, col:'#ff3322', pats:['breath','rain','charge','spiral','summon','slam'], kids:'chili', desc:'화산의 보스. 불을 뿜으며 쉬지 않고 몰아친다.'},
};

// ---------- 맵 ----------
const MAPS = [
  {id:'farm', name:'폭주 농장', lv:'쉬움', gim:'폭발 드럼통을 이용하자', hard:1, boss:'bPump', edge:'#3d8a34', props:['hay','stump','box'], note:0, amb:'leaf',
   pool:[['pea',1],['carrot',1],['potato',2],['onion',3],['corn',4],['chili',5],['mush',6]]},
  {id:'sand', name:'모래 협곡', lv:'보통', gim:'유사에 빠지면 느려진다', hard:1.2, boss:'bCact', edge:'#c4863a', props:['cactus','rock','skull'], note:3, amb:'dust', patch:'mire',
   pool:[['carrot',1],['pea',1],['corn',2],['egg',2],['chili',3],['radish',4],['leek',5]]},
  {id:'snow', name:'얼음 냉동고', lv:'어려움', gim:'빙판에서는 미끄러진다', hard:1.4, boss:'bCabb', edge:'#7fb4d6', props:['crystal','snowman','iceb'], note:5, amb:'snow', patch:'ice',
   pool:[['pea',1],['onion',1],['potato',2],['mush',2],['garlic',3],['broc',3],['leek',4],['egg',6]]},
  {id:'lava', name:'매운맛 화산', lv:'지옥', gim:'용암과 떨어지는 불덩이', hard:1.58, boss:'bDrag', edge:'#2a1226', props:['obsid','vent','obsid'], note:-2, amb:'ember', patch:'lava',
   pool:[['chili',1],['carrot',1],['corn',1],['egg',2],['radish',2],['broc',3],['garlic',4],['leek',4],['mush',5],['potato',3]]},
];

// ---------- 강화 카드 ----------
const PERKS = [
  {id:'dmg',  big:'+20%', name:'매운 탄약',   desc:'공격력 증가', c:'#d92b1c', f:m=>m.dmg*=1.2},
  {id:'rate', big:'+18%', name:'빠른 손가락', desc:'연사 속도 증가', c:'#d97a00', f:m=>m.rate*=1.18},
  {id:'hp',   big:'+30',  name:'당근 주스',   desc:'최대 체력이 늘고 그만큼 회복', c:'#2b9440', f:(m,p)=>{p.max+=30;p.hp=Math.min(p.max,p.hp+45)}},
  {id:'spd',  big:'+12%', name:'토끼 다리',   desc:'이동 속도 증가', c:'#1c7fc4', f:m=>m.spd*=1.12, max:4},
  {id:'rl',   big:'-25%', name:'속성 장전',   desc:'장전 시간 감소', c:'#1c7fc4', f:m=>m.rl*=.75, max:4},
  {id:'mag',  big:'+40%', name:'큰 탄창',     desc:'탄창 크기 증가', c:'#d97a00', f:m=>m.mag*=1.4, max:4},
  {id:'crit', big:'+12%', name:'약점 조준',   desc:'두 배 피해를 주는 치명타 확률', c:'#d92b1c', f:m=>m.crit+=.12, max:5},
  {id:'multi',big:'+1발', name:'한 발 더',    desc:'한 번에 나가는 탄이 늘어난다', c:'#8a35c9', f:m=>m.multi++, max:3},
  {id:'pier', big:'+1',   name:'관통탄',      desc:'적 하나를 더 뚫고 지나간다', c:'#8a35c9', f:m=>m.pierce++, max:3},
  {id:'bnc',  big:'+1',   name:'고무 탄환',   desc:'벽과 장애물에 튕긴다', c:'#8a35c9', f:m=>m.bounce++, max:3},
  {id:'boom', big:'15%',  name:'팝콘 탄',     desc:'맞은 자리에서 터질 확률', c:'#d92b1c', f:m=>m.boom+=.15, max:3},
  {id:'burn', big:'불',   name:'고춧가루 탄', desc:'모든 탄이 적을 태운다', c:'#d97a00', f:m=>m.burn+=2, max:2},
  {id:'ice',  big:'얼음', name:'박하 탄',     desc:'모든 탄이 적을 느리게 한다', c:'#1c7fc4', f:m=>m.ice+=.35, max:2},
  {id:'life', big:'+1',   name:'풀 뜯기',     desc:'적을 쓰러뜨릴 때마다 체력 회복', c:'#2b9440', f:m=>m.life++, max:3},
  {id:'dash', big:'-30%', name:'구르기 달인', desc:'구르기 대기 시간 감소', c:'#1c7fc4', f:m=>m.dash*=.7, max:3},
  {id:'shd',  big:'1회',  name:'냄비 헬멧',   desc:'12초마다 공격 한 번을 막아 준다', c:'#2b9440', f:(m,p)=>{m.shd=m.shd?m.shd*.7:12;p.shield=1}, max:3},
  {id:'pal',  big:'+1',   name:'아기 토끼',   desc:'곁을 돌며 함께 쏘는 동료', c:'#8a35c9', f:m=>m.pal++, max:4},
  {id:'nade', big:'+3',   name:'수류탄 꾸러미',desc:'수류탄을 받고 위력도 오른다', c:'#d92b1c', f:(m,p)=>{m.nade*=1.4;p.nades+=3}, max:4},
];

// ---------- 저장 ----------
const KEY = 'chongchongchong-v1';
const SAVE = {coin:0, own:['pistol','shotgun'], lv:{}, load:['pistol','shotgun'], best:{}, clear:{}, seen:{}, sfx:true, bgm:true, auto:false, shake:true};
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
SAVE.own = SAVE.own.filter(i => GUN[i]); SAVE.load = SAVE.load.map((i, k) => GUN[i] ? i : ['pistol','shotgun'][k]);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) {} };
const gunLv = id => SAVE.lv[id] || 1;

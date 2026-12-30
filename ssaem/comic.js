'use strict';
// 걸렸을 때 나오는 만화 세 칸. 딴짓(0 채팅, 1 화장, 2 간식)과 걸린 횟수에 따라 내용이 다르다.
{
const on=(n,x,y,w,extra,r=0)=>{const k=w/SZ[n][0],h=SZ[n][1]*k;return`<g transform="translate(${x} ${y}) rotate(${r})">${who(n,0,0,w)}<g transform="translate(${-w/2} ${-h}) scale(${k})">${extra}</g></g>`};
const t=()=>COMIC.t||'home',sc=()=>t()=='sci';
const cheeks=(a,b,y,s=1)=>[a,b].map(x=>E(x,y,48*s,42*s,'#fbd0b4',5)+dot(x,y+4,21*s,11*s,'#f2a08e')).join('');
const puff=(x,y,s,r=0)=>G(x,y,s,P('M10 18L58 70L44 82L-2 30Z','#d8402f',4,3,3)+E(0,0,36,30,'#f7b6c2',4)+E(-4,-5,24,18,'#ffe3e8',0),r);
const item=(k,x,y,s,r=0)=>k==0?G(x,y,s,phoneBack(-120),r):k==1?puff(x,y,s,r):G(x,y,s,lunch(0,0,0),r);
// 쌤이 압수한 화장품을 써 봤다
const sciMake=()=>`<path d="M118 190L150 150L216 140L285 150L305 190L306 300Q290 360 214 390Q138 360 116 300Z${el(168,222,44,26)}${el(270,222,44,26)}" fill="#fff" fill-rule="evenodd" opacity=".8"/>`+dot(138,284,24,20,'#ff8fa6')+dot(290,284,24,20,'#ff8fa6')+F('M176 322Q198 302 215 316Q234 302 254 322Q236 348 215 348Q194 346 176 322Z','#d8304a')+pen('M124 198Q166 174 208 198M230 198Q272 174 314 198',11,'#3f78d8');
const teaMake=()=>sc()?sciMake():`<path d="M112 200L150 152L216 158L290 155L326 195L332 330Q310 402 216 446Q124 402 104 330Z${el(150,290,56,34)}${el(286,290,56,34)}" fill="#fff" fill-rule="evenodd" opacity=".8"/>`+dot(126,362,27,24,'#ff8fa6')+dot(306,362,27,24,'#ff8fa6')+F('M180 392Q200 372 217 386Q236 372 256 392Q236 420 217 420Q198 418 180 392Z','#d8304a')+pen('M100 262Q150 236 200 262M236 262Q286 236 338 262',11,'#3f78d8');
const bg=(c,x,y,n=70,f=K,o=.85)=>F('M0 0H390V780H0Z',c)+focus(x,y,120,95,n,f,o);
const wall=(y)=>`<g transform="translate(0 ${y})">${backwall()}</g>`;
const phone=(q,a,late)=>P('M60 252H330V520H60Z','#2a2630',6,0)+F('M76 268H314V520H76Z','#bcd8e6')+F('M76 268H314V296H76Z','#36456b')+T(195,289,18,'비밀 작전방','#fff')+[[q,'#fff',88,310,0],[a,YE,302,364,1]].map(([t,c,x,y,r])=>{if(!t)return'';const w=Math.min(224,t.length*17+28);return P(`M${r?x-w:x} ${y}h${w}v40h${-w}z`,c,3,0)+T((r?x-w:x)+w/2,y+27,19,t)}).join('');
const PN=['8px 8px,382px 8px,382px 232px,8px 262px','8px 274px,382px 244px,382px 500px,8px 474px','8px 486px,382px 512px,382px 702px,8px 702px'],ED=['M8 8H382V232L8 262Z','M8 274L382 244V500L8 474Z','M8 486L382 512V702H8Z'];
const page3=(a,cap)=>a.map((c,i)=>`<div class="pn" style="clip-path:polygon(${PN[i]});animation-delay:${[0,.8,1.9][i]}s"><svg viewBox="0 0 390 780">${c}${pen(ED[i],9)}</svg></div>`).join('')+`<div class="cap3">${cap}</div>`;
self.COMIC={cheeks,puff,item,
 one(k,o){const A=bg('#4a3b66',150,130,90,'#15101f')+who(t()+'-face',118,300,250)+bubble(286,70,170,92,[['하루야,','쌤도 같이 보자'],['하루야,','고개 들어 볼까?'],['하루야,','뭐 먹니?']][k],21,PA,196,130);
  const B=[()=>bg('#f0b23c',195,380,60,'#c23a22')+phone(o.q,o.a)+bubble(116,444,196,52,o.a?'“'+(o.a.length>7?o.a.slice(0,7)+'…':o.a)+'”?!':'누구니, 얘는?',19,PA)+sfx(312,462,30,'낭독 중',PA,-8),
   ()=>bg('#9adcf0',195,370,70,'#fff')+on('ban-calm',285,545,190,`<g transform="translate(27.8 0) scale(.7915)">${o.mk}</g>`)+who(t()+'-panic',100,540,205)+bubble(120,292,170,50,'누구세요…?',23,PA,110,340),
   ()=>bg('#f7d26a',195,370,70,'#e07b2a')+on('ban-calm',270,560,250,cheeks(132,340,322,1.25))+[[70,330,20],[110,440,-30],[60,400,60],[150,350,10],[36,460,-10]].map(q=>flake(...q)).join('')+bubble(92,300,150,50,'고, 공기요',23,PA,170,360)][k]();
  const C=[()=>wall(140)+who('sport-happy',70,712,150)+who('fash-happy',320,712,150)+who('ban-cry',195,720,190)+sfx(80,540,40,'푸하하',YE,-8),
   ()=>wall(140)+who('ban-panic',120,745,190)+bubble(288,560,170,60,'하루인데요…',23,PA,190,600)+who('lady-happy',320,716,120),
   ()=>bg('#5a6fb0',150,610,60,'#22264a')+who('ban-cry',130,722,210)+[[250,560,20],[300,600,-30],[340,540,60],[270,640,10],[330,660,-10],[220,600,40]].map(q=>flake(...q)).join('')+sfx(300,580,50,'푸웁!',YE,8)][k]();
  return page3([A,B,C],'<b>한 번: 주의</b> 10초 동안 쌤이 자주 돌아봐요')},
 two(k,name){const A=bg('#f0b23c',195,130,120,'#c23a22')+focus(195,130,150,110,40)+who(t()+'-mad',195,320,320,-4)+sfx(70,60,44,'또?!',PA,-10);
  const B=bg('#4d4660',200,390,60,'#22202e')+P('M95 400H295V520H95Z','#c99a62',5,8,4)+P('M80 380H310V410H80Z','#dcae74',5,0)+F('M110 388H280V400H110Z','#2a2018')+P('M130 432H260V474H130Z',PA,4,0)+T(195,462,28,'압수함')+`<g class="drop">${item(k,195,330,.95,18)}</g>`+sfx(328,330,46,'툭',PA,8);
  const C=[()=>bg('#bcd8e6',130,610,50,'#fff')+who(t()+'-happy',120,745,220)+item(0,246,650,.95,-14)+bubble(290,555,160,64,['딸기? 좋지~','쌤도 갈게!'],20,PA,190,600),
   ()=>bg('#f7b6c2',130,610,50,'#fff')+on(t()+'-face',120,752,212,teaMake())+puff(240,640,.9,10)+bubble(295,560,150,60,'괜찮은데…?',21,PA,196,600),
   ()=>bg('#f7d26a',130,610,50,'#fff')+on(t()+'-happy',120,745,220,(sc()?cheeks(112,268,262,.9):cheeks(120,300,320)))+item(2,250,650,.9,10)+bubble(290,555,164,64,['검사하는','거란다. 바삭'],20,PA,190,600)][k]();
  return page3([A,B,C],`<b>두 번: 혼남</b> ${name}`)},
 three(k){const A=bg('#d8402f',195,130,120,'#8f2417')+who(t()+'-mad',110,330,290,-6)+bubble(290,70,170,80,['세 번째지?','따라와!'],25,PA,210,140);
  const B=bg('#4d4660',240,380,60,'#22202e')+P('M150 250H360V520H150Z','#7a5636',5,0)+F('M168 290H360V520H168Z','#f3d36a')+who('tiger-full',262,772,240)+P('M160 262H352V300H160Z',PA,4,0)+T(256,290,26,'학생인성부')+sfx(74,330,46,'드르륵',PA,-10)+who('ban-panic',70,520,130);
  const C=F('M0 480H390V780H0Z','#f0a04a')+dot(195,700,120,120,'#f8d070')+who('tough-cry',62,716,130)+who('fash-cry',150,722,120)+who('sport-cry',240,722,128)+who('lady-cry',332,716,124)+bubble(195,545,250,48,'하루야, 잊지 않을게!',22,PA);
  return page3([A,B,C],`<b>세 번: 학생인성부</b><button class="go" id="next">들어가기</button>`)}
};
}

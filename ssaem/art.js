// 쌤 온다! 그림 도구: 펜촉 선(끝이 가늘어짐) + 애니식 두 단계 명암 + 원근 있는 교실
const K='#1d1714',PA='#fffaf0',RE='#d8402f',YE='#f5bf3a',TE='#2f8076',UN='#36456b',SK='#f8cfa4',PK='#ef9a98',HA='#2e2a38';
const NS='http://www.w3.org/2000/svg',probe=document.createElementNS(NS,'path');
{const h=document.createElementNS(NS,'svg');h.setAttribute('style','position:absolute;width:0;height:0');h.append(probe);document.body.prepend(h)}
const memo={};let uid=0;
// 길을 따라가며 굵기가 변하는 선을 만든다. 닫힌 모양은 오른쪽 아래가 굵다
const pen=(d,w=3,c=K)=>{const key=d+w;if(!memo[key])memo[key]=(d.match(/M[^M]*/g)||[]).map(sub=>{
  if(!/^M\s*-?[\d.]/.test(sub))return'';probe.setAttribute('d',sub);const L=probe.getTotalLength();if(L<.5)return'';const z=/z\s*$/i.test(sub),n=Math.max(6,Math.min(150,Math.ceil(L/3))),A=[],B=[];
  for(let i=0;i<=n;i++){const l=L*i/n,p=probe.getPointAtLength(l),a=probe.getPointAtLength(Math.max(0,l-.8)),b=probe.getPointAtLength(Math.min(L,l+.8));let x=b.x-a.x,y=b.y-a.y,m=Math.hypot(x,y)||1;x/=m;y/=m;
   const t=i/n,q=(z?.62+.42*Math.abs(x*.75-y*.65)+.12*Math.sin(t*19):.22+.95*Math.pow(Math.sin(Math.PI*Math.min(1,t*.86+.09)),.7))*w/2;A.push([p.x-y*q,p.y+x*q]);B.push([p.x+y*q,p.y-x*q])}
  const f=a=>a.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L');return z?`M${f(A)}ZM${f(B.reverse())}Z`:`M${f(A)}L${f(B.reverse())}Z`}).join('');
 return`<path d="${memo[key]}" fill="${c}" fill-rule="evenodd"/>`};
const line=(d,w=3,x='')=>{const m=/stroke:([^"';]+)/.exec(x);return pen(d,w,m?m[1]:K)};
const dark=(c,k=.8)=>/^#[0-9a-f]{6}$/i.test(c)?'#'+[1,3,5].map((i,j)=>Math.round(parseInt(c.substr(i,2),16)*(j==2?k*1.03:k)).toString(16).padStart(2,'0')).join(''):c;
const F=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`;
// 색칠 + 그림자 + 펜선
const P=(d,f=PA,w=3,sx=5,sy=6)=>{const i='c'+(++uid);return(f.length==7&&sx?`<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${F(d,dark(f))}${F(d,f,`transform="translate(${-sx} ${-sy})"`)}</g>`:F(d,f))+pen(d,w)};
const el=(x,y,a,b)=>`M${x-a} ${y}A${a} ${b} 0 1 0 ${x+a} ${y}A${a} ${b} 0 1 0 ${x-a} ${y}Z`;
const E=(x,y,a,b,f,w=3)=>P(el(x,y,a,b),f,w,f=='#fff'||f==PA?0:Math.min(5,a*.2),Math.min(5,b*.2));
const dot=(x,y,a,b=a,f=K)=>F(el(x,y,a,b),f);
const tone=(d,o=.4)=>F(d,'#3a1d3f',`opacity="${o*.45}"`);
const G=(x,y,s,c,r=0,sx)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${sx||s} ${s})">${c}</g>`;
const T=(x,y,s,t,f=K,a='middle',x2='')=>`<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="${a}" ${x2}>${t}</text>`;
const sfx=(x,y,s,t,f=PA,r=-8,gap=.72)=>`<g class="sfx" transform="translate(${x} ${y}) rotate(${r})">${[...t].map((c,i)=>`<text transform="translate(${(i-(t.length-1)/2)*s*gap} ${[0,-6,4,-4,3][i%5]*s/50}) rotate(${[-6,5,-4,7,-5][i%5]})" font-size="${s*[1,1.2,.95,1.25,1][i%5]}" text-anchor="middle" fill="${f}" stroke="${f==K?PA:K}" stroke-width="${s*.16}" paint-order="stroke" stroke-linejoin="round">${c}</text>`).join('')}</g>`;
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);
// 집중선
const focus=(cx,cy,rx,ry,n,f=K,o=1)=>`<path opacity="${o}" fill="${f}" d="${Array.from({length:n},(_,i)=>{const a=(i+rnd()*.8)*2*Math.PI/n,q=1+rnd()*.45,b=.004+rnd()*.018,R=640;return`M${(cx+rx*q*Math.cos(a)).toFixed(1)} ${(cy+ry*q*Math.sin(a)).toFixed(1)}L${(cx+R*Math.cos(a-b)).toFixed(1)} ${(cy+R*Math.sin(a-b)).toFixed(1)}L${(cx+R*Math.cos(a+b)).toFixed(1)} ${(cy+R*Math.sin(a+b)).toFixed(1)}Z`}).join('')}"/>`;
const hatch=(x,y,n,dx,dy,lx,ly,w=2,c=K)=>pen(Array.from({length:n},(_,i)=>`M${x+dx*i} ${y+dy*i}l${lx*(.8+.3*(i%2))} ${ly*(.8+.3*(i%2))}`).join(''),w,c);
const spit=(x,y,s=1,r=0)=>G(x,y,s,F('M0 -11Q9 3 0 8Q-9 3 0 -11Z','#c9ecf5')+pen('M0 -11Q9 3 0 8Q-9 3 0 -11Z',2)+dot(-2,1,1.4,2.4,'#fff'),r);
const vein=(x,y,s=1)=>G(x,y,s,pen('M-12 -4Q-3 -3 -4 -13M4 -13Q3 -3 13 -4M13 5Q3 4 4 14M-4 14Q-3 4 -13 5',5,'#b3202a'));

const eyeball=(x,y,a,b,px,py,p=4.5)=>F(el(x,y,a,b),'#fff')+pen(el(x,y,a,b),3)+dot(x+px,y+py,p,p*1.25);
// ---- 원근 있는 교실 ----
const pj=(X,Y,Z)=>[195+330*X/Z,200+330*(1.72-Y)/Z].map(v=>v.toFixed(1)).join(' ');
const quad=(...a)=>'M'+a.map(p=>pj(...p)).join('L')+'Z',W=3.05,H=3.25,D=6.2;
const desk=(X,Z,i)=>{const a=X-.34,b=X+.34,f=Z,k=Z+.45,h=.74;return[[a+.03,f],[b-.03,f],[a+.03,k],[b-.03,k]].map(p=>pen('M'+pj(p[0],0,p[1])+'L'+pj(p[0],h,p[1]),4.5,'#5d6a70')).join('')+P(quad([a,h,f],[b,h,f],[b,h-.13,f],[a,h-.13,f]),'#a87a48',2,0)+P(quad([a,h,k],[b,h,k],[b,h,f],[a,h,f]),'#dcae74',2.2,0)+(i%2?P(quad([X-.2,h+.01,k-.1],[X+.1,h+.01,k-.1],[X+.08,h+.01,f+.1],[X-.24,h+.01,f+.1]),PA,1.6,0):P(quad([b,h-.1,f+.1],[b+.1,h-.1,f+.1],[b+.12,h-.5,f+.1],[b,h-.5,f+.1]),['#b8483c','#4a7a8c'][i>>1&1],2,0))};
function room(o={}){let s='';
 s+=F(quad([-W,H,D],[W,H,D],[W,H,1],[-W,H,1]),'#ece4d2')+F(quad([-W,0,D],[W,0,D],[W,0,1],[-W,0,1]),'#c99a62');
 // 마룻바닥
 for(let i=0;i<=22;i++){const x=-W+W*2*i/22;s+=pen('M'+pj(x,0,D)+'L'+pj(x,0,1.3),1.5,'#94683a')}
 s+=Array.from({length:60},()=>{const i=Math.floor(rnd()*22),z=1.6+rnd()*4.4,x=-W+W*2*i/22,w=W*2/22;return pen('M'+pj(x,0,z)+'L'+pj(x+w,0,z),1.2,'#94683a')+(rnd()>.55?F(quad([x,0,z],[x+w,0,z],[x+w,0,z+.5],[x,0,z+.5]),'#7a4f26','opacity=".14"'):'')}).join('');
 // 천장 형광등과 무늬
 for(let z=1.8;z<D;z+=.7)s+=pen('M'+pj(-W,H,z)+'L'+pj(W,H,z),1,'#bfb39a');for(let x=-2.4;x<3;x+=.8)s+=pen('M'+pj(x,H,D)+'L'+pj(x,H,1.5),1,'#bfb39a');
 [-1.3,1.3].forEach(x=>[4.9,3.4].forEach(z=>s+=P(quad([x-.7,H-.05,z],[x+.7,H-.05,z],[x+.7,H-.05,z-.3],[x-.7,H-.05,z-.3]),'#ffffff',1.8,0)));
 // 옆벽
 s+=[-W,W].map(x=>F(quad([x,H,D],[x,H,1],[x,0,1],[x,0,D]),x<0?'#e6d7b8':'#dccba8')+F(quad([x,1,D],[x,1,1],[x,0,1],[x,0,D]),x<0?'#a9b79a':'#9cab8e')+pen('M'+pj(x,1,D)+'L'+pj(x,1,1.4),2.4)+pen('M'+pj(x,0,D)+'L'+pj(x,0,1.4)+'M'+pj(x,H,D)+'L'+pj(x,H,1.4),2.4)).join('');
 // 창문과 운동장
 [[5.7,4.4],[4.1,3]].forEach(([a,b])=>{s+=P(quad([-W,2.7,a],[-W,2.7,b],[-W,1.05,b],[-W,1.05,a]),'#bfe3f0',2.6,0)+F(quad([-W,1.5,a],[-W,1.6,b],[-W,1.05,b],[-W,1.05,a]),'#8db07a')+pen('M'+pj(-W,2.7,(a+b)/2)+'L'+pj(-W,1.05,(a+b)/2)+'M'+pj(-W,2.1,a)+'L'+pj(-W,2.1,b),2.4)+P(quad([-W+.03,2.85,a+.1],[-W+.03,2.85,a-.35],[-W+.03,.95,a-.25],[-W+.03,.95,a+.1]),'#e3c77e',2,0)});
 // 문, 게시판
 s+=P(quad([W,2.3,5.8],[W,2.3,4.9],[W,0,4.9],[W,0,5.8]),'#b98a55',2.4,0)+P(quad([W,2.05,5.65],[W,2.05,5.05],[W,1.35,5.05],[W,1.35,5.65]),'#cfe6ea',2,0)+P(quad([W,2.3,4.5],[W,2.3,3],[W,1.2,3],[W,1.2,4.5]),'#7f9f6c',2.4,0)+[[4.35,2.2],[3.95,2.1],[3.6,2.2],[4.2,1.7],[3.7,1.7]].map(([z,y],i)=>P(quad([W,y,z],[W,y,z-.27],[W,y-.36,z-.27],[W,y-.36,z]),[PA,YE,PK,'#bcd8e6',PA][i],1.5,0)).join('');
 // 앞벽
 s+=F(quad([-W,H,D],[W,H,D],[W,0,D],[-W,0,D]),'#efe2c4')+F(quad([-W,.78,D],[W,.78,D],[W,0,D],[-W,0,D]),'#a9b79a')+pen('M'+quad([-W,H,D],[W,H,D],[W,0,D],[-W,0,D]).slice(1),2.6)+pen('M'+pj(-W,.78,D)+'L'+pj(W,.78,D),2)
  +P(quad([-2.35,2.62,D],[2.5,2.62,D],[2.5,.86,D],[-2.35,.86,D]),'#a8713e',2.8,0)+P(quad([-2.26,2.54,D],[2.41,2.54,D],[2.41,.96,D],[-2.26,.96,D]),'#2f5f50',2,0)+F(quad([-1.6,2.1,D],[1.8,2.3,D],[2,1.3,D],[-1.9,1.2,D]),'#ffffff','opacity=".07"')
  +P(quad([-.5,3.12,D],[.5,3.12,D],[.5,2.74,D],[-.5,2.74,D]),PA,2.2,0)+T(195,137,12,'졸지 말자','#1d1714')+E(292,130,10,10,PA,2.4)+pen('M292 130V123M292 130L298 132',2)+P(quad([-2.6,3.1,D],[-1.9,3.1,D],[-1.9,2.75,D],[-2.6,2.75,D]),'#8a6a4a',2,0)+hatch(61,129,8,4,0,0,14,1.6);
 if(!o.plain)s+=`<g class="chalk" transform="rotate(-1 90 180)">${T(212,176,17,'오늘의 시',PA,'start')}${T(212,195,12,'나 보기가 역겨워',"#e6efe6",'start')}${T(212,211,12,'가실 때에는…',"#e6efe6",'start')}${T(212,232,13,'★시험에 나옴★','#f3d36a','start')}</g>`;
 // 교탁과 화분
 s+=P(quad([1.2,1.02,5.5],[2.6,1.02,5.5],[2.6,0,5.5],[1.2,0,5.5]),'#b98452',2.8,0)+(o.noFlower?'':G(350,232,.5,P('M-12 0H12L8 20H-8Z','#b8583c',4)+pen('M0 0Q-4 -20 -16 -26M0 0Q6 -18 16 -24M0 0V-30',4,'#4c7a44')+E(0,-34,8,8,RE,3)+E(-18,-28,6,6,YE,3)));
 return s}
const pigeon=(x,y,s,shock)=>G(x,y,s,P('M-46 40Q-44 -8 -8 -10Q-12 -46 14 -44Q38 -40 30 -8Q44 30 14 42Z','#8c94a8')+pen('M-36 20Q-16 0 0 22M-28 30Q-10 12 4 30',2.4)+(shock?eyeball(10,-27,10,12,0,0,3)+eyeball(26,-27,8,11,0,0,3)+P('M32 -16L56 -26L38 -10L54 4L28 -8Z',YE,2.6,0):E(18,-28,6,7,'#fff',2.4)+dot(19,-28,2.5)+P('M30 -24L52 -14L29 -10Z',YE,2.6,0)));

const phoneBack=(y=0)=>P(`M-34 ${84+y}Q-34 ${76+y} -26 ${76+y}H26Q34 ${76+y} 34 ${84+y}V${156+y}Q34 ${164+y} 26 ${164+y}H-26Q-34 ${164+y} -34 ${156+y}Z`,YE,3.2,4,4)+P(`M-26 ${83+y}H-4V${104+y}H-26Z`,'#3a3640',2,0)+dot(-20,89+y,3.4,3.4,'#7f8ea8')+dot(-10,97+y,3.4,3.4,'#7f8ea8')+pigeon(4,130+y,.42);
const fingers=(k,y)=>[0,1,2,3].map(i=>P(`M${k*50} ${y+i*14}L${k*(20-i%2*3)} ${y+i*14+1}Q${k*8} ${y+i*14+7} ${k*(20-i%2*3)} ${y+i*14+13}L${k*50} ${y+i*14+13}Z`,SK,2.4,0,3)+pen(`M${k*14} ${y+i*14+5}q${k*3} -2 ${k*7} -1`,1.4)).join('');
const bubble=(x,y,w,h,t,sz,f=PA,tx=0,ty=0)=>P(`M${x-w/2} ${y}Q${x-w/2} ${y-h/2} ${x} ${y-h/2}Q${x+w/2} ${y-h/2} ${x+w/2} ${y}Q${x+w/2} ${y+h/2} ${x+8} ${y+h/2}${tx||ty?`L${tx} ${ty}L${x-10} ${y+h/2-1}`:''}Q${x-w/2} ${y+h/2} ${x-w/2} ${y}Z`,f,3,0)+[].concat(t).map((l,i,a)=>T(x,y+sz*.36+(i-(a.length-1)/2)*sz*1.15,sz,l)).join('');
const flake=(x,y,r)=>G(x,y,.8,P('M-14 -4Q0 -16 15 -5Q12 10 -4 10Q-14 8 -14 -4Z',YE,2.6,2,2),r);

// ---- 드라이브 '게임이미지' 폴더의 캐릭터를 오려 낸 그림. 이름은 <사람>-<표정> ----
const SZ={"ban-full":[313,900],"ban-face":[539,640],"ban-happy":[474,595],"ban-mad":[580,595],"ban-panic":[440,614],"ban-cry":[596,603],"fash-full":[429,900],"fash-face":[471,640],"fash-happy":[445,518],"fash-mad":[460,567],"fash-panic":[449,445],"fash-cry":[507,408],"lady-full":[439,900],"lady-face":[613,640],"lady-happy":[533,508],"lady-mad":[536,491],"lady-panic":[486,488],"lady-cry":[548,485],"sport-full":[463,900],"sport-face":[479,640],"sport-happy":[506,508],"sport-mad":[485,502],"sport-panic":[531,512],"sport-cry":[588,515],"book-full":[265,900],"book-face":[490,640],"book-happy":[472,470],"book-mad":[433,451],"book-panic":[540,456],"book-cry":[640,381],"tough-full":[321,900],"tough-face":[426,640],"tough-happy":[501,541],"tough-mad":[570,640],"tough-panic":[495,546],"tough-cry":[558,542],"sleep-full":[338,900],"sleep-face":[449,640],"sleep-happy":[393,476],"sleep-mad":[453,503],"sleep-panic":[588,505],"sleep-cry":[374,482],"boss-full":[383,900],"boss-face":[538,640],"boss-happy":[492,608],"boss-mad":[525,599],"boss-panic":[478,602],"boss-cry":[640,560],"food-full":[535,900],"food-face":[515,640],"food-happy":[425,448],"food-mad":[406,469],"food-panic":[380,451],"food-cry":[530,449],"blank-full":[322,900],"blank-face":[491,640],"blank-happy":[360,457],"blank-mad":[456,468],"blank-panic":[441,459],"blank-cry":[354,501],"home-full":[493,900],"home-face":[441,640],"home-happy":[476,640],"home-mad":[527,640],"home-panic":[427,626],"home-cry":[455,626],"sci-full":[415,900],"sci-face":[433,640],"sci-happy":[374,481],"sci-mad":[491,457],"sci-panic":[447,560],"sci-cry":[501,414],"pe-full":[558,900],"pe-face":[524,640],"pe-happy":[366,467],"pe-mad":[496,551],"pe-panic":[377,464],"pe-cry":[556,501],"art-full":[596,900],"art-face":[526,640],"art-happy":[419,489],"art-mad":[441,518],"art-panic":[404,469],"art-cry":[533,515],"cold-full":[366,900],"cold-face":[543,640],"cold-happy":[591,595],"cold-mad":[498,640],"cold-panic":[417,508],"cold-cry":[640,576],"head-full":[521,900],"head-face":[549,640],"head-happy":[431,464],"head-mad":[581,529],"head-panic":[484,449],"head-cry":[640,382],"tiger-full":[464,900],"tiger-face":[584,640],"tiger-nerv":[453,473],"tiger-mad":[511,479],"tiger-panic":[421,462],"tiger-cry":[543,487],"ban-calm":[474,625]};
// 가로 가운데 x, 아래 끝 y, 너비 w
const who=(n,x,y,w,r=0,f=1,o='')=>{const h=w*SZ[n][1]/SZ[n][0];return`<g transform="translate(${x} ${y}) rotate(${r}) scale(${f} 1)"><image href="${self.IMG||"img/"}${n}.webp" x="${-w/2}" y="${-h}" width="${w}" height="${h}" ${o}/></g>`};
// 교실 뒤쪽: 사물함과 게시판
const backwall=()=>{let s=F('M-10 340H400V700H-10Z','#efe2c4')+F('M-10 560H400V700H-10Z','#c99a62');
 s+=P('M96 372H400V466H96Z','#7f9f6c',3,0)+[[112,384,52,34,PA],[172,388,40,50,YE],[222,382,60,30,'#bcd8e6'],[292,386,44,56,PK],[346,384,40,40,PA],[118,426,44,32,PK],[226,420,54,38,PA],[344,432,40,26,YE]].map(a=>P(`M${a[0]} ${a[1]}h${a[2]}v${a[3]}h${-a[2]}z`,a[4],1.8,0)+hatch(a[0]+7,a[1]+9,Math.floor(a[3]/9),0,8,a[2]-16,0,1.2,'#8a7f78')+dot(a[0]+a[2]/2,a[1]+3,2.2,2.2,RE)).join('');
 for(let i=0;i<9;i++)s+=P(`M${-8+i*46} 482h44v82h-44z`,i%3?'#8fb0b8':'#a5c3c6',2,3,3)+pen(`M${2+i*46} 494h24M${2+i*46} 501h24M${2+i*46} 508h24`,1.5,'#4d6a72')+dot(28+i*46,530,2.6);
 return s+P('M-10 330H82V452H-10Z','#bfe3f0',3,0)+F('M-10 418Q30 398 82 420V452H-10Z','#8db07a')+pen('M36 330V452M-10 392H82',2.6)+pen('M-10 566H400',2.6)+[0,1,2,3,4,5,6].map(i=>pen(`M${i*70-30} 700L${i*52+30} 566`,1.4,'#94683a')).join('')};
const deskFront=()=>P('M-14 628L16 604H374L404 628V700H-14Z','#dcae74',3.4,0)+P('M-14 632H404V700H-14Z','#a87a48',3,0)+pen('M24 618Q120 610 210 618M240 612Q310 618 366 610M20 650Q160 642 380 652',1.5,'#8d5f30');
const lunch=(x,y,r)=>G(x,y,.86,P('M-30 -44L-21 -50L-11 -42L0 -50L11 -42L21 -50L30 -44L34 48Q0 58 -34 48Z',RE,3)+E(0,-4,23,16,YE,2.4)+T(0,3,18,'왕칩')+P('M-46 -46Q-32 -62 -18 -50Q-30 -38 -46 -46Z',YE,2.4,2,2),r);
const book=(c='국어')=>P('M94 520Q146 506 195 522Q244 506 296 520V640Q244 626 195 642Q146 626 94 640Z','#4f8a80',3.6,8,3)+pen('M195 522V642',3)+P('M112 542H172V566H112Z',PA,2.2,0)+T(142,560,17,c)+pen('M218 546Q246 536 278 544M218 556Q246 546 278 554',2,'#d9efe8')+[0,1].map(k=>G(k?300:90,600,1,[0,1,2,3].map(i=>P(`M${k?26:-26} ${-28+i*13}H${k?-8:8}Q${k?-18:18} ${-22+i*13} ${k?-8:8} ${-16+i*13}H${k?26:-26}Z`,'#fbdcc0',2.4,0,2)).join('')+P(k?'M12 -34Q34 -36 44 -14L66 60H30L12 26Z':'M-12 -34Q-34 -36 -44 -14L-66 60H-30L-12 26Z','#fbdcc0',2.8,k?5:0,3))).join('');
const hands=()=>G(0,0,1,phoneBack(0)+[-1,1].map(k=>fingers(k,102)+P(`M${k*40} 62Q${k*74} 58 ${k*92} 84L${k*116} 176H${k*60}L${k*42} 100Z`,SK,2.8,k>0?5:0,3)).join('').replaceAll(SK,'#fbdcc0').replaceAll(dark(SK),dark('#fbdcc0')));
const sparkle=(x,y,s)=>G(x,y,s,P('M0 -20Q3 -4 18 0Q3 4 0 20Q-3 4 -18 0Q-3 -4 0 -20Z',YE,3,0));
const TOP='M8 66H382V350L8 388Z',BOT='M8 398L382 360V684H8Z';
function scene(k){
 const hid=k=='look',bad=k=='caught',hint=k=='hint',clip=(id,c)=>`<g clip-path="url(#${id})">${c}</g>`;let s=F('M0 0H390V760H0Z',PA),a='',b='';
 if(!bad){
  // 위 칸: 쌤
  a=hid?F('M0 60H390V400H0Z','#4a3b66')+focus(190,215,120,130,110,'#15101f')+focus(190,215,150,160,50,'#8d7ab3',.6):room();
  if(hint)a+=F('M0 60H390V400H0Z','#39406e','opacity=".22"');
  a+=hid?who('home-face',195,404,300)+G(124,150,.8,sparkle(0,0,1))+sfx(78,142,74,'홱',PA,-12):who('home-full',150,408,176,hint?-3:0);
  if(k=='write')a+=sfx(322,300,25,'재잘재잘',PA,-6);
  if(hint)a+=focus(120,150,150,120,56)+sfx(226,132,66,'!',RE,8)+sfx(312,310,44,'멈칫',PA,-8)+pen('M58 104l-16 -10M52 124l-20 -2M140 92l12 -14',4);
  // 아래 칸: 하루와 친구들
  b=backwall();
  if(hint)b+=F('M0 340H390V700H0Z','#5a6fb0','opacity=".55"')+focus(195,520,130,130,100,'#22264a',.9);
  else b+=who('tough-happy',54,612,112)+who('sleep-face',344,612,104);
  if(hid)b+=F('M0 340H390V700H0Z','#fff3b8','opacity=".72"')+Array.from({length:16},(_,i)=>{const t=i*Math.PI/8;return F(`M195 480L${195+420*Math.cos(t)} ${480+420*Math.sin(t)}L${195+420*Math.cos(t+.18)} ${480+420*Math.sin(t+.18)}Z`,'#ffd95a','opacity=".5"')}).join('');
  b+=who({write:'ban-happy',hint:'ban-panic',look:'ban-calm'}[k],195,hint?668:hid?660:664,hint?262:hid?222:236,hint?-2:0)+deskFront();
  if(hid)b+=G(290,560,1,phoneBack(-120),17)+lunch(92,548,-18)+book()+sparkle(82,452,1)+sparkle(308,436,.8)+sparkle(330,492,.5)+E(195,398,40,9,'#ffe98a',3.4)+spit(118,470,1.3,-20)+spit(276,464,1.2,20)+sfx(70,664,30,'모범생',YE,-7)+sfx(336,664,24,'두근두근',PA,7,.6);
  else b+=G(195,hint?520:512,1,hands(),hint?3:0)+lunch(318,634,12)+bubble(70,646,112,44,'딸기지!',21,YE)+(hint?'':bubble(80,452,118,54,['케이크','무슨 맛?'],17,PA,132,494)+sfx(316,462,30,'히죽',PA,8));
  if(hint)b+=sfx(66,470,44,'헉',PA,-12)+spit(326,420,1.8,30)+spit(350,470,1.4,50)+spit(48,540,1.4,-50);
  s+=clip('ct',a)+clip('cb',b)+pen(TOP,6)+pen(BOT,6);
 }else{
  // 칸을 부수고 나온다
  a=F('M0 58H390V690H0Z','#f0b23c')+focus(200,240,120,120,130,'#c23a22')+focus(200,240,160,170,54);
  a+=[[36,196,30],[360,236,-20],[350,420,35],[34,404,-30]].map(q=>G(q[0],q[1],.9,P('M-26 -18Q0 -30 26 -16L22 20Q0 8 -24 20Z',PA,2.6,3,3)+pen('M-16 -10Q0 -16 16 -9M-16 -1Q0 -7 14 0M-14 8Q0 2 10 7',1.6),q[2])).join('');
  a+=P('M8 398L70 392L92 420L128 384L150 408L196 378L236 402L270 374L300 396L382 360V700H8Z','#5a6fb0',5,0)+`<clipPath id="crk"><path d="M8 398L70 392L92 420L128 384L150 408L196 378L236 402L270 374L300 396L382 360V700H8Z"/></clipPath><g clip-path="url(#crk)">${focus(195,560,120,90,90,'#22264a',.85)}</g>`;
  a+=who('home-mad',206,452,404,-4)+[[84,372,2.2,140],[52,320,1.6,120],[318,392,2,210],[352,336,1.7,240],[130,424,1.8,170]].map(q=>spit(...q)).join('');
  a+=who('sport-happy',50,640,122)+who('sleep-panic',338,642,142)+who('ban-cry',195,676,262)+deskFront()+G(336,560,.8,phoneBack(-120),34)+lunch(66,500,-40)+[[118,470,20],[34,560,-30],[292,488,60],[366,486,10],[150,452,70]].map(q=>flake(...q)).join('');
  a+=sfx(92,122,56,'오하루',PA,-14,.8)+sfx(344,130,64,'!!',RE,10,.45);
  s+=clip('full',a);
 }
 // 위쪽 표시와 버튼
 s+=F('M0 0H390V58H0Z','#1d1714')+T(66,38,22,'3교시 0:42',PA);
 const op={write:5,hint:11,look:15,caught:17}[k],lid=`M150 29Q195 ${29-op*2} 240 29Q195 ${29+op*2} 150 29Z`;
 s+=F(lid,'#fff')+`<clipPath id="eye${k}"><path d="${lid}"/></clipPath><g clip-path="url(#eye${k})">${dot(195,29,14,14,bad||hid?RE:TE)+dot(195,29,6.5)}</g>`+pen(lid,3)+dot(190,24,3,3,'#fff');
 s+=[0,1,2].map(i=>(bad&&!i?E(284+i*38,29,17,17,RE,3)+T(284,35,14,'주의','#fff'):F(el(284+i*38,29,16,16),'#4a423d')+T(284+i*38,35,14,['주의','혼남','인성'][i],'#a59a90'))).join('');
 s+=F('M0 692H390V760H0Z','#1d1714')+P(`M24 ${702+(hid?3:0)}H366V750H24Z`,hid?YE:RE,3,0,hid?0:7)+T(195,736+(hid?2:0),28,hid?'시치미 떼는 중':'시치미!',hid?K:'#fff');
 return `<defs><clipPath id="fr"><rect width="390" height="760"/></clipPath><clipPath id="ct"><path d="${TOP}"/></clipPath><clipPath id="cb"><path d="${BOT}"/></clipPath><clipPath id="full"><rect y="58" width="390" height="634"/></clipPath></defs><g clip-path="url(#fr)">${s}</g>`}

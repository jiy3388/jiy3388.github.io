/* ================= 소리 ================= */
let ac,gM,gS,muf,buf={},cur=null,save={v:1,ch:0,st:[0,0,0,0,0],best:0,end:0,fail:0};const KEY="egen3d";
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};let wantM="pno",tierN=0,rainN=null;
const deco=k=>buf[k]||(buf[k]=new Promise((r,j)=>{const p=ac.decodeAudioData(raw(SND[k]).buffer,r,j);p&&p.catch&&p.catch(j)}));
function audio(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{ac=new C}catch(e){return}gM=ac.createGain();gS=ac.createGain();muf=ac.createBiquadFilter();muf.type="lowpass";muf.frequency.value=20000;const c=ac.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=4;gM.connect(muf);muf.connect(c);gS.connect(c);c.connect(ac.destination);vol();music(wantM);deco("sfx").then(b=>buf.S=b).catch(()=>{});["da","db","dc"].forEach(k=>deco(k).catch(()=>{}))}
 if(ac.state!=="running"&&!document.hidden&&state!=="pause")ac.resume().catch(()=>{})}
function vol(){if(ac){gM.gain.value=save.v*.62;gS.gain.value=save.v*.85}$("snd").textContent=save.v?"소리 켬":"소리 끔"}
const loopSrc=(b,L,g)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=.05+L;s.connect(g);return s};
function music(k){wantM=k;if(!ac||(cur&&cur.k===k))return;const t=ac.currentTime;if(cur){const o=cur;o.off=1;o.g.forEach(g=>g.gain.setTargetAtTime(0,t,k?.18:.35));o.s.forEach(s=>{try{s.stop(t+2)}catch(e){}});cur=null}if(!k)return;
 const ks=k==="pno"?["pno"]:["a","b","c"].map(q=>k+q),me=cur={k,g:ks.map(()=>{const g=ac.createGain();g.gain.value=0;g.connect(gM);return g}),s:[],t0:null};
 return Promise.all(ks.map(deco)).then(b=>{if(cur!==me||me.off)return;const w=ac.currentTime+.06;me.s=b.map((q,i)=>{const s=loopSrc(q,LOOPS[k==="pno"?"p":k],me.g[i]);s.start(w,.05);return s});me.t0=w;if(k==="pno")me.g[0].gain.setTargetAtTime(.95,w,.4);else tiers(tierN,.05)}).catch(()=>{if(cur===me)cur=null})}
function tiers(n,k=.5){tierN=n;if(!ac||!cur||cur.k==="pno")return;const v=[[1,0,0],[1,.8,0],[1,1,.75],[1,1,1],[.55,.25,0]][n];cur.g.forEach((g,i)=>g.gain.setTargetAtTime(v[i],ac.currentTime,k))}
const lastS={};function snd(k,v=1,rate=1,d=0){if(!ac||!buf.S||!buf.S.duration||!save.v)return;const m=SFX[k],t=ac.currentTime;if(!m||t-(lastS[k]||0)<.025&&!d)return;lastS[k]=t;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf.S;s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(gS);s.start(t+d,m[0],m[1]);return s}
function rain(on){if(!ac)return;if(on&&!rainN){const me=rainN={g:ac.createGain()};me.g.gain.value=0;me.g.connect(gS);deco("rain").then(b=>{if(rainN!==me)return;me.s=loopSrc(b,5.5,me.g);me.s.start(0,.05);me.g.gain.setTargetAtTime(.16,ac.currentTime,.8)}).catch(()=>{})}if(!on&&rainN){const o=rainN;rainN=null;o.g.gain.setTargetAtTime(0,ac.currentTime,.3);o.s&&o.s.stop(ac.currentTime+1.5)}}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},PENTA=[0,2,4,7,9,12,14,16,19,21,24],st2=n=>Math.pow(2,n/12);
/* ================= 등장인물 ================= */
let hero,kids=[],book,fing=[],noteP;const faceM={};
function heroFace(k){hero.fc=k;for(const q of["calm","smile","grit","shout"])faceM[q].visible=q===k&&hero.vis}
function buildCast(){J=HEAD.rig.J;PAR=HEAD.rig.PAR;BL=HEAD.rig.B;BL.forEach((n,i)=>idx[n]=i);
 hero=new Char(["A","B"],{sc:.96,eye:1.39});for(const k of["eyes","brow","calm","smile","grit","shout"]){const q=new T.Mesh(geoSkin("f_"+k),hero.mM);q.frustumCulled=false;S.add(q);faceM[k]=q}hero.uFace.value.z=99;
 kids=["K1","K2","K3","K4","K5"].map((k,i)=>{const c=new Char([k],{sc:[.86,.88,.84,.85,.87][i],eye:1.372});c.id=i;c.mouth=3;c.show(false);c.tm=i*7.3;return c});
 book=prop("book",0);noteP=prop("note",0);noteP.visible=false;for(let i=0;i<2;i++){const f=prop("finger",0);f.visible=false;const p=new T.Mesh(cyl(),PM(0,{t:{value:new T.Vector4(1,1,1,0)}}));p.frustumCulled=false;p.visible=false;S.add(p);fing.push({f,p})}
 iH=new Inst("heart",78);iB=new Inst("bolt",16);iP=new Inst("plane",10,0)}
function cyl(){const v=[],n=[],c=[],f=[],N=10;for(let j=0;j<2;j++)for(let i=0;i<N;i++){const a=i/N*TAU;v.push(Math.cos(a)*.017*8000,Math.sin(a)*.017*8000,j*8000);n.push(Math.cos(a)*127,Math.sin(a)*127,0,60);c.push(248,246,240,255)}for(let i=0;i<N;i++){const a=i,b=(i+1)%N;f.push(a,b,b+N,a,b+N,a+N)}const g=new T.BufferGeometry;g.setAttribute("position",new T.BufferAttribute(new Float32Array(v),3));g.setAttribute("nrm",new T.BufferAttribute(new Int8Array(n),4,true));g.setAttribute("col",new T.BufferAttribute(new Uint8Array(c),4,true));g.setIndex(f);return g}
function heroShow(v){hero.show(v);faceM.eyes.visible=faceM.brow.visible=v;book.visible=!!(v&&hero.bk);heroFace(hero.fc||"calm")}
/* ================= 표 던지기 계획: 박자(0.5초)에 맞춰 도착한다 ================= */
const BT=.5,PLAY=64,HZ=.62,LIM=5;
const CFG=[{g:[4,3],b:.30,lead:2.5,dx:1.0,m:2,mix:{toss:1}},{g:[3.3,2.2],b:.28,lead:2.4,dx:1.3,m:2,mix:{toss:.62,plane:.38}},{g:[3,1.9],b:.26,lead:2.35,dx:1.4,m:1.5,mix:{toss:.32,plane:.12,duo:.30,twin:.26}},{g:[2.8,1.8],b:.28,lead:2.35,dx:1.45,m:1.5,mix:{toss:.34,duo:.12,pole:.24,twin:.12,near:.18}},{g:[2.5,1.4],b:.24,lead:2.3,dx:1.5,m:1.5,mix:{toss:.20,plane:.15,duo:.15,pole:.09,fake:.14,twin:.13,near:.14}}];
function planner(c,easy){const C=CFG[c],o={T:12,px:0,n:0,last:""};const X=(lo,hi)=>{for(let i=0;i<40;i++){const x=rr(-.80,.80),d=Math.abs(x-o.px);if(d>=lo&&d<=hi)return x}return cl(-o.px,-.8,.8)};
 const V=(T_,k,ty,x,y,lead)=>({T:T_*BT,k,ty,x,y:y||rr(.95,1.78),lead:lead||C.lead});
 return function next(pz){const g=mix(C.g[0],C.g[1],pz)*(easy?1.2:1),out=[];let t=o.T;const n=o.n++;
  let ty="toss";if(n>1){let r=rnd(),k;const M=C.mix;for(k in M){r-=M[k];if(r<=0)break}ty=k}
  if(n===(c?1:99))ty=["toss","plane","duo","pole","toss"][c];if(n===3&&c===4)ty="fake";if(n===3&&c===2)ty="twin";if(ty===o.last&&(ty==="pole"||ty==="duo"||ty==="fake"))ty="toss";
  if(ty==="toss"&&n>1&&(rnd()<C.b||c===0&&n===3)&&o.last!=="bolt"){const at_=rnd()<.6;out.push(V(t,"b","toss",at_?cl(o.px+rr(-.12,.12),-.75,.75):X(.35,1.3)));if(at_)o.px=o.px>0?o.px-.62:o.px+.62;o.last="bolt";o.T+=Math.max(C.m,Math.round(g*2-1)/2);return out}
  if(ty==="duo"){const s=rnd()<.5?-1:1,a=s*rr(.42,.75),b=-s*rr(.2,.7),q=c===4&&pz>.5?1.5:pz>.5?2:2.5;out.push(V(t,"h","toss",a),V(t+q,"h","toss",b));o.px=b;o.T+=q+Math.round(g+1);o.last=ty;return out}
  if(ty==="twin"){const m=cl(X(.35,C.dx),-.54,.54),w=.24;out.push(V(t,"h","toss",m-w,rr(1.05,1.65)),V(t,"h","toss",m+w,rr(1.05,1.65)));out[0].tw=out[1];out[0].tm=out[1].tm=m;o.px=m;o.T+=Math.round(g+1);o.last=ty;return out}
  if(ty==="near"){const x=X(.35,C.dx),d=x>0?-1:1,y=rr(1.0,1.7);out.push(V(t,"h","toss",x,y),V(t,"b","toss",x+d*.44,y>1.35?y-.25:y+.25));o.px=x-d*.12;o.T+=Math.round(g+1);o.last=ty;return out}
  if(ty==="pole"){const x=X(.3,1.2);out.push(V(t,"h","pole",x,rr(1.15,1.4),2.6));if(c===4||pz>.4)out.push(V(t+1,"b","toss",x>0?x-.95:x+.95));o.px=x;o.T+=Math.round(g+2.5);o.last=ty;return out}
  const x=X(n<3?.2:.3+.25*pz*(c?1:0),C.dx);if(ty==="plane")out.push(V(t,"h","plane",x,rr(1.1,1.7),C.lead+.55));else if(ty==="fake")out.push(V(t,"h","fake",x,0,C.lead+.35));else out.push(V(t,"h","toss",x));
  o.px=x;o.last=ty;o.T+=Math.max(C.m,Math.round(g*2+(rnd()<.3?-1:0))/2);return out}}
/* ================= 한 판 ================= */
let G={x:0,live:[],kids:[]},state="load",ci=0,mode=0;
const SLOT=[[-.60,2.92],[.60,2.92],[.84,1.85],[-.84,1.85]];
function clearRun(){pile.length=parts.length=floats.length=0;for(const f of fing)f.f.visible=f.p.visible=false;kids.forEach(k=>{k.show(false);k.job=null});noteP.visible=false;bd.ta=bd.a=0;bd.x=0;G={x:0,tx:0,live:[],kids:[],t:0};$("spin").hidden=true}
function enter(slot,k,side,quick){k.show(true);k.slot=slot;k.job={s:quick?"idle":"in",t:0};const s=SLOT[slot];k.x=quick?s[0]:s[0]+(side||Math.sign(s[0])||(Math.random()<.5?-1:1))*1.5;k.z=s[1]+(quick?0:.25);k.ry=quick?180:(k.x>s[0]?-90:90);k.k=quick?1e3:12;k.mouth=4;G.kids[slot]=k}
async function startRun(c,endless){
 clearRun();ci=c;mode=endless?1:0;const C=CHAP[c];seed=endless?(Date.now()&0xfffffff):3100+c*17+(save.fail>1?5:0);const easy=!endless&&save.fail>1;
 G={c,endless,easy,t:-1.6,x:0,tx:0,v:0,hz:HZ,egen:0,teto:0,block:0,combo:0,mx:0,ga:0,spin:0,live:[],kids:[],next:planner(c,easy),q:[],stop:0,shake:0,flash:0,ph:0,hit:0,joy:0,arm:{R:0,L:0},tR:new T.Vector3,tL:new T.Vector3,jump:0,duck:0,ro:0,sync:null,reach:(endless?.42:[.46,.44,.43,.42,.41][c])+(easy?.08:0),over:0,sw:16,b0:-1};
 bd.mode="vote";bd.teto=bd.egen=0;bd.dirty=1;hero.wear(c>2||endless?"B":"A");hero.bk=1;heroShow(true);heroFace("calm");hero.x=0;hero.k=1e3;hero.ry=0;
 const o=[0,1,2,3,4].sort(()=>rnd()-.5);G.bench=o.slice(3);o.slice(0,3).forEach((k,i)=>{if(i<2||c>0||endless)enter(i===2&&rnd()<.5?3:i,kids[k],0,1)});if(c===0&&!endless)G.bench.push(o[2]);
 state="run";ui("hud");hearts();$("name").textContent=endless?"끝없는 쉬는 시간":C.name;$("tip").hidden=!(c===0&&!endless);$("mid").hidden=true;$("bar").style.transform="scaleX(0)";$("dist").hidden=!endless;$("prog").hidden=!!endless;tierN=0;music(null);music(C.song);tiers(c>2||endless?1:0,.05);rain(LOOK[C.lk].rain)}
function hearts(p){const e=$("hearts").children;for(let i=0;i<LIM;i++)e[i].setAttribute("class",i<G.egen?(p&&i===G.egen-1?"on up":"on"):"")}
let toT=0;function toast(s,c){const e=$("toast");e.textContent=s;e.className="";void e.offsetWidth;e.className="on"+(c?" "+c:"");toT=1.1}
/* 던질 학생 고르기 */
function thrower(o){let b=null,bs=-1e9;for(const k of G.kids){if(!k||!k.job||k.job.s!=="idle"&&k.job.s!=="react"||k.busy>o.T-o.lead)continue;const s=-Math.abs(k.x-o.x)*(o.ty==="pole"?3:.4)+Math.random()*.8-(k.last||0)*.02;if(s>bs){bs=s;b=k}}return b}
const FL={toss:1.25,plane:2.0,pole:1.5,fake:1.7};
function startVote(o){if(o.tw&&!save.tw&&!G.twT){G.twT=o;$("mid").hidden=false}const k=thrower(o);if(!k){o.wait=(o.wait||0)+1;o.k0=G.kids.find(q=>q&&q.vis);if(!o.k0)return;o.kid=o.k0}else o.kid=k;const K=o.kid;K.busy=o.T+(o.ty==="pole"?1.6:.1);K.last=(K.last||0)+1;if(k){K.job={s:o.ty==="pole"?"pole":"wind",t:0,d:o.lead-FL[o.ty],o}}o.fl=FL[o.ty];o.s="wind";o.sh=o.ty==="fake"?"b":o.k;o.p=new T.Vector3;o.q=new T.Quaternion;o.wob=(o.x>K.x?1:-1)*rr(.26,.42);G.live.push(o);o.spin=fr(-1,1)}
function addBlock(o,x){G.block++;G.combo++;G.mx=Math.max(G.mx,G.combo);G.joy=.5;charge(1);const n=PENTA[Math.min(10,G.combo-1)];snd("bap",.9,fr(.94,1.08));snd("mar",.8,st2(n));buzz(16);G.stop=.045;G.shake=Math.max(G.shake,.10);
 burst(x,o.y,HZ+.15,12,RED,3.2,.15,.55,3,0);part({x,y:o.y,z:HZ+.2,w:.5,k:2,gr:2.2,c:WHT,l:.26,a:.8});part({x,y:o.y,z:HZ+.2,w:.9,k:4,gr:1,c:GLD,l:.2,a:.9});if(G.combo>=3)floats.push({s:G.combo%5?""+G.combo:G.combo+"연속",x:G.x,y:2.12,z:HZ+.1,t:0,h:G.combo%5?.17:.24,c:G.combo%5?WHT:GLD});if(G.combo===10||G.combo===20||G.combo===30)toast(SAY.combo(G.combo),"g")}
function charge(n){if(G.spin>0)return;const a=G.ga;G.ga=Math.min(10,G.ga+n);if(a<10&&G.ga>=10){snd("ready",.8);$("spin").classList.add("ok")}$("spin").style.setProperty("--g",G.ga/10)}
function toBoard(o){const x=cl(o.px2,-.97,.97),y=cl(o.p.y,.9,1.95);if(o.k==="h"){G.egen++;G.combo=0;bd.egen=G.egen;ripple(x,y,1);snd("bad",.9);buzz(60);G.shake=.28;G.hit=1;hearts(1);toast(SAY.miss[Math.min(4,G.egen-1)],"r");burst(x,y,.12,14,RED,2.4,.14,.6,3,0);if(o.kid)o.kid.cheer=1;if(G.egen>=LIM&&!G.over)lose()}
 else{G.teto++;bd.teto=G.teto;ripple(x,y,0);snd("good",.7);charge(1);burst(x,y,.12,9,BLU,2,.13,.45,0)}bd.dirty=1}
function doSpin(){if(state!=="run"||G.ga<10||G.over)return;G.ga=0;G.spin=4.6;bd.ta+=Math.PI;$("spin").classList.remove("ok");$("spin").style.setProperty("--g",0);snd("spin",1);toast(SAY.spin,"g");heroFace("shout");G.push=.8;buzz([20,30,40])}
function stepVote(o,dt,t){
 const u=(t-(o.T-o.fl))/o.fl,K=o.kid,p=o.p;
 if(o.ty==="pole")return stepPole(o,dt,t,u);
 if(o.s==="wind"){if(u<0){K.hand("R",p);p.y+=.09;o.q.setFromEuler(eu.set(0,K.ry*D+Math.PI,o.spin*.3));}else{o.s="fly";o.p0=p.clone();snd(o.ty==="plane"?"plane":"toss",.7,fr(.9,1.15));if(K.job&&K.job.o===o)K.job={s:"throw",t:0}}}
 if(o.s==="fly"){const w=Math.min(u,1),a=o.p0,arc=o.ty==="plane"?.25:.62;let x=mix(a.x,o.x,w),y=mix(a.y,o.y,w)+Math.sin(w*Math.PI)*arc*(1-.25*w),z=mix(a.z,HZ,w);
  if(o.ty==="plane"){x+=Math.sin(w*TAU*1.15)*o.wob*(1-w)*1.5;y+=Math.sin(w*9)*.05*(1-w)}
  if(u>1){const e=u-1;x+=(o.x-a.x)*e*.35;z=mix(HZ,.06,cl(e*o.fl/.17));y=o.y-e*.3}
  if(o.ty==="plane"){v5.set(x-p.x,y-p.y,z-p.z);if(v5.lengthSq()>1e-7){qA.setFromUnitVectors(Z_,v5.normalize());o.q.slerp(qA,.35)}if(Math.random()<.5)part({x:p.x,y:p.y,z:p.z,w:.05,c:[1,.75,.8],l:.5,a:.6,add:0})}
  else{o.rt=(o.rt||0)+dt*(o.ty==="fake"?5:3.4)*(o.spin>0?1:-1);o.q.setFromEuler(eu.set(Math.sin(o.rt)*.35,o.rt,Math.sin(o.rt*.7)*.25));if(Math.random()<.6)part({x:p.x+fr(-.06,.06),y:p.y+fr(-.06,.06),z:p.z,w:.10,gr:-.8,c:o.sh==="h"?RED:BLU,l:.35,a:.5})}
  p.set(x,y,z);o.px2=x;
  if(o.ty==="fake"&&o.sh==="b"&&w>.27){o.sh="h";o.fx=1;snd("boing",.8);burst(x,y,z,16,WHT,2,.16,.4,4);if(!G.fkT){G.fkT=1;toast(SAY.fake)}}
  if(u>=1&&!o.jd){const d=Math.abs(G.x-o.x),r=o.k==="b"?.22:o.tm!==undefined&&Math.abs(G.x-o.tm)<.34?9:G.reach,late=(u-1)*o.fl;if(d<r&&G.hitOK){o.jd=1;if(o.k==="h"){addBlock(o,x);if(d>G.reach-.07&&G.combo<3)toast(SAY.close,"g");dropHeart(x,o.y,HZ+.22,(x-G.x)*2.2+fr(-.7,.7),fr(1.6,2.8),fr(1.6,3.6));if(o.ty==="plane")burst(x,o.y,HZ+.2,8,[1,.8,.85],2,.1,.5,1,0)}else{G.combo=0;snd("boing",.7,.8);toast(SAY.wrongB,"b");dropHeart(x,o.y,HZ+.22,(x-G.x)*2+fr(-.5,.5),fr(1.4,2.4),fr(1.4,2.6),"b");G.hit=.6}if(o.kid&&o.k==="h")o.kid.sulk=1;return 1}if(late>.09)o.jd=2}
  if(u>=1&&z<=.075){if(bdBack()){snd("bap",.6,1.3);if(o.k==="h"){G.block++;G.combo++;dropHeart(x,y,.3,fr(-1,1),fr(1.2,2.2),fr(2,3.6))}else dropHeart(x,y,.3,fr(-1,1),fr(1,2),fr(1.5,2.6),"b");part({x,y,z:.2,w:.5,k:2,gr:2,c:WHT,l:.25,a:.8});return 1}toBoard(o);return 1}}
 const s=o.fx?1+.6*Math.max(0,o.fx-=dt*4):1,sc=(o.s==="wind"?sm(cl((t-(o.T-o.lead))*4)):1)*s;
 if(o.ty==="plane")iP.put(p.x,p.y,p.z,sc,o.q,[1,1,1,.25]);else(o.sh==="h"?iH:iB).put(p.x,p.y,p.z,sc*(o.sh==="h"?1:1.05),o.q,[1,1,1,.25]);
 qAdd.put([p.x,p.y,p.z-.05,0],[.62*sc,.62*sc,0,0],o.sh==="h"?[1,.28,.38,.30]:[.25,.5,1,.34]);qDec.put([p.x,.005,p.z,0],[.36,.26,0,0],[.05,.03,.06,.22]);ring(o,u,t)}
const bdBack=()=>{const a=((bd.a%TAU)+TAU)%TAU;return a>.7&&a<TAU-.7||G.spin>0};
function ring(o,u,t,hold=0){const k=cl((t-(o.T-o.lead))*3.5);if(o.jd||G.spin>.4)return;const h=o.sh==="h",c=h?[1,.24,.36]:[.18,.50,1],near=cl(1-(o.T-t)/o.lead),s=.50+(o.ty==="pole"?.10:0);qRing.put([o.x,o.y,HZ+.04,hold],[s,s,h?0:1,cl((o.T-t)/o.lead)],[...c,k*(.62+.38*near)*(h&&Math.abs(G.x-o.x)<G.reach-.08?.42:1)]);qDec.put([o.x,.008,HZ+.02,0],[.5+.25*(1-near),.24+.12*(1-near),1,0],[...c,k*.75])}
/* 긴 손가락 */
function stepPole(o,dt,t,u){const K=o.kid;if(o.f===undefined){o.f=fing[0].f.visible?1:0;const F=fing[o.f];F.f.visible=F.p.visible=true;o.hold=0;o.zz=2.45}
 const F=fing[o.f],d=Math.abs(G.x-o.x),end=()=>{F.f.visible=F.p.visible=false;return 1};K.hand("L",v5);const base=v5.clone();
 if(o.s==="wind"&&u>=0){o.s="fly";snd("toss",.6,.7)}
 let z=o.zz;if(o.s==="wind")z=mix(2.55,2.45,cl((t-(o.T-o.lead))*2));else if(o.s==="fly"){z=mix(2.45,HZ+.30,sm(u));if(u>=1){if(d<G.reach+.02){o.s="hold";if(!G.hdT){G.hdT=1;toast(SAY.hold)}}else o.s="go"}}
 else if(o.s==="hold"){z=HZ+.30+Math.sin(t*34)*.008;o.hold+=dt;if(Math.random()<.25)part({x:o.x+fr(-.1,.1),y:o.y+fr(-.1,.1),z:HZ+.3,w:.1,k:4,c:GLD,l:.25});if(d>G.reach+.10)o.s="go";else if(o.hold>.85){o.s="back";o.jd=1;addBlock(o,o.x);snd("boing",.9);K.sulk=1;dropHeart(o.x,o.y,HZ+.4,fr(-.6,.6),2.2,fr(1.5,2.6))}}
 else if(o.s==="go"){z=damp(o.zz,.02,9,dt);if(d<G.reach&&z>HZ+.24){o.s="hold"}else if(z<.24){if(bdBack()){o.s="back";o.jd=1;addBlock(o,o.x)}else{o.px2=o.x;o.p.set(o.x,o.y,.1);toBoard(o);o.s="back";o.jd=1}}}
 else if(o.s==="back"){z=o.zz+dt*3.4;if(z>2.5)return end()}
 o.zz=z;const k=sm(cl((t-(o.T-o.lead))*3)),w=sm(cl((2.7-z)/1.2)),x=mix(base.x,o.x,w),y=mix(base.y+.12,o.y,w)+Math.sin(w*Math.PI)*.10;F.f.position.set(x,y,z);v4.set(x-base.x,y-base.y,z-base.z-.12);const L=v4.length();qA.setFromUnitVectors(Z_,v4.normalize());F.f.quaternion.copy(qA);qB.setFromAxisAngle(Y_,0);F.f.scale.set(1.25*k,1.25*k,1.25*k*(o.s==="hold"?.90+.03*Math.sin(t*40):1));F.p.position.copy(base);F.p.quaternion.copy(qA);F.p.scale.set(1,1,Math.max(.01,L-.12));
 o.p.set(x,y,z-.28);qDec.put([x,.005,z,0],[.4,.3,0,0],[.05,.03,.06,.22]);if(o.s!=="back")ring(o,u,t,cl(o.hold/.85))}
/* ================= 학생 움직임 ================= */
function stepKid(k,dt){if(!k.vis)return;k.tm+=dt;const j=k.job;let p,ry=180,m=4,kk=12;
 if(!j){p=pose(k.po||"idle",k.tm);ry=k.r0===undefined?180:k.r0;m=k.mo||4;kk=8;if(k.go){k.x=damp(k.x,k.go[0],1.6,dt);k.z=damp(k.z,k.go[1],1.6,dt)}}
 else{j.t+=dt;const s=SLOT[k.slot]||[0,3];
  if(j.s==="in"){const d=s[0]-k.x;k.x+=Math.sign(d)*Math.min(Math.abs(d),1.7*dt);k.z=damp(k.z,s[1],3,dt);k.ph+=dt*1.9;p=pose("walk",k.ph);ry=d>0?90:-90;if(Math.abs(d)<.02){j.s="idle";j.t=0}}
  else if(j.s==="out"){const e=j.side*1.75,d=e-k.x;k.x+=Math.sign(d)*Math.min(Math.abs(d),1.8*dt);k.ph+=dt*2;p=pose("walk",k.ph);ry=d>0?90:-90;if(Math.abs(d)<.02){k.show(false);k.job=null;return}}
  else if(j.s==="wind"){p=pose("wind",k.tm,j.t/Math.max(.35,j.d*.8));m=5;kk=16;ry=180+cl((j.o.x-k.x)*-14,-16,16)}
  else if(j.s==="throw"){p=pose("throw",k.tm,j.t/.13);m=5;kk=26;if(j.t>.42){j.s="idle";j.t=0}}
  else if(j.s==="pole"){p=pose("pole",k.tm);m=6;kk=14;if(j.o.s==="back"&&j.o.zz>2.3||!G.live.includes(j.o)){j.s="idle";j.t=0}}
  else if(j.s==="react"){p=pose(j.r,k.tm);m=j.r==="aww"?6:5;ry=180+(k.x<0?-1:1)*(j.r==="aww"?62:108)*sm(j.t*4)*sm((j.d-j.t)*4);kk=14;if(j.t>j.d){j.s="idle";j.t=0}}
  else{p=pose("idle",k.tm+k.id);m=4;ry=180+Math.sin(k.tm*.9+k.id)*10;if(k.cheer){k.cheer=0;k.job={s:"react",r:Math.random()<.5?"yay":"laugh",t:0,d:1.25}}else if(k.sulk){k.sulk=0;if(Math.random()<.5)k.job={s:"react",r:"aww",t:0,d:.8}}}}
 k.ry=damp(k.ry,ry,k.k>99?1e3:10,dt);k.set(k.mix(p,k.k>99?1e3:kk,dt),k.x,k.y||0,k.z,k.ry);k.k=12;k.eyes(dt);k.uFace.value.z=k.fm0||m;k.uFace.value.y=damp(k.uFace.value.y,m===6?.03:m===5?.02:0,10,dt);k.done();qDec.put([k.x,.004,k.z,0],[.62,.46,0,0],[.04,.03,.06,.38])}
/* ================= 진행 ================= */
function stepRun(dt){
 const g=G;let t;if(cur&&cur.t0&&ac&&ac.state==="running"&&!TT.man){const a=ac.currentTime-cur.t0;if(g.sync===null||Math.abs(g.sync+a-g.t)>.35)g.sync=g.t<0&&g.sync===null?0:g.t-a;if(g.sync!==0&&g.t<0)g.sync=0;if(g.sync===0&&g.t<a-.05&&g.t<0)g.t=a;g.t+=dt;g.t+=cl(g.sync+a-g.t,-.05,.05)*.12}else g.t+=dt;t=g.t;
 const pz=g.endless?cl(t/150):cl(t/PLAY);
 /* 주인공 좌우 */
 const ox=g.x;g.x=damp(g.x,g.tx,20,dt);g.v=damp(g.v,(g.x-ox)/Math.max(dt,.001),16,dt);g.hitOK=1;
 while(!g.over&&(g.q.length<3)&&(g.endless||!g.fin)){const l=g.next(pz);for(const o of l){if(!g.endless&&o.T>PLAY-1.2){g.fin=1;continue}g.q.push(o)}if(g.fin&&!g.endless)break}
 g.q.sort((a,b)=>a.T-a.lead-(b.T-b.lead));while(g.q.length&&t>=g.q[0].T-g.q[0].lead)startVote(g.q.shift());
 for(let i=g.live.length;i--;)if(stepVote(g.live[i],dt,t)){const o=g.live[i];g.live.splice(g.live.indexOf(o),1)}
 if(g.twT&&g.twT!==1&&t>g.twT.T+.15){if(g.twT.jd===1&&g.twT.tw.jd===1){save.tw=1;store();g.twT=1}else g.twT=null;$("mid").hidden=true}
 if(g.spin>0){g.spin-=dt;if(g.spin<=0){bd.ta+=Math.PI;snd("spin",.8,1.1);heroFace("calm")}}if(g.push>0)g.push-=dt;
 g.hz=damp(g.hz,Math.abs(bd.a-bd.ta)>.25?1.22:HZ,12,dt);
 /* 학생 교대 */
 if(t>g.sw&&!g.over){g.sw+=g.c>2?10:14;const s=g.kids.findIndex(k=>k&&k.job&&k.job.s==="idle"&&!(k.busy>t)&&!g.live.some(o=>o.kid===k));if(g.c===0&&!g.endless&&!g.kids[2]&&!g.kids[3]&&g.bench.length>2)enter(2,kids[g.bench.pop()]);else if(s>=0&&g.bench.length){const k=g.kids[s];k.job={s:"out",t:0,side:k.x<0?-1:k.x>0?1:Math.random()<.5?-1:1};g.bench.push(k.id);const n=kids[g.bench.shift()];if(!n.vis){g.kids[s]=null;enter(s>1?5-s:s,n);n.busy=t+1.4}else g.bench.push(n.id)}}
 /* 음악 층 */
 const tn=g.over?4:g.endless?Math.min(3,1+(t/32|0)):t>32?3:t>16?2:t>8||g.c>2?1:0;if(tn!==tierN)tiers(tn);
 if(!g.endless)$("bar").style.transform=`scaleX(${cl(t/PLAY)})`;else $("dist").textContent=g.block+"개";if(t>15&&!$("tip").hidden)$("tip").hidden=true;
 $("spin").hidden=g.over||g.t<4;
 if(ci===4&&!g.endless&&!g.dk&&t>1.2){g.dk=1;env.flick=1;light(4,1.3);snd("light",1);toast(SAY.dark)}
 if(!g.endless&&t>=PLAY&&!g.over){g.over=2;finish()}}
async function finish(){const c=ci,e=G.egen,st=1+(e<=2?1:0)+(e===0?1:0);save.st[c]=Math.max(save.st[c]||0,st);save.ch=Math.max(save.ch,Math.min(4,c+1));save.fail=0;store();G.st=st;music(null);snd("bell",.9);toast(SAY.bell,"g");heroFace("smile");G.won=1;kids.forEach(k=>{if(k.vis&&k.job)k.job={s:"react",r:"aww",t:0,d:1.8}});await sleep(1500);snd("win",.8);kids.forEach((k,i)=>{if(k.vis)k.job={s:"out",t:0,side:k.x<0?-1:1}});await sleep(1700);afterRun()}
function lose(){$("mid").hidden=true;G.over=1;G.lost=1;save.fail++;const g=G;if(g.endless){save.best=Math.max(save.best,g.block)}store();music(null);snd("lose",.8);snd("cheer",.5,1,.3);buzz(120);kids.forEach(k=>{if(k.vis&&k.job&&k.job.s!=="out")k.job={s:"react",r:"yay",t:0,d:4}});g.live.length=0;for(const f of fing)f.f.visible=f.p.visible=false;setTimeout(()=>{if(state!=="run"&&state!=="pause")return;state="over";ui(g.endless?"result":"lose");if(g.endless)result(0,g);else rain(0)},2300)}
/* 주인공 몸놀림 */
function stepHero(dt){const g=G;let p,x=g.x,y=0,k=16;
 if(g.won){p=pose("win",tm);k=8}else if(g.lost){p=pose("fail",tm);k=5}
 else{p=pose(g.push>0?"push":"guard",tm);const sp=cl(Math.abs(g.v)/1.6);g.ph+=dt*(1.4+sp*2.2);if(sp>.08){const c=Math.sin(g.ph*TAU),d=Math.sign(g.v);p.oR+=sp*10*Math.max(0,c*-d)-sp*8*Math.max(0,c*d);p.oL+=sp*10*Math.max(0,c*d)-sp*8*Math.max(0,c*-d);p.kR+=16*sp*Math.max(0,c);p.kL+=16*sp*Math.max(0,-c);p.y+=Math.abs(c)*.03*sp;const s=Math.floor(g.ph*2);if(s!==g.b0){g.b0=s;snd("step",.12+.12*sp,fr(.9,1.15))}}
  p.roll+=cl(-g.v*9,-20,20);p.hipT+=cl(g.v*7,-16,16);p.hy+=cl(g.v*10,-22,22);
  /* 가장 급한 하트를 향해 팔과 몸을 뻗는다 */
  let near=null,nt=9,two=null;for(const o of g.live){if(o.k!=="h"||o.jd)continue;const e=o.T-g.t;if(e<nt&&e<.62&&Math.abs(o.x-g.x)<.75){near=o;nt=e}}if(near)for(const o of g.live)if(o!==near&&o.k==="h"&&!o.jd&&Math.abs(o.T-near.T)<.12&&Math.abs(o.x-g.x)<.6&&(o.x-g.x)*(near.x-g.x)<0)two=o;
  const hx=o=>{const d=o.x-g.x,ok=o.tm!==undefined&&Math.abs(g.x-o.tm)<.34||Math.abs(d)<g.reach;return ok?o.x:g.x+Math.sign(d)*Math.min(Math.abs(d),.26)};let jy=0,wR=0,wL=0;if(near){const o=near,s=o.x-g.x,w=sm(1-cl((nt-.05)/.5)),side=s>.02?"L":"R";const tz=o.ty==="pole"?g.hz+.24:g.hz+.17,tg=side==="L"?g.tL:g.tR;tg.set(hx(o),o.y,tz);if(side==="L")wL=w;else wR=w;if(o.ty==="pole"){(side==="L"?g.tR:g.tL).set(o.x+(side==="L"?-.05:.05),o.y-.09,tz);wL=wR=w}if(two){(side==="L"?g.tR:g.tL).set(hx(two),two.y,tz);wL=wR=w}jy=(o.y>1.5?(o.y-1.5)*1.05+.03:0)*w;if(o.y<1.1)p.y-=.10*w;if(!two){p.roll-=cl(s*48,-26,26)*w;p.hy+=cl(s*70,-34,34)*w}p.hx-=cl((o.y-1.25)*50,-14,22)*w;if(hero.fc!=="grit"&&w>.3&&g.spin<=0)heroFace("grit")}
  else if(g.joy>0){g.joy-=dt;if(hero.fc!=="smile"&&g.spin<=0&&g.joy<.42)heroFace("smile")}else if(hero.fc!=="calm"&&g.spin<=0&&!g.hit)heroFace("calm");
  g.arm.L=damp(g.arm.L,wL,wL>g.arm.L?26:9,dt);g.arm.R=damp(g.arm.R,wR,wR>g.arm.R?26:9,dt);g.jump=damp(g.jump,jy,jy>g.jump?20:9,dt);y=g.jump;if(y>.02){p.kR+=y*60;p.kL+=y*90}
  if(g.hit>0){g.hit=Math.max(0,g.hit-dt*1.9);const q=pose("oops",0,1-g.hit);for(const a in p)p[a]=mix(p[a],q[a],Math.min(1,g.hit*1.6));if(hero.fc!=="shout"&&g.hit>.3)heroFace("shout")}}
 if(hero.k>99){k=1e3;hero.k=0}hero.x=x;hero.z=g.hz;hero.set(hero.mix(p,k,dt),x,y,g.hz,0);if(!g.won&&!g.lost){hero.ik("R",g.tR,g.arm.R);hero.ik("L",g.tL,g.arm.L)}hero.eyes(dt);heroEnd(dt)}
function heroEnd(dt){hero.uFace.value.y=damp(hero.uFace.value.y,hero.fc==="grit"||hero.fc==="shout"?-.02:hero.fc==="smile"?.036:.028,10,dt);hero.done();qDec.put([hero.x,.004,hero.z,0],[.74,.50,0,0],[.04,.03,.06,.42*cl(1-(G.jump||0)*1.6)]);
 if(hero.bk){const h=hero.wm[idx.handR];mA.makeRotationFromEuler(eu.set(-.15,.25,.85));mA.setPosition(-.085,-.085,.045);book.matrixAutoUpdate=false;book.matrix.multiplyMatrices(h,mA)}}

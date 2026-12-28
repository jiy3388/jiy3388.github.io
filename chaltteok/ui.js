/* 화면 글자와 창 */
'use strict';
const $=i=>document.getElementById(i),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.textContent=h;return e;};
const fmt=d=>d<1?`${(d*100).toFixed(1)}cm`:d<100?`${d.toFixed(2)}m`:`${Math.floor(d)}m`;
const UI={
 show(id){for(const s of document.querySelectorAll('.scr'))s.hidden=s.id!==id;document.body.dataset.scr=id||'';},
 item(it,b){const d=DEF[it.k]||[it.k,'','life'];$('inm').textContent=d[0];$('iqp').textContent=d[1];$('ikd').textContent=KIND[d[2]];thumb($('ith'),it.k);const e=$('item');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');e.hidden=false;},
 size(D,g,t){$('dnow').textContent=fmt(D);$('ring').style.setProperty('--p',clamp(t));},
 toast(s,cls=''){const e=el('div','toast '+cls,s);$('toasts').append(e);while($('toasts').children.length>3)$('toasts').firstChild.remove();setTimeout(()=>e.remove(),2300);},
 big(s,cls=''){const e=$('big');e.textContent=s;e.className='';void e.offsetWidth;e.className='on '+cls;},
 /* 대사 */
 q:[],cb:null,
 talk(list,cb){this.q=[...list];this.cb=cb;this.next();},
 next(){clearInterval(this.ti);if(!this.q.length){$('talk').hidden=true;const c=this.cb;this.cb=null;c&&c();return;}const [w,s,act]=this.q.shift();$('talk').hidden=false;$('who').textContent=w==='g'?'껌딱지 대왕':'달토끼 토실이';$('talk').className=w==='g'?'king':'';portrait($('face'),w);const e=$('line');e.textContent='';let i=0;this.full=s;if(act&&Main.view&&Main.view.rab)Main.view.rab.play(act,2.4);this.speaker=w;this.ti=setInterval(()=>{i++;e.textContent=s.slice(0,i);if(i%2&&s[i-1]!==' ')Snd.play(w==='g'?'kingtalk':'talk',Math.random());if(i>=s.length)clearInterval(this.ti);},32);},
 tap(){if(!$('talk').hidden){if($('line').textContent.length<this.full.length){clearInterval(this.ti);$('line').textContent=this.full;}else this.next();return true;}return false;},
 say(s,act){const e=$('say');e.textContent=s;e.hidden=false;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');clearTimeout(this.st);this.st=setTimeout(()=>e.hidden=true,1800+s.length*70);if(act&&Main.view&&Main.view.rab)Main.view.rab.play(act,1.6);for(let i=0;i<4;i++)setTimeout(()=>Snd.play('talk',Math.random()),i*70);}
};
const TH={n:15,s:96};
function thumb(e,k){const i=TH.keys?TH.keys.indexOf(k):-1;if(i<0){e.style.backgroundImage='none';return;}e.style.backgroundImage=`url(${TH.url})`;e.style.backgroundSize=`${TH.n*100}% auto`;const r=Math.ceil(TH.keys.length/TH.n);e.style.backgroundPosition=`${(i%TH.n)/(TH.n-1)*100}% ${(i/TH.n|0)/(r-1)*100}%`;}
const portrait=(e,w)=>thumb(e,w==='g'?'@king':'@rabbit');

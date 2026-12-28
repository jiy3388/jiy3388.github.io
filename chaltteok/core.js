/* 공통 도구: 수학, 난수, 자료 풀기 */
'use strict';
const V3=THREE.Vector3,Q4=THREE.Quaternion,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* 시드 난수: 판을 다시 해도 물건 자리가 같다 */
class Rng{constructor(s=1){this.s=s>>>0||1;}n(){let t=this.s+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}
 r(a,b){return a+(b-a)*this.n();}i(n){return this.n()*n|0;}pick(a){return a[this.i(a.length)];}}
/* 평면 좌표(도면) → 세계 좌표: (x, y) → (x, 높이, -y) */
const mix2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],bil=(q,u,v)=>mix2(mix2(q[0],q[1],u),mix2(q[3],q[2],u),v);
const FH=3.41,floorY=f=>f*FH+.25;
/* DATA[이름] = base64(gzip) */
const DATA=window.DATA||(window.DATA={});
async function unzip(name){let u=DATA[name];if(typeof u==='string'){const b=atob(u);u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);}
 const s=new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip')));const a=await s.arrayBuffer();const n=new Uint32Array(a,0,1)[0];
 return {head:JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,n))),buf:a,base:4+n};}
const imgURL=(name,type='image/webp')=>typeof DATA[name]!=='string'?URL.createObjectURL(new Blob([DATA[name]],{type})):`data:${type};base64,`+DATA[name];
/* 데이터 스크립트를 필요할 때 불러오기(단일 파일판에는 이미 들어 있음) */
const loadScript=(name)=>DATA[name]?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=`data/${name}.js`;s.onload=()=>ok();s.onerror=()=>no(new Error('자료를 불러오지 못했습니다: '+name));document.head.append(s);});
const loadTex=async(name,o={})=>{await loadScript(name);return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const t=new THREE.Texture(i);t.flipY=false;Object.assign(t,o);t.needsUpdate=true;ok(t);};i.onerror=()=>no(new Error('그림 오류 '+name));i.src=imgURL(name);});};
/* 저장 */
const Save={k:'chaltteok.v1',d:{stars:{},best:{},yeot:{},seen:{},skin:'plain',opt:{q:'auto',snd:.8,mus:.6,cam:1,shake:1}},
 load(){try{const j=JSON.parse(localStorage.getItem(this.k)||'null');if(j){const o=this.d.opt;Object.assign(this.d,j);this.d.opt=Object.assign(o,j.opt);}}catch(e){}},
 save(){try{localStorage.setItem(this.k,JSON.stringify(this.d));}catch(e){}}};

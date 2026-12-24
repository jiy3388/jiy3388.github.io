// 로봇 세 수준: 반응 시간(초), 손 속도(칸/초), 오차, 번개 피하기
module.exports=async(p)=>{const t0=Date.now();const r=await p.evaluate(async()=>{const O=[];TT.R.render=()=>{};
const B={능숙:[.25,3.2,.05,1],보통:[.5,2.0,.10,.8],초보:[.85,1.25,.16,.45]};
for(const c of (window.CC||[0,1,2,3,4]))for(const b in B){const[rt,sp,er,av]=B[b];for(let q=0;q<(window.QQ||3);q++){TT.save.fail=0;await TT.startRun(c,false);const g=TT.G;if(q)g.next=TT.planner(c,0,q);let want=0,seen=new Map,end=0;
for(let i=0;i<60*66&&!g.over;i++){for(const o of g.live)if(!seen.has(o))seen.set(o,{t:g.t,e:(Math.random()-.5)*2*er,av:Math.random()<av,d:Math.random()<({능숙:.02,보통:.08,초보:.18})[b]?.9:0});
 let h=null,bt=9;const V=[];for(const o of g.live){const s=seen.get(o);if(o.jd||g.t-s.t<rt+s.d)continue;const e=o.s==='hold'?0:o.T-g.t;V.push([o,e,s]);if(o.sh==='h'&&e<bt){bt=e;h=o}}
 let x=want;if(V.length&&bt<9||V.some(v=>v[1]<.7)){let bs=-1e9,T=Math.min(bt,...V.filter(v=>v[0].sh==='b').map(v=>v[1]));const eb=h?seen.get(h).e:0;for(let q=-.86;q<=.861;q+=.02){let s=-Math.abs(q-g.tx)*.02;for(const[o,e,z]of V){if(e>T+.35)continue;const d=Math.abs(q-o.x),R=g.reach-.04;if(o.sh==='h')s+=d<R?3-Math.abs(d)*.3:0;else if(z.av)s-=d<R-.08?1.2:0}if(s>bs){bs=s;x=q}}x+=eb}
 want=x;g.tx+=Math.max(-sp/60,Math.min(sp/60,x-g.tx));if(g.ga>=10&&b!=='초보'&&g.live.length>1)TT.doSpin();TT.nr=1;TT.tick(1/60,16)}
O.push((c+1)+'장 '+b+' 막음 '+g.block+' 놓침 '+g.egen+' 테토 '+g.teto+' 연속 '+g.mx+(g.lost?' 실패 '+g.t.toFixed(0)+'초':''));g.over=1;g.won=1;}}
return O});console.log(r.join('\n'),((Date.now()-t0)/1000).toFixed(0)+'초')}

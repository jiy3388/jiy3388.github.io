let TT0;
// 결말
module.exports=async(p,shot)=>{let n=0;const S=async()=>{await p.waitForTimeout(200);await p.evaluate(()=>go(50));await shot('q'+(n++))};const tap=async(w=1100)=>{await p.waitForTimeout(w);await p.mouse.click(200,300)};
const has=async t=>{await p.waitForFunction(t=>document.getElementById('say').textContent.includes(t),t,{timeout:12000}).catch(()=>console.log('안 옴',t));await p.waitForTimeout(500);await p.mouse.click(200,300);await p.evaluate(()=>go(30))};
await p.evaluate(()=>{TT.startRun(4,false).then(()=>{TT.G.st=3;TT.ending()})});
await has('다 막았다');await S();await p.mouse.click(200,300);await p.waitForFunction(()=>!document.getElementById('letter').hidden);await S();
for(let i=0;i<5;i++)await tap(760);await has('표인 줄');await S();await p.mouse.click(200,300);await has('다음 날');await S();await p.mouse.click(200,300);
await p.waitForFunction(()=>TT.state==='open');await S();await p.evaluate(()=>{TT.G.tx=-1.1;go(60*4)});await S();await p.evaluate(()=>go(60*14));await p.waitForTimeout(1000);
await has('비켜섰다');await S();await p.mouse.click(200,300);await has('마지막 한');await p.mouse.click(200,300);await p.waitForFunction(()=>!document.getElementById('pick2').hidden);await S();
await p.click('#pE');await has('인정');await S();await p.mouse.click(200,300);await p.waitForTimeout(1000);await S();await p.waitForTimeout(700);await p.mouse.click(200,300);await p.waitForFunction(()=>TT.state==='scene'&&!TT.busy());await S();
TT0=await p.evaluate(()=>{TT.save.st=[3,2,1,2,3];TT.save.end=1;return TT.home()});await p.waitForTimeout(500);await S();await p.click('#box');await p.waitForTimeout(200);await shot('q'+(n++));await p.click('#nback');await p.click('#pick');await p.waitForTimeout(200);await shot('q'+(n++))}

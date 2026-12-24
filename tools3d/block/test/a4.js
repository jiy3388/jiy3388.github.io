// 프롤로그 5장 + 1장 끝 + 결과 + 실패
module.exports=async(p,shot)=>{let n=0;const S=async()=>{await p.waitForTimeout(250);await p.evaluate(()=>go(40));await shot('p'+(n++))};
const settle=async()=>{await p.waitForFunction(()=>document.getElementById('fade').style.opacity!=='1'&&document.getElementById('say').children.length,null,{timeout:9000}).catch(()=>console.log('안 옴'));await p.waitForTimeout(500);await p.evaluate(()=>go(20));await p.mouse.click(200,300)};
await p.evaluate(()=>{TT.prologue()});
for(let i=0;i<5;i++){await settle();await S();await p.waitForTimeout(150);await p.mouse.click(200,300);await p.waitForTimeout(100)}
await p.waitForFunction(()=>TT.state==='run'&&!TT.busy(),null,{timeout:9000});
await p.evaluate(()=>go(60*68,smart));await p.waitForTimeout(3600);await p.evaluate(()=>go(30));
await settle();await S();await p.waitForTimeout(100);await p.mouse.click(200,300);await p.waitForTimeout(500);await S();
console.log(await p.evaluate(()=>JSON.stringify([TT.state,TT.save])));
await p.evaluate(async()=>{await TT.startRun(0,false);go(60*50,()=>{TT.G.tx=TT.G.live[0]?(TT.G.live[0].x>0?-.86:.86):0})});await p.waitForTimeout(2600);await S();}

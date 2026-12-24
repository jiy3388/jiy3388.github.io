module.exports=async(p,shot)=>{await p.evaluate(()=>{for(const i of['home','hud','story'])document.getElementById(i).style.display='none';document.getElementById('fade').style.display='none';
TT.stage({shot:'wide',hero:[-.05,.62,2,'guard','grit'],kids:[]});go(40);
const H=[[-.50,1.74,1.0,1.25],[-.56,1.18,1.0,1.05],[.62,1.78,1.0,1.3],[.80,1.24,1.2,1.05],[.10,2.02,.5,.95]];TT.pile.length=0;
H.forEach(([x,y,z,s],i)=>{TT.dropHeart(x,y,z,0,0,0);const o=TT.pile[TT.pile.length-1];Object.assign(o,{x,y,z,s,rest:1,rt:1,t:1});o.q.set(.12*(i%2?1:-1),.25*(i%3-1),.22*(i%2?-1:1),1).normalize()});go(2);
const c=TT.cam;c.position.set(-.42,1.42,4.15);c.lookAt(-.40,1.36,.3);c.fov=31;c.updateProjectionMatrix();TT.R.render(TT.hero().g.parent,c);
const d=document.createElement('div');d.innerHTML='<div class="zg"></div><div class="zt">에겐<br>사절</div><div class="zu">빨간 하트를 막아라</div>';d.style.cssText='position:fixed;inset:0;z-index:99';document.body.append(d);
const s=document.createElement('style');s.textContent='.zg{position:absolute;inset:0;background:linear-gradient(to right,rgba(12,8,30,.86) 0,rgba(12,8,30,.62) 26%,transparent 52%)}.zt{position:absolute;left:62px;top:84px;font:400 176px/.98 BH;color:#fff;text-shadow:0 6px 0 #e8394d,0 12px 34px rgba(0,0,0,.5)}.zu{position:absolute;left:68px;top:470px;font:400 44px/1 BH;color:#ffd45e;text-shadow:0 3px 12px rgba(0,0,0,.6)}';document.head.append(s)});
await p.waitForTimeout(300);await shot('th')}

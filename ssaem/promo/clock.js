// 가상 시계: 화면을 한 장씩 정확히 찍기 위해 시간을 직접 넘긴다
(()=>{let v=0,id=1,raf=[],tm=[];const seen=new Map();self.__real=setTimeout.bind(self);performance.now=()=>v;self.requestAnimationFrame=f=>{raf.push(f);return id++};self.setTimeout=(f,ms=0)=>{tm.push([v+ms,f,id]);return id++};self.clearTimeout=i=>{tm=tm.filter(t=>t[2]!=i)};
self.__sync=()=>{for(const a of document.getAnimations()){if(!seen.has(a)){seen.set(a,v);a.pause()}try{a.currentTime=v-seen.get(a)}catch{}}};
self.__tick=()=>{v+=1000/30;const d=tm.filter(t=>t[0]<=v);tm=tm.filter(t=>t[0]>v);d.forEach(t=>t[1]());const r=raf;raf=[];r.forEach(f=>f(v));__sync()}})();

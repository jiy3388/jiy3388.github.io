window.bot=()=>{const g=TT.G;let b=0,bs=-1e9;for(let x=-2.5;x<=2.5;x+=.25){let s=-Math.abs(x-g.x)*.3;for(const o of g.live){const d=g.z-o.z;if(o.dead||d<-.3||d>15)continue;const w=1.6-d/15;if(o.k==='e'&&Math.abs(o.x-x)<.8)s+=1.2*w;if(o.k==='w'){const px=o.m.position.x;if(Math.abs(px-x)<o.hw+.35)s+=(g.P>=o.N?5:-40)*w}if(o.k==='g')s+=((o.s>0)===(x>0)&&Math.abs(x)>.4?14:-6)*w}if(s>bs){bs=s;b=x}}g.tx=b};
window.go=(n)=>{for(let i=0;i<n;i++){TT.nr=i<n-1;if(TT.state==='run')bot();TT.tick(1/60,16)}};
window.go2=()=>{TT.nr=1;if(TT.state==='run')bot();TT.tick(1/60,16)};

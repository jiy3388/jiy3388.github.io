// 빛 조각, 꽃잎, 숫자, 번개와 띠
'use strict';
const FX={max:1500,n:0,P:[],free:[]};
FX.init=sc=>{
  const C=128,c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');const at=(i,f)=>{x.save();x.beginPath();x.rect(i%8*C,(i>>3)*C,C,C);x.clip();x.translate(i%8*C+64,(i>>3)*C+64);f();x.restore()};
  const rg=(r,s)=>{const g=x.createRadialGradient(0,0,0,0,0,r);s.forEach(([a,b])=>g.addColorStop(a,`rgba(255,255,255,${b})`));x.fillStyle=g;x.fillRect(-64,-64,128,128)};x.fillStyle='#fff';
  at(0,()=>rg(62,[[0,1],[.15,.75],[.4,.25],[.7,.06],[1,0]]));
  at(1,()=>{rg(26,[[0,1],[1,0]]);x.fillStyle='#fff';for(let i=0;i<4;i++){x.rotate(Math.PI/2);x.beginPath();x.moveTo(-5,0);x.quadraticCurveTo(-2,-14,0,-60);x.quadraticCurveTo(2,-14,5,0);x.fill()}});
  at(2,()=>{x.beginPath();x.moveTo(0,46);x.bezierCurveTo(-46,10,-34,-40,-7,-46);x.lineTo(0,-34);x.lineTo(7,-46);x.bezierCurveTo(34,-40,46,10,0,46);x.fill()});
  at(4,()=>{for(let i=0;i<9;i++){const a=i*.7,r=i?26:0;x.save();x.translate(Math.cos(a)*r,Math.sin(a)*r);rg(32,[[0,.55],[.6,.28],[1,0]]);x.restore()}});
  at(5,()=>{x.beginPath();x.ellipse(-12,30,19,14,-.4,0,7);x.fill();x.fillRect(2,-46,7,76);x.beginPath();x.moveTo(9,-46);x.bezierCurveTo(14,-20,44,-22,30,12);x.bezierCurveTo(34,-10,18,-14,9,-18);x.fill()});
  at(6,()=>{const g=x.createLinearGradient(-30,-50,30,50);g.addColorStop(0,'#fff');g.addColorStop(.5,'rgba(255,255,255,.72)');g.addColorStop(1,'rgba(255,255,255,.95)');x.fillStyle=g;x.beginPath();x.moveTo(0,-52);x.lineTo(30,0);x.lineTo(0,52);x.lineTo(-30,0);x.fill();x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.moveTo(0,-52);x.lineTo(8,0);x.lineTo(0,52);x.lineTo(-30,0);x.fill()});
  at(8,()=>{x.strokeStyle='#fff';x.lineCap='round';for(let k=0;k<3;k++){x.rotate(2.094);x.beginPath();for(let i=0;i<30;i++){const a=i*.1,r=8+i*1.75;x.lineWidth=10*(1-i/30)+1;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.globalAlpha=.8;x.stroke()}});
  at(9,()=>{x.beginPath();x.rect(-62,-62,124,124);x.fill()});
  at(10,()=>{x.beginPath();x.moveTo(0,44);x.bezierCurveTo(-78,-8,-40,-58,0,-22);x.bezierCurveTo(40,-58,78,-8,0,44);x.fill()});
  at(13,()=>{for(const[a,b,r]of[[0,8,34],[-24,14,22],[24,14,22],[-8,-14,24],[14,-10,20]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}});
  at(15,()=>{x.lineCap='round';x.strokeStyle='#fff';x.lineWidth=20;x.beginPath();x.moveTo(-34,0);x.lineTo(34,0);x.moveTo(0,-34);x.lineTo(0,34);x.stroke()});
  at(14,()=>{x.beginPath();x.moveTo(0,-50);x.bezierCurveTo(34,-4,34,44,0,44);x.bezierCurveTo(-34,44,-34,-4,0,-50);x.fill()});
  at(11,()=>rg(62,[[0,.9],[.5,.62],[.8,.16],[1,0]]));
  at(12,()=>{x.strokeStyle='#fff';for(let i=0;i<10;i++){x.globalAlpha=.1+.09*i;x.lineWidth=18-i*1.6;x.beginPath();x.arc(0,10,46,-2.6,-.55);x.stroke()}});
  x.font='900 104px "Do Hyeon","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<10;i++)at(16+i,()=>{x.lineJoin='round';x.lineWidth=18;x.strokeStyle='rgba(60,22,12,1)';x.strokeText(i,0,6);x.fillText(i,0,6)});
  const t=FX.tex=new THREE.CanvasTexture(c);t.flipY=false;
  const g=FX.g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);
  FX.a=new Float32Array(FX.max*4);FX.b=new Float32Array(FX.max*4);FX.c=new Float32Array(FX.max*4);const A=(n,a)=>{const k=new THREE.InstancedBufferAttribute(a,4);k.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,k);return k};FX.A=A('ia',FX.a);FX.B=A('ib',FX.b);FX.C=A('ic',FX.c);
  const blend={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation};
  FX.mat=new THREE.ShaderMaterial(Object.assign({uniforms:{t:{value:t}},vertexShader:`attribute vec4 ia,ib,ic;varying vec2 u;varying vec4 c;varying float add,fr;
   void main(){vec2 p=position.xy;u=p+.5;fr=ic.y;float fl=floor(ic.z);add=(ic.z-fl)*1.02;p.y*=ic.w;float s=sin(ic.x),k=cos(ic.x);p=vec2(p.x*k-p.y*s,p.x*s+p.y*k)*ia.w;c=ib;
    if(fl>.5)gl_Position=projectionMatrix*viewMatrix*vec4(ia.xyz+vec3(p.x,0.,p.y),1.);else gl_Position=projectionMatrix*(viewMatrix*vec4(ia.xyz,1.)+vec4(p,0.,0.));}`,
   fragmentShader:`uniform sampler2D t;varying vec2 u;varying vec4 c;varying float add,fr;void main(){float a;vec3 k=c.rgb;
    if(fr>2.5&&fr<3.5){float r=length(u-.5)*2.;a=smoothstep(.72,.95,r)*smoothstep(1.,.965,r)+.22*smoothstep(.2,1.,r)*step(r,.97);}
    else if(fr>6.5&&fr<7.5){float r=length(u-.5)*2.;a=step(r,1.)*(.35+.65*smoothstep(.9,.96,r));}
    else{vec2 f=vec2(mod(fr,8.),floor(fr/8.+.01));vec4 s=texture2D(t,(f+vec2(u.x,1.-u.y))/8.);a=s.a;k*=s.rgb;}
    a*=c.a;gl_FragColor=vec4(k*a,a*(1.-clamp(add,0.,1.)));}`},blend,{side:THREE.DoubleSide}));
  const m=new THREE.Mesh(g,FX.mat);m.frustumCulled=false;m.renderOrder=5;sc.add(m);
  // 띠(번개, 상모, 꼬리)
  FX.rm=2400;FX.rp=new Float32Array(FX.rm*3);FX.rc=new Float32Array(FX.rm*4);const r=FX.r=new THREE.BufferGeometry();r.setAttribute('position',FX.RP=new THREE.BufferAttribute(FX.rp,3).setUsage(THREE.DynamicDrawUsage));r.setAttribute('col',FX.RC=new THREE.BufferAttribute(FX.rc,4).setUsage(THREE.DynamicDrawUsage));const ix=[];for(let i=0;i<FX.rm-2;i+=2)ix.push(i,i+1,i+2,i+1,i+3,i+2);r.setIndex(ix);
  const rm=new THREE.Mesh(r,new THREE.ShaderMaterial(Object.assign({side:THREE.DoubleSide,vertexShader:'attribute vec4 col;varying vec4 c;varying float e;void main(){c=col;e=mod(float(gl_VertexID),2.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 c;varying float e;void main(){float a=abs(c.a);float q=1.-abs(e*2.-1.);float k=c.a<0.?smoothstep(0.,.12,q):smoothstep(0.,.9,q);vec3 x=c.a<0.?c.rgb*(.72+.4*q):mix(c.rgb,vec3(1.),smoothstep(.6,1.,q)*.8);a=min(a,1.)*k;gl_FragColor=vec4(x*a,c.a<0.?a:a*.15);}'},blend,{side:THREE.DoubleSide})));rm.frustumCulled=false;rm.renderOrder=4;sc.add(rm);FX.rmesh=rm;FX.bolts=[];
};
FX.begin=()=>{FX.n=0;FX.rn=0};
// 이번 프레임에만 그리는 조각
FX.s=(x,y,z,size,r,g,b,a,frame=0,add=.99,rot=0,flat=0,st=1)=>{if(FX.n>=FX.max||a<=.003)return;const i=FX.n++*4,A=FX.a,B=FX.b,C=FX.c;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=size;B[i]=r;B[i+1]=g;B[i+2]=b;B[i+3]=a;C[i]=rot;C[i+1]=frame;C[i+2]=flat+Math.min(.98,add);C[i+3]=st};
FX.rib=(pts,w,r,g,b,a,solid,cx,cy,cz)=>{ // pts: [x,y,z,...], w(t)
  const n=pts.length/3;if(n<2||FX.rn+n*2+2>FX.rm)return;const P=FX.rp,C=FX.rc;let px=1,py=0,pz=0;
  for(let i=0;i<n;i++){const j=Math.min(i+1,n-1),k=Math.max(i-1,0);let dx=pts[j*3]-pts[k*3],dy=pts[j*3+1]-pts[k*3+1],dz=pts[j*3+2]-pts[k*3+2];const X=pts[i*3],Y=pts[i*3+1],Z=pts[i*3+2],vx=cx-X,vy=cy-Y,vz=cz-Z;let ax=dy*vz-dz*vy,ay=dz*vx-dx*vz,az=dx*vy-dy*vx,l=Math.hypot(ax,ay,az);if(l>1e-5){px=ax/l;py=ay/l;pz=az/l}
    const t=i/(n-1),q=w(t)/2;const em=(s,al)=>{const o=FX.rn++;P[o*3]=X+px*q*s;P[o*3+1]=Y+py*q*s;P[o*3+2]=Z+pz*q*s;C[o*4]=r;C[o*4+1]=g;C[o*4+2]=b;C[o*4+3]=solid?-Math.max(al,.001):al};
    if(i==0){em(-1,0);em(1,0)}em(-1,a*(solid?1:1));em(1,a);if(i==n-1){em(-1,0);em(1,0)}}
};
FX.add=(o)=>{if(FX.P.length>900)return;const p=FX.free.pop()||{};p.x=o.x;p.y=o.y||0;p.z=o.z;p.vx=o.vx||0;p.vy=o.vy||0;p.vz=o.vz||0;p.t=0;p.l=o.l||.5;p.s0=o.s0==null?.3:o.s0;p.s1=o.s1==null?p.s0:o.s1;p.r=o.r;p.g=o.g;p.b=o.b;p.a=o.a==null?1:o.a;p.f=o.f||0;p.ad=o.ad==null?.98:o.ad;p.rot=o.rot||0;p.vr=o.vr||0;p.fl=o.fl||0;p.gr=o.gr||0;p.dr=o.dr||0;p.st=o.st||1;p.fo=o.fo||null;p.e=o.e||1;FX.P.push(p)};
FX.step=dt=>{const P=FX.P;for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>=p.l){FX.free.push(p);P[i]=P[P.length-1];P.pop();continue}p.vy-=p.gr*dt;const k=Math.exp(-p.dr*dt);p.vx*=k;p.vy*=p.gr?1:k;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.gr&&p.y<.04){p.y=.04;p.vy*=-.25;p.vx*=.6;p.vz*=.6}p.rot+=p.vr*dt}for(let i=FX.bolts.length-1;i>=0;i--)if((FX.bolts[i].t+=dt)>.26)FX.bolts.splice(i,1)};
FX.draw=cam=>{for(const p of FX.P){const t=p.t/p.l,e=1-Math.pow(1-t,p.e==1?1.8:p.e);let x=p.x,z=p.z;if(p.fo){x+=p.fo.x;z+=p.fo.z}FX.s(x,p.y,z,p.s0+(p.s1-p.s0)*e,p.r,p.g,p.b,p.a*(1-t*t),p.f,p.ad,p.rot,p.fl,p.st)}
  const c=cam.position;for(const b of FX.bolts){const k=1-b.t/.26;FX.rib(b.p,()=>.34*b.w*(.35+k),b.r,b.g,b.b,k*1.1,0,c.x,c.y,c.z)}};
FX.end=()=>{FX.g.instanceCount=FX.n;for(const[a,n]of[[FX.A,FX.n*4],[FX.B,FX.n*4],[FX.C,FX.n*4],[FX.RP,FX.rn*3],[FX.RC,FX.rn*4]]){a.updateRange.offset=0;a.updateRange.count=n;if(n)a.needsUpdate=true}FX.r.setDrawRange(0,Math.max(0,FX.rn/2-1)*6)};
FX.bolt=(x0,y0,z0,x1,y1,z1,w=1,c=[.75,.85,1])=>{if(FX.bolts.length>22)return;const p=[],n=9;for(let i=0;i<=n;i++){const t=i/n,j=i==0||i==n?0:.55*Math.min(1,Math.hypot(x1-x0,y1-y0,z1-z0)/5);p.push(x0+(x1-x0)*t+(Math.random()-.5)*j,y0+(y1-y0)*t+(Math.random()-.5)*j*.5,z0+(z1-z0)*t+(Math.random()-.5)*j)}FX.bolts.push({p,t:0,w,r:c[0],g:c[1],b:c[2]})};
FX.num=(x,y,z,v,crit)=>{const s=String(Math.round(v)),q=crit?.62:.42;for(let i=0;i<s.length;i++)FX.add({x:x+(i-(s.length-1)/2)*q*.52*(FX.rt?FX.rt.x:1),y,z:z+(i-(s.length-1)/2)*q*.52*(FX.rt?FX.rt.z:0),vy:2.2,dr:3.4,l:.62,s0:q*1.5,s1:q,r:1,g:crit?.82:1,b:crit?.25:1,f:16+ +s[i],ad:0,e:5})};
FX.petals=(x,y,z,n,cs)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,v=1.5+Math.random()*3.2,c=cs[i%cs.length];FX.add({x,y:y+Math.random()*.4,z,vx:Math.cos(a)*v,vy:2+Math.random()*3,vz:Math.sin(a)*v,dr:2.2,gr:5,l:.6+Math.random()*.6,s0:.26,s1:.16,r:c[0],g:c[1],b:c[2],f:2,ad:.25,rot:Math.random()*6,vr:(Math.random()-.5)*12})}};

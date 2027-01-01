// 무대: 땅, 하늘, 집과 나무, 구운 그림자와 등불 빛
'use strict';
const ST=[
 {n:'달밤 장터',d:'등불 밝힌 야시장',boss:'천하대장군',sky:[.21,.25,.5],gnd:[.2,.12,.2],moon:[.6,.72,1.12],fog:[.07,.07,.2],lamp:[1.25,.72,.32],g:['#5d4f62','#46405c','#7d6a6c'],hor:'#3a3f86',top:'#0a0d2a'},
 {n:'푸른 대숲',d:'바람 소리 나는 깊은 숲',boss:'이무기',sky:[.13,.32,.42],gnd:[.07,.15,.17],moon:[.5,.95,1.0],fog:[.03,.12,.17],lamp:[1.15,.8,.4],g:['#2f5352','#27454f','#50786a'],hor:'#1d6a78',top:'#04141f'},
 {n:'그믐 궁궐',d:'붉은 달이 뜬 대궐 마당',boss:'불가사리',sky:[.34,.2,.42],gnd:[.22,.09,.16],moon:[1.15,.62,.72],fog:[.16,.05,.15],lamp:[1.25,.7,.3],g:['#675a76','#544865','#87759a'],hor:'#a03a5a',top:'#1a0722'}];
const W={L:72,R:29,obs:[],grid:new Map(),root:new THREE.Group(),lights:[]};
W.rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
W.init=()=>{
  const e={ENV:1};W.mat=G.charMat(0,{d:e});W.matS=G.charMat(0,{d:{ENV:1,SWAY:1}});
  // 땅
  W.gm=new THREE.ShaderMaterial({defines:{GROUND:1},uniforms:Object.assign({},G.U,{gmap:{value:null},wave:{value:new THREE.Vector4(0,0,99,0)}}),vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:G.COMMON+`varying vec3 vW;uniform sampler2D gmap,smap;uniform vec4 wave;
   void main(){vec2 u=vW.xz/lsize+.5;vec3 c=lin(texture2D(gmap,u).rgb)*.62;float s=texture2D(smap,u).r;vec3 v=normalize(cameraPosition-vW);
    vec2 e=vec2(1./2048.,0.);float h=texture2D(gmap,u).g;vec3 n=normalize(vec3((h-texture2D(gmap,u+e.xy).g)*1.6,1.,(h-texture2D(gmap,u+e.yx).g)*1.6));
    vec3 l=light(n,vW,v,1.-s*.86);c*=l*(1.-s*.25);
    vec3 hv=normalize(moon+v);c+=moonC*pow(max(dot(n,hv),0.),24.)*.06*(1.-s);
    float r=distance(vW.xz,wave.xy);float q=exp(-pow((r-wave.z)*1.1,2.))*wave.w;c+=vec3(1.,.62,.2)*q*.5*(.4+c*6.);
    c+=joy*vec3(.9,.45,.12)*.1*(.5+.5*sin(r*1.4-time*5.))*exp(-r*.13);
    gl_FragColor=vec4(tone(fogged(c,distance(cameraPosition,vW))),1.);}`});
  const g=new THREE.PlaneGeometry(200,200);g.rotateX(-Math.PI/2);W.ground=new THREE.Mesh(g,W.gm);W.ground.frustumCulled=false;
  // 하늘: 달, 별, 산등성이
  W.sm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{time:G.U.time,hor:{value:new THREE.Color()},top:{value:new THREE.Color()},fogC:G.U.fogC,mc:{value:new THREE.Color()},md:{value:new THREE.Vector3(.16,.285,-1).normalize()}},
   vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 d;uniform vec3 hor,top,fogC,mc,md;uniform float time;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   float fb(vec2 p){return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*9.)*.08;}
   void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(hor,top,pow(clamp(y*1.9,0.,1.),.6));float a=atan(v.x,-v.z);
    vec2 q=vec2(a*60.,y*70.);vec2 i=floor(q);float s=h(i);vec2 o=fract(q)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6;c+=step(.9,s)*smoothstep(.13,.0,length(o))*(.5+.5*sin(time*2.+s*90.))*smoothstep(.05,.3,y)*1.1;
    float r=acos(clamp(dot(v,md),-1.,1.));vec2 mu=vec2(a,y)*14.;float moon=smoothstep(.125,.121,r);vec3 mcol=mc*(.86+.2*fb(mu+3.)-.16*smoothstep(.5,.62,fb(mu*.8+9.)));
    c+=mc*(exp(-r*7.)*.42+exp(-max(r-.12,0.)*26.)*.45);c=mix(c,mcol,moon);
    float cl=fb(vec2(a*3.2+time*.008,y*11.));float cm=smoothstep(.5,.78,cl)*smoothstep(.02,.16,y)*smoothstep(.62,.25,y);c=mix(c,mix(hor*1.35,mc,.25+.5*exp(-r*4.)),cm*.55);
    for(int k=0;k<4;k++){float f=float(k);float hh=.15-f*.034+.06*(fb(vec2(a*(2.2+f*.9)+f*17.,f))-.5)*(2.1-f*.25)+.018*sin(a*(5.+f*3.)+f*2.);float m=smoothstep(.0035,-.0035,y-hh);vec3 mcx=mix(hor*.95,top*.9+fogC*.3,f/3.3);mcx=mix(mcx,hor*1.25,smoothstep(.07,0.,hh-y)*.0+smoothstep(hh-.12,hh-.0,y)*0.+smoothstep(.0,-.1,y-hh)*.45);c=mix(c,mcx,m);}
    gl_FragColor=vec4(c,1.);}`});
  W.skyM=new THREE.Mesh(new THREE.SphereGeometry(80,32,20),W.sm);W.skyM.frustumCulled=false;W.skyM.renderOrder=-5;
};
const ctx2=(n)=>{const c=document.createElement('canvas');c.width=c.height=n;return[c,c.getContext('2d')]};
W.paint=(k,rnd)=>{ // 땅 그림
  const N=2048,s=N/W.L,[c,x]=ctx2(N),st=ST[k];const P=v=>(v+W.L/2)*s;
  x.fillStyle=st.g[0];x.fillRect(0,0,N,N);
  for(let i=0;i<900;i++){const a=rnd()*N,b=rnd()*N,r=20+rnd()*110,g=x.createRadialGradient(a,b,0,a,b,r);const q=st.g[i%3];g.addColorStop(0,q+'2e');g.addColorStop(1,q+'00');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)}
  const stone=(a,b,w,h,r,l)=>{x.save();x.translate(a,b);x.rotate(r);x.fillStyle=`rgba(20,14,40,.5)`;x.beginPath();x.roundRect(-w/2-2,-h/2-1,w+5,h+6,Math.min(w,h)*.3);x.fill();x.fillStyle=`rgb(${l},${l*.96|0},${l*1.14|0})`;x.beginPath();x.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*.3);x.fill();x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.roundRect(-w/2+2,-h/2+1,w-6,h*.35,Math.min(w,h)*.2);x.fill();x.restore()};
  if(k==2){ // 박석 마당
    for(let j=-36;j<36;j+=1.25)for(let i=-36;i<36;){const w=1.1+rnd()*1.1,l=88+rnd()*34;stone(P(i+w/2),P(j+.62),(w-.07)*s,1.17*s,(rnd()-.5)*.02,l);i+=w}
    for(let j=-36;j<30;j+=1.5){for(const[u,w]of[[0,2.6],[-2.1,1.4],[2.1,1.4]])stone(P(u),P(j+.75),(w-.08)*s,1.42*s,0,126+rnd()*16)}
  }else{
    const path=k==0?[[0,-36,0,36],[-36,2,36,-2]]:[[-36,-14,36,10],[6,-36,-8,36]];
    for(const[a,b,c2,d]of path){const L=Math.hypot(c2-a,d-b),ux=(c2-a)/L,uz=(d-b)/L;
      for(let t=0;t<L;t+=.05){const w=Math.sin(t*.16)*1.4,o=(rnd()-.5)*(k?3.0:4.4);x.fillStyle=k?'rgba(122,128,112,.10)':'rgba(176,142,122,.10)';x.beginPath();x.arc(P(a+ux*t-uz*(w+o)),P(b+uz*t+ux*(w+o)),14+rnd()*16,0,7);x.fill()}
      for(let t=0;t<L;t+=k?1.5:.82)for(let m=k?0:-2;m<=(k?0:2);m++){const w=Math.sin(t*.16)*1.4,o=m*.82+(rnd()-.5)*.2;stone(P(a+ux*t-uz*(w+o)),P(b+uz*t+ux*(w+o)),(k?1.25:.7)*s*(.8+rnd()*.25),(k?.85:.66)*s*(.8+rnd()*.25),Math.atan2(uz,ux)+(rnd()-.5)*.4,(k?100:112)+rnd()*30)}}
    for(let i=0;i<(k?5200:3200);i++){const a=rnd()*N,b=rnd()*N;x.strokeStyle=rnd()<.5?(k?'rgba(110,190,140,.28)':'rgba(130,170,130,.18)'):'rgba(10,10,40,.25)';x.lineWidth=1.3;x.beginPath();x.moveTo(a,b);x.lineTo(a+(rnd()-.5)*8,b-4-rnd()*9);x.stroke()}
  }
  for(let i=0;i<2600;i++){const a=rnd()*N,b=rnd()*N;x.fillStyle=rnd()<.5?'rgba(255,240,255,.10)':'rgba(10,5,30,.16)';x.beginPath();x.ellipse(a,b,1+rnd()*3,1+rnd()*2,rnd()*3,0,7);x.fill()}
  // 가운데 큰 삼태극 마당
  x.save();x.translate(P(0),P(0));x.globalAlpha=k==1?.34:.5;const R=3.5*s;x.lineWidth=.16*s;x.strokeStyle='#e9dcc0';x.beginPath();x.arc(0,0,R*1.1,0,7);x.stroke();
  ['#c9372f','#2b5fb8','#e0ab2c'].forEach((q,i)=>{x.save();x.rotate(i*2.0944);x.fillStyle=q;x.beginPath();x.arc(0,0,R,0,2.0944);x.arc(Math.cos(2.0944)*R/2,Math.sin(2.0944)*R/2,R/2,2.0944,2.0944+Math.PI);x.arc(R/2,0,R/2,Math.PI,0,true);x.fill();x.restore()});x.globalAlpha=1;
  for(let i=0;i<900;i++){x.fillStyle=st.g[i%3]+'50';x.beginPath();x.arc((rnd()-.5)*R*2.4,(rnd()-.5)*R*2.4,2+rnd()*7,0,7);x.fill()}x.restore();
  if(k!=1)for(let i=0;i<1500;i++){const a=rnd()*N,b=rnd()*N;x.save();x.translate(a,b);x.rotate(rnd()*6);x.fillStyle=`rgba(255,${170+rnd()*50|0},${205+rnd()*30|0},.6)`;x.beginPath();x.ellipse(0,0,3.4,1.9,0,0,7);x.fill();x.restore()}
  return c;
};
W.place=(k,rnd)=>{ // [모델, x, z, 회전, 크기, 부딪힘 반지름]
  const p=[],put=(m,x,z,r=0,s=1,o=0,y=0)=>{p.push({m,x,z,r,s,y});if(o)W.obs.push({x,z,r:o*s})},R=W.R,T=Math.PI;
  const box=(x,z,w,d)=>{const n=Math.max(1,Math.round(Math.max(w,d)/1.4));for(let i=0;i<=n;i++){const t=i/n-.5;W.obs.push({x:x+(w>d?t*(w-d):0),z:z+(d>w?t*(d-w):0),r:Math.min(w,d)/2+.15})}};
  const light=(x,z,r,c)=>W.lights.push([x,z,r,c]);const AM='255,150,60',BL='70,170,255';
  const free=(x,z,r)=>Math.hypot(x,z)>6.5&&!W.obs.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+r);
  const hang=(x0,z0,x1,z1,n,m='lant',h=3.1)=>{for(let i=0;i<n;i++){const t=(i+.5)/n,y=h-Math.sin(t*T)*.7;p.push({m,x:x0+(x1-x0)*t,z:z0+(z1-z0)*t,r:0,s:1,y});if(i%2==0)light(x0+(x1-x0)*t,z0+(z1-z0)*t,4.2,m=='lant'?AM:BL)}W.ropes.push([x0,h+.22,z0,x1,h+.22,z1,.7])};
  W.ropes=[];
  if(k==0){
    put('gate',0,-R-1,0,1.15);put('house1',-9.5,-R-3,0);put('house2',9,-R-3,0);put('house1',18,-R-2.5,0);put('house2',-18.5,-R-2.5,0);put('house1',-27,-R-2,.1);put('house1',27.5,-R-2,-.1);
    for(const s of[-1,1])for(let i=0;i<5;i++){put(i%2?'house2':'house1',s*(R+3.2),-20+i*11,-s*T/2);light(s*(R+.6),-20+i*11,5,AM)}
    for(let i=-7;i<=7;i++)if(Math.abs(i)>0)put('wall',i*4.1,R+1.6);for(const x of[-18,-9,9,18])light(x,-R+.3,5,AM);
    [[-8,-10,0],[-4.2,-15,0],[8.5,-11,0],[14,-17,-.3],[-15,-3,T/2],[15.5,4,-T/2],[-9,12,T],[7,14,T],[-20,10,T/2],[21,-8,-T/2],[-13,-21,0],[3.5,22,T]].forEach(([x,z,r])=>{put('stall',x,z,r);Math.abs(Math.sin(r))>.7?box(x,z,1.5,2.5):box(x,z,2.5,1.5);light(x+Math.sin(r)*1.3,z+Math.cos(r)*1.3,4.6,AM)});
    hang(-8,-10,0,-15,7);hang(8.5,-11,0,-15,7);hang(-15,-3,-9,12,9);hang(15.5,4,7,14,7);hang(-4,-27,4,-27,6);
    put('drumst',-5.4,-5.8,.5,1,.8);put('drumst',5.6,-5.6,-.5,1,.8);put('jangs',-3.6,-25,.1,1,.7);put('jangs',3.6,-25,-.1,1,.7);put('sotdae',-6,-25.5,0);put('sotdae',6.2,-25.5,0);
    for(let i=0;i<9;i++)for(let t=0;t<30;t++){const x=(rnd()-.5)*50,z=(rnd()-.5)*50;if(free(x,z,1.8)){put('cherry',x,z,rnd()*6,1+rnd()*.35,.4);break}}
    for(let i=0;i<8;i++)for(let t=0;t<30;t++){const x=(rnd()-.5)*54,z=(rnd()-.5)*54;if(free(x,z,1.4)){put('pots',x,z,rnd()*6,.9,1.0);break}}
  }else if(k==1){
    for(let i=0;i<120;i++){const a=i/120*6.283,q=Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),r=(R+1+rnd()*5)/q;put('bamboo',Math.cos(a)*r,Math.sin(a)*r,rnd()*6,.95+rnd()*.4)}
    for(let c=0;c<9;c++)for(let t=0;t<40;t++){const x=(rnd()-.5)*46,z=(rnd()-.5)*46;if(free(x,z,3)){for(let i=0;i<4;i++)put('bamboo',x+(rnd()-.5)*2.4,z+(rnd()-.5)*2.4,rnd()*6,.8+rnd()*.35,.55);put('rock',x+(rnd()-.5)*2,z+1.5,rnd()*6,.8,.7);break}}
    for(let i=0;i<10;i++)for(let t=0;t<30;t++){const x=(rnd()-.5)*50,z=(rnd()-.5)*50;if(free(x,z,1.5)){put('slamp',x,z,rnd()*6,1.1,.45);light(x,z,5.5,i%2?BL:AM);break}}
    for(let i=0;i<9;i++)for(let t=0;t<30;t++){const x=(rnd()-.5)*50,z=(rnd()-.5)*50;if(free(x,z,1.5)){put(i%3?'rock':'tower',x,z,rnd()*6,1+rnd()*.5,.7);break}}
    for(let i=0;i<7;i++)for(let t=0;t<30;t++){const x=(rnd()-.5)*50,z=(rnd()-.5)*50;if(free(x,z,2)){put('pine',x,z,rnd()*6,1.15,.4);break}}
    hang(-7,-7,7,-8,8,'lantb',3.3);hang(-16,4,-7,15,7,'lantb',3.3);hang(10,10,20,0,7,'lantb',3.3);for(const[x,z]of[[-7,-7],[7,-8],[-16,4],[-7,15],[10,10],[20,0]])put('lantp',x,z,rnd()*6,1.1,.2);
  }else{
    put('house1',0,-R-4,0,1.9);put('house1',-17,-R-3,0,1.3);put('house1',17,-R-3,0,1.3);light(0,-R+1,9,AM);light(-17,-R+1,7,AM);light(17,-R+1,7,AM);
    for(const s of[-1,1])for(let i=0;i<15;i++)put('wall',s*(R+1.5),-28+i*4.05,T/2);for(let i=-7;i<=7;i++)if(Math.abs(i)>1)put('wall',i*4.05,R+1.6);put('gate',0,R+1.6,T);
    for(const s of[-1,1])for(let i=0;i<5;i++){const z=-22+i*11;put('slamp',s*6.6,z,0,1.25,.5);light(s*6.6,z,5.8,AM)}
    for(const s of[-1,1])for(let i=0;i<3;i++){const z=-16+i*15;put('drumst',s*14,z,-s*T/2,1.5,.9);put('lantp',s*20,z+6,s>0?T:0,1.2,.2);light(s*20,z+6,5.5,AM)}
    hang(-6.6,-22,6.6,-22,8);hang(-6.6,22,6.6,22,8);hang(-14,-16,-6.6,-11,5);hang(14,-16,6.6,-11,5);
    for(let i=0;i<8;i++)for(let t=0;t<30;t++){const s=i%2?1:-1,x=s*(10+rnd()*17),z=(rnd()-.5)*50;if(free(x,z,2)){put(i%3?'pine':'cherry',x,z,rnd()*6,1.25,.4);break}}
  }
  if(k<2)for(let i=0;i<(k?900:420);i++){const x=(rnd()-.5)*64,z=(rnd()-.5)*64;if(k||Math.abs(x)>4&&Math.abs(z)>4||rnd()<.1)p.push({m:rnd()<(k?.06:.14)?'flower':'grass',x,z,r:rnd()*6,s:.8+rnd()*.7,y:0})}
  return p;
};
W.build=(k,ren)=>{
  W.k=k;W.root.clear();(W.junk||[]).forEach(x=>x.dispose());W.junk=[];W.obs=[];W.lights=[];W.grid.clear();const rnd=W.rng(77+k*13),st=ST[k];
  const p=W.place(k,rnd);
  const by={};for(const o of p){const C=o.m=='grass'||o.m=='flower'?18:24;const key=o.m+'|'+Math.floor((o.x+72)/C)+'|'+Math.floor((o.z+72)/C);(by[key]=by[key]||[]).push(o)}
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),meshes=[];
  for(const key in by){const a=by[key],m=a[0].m,g0=G.geo[m],g=new THREE.BufferGeometry();for(const n in g0.attributes)g.setAttribute(n,g0.attributes[n]);g.setIndex(g0.index);
    const b=new THREE.Box3();const sw=/grass|flower|bamboo|cherry|pine|lantb?$/.test(m);const im=new THREE.InstancedMesh(g,sw?W.matS:W.mat,a.length);
    a.forEach((o,i)=>{M.compose(new THREE.Vector3(o.x,o.y||0,o.z),q.setFromAxisAngle(up,o.r),new THREE.Vector3(o.s,o.s,o.s));im.setMatrixAt(i,M);const r=g0.boundingSphere.radius*o.s+.3;b.expandByPoint(new THREE.Vector3(o.x-r,(o.y||0)-r,o.z-r));b.expandByPoint(new THREE.Vector3(o.x+r,(o.y||0)+r,o.z+r))});
    g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());im.boundingSphere=g.boundingSphere;meshes.push(im);W.root.add(im);W.junk.push(im,{dispose(){g.index=null;g.attributes={};g.dispose()}})}
  // 등불 줄
  if(W.ropes.length){const v=[];for(const[a,b,c,d,e,f,s]of W.ropes)for(let i=0;i<12;i++)for(const t of[i/12,(i+1)/12])v.push(a+(d-a)*t,b+(e-b)*t-Math.sin(t*Math.PI)*s,c+(f-c)*t);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x140f24}));W.root.add(l);W.junk.push(g)}
  // 그림자 굽기: 달 방향으로 눕혀 위에서 찍는다
  const cam=new THREE.OrthographicCamera(-W.L/2,W.L/2,W.L/2,-W.L/2,0,50);cam.position.set(0,40,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);cam.updateMatrixWorld();
  const mo=G.U.moon.value,sh=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{m:{value:mo}},vertexShader:'uniform vec3 m;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);w.xz-=m.xz/m.y*w.y;w.y*=.01;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
  const S=new THREE.Scene();for(const m of meshes){const n=new THREE.InstancedMesh(m.geometry,sh,m.count);n.instanceMatrix=m.instanceMatrix;n.frustumCulled=false;S.add(n)}
  const N=G.q?2048:1024;const rt=()=>new THREE.WebGLRenderTarget(N,N,{depthBuffer:false});if(W.sa){W.sa.dispose();W.sb.dispose()}W.sa=rt();W.sb=new THREE.WebGLRenderTarget(N,N,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  ren.setRenderTarget(W.sa);ren.setClearColor(0,1);ren.clear();ren.render(S,cam);
  const qs=new THREE.Scene(),qm=new THREE.ShaderMaterial({uniforms:{t:{value:W.sa.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D t;void main(){float s=0.,w=0.;for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){float k=exp(-float(i*i+j*j)*.16);s+=k*texture2D(t,vec2(u.x,1.-u.y)+vec2(i,j)*1.3/${N}.).r;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,depthTest:false});qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),qm));
  ren.setRenderTarget(W.sb);ren.render(qs,cam);ren.setRenderTarget(null);W.sa.dispose();sh.dispose();qm.dispose();G.U.smap.value=W.sb.texture;
  // 등불 빛 지도
  const[lc,lx]=ctx2(256),ls=256/W.L;lx.fillStyle='#000';lx.fillRect(0,0,256,256);lx.globalCompositeOperation='lighter';for(const[a,b,r,c]of W.lights){const X=(a+W.L/2)*ls,Y=(b+W.L/2)*ls,g=lx.createRadialGradient(X,Y,0,X,Y,r*ls*1.25);g.addColorStop(0,`rgba(${c},.62)`);g.addColorStop(.35,`rgba(${c},.34)`);g.addColorStop(1,`rgba(${c},0)`);lx.fillStyle=g;lx.fillRect(0,0,256,256)}
  lx.globalCompositeOperation='source-over';lx.strokeStyle='#000';lx.lineWidth=4;lx.strokeRect(0,0,256,256);
  const tx=(c,mip)=>{const t=new THREE.CanvasTexture(c);t.flipY=false;t.generateMipmaps=!!mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.anisotropy=mip?4:1;W.junk.push(t);return t};
  G.U.lmap.value=tx(lc);const gt=tx(W.paint(k,rnd),1);gt.wrapS=gt.wrapT=THREE.MirroredRepeatWrapping;W.gm.uniforms.gmap.value=gt;
  const U=G.U;U.sky.value.setRGB(...st.sky);U.gnd.value.setRGB(...st.gnd);U.moonC.value.setRGB(...st.moon);U.fogC.value.setRGB(...st.fog);U.lampC.value.setRGB(...st.lamp);
  const H=h=>new THREE.Color().setRGB(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));W.sm.uniforms.hor.value=H(st.hor);W.sm.uniforms.top.value=H(st.top);W.sm.uniforms.mc.value=k==2?new THREE.Color(1,.5,.42):k==1?new THREE.Color(.86,1,.96):new THREE.Color(1,.95,.78);
  W.root.add(W.ground,W.skyM);
  for(const o of W.obs){const c=4,a=Math.floor((o.x-o.r-1)/c),b=Math.floor((o.x+o.r+1)/c),d=Math.floor((o.z-o.r-1)/c),e=Math.floor((o.z+o.r+1)/c);for(let i=a;i<=b;i++)for(let j=d;j<=e;j++){const y=i*1000+j;let l=W.grid.get(y);l||W.grid.set(y,l=[]);l.push(o)}}
};
W.push=(o,r)=>{const l=W.grid.get(Math.floor(o.x/4)*1000+Math.floor(o.z/4));if(l)for(const b of l){const dx=o.x-b.x,dz=o.z-b.z,R=b.r+r,d=dx*dx+dz*dz;if(d<R*R&&d>1e-6){const q=Math.sqrt(d);o.x+=dx/q*(R-q);o.z+=dz/q*(R-q)}}};

// 바다 그리기: 지형, 물풀과 산호, 수면과 하늘, 햇살, 알갱이
'use strict';
const W={root:new THREE.Group(),vis:{},lights:[],snap:[1e9,1e9]};
W.init=()=>{M.build();const R=W.root;
  // ---- 지형
  W.tm=new THREE.ShaderMaterial({defines:{},uniforms:G.U,vertexShader:'varying vec3 vN,vW;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:G.COMMON+`varying vec3 vN,vW;
   vec4 tri(vec3 p,vec3 n){vec3 a=abs(n);a=a*a;a/=a.x+a.y+a.z;return texture2D(tex,p.zy)*a.x+texture2D(tex,p.xz)*a.y+texture2D(tex,p.xy)*a.z;}
   void main(){if(vW.y>-.06)discard;vec3 n=normalize(vN);vec4 a=tri(vW*.055,n),b=tri(vW*.21+.3,n);
#ifdef LOW
 vec4 e=a,g=a;
#else
 vec4 e=tri(vW*.055+vec3(.012,.0,.0),n),g=tri(vW*.055+vec3(0.,.012,0.),n);
#endif

    float h=a.r*.6+b.g*.4;n=normalize(n+vec3(a.r-e.r,a.r-g.r,0.)*1.9+vec3(b.a-.5,b.r-.5,0.)*.5);
    float y=vW.y+a.g*6.-3.;vec3 rk=mix(vec3(.23,.27,.24),vec3(.42,.42,.34),h);vec3 sd=vec3(.78,.68,.48);
    float z2=smoothstep(-27.,-36.,y),z3=smoothstep(-58.,-67.,y),z4=smoothstep(-94.,-102.,y),z5=smoothstep(-136.,-142.,y);
    rk=mix(rk,mix(vec3(.30,.20,.36),vec3(.52,.34,.46),h),z2);sd=mix(sd,vec3(.80,.62,.66),z2);
    rk=mix(rk,mix(vec3(.15,.21,.22),vec3(.30,.37,.33),h),z3);sd=mix(sd,vec3(.40,.47,.40),z3);
    rk=mix(rk,mix(vec3(.10,.09,.22),vec3(.22,.20,.42),h),z4);sd=mix(sd,vec3(.24,.24,.46),z4);
    rk=mix(rk,mix(vec3(.14,.26,.28),vec3(.34,.50,.47),h),z5);sd=mix(sd,vec3(.66,.64,.46),z5);
    float crust=smoothstep(.5,.66,b.r)*(1.-z3)*smoothstep(-.3,.4,n.y);rk=mix(rk,mix(vec3(.28,.40,.16),vec3(.78,.30,.42),z2*smoothstep(.4,.6,a.g)),crust*.6);
    float s=smoothstep(.55,.82,vN.y+(a.r-.5)*.5);float rip=.9+.14*sin(vW.x*3.2+a.r*16.+vW.y*5.);vec3 al=mix(rk*(.55+.8*h),sd*rip*(.8+.3*b.g),s);
    if(vW.y>-.2)al=mix(al,mix(vec3(.34,.32,.30),vec3(.38,.55,.2),smoothstep(.4,.8,vN.y)),smoothstep(-.2,.6,vW.y));
    vec3 c=al*light(n,vW);
    float fr=smoothstep(.1,2.2,vW.z);vec3 dk=rmp(vW.y,0.).rgb*.16;c=mix(c,dk+c*.1,fr*step(vW.y,.4)*.93);
    vec3 v=normalize(cameraPosition-vW);c+=rmp(vW.y+4.,0.).rgb*1.1*pow(1.-clamp(dot(n,v),0.,1.),3.)*(1.-fr)*(.3+al);
    float vn=pow(a.b,1.5)*z4*(1.-z5*.7)*(1.-fr*.8);c+=vn*mix(vec3(.05,.55,.75),vec3(.55,.15,.9),a.g)*(.55+.45*sin(time*.7+vW.x*.25+vW.y*.2))*.9;
    c+=z5*s*step(.93,b.a)*vec3(1.,.8,.3)*.7;
    gl_FragColor=vec4(tone(water(c,vW)),1.);}`});
  const CX=40,CY=46,nx=(M.NX-1)/CX,ny=(M.NY-1)/CY;
  for(let q=0;q<ny;q++)for(let p=0;p<nx;p++){const P=new Float32Array((CX+1)*(CY+1)*3),Q=new Int8Array((CX+1)*(CY+1)*4),I=new Uint16Array(CX*CY*6);let k=0,mn=9;for(let j=0;j<=CY;j++)for(let i=0;i<=CX;i++,k++){const gi=p*CX+i,gj=q*CY+j,z=M.Z[gj*M.NX+gi],x=M.X0+gi*M.C,y=M.Y0+gj*M.C;P.set([x,y,z],k*3);const a=Math.max(0,gi-1),b=Math.min(M.NX-1,gi+1),c=Math.max(0,gj-1),d=Math.min(M.NY-1,gj+1);const X=-(M.Z[gj*M.NX+b]-M.Z[gj*M.NX+a])/((b-a)*M.C),Y=-(M.Z[d*M.NX+gi]-M.Z[c*M.NX+gi])/((d-c)*M.C),l=Math.hypot(X,Y,1);Q.set([X/l*127,Y/l*127,127/l],k*4);mn=Math.min(mn,z)}
   k=0;for(let j=0;j<CY;j++)for(let i=0;i<CX;i++){const a=j*(CX+1)+i;I.set([a,a+1,a+CX+1,a+1,a+CX+2,a+CX+1],k);k+=6}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,4,true));g.setIndex(new THREE.BufferAttribute(I,1));R.add(new THREE.Mesh(g,W.tm))}
  // ---- 꾸밈: 자리 고르기
  const rd=rng(21),used=new Map(),free=(x,y,r)=>{const a=Math.floor(x/2),b=Math.floor(y/2);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)for(const o of used.get((a+i)+','+(b+j))||[])if(Math.hypot(o[0]-x,o[1]-y)<Math.min(r,o[2]))return 0;const k=a+','+b;used.has(k)||used.set(k,[]);used.get(k).push([x,y,r]);return 1};
  W.dec={};W.free=free;const Y=V3(0,1,0),put=(t,x,y,s,o={})=>{const n=M.n(x,y),z=o.z!=null?o.z:M.z(x,y),u=o.up?Y.clone():n.clone().lerp(Y,o.wall?.25:.8).normalize(),q=new THREE.Quaternion().setFromUnitVectors(Y,u).multiply(new THREE.Quaternion().setFromAxisAngle(Y,o.ry!=null?o.ry:rd()*TAU));const m=new THREE.Matrix4().compose(V3(x,y,z).addScaledVector(n,o.sink||-.05*s),q,V3(s,s*(o.h||1),s));(W.dec[t]=W.dec[t]||[]).push({x,y,z,m,c:.8+rd()*.4,g:o.glow,s});return z};
  W.put=put;
  // 큰 것들
  put('wreck',-10,-82.5,1.5,{z:-8.5,up:1,ry:.35});put('palace',4,-161.5,1.15,{z:-15,up:1,ry:0});
  for(const[x,y,z,s,t]of[[-14,-162.5,-5,1.2,'pillar'],[22,-162,-5,1.2,'pillar'],[-22,-162,-8,1.3,'pillar'],[30,-161,-8,1.3,'pillar'],[-18,-162.6,-2.2,1,'pillar2'],[26,-162,-2.4,1,'pillar2'],[13,-131,-4,.7,'pillar'],[3,-131,-4,.7,'pillar']])put(t,x,Math.max(y,y),s,{z,up:1,ry:rd()*.4-.2});
  W.haru=[[-31,0],[30,0],[-20,-1],[6,-1],[-44,-2],[20,-3]].map(([x],i)=>{const yy=[-10,-10,-40,-40,-72,-104][i];let y=yy;while(M.d(x,y)>.35&&y>-170)y-=.1;put('harubang',x,y,.8,{up:1,ry:0,z:-1.3});return[x,y+1.2]});
  for(let t=0;t<26000;t++){const x=-64+rd()*128,y=-166+rd()*163;if(x>51&&y<-20)continue;const d=M.d(x,y);if(d<.12||d>7.5||y>-5)continue;if(d>2.5&&rd()<.5)continue;const n=M.n(x,y),zn=M.zone(y),f=n.y>.55,r=rd(),far=1+d*.16;
    const P=(k,rad,s,o)=>free(x,y,rad)&&put(k,x,y,s*far,o);
    if(zn==0){if(f){if(r<.42&&y<-10)P('kelp',1.1,.75+rd()*.55,{h:.8+rd()*.5});else if(r<.72)P('grass',.6,.8+rd()*.6);else if(r<.84)P('rock',1.3,.5+rd()*.9);else if(r<.9)P('cor2',1.6,.6+rd()*.4);else if(r<.95)P('brain',1.5,.8+rd()*.5)}else if(n.y>-.2&&r<.3)P(r<.1?'tube':r<.2?'cor1':'fan',1.6,.5+rd()*.4,{wall:1})}
    else if(zn==1){if(n.y<-.35)continue;const w={wall:!f};if(r<.2)P('cor1',1.2,.75+rd()*.7,w);else if(r<.36)P('cor2',1.2,.7+rd()*.6,w);else if(r<.5)P('cor3',1.1,.8+rd()*.7,w);else if(r<.62)P('fan',1.4,.8+rd()*.7,{wall:!f,ry:rd()*.8-.4});else if(r<.7)P('tube',1.2,.7+rd()*.5,w);else if(r<.78&&f)P('table',1.6,.8+rd()*.7);else if(r<.86)P('brain',1.2,.7+rd()*.7,w);else if(f)P('anem',1,.8+rd()*.5,{glow:rd()<.3?[1,.45,.6]:0})}
    else if(zn==2){if(n.y<0)continue;if(f){if(r<.3)P('rock',1.4,.6+rd());else if(r<.5)P('grass',1,.7+rd()*.5);else if(r<.62)P('fan',1.8,.7+rd()*.7,{ry:rd()-.5});else if(r<.72)P('tube',1.7,.7+rd()*.6);else if(r<.82)P('kelp',1.8,.5+rd()*.4);else if(r<.86)P('mush',2.5,.7,{glow:[.25,.5,1]})}else if(r<.16)P('cor3',2,.6+rd()*.5,{wall:1})}
    else if(zn==3){const w={wall:!f};if(n.y<-.5)continue;if(r<.26)P('glo1',1.5,.7+rd()*.7,{wall:!f,glow:rd()<.6?[.1,.9,.85]:0});else if(r<.5)P('mush',1.4,.7+rd()*.8,{wall:!f,glow:rd()<.6?[.45,.35,1.2]:0});else if(r<.62)P('anem',1.3,.8+rd()*.4,{wall:!f,glow:[1,.35,.7]});else if(r<.7&&f)P('rock',1.4,.6+rd()*.7);else if(r<.76)P('cor3',1.6,.7+rd()*.5,w)}
    else{if(f){if(r<.2)P('cor2',1.7,.8+rd()*.6);else if(r<.35)P('glo1',1.9,.8+rd()*.5,{glow:rd()<.5?[.1,.7,.6]:0});else if(r<.5)P('grass',.9,.8+rd()*.6);else if(r<.6)P('table',2,.9+rd()*.6);else if(r<.7)P('fan',1.8,.9+rd()*.5,{ry:rd()-.5});else if(r<.78)P('kelp',1.9,.8+rd()*.5)}else if(n.y>-.2&&r<.16)P('glo1',2,.6+rd()*.4,{wall:1})}}
  W.mats={n:G.mat({INST:1}),s:G.mat({INST:1,SWAY:'1.'},{side:2}),c:G.mat({INST:1,SWAY:'.35'}),h:G.mat({INST:1,SHINY:1})};
  for(const k in W.dec){const L=W.dec[k],cap=Math.min(L.length,170),sw=k=='kelp'||k=='grass'?'s':/cor|glo|fan|anem/.test(k)?'c':'n';W.vis[k]=W.inst(k,W.mats[sw],cap);R.add(W.vis[k]);for(const o of L)if(o.g)W.lights.push({x:o.x,y:o.y+.7,z:o.z+.9,r:5.5,c:o.g})}
  W.lights.push({x:-14,y:-76,z:-2,r:17,c:[.42,.62,.66]},{x:-3,y:-80,z:-2.5,r:13,c:[.5,.6,.5]},{x:4,y:-154,z:-7,r:17,c:[1.5,1.05,.5]},{x:-4,y:-158,z:-8,r:12,c:[1.2,.8,.4]},{x:12,y:-158,z:-8,r:12,c:[1.2,.8,.4]});
  // ---- 하늘과 수면
  W.sky=new THREE.Mesh(new THREE.PlaneGeometry(900,260),new THREE.ShaderMaterial({depthWrite:false,uniforms:Object.assign({},G.U,{sun:{value:new THREE.Vector3(46,34,1)},cloud:{value:new THREE.Color(1,1,1)}}),vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:G.COMMON+`varying vec3 vW;uniform vec3 sun,cloud;void main(){float h=clamp(vW.y/95.,0.,1.);vec3 c=mix(skyB,skyA,pow(h,.55));vec2 p=vec2(vW.x*.0021+time*.0012,vW.y*.0052);float a=texture2D(tex,p).r*.65+texture2D(tex,p*2.7+.2).g*.35;float k=smoothstep(.5,.74,a+.06-abs(h-.28)*.3);vec2 q=(vW.xy-sun.xy);float r=length(q);
    float e=texture2D(tex,p+vec2(.01,.02)).r;c=mix(c,cloud*(1.02-.5*clamp((a-e)*2.,-.2,.6)),k*.9);c+=sunC*(exp(-r*.055)*.55+smoothstep(7.5,6.5,r)*2.5)*(1.-k*.5);gl_FragColor=vec4(tone(c),1.);}`}));W.sky.position.set(0,110,-250);R.add(W.sky);
  const sg=new THREE.PlaneGeometry(420,262,150,90);sg.rotateX(-Math.PI/2);{const p=sg.attributes.position;for(let i=0;i<p.count;i++){let z=(p.getZ(i)+131)/262;z=z*z;p.setZ(i,2.6-z*260);const x=p.getX(i)/210;p.setX(i,Math.sign(x)*Math.pow(Math.abs(x),1.7)*330)}const ix=sg.index.array;for(let i=0;i<ix.length;i+=3){const a=ix[i];ix[i]=ix[i+1];ix[i+1]=a}}
  W.seaU={cx:{value:0}};const WV=`float wav(vec2 p){return .11*sin(p.x*.9+time*1.3)+.07*sin(p.x*1.7-time*1.1+p.y*1.3)+.06*sin(p.y*1.1+time*.9+p.x*.4);}`;W.wave=(x,z,t)=>.11*Math.sin(x*.9+t*1.3)+.07*Math.sin(x*1.7-t*1.1+z*1.3)+.06*Math.sin(z*1.1+t*.9+x*.4);
  W.sea=new THREE.Mesh(sg,new THREE.ShaderMaterial({side:2,uniforms:Object.assign({},G.U,W.seaU),vertexShader:G.COMMON+WV+`varying vec3 vW;uniform float cx;void main(){vec3 p=position;p.x+=cx;p.y=wav(p.xz)*smoothstep(60.,0.,-p.z);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:G.COMMON+`varying vec3 vW;void main(){float D=max(2.6-vW.z,0.);vec2 p=vW.xz;float lod=exp(-D*.03);
    vec2 g=(texture2D(tex,p*.05+time*vec2(.012,.02)).rg-texture2D(tex,p*.05+time*vec2(.012,.02)+.01).rg)*vec2(3.)+(texture2D(tex,p*.17-time*vec2(.02,.013)).rg-.5)*.34;vec3 n=normalize(vec3(g.x*(.25+lod),1.,g.y*(.25+lod)));vec3 v=normalize(cameraPosition-vW);
    if(gl_FrontFacing){float f=.03+.97*pow(1.-clamp(dot(n,v),0.,1.),4.);vec3 r=reflect(-v,n);vec3 sk=mix(skyB,skyA,pow(clamp(r.y*1.3,0.,1.),.55));vec3 dp=mix(vec3(.07,.50,.58),vec3(.015,.20,.42),smoothstep(0.,70.,D))*(.5+.5*sunC);
     vec3 c=mix(dp,sk*.8,clamp(f,0.,.8));vec3 s=normalize(vec3(.2,.3,-1.));c+=sunC*pow(max(dot(r,s),0.),180.)*3.;c+=sunC*.5*pow(max(dot(r,normalize(vec3(.18,.12,-1.))),0.),40.)*.7;
     float fo=texture2D(tex,p*.23+time*.01).b*texture2D(tex,p*.09).r;c+=fo*.16*lod;c=mix(c,skyB*.9,smoothstep(90.,258.,D)*.55);c=mix(c,vec3(1.),smoothstep(.22,.0,D)*.5);gl_FragColor=vec4(tone(c),1.);}
    else{float k=abs(dot(n,v));vec3 dp=rmp(-5.,0.).rgb;vec3 c=mix(dp*.9,skyB*.9+.25,smoothstep(.12,.55,k));float ca=caus(vec3(p.x*.6,0.,p.y*.6));c+=ca*.45*sunC;c=mix(c,rmp(-2.,0.).rgb*1.15,1.-exp(-D*.05));gl_FragColor=vec4(tone(c),1.);}}`}));W.sea.frustumCulled=false;R.add(W.sea);
  const pl=(k,x,y,z,s,ry,mt)=>{const m=new THREE.Mesh(G.geo[k],mt||W.mat1);m.position.set(x,y,z);m.scale.setScalar(s);m.rotation.y=ry;R.add(m);return m};W.mat1=G.mat({SHINY:1});W.pl=pl;
  pl('isle',-50,-1.2,-165,3.2,.4);pl('isle',130,-1.2,-215,2.3,2.4);W.lh=pl('light',33,1.1,-46,1.7,0);pl('rock',33,-.3,-46,6.5,.5);pl('rock',-26,-.5,-34,3.5,2);pl('rock',-29,-.5,-36,2.2,1);
  // ---- 햇살
  {const g=new THREE.PlaneGeometry(1,1,1,8),n=13,ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.attributes.position=g.attributes.position;ig.attributes.uv=g.attributes.uv;const a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([i/n+.03*rd(),-3-rd()*15,2.2+rd()*4.5,rd()*9],i*4);ig.setAttribute('o',new THREE.InstancedBufferAttribute(a,4));ig.instanceCount=n;
   W.ray=new THREE.Mesh(ig,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2,uniforms:Object.assign({},G.U,{cx:W.seaU.cx,k:{value:1}}),vertexShader:'attribute vec4 o;uniform float cx,time;varying vec2 u;varying float q;void main(){u=uv;q=o.w;float x=(fract(o.x-cx/62.)-.5)*62.;float t=1.-uv.y;vec3 p=vec3(cx+x+(position.x*o.z)*(1.+t*1.1)-t*13.,-t*36.,o.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:'varying vec2 u;varying float q;uniform float time,k,gloom;uniform vec3 sunC;void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x);float a=e*pow(u.y,1.5)*smoothstep(1.,.93,u.y)*(.55+.45*sin(time*.5+q*3.))*(.7+.3*sin(u.x*17.+q*5.+time*.35));gl_FragColor=vec4(vec3(.55,.95,.9)*sunC*a*.17*k*(1.-gloom),1.);}'}));W.ray.frustumCulled=false;W.ray.renderOrder=5;R.add(W.ray)}
  // ---- 떠다니는 알갱이
  {const n=260,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=rd();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));W.snow=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:Object.assign({},G.U,{c:{value:V3()},px:{value:1}}),vertexShader:'uniform vec3 c;uniform float time,px;varying float a;varying float y;void main(){vec3 b=vec3(44.,34.,16.);vec3 p=position*b+vec3(sin(time*.2+position.y*30.)*.8,-time*.25+sin(time*.3+position.x*40.)*.5,0.);p=mod(p-c,b)-b*.5+c;p.z=-position.z*14.+4.;y=p.y;a=(.3+.7*fract(position.x*91.))*step(p.y,-.3);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=px*(1.5+3.*fract(position.y*57.))*18./gl_Position.w;}',
    fragmentShader:G.COMMON+'varying float a,y;void main(){float r=length(gl_PointCoord-.5);float d=smoothstep(.5,.1,r);vec3 c=mix(vec3(.6,.8,.8),vec3(.35,.9,1.),smoothstep(-95.,-102.,y));gl_FragColor=vec4(c*d*a*.34,1.);}'}));W.snow.frustumCulled=false;W.snow.renderOrder=6;R.add(W.snow)}
  // ---- 물방울과 반짝이
  {const n=W.PN=240,g=new THREE.BufferGeometry();W.pp=new Float32Array(n*3);W.pc=new Float32Array(n*4);W.ps=new Float32Array(n*2);W.pt=[];for(let i=0;i<n;i++)W.pt.push({l:0});W.pi=0;for(const[k,a,s]of[['position',W.pp,3],['col',W.pc,4],['sz',W.ps,2]]){const b=new THREE.BufferAttribute(a,s);b.usage=THREE.DynamicDrawUsage;g.setAttribute(k,b)}
   W.par=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{px:W.snow.material.uniforms.px},vertexShader:'attribute vec4 col;attribute vec2 sz;uniform float px;varying vec4 c;varying float k;void main(){c=col;k=sz.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=px*sz.x*560./gl_Position.w;}',
    fragmentShader:'varying vec4 c;varying float k;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;if(r>1.)discard;if(k<.5){float e=smoothstep(.55,.95,r)*smoothstep(1.,.93,r);float h=smoothstep(.3,.0,length(p-vec2(-.16,-.18))*1.6);gl_FragColor=vec4(c.rgb*(e*.8+h+.08),e*.3)*c.a;}else if(k<1.5){float s=pow(1.-r,2.)+.35*max(0.,1.-abs(p.x)*16.)*(1.-r)+.35*max(0.,1.-abs(p.y)*16.)*(1.-r);gl_FragColor=vec4(c.rgb*s*1.6,0.)*c.a;}else{float s=smoothstep(1.,.2,r);gl_FragColor=vec4(c.rgb*s,s)*c.a;}}'}));W.par.frustumCulled=false;W.par.renderOrder=8;R.add(W.par)}
};
W.inst=(k,mat,n,geo)=>{const s=geo||G.geo[k],g=new THREE.BufferGeometry();g.index=s.index;for(const a in s.attributes)g.setAttribute(a,s.attributes[a]);const m=new THREE.InstancedMesh(g,mat,n);const f=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);f.usage=THREE.DynamicDrawUsage;m.instanceMatrix.usage=THREE.DynamicDrawUsage;g.setAttribute('fx',f);m.fx=f;m.frustumCulled=false;m.count=0;m.cap=n;return m};
W.flush=m=>{m.instanceMatrix.needsUpdate=true;m.fx.needsUpdate=true};
// k: 0 물방울, 1 반짝이, 2 먹물과 모래
W.p=(x,y,z,vx,vy,s,l,c,k=0,g=0)=>{const p=W.pt[W.pi=(W.pi+1)%W.PN];Object.assign(p,{x,y,z,vx,vy,s,l,m:l,c,k,g,w:Math.random()*9})};
W.burst=(x,y,n,c,k=1,sp=3,s=.3)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,v=sp*(.3+.7*Math.random());W.p(x,y,.6,Math.cos(a)*v,Math.sin(a)*v,s*(.5+Math.random()),.5+Math.random()*.5,c,k)}};
W.update=(dt,cx,cy,hw,hh,dist)=>{const t=G.U.time.value;W.seaU.cx.value=cx;W.snow.material.uniforms.c.value.set(cx,cy,0);W.ray.material.uniforms.k.value=ss(-46,-14,cy);W.ray.visible=cy>-46;W.sky.position.x=cx;W.sky.visible=W.sea.visible=cy>-hh-9;
  for(let i=0;i<W.PN;i++){const p=W.pt[i];if(p.l>0){p.l-=dt;if(!p.k){p.vy=Math.min(p.vy+dt*4,2.6);p.vx*=1-dt*2;p.x+=Math.sin(t*5+p.w)*dt*.35;if(p.y>-.1)p.l=0}else{p.vx*=1-dt*2.2;p.vy*=1-dt*2.2;p.vy-=p.g*dt}p.x+=p.vx*dt;p.y+=p.vy*dt}const a=p.l>0?Math.min(1,p.l/p.m*2):0;W.pp[i*3]=p.x||0;W.pp[i*3+1]=p.y||0;W.pp[i*3+2]=p.z||0;const c=p.c||[1,1,1];W.pc[i*4]=c[0];W.pc[i*4+1]=c[1];W.pc[i*4+2]=c[2];W.pc[i*4+3]=a*(p.k==2?.55:1);W.ps[i*2]=a>0?p.s*(p.k==2?1.6-a*.6:1):0;W.ps[i*2+1]=p.k||0}
  for(const k of['position','col','sz'])W.par.geometry.attributes[k].needsUpdate=true;
  if(Math.hypot(cx-W.snap[0],cy-W.snap[1])>1.5||W.snap[2]!=hw){W.snap=[cx,cy,hw];for(const k in W.dec){const m=W.vis[k],L=W.dec[k];let n=0;const big=k=='wreck'||k=='palace'?24:k=='kelp'?7:3.5;for(const o of L){const e=1+Math.max(0,-o.z)/dist;if(Math.abs(o.x-cx)<hw*e+big&&Math.abs(o.y-cy)<hh*e+big&&n<m.cap){m.setMatrixAt(n,o.m);m.fx.setXYZW(n,0,0,o.c,0);n++}}m.count=n;m.visible=n>0;W.flush(m)}}
};

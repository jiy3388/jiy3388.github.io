# 학교 복도: 형상 하나, 빛 다섯 벌. 반사율 그림 1벌 + 빛 그림 5벌로 나눠 굽는다
import bpy,sys,numpy as np,math,random,time,os,pickle
MODE=sys.argv[1];VARS=[int(c) for c in (sys.argv[2] if len(sys.argv)>2 else '01234')]
R=random.Random(4);bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def lin(h):
    c=np.array([int(h[i:i+2],16) for i in(1,3,5)])/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
G={k:dict(v=[],f=[],m=[]) for k in('floor','near','far','flat','sky')};MATS={};LIGHTS=[]
exec(open('geo.py').read());_mat=mat;SMO={}
_SP=SP;_B=B
def SP(x,y,z,r,c,s=(1,1,1),sub=2,g='rest',jit=0,k='',e=0):
    a=len(G[g]['f']);_SP(x,y,z,r,c,s,sub,g,jit,k,e);SMO.setdefault(g,set()).update(range(a,len(G[g]['f'])))
def B(x,y,z,sx,sy,sz,c,b=.03,g='rest',rz=0,k='',e=0,rx=0,ry=0):
    if b>.00055:return _B(x,y,z,sx,sy,sz,c,b,g,rz,k,e,rx,ry)
    V=np.array([(i*sx/2,j*sy/2,l*sz/2) for i in(-1,1) for j in(-1,1) for l in(-1,1)]);F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];V=xf(V,rx,ry,rz)+np.array([x,y,z+sz/2]);add(V,orient(V,F,np.array([x,y,z+sz/2])),mat(c,k,e),g)
def mat(c,kind='',e=0):
    if kind!='terra':return _mat(c,kind,e)
    k=(c,kind,e)
    if k in MATS:return MATS[k]
    m=bpy.data.materials.new(str(len(MATS)));m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=1;b.inputs['Specular IOR Level'].default_value=0
    g=nt.nodes.new('ShaderNodeNewGeometry');last=None
    def mixc(a,bc,f):
        x=nt.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[7].default_value=(*lin(bc),1);nt.links.new(f,x.inputs[0])
        if isinstance(a,str):x.inputs[6].default_value=(*lin(a),1)
        else:nt.links.new(a,x.inputs[6])
        return x.outputs[2]
    out=c
    for sc_,cc,th in((38,'#a89c88',.16),(52,'#efe9dc',.17),(31,'#7d8a72',.09),(66,'#8d7466',.12)):
        v=nt.nodes.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=sc_;nt.links.new(g.outputs['Position'],v.inputs['Vector']);s=nt.nodes.new('ShaderNodeMath');s.operation='LESS_THAN';s.inputs[1].default_value=th+.06;nt.links.new(v.outputs['Distance'],s.inputs[0]);out=mixc(out,cc,s.outputs[0])
    nt.links.new(out,b.inputs['Base Color']);MATS[k]=m;return m
SKYQ=[]
Y0,Y1,HW,CH=-9.,15.,1.6,3.25
UP,LO='#dadcb2','#98a466';N='near';F='far'
def grp(y):return N if -5.5<y<4.6 else F
# 바닥
for i in range(24):
    y=Y0+i+.5;g='floor' if -6<y<4 else F
    B(0,y,-.2,2*HW,1.,.2,'#d3c8ae',.0004,g,k='terra')
    for x in(-.58,.58):B(x,y,.0004,.012,1.,.0016,'#a48f5c',.0002,g) if g=='floor' else None
    if g=='floor':B(0,y-.5,.0004,2*HW,.012,.0016,'#a48f5c',.0002,g)
# 벽: (y0,y1) 구간을 채우고 구멍은 비운다
def wall(s,y0,y1,z0=0,z1=CH):
    y=y0
    while y<y1-1e-6:
        e=min(y1,y+2.2);g=grp((y+e)/2);x=s*(HW+.1)
        if z0<1.12:B(x,(y+e)/2,z0,.2,e-y+.004,min(z1,1.12)-z0,LO,.0004,g,k='conc')
        if z1>1.12:B(x,(y+e)/2,max(z0,1.12),.2,e-y+.004,z1-max(z0,1.12),UP,.0004,g,k='conc')
        if z0<1.12<z1:B(s*(HW-.012),(y+e)/2,1.10,.03,e-y+.004,.045,'#6f7a3c',.0004,'flat')
        if z0==0:B(s*(HW-.014),(y+e)/2,0,.032,e-y,.11,'#5c4a3a',.005,g)
        y=e
def skyq(x,y,z,w,h,ax='x'):SKYQ.append((x,y,z,w,h,ax))
def exwin(y0,y1):   # 바깥 창(왼쪽 벽)
    s=-1;wall(s,y0,y1,0,.92);wall(s,y0,y1,2.76,CH);L=y1-y0;g=grp((y0+y1)/2);x=-HW-.1;n=max(1,round(L/1.15))
    for z in(.92,2.73):B(x,(y0+y1)/2,z,.24,L,.05,'#f1efe6',.008,g)
    B(-HW+.03,(y0+y1)/2,.9,.2,L+.1,.045,'#e9e4d6',.01,g)
    for i in range(n+1):B(x,y0+L*i/n,.95,.1,.055 if 0<i<n else .09,1.8,'#eceae2',.008,g)
    for i in range(n):B(x,y0+L*(i+.5)/n,.95+1.2,.06,L/n,.04,'#eceae2',.006,g)
    skyq(-HW-.17,(y0+y1)/2,.95,L,1.8)
# 왼쪽(바깥쪽): 창, 칠판 옆은 막힌 벽
for a,b in((-9,-8.5),(-4.95,-4.55),(-1.0,2.75),(6.2,6.6),(10.2,10.6),(14.2,15)):wall(-1,a,b)
for a,b in((-8.5,-4.95),(-4.55,-1.0),(2.75,6.2),(6.6,10.2),(10.6,14.2)):exwin(a,b)
for y in(-4.75,-.75,2.6,6.4,10.4):B(-HW+.06,y,0,.14,.34,CH,UP,.01,grp(y),k='conc');B(-HW+.055,y,0,.17,.37,1.12,LO,.01,grp(y),k='conc')
# 오른쪽(교실쪽)
def door(y0,sign_,dc='#8fb3a6'):
    g=grp(y0+.8);w=1.7;wall(1,y0,y0+w,2.12,CH);x=HW+.07
    for z,h,yy,ww in((0,2.12,y0+.03,.08),(0,2.12,y0+w-.03,.08),(2.06,.08,y0+w/2,w)):B(x-.05,yy,z,.2,ww,h,'#efece2',.01,g)
    for i in(0,1):
        yy=y0+.06+(i+.5)*(w-.12)/2;xx=x+(.03 if i else -.01);ww=(w-.12)/2+.02
        B(xx,yy,0,.045,ww,.95,dc,.01,g);B(xx,yy,1.95,.045,ww,.11,dc,.01,g)
        for q in(-1,1):B(xx,yy+q*(ww/2-.055),.95,.045,.11,1.,dc,.008,g)
        B(xx-.03,yy+(.3 if i else -.3),.95,.03,.04,.26,'#e8e4d8',.008,g);skyq(HW+.09,yy,.95,ww-.2,1.,'r')
        B(xx-.006,yy,.25,.04,ww-.24,.5,'#7fa396',.012,g)
    B(HW-.18,y0+w-.1,2.2,.34,.035,.2,'#2e6f5a',.012,g);TX(sign_,HW-.18,y0+w-.125,2.3,.13,'#ffffff',0,.012)
def cwin(y0,y1):
    wall(1,y0,y1,0,1.35);wall(1,y0,y1,2.5,CH);L=y1-y0;g=grp((y0+y1)/2);n=max(1,round(L/.95))
    for z in(1.35,2.46):B(HW+.06,(y0+y1)/2,z,.2,L,.045,'#efece2',.008,g)
    for i in range(n+1):B(HW+.06,y0+L*i/n,1.38,.09,.05,1.1,'#efece2',.006,g)
    skyq(HW+.12,(y0+y1)/2,1.38,L,1.1,'r')
D_=((-8.2,'1-1'),(-3.6,'1-2'),(4.7,'1-3'),(11.6,'1-4'))
for a,b in((-9,-8.2),(-6.5,-6.2),(-4.,-3.6),(-1.9,-1.6),(-.2,4.7),(6.4,6.7),(9.3,11.6),(13.3,15)):wall(1,a,b)
for a,b in((-6.2,-4.),(-1.6,-.2),(6.7,9.3)):cwin(a,b)
for y,t in D_:door(y,t)
# 천장
for i in range(12):
    y=Y0+i*2+1;g=grp(y);B(0,y,CH,2*HW+.4,2.,.1,'#f3f2ec',.0004,g)
    for q in(-1.16,-.58,.58,1.16):B(q,y,CH-.006,.014,2.,.008,'#c9c8c0',.0005,'flat')
    for q in(-1,-.4,.2,.8):B(0,y+q,CH-.006,2*HW,.014,.008,'#c9c8c0',.0005,'flat')
PAN=[-7.7,-5.3,-2.9,-.5,1.9,4.3,6.7,9.1,11.5,13.9]
for y in PAN:B(0,y,CH-.045,.62,1.24,.05,'#e4e6e4',.008,grp(y))
# 끝벽: 유리문
def endw(y,d):
    g=F
    for s in(-1,1):B(s*(HW-.33+.04),y,0,.74,.2,2.3,UP,.001,g,k='conc')
    B(0,y,2.3,2*HW+.2,.2,CH-2.3,UP,.001,g,k='conc')
    for s in(-1,1):
        B(s*.53,y,0,1.02,.08,.28,'#566a72',.01,g);B(s*.53,y,2.12,1.02,.08,.18,'#566a72',.01,g)
        for q in(-1,1):B(s*.53+q*.46,y,.28,.1,.08,1.86,'#566a72',.01,g)
        B(s*.12,y-d*.07,.95,.03,.05,.4,'#d9dcdc',.01,g)
    skyq(0,y+d*.02,.28,2.0,1.86,'y')
endw(Y1,1);endw(Y0,-1)
B(0,Y1-.18,2.36,.56,.07,.24,'#1d8a55',.02,F);TX('비상구',0,Y1-.222,2.48,.15,'#eafff2',0,.01,e=1.5)
# AED 보관함(왼쪽 벽, 칠판 옆)
ay=1.75;B(-HW+.13,ay,1.12,.26,.44,.52,'#fbfbf8',.025,N);B(-HW+.262,ay,1.2,.02,.33,.30,'#dfe9ee',.01,N);B(-HW+.268,ay,1.24,.02,.2,.2,'#d9382e',.02,N)
TX('AED',-HW+.275,ay,1.565,.10,'#d9382e',90,.01);CY(-HW+.14,ay,1.64,.075,.02,'#e9e9e6',16,g=N);CY(-HW+.14,ay,1.66,.055,.09,'#ff3a2a',14,.045,g='flat',e=2);SP(-HW+.14,ay,1.75,.045,'#ff3a2a',(1,1,.7),2,g='flat',e=2)
B(-HW+.02,ay,1.86,.03,.42,.24,'#d9382e',.01,N);TX('AED',-HW+.04,ay,1.98,.14,'#ffffff',90,.01)
for q in((0,.0),(.035,.03),(-.035,.03)):SP(-HW+.285,ay+q[0],1.33+q[1],.036,'#ffffff',(.25,1,1),1,g='flat')
# 화이트보드(오른쪽 벽)
wy=2.05;B(HW-.03,wy,1.0,.05,1.75,1.05,'#c9ced2',.015,N);B(HW-.058,wy,1.045,.012,1.66,.96,'#fdfdfb',.004,N);B(HW-.1,wy,.98,.12,1.0,.03,'#b9bec2',.008,N)
for yy,zz,c in((.95,1.86,'#e84a4a'),(1.2,1.70,'#3f86d8'),(1.5,1.88,'#f3b53a'),(1.86,1.72,'#4aa86a'),(2.1,1.88,'#8a5fc8'),(1.36,1.42,'#e84a4a'),(2.0,1.36,'#3f86d8')):CY(HW-.066,yy+.5,zz,.034,.022,c,14,g='flat',ry=-90)
for yy,zz,w,h,c in((1.2,1.45,.30,.36,'#fff3b8'),(1.5,1.6,.28,.36,'#d9ecff'),(1.86,1.44,.32,.3,'#ffdfe6')):B(HW-.069,yy+.5,zz-.12,.006,w*.8,h*.9,c,.002,N)
TX('축제 안내',HW-.068,2.62,1.60,.085,'#2458b8',-90,.004);TX('오늘!',HW-.068,2.62,1.48,.10,'#d8432c',-90,.004)
for i,c in enumerate(('#2458b8','#d8432c','#22252c')):CY(HW-.1,1.8+i*.17,1.022,.011,.13,c,8,g=N,rx=90)
# 시계
CY(HW-.02,3.7,2.55,.19,.035,'#f0eee6',28,g=N,ry=-90);CY(HW-.052,3.7,2.55,.165,.008,'#fbfaf4',28,g=N,ry=-90)
B(HW-.066,3.7,2.55,.006,.014,.13,'#22252c',.001,'flat');B(HW-.066,3.66,2.54,.006,.09,.018,'#22252c',.001,'flat')
# 게시판
B(HW-.03,10.4,1.15,.05,1.9,1.15,'#a8794f',.015,F);B(HW-.058,10.4,1.2,.012,1.78,1.05,'#4c8f74',.004,F)
for i in range(8):B(HW-.07,9.72+(i%4)*.45,1.28+(i//4)*.5,.006,.34,.4,('#fff3b8','#ffdfe6','#d9ecff','#ffffff','#e4f4d8','#ffe3c2')[i%6],.002,F)
# 포스터
def poster(x,y,z,s,w,h,bg,t1,c1,t2,c2,g,rz=0):
    X=x-s*.012;B(X,y,z,.012,w,h,bg,.003,g);f=side(s);TX(t1,X-s*.011,y,z+h*.70,h*.24,c1,f,.004);TX(t2,X-s*.011,y,z+h*.34,h*.13,c2,f,.004)
poster(-HW,.42,1.25,-1,.5,.7,'#ffcf3f','축제','#d8302c','오늘 하루','#5a2a10',N);poster(-HW,2.38,1.25,-1,.34,.46,'#fdfdfb','걸어요','#2f7d5a','복도에서는','#33415f',N)
poster(HW,.25,1.22,1,.42,.58,'#ff8fa8','축제','#ffffff','같이 가요','#7a1f3a',N);poster(HW,4.2,1.25,1,.44,.6,'#58b6e8','공연','#ffffff','오후 3시','#0f3a6b',N)
poster(HW,-1.72,1.2,1,.2,.3,'#fdfdfb','금','#d8302c','뛰기','#33415f',N)
# 소화전, 정수기, 화분, 신발장, 의자
B(-HW+.12,6.42+.6,.55,.2,.62,.8,'#c93b30',.02,F);TX('소화전',-HW+.226,7.02,1.1,.14,'#ffffff',90,.006);CY(-HW+.22,7.02,1.42,.045,.03,'#ff4a36',14,g='flat',ry=90,e=2)
B(-HW+.24,3.9,0,.36,.36,1.18,'#e9ecee',.03,N);B(-HW+.425,3.9,.75,.02,.26,.3,'#39424c',.01,N);CY(-HW+.44,3.9,.83,.02,.05,'#3f86d8',8,g='flat');B(-HW+.44,3.9,.7,.1,.24,.03,'#aeb5ba',.008,N)
def plant(x,y,s,g):
    CY(x,y,0,.14*s,.28*s,'#d9d2c4',14,.17*s,g=g);CY(x,y,.275*s,.155*s,.01,'#4a382c',14,g=g)
    for i in range(16):
        a=i*2.399;r=(.10+.16*(i/16))*s;SP(x+math.cos(a)*r,y+math.sin(a)*r,(.42+.55*(1-i/16)+.1*math.sin(i*3))*s,.13*s,('#3f8a4d','#5aa24f','#2f7443')[i%3],(1,1,.55),1,g=g,jit=.08)
plant(-HW+.26,3.0,1.05,N);plant(HW-.26,3.25,.9,N);plant(-HW+.28,-4.75+.5,1.1,N);plant(HW-.28,14.4,1.2,F);plant(-HW+.28,14.4,1.2,F)
for i in range(3):
    y=7.25+i*.75;B(HW-.17,y,0,.32,.72,1.02,'#d8c29a',.012,F,k='wood')
    for a in range(3):
        for b in range(3):B(HW-.325,y-.23+a*.23,.08+b*.31,.03,.2,.27,'#6b5236',.004,F);SP(HW-.33,y-.23+a*.23,.13+b*.31,.055,R.choice(('#f4f1ea','#3f86d8','#e2452f','#33343c','#f3b53a')),(.6,1.2,.7),1,g=F)
B(HW-.2,-5.1,.0,.36,.9,1.7,'#b9c4c9',.02,N);TX('청소 도구',HW-.386,-5.1,1.35,.12,'#33415f',-90,.006)
B(-HW+.22,-2.8,.38,.34,1.5,.05,'#d08a4a',.012,N,k='wood')
for q in(-.65,.65):B(-HW+.22,-2.8+q,0,.3,.05,.38,'#6d7076',.01,N)
# 축제 깃발 줄과 풍선
FC_=('#e8574a','#f3b53a','#3f86d8','#4aa86a','#f07fa0','#fff6e0')
def bunting(y,z,sag,off=0):
    n=13;L=[(-HW+.02+(2*HW-.04)*i/n,z-sag*(1-(2*i/n-1)**2)) for i in range(n+1)]
    for (a,za),(b,zb) in zip(L,L[1:]):
        l=math.hypot(b-a,zb-za);B((a+b)/2,y,(za+zb)/2,l,.008,.008,'#f4efe2',.001,'flat',ry=-math.degrees(math.atan2(zb-za,b-a)));m=(a+b)/2;zz=(za+zb)/2
        PR(m,y+.004,zz,((-.085,0),(.085,0),(0,-.17)),.004,FC_[(L.index((a,za))+off)%6],g='flat')
for i,(y,z,s) in enumerate(((.9,3.12,.26),(3.,3.12,.26),(5.4,3.12,.24),(8.2,3.12,.26),(11.2,3.12,.26),(-7.6,3.12,.24))):bunting(y,z,s,i*2)
def balloons(x,y,z,g,cs):
    g0=g;g='flat'
    for i,c in enumerate(cs):
        a=i*2.2;SP(x+.10*math.cos(a)*(1 if x<0 else -1)*1.,y+.17*math.sin(a),z+.09*math.cos(a*1.3),.125,c,(1,1,1.15),3 if g0==N else 2,g=g)
    for i in range(3):B(x,y+(i-1)*.03,z-.62,.004,.004,.55,'#f4efe2',.0005,'flat')
balloons(HW-.2,2.95,2.35,N,('#f07fa0','#fff1c8','#e8574a','#f3b53a'));balloons(-HW+.22,2.5,2.45,N,('#58b6e8','#fff1c8','#3f86d8','#8fd6b8'));balloons(HW-.2,6.6,2.2,F,('#4aa86a','#f3b53a','#fff1c8'));balloons(HW-.2,-1.72,2.1,N,('#f07fa0','#58b6e8','#fff1c8'));balloons(-HW+.2,-4.75,2.1,N,('#e8574a','#f3b53a','#fff1c8'))
# ---------- 빛 ----------
# 하늘 위/아래, 세기, 해(세기, 고도, 방위, 색), 등(세기,색), 노출, 교실창 색
V=[dict(sky=('#8ec5f5','#eaf6ff'),k=1.0,sun=(4.6,34,28,'#ffe3b8'),pan=(5,'#fff6e6'),ex=.80,room='#e9f0e6',bd=.5),
   dict(sky=('#6fb4f2','#dff1ff'),k=1.15,sun=(5.2,52,-18,'#fff4dc'),pan=(10,'#fffaf0'),ex=.68,room='#f2f2e6',bd=.5),
   dict(sky=('#7d8d9c','#b9c6cf'),k=.62,sun=None,pan=(26,'#fff0d2'),ex=.9,room='#ffeec4',bd=2.),
   dict(sky=('#e98a5a','#ffd08a'),k=.62,sun=(11,21,24,'#ff9a4a'),pan=(0,'#ffffff'),ex=1.0,room='#c98f6c',bd=2.5),
   dict(sky=('#101a3c','#2a3a6e'),k=.22,sun=None,pan=(0,'#ffffff'),ex=1.15,room='#0d1226',bd=10.)]
OB={}
for g in('floor','near','far','flat'):
    q=G[g];me=bpy.data.meshes.new(g);me.from_pydata(q['v'],[],q['f']);ms=list(dict.fromkeys(q['m']));ix={m:i for i,m in enumerate(ms)}
    for m in ms:me.materials.append(m)
    me.polygons.foreach_set('material_index',[ix[m] for m in q['m']]);me.polygons.foreach_set('use_smooth',[i in SMO.get(g,()) for i in range(len(q['f']))]);me.update();o=bpy.data.objects.new(g,me);sc.collection.objects.link(o);OB[g]=o
# 칠판 대역(그림자용)
def prox(x,y,z,sx,sy,sz):bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+sz/2));o=bpy.context.object;o.scale=(sx,sy,sz);o.name='prox'
prox(0,.06,.78,2.2,.09,1.3);prox(-.62,.06,.08,.07,.06,.8);prox(.62,.06,.08,.07,.06,.8);prox(-.62,.06,.05,.07,.8,.07);prox(.62,.06,.05,.07,.8,.07)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');se=nt.nodes.new('ShaderNodeSeparateXYZ');mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';nt.links.new(tc.outputs['Generated'],se.inputs[0]);nt.links.new(se.outputs[2],mx.inputs[0]);nt.links.new(mx.outputs[2],bg.inputs[0])
LO_=[]
def light(v):
    global LO_
    for o in LO_:bpy.data.objects.remove(o)
    LO_=[];q=V[v];mx.inputs[6].default_value=(*lin(q['sky'][1]),1);mx.inputs[7].default_value=(*lin(q['sky'][0]),1);bg.inputs[1].default_value=q['k']*1.6
    def add_(l,loc,rot):o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=rot;sc.collection.objects.link(o);LO_.append(o)
    if q['sun']:
        l=bpy.data.lights.new('s','SUN');e,el,az,c=q['sun'];l.energy=e;l.angle=.012;l.color=lin(c);import mathutils
        d=mathutils.Vector((math.cos(math.radians(el))*math.cos(math.radians(az)),math.cos(math.radians(el))*math.sin(math.radians(az)),-math.sin(math.radians(el))));add_(l,(0,0,5),d.to_track_quat('-Z','Y').to_euler())
    if q['pan'][0]:
        for y in PAN:l=bpy.data.lights.new('p','AREA');l.shape='RECTANGLE';l.size=.6;l.size_y=1.2;l.energy=q['pan'][0]*1.7;l.color=lin(q['pan'][1]);add_(l,(0,y,CH-.055),(0,0,0))
    # 창으로 드는 하늘빛(빨리 모이도록)
    for x,y,z,wd,h,ax in SKYQ:
        if ax=='x':l=bpy.data.lights.new('w','AREA');l.shape='RECTANGLE';l.size=h;l.size_y=wd;l.energy=q['k']*wd*h*11;l.color=(lin(q['sky'][0])+lin(q['sky'][1]))/2;add_(l,(x+.22,y,z+h/2),(0,-math.pi/2,0))
        if ax=='y':l=bpy.data.lights.new('w','AREA');l.shape='RECTANGLE';l.size=wd;l.size_y=h;l.energy=q['k']*wd*h*9;l.color=(lin(q['sky'][0])+lin(q['sky'][1]))/2;s=1 if y>0 else -1;add_(l,(x,y-s*.2,z+h/2),(s*math.pi/2*(-1),0,0))
    l=bpy.data.lights.new('b','AREA');l.shape='RECTANGLE';l.size=2.;l.size_y=1.14;l.energy=q['bd']*3;l.color=lin('#dfe9ff');add_(l,(0,-.02,1.42),(math.pi/2,0,0))
    if v==4:
        for loc,c,e,r in(((0,Y1-.5,2.35),'#3dff9a',9,.15),((-HW+.35,ay-.05,1.75),'#ff3a22',2.6,.05),((-HW+.4,7.02,1.45),'#ff3a22',2,.05),((0,11.5,CH-.2),'#cfe0ff',16,.3)):
            l=bpy.data.lights.new('p','POINT');l.energy=e*1.6;l.color=lin(c);l.shadow_soft_size=r;add_(l,loc,(0,0,0))
sc.render.engine='CYCLES';sc.view_settings.view_transform='Filmic';sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=6;sc.cycles.use_denoising=True
print({g:sum(len(f)-2 for f in q['f']) for g,q in G.items()},flush=True)
if MODE=='view':
    cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);sc.collection.objects.link(co);sc.camera=co;cd.sensor_fit='VERTICAL';cd.sensor_height=24
    back=os.environ.get('BACK')
    if back:co.location=(0,-.4,1.6);co.rotation_euler=(math.radians(86),0,math.pi);cd.lens=12/math.tan(math.radians(33))
    else:co.location=(0,-5.9,2.45);co.rotation_euler=(math.radians(90-11.5),0,0);cd.lens=12/math.tan(math.radians(25))
    for v in VARS:
        light(v);sc.view_settings.exposure=math.log2(V[v]['ex']);sc.cycles.samples=20;sc.render.resolution_x=360;sc.render.resolution_y=780
        for m in MATS.values():pass
        sc.render.filepath=os.path.abspath(f'v_cor{"b" if back else ""}{v}.png');bpy.ops.render.render(write_still=True)
def atrous(im,pos,nor,it=5,sp=.05,sl=.55):
    """위치와 법선을 따라가며 빛만 부드럽게"""
    H,W,_=im.shape;K=[1/16,1/4,3/8,1/4,1/16];x=im.astype(np.float32);ok=(np.abs(nor).sum(-1)>.1)
    for i in range(it):
        st=1<<i;acc=np.zeros_like(x);ws=np.zeros((H,W),np.float32);lx=np.log(x.mean(-1)+.02);sg=sl*(.75**i)
        for a in range(5):
            for b in range(5):
                dy,dx=(a-2)*st,(b-2)*st;f=lambda q:np.roll(q,(dy,dx),(0,1));pp=((pos-f(pos))**2).sum(-1);nn=np.clip((nor*f(nor)).sum(-1),0,1);w=K[a]*K[b]*np.exp(-pp/(2*(sp*st)**2)-np.abs(lx-f(lx))/sg)*nn**16*f(ok)
                acc+=f(x)*w[...,None];ws+=w
        x=np.where((ws>1e-5)[...,None],acc/np.maximum(ws,1e-6)[...,None],x)
    return x
def bake():
    import bmesh
    from PIL import Image
    t0=time.time();bk=sc.render.bake;bk.use_clear=True;vl=bpy.context.view_layer;out={};SZ=dict(floor=(1024,2048),near=(2048,2048),far=(2048,2048))
    def act(o):
        for q in list(sc.collection.objects):q.select_set(False)
        o.select_set(True);vl.objects.active=o
    def target(me,im):
        for m in me.materials:t=m.node_tree.nodes.get('BK') or m.node_tree.nodes.new('ShaderNodeTexImage');t.name='BK';t.image=im;m.node_tree.nodes.active=t
    def run(o,W,H,spp,mar,**k):
        im=bpy.data.images.new('x',W,H,alpha=True,float_buffer=True);im.colorspace_settings.name='Non-Color';target(o.data,im);act(o);sc.cycles.samples=spp;bk.margin=mar;bpy.ops.object.bake(target='IMAGE_TEXTURES',**k);p=np.zeros(W*H*4,np.float32);im.pixels.foreach_get(p);bpy.data.images.remove(im);return p.reshape(H,W,4)[::-1,:,:3].copy()
    for g in('floor','near','far'):
        o=OB[g];me=o.data=o.data.copy();o.scale=(1,1,1);n=len(me.polygons);nr=np.zeros(n*3);me.polygons.foreach_get('normal',nr);nr=nr.reshape(-1,3);ce=np.zeros(n*3);me.polygons.foreach_get('center',ce);ce=ce.reshape(-1,3)
        ax=np.abs(ce[:,0]);ou=nr[:,0]*np.sign(ce[:,0])
        kill=(nr[:,2]<-.8)&(ce[:,2]<.06)|(ou>.8)&(ax>HW-.16)|(nr[:,2]>.8)&(ce[:,2]>CH)|(np.abs(nr[:,1])>.8)&(ce[:,2]<-.001)|(nr[:,1]>.8)&(ce[:,1]>Y1-.12)|(nr[:,1]<-.8)&(ce[:,1]<Y0+.0)|(ax>HW+.19)
        if g=='floor':kill|=nr[:,2]<.5
        bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in np.where(kill)[0]],context='FACES');bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bm.to_mesh(me);bm.free()
        uv=me.uv_layers.new(name='uv');W,H=SZ[g]
        if g=='floor':
            for lp in me.loops:v=me.vertices[lp.vertex_index].co;uv.data[lp.index].uv=((v.x+HW)/(2*HW)*.99+.005,(v.y+6)/10*.996+.002)
        else:
            bpy.context.view_layer.objects.active=o;act(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0,scale_to_bounds=False,correct_aspect=False);bpy.ops.object.mode_set(mode='OBJECT')
            uv=me.uv_layers['uv'];nl=len(me.loops);u=np.zeros(nl*2);uv.data.foreach_get('uv',u);u=u.reshape(-1,2);nf=len(me.polygons);no=np.zeros(nf*3);me.polygons.foreach_get('normal',no);no=no.reshape(-1,3);ce=np.zeros(nf*3);me.polygons.foreach_get('center',ce);ce=ce.reshape(-1,3);lt=np.zeros(nf,int);me.polygons.foreach_get('loop_total',lt)
            k=np.ones(nf);k[no[:,1]>.5]*=.5;y=ce[:,1]
            if g=='near':k[(y>-.5)]*=1.7;k[(no[:,2]<-.5)&(ce[:,2]>3)]*=.6;k[(y>.8)&(y<3.2)&(np.abs(ce[:,0])>1.2)&(ce[:,2]>.9)&(ce[:,2]<2.4)]*=1.4
            else:k[y<0]*=.45;k[y>9]*=.7
            uv.data.foreach_set('uv',(u*np.repeat(k,lt)[:,None]).reshape(-1))
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0014,shape_method='AABB');bpy.ops.object.mode_set(mode='OBJECT');uv=me.uv_layers['uv']
        alb=run(o,W,H,8,6,type='DIFFUSE',pass_filter={'COLOR'});a=np.clip(alb,0,1)**(1/2.2);Image.fromarray((a*255+.5).astype(np.uint8)).save(f'ck_{g}_a.png');w,h=W//2,H//2
        pos=run(o,w,h,1,3,type='POSITION');nor=run(o,w,h,1,3,type='NORMAL',normal_space='OBJECT')*2-1;out[g]=(pos,nor)
        n=len(me.loops);u=np.zeros(n*2);uv.data.foreach_get('uv',u);vi=np.zeros(n,int);me.loops.foreach_get('vertex_index',vi);co=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);me.calc_loop_triangles();tr=np.zeros(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',tr)
        P=np.round(np.stack([co[vi][:,0],co[vi][:,2],-co[vi][:,1]],1)*2000).astype(np.int16);A=np.concatenate([P,np.round(np.clip(u.reshape(-1,2),0,1)*65535).astype(np.uint16).view(np.int16)],1);np.savez_compressed(f'ck_{g}.npz',A=A,t=tr);print(g,'준비',round(time.time()-t0),flush=True)
    fo=OB['flat'];act(fo);me=fo.data=fo.data.copy();FC={}
    M=json.load(open('ck_M.json')) if os.path.exists('ck_M.json') else {}
    for v in VARS:
        light(v);ex=V[v]['ex']
        for g in('floor','near','far'):
            W,H=SZ[g];L=run(OB[g],W//2,H//2,int(os.environ.get('SPP','64')),3,type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'})*ex;np.save(f'ck_raw_{g}{v}.npy',L.astype(np.float16));L=atrous(np.maximum(L,0),*out[g]);m=float(np.percentile(L.max(-1),99.8))*1.05;M[f'{g}{v}']=round(m,4);e=np.sqrt(np.clip(L/m,0,1));Image.fromarray((e*255+np.random.rand(*e.shape)).clip(0,255).astype(np.uint8)).save(f'ck_{g}_l{v}.png');print(v,g,round(m,2),round(time.time()-t0),flush=True)
        act(fo);ca=me.color_attributes.get('c') or me.color_attributes.new('c','FLOAT_COLOR','CORNER');me.color_attributes.active_color=ca;sc.cycles.samples=40
        for m in me.materials:
            t=m.node_tree.nodes.get('BK')
            if t:m.node_tree.nodes.remove(t)
        bpy.ops.object.bake(type='COMBINED',target='VERTEX_COLORS');n=len(me.loops);c=np.zeros(n*4);ca.data.foreach_get('color',c);np.save(f'ck_flat{v}.npy',(c.reshape(-1,4)[:,:3]*ex).astype(np.float32));json.dump(M,open('ck_M.json','w'));print(v,'flat',round(time.time()-t0),flush=True)
    n=len(me.loops);vi=np.zeros(n,int);me.loops.foreach_get('vertex_index',vi);co=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);me.calc_loop_triangles();tr=np.zeros(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',tr);np.savez_compressed('ck_flat.npz',p=co[vi],t=tr);json.dump(dict(sky=SKYQ,V=V),open('ck_sky.json','w'));print('끝',round(time.time()-t0),flush=True)
import json
if MODE=='bake':bake()

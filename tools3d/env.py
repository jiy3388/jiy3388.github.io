import bpy,sys,numpy as np,math,random,time,os
CH=sys.argv[1];VAR=int(sys.argv[2]);MODE=sys.argv[3] if len(sys.argv)>3 else 'view'
LEN=40.;R=random.Random(CH+str(VAR))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def lin(h):
    c=np.array([int(h[i:i+2],16) for i in(1,3,5)])/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# ---------- 형상 모으기 ----------
G={k:dict(v=[],f=[],m=[]) for k in('road','rest','flat')};MATS={};LIGHTS=[]
def mat(c,kind='',e=0):
    k=(c,kind,e)
    if k in MATS:return MATS[k]
    m=bpy.data.materials.new(str(len(MATS)));m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];col=lin(c);b.inputs['Roughness'].default_value=1;b.inputs['Specular IOR Level'].default_value=0;b.inputs['Base Color'].default_value=(*col,1)
    if e:b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=e
    if kind:
        g=nt.nodes.new('ShaderNodeNewGeometry')
        if kind=='brick':
            t=nt.nodes.new('ShaderNodeTexBrick');cm=nt.nodes.new('ShaderNodeCombineXYZ');sp=nt.nodes.new('ShaderNodeSeparateXYZ');ad=nt.nodes.new('ShaderNodeMath');nt.links.new(g.outputs['Position'],sp.inputs[0]);nt.links.new(sp.outputs[0],ad.inputs[0]);nt.links.new(sp.outputs[1],ad.inputs[1]);nt.links.new(ad.outputs[0],cm.inputs[0]);nt.links.new(sp.outputs[2],cm.inputs[1]);nt.links.new(cm.outputs[0],t.inputs['Vector'])
            t.inputs['Scale'].default_value=1;t.inputs['Brick Width'].default_value=.42;t.inputs['Row Height'].default_value=.17;t.inputs['Mortar Size'].default_value=.013;t.inputs['Color1'].default_value=(*col,1);t.inputs['Color2'].default_value=(*(col*.72),1);t.inputs['Mortar'].default_value=(*(col*.45+.05),1);nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
        else:
            sca,amt=dict(asph=(9,.1),grass=(1.6,.3),dirt=(4,.2),conc=(5,.09),wood=(3,.25),snow=(.5,.1))[kind];n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sca;n.inputs['Detail'].default_value=6;nt.links.new(g.outputs['Position'],n.inputs['Vector']);r=nt.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=.3;r.inputs[2].default_value=.7;r.inputs[3].default_value=1-amt;r.inputs[4].default_value=1+amt;nt.links.new(n.outputs[0],r.inputs[0]);x=nt.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[6].default_value=(*col,1);nt.links.new(r.outputs[0],x.inputs[7]);nt.links.new(x.outputs[2],b.inputs['Base Color'])
    MATS[k]=m;return m
def add(v,f,m,g='rest'):
    q=G[g];o=len(q['v']);q['v']+= [tuple(map(float,a)) for a in v];q['f']+=[tuple(i+o for i in a) for a in f];q['m']+=[m]*len(f)
def B(x,y,z,sx,sy,sz,c,b=.03,g='rest',rz=0,k='',e=0,rx=0,ry=0):
    """x,y 중심 / z 바닥, 모서리를 깎은 상자"""
    hx,hy,hz=sx/2,sy/2,sz/2;b=min(b,hx*.45,hy*.45,hz*.45);V=[];I={}
    for i in(-1,1):
        for j in(-1,1):
            for l in(-1,1):
                for a in range(3):
                    p=[i*(hx-b),j*(hy-b),l*(hz-b)];p[a]=[i*hx,j*hy,l*hz][a];I[i,j,l,a]=len(V);V.append(p)
    F=[]
    for a in range(3):
        o=[q for q in range(3) if q!=a]
        for s in(-1,1):
            r=[]
            for u,w in((-1,-1),(1,-1),(1,1),(-1,1)):
                t=[0,0,0];t[a]=s;t[o[0]]=u;t[o[1]]=w;r.append(I[(*t,a)])
            F.append(r)
    for a in range(3):   # 모서리 띠
        o=[q for q in range(3) if q!=a]
        for u in(-1,1):
            for w in(-1,1):
                r=[]
                for s,q in((-1,o[0]),(1,o[0]),(1,o[1]),(-1,o[1])):
                    t=[0,0,0];t[a]=s;t[o[0]]=u;t[o[1]]=w;r.append(I[(*t,q)])
                F.append(r)
    for i in(-1,1):
        for j in(-1,1):
            for l in(-1,1):F.append([I[i,j,l,0],I[i,j,l,1],I[i,j,l,2]])
    V=np.array(V);V=xf(V,rx,ry,rz)+np.array([x,y,z+hz]);F=orient(V,F,np.array([x,y,z+hz]));add(V,F,mat(c,k,e),g)
def xf(V,rx=0,ry=0,rz=0):
    for a,d in((0,rx),(1,ry),(2,rz)):
        if d:
            c,s=math.cos(math.radians(d)),math.sin(math.radians(d));o=[i for i in range(3) if i!=a];
            if a==1:s=-s
            W=V.copy();W[:,o[0]]=V[:,o[0]]*c-V[:,o[1]]*s;W[:,o[1]]=V[:,o[0]]*s+V[:,o[1]]*c;V=W
    return V
def orient(V,F,c):
    o=[]
    for f in F:
        p=V[list(f)];n=np.cross(p[1]-p[0],p[2]-p[0]);o.append(f if n@(p.mean(0)-c)>0 else f[::-1])
    return o
def CY(x,y,z,r,h,c,n=10,r2=None,g='rest',k='',e=0,ax=2,rx=0,ry=0,rz=0,capz=True):
    r2=r if r2 is None else r2;V=[]
    for rr,zz in((r,0),(r2,h)):
        for i in range(n):a=i/n*math.tau;V.append((rr*math.cos(a),rr*math.sin(a),zz))
    V=np.array(V);F=[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)]
    if capz:F+=[list(range(n))[::-1],list(range(n,2*n))]
    V=xf(V,rx,ry,rz)+np.array([x,y,z]);F=orient(V,F,V.mean(0));add(V,F,mat(c,k,e),g)
def SP(x,y,z,r,c,s=(1,1,1),sub=2,g='rest',jit=0,k='',e=0):
    import bmesh
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);V=np.array([v.co for v in bm.verts]);F=[[v.index for v in f.verts] for f in bm.faces];bm.free()
    if jit:V=V*(1+np.array([R.uniform(-jit,jit) for _ in V])[:,None])
    add(V*np.array(s)*r+np.array([x,y,z]),F,mat(c,k,e),g)
def PR(x,y,z,pts,d,c,rz=0,g='rest',k='',ax='y'):
    """단면(xz) 다각형을 y로 d만큼 밀어낸다"""
    n=len(pts);V=np.array([(p[0],-d/2,p[1]) for p in pts]+[(p[0],d/2,p[1]) for p in pts]);F=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)];V=xf(V,rz=rz)+np.array([x,y,z]);add(V,orient(V,F,V.mean(0)),mat(c,k),g)
FNT={}
def TX(s,x,y,z,h,c,rz=0,d=.04,g='flat',font='bhs',e=0,flat=1):
    cu=bpy.data.curves.new('t','FONT');cu.body=s;FNT.setdefault(font,bpy.data.fonts.load(os.path.abspath(f'fonts/{font}.ttf')) if font not in FNT else FNT[font]);cu.font=FNT[font];cu.size=h*1.15;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=d/2;cu.resolution_u=2
    o=bpy.data.objects.new('t',cu);sc.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));V=np.array([v.co for v in me.vertices]);F=[list(p.vertices) for p in me.polygons if p.normal.z>-.5]
    V=np.stack([V[:,0],-V[:,2],V[:,1]],1);V=xf(V,rz=rz)+np.array([x,y,z]);add(V,F,mat(c,'',e),g);bpy.data.objects.remove(o)
def lamp(x,y,z,p,c,r=.15):LIGHTS.append((x,y,z,p,c,r))
W='rest'
# ---------- 소품 ----------
def side(s):return -90 if s>0 else 90    # 도로를 바라보는 회전
def wire(x,y0,y1,z,sag,c='#15161c'):
    n=8;pts=[(y0+(y1-y0)*i/n,z-sag*(1-(2*i/n-1)**2)) for i in range(n+1)]
    for (a,za),(b,zb) in zip(pts,pts[1:]):
        L=math.hypot(b-a,zb-za);B(x,(a+b)/2,(za+zb)/2-.012,.024,L,.024,c,.002,'flat',rx=math.degrees(math.atan2(zb-za,b-a)))
def pole(x,y,s,lampc=None):
    CY(x,y,0,.13,7.2,'#8d8f95',10,.1,k='conc');
    for z in(6.6,6.1):B(x,y,z,1.5,.1,.1,'#5c6068')
    for dx in(-.6,-.2,.2,.6):CY(x+dx,y,6.7,.04,.14,'#d8d3c6',6)
    CY(x-s*.32,y,5.1,.2,.62,'#6d7480',10);B(x,y,1.2,.3,.3,.55,'#e8b93c',.02)
    if lampc:
        B(x-s*.75,y,5.42,1.3,.08,.08,'#4c5058');B(x-s*1.45,y,5.32,.5,.24,.12,'#3b3f47');B(x-s*1.45,y,5.29,.42,.18,.04,lampc,.01,'flat',e=1);lamp(x-s*1.45,y,5.0,520,lampc)
def pot(x,y,s=1,c='#b5563b'):CY(x,y,0,.17*s,.3*s,c,9,.22*s);SP(x,y,.52*s,.28*s,'#3f8a4d',(1,1,1.1),1,jit=.12)
def tree(x,y,s=1,c='#3f8f55'):
    CY(x,y,0,.13*s,1.7*s,'#6b4a35',7,.09*s)
    for dx,dy,dz,r in((0,0,2.5,.95),(.5,.2,2.1,.65),(-.5,-.1,2.2,.7),(.1,-.4,3.0,.6)):SP(x+dx*s,y+dy*s,dz*s,r*s,c,(1,1,.88),2,jit=.05)
def pine(x,y,s=1,c='#2f6b4f'):
    CY(x,y,0,.12*s,.9*s,'#6b4a35',7)
    for i,(z,r,h) in enumerate(((.7,1.05,1.3),(1.4,.85,1.2),(2.1,.62,1.1),(2.8,.38,.9))):CY(x,y,z*s,r*s,h*s,c,9,.03*s,rz=i*17)
def window(x,y,z,s,w,h,lit,fr='#e9e6de'):
    # x: 벽 표면
    B(x-s*.03,y,z,.12,w+.18,h+.18,fr,.02);col=lit or '#26324a';B(x-s*.08,y,z+.09,.06,w,h,col,.005,'flat' if lit else W,e=1 if lit else 0)
    B(x-s*.115,y,z+.09,.03,.05,h,fr,.005);B(x-s*.1,y,z-.06,.26,w+.3,.08,fr,.02)
def bldg(x0,y,s,w,fl,c,k='brick',lit=('#ffd58a','#ffc46b',None,None,None),shop=None,roof='tank',d=6):
    """x0: 도로 쪽 벽면 x(절대값). s=+1 오른쪽"""
    H=fl*2.9+.4;xc=s*(x0+d/2);wx=s*x0;B(xc,y,0,d,w-.08,H,c,.05,k=k);B(xc,y,H,d+.24,w+.1,.16,'#cfcac0',.04);B(xc-s*(d/2-.1),y,H+.1,.2,w,.5,c,.03,k=k)
    B(wx-s*.06,y,0,.2,w,.5,'#8b8a8a',.03,k='conc')
    for f in range(1 if shop else 0,fl):
        n=max(1,int(w//2.6))
        for i in range(n):
            yy=y+(i-(n-1)/2)*(w/n);window(wx,yy,f*2.9+1.1,s,1.25,1.25,R.choice(lit))
            if R.random()<.3 and f:B(wx-s*.32,yy+.2,f*2.9+.35,.5,.8,.55,'#d9dbe0',.04);CY(wx-s*.58,yy+.2,f*2.9+.62,.2,.02,'#5d636e',10,ry=90)
        if f and R.random()<.55:
            zz=f*2.9+.05;B(wx-s*.5,y-w*.22,zz,1.,w*.42,.14,'#d4cfc4',.03)
            for q in range(6):B(wx-s*.95,y-w*.22+(q-2.5)*w*.08,zz+.14,.05,.05,.8,'#4d525c',.01)
            B(wx-s*.95,y-w*.22,zz+.9,.08,w*.43,.07,'#4d525c',.01)
    CY(wx-s*.12,y+w/2-.25,0,.06,H,'#d8d4c8',6)
    if roof=='tank':CY(xc-s*(d/2-1.4),y+R.uniform(-1,1),H+.16,.75,1.2,R.choice(('#3f7fbf','#f0c33c','#3f9f8f')),12,.7)
    if roof=='hut':B(xc-s*(d/2-1.5),y,H+.1,2,2.4,1.9,'#dcd6c8',.05);B(xc-s*(d/2-1.5),y,H+2,2.3,2.7,.14,'#3f8f6b',.03)
    if shop:shop(wx,y,s,w)
    elif not shop:
        B(wx-s*.05,y,0,.18,1.25,2.25,'#6b3f33',.03);B(wx-s*.13,y,.05,.08,1.05,2.1,'#a3b6c4',.02);B(wx-s*.45,y,2.4,1.,1.7,.12,'#cfcac0',.03);B(wx-s*.35,y,0,.6,1.6,.16,'#a7a39b',.03)
def sign(wx,y,s,z,w,h,t,bg,fg,glow=0):
    B(wx-s*.18,y,z,.3,w,h,bg,.04,e=0);TX(t,wx-s*.36,y,z+h/2,h*.68,fg,side(s),.05,e=glow)
def vsign(wx,y,s,z,t,bg,fg):
    n=len(t);h=.62;B(wx-s*.55,y,z,.95,.2,n*h+.25,bg,.05);B(wx-s*.06,y,z+.3,.2,.06,.06,'#444444',.01)
    for i,c in enumerate(t):TX(c,wx-s*.55,y-.13,z+n*h-.18-i*h,.5,fg,0,.04)
def vs2(wx,y,s,z,t,bg,fg,w=.86):
    h=w*.82;n=len(t);x=wx-s*(w/2+.28);B(x,y,z,w,.22,n*h+.2,bg,.05);B(wx-s*.1,y,z+.35,.4,.07,.07,'#444444',.01);B(wx-s*.1,y,z+n*h-.2,.4,.07,.07,'#444444',.01)
    for i,c in enumerate(t):TX(c,x,y-.125,z+.1+(n-i-.5)*h,w*.66,fg,0,.03,e=.9)
def cvs(wx,y,s,w):
    B(wx-s*.08,y,.15,.18,w-.5,2.35,'#f4f6f7',.02);B(wx-s*.17,y,.3,.05,w-.9,2.0,'#fff1cf',.005,'flat',e=1)
    for i in range(int(w//1.2)+1):B(wx-s*.21,y-w/2+.45+i*1.2,.2,.07,.07,2.2,'#3a4a55',.01)
    for z in(.7,1.15,1.6):
        for i in range(int((w-1)/.34)):B(wx-s*.205,y-w/2+.62+i*.34,z,.05,.24,.28,R.choice(('#e0533f','#3f86d8','#f3b53a','#4aa86a','#f0eee6')),.01,'flat')
    B(wx-s*.45,y,2.55,.9,w-.1,.75,'#1c9a6c',.05);B(wx-s*.46,y,2.62,.94,w,.12,'#f5a623',.02);TX('편의점',wx-s*.93,y,2.98,.52,'#ffffff',side(s),.05,e=1);lamp(wx-s*1.6,y,2.3,420,'#fff0cc',.8);vs2(wx,y-w/2+.5,s,4.0,'편의점','#1c9a6c','#ffffff')
    B(wx-s*1.,y+w*.3,0,.6,.6,.72,'#e44b3a',.05);B(wx-s*1.,y+w*.3,.72,.75,.75,.05,'#f6f4ee',.02)
def bin3(x,y):
    for i in range(3):SP(x+R.uniform(-.2,.2),y+i*.4-.4,.24,.3,R.choice(('#e9e7df','#2d3038','#e9e7df')),(1,1,.85),1,jit=.1)
def scooter(x,y,c='#d8423a',rz=0):
    def q(dx,dy,z,*a,**k):
        r=math.radians(rz);return (x+dx*math.cos(r)-dy*math.sin(r),y+dx*math.sin(r)+dy*math.cos(r),z)
    for dy in(-.55,.6):p=q(-.05,dy,.24);CY(*p,.24,.1,'#1e2027',14,ry=90,rz=rz)
    p=q(0,-.35,.35);B(*p,.3,.8,.32,c,.08,rz=rz);p=q(0,-.35,.66);B(*p,.27,.7,.1,'#23252c',.04,rz=rz);p=q(0,.1,.22);B(*p,.3,.6,.1,c,.04,rz=rz);p=q(0,.48,.25);B(*p,.3,.1,.75,c,.04,rz=rz,rx=-14);p=q(0,.42,1.0);B(*p,.62,.05,.05,'#23252c',.01,rz=rz);p=q(0,-.8,.72);B(*p,.42,.4,.38,'#f1efe8',.05,rz=rz)
def base_road(c='#4a4d57',curb='#9a9aa0',walk='#7d7f88',hw=3.3,k='asph',wk='conc'):
    N=8
    for i in range(N):
        y=(i+.5)*LEN/N;B(0,y,-.3,hw*2,LEN/N,.3,c,0.0005,'road',k=k)
        for s in(-1,1):B(s*(hw+1.35),y,-.3,2.7,LEN/N-.02,.42,walk,.02,k=wk);B(s*(hw+.09),y,-.3,.22,LEN/N-.02,.45,curb,.03)
def cone(x,y):B(x,y,.12,.42,.42,.05,'#26282e',.02);CY(x,y,.16,.15,.6,'#f0562e',10,.035);CY(x,y,.36,.112,.12,'#f6f3ec',10,.09)
# ---------- 무대 ----------
def alley():
    base_road('#454a58','#8b8e99','#70747f')
    for i in range(5):B(-3.05,i*8+4,.003,.12,4.6,.012,'#e9d36b',.001,'flat');B(3.05,i*8+4,.003,.12,4.6,.012,'#e9d36b',.001,'flat')
    CY(1.4,11,.0,.42,.012,'#5d616c',16,g='rest');CY(-1.2,30,0,.42,.012,'#5d616c',16)
    pal=['#a5523f','#b9674a','#8d4a45','#c9b79c','#7f8aa0','#b48b6a'];y0=0
    for s in(-1,1):
        y=0;plan=[8,6.5,9,7.5,9] if (s>0)^(VAR==1) else [7,9,8,7,9]
        for i,w in enumerate(plan):
            shop=cvs if (i==2 and s==(1 if VAR==0 else -1)) else None
            def laundry(wx,yy,ss,ww):sign(wx,yy,ss,2.6,ww-.6,.7,'세탁소' if VAR==0 else '슈퍼','#e8e2d4','#2458b8');B(wx-ss*.08,yy,.1,.16,ww-1,2.3,'#cfd8dc',.03);B(wx-ss*.15,yy,.35,.05,ww-1.4,1.8,'#ffe2a6',.01,'flat',e=1);lamp(wx-ss*1.4,yy,2.,260,'#ffd9a0',.6);vs2(wx,yy-ww/2+.5,ss,3.6,'세탁' if VAR==0 else '슈퍼','#e8e2d4','#2458b8')
            if i==4 and s==-1:shop=laundry
            bldg(5.95,y+w/2,s,w,R.choice((2,3,3)),pal[(i*2+(s>0)+VAR*3)%6],k='brick' if R.random()<.75 else 'conc',shop=shop,roof=R.choice(('tank','hut','tank')));y+=w
    vs2(5.95,31,1,3.4,'학원' if VAR else '미용실','#3b2f6b','#ffe28a');vs2(-5.95,20,-1,3.4,'분식' if VAR else '목욕탕','#d8432c','#fff6d8')
    for s,ys in((1,(3.,23.)),(-1,(13.,33.))):
        for y in ys:pole(s*4.1,y,s,'#ffcf87')
        for z in(6.75,6.68,6.2):
            for a in ys:wire(s*4.1+(.55 if z>6.7 else -.5),a,a+20,z,.45)
    for (x,y) in((4.9,8.5),(-5,6),(5.1,30),(-5.1,26),(5.0,16)):pot(x,y,R.uniform(.8,1.2),R.choice(('#b5563b','#3f6fa0','#8a8d95')));pot(x+.1,y+.6,.8)
    bin3(4.6,21.5);bin3(-4.7,34.6);scooter(-4.7,17.5,'#d8423a',8);scooter(4.7,36,'#f0b93a',-6);cone(-4.2,9.6)
    B(4.6,12.6,.12,.55,1.5,.95,'#2f7d5a',.06);B(4.6,12.6,1.05,.62,1.6,.08,'#26664a',.02)
    return dict(sky=('#28406f',1.15),sun=(None,.5,(50,0,30),'#8fb0ff'),exp=1.35)
def market():
    base_road('#b8aa98','#d6cbb8','#c4b8a4',k='conc')
    for i in range(20):
        for x in range(-3,4):
            if (i+x)%2==0:B(x*.94,i*2+1,.001,.92,1.96,.01,'#c9bca9',.002,'road',k='conc')
    N=[('국밥','#b3271e','#ffe9a8'),('떡집','#f3e3c3','#7a2d1c'),('과일','#2f8a4e','#ffffff'),('순대','#f2b632','#5a1d12'),('생선','#2467b5','#ffffff'),('반찬','#fff3dc','#c2371f'),('만두','#d8432c','#fff6d8'),('호떡','#f08a24','#fffbe8'),('분식','#e64a78','#ffffff'),('정육점','#c21f2c','#ffffff')]
    R.shuffle(N);j=0
    for s in(-1,1):
        for i in range(8):
            y=i*5+2.5;t,bg,fg=N[j%10];j+=1;wx=s*5.6;c=R.choice(('#d9c7a5','#c98f6c','#9fb3b0','#d8a98b','#b9a58a'));H=R.choice((5.6,6.4,7.4))
            B(s*8.1,y,0,5,4.92,H,c,.05,k='conc');B(s*8.1,y,H,5.3,5,.18,'#8a5a42',.04);window(wx,y-1.1,4.1,s,1.1,1.1,None);window(wx,y+1.1,4.1,s,1.1,1.1,None)
            sign(wx,y,s,2.95,4.5,.95,t,bg,fg);B(wx-s*.02,y,.1,.1,4.2,2.8,'#4a2f26',.02);B(wx-s*.06,y,1.5,.06,4,1.3,'#ffe0a0',.005,'flat',e=.8);lamp(wx-s*.8,y,2.4,30,'#ffd99a',.5)
            if len(t)<4:vs2(wx,y-2.3,s,3.95-.0,t,bg,fg,1.0)
            # 줄무늬 차양
            a=R.choice(('#d8392c','#2f7fc4','#2f9a5a','#f0a429'));n=9
            for q in range(n):B(wx-s*.98,y-2.3+(q+.5)*4.6/n,2.52,1.9,4.6/n-.004,.05,a if q%2==0 else '#fbf5e6',.004,ry=s*17);B(wx-s*1.9,y-2.3+(q+.5)*4.6/n,2.02,.04,4.6/n-.004,.24,a if q%2==0 else '#fbf5e6',.004)
            for q in(-2.2,2.2):CY(wx-s*1.85,y+q,0,.035,2.3,'#6d6f76',6)
            # 좌판
            kd=(i+(s>0))%4;tx=wx-s*1.15
            B(tx,y,.12,1.3,4.0,.62,'#8c5f3f',.03,k='wood')
            if kd==0:
                for q in range(4):
                    cc=('#e23b2e','#f7a823','#7fc243','#f4d03c')[q];B(tx,y-1.5+q,.74,1.1,.9,.16,'#a9764a',.02,k='wood')
                    for u in range(3):
                        for v in range(3):SP(tx-.32+u*.32,y-1.8+q+v*.29,.98+.0*u,.155,cc,(1,1,.95),1)
            elif kd==1:
                for q in range(2):CY(tx,y-1+q*2,.74,.52,.62,'#a7abb3',16,.55);CY(tx,y-1+q*2,1.34,.5,.03,'#f2ead8',16);CY(tx,y-1+q*2,1.33,.57,.06,'#c4c8cf',16)
            elif kd==2:
                for q in range(3):
                    for u in range(3):CY(tx,y-1.3+q*1.3,.74+u*.2,.5,.17,'#c79a5b',14,k='wood')
                    for u in range(6):SP(tx+.27*math.cos(u*1.047),y-1.3+q*1.3+.27*math.sin(u*1.047),1.4,.14,'#fbf4e4',(1,1,.8),1)
            else:
                for q in range(5):B(tx,y-1.6+q*.8,.74,1.1,.68,.34,R.choice(('#3f86c8','#e8e2d2','#d95a3a')),.04);SP(tx,y-1.6+q*.8,1.06,.42,R.choice(('#4f9a48','#d8b75a','#b8472f','#efe5cf')),(1.1,.7,.4),1,jit=.1)
    for q in range(5):
        y=q*8+4
        wire2=[(-5.4+i*1.2,6.6-1.0*(1-(i/4.5-1)**2)) for i in range(10)]
        for (a,za),(b,zb) in zip(wire2,wire2[1:]):
            L=math.hypot(b-a,zb-za);B((a+b)/2,y,(za+zb)/2,L,.025,.025,'#3a2c28',.002,'flat',ry=-math.degrees(math.atan2(zb-za,b-a)))
        for a,za in wire2[1:-1]:SP(a,y,za-.13,.09,'#fff0c0',(1,1,1.15),1,'flat',e=1)
    for x,y in((4.0,9.8),(-4,19.8),(4,30)):
        for z in range(3):B(x,y,.12+z*.36,.7,.9,.34,('#d95a3a','#3f86c8','#4a9a5a')[z],.04)
    return dict(sky=('#9fc6f0',1.1),sun=(1,4.2,(52,0,-38),'#ffe2b0'),exp=.82)
def bridge():
    base_road('#3f4a55','#7f8b95','#69757f',k='asph')
    for i in range(10):
        for x in(-1.1,1.1):B(x,i*4+1.2,.002,.13,2,.012,'#dfe6ea',.001,'flat')
    for s in(-1,1):
        x=s*5.7;B(s*6.1,LEN/2,-.9,.6,LEN,1.05,'#5f7480',.02,k='conc')
        for i in range(20):B(x,i*2+1,.12,.1,.1,1.1,'#dfe8ea',.02)
        for z in(.5,.85,1.18):B(x,LEN/2,z,.09,LEN,.07,'#dfe8ea',.015)
        # 트러스
        for i in range(4):
            y=i*10+5;B(s*6.5,y,-.6,.55,.6,8.2,'#2f8f96',.05)
            for d in(-1,1):B(s*6.5,y+d*2.5,-.1,.3,.36,8.6,'#35a0a6',.03,rx=d*36)
        B(s*6.5,LEN/2,7.3,.7,LEN,.6,'#2f8f96',.05)
        for i in range(2):
            y=i*20+(5 if s>0 else 15);CY(s*5.35,y,.1,.08,5.4,'#d4dde0',8,.06);B(s*4.7,y,5.45,1.4,.1,.1,'#d4dde0',.02);B(s*4.15,y,5.35,.6,.26,.12,'#9fb0b6',.03);B(s*4.15,y,5.31,.5,.18,.04,'#fff1c4',.01,'flat',e=1);lamp(s*4.15,y,5.1,420,'#ffe3a8',.3)
    for i in range(4):B(0,i*10+5,7.35,13.4,.4,.45,'#2f8f96',.05)
    for i in range(4):
        for d in(-1,1):B(d*3.25,i*10+5,7.4,7.4,.22,.22,'#35a0a6',.02,rz=d*40)
    if VAR==0:B(0,20,5.9,6.4,.2,1.5,'#1f7a4f',.06);TX('한강 건너는 중',0,19.86,6.65,.62,'#ffffff',0,.04);B(0,20.1,7.3,.2,.1,.3,'#9fb0b6')
    else:
        B(-4.9,24,.12,.9,2.2,.45,'#a06a45',.04,k='wood');B(-5.25,24,.55,.12,2.2,.6,'#a06a45',.04,k='wood');B(4.9,10,.12,.6,.6,1.4,'#e0483a',.06);TX('SOS',4.9,9.66,1.1,.24,'#ffffff')
    for x,y in((4.7,31),(-4.7,7)):cone(x,y)
    return dict(sky=('#8fa9b8',1.0),sun=(1,.5,(35,0,20),'#cfe0ea'),exp=.86)
def mount():
    MATS.clear()
    N=8
    for i in range(N):
        y=(i+.5)*LEN/N;B(0,y,-.3,6.6,LEN/N,.3,'#d2a878',.0005,'road',k='dirt')
    # 풀밭 경사
    nx,ny=14,40
    for s in(-1,1):
        V=[];F=[]
        for i in range(nx+1):
            for j in range(ny+1):
                x=3.1+i/nx*15;y=j/ny*LEN;t=j/ny*math.tau;h=.10+.16*min(i,2)+.35*math.sin(t+i*.7+s)*min(1,i/4)+.25*math.sin(2*t+i*1.3)*min(1,i/5)-(max(0,i-5)*.5 if s>0 else -max(0,i-4)*.55);V.append((s*(x+.18*math.sin(t*3+s)*(i==0)),y,h if i else -.05))
        for i in range(nx):
            for j in range(ny):a=i*(ny+1)+j;f=[a,a+ny+1,a+ny+2,a+1];F.append(f if s>0 else f[::-1])
        add(V,F,mat('#7d9a4a','grass'),W)
    def gz(s,x):i=(x-3.1)/15*14;return .3-(max(0,i-5)*.5 if s>0 else -max(0,i-4)*.55)
    for s in(-1,1):
        for q in range(13):
            x=R.uniform(5.6,14);y=R.uniform(0,40);SPz=gz(s,x)-.45;k=len(G['rest']['v']);R.choice((pine,pine,pine,tree))(s*x,y,R.uniform(.9,1.6),R.choice(('#2f6b4f','#3b7a4e','#c96f2e','#4c8a46','#d99a35')))
            for a in range(k,len(G['rest']['v'])):v=G['rest']['v'][a];G['rest']['v'][a]=(v[0],v[1],v[2]+SPz)
        for q in range(8):x=R.uniform(3.9,7);SP(s*x,R.uniform(0,40),.25,R.uniform(.25,.75),R.choice(('#8d8478','#a0958a','#7b746d')),(1.2,1,.75),1,jit=.16,k='conc')
        for q in range(20):
            x=R.uniform(3.5,6);y=R.uniform(0,40)
            for u in range(3):CY(s*x+R.uniform(-.12,.12),y+R.uniform(-.12,.12),.12,.05,R.uniform(.3,.5),R.choice(('#a9b94f','#8fae4a','#d9c25a')),4,.005)
        for i in range(10):
            if (i+VAR)%5==4:continue
            CY(s*3.55,i*4+1,0,.1,1.05,'#8a5c3c',8,.09,k='wood')
            for z in(.45,.85):CY(s*3.55,i*4+1,z,.06,4,'#a26f49',7,rx=-90,k='wood')
    B(-4.4,16+VAR*8,0,.16,.16,2.2,'#7a4f34',.03,k='wood');B(-4.4,15.88+VAR*8,1.45,1.7,.12,.6,'#a26f49',.04,k='wood');TX('정상 0.8km' if VAR==0 else '정상 다 옴',-4.4,15.8+VAR*8,1.76,.27,'#fff6df')
    if VAR==1:
        for q,(r,h) in enumerate(((.5,.3),(.4,.28),(.3,.25),(.2,.2),(.12,.16))):SP(4.5,30,.35+q*.33,r,'#8d8478',(1,1,.45),1,jit=.08)
    return dict(sky=('#c3a3c4',.95),sun=(1,5.2,(68,0,152),'#ffb46a'),exp=1.05)
def school():
    base_road('#b5533c','#efe6d8','#4f8f58',k='conc',wk='grass')
    for x in(-2.2,0,2.2):B(x,LEN/2,.002,.08,LEN,.012,'#f6efe2',.001,'flat')
    for s in(-1,1):B(s*3.1,LEN/2,.002,.1,LEN,.012,'#f6efe2',.001,'flat')
    ppl=('#e8574a','#3f86d8','#f3b53a','#4aa86a','#f0eee6','#8a5fc8','#e87aa8','#2d3038')
    for s in(-1,1):
        # 관중석과 관중
        for r in range(4):B(s*(6.4+r*.95),LEN/2,0,.95,LEN,.35+r*.42,('#5c6a86','#53607a')[r%2],.03,k='conc')
        for r in range(4):
            for i in range(26):
                if R.random()<.1:continue
                y=i*1.54+.7+R.uniform(-.2,.2);x=s*(6.4+r*.95);z=.35+r*.42;c=R.choice(ppl);CY(x,y,z,.24,.72,c,8,.17);SP(x,y,z+.92,.2,R.choice(('#f0b48c','#e5a57d','#f6c39f')),(1,1,1.05),1);SP(x+s*.03,y,z+.99,.205,R.choice(('#1d1a20','#3a2a22','#1d1a20')),(1,1,.9),1)
                if R.random()<.5:
                    for d in(-1,1):CY(x-s*.05,y+d*.2,z+.5,.055,.55,c,5,.05,rx=-d*18)
                if R.random()<.4:CY(x-s*.05,y+.32,z+1.02,.03,.36,R.choice(('#7ff0ff','#ff8ad8','#ffe36b')),5,g='flat',e=1)
        B(s*10.8,LEN/2,0,.3,LEN,3.2,'#39455e',.03)
        for i in range(2):
            y=i*20+(4 if s>0 else 14);B(s*5.0,y,0,.5,.5,7.4,'#2c3344',.04);B(s*4.8,y,7.0,1.4,.5,.9,'#3b455b',.05)
            for u in range(3):CY(s*4.8-.42+u*.42,y-.28,7.45,.16,.05,'#fffbe6',10,g='flat',rx=90,e=1)
            lamp(s*4.3,y-.8,6.8,420,('#ffd9f2','#c9e4ff')[i],.4)
        for i in range(2):
            y=i*20+(12 if s>0 else 6);B(s*5.1,y,.1,1.0,.9,2.1,'#1c1f29',.05)
            for z,rr in((.6,.34),(1.35,.3),(1.8,.14)):CY(s*5.1,y-.46,z+.1,rr,.04,'#4b5163',14,rx=90);CY(s*5.1,y-.49,z+.1,rr*.45,.03,'#8b93a8',10,rx=90)
    for q in range(5):
        if q*8+2 in((26,34) if VAR else (10,18)):continue
        y=q*8+2;L=[(-5+i*1.0,6.4-1.2*(1-(i/5-1)**2)) for i in range(11)]
        for (a,za),(b,zb) in zip(L,L[1:]):
            l=math.hypot(b-a,zb-za);B((a+b)/2,y,(za+zb)/2,l,.022,.022,'#20222c',.002,'flat',ry=-math.degrees(math.atan2(zb-za,b-a)))
        for i,(a,za) in enumerate(L[1:-1]):
            if q%2:SP(a,y,za-.13,.11,('#ffe08a','#ff9ac8','#8adfff')[i%3],(1,1,1),1,'flat',e=1)
            else:PR(a,y,za-.02,((-.3,0),(.3,0),(0,-.5)),.02,('#e8574a','#f3b53a','#3f86d8','#4aa86a')[i%4],g='rest')
    B(0,30 if VAR else 14,6.0,8.8,.16,1.35,'#1557ff' if VAR else '#f5263d',.03);TX('테토남 재투표' if VAR else '달려라 주인공',0,(30 if VAR else 14)-.12,6.68,.85,'#ffffff',0,.05,e=1)
    for s in(-1,1):B(s*4.45,30 if VAR else 14,0,.16,.16,7.4,'#d4dde0',.02)
    lamp(0,10,7,160,'#7a6bff',1.5);lamp(0,30,7,160,'#ff6bb0',1.5)
    return dict(sky=('#1e2a5e',.9),sun=(None,.35,(40,0,-30),'#a9b8ff'),exp=1.25)
cfg=dict(alley=alley,market=market,bridge=bridge,mount=mount,school=school)[CH]()
# ---------- 블렌더 물체로 ----------
OB={}
for g,q in G.items():
    if not q['v']:continue
    me=bpy.data.meshes.new(g);me.from_pydata(q['v'],[],q['f']);ms=list(dict.fromkeys(q['m']));ix={m:i for i,m in enumerate(ms)}
    for m in ms:me.materials.append(m)
    me.polygons.foreach_set('material_index',[ix[m] for m in q['m']]);me.update();o=bpy.data.objects.new(g,me);sc.collection.objects.link(o);OB[g]=o
    for d in(-1,1):c=bpy.data.objects.new(g+str(d),me);c.location=(0,d*LEN,0);sc.collection.objects.link(c)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*lin(cfg['sky'][0]),1);b.inputs[1].default_value=cfg['sky'][1]
if cfg['sun'][1]:
    l=bpy.data.lights.new('s','SUN');l.energy=cfg['sun'][1];l.angle=.06;l.color=lin(cfg['sun'][3]);o=bpy.data.objects.new('s',l);o.rotation_euler=[math.radians(a) for a in cfg['sun'][2]];sc.collection.objects.link(o)
for x,y,z,p,c,r in LIGHTS:
    l=bpy.data.lights.new('p','POINT');l.energy=p;l.color=lin(c);l.shadow_soft_size=r
    for d in(-1,0,1):
        if d and not -8<y+d*LEN<48:continue
        o=bpy.data.objects.new('p',l);o.location=(x,y+d*LEN,z);sc.collection.objects.link(o)
sc.render.engine='CYCLES';sc.cycles.use_denoising=True;sc.view_settings.view_transform='AgX' if 0 else 'Standard';sc.view_settings.exposure=math.log2(cfg['exp']);sc.cycles.max_bounces=5
tris=sum(len(f)-2 for q in G.values() for f in q['f']);print(CH,VAR,'tris',{g:sum(len(f)-2 for f in q['f']) for g,q in G.items()},flush=True)
def bake():
    import json,zlib
    t0=time.time();sc.cycles.samples=int(os.environ.get('SPP','96'));sc.render.bake.margin=6;sc.render.bake.use_clear=True;res={}
    vl=bpy.context.view_layer
    def act(o):
        for q in list(sc.collection.objects):q.select_set(False)
        o.select_set(True);vl.objects.active=o
    ex=cfg['exp']
    def tm(c):   # 부드러운 필름 톤
        c=np.maximum(c*ex,0);c=np.where(c<.55,c,.55+(1-np.exp(-(c-.55)/.45))*.45);c=np.clip(c,0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
    out={}
    for g in('road','rest'):
        o=OB[g];me=o.data;act(o);me=o.data=me.copy();n=len(me.polygons);nr=np.zeros(n*3);me.polygons.foreach_get('normal',nr);nr=nr.reshape(-1,3);ce=np.zeros(n*3);me.polygons.foreach_get('center',ce);ce=ce.reshape(-1,3)
        import bmesh
        kill=(nr[:,2]<-.8)&(ce[:,2]<1.2)
        kill|=(nr[:,0]*np.sign(ce[:,0])>.6)&(np.abs(ce[:,0])>(6.2 if CH in('alley','market') else 9.))
        if g=='road':kill=nr[:,2]<.5
        bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in np.where(kill)[0]],context='FACES');bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bm.to_mesh(me);bm.free()
        uv=me.uv_layers.new(name='uv');W,H=(512,2048) if g=='road' else (2048,2048)
        if g=='road':
            for lp in me.loops:v=me.vertices[lp.vertex_index].co;uv.data[lp.index].uv=((v.x+3.3)/6.6*.98+.01,v.y/LEN)
        else:
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0,scale_to_bounds=False,correct_aspect=False);bpy.ops.object.mode_set(mode='OBJECT')
            uv=me.uv_layers['uv'];nl=len(me.loops);u=np.zeros(nl*2);uv.data.foreach_get('uv',u);u=u.reshape(-1,2)
            nf=len(me.polygons);no=np.zeros(nf*3);me.polygons.foreach_get('normal',no);no=no.reshape(-1,3);ce=np.zeros(nf*3);me.polygons.foreach_get('center',ce);ce=ce.reshape(-1,3);lt=np.zeros(nf,int);me.polygons.foreach_get('loop_total',lt)
            k=np.ones(nf);k[no[:,1]>.5]*=.35;k[np.abs(ce[:,0])>9]*=.55;k[ce[:,2]>5.5]*=.6;k[no[:,2]<-.5]*=.5;k[(np.abs(ce[:,0])<6.5)&(ce[:,2]<3.4)&(no[:,1]<=.5)]*=1.35
            uv.data.foreach_set('uv',(u*np.repeat(k,lt)[:,None]).reshape(-1))
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0012,shape_method='AABB');bpy.ops.object.mode_set(mode='OBJECT');uv=me.uv_layers['uv']
        im=bpy.data.images.new(g,W,H,alpha=True,float_buffer=True);im.colorspace_settings.name='Non-Color'
        for m in me.materials:
            nt=m.node_tree;t=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage');t.name='BK';t.image=im;nt.nodes.active=t
        act(o);bpy.ops.object.bake(type='COMBINED',target='IMAGE_TEXTURES')
        px=np.zeros(W*H*4,np.float32);im.pixels.foreach_get(px);px=px.reshape(H,W,4)[::-1]
        from PIL import Image
        a=(tm(px[...,:3])*255+.5).astype(np.uint8);Image.fromarray(a).save(f'bk_{CH}{VAR}_{g}.png');print(g,'bake',round(time.time()-t0,1),flush=True)
        n=len(me.loops);uv=me.uv_layers['uv'];u=np.zeros(n*2);uv.data.foreach_get('uv',u);vi=np.zeros(n,int);me.loops.foreach_get('vertex_index',vi);co=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);me.calc_loop_triangles();tr=np.zeros(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',tr)
        out[g]=(co[vi],u.reshape(-1,2),None,tr)
    o=OB['flat'];act(o);me=o.data=o.data.copy();ca=me.color_attributes.new('c','FLOAT_COLOR','CORNER');me.color_attributes.active_color=ca;sc.cycles.samples=48
    for m in me.materials:
        t=m.node_tree.nodes.get('BK')
        if t:m.node_tree.nodes.remove(t)
    bpy.ops.object.bake(type='COMBINED',target='VERTEX_COLORS');n=len(me.loops);c=np.zeros(n*4);ca.data.foreach_get('color',c);vi=np.zeros(n,int);me.loops.foreach_get('vertex_index',vi);co=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);me.calc_loop_triangles();tr=np.zeros(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',tr)
    out['flat']=(co[vi],None,tm(c.reshape(-1,4)[:,:3]),tr)
    pk={}
    for g,(p,u,c,tr) in out.items():
        P=np.round(np.stack([p[:,0],p[:,2],-p[:,1]],1)*500).astype(np.int16);cols=[P]
        if u is not None:cols.append(np.round(np.clip(u,0,1)*65535).astype(np.uint16).view(np.int16))
        else:cols.append(np.concatenate([np.round(c*255/8)*8,np.full((len(c),1),255)],1).clip(0,255).astype(np.uint8).view(np.int16))
        A=np.concatenate(cols,1);U,inv=np.unique(A,axis=0,return_inverse=True);inv=inv.reshape(-1);T=inv[tr].reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
        # 정점 순서를 사용 순서로
        o=np.full(len(U),-1);k=0;seq=[]
        for i in T.reshape(-1):
            if o[i]<0:o[i]=k;k+=1;seq.append(i)
        U=U[seq];T=o[T];pk[g]=(U[:,:3],U[:,3:],T.astype(np.uint32))
    np.savez_compressed(f'bk_{CH}{VAR}.npz',**{g+'_'+n:a for g,q in pk.items() for n,a in zip('pat',q)});print(CH,VAR,{g:(len(q[0]),len(q[2])) for g,q in pk.items()},'총',round(time.time()-t0,1),'초',flush=True)
if MODE=='bake':bake()
if __name__=='__main__' and MODE=='view':
    cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);co.location=(0,-6,3.6);co.rotation_euler=(math.radians(82),0,0);cd.sensor_fit='VERTICAL';cd.sensor_height=24;cd.lens=24/2/math.tan(math.radians(30));sc.collection.objects.link(co);sc.camera=co
    sc.cycles.samples=24;sc.render.resolution_x=450;sc.render.resolution_y=800;sc.render.filepath=os.path.abspath(f'v_{CH}{VAR}.png');bpy.ops.render.render(write_still=True)

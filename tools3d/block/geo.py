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

# 3D 한글 글자를 만들고, 부서질 조각으로 미리 자른다
import bpy,bmesh,numpy as np,random,pickle,os
WORDS=['포근해', '힐링', '꿀잠', '수면잠옷', '새벽 감성', '디저트', '마카롱', '케이크', '브런치', '딸기 라떼', '눈물', '센치해', '발라드', '촉촉', '감수성 폭발', '셀카', '필터', '하트', '인생샷', '셀카 타임', '부끄', '소심해', '콩닥콩닥', '삐짐', '내 안의 에겐']
ch=sorted(set(''.join(WORDS))-{' '});bpy.ops.wm.read_factory_settings(use_empty=True);F=bpy.data.fonts.load(os.path.abspath('fonts/bhs.ttf'));R=random.Random(3);out={}
for c in ch:
    cu=bpy.data.curves.new('t','FONT');cu.body=c;cu.font=F;cu.size=1.12;cu.extrude=.155;cu.bevel_depth=.028;cu.bevel_resolution=1;cu.resolution_u=3;cu.align_x='CENTER'
    o=bpy.data.objects.new('t',cu);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0008)
    co=np.array([v.co for v in bm.verts]);lo,hi=co.min(0),co.max(0);cx=(lo[0]+hi[0])/2
    for v in bm.verts:v.co.x-=cx;v.co.y-=lo[1]
    w,h=hi[0]-lo[0],hi[1]-lo[1];pcs=[bm]
    for k in range(2):
        nx=[]
        for b in pcs:
            c0=np.array([v.co for v in b.verts]).mean(0) if len(b.verts) else None
            if c0 is None:continue
            a=R.uniform(-.5,.5)+(k*1.5708);nrm=(np.cos(a),np.sin(a),R.uniform(-.25,.25))
            for s in(1,-1):
                q=b.copy();r=bmesh.ops.bisect_plane(q,geom=q.verts[:]+q.edges[:]+q.faces[:],plane_co=tuple(c0),plane_no=tuple(np.array(nrm)*s),clear_outer=True);ed=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
                try:
                    f=bmesh.ops.triangle_fill(q,edges=ed,use_beauty=True)
                    for x in f['geom']:
                        if isinstance(x,bmesh.types.BMFace):x.material_index=1
                except Exception:pass
                if len(q.faces)>3:nx.append(q)
        pcs=nx
    L=[]
    for b in pcs:
        bmesh.ops.triangulate(b,faces=b.faces[:]);b.normal_update();P=[];N=[];C=[];I=[]
        cen=np.array([v.co for v in b.verts]).mean(0)
        for f in b.faces:
            n=np.array(f.normal)
            for v in f.verts:
                p=np.array(v.co);inn=f.material_index==1
                g=.80+.20*min(1,p[1]/.8);col=(255,120,30,255) if inn else (250,246,236,int(255*g)) if abs(n[2])>.9 else (205,198,190,int(235*g));I.append(len(P));P.append(p);N.append([*(n*127),127 if inn else 45]);C.append(col)
        P=np.array(P);A=np.concatenate([np.round(P*8000),np.round(np.array(N)),np.array(C)],1).astype(int);U,inv=np.unique(A,axis=0,return_inverse=True);L.append(dict(p=U[:,:3].astype(np.int16),n=U[:,3:7].astype(np.int8),c=U[:,7:].astype(np.uint8),i=inv.reshape(-1).astype(np.uint16),cen=cen.tolist()))
    out[c]=dict(w=float(w),h=float(h),pcs=L);bpy.data.objects.remove(o)
pickle.dump((WORDS,out),open('letters.pkl','wb'));print(len(ch),''.join(ch),'삼각형',sum(len(p['i'])//3 for a in out.values() for p in a['pcs']),'조각',[len(a['pcs']) for a in out.values()][:12])

import bpy,pickle,sys,numpy as np
from stu import *
o=pickle.load(open('stu.pkl','rb'));bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def lin(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
mode=sys.argv[2];M={'front':(20,0),'back':(180,0),'face':(12,0)}[mode][0];mouth=['m1','m0','m2','m3','m1']
for i,(k,L) in enumerate(KID.items()):
    for q in L:
        n=q[0]
        if n.split('|')[0] in('m0','m1','m2','m2t','m3') and not n.startswith(mouth[i]):continue
        v,t,nn,a,c,g,b,fl=o[n];v=v@rot('y',M*(1 if i%2 else -1) if M<90 else 160+i*10);sp=.62 if mode=='face' else .8;v=v+V((i-2)*sp,0,0);p=np.stack([v[:,0],-v[:,2],v[:,1]],1);me=bpy.data.meshes.new(n);me.from_pydata(p.tolist(),[],t.tolist());me.shade_smooth();ob=bpy.data.objects.new(n,me);sc.collection.objects.link(ob);kk='m'+c
        if kk not in bpy.data.materials:
            mt=bpy.data.materials.new(kk);mt.use_nodes=True;bs=mt.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(*lin(srgb(C[c])),1);bs.inputs['Roughness'].default_value=.75-g*.6
        me.materials.append(bpy.data.materials[kk])
bpy.ops.mesh.primitive_plane_add(size=40);w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.9,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7
l=bpy.data.lights.new('s','SUN');l.energy=2.6;l.angle=.2;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.85,.25,.6);sc.collection.objects.link(lo)
cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);sc.collection.objects.link(co);sc.camera=co;co.rotation_euler=(1.5,0,0);co.location=(0,-9,1.5 if mode!='face' else 1.98);cd.lens=75 if mode!='face' else 102
sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=True;sc.render.resolution_x=1500;sc.render.resolution_y=700 if mode!='face' else 420;sc.view_settings.view_transform='Standard';sc.render.filepath=sys.argv[1];bpy.ops.render.render(write_still=True)

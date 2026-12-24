import bpy,pickle,sys,numpy as np
from hero import *
o=pickle.load(open('hero.pkl','rb'))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def lin(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def add(n,dx,m,rz):
    v,t,nn,a,c,g,b=o[n];v=v+buff(v,n)*m
    v=v@rot('y',-rz).T if 0 else v@rot('y',rz);v=v+V(dx,0,0);p=np.stack([v[:,0],-v[:,2],v[:,1]],1)
    me=bpy.data.meshes.new(n);me.from_pydata(p.tolist(),[],t.tolist());me.shade_smooth()
    ob=bpy.data.objects.new(n,me);sc.collection.objects.link(ob);k='m'+c
    if k not in bpy.data.materials:
        mt=bpy.data.materials.new(k);mt.use_nodes=True;bs=mt.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(*lin(srgb(C[c])),1);bs.inputs['Roughness'].default_value=.75-g*.6
    me.materials.append(bpy.data.materials[k])
i=0
for st,m,rz in(('A',0,25),('B',.45,-25),('C',1,25),('C',1,0),('A',0,90)):
    for n in SETS[st]:add(n,(i-2)*1.15,m,rz)
    for n in ['brow']+{0:['mCalm'],1:['mGrit','mTeeth'],2:['mShout','mTong','mTop'],3:['mSmile'],4:['mCalm']}[i]:add(n,(i-2)*1.15,m,rz)
    for s in(-1,1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=24,ring_count=16);e=bpy.context.object;q=V(s*.09,1.39,.222+.0)@rot('y',rz);e.location=(q[0]+(i-2)*1.15,-q[2],q[1]+.03*m);e.scale=(.029,.016,.041)
        mt=bpy.data.materials.new('e');mt.use_nodes=True;mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.01,.008,.01,1);mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.1;e.data.materials.append(mt)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=12,ring_count=8);h=bpy.context.object;q=V(s*.09+.010,1.406,.236)@rot('y',rz);h.location=(q[0]+(i-2)*1.15,-q[2],q[1]+.03*m);h.scale=(.0095,)*3
        mt=bpy.data.materials.new('h');mt.use_nodes=True;mt.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,1,1,1);mt.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1;h.data.materials.append(mt)
    i+=1
bpy.ops.mesh.primitive_plane_add(size=40);
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.68,.9,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7
l=bpy.data.lights.new('s','SUN');l.energy=3.2;l.angle=.1;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.85,.25,.6);sc.collection.objects.link(lo)
cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);co.location=(0,-9,1.6);co.rotation_euler=(1.49,0,0);cd.lens=55;sc.collection.objects.link(co);sc.camera=co
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.render.resolution_x=1500;sc.render.resolution_y=620;sc.view_settings.view_transform='Standard';sc.render.filepath=sys.argv[1];bpy.ops.render.render(write_still=True)

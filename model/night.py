"""Run with Blender -b Storage08.blend -P night.py. Coordinates in metres."""
import bpy as b, math, numpy as np
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
dst=base.parent/'dist/studio'
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=40
sc.cycles.max_bounces=3
sc.cycles.use_denoising=True
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_threshold=.055
prefs=b.context.preferences.addons['cycles'].preferences
try:
 prefs.compute_device_type='OPTIX'
 prefs.refresh_devices()
 for dev in prefs.devices: dev.use=dev.type=='OPTIX'
 if any(dev.use for dev in prefs.devices):sc.cycles.device='GPU'
except TypeError: pass
for ob in list(sc.objects):
 if ob.type=='LIGHT':b.data.objects.remove(ob,do_unlink=True)
sc.world=b.data.worlds.new('Night')
sc.world.color=(.005,.006,.009)
def area(name,pos,target,width,height,power,color):
 data=b.data.lights.new(name,'AREA');data.energy=power;data.shape='RECTANGLE'
 data.size=width;data.size_y=height;data.color=color
 o=b.data.objects.new(name,data);sc.collection.objects.link(o);o.location=pos
 o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
cold=(.68,.81,1)
bone=(1,.88,.68)
area('Rail softbox',(0,.96,3.22),(0,1.3,0),2.65,.21,61,cold)
area('Crossing',(0,-3.6,3.21),(0,-3.7,0),2.65,.18,30,cold)
area('Archive',(3,.15,3.16),(3.38,1.6,.6),.74,.33,35,bone)
area('CRT',(-3.29,.53,1.43),(-3.5,-1,.4),.63,1.18,13,(.53,.73,1))
area('Mix',(0,-5.7,3.43),(0,-6.9,1.15),2.1,.42,39,bone)
area('Steel',(-4.3,-4.88,2.95),(-4.78,-3.3,1),.23,.29,23,cold)
area('Bounce',(3.7,-3.4,2.9),(4.77,-4,1),.32,.19,32,bone)
# Geometry batches for the web. Separate finish for each alloy and diffuser.
groups={}
def material(name,rgb,metal,rough):
 m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*rgb,1)
 bs=m.node_tree.nodes.get('Principled BSDF')
 for socket,v in [('Base Color',m.diffuse_color),('Metallic',metal),('Roughness',rough)]:bs.inputs[socket].default_value=v
 if name=='opal':
  bs.inputs['Emission Color'].default_value=(.72,.87,1,1);bs.inputs['Emission Strength'].default_value=3
 groups[m]=[]
 return m
rim=material('gunmetal',(.098,.108,.122),.62,.42)
steel=material('nickel',(.36,.38,.4),.6,.34)
tube=material('opal',(.76,.87,1),0,.41)
def part(mat,p,d,rad=0):
 if rad:b.ops.mesh.primitive_cylinder_add(vertices=10,radius=rad,depth=d,location=p)
 else:
  b.ops.mesh.primitive_cube_add(size=1,location=p)
  b.context.object.dimensions=d
 o=b.context.object;o.data.materials.append(mat);groups[mat].append(o)
 return o
for s in [-1,1]:
 x=2.394*s
 part(rim,(x,2.608,2.16),(.155,.092,2.14))
 part(steel,(x,2.55,2.16),(.102,.019,1.97))
 part(tube,(x,2.51,2.16),1.87,.024)
 for a in [-1,1]:
  part(rim,(x,2.51,2.16+a*.96),.102,.046)
  part(rim,(x+.046*a,2.475,2.16),1.95,.006)
 for j in range(10):
  part(rim,(x,2.466,1.27+.198*j),(.127,.018,.012))
 area('Grazing strip',(x,2.43,2.18),(x+s*1.76,3.38,1.4),.08,1.76,33,cold)
 part(rim,(s*4.73,-2,.072),(.055,10.72,.144))
 part(steel,(s*4.69,-2,.147),(.025,10.72,.009))
 for j in range(10):
  y=-6.93+j
  for h in (.56,2.58):
   part(rim,(s*4.755,y,h),.012,.025).rotation_euler.y=math.pi/2
 for j in range(8):
  part(steel,(s*2.15,1.6-j*1.1,.002),.004,.025)
# High-level louvres and raking light across the floor
for j in range(10):part(rim,(3.82,-1.7,2.07+j*.102),(.035,2.85,.045))
for a in [-1,1]:part(rim,(4.25,-1.7+a*1.44,2.55),(.92,.05,1.16))
beam=b.data.lights.new('Through grille','SPOT')
beam.energy=1150;beam.color=cold;beam.spot_size=.82;beam.spot_blend=.67;beam.shadow_soft_size=.024
key=b.data.objects.new(beam.name,beam);sc.collection.objects.link(key)
key.location=(4.59,-2.39,3.04)
key.rotation_euler=(Vector((.25,.25,0))-key.location).to_track_quat('-Z','Y').to_euler()
parts=[]
for m,obs in groups.items():
 b.ops.object.select_all(action='DESELECT')
 for o in obs:o.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join()
 o=b.context.object;o.name=m.name;b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 parts.append(o)
b.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
b.ops.export_scene.gltf(filepath=str(dst/'fixtures.glb'),export_format='GLB',use_selection=True,export_texcoords=False)
# Light receivers slightly in front of existing concrete panels.
verts=[];faces=[];uvs=[]
def quad(p,u,v,rect):
 i=len(verts);p,u,v=map(Vector,(p,u,v));verts.extend([p,p+u,p+u+v,p+v]);faces.append((i,i+1,i+2,i+3))
 x,y,w,h=rect
 uvs.extend([((x+a*w)/2048,(y+d*h)/1536) for a,d in [(0,0),(1,0),(1,1),(0,1)]])
quad((-4.76,-7.41,.0005),(9.52,0,0),(0,10.72,0),(6,6,1012,1140))
for i,(p,u) in enumerate([((-4.76,3.305,0),(9.52,0,0)),((4.76,-7.405,0),(-9.52,0,0)),((-4.755,-7.41,0),(0,10.72,0)),((4.755,3.31,0),(0,-10.72,0))]):
 quad(p,u,(0,0,4.1),(1030,384*i+6,1012,372))
mesh=b.data.meshes.new('Irradiance atlas')
mesh.from_pydata(verts,[],faces);mesh.update()
uv=mesh.uv_layers.new()
for i,xy in enumerate(uvs):uv.data[i].uv=xy
receiver=b.data.objects.new('Bake only',mesh);sc.collection.objects.link(receiver)
mat=b.data.materials.new('Neutral receiver');mat.use_nodes=True;mesh.materials.append(mat)
mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.16,.16,.16,1)
img=b.data.images.new('STORAGE irradiance',2048,1536,float_buffer=True)
node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=img;mat.node_tree.nodes.active=node
b.ops.object.select_all(action='DESELECT');receiver.select_set(True);b.context.view_layer.objects.active=receiver
sc.render.bake.margin=4
b.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'})
sc.view_settings.view_transform='Standard'
sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGB';sc.render.image_settings.quality=79
img.save_render(str(dst/'light.webp'),scene=sc)
receiver.hide_render=True;receiver.hide_set(True)
node.image=b.data.images.load(str(dst/'light.webp'));node.image.pack()
b.data.images.remove(img)
exec((base/'concrete.py').read_text(encoding='utf-8-sig'))
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(base/'Night08.blend'),compress=True)


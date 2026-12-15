import bpy as b, math, os, random
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(8)
M={}
for name,v,metal in [('cement',.19,0),('floor',.105,.18),('iron',.05,.48),('chrome',.45,.76),('case',.018,.12),('rubber',.007,0),('paper',.72,0),('light',1,0),('stripe',.38,0)]:
 m=M[name]=b.data.materials.new(name);m.diffuse_color=(v,v,v,1);m.metallic=metal;m.roughness=.38 if metal else .78
 m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 shader.inputs['Base Color'].default_value=m.diffuse_color
 shader.inputs['Metallic'].default_value=metal
 shader.inputs['Roughness'].default_value=m.roughness
groups={}
def obj(mat,dims,pos,rot=(0,0,0),bevel=0,cylinder=False):
 key=(dims,bevel,cylinder,mat)
 if key in cache:
  o=cache[key].copy();b.context.scene.collection.objects.link(o)
 else:
  if cylinder:b.ops.mesh.primitive_cylinder_add(vertices=16,radius=1,depth=2)
  else:b.ops.mesh.primitive_cube_add()
  o=b.context.object;o.dimensions=dims;b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  o.data.materials.append(M[mat])
  if bevel:
   mod=o.modifiers.new('edge','BEVEL');mod.width=bevel;mod.segments=3;b.ops.object.modifier_apply(modifier=mod.name)
  cache[key]=o
 o.location=pos;o.rotation_euler=rot;groups.setdefault(mat,[]).append(o);return o
cache={}
def box(mat,x,y,z,w,d,h,r=0,a=0):return obj(mat,(w,d,h),(x,y,z),(0,0,a),r)
def rod(mat,p,q,r):
 v=Vector(q)-Vector(p);obj(mat,(2*r,2*r,v.length),(Vector(p)+Vector(q))/2,v.to_track_quat('Z','Y').to_euler(),0,True)
box('floor',0,-2,-.08,10,12,.16)
box('case',0,-2,4.2,10,12,.2)
for i in range(-5,5):
 for z in range(2):
  for y in (3.4,-7.5):box('cement',i+.5,y,1.025+2.05*z,.995,.18,2.045,.007)
for s in (-1,1):
 for j in range(11):box('cement',s*4.86,j-7,2.05,.2,.993,4.1,.008)
 for x in [2.4,4.35]:box('iron',s*x,3,2,.28,.7,4,.02)
 for i in range(17):box('stripe',s*2.25,2.1-i*.49,.002,.22,.21,.003,0,s*.48)
 for x in (2.9,3.2,3.55,4.2):
  rod('iron',(s*x,-7,3.65),(s*x,3.2,3.65),.115)
  for y in range(-6,4,2):rod('chrome',(s*x,y,3.65),(s*x,y+.055,3.65),.13)
 for j in range(3):
  for i in range(20):
   def pt(k):return (s*(2.55+j*.14),-3+k*.3,3.71-(.32+j*.15)*math.sin(k*math.pi/20))
   rod('rubber',pt(i),pt(i+1),.012)
for i in range(38):box('iron',0,3.04,i*.09+.045,4.65,.14,.088,.012)
for y in (1,-3.6):
 box('case',0,y,3.38,3,.32,.13,.025)
 for x in (-1.25,1.25):rod('iron',(x,y,3.4),(x,y,4.1),.015)
 for dy in (-.08,.08):rod('light',(-1.38,y+dy,3.29),(1.38,y+dy,3.29),.032)
# garment rack
for x in (-1.94,1.94):
 rod('chrome',(x,1.12,.1),(x,1.12,2.25),.031)
 rod('iron',(x,1.12,.1),(x,1.12,.88),.044)
 box('iron',x,1.12,.085,.09,.92,.07,.012)
 for y in (.76,1.48):rod('rubber',(x-.04,y,.059),(x+.04,y,.059),.059)
for z in (.17,2.23):rod('chrome',(-1.99,1.12,z),(1.99,1.12,z),.032)
for x in (-1.62,-1.03,0,1.03,1.62):
 for i in range(12):
  def hook(k):return (x+.055*math.cos(k*.39),1.12,2.25+.055*math.sin(k*.39))
  rod('chrome',hook(i),hook(i+1),.008)
 rod('chrome',(x,1.12,2.2),(x,1.12,2.02),.009)
 if x:
  box('iron',x,1.12,2,.055,.05,.09,.01)
# flight cases
for x,y,z,w in [(-3.23,1,.32,1.32),(-4.22,1.55,.32,.58),(3.97,1.92,.32,.93),(3.97,1.92,.96,.85),(-3.6,-4,.32,1.5)]:
 box('case',x,y,z,w,.8,.63,.02)
 for dz in (-.29,.15,.29):box('chrome',x,y,z+dz,w+.012,.82,.023,.004)
 for s in (-1,1):
  box('chrome',x+s*(w/2-.012),y-.4,z,.03,.03,.62)
  box('chrome',x+s*w*.31,y-.42,z+.125,.08,.036,.105,.009)
for z in (1.01,1.75):
 box('case',-3.23,1,z,1.02,.76,.73,.055)
 box('iron',-3.29,.62,z,.82,.07,.65,.035)
 box('rubber',-3.29,.58,z,.76,.04,.58,.019)
 for i in range(11):box('rubber',-2.81,.61,z+.23-i*.023,.1,.02,.01)
 for i in range(2):rod('chrome',(-2.81,.61,z-.10-i*.12),(-2.81,.56,z-.10-i*.12),.04)
# archive grid
box('case',3.24,1.52,1.39,1.73,.14,2.78,.024)
for x in (2.39,4.09):box('chrome',x,1.4,1.39,.038,.06,2.78)
for i in range(23):rod('iron',(2.41+i*.075,1.4,.04),(2.41+i*.075,1.4,2.74),.009)
for i in range(37):rod('iron',(2.4,1.39,.03+i*.075),(4.1,1.39,.03+i*.075),.009)
for x in (-4.65,4.65):
 for z in (.22,.32,2.98):rod('iron',(x,-7,z),(x,3,z),.04)
exec((out/'detail.py').read_text())
for name,obs in groups.items():
 b.ops.object.select_all(action='DESELECT')
 for o in obs:o.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join();o=b.context.object;o.name=name
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
b.context.preferences.filepaths.save_version=0
b.ops.export_scene.gltf(filepath=str(out.parent/'dist/walk/room.glb'),export_format='GLB')

exec((out/'finish.py').read_text())
b.ops.wm.save_as_mainfile(filepath=str(out/'Storage08.blend'))

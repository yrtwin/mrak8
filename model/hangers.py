"""Blender background build. Static frame, four identical spring clips and one coat hanger."""
from pathlib import Path
import bpy as b, math, runpy
from mathutils import Vector
from math import sin,cos,pi
base=Path(__file__).resolve().parent
dst=base.parent/'dist/walk'
# Recreate the frame without legacy hooks. Export with the original web materials.
ctx=runpy.run_path(str(base/'build.py'))
for mat in b.data.materials:
 if not mat.node_tree:continue
 bs=mat.node_tree.nodes.get('Principled BSDF')
 if not bs:continue
 for socket in ('Base Color','Normal'):
  for link in list(bs.inputs[socket].links):mat.node_tree.links.remove(link)
 bs.inputs['Roughness'].default_value=mat.roughness
 bs.inputs['Emission Strength'].default_value=0
b.ops.export_scene.gltf(filepath=str(dst/'room.glb'),export_format='GLB',export_lights=False,export_cameras=False)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
metal=b.data.materials.new('Satin steel')
metal.use_nodes=True
bs=metal.node_tree.nodes.get('Principled BSDF')
bs.inputs['Metallic'].default_value=.77
bs.inputs['Roughness'].default_value=.29
vc=metal.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Tint'
metal.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
bright=(.68,.7,.74,1);dark=(.067,.073,.082,1);black=(.009,.009,.01,1)
def start():
 global verts,faces,colors,smooth
 verts=[];faces=[];colors=[];smooth=[]
def finish(name,loc):
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 mesh.materials.append(metal)
 tint=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
 for a,col in zip(tint.data,colors):a.color=col
 for f,flag in zip(mesh.polygons,smooth):f.use_smooth=flag
 o=b.data.objects.new(name,mesh);sc.collection.objects.link(o);o.location=loc
 return o
def face(indices,soft=False):
 faces.append(indices);smooth.append(soft)
def pipe(points,r,col=bright,n=10):
 pts=list(map(Vector,points))
 for j,p in enumerate(pts):
  v=(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
  if not j:normal=v.orthogonal().normalized()
  tangent=v.cross(normal).normalized();normal=tangent.cross(v).normalized()
  k=len(verts)
  for i in range(n):
   a=2*pi*i/n
   verts.append(p+r*(normal*cos(a)+tangent*sin(a)));colors.append(col)
  if not j:face(list(reversed(range(k,k+n))))
  else:
   for i in range(n):
    q=(i+1)%n;face((k-n+i,k-n+q,k+q,k+i),True)
 face(list(range(k,k+n)))
def rod(a,b,r,col=bright,n=10):pipe([a,b],r,col,n)
def plate(x,y,z,w,d,h,col=bright,angle=0):
 k=len(verts)
 for t in [-h/2,h/2]:
  for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:
   verts.append((x+u,y+v*cos(angle)-t*sin(angle),z+v*sin(angle)+t*cos(angle)));colors.append(col)
 for ids in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:face([k+i for i in ids])
slots=[-1.62,-1.03,0,1.03,1.62]
# Crooks wrap around the crossbar. The spindle turns below the fixed hook.
start()
for x in slots:
 points=[]
 for j in range(25):
  a=-.64+j*3.92/24
  points.append((x+.028*cos(a),.04*cos(a),.048*sin(a)-.009))
 points.extend([(x-.024,-.035,-.044),(x-.013,-.018,-.064),(x,0,-.077),(x,0,-.106)])
 pipe(points,.0064)
 rod(points[0],points[1],.008,dark)
 rod((x,0,-.113),(x,0,-.087),.019,dark,16)
 rod((x,0,-.105),(x,0,-.092),.020,bright,16)
 for d in (-1,1):
  a=x+d*.049
  rod((a-.006,0,0),(a+.006,0,0),.036,dark,16)
for s in (-1,1):
 x=1.94*s
 rod((x,0,-.095),(x,0,.022),.042,dark,16)
 rod((x-.071,0,-.02),(x+.071,0,-.02),.041,bright,16)
 for z in (-.086,-.072,-1.38,-1.405):
  rod((x,0,z),(x,0,z+.009),.047,bright,16)
 rod((x,-.043,-1.34),(x,-.061,-1.34),.018,dark)
 rod((x,-.061,-1.34),(x,-.068,-1.34),.012,bright,6)
 for y in (-.36,.36):
  rod((x-.051,y,-2.191),(x+.051,y,-2.191),.033,bright,16)
  rod((x-.056,y,-2.191),(x+.056,y,-2.191),.015,dark,8)
fixed=finish('Hardware',(0,1.12,2.25))
start()
rod((0,0,0),(0,0,-.076),.008)
rod((0,0,-.044),(0,0,-.068),.015,dark)
rod((-.054,0,-.075),(.054,0,-.075),.011,bright,16)
for s in [-1,1]:
 # Rolled tips with soft pads gripping both faces of the crown.
 plate(0,s*.017,-.108,.087,.007,.084,bright,s*.47)
 plate(0,s*.044,-.15,.095,.013,.029,black,s*.26)
 plate(0,s*.05,-.147,.099,.006,.02,bright,s*.26)
 plate(0,s*.015,-.046,.058,.006,.061,bright,-s*.45)
 for j in range(4):plate(0,s*(.021+j*.003),-.036+j*.006,.05,.003,.002,dark,-s*.45)
 rod((s*.052,0,-.075),(s*.058,0,-.075),.014,dark,12)
pipe([(-.022+.044*i/56,.014*cos(i*pi/7),-.075+.014*sin(i*pi/7)) for i in range(57)],.003,dark,6)
clip=finish('SpringClip',(slots[0],1.12,2.14))
start()
rod((0,0,0),(0,0,-.143),.011)
for z in [-.016,-.046,-.104]:rod((0,0,z),(0,0,z-.014),.016,dark)
# Double bent shoulder wire with a dark nonslip contact sleeve.
for s in [-1,1]:
 pipe([(0,0,-.087),(.048*s,0,-.12),(.15*s,0,-.239),(.31*s,0,-.393),(.401*s,0,-.466),(.411*s,0,-.482),(.412*s,0,-.499),(.402*s,0,-.514),(.381*s,0,-.522),(0,0,-.522)],.009,bright,12)
 rod((s*.223,0,-.309),(s*.308,0,-.391),.013,dark)
 rod((s*.314,0,-.396),(s*.399,0,-.464),.013,dark)
plate(0,0,-.097,.077,.034,.044,dark)
rod((0,-.021,-.097),(0,.021,-.097),.011,bright,12)
hanger=finish('Shoulder',(0,1.12,2.14))
b.ops.object.select_all(action='SELECT')
b.ops.export_scene.gltf(filepath=str(dst/'hangers.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE')
for j in (1,3,4):
 o=clip.copy();o.location.x=slots[j];sc.collection.objects.link(o)
b.ops.import_scene.gltf(filepath=str(dst/'room.glb'))
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(base/'Rail08.blend'),compress=True)

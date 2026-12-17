import bpy,bmesh
from math import *
from mathutils import Matrix as M,Vector
from pathlib import Path
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
materials={}
for name,color,met in [('leather',0x18181a,.05),('black',0x09090b,.12),('steel',0xbab9b5,.65),('nickel',0x67696b,.48),('carbon',0x303033,.32),('bone',0xe8dfce,.1),('red',0xdc2a16,.18),('amber',0xff5322,.03),('wax',0x111113,.18)]:
 m=bpy.data.materials.new(name);m.diffuse_color=[((color>>i&255)/255)**2.2 for i in [16,8,0]]+[1];m.metallic=met;m.roughness=.32 if met else .7;materials[name]=m
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=m.diffuse_color
 bs.inputs['Metallic'].default_value=met
 bs.inputs['Roughness'].default_value=.45
parts={}
group='Cases'
def part(m,bev=0,key=None):
 k=(key or group,m,bev)
 if k not in parts:parts[k]=bmesh.new()
 return parts[k]
def trans(p,a=0,axis='Z'):return M.Translation(p)@M.Rotation(a,4,axis)
def box(m,p,d,b=0,a=0,key=None):
 bmesh.ops.create_cube(part(m,b,key),size=1,matrix=trans(p,a)@M.Diagonal((*d,1)))
def cyl(m,p,r,h,axis='Z',n=32,r2=None,key=None):
 bm=part(m,0,key)
 v=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h,matrix=trans(p,0 if axis=='Z' else pi/2,'X' if axis=='Y' else 'Y'))['verts']
 for x in v:
  for f in x.link_faces:f.smooth=len(f.verts)==4
def wire(m,pts,r):
 bm=part(m)
 last=None
 for i,p in enumerate(pts):
  v=Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)])
  mat=M.Translation(p)@v.to_track_quat('Z','Y').to_matrix().to_4x4()
  ring=[bm.verts.new(mat@Vector((r*cos(j*pi/5),r*sin(j*pi/5),0))) for j in range(10)]
  if last:
   for j in range(10):bm.faces.new([last[j-1],last[j],ring[j],ring[j-1]]).smooth=True
  last=ring
def arc(m,x,y,z,r,w,start=0,end=2*pi):
 wire(m,[(x+r*cos(start+(end-start)*j/64),y+r*sin(start+(end-start)*j/64),z) for j in range(65)],w)
box('black',(0,0,.939),(2.86,1.04,.066),.012)
box('steel',(0,-.52,.94),(2.83,.012,.014))
for s in [-1,1]:
 group='FlightCase'+str(s)
 x=.682*s
 box('leather',(x,0,.536),(1.294,.94,.748),.012)
 for z in [.17,.715,.75,.9]:
  box('steel',(x,0,z),(1.314,.966,.022),.003)
  for j in range(13):cyl('carbon',(x-.6+j*.1,-.485,z),.004,.005,'Y',8)
 for k in [-1,1]:
  u=x+k*.642
  for t in [-1,1]:
   box('nickel',(u,.464*t,.54),(.034,.04,.733),.004)
   for z in [.19,.884]:box('steel',(u,.465*t,z),(.078,.08,.08),.015)
   cyl('black',(u-k*.105,t*.368,.071),.071,.054,'X')
   cyl('steel',(u-k*.105,t*.368,.071),.034,.063,'X')
   box('nickel',(u-k*.105,t*.368,.146),(.084,.11,.056))
  u=x+k*.445
  box('steel',(u,-.49,.732),(.133,.023,.174),.009)
  box('black',(u,-.505,.732),(.109,.015,.15),.006)
  box('steel',(u,-.518,.752),(.053,.018,.091),.004)
  box('nickel',(u,-.535,.703),(.078,.02,.036),.005)
  for z in [.231,.47,.657,.84]:cyl('steel',(x+k*.642,-.487,z),.006,.008,'Y',10)
 box('nickel',(x,-.483,.441),(.292,.022,.158),.009)
 box('black',(x,-.498,.441),(.26,.018,.128),.006)
 for k in [-1,1]:box('steel',(x+.095*k,-.516,.447),(.015,.021,.081))
 cyl('steel',(x,-.521,.41),.014,.204,'X')
 cyl('leather',(x,-.521,.41),.019,.148,'X')
 group='Monitor'+str(s)
 u=1.77*s
 box('black',(u,.21,.045),(.598,.55,.084),.014)
 cyl('nickel',(u,.21,.6),.046,1.09)
 cyl('black',(u,.21,.43),.06,.77)
 box('leather',(u,.21,1.61),(.635,.51,.987),.022)
 box('carbon',(u,-.052,1.61),(.604,.023,.948),.008)
 for z,r in [(1.46,.259),(1.89,.124)]:
  for m,f,y in [('black',1,-.075),('nickel',.93,-.083),('black',.91,-.091),('carbon',.78,-.099),('black',.68,-.108)]:
   cyl(m,(u,y,z),r*f,.018,'Y',64)
  cyl('nickel',(u,-.131,z),r*.31,.052,'Y',48,r*.17,key='cone'+str(s)+str(z))
 for k in [-1,1]:
  for z in [1.18,2.035]:cyl('steel',(u+.263*k,-.07,z),.009,.013,'Y',10)
 box('amber',(u,-.067,1.175),(.048,.01,.006))
 group='Deck'+str(s)
 x=.91*s
 box('black',(x,0,1.022),(.956,.902,.101),.016)
 box('nickel',(x,0,1.079),(.948,.898,.029),.008)
 box('carbon',(x,0,1.097),(.93,.88,.012),.003)
 u=.847*s
 for m,r,z,h in [('black',.366,1.111,.016),('steel',.352,1.132,.028),('black',.345,1.151,.012),('wax',.329,1.16,.009)]:
  cyl(m,(u,.044,z),r,h,n=96)
 for j in range(96):
  a=j*pi/48
  box('bone',(u+.349*cos(a),.044+.349*sin(a),1.147),(.008,.009,.003),a=a)
 cyl('steel',(u,.044,1.178),.013,.028)
 for m,r,z in [('black',.075,1.124),('steel',.055,1.15),('black',.037,1.19)]:
  cyl(m,(s*1.268,.294,z),r,.044)
 wire('steel',[(s*1.285,.399,1.225),(s*1.268,.294,1.225),(s*1.244,.053,1.211),(s*1.215,-.036,1.2),(s*1.11,-.121,1.195),(s*1.05,-.135,1.191)],.011)
 box('black',(1.055*s,-.135,1.191),(.095,.046,.032),.006,.2*s)
 box('red',(1.028*s,-.133,1.174),(.032,.023,.015))
 box('black',(s*1.324,-.121,1.108),(.022,.365,.01))
 box('steel',(s*1.324,-.14,1.13),(.074,.042,.026),.004)
 for j in range(15):box('bone',(1.28*s,-.29+j*.024,1.105),(.021,.002,.003))
 for k in [-1,1]:
  for y in [-.405,.408]:cyl('steel',(x+.429*k,y,1.106),.009,.006,n=10)
 for j in range(3):
  wire('black' if j!=1 else 'red',[(s*(.65+j*.17),.399,1.038),(s*(.65+j*.17),.59,1.01),(s*1.33,.68,.71-j*.1),(s*1.58,.51,.59-j*.07),(s*1.77,.45,1.311)],.011)
group='Mixer'
box('black',(0,0,1.035),(.85,.906,.12),.009)
box('carbon',(0,0,1.102),(.822,.89,.018),.005)
for x in [-.38,-.211,.211,.38]:box('steel',(x,0,1.112),(.002,.83,.002))
for s in [-1,1]:
 for j in range(6):
  x=.318*s
  y=.363-.101*j
  cyl('black',(x,y,1.124),.039,.023)
  cyl('steel' if j==0 else 'nickel',(x,y,1.155),.03,.047,n=20)
  box('bone',(x,y+.016,1.18),(.005,.022,.004))
 for j in range(4):box('red' if j==2 else 'bone',(.316*s,-.215-j*.057,1.128),(.094,.039,.026),.005)
for j in range(3):
 x=(j-1)*.142
 box('black',(x,-.071,1.118),(.018,.28,.009))
 for k in range(11):box('steel',(x-.041,-.197+.025*k,1.114),(.029 if k%5==0 else .015,.003,.003))
 box('steel',(x,-.071,1.157),(.102,.054,.042),.005,key='EQ'+str(j))
box('black',(0,.277,1.126),(.411,.263,.028),.008)
box('black',(0,-.365,1.119),(.398,.021,.012))
box('bone',(0,-.365,1.15),(.057,.104,.04),.004,key='Master')
# Crate with staggered sleeves
group='Records'
for x in [-2.67,-2.16]:box('carbon',(x,-.14,.229),(.028,.69,.455),.005)
for y in [-.48,.2]:box('carbon',(-2.41,y,.21),(.54,.034,.42),.006)
for j in range(15):box(['leather','bone','carbon','red','black'][j%5],(-2.41,-.43+j*.042,.32+sin(j)*.018),(.466,.026,.495),.003)
group='Controls'
box('black',(1.125,-.572,.949),(.572,.312,.046),.008)
for j in range(3):box('bone',((j-1)*.142,-.283,1.128),(.13,.072,.028),.004,key='Pad'+str(j))
for s in [-1,1]:
 for j in range(2):box('black',(s*(.667+j*.31),-.367,1.122),(.295,.109,.032),.006)
group='Headphones'
arc('leather',1.04,-.026,1.223,.188,.025,-.4,pi+.36)
for s in [-1,1]:
 cyl('black',(1.04+.164*s,-.114,1.232),.087,.067,'X')
 cyl('steel',(1.04+.195*s,-.114,1.232),.069,.016,'X')
wire('black',[(1.2,-.12,1.2),(1.345,-.26,1.16),(1.377,-.55,1.023),(1.373,-.587,.74),(1.49,-.559,.54),(1.54,-.48,.55),(1.51,-.14,.9),(1.37,.12,1.018)],.008)
for (name,m,b),bm in parts.items():
 me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
 o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(materials[m])
 if name=='Headphones':
  o.location=(.065,-.518,-.25)
 if b:
  mod=o.modifiers.new('Edges','BEVEL');mod.width=b;mod.segments=2;mod.harden_normals=True
bpy.ops.wm.save_as_mainfile(filepath=str(base/'FM08.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base.parent/'dist/studio/fm08.glb'),export_apply=True,export_format='GLB')

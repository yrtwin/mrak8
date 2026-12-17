"""Blender background script. Pass the directory with the four original PNGs after --."""
import bpy, sys, numpy as np, bmesh
from math import sin,cos,pi,exp,sqrt
from pathlib import Path
src=Path(sys.argv[-1])
base=Path(__file__).resolve().parent
out=base.parent/'dist'/'walk'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.view_settings.view_transform='Standard'
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.quality=94

def profile(img):
 w,h=img.size
 data=np.empty(w*h*4,dtype=np.float32)
 img.pixels.foreach_get(data)
 mask=data.reshape(h,w,4)[::-1,:,3]>.65
 L=mask.argmax(axis=1)
 R=w-1-mask[:,::-1].argmax(axis=1)
 ys=np.where(mask.sum(axis=1)>50)[0]
 y0,y1=ys[0],ys[-1]
 yb=int(y0+.88*(y1-y0))
 hem=h-1-mask[::-1].argmax(axis=0)
 from functools import lru_cache
 @lru_cache(None)
 def edge(t):
  y=int(y0+(yb-y0)*t)
  sl=slice(max(y0,y-9),y+10)
  return float(np.median(L[sl])),float(np.median(R[sl])),y
 from functools import lru_cache
 @lru_cache(None)
 def uv(t,u):
  l,r,y=edge(t)
  x=(l+r)/2+u*(r-l-14)/2
  bottom=np.median(hem[int(x)-4:int(x)+5])
  y+=max(0,(t-.67)/.33)**2*(max(yb+2,bottom-7)-yb)
  return (x/w,1-y/h)
 print(img.name,w,h,y0,y1,edge(1))
 return edge,uv

def build(name,offset):
 mats=[];profiles=[]
 for side in ['front','back']:
  img=bpy.data.images.load(str(src/(name+'_'+side+'.png')))
  profiles.append(profile(img))
  img.save_render(str(out/(name.lower()+'-'+side+'.webp')),scene=sc)
  img.pack()
  m=bpy.data.materials.new(name+'_'+side);m.use_nodes=True
  bs=m.node_tree.nodes.get('Principled BSDF')
  bs.inputs['Roughness'].default_value=.94
  tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=img
  m.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
  mats.append(m)
 verts=[(0,0,0)];faces=[];coords=[];indices=[]
 N=128
 def ring(t,inset=0,lift=0):
  a,b,_=profiles[0][0](t)
  c,d,_=profiles[1][0](t)
  radius=((b-a)+(d-c))*.25*.000284
  if t<.025:radius*=sqrt(t/.025)
  for k in range(N):
   angle=2*pi*k/N
   u=sin(angle);v=cos(angle)
   seam=exp(-((u-.024*sin(7*t))/.062)**2)
   wave=.026*sin(7*angle+3*t)+.014*cos(11*angle-2*t)+.008*sin(19*angle+4*t)
   fold=.074*exp(-((u+.15+.09*sin(t*4))/.11)**2)*exp(-((t-.36)/.39)**2)
   depth=radius*(.54-.17*t)*(1+wave-.042*seam-fold)
   x=u*(radius-inset)+.003*sin(5*t)
   y=-v*(depth-inset)
   z=-.398*t-.044*(1-abs(u)**1.4)*t**3+lift
   verts.append((x,y,z))
  return len(verts)-N
 prev=None
 # Roll the hem and continue up the inside to a separate crown.
 # No polygon spans the opening at the bottom.
 lining=mats[1].copy()
 lining.name=name+'_lining_back'
 mats.append(lining)
 outer=[(j*j/5184,0,0) for j in range(1,73)]
 lip=[(1,.001,-.002),(1,.004,-.003),(1,.007,-.002),(1,.008,0)]
 inner=[(j/32,.008*min(1,j/6),-.006*(1-j/32)) for j in range(31,0,-1)]
 for row,(t,inset,lift) in enumerate(outer+lip+inner):
  cur=ring(t,inset,lift)
  for k in range(N):
   l=(k+1)%N
   side=int(N//4<=k<3*N//4)
   def uv(r,n):
    u=sin(2*pi*n/N)
    if row>=len(outer):
     return profiles[1][1](.18+.80*r,.93*u)
    return profiles[side][1](max(.009,r),(-1 if side else 1)*u)
   if prev is None:
    faces.append((0,cur+k,cur+l))
    coords.append([uv(t,0),uv(t,k),uv(t,l)])
   else:
    faces.append((prev+k,cur+k,cur+l,prev+l))
    coords.append([uv(pt,k),uv(t,k),uv(t,l),uv(pt,l)])
   indices.append(2 if row>=len(outer) else side)
  prev=cur;pt=t
 apex=len(verts)
 verts.append((0,0,-.006))
 for k in range(N):
  l=(k+1)%N
  faces.append((prev+k,apex,prev+l))
  coords.append([uv(pt,k),uv(0,0),uv(pt,l)])
  indices.append(2)
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 for m in mats:me.materials.append(m)
 layer=me.uv_layers.new()
 for f,side,uvs in zip(me.polygons,indices,coords):
  f.material_index=side;f.use_smooth=True
  for i,uv in zip(f.loop_indices,uvs):layer.data[i].uv=uv
 bm=bmesh.new();bm.from_mesh(me)
 assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
 assert bm.calc_volume(signed=True)>0
 bm.free()
 obj=bpy.data.objects.new(name,me);sc.collection.objects.link(obj)
 bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
 # Export geometry only. The site shares the photo textures with product details.
 bpy.ops.export_scene.gltf(filepath=str(out/(name.lower()+'.glb')),use_selection=True,export_format='GLB',export_materials='EXPORT',export_image_format='NONE',export_yup=True)
 obj.location.x=offset
build('Leopard',-.30)
build('Camo',.30)
bpy.ops.wm.save_as_mainfile(filepath=str(base/'MRAK8-Beanies.blend'),compress=True)

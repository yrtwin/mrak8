# Generate seamless fields in metres; both Blender and WebGL read the same maps.
def surface(floor):
 N=1024
 rng=np.random.default_rng(108 if floor else 208)
 y,x=np.mgrid[:N,:N].astype('f')/N
 def noise(w,h=None):
  h=h or w
  a=rng.standard_normal((h,w)).astype('f')
  i=(x*w).astype(int);j=(y*h).astype(int)
  u=x*w-i;v=y*h-j
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (a[j,i]*(1-u)+a[j,(i+1)%w]*u)*(1-v)+(a[(j+1)%h,i]*(1-u)+a[(j+1)%h,(i+1)%w]*u)*v
 grain=noise(N)
 cloud=sum(noise(n)*p for n,p in [(4,.55),(9,.42),(19,.4),(38,.35),(86,.3),(187,.28),(474,.28)])
 pit=np.maximum(0,noise(440)+grain*.64-1.6)
 a=.54+cloud*.085+grain*.047-pit*.19
 if floor:
  # Saw cuts, scuffed concrete and overlapping tyre sweeps.
  for d in (x,y):
   e=d*2%1
   a-=np.exp(-np.minimum(e,1-e)*360)*(.31+grain*.034)
   a+=.12*np.exp(-abs(e-.005)*390)
  a+=.033*noise(22,660)
  for cx,cy,r in [(.8,.71,.64),(.68,.75,.49),(.09,.34,.64)]:
   d=np.hypot(x-cx,y-cy)
   a-=np.exp(-((d-r)/.019)**2)*(.09+.048*np.cos(d*1600))*np.sin(x*np.pi)*np.sin(y*np.pi)
 else:
  wet=noise(64,5)+noise(220,7)*.57+cloud*.38
  a-=np.maximum(0,wet-.7)*.088
  a+=noise(480,13)*.022
  for u in [.12,.38,.62,.88]:
   for v in [.14,.39,.61,.86]:
    d=np.hypot(x-u,y-v)
    a+=.19*np.exp(-((d-.006)/.0016)**2)
    a-=.42*np.clip((.006-d)*900,0,1)
    a-=.12*np.exp(-abs(x-u)*185)*np.exp(-abs(y-v)*14)*(y<v)
 # Hairline fractures with eroded edges
 for j in range(12):
  px,py=rng.uniform(0,N,2)
  ang=rng.uniform(0,6.28)
  for step in range(int(rng.uniform(42,252))):
   ix=int(px)%N;iy=int(py)%N
   a[iy,ix]*=.57
   a[iy,(ix+1)%N]*=1.09
   ang+=rng.normal(0,.15)
   px+=math.cos(ang);py+=math.sin(ang)
 name='floor' if floor else 'cement'
 arr=np.ones((N,N,4),'f')
 arr[:,:,:3]=np.clip(a[:,:,None],.04,.98)**2.2
 im=b.data.images.new(name+' relief',N,N,float_buffer=True)
 im.pixels.foreach_set(arr.ravel())
 im.save_render(str(dst/(name+'.webp')),scene=sc)
 b.data.images.remove(im)
 m=b.data.materials[name];nodes=m.node_tree.nodes;link=m.node_tree.links.new
 tex=nodes.new('ShaderNodeTexImage');tex.image=b.data.images.load(str(dst/(name+'.webp')));tex.image.pack()
 tex.projection='BOX';tex.location=(-600,-550)
 scale=nodes.new('ShaderNodeVectorMath');scale.operation='SCALE';scale.inputs['Scale'].default_value=.25
 scale.location=(-840,-550);link(next(n for n in nodes if n.type=='TEX_COORD').outputs['Object'],scale.inputs[0]);link(scale.outputs[0],tex.inputs[0])
 bump=next(n for n in nodes if n.type=='BUMP')
 link(tex.outputs[0],bump.inputs['Height'])
 bs=nodes.get('Principled BSDF')
 mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.8;mix.location=(-120,270)
 link(bs.inputs['Base Color'].links[0].from_socket,mix.inputs[1]);link(tex.outputs[0],mix.inputs[2])
 link(mix.outputs[0],bs.inputs['Base Color'])
 bs.inputs['Roughness'].default_value=.46 if floor else .86
surface(False)
surface(True)

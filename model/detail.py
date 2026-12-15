# Round cable runs, hanging rigging and service hardware
def hose(points,r=.016,mat='rubber',closed=False):
 verts=[];faces=[];pts=list(map(Vector,points))
 for j,p in enumerate(pts):
  v=(pts[(j+1)%len(pts) if closed else min(j+1,len(pts)-1)]-pts[j-1 if closed else max(0,j-1)]).normalized()
  if j==0:n=v.orthogonal().normalized()
  t=v.cross(n).normalized();n=t.cross(v).normalized()
  for k in range(8):
   a=k*math.pi/4;verts.append(p+r*(n*math.cos(a)+t*math.sin(a)))
   if j or closed:
    i=(j-1)%len(pts);q=(k+1)%8
    faces.append((8*i+k,8*i+q,8*j+q,8*j+k))
 mesh=b.data.meshes.new(mat);mesh.from_pydata(verts,[],faces);mesh.materials.append(M[mat])
 for f in mesh.polygons:f.use_smooth=True
 o=b.data.objects.new(mat,mesh);b.context.scene.collection.objects.link(o);groups[mat].append(o)
def curve(fn,count=40,r=.015,mat='rubber'):
 hose([fn(j/count) for j in range(count+1)],r,mat)
for s in (-1,1):
 for j in range(4):
  curve(lambda u:(s*(1.12+3.45*u),1.52+j*.16+.3*math.sin(5*u),3.94-.32*u-(.47+j*.095)*math.sin(math.pi*u)),r=.009+j*.002)
 for j in range(3):
  x=s*(2.61+.106*j)
  rod('iron',(x,2.78,.05),(x,2.78,4),.038)
  for z in (.22,1.42,2.93,3.55):rod('chrome',(x,2.78,z),(x,2.78,z+.045),.049)
 for z in (.3,1.18,2.15,3.06):
  box('iron',s*2.39,2.64,z,.27,.055,.16,.008)
  for off in (-.08,.08):rod('chrome',(s*2.39+off,2.59,z),(s*2.39+off,2.62,z),.018)
 for x in (2.1,2.4):
  box('stripe',s*x,-2,.002,.025,8,.002)
 for j in range(6):
  y=-6+j*1.6
  box('iron',s*4.68,y,1.5,.15,.22,2.96,.008)
  for z in (.4,1.6,2.7):box('chrome',s*4.59,y,z,.025,.23,.038)
 for j in range(2):
  curve(lambda t:(s*(3.92+.19*j+.11*math.sin(t*7)),.97+.19*j+.27*math.sin(t*5),3.63-3.59*t),r=.019)
 for j in range(3):
  curve(lambda t:(s*(3.52+.42*math.cos(t*6.28)),.51+.28*math.sin(t*6.28)+.024*j,.027+j*.027+.01*math.sin(8*t)),r=.016)
 curve(lambda t:(s*(4.25-1.96*t),.55-.73*t+.19*math.sin(t*10),.018),r=.014)
 rod('chrome',(s*2.29,-.284,.021),(s*2.17,-.37,.021),.021)
# interlocked links along archive and loose tail
for j in range(31):
 u=min(j/24,1);a=.9*(j%2)-.18
 x=4.07-1.61*u;y=1.285;z=2.84-.26*math.sin(u*math.pi)-max(0,j-24)*.066
 hose([(x+.049*math.cos(k)*int(j<=24)+.024*math.sin(k)*math.cos(a)*int(j>24),y+.024*math.sin(k)*math.sin(a),z+.024*math.sin(k)*math.cos(a)*int(j<=24)+.049*math.cos(k)*int(j>24)) for k in [n*math.pi/7 for n in range(14)]],.0065,'chrome',True)
box('iron',2.45,1.26,2.36,.117,.074,.134,.015)
for x in (2.88,3.61):
 for z in (2.30,1.42):box('chrome',x,1.32,z,.074,.022,.042,.005)
for x,y,z,w in [(-3.23,1,.32,1.32),(-4.22,1.55,.32,.58),(-3.6,-4,.32,1.5),(2.98,1,.23,.76),(3.76,1.05,.17,.60),(3.7,-5,.34,1.23)]:
 if x>0:
  h=.42 if z==.23 else .32 if z<.2 else .63
  box('case',x,y,z,w,.74,h,.02)
  for dz in (-h/2,h/2,.055):box('chrome',x,y,z+dz,w+.02,.77,.019,.004)
  for s in (-1,1):box('chrome',x+s*w*.49,y-.38,z,.022,.02,h)
 box('iron',x,y-.416,z,.26,.025,.12,.012)
 box('chrome',x,y-.447,z,.19,.035,.026,.008)
 for s in (-1,1):
  for j in range(7):rod('chrome',(x+s*(w/2-.022),y-.424,z-.12+j*.04),(x+s*(w/2-.022),y-.413,z-.12+j*.04),.006)
# trench drain
box('rubber',0,-2.16,.003,3.88,.18,.005)
for i in range(85):box('iron',-1.89+i*.045,-2.16,.007,.023,.165,.009)
for y in (-2.25,-2.07):box('chrome',0,y,.006,3.88,.016,.009)
for z in (1.01,1.75):
 for j in range(12):box('rubber',-2.717,.81+j*.031,z+.11,.012,.014,.23)
 for x in (-3.685,-2.897):
  for off in (-.302,.302):rod('chrome',(x,.576,z+off),(x,.59,z+off),.008)
for x in (-1.94,1.94):
 for z in (.88,2.18):rod('chrome',(x,1.12,z),(x,1.12,z+.052),.049)
for j in range(3):
 curve(lambda t:(-3.7+.23*j+.4*math.sin(t*math.pi),1.45+.32*math.sin(t*4),1.75-1.7*t),r=.012)


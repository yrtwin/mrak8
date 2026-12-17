import * as T from 'three'
import {GLTFLoader} from '../walk/GLTFLoader.js'

// UV rectangles match the five Cycles receivers in model/night.py.
export function prepareNight(loader){
 return Promise.all([
  new GLTFLoader().loadAsync('studio/fixtures.glb'),
  ...['light','cement','floor'].map(name=>loader.loadAsync('studio/'+name+'.webp'))
 ])
}
export function night(scene,room,paint,baked){
 const [fixtures,atlas,wall,floor]=baked
 atlas.colorSpace=T.SRGBColorSpace
 atlas.channel=1
 for(const map of [wall,floor]){
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
 }
 room.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,ground=m.name==='floor'
  if(!ground&&m.name!=='cement')return
  const g=o.geometry,p=g.attributes.position,uv=[],bake=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const side=Math.abs(x)>4.74&&Math.abs(g.attributes.normal.getX(i))>.7
   if(ground){
    uv.push(x*.25,-z*.25)
    bake.push((6+1012*(x+4.76)/9.52)/2048,(6+1140*(7.41-z)/10.72)/1536)
   }else{
    const row=side?(x<0?2:3):(z<0?0:1)
    const along=[x,-x,2.05-z,z-2.05][row]
    uv.push(along*.25,y*.25)
    bake.push((1030+1012*T.MathUtils.clamp(.5+along/(side?10.72:9.52),0,1))/2048,(6+384*row+372*y/4.1)/1536)
   }
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('uv1',new T.Float32BufferAttribute(bake,2))
  // Grayscale relief doubles as a roughness mask. Direct light still catches the ridges.
  m.map=ground?floor:wall
  m.bumpMap=m.map;m.bumpScale=ground ? .009:.016
  m.roughnessMap=m.map;m.roughness=ground ? .97:1.55
  m.metalness=ground ? .12:0
  m.color.setScalar(ground ? .063:.115)
  m.lightMap=atlas;m.lightMapIntensity=ground?16:21
  if(ground){
   // Analytic reflections of the twin battens broken up by the concrete grain.
   // No mirror camera, framebuffer or additional scene pass.
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     // Project the louvres onto the diffuse layer, including the penumbra.
     vec3 eye = cameraPosition;
     vec2 groundXZ = vec2(vMapUv.x,-vMapUv.y)*4.;
     float u = (eye.y+2.14)/max(.01,eye.y);
     vec2 ray = (groundXZ-eye.xz)*u+eye.xz;
     float grain = texture2D(map,vMapUv*vec2(.85,5.)).r;
     float dx = abs(ray.x)-2.394 + .55*(grain-.5);
     float dz = ray.y+2.5;
     float lobe = 1./(1.+18.*dx*dx+dz*dz*.18);
     float wearMask = smoothstep(.31,.73,grain)*smoothstep(.0,.45,eye.y);
     vec2 delta=groundXZ-vec2(4.59,2.39);
     float reach=dot(delta,vec2(-.87,-.49));
     float slat=sin(12.*reach);
     float footprint=1.-smoothstep(.15,1.,length((groundXZ-vec2(.9,.35))*vec2(.39,.55)));
     float scuffs=texture2D(map,vMapUv*vec2(.71,1.67)).r;
     outgoingLight*=clamp(.24+1.36*scuffs,.34,1.4);
     outgoingLight+=vec3(.072,.093,.13)*footprint*smoothstep(-.4,.75,slat)*scuffs;
     outgoingLight+=vec3(.13,.165,.21)*lobe*wearMask;
     #include <opaque_fragment>`)
   }
  }
  m.needsUpdate=true
 })
 fixtures.scene.traverse(o=>{
  if(!o.isMesh)return
  if(o.material.name==='opal')o.material=new T.MeshBasicMaterial({color:0xe5f2ff})
  else o.receiveShadow=true
 })
 scene.add(fixtures.scene)
 const bloom=paint(128,256,c=>{
  for(let x=0;x<128;x++){
   const k=Math.exp(-Math.abs(x-64)*.077)
   const g=c.createLinearGradient(0,0,0,256)
   for(const [t,a] of [[0,0],[.09,1],[.91,1],[1,0]])g.addColorStop(t,'rgba(188,220,255,'+k*a+')')
   c.fillStyle=g;c.fillRect(x,0,1,256)
  }
 })
 const glow=new T.MeshBasicMaterial({map:bloom,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false})
 for(const s of [-1,1]){
  const lamp=new T.Mesh(new T.PlaneGeometry(.76,2.18),glow)
  lamp.position.set(2.394*s,2.16,-2.445);scene.add(lamp)
 }
}

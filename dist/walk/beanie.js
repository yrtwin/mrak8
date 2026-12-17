import * as T from 'three'

// Reuse the rail geometry, maps and a single on-demand product viewer.
const hats=new Map()
let renderer,frame
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function addHatPart(index,mesh){
 const {geometry,material}=mesh
 material.side=T.FrontSide
 if(material.name.includes('_lining')){
  const p=geometry.attributes.position
  const colors=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   // Distance to the curved opening, in model units.
   const hem=.398+.044*(1-Math.pow(Math.min(1,Math.abs(p.getX(i))/.245),1.4))
   const depth=Math.max(0,hem+p.getY(i))
   const ao=.012+.92*Math.exp(-depth*32)
   colors.fill(ao,i*3,i*3+3)
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  material.vertexColors=true
 }
 if(!hats.has(index))hats.set(index,[])
 hats.get(index).push(mesh)
}

function display(holder,index){
 const parts=hats.get(index)
 if(!parts?.length){turnModel(holder,index,0);return}
 renderer??=new T.WebGLRenderer({alpha:true,antialias:true})
 cancelAnimationFrame(frame)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-.324,.324,.324,-.324,.1,4)
 camera.position.z=2
 const pose=new T.Group(),hat=new T.Group()
 scene.add(pose);pose.add(hat)
 for(const part of parts){
  const copy=new T.Mesh(part.geometry,part.material.clone())
  copy.material.color.setScalar(.96)
  copy.material.metalness=0
  copy.position.y=.22
  hat.add(copy)
 }
 const key=new T.DirectionalLight(0xfff9f1,1.9)
 key.position.set(-2,3,4)
 scene.add(key,new T.HemisphereLight(0xffffff,0xdfd5c6,1.85))
 const canvas=renderer.domElement,button=holder.parentElement
 renderer.setSize(704,704,false)
 canvas.style.cssText='touch-action:none;cursor:grab;min-width:0;min-height:0'
 canvas.setAttribute('aria-label',names[index])
 holder.style.gridTemplateColumns='minmax(0,1fr)'
 holder.style.gridTemplateRows='minmax(0,1fr)'
 holder.replaceChildren(canvas)
 button.lastChild.textContent='⟳ Оборот · Потяни, чтобы наклонить'
 let yaw=0,pitch=-.36,drag,skip=false
 function draw(){
  pose.rotation.x=pitch;hat.rotation.y=yaw
  renderer.render(scene,camera)
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary)return
  cancelAnimationFrame(frame);skip=false
  drag={x:e.clientX,y:e.clientY,yaw,pitch}
  canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
 }
 canvas.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!skip&&Math.hypot(dx,dy)<4)return
  skip=true
  yaw=drag.yaw+dx*.014
  pitch=T.MathUtils.clamp(drag.pitch+dy*.011,-Math.PI/2,1.1)
  draw()
 }
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;canvas.style.cursor='grab'}
 button.onclick=e=>{
  if(skip&&e.detail){skip=false;return}
  cancelAnimationFrame(frame)
  const from=yaw,tilt=pitch,start=performance.now()
  function spin(now){
   if(!holder.isConnected||canvas.parentElement!==holder)return
   const t=reduced.matches?1:Math.min(1,(now-start)/820)
   const ease=t*t*(3-2*t)
   yaw=from+Math.PI*ease
   pitch=tilt+(-.36-tilt)*ease-.38*Math.sin(Math.PI*ease)
   draw()
   if(t<1)frame=requestAnimationFrame(spin)
  }
  frame=requestAnimationFrame(spin)
 }
 draw()
 const cleanup=new MutationObserver(()=>{
  if(holder.isConnected)return
  cleanup.disconnect()
  if(canvas.parentElement===holder){
   cancelAnimationFrame(frame)
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
   canvas.remove()
  }
  for(const copy of hat.children)copy.material.dispose()
 })
 cleanup.observe(document.getElementById('content'),{childList:true})
}
window.showBeanie=display

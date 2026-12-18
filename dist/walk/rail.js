import * as T from 'three'

export function makeRail(scene,camera,go,hardware,hits){
 const slots=[3,4,0,1,2],positions=[-1.62,-1.03,0,1.03,1.62]
 const parts=slots.map(()=>[]),controls=document.querySelector('#browse')
 const [prev,open,flip,next]=controls.querySelectorAll('button')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let selected=2,enabled=false,turn=0,wheelTime=-Infinity,preview=0
 const focus=new T.PointLight(0xfff4e3,0,2.4)
 focus.position.set(0,1.8,.15);scene.add(focus)
 const fixed=hardware.getObjectByName('Hardware')
 const steel=fixed.material
 steel.metalness=.42
 steel.side=T.FrontSide
 scene.add(fixed)
 const rigs=positions.map((x,j)=>{
  const heavy=j===2
  const pivot=new T.Group()
  pivot.position.set(x,2.14,-1.12)
  pivot.rotation.order='ZXY'
  scene.add(pivot)
  const mount=new T.Mesh(hardware.getObjectByName(heavy?'Shoulder':'SpringClip').geometry,steel)
  pivot.add(mount)
  hits.push(mount)
  bind(mount,j)
  return {pivot,velocity:0,gravity:9.81/(heavy?.76:.36),damping:heavy?2.45:2.9}
 })
 let shadowTime=0,moving=false
 function update(){
  const i=slots[selected]
  open.querySelector('small').textContent='0'+(selected+1)+' / 05   ·   '+price(i)
  open.querySelector('b').textContent=names[i]+' ↗'
  flip.textContent=turn%2?'↻ Лицо':'↻ Оборот'
  prev.disabled=selected===0;next.disabled=selected===4
 }
 function select(j){
  if(j<0||j>=slots.length)return
  if(j!==selected){
   if(enabled&&!reduced.matches){
    const direction=Math.sign(j-selected)
    rigs.forEach((rig,i)=>{
     const limit=i===2?.35:.68
     const kick=i===j?-.92:i===selected?.65:Math.abs(i-j)===1?.18:0
     rig.velocity=T.MathUtils.clamp(rig.velocity+direction*kick*limit,-limit,limit)
    })
   }
   turn=0
  }
  selected=j;update()
 }
 function step(d){select(selected+d)}
 function attach(o,j){
  const pivot=rigs[j].pivot
  o.position.sub(pivot.position)
  pivot.add(o)
  parts[j].push(o)
  bind(o,j)
 }
 function bind(o,j){
  o.userData.slot=j
  o.userData.action=()=>{
   if(enabled&&selected===j){product(slots[j]);return}
   select(j)
   if(!enabled)go(2)
  }
 }
 function mode(on){
  preview=0;enabled=on
  if(!on)turn=0
  document.body.classList.toggle('browsing',on)
  controls.hidden=!on;update()
 }
 function dragBy(dx){
  const neighbor=selected-Math.sign(dx)
  preview=enabled&&!reduced.matches&&positions[neighbor]!=null
   ? (positions[neighbor]-positions[selected])*Math.min(.6,Math.abs(dx)/Math.min(innerWidth*.8,500)) : 0
 }
 function target(){
  const hat=selected!==2
  const distance=Math.max(hat?1.32:2.42,(hat?.78:1.75)/(2*Math.tan(camera.fov*Math.PI/360)*camera.aspect))
  return new T.Vector3(positions[selected]+preview,(hat?1.74:1.32)-Math.max(0,600-innerHeight)*.00055,distance-1.12)
 }
 function tick(dt,travel){
  const k=reduced.matches?1:1-Math.exp(-dt*8)
  if(enabled&&!travel){
   camera.position.lerp(target(),k)
   camera.rotation.x*=1-k
  }
  focus.intensity+=(Number(enabled)*.92-focus.intensity)*k
  focus.position.x+=(positions[selected]-focus.position.x)*k
  let dirty=false
  for(const [j,list] of parts.entries()){
   const delta=selected-j
   const dest=enabled?(delta?Math.sign(delta)*1.12:turn*Math.PI):0
   if(!list.length)continue
   const r=rigs[j],rotation=r.pivot.rotation
   const diff=Math.atan2(Math.sin(dest-rotation.y),Math.cos(dest-rotation.y))
   if(Math.abs(diff)>.0005)dirty=true
   rotation.y+=Math.abs(diff)>.0005?diff*k:diff
   // Exact damped pendulum step for small angles, independent of frame rate.
   const tilt=j===selected?preview*(j===2?.042:.095):0
   const a=rotation.z-tilt,v=r.velocity,d=r.damping
   if(!reduced.matches&&(Math.abs(a)>.00025||Math.abs(v)>.001)){
    const w=Math.sqrt(r.gravity-d*d),decay=Math.exp(-d*dt)
    const c=Math.cos(w*dt),s=Math.sin(w*dt)/w
    rotation.z=tilt+decay*(a*c+(v+d*a)*s)
    r.velocity=decay*(v*c-(r.gravity*a+d*v)*s)
    dirty=true
   }else{
    rotation.z=reduced.matches?0:tilt
    r.velocity=0
   }
   const tone=enabled&&delta ? .38 : .84
   for(const o of list){
    o.material.color.setScalar(o.material.color.r+(tone-o.material.color.r)*k)
   }
  }
  shadowTime+=dt
  const refresh=dirty?(!moving||shadowTime>=1/24):moving
  if(refresh)shadowTime=0
  moving=dirty
  return refresh
 }
 prev.onclick=()=>step(-1);next.onclick=()=>step(1)
 open.onclick=()=>product(slots[selected])
 flip.onclick=()=>{turn++;update()}
 function wheel(e){
  if(!enabled||panel.open||e.ctrlKey)return
  e.preventDefault()
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
  if(Math.abs(d)<4||performance.now()-wheelTime<360)return
  wheelTime=performance.now();step(Math.sign(d))
 }
 return {attach,select,mode,dragBy,target,tick,step,wheel,get enabled(){return enabled}}
}

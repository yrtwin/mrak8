import {board} from '../walk/board.js'
import {installDJ} from './dj.js?v=2'
const deck=document.getElementById('deck')
import {makeRail} from '../walk/rail.js'
import {finish} from '../walk/patina.js'
import * as T from 'three'
import {GLTFLoader} from '../walk/GLTFLoader.js'
const el=document.querySelector('#world'),renderer=new T.WebGLRenderer({canvas:el,antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.04,40)
camera.rotation.order='YXZ'
scene.background=new T.Color(0x101011)
scene.fog=new T.FogExp2(0x19191c,.045)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
function resize(){
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<1?72:54
 camera.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
const room=(await new GLTFLoader().loadAsync('walk/room.glb?v=8')).scene
scene.add(room)
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
room.traverse(o=>{
 if(!o.isMesh)return
 const m=o.material
 o.receiveShadow=true;o.castShadow=!['light','floor','cement'].includes(m.name)
 if(m.name==='light')o.material=new T.MeshBasicMaterial({color:0xffffff})
})
finish(scene,room,paint,renderer)
scene.add(new T.HemisphereLight(0xe9efff,0x948679,.63))
function lamp(x,y,z,p,color=0xfff6e8){
 let l=new T.PointLight(color,p,8,2);l.position.set(x,y,z);scene.add(l);return l
}
lamp(0,3.04,-1,8);lamp(-3.3,1.45,.38,2.1,0xe1ecff);lamp(3,2.5,-.35,4);lamp(0,3,3.55,2,0xdbe5ff)
const sun=new T.SpotLight(0xfffaf0,50,10,1.02,.68)
sun.position.set(-.6,3.85,1.45);sun.target.position.set(0,1,-1.7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;sun.shadow.normalBias=.012;scene.add(sun,sun.target)
const hits=[],loader=new T.TextureLoader()
function plane(texture,w,h,x,y,z,action,lit=false){
 const mat=lit?new T.MeshStandardMaterial({map:texture,alphaTest:.45,side:T.DoubleSide,roughness:.88}):new T.MeshBasicMaterial({map:texture,transparent:true})
 const o=new T.Mesh(new T.PlaneGeometry(w,h,40,16),mat)
 o.position.set(x,y,z);scene.add(o)
 if(action){hits.push(o);o.userData.action=action}
 return o
}
function sign(label,w,h,x,y,z,rot=0){
 const t=paint(1024,384,c=>{
 c.fillStyle='#dfdcd2';c.font='900 345px Arial';c.textAlign='center';c.fillText(label,512,315,1000)
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<38000;i++)c.fillRect(Math.random()*1024,Math.random()*384,Math.random()*6,Math.random()*5)
 });const o=plane(t,w,h,x,y,z);o.material.opacity=label==='08'?.86:.68;o.rotation.y=rot
}
sign('08',2.45,1.65,-3.64,2.73,-3.29)
sign('MRAK8',.52,.14,-3.22,.55,-.58)
sign('08',.37,.18,2.98,.14,-.57)

lamp(-3.85,2.67,-2.16,2.6)
lamp(.24,2.82,-2.36,2.1)
lamp(3.92,.78,-.31,1.25)

sign('ARCHIVE',1.19,.175,3.23,2.44,-1.36)
sign('MRAK8',4.1,1.3,-4.75,1.75,2,Math.PI/2)
sign('STORAGE 08',3.8,.74,0,2.56,7.38,Math.PI)
sign('08',2.4,1.8,4.75,1.9,4.05,-Math.PI/2)
const glow=paint(512,128,c=>{
 c.scale(4,1);let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff9');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)
})
for(const z of [-1,3.6]){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,opacity:.65,depthWrite:false}))
 sprite.position.set(0,3.26,z+.14);sprite.scale.set(4.6,1.05,1);scene.add(sprite)
}
const shadow=paint(256,256,c=>{
 const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#000e');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,256,256)
})
for(const [x,z,w,d] of [[3,-1,2.1,1.9],[-3.23,-1,3,2],[3.25,-1.45,3.5,2],[-1.94,-1.12,.8,1.9],[1.94,-1.12,.8,1.9],[0,-1.1,5,1.3]]){
 const o=plane(shadow,w,d,x,.006,z);o.rotation.x=-Math.PI/2;o.material.depthWrite=false
}
function tape(name){
 const v=document.createElement('video')
 v.playsInline=true;v.muted=true;v.loop=true;v.src=name+'.mp4';v.play().catch(()=>{})
 return v
}
const video=tape('film')
const film=new T.VideoTexture(video);film.colorSpace=T.SRGBColorSpace
function watch(n){
 const b=deck.channelB,resume=!b.paused
 b.pause();movie(n)
 if(resume)panel.addEventListener('close',()=>b.play().catch(()=>{}),{once:true})
}
const crt=plane(film,.718,.532,-3.29,1.75,-.55,()=>watch(0))
crt.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.299,.587,.114))*(.84+.16*sin(vMapUv.y*430.)));')}
function crop(){
 const ratio=video.videoWidth/video.videoHeight/(.718/.532)
 if(!ratio)return
 film.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio));film.offset.set((1-film.repeat.x)/2,(1-film.repeat.y)/2)
}
video.addEventListener('loadedmetadata',crop);crop()
const second=new T.VideoTexture(tape('meet'));second.colorSpace=T.SRGBColorSpace
const lower=plane(second,.718,.532,-3.29,1.01,-.55,()=>watch(1))
lower.material.onBeforeCompile=crt.material.onBeforeCompile
const animateDJ=await installDJ(scene,hits,paint,lamp,deck,sound,()=>go(4))
const photos=await Promise.all(photosList.map(x=>loader.loadAsync(x)))
photos.forEach((tex,i)=>{
 const map=paint(512,628,c=>{c.fillStyle='#dedbd4';c.fillRect(0,0,512,628);const im=tex.image,k=Math.max(480/im.width,580/im.height);c.filter='grayscale(100%)';c.save();c.beginPath();c.rect(16,16,480,580);c.clip();c.drawImage(im,256-im.width*k/2,306-im.height*k/2,im.width*k,im.height*k);c.restore()})
 const o=plane(map,.645,.79,2.88+i%2*.73,1.91-Math.floor(i/2)*.88,-1.34,()=>gallery(i))
 o.rotation.z=[.07,-.04,-.055,.065][i];o.material.color.setScalar(.68);o.userData.photo=true
})
const rail=makeRail(scene,camera,go)
await Promise.all([3,4,0,1,2].map(async(i,j)=>{
 const x=[-1.62,-1.03,0,1.03,1.62][j],w=i?.52:1.39
 if(i===1||i===2){
  const [model,front,back]=await Promise.all([
   new GLTFLoader().loadAsync('walk/'+items[i]+'.glb'),
   loader.loadAsync(src(i)),loader.loadAsync(src(i,true))
  ])
  model.scene.traverse(part=>{
   if(!part.isMesh)return
   const mat=part.material,tex=mat.name.endsWith('_back')?back:front
   tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
   mat.map=tex;mat.color.setScalar(.84);mat.roughness=.96
   const o=new T.Mesh(part.geometry,mat)
   o.position.set(x,2.01,-1.12)
   o.castShadow=true
   scene.add(o);hits.push(o);rail.attach(o,j,0)
  })
  return
 }
 const textures=await Promise.all([false,true].map(b=>loader.loadAsync(src(i,b))))
 const W=80,H=100,h=w*textures[0].image.height/textures[0].image.width
 const edges=textures.map(t=>{
  const c=document.createElement('canvas');c.width=512;c.height=H+1
  const g=c.getContext('2d');g.drawImage(t.image,0,0,512,H+1)
  const data=g.getImageData(0,0,512,H+1).data
  return Array.from({length:H+1},(_,r)=>{
   const y=i?r:Math.min(r,92)
   let l=0,q=511
   while(l<510&&data[4*(512*y+l)+3]<100)l++
   while(q>1&&data[4*(512*y+q)+3]<100)q--
   if(l>=q)return [.5,.005]
   return [(l+q+1)/1024,(q-l+1)/1024]
  })
 })
 for(const [side,t] of textures.entries()){
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  const o=plane(t,w,h,x,2.01-h/2,-1.12,()=>product(i),true)
  o.material.color.setScalar(.84);o.material.side=T.FrontSide;o.rotation.y=side?Math.PI:0;o.castShadow=true
  o.geometry.dispose();o.geometry=new T.PlaneGeometry(w,h,W,H)
  const p=o.geometry.attributes.position,uv=o.geometry.attributes.uv
  for(let r=0;r<=H;r++)for(let col=0;col<=W;col++){
   const k=r*(W+1)+col,a=(col/W-.5)*Math.PI,u=Math.sin(a),v=r/H
   const [center,half]=edges[side][r],radius=edges[0][r][1]
   const depth=Math.min(radius*w*.75,i?.11:.138)
   const z=depth*Math.cos(a)*(1+.035*Math.sin(u*19+v*5))
   p.setX(k,(u*radius+(side?-1:1)*(edges[0][r][0]-.5))*w);p.setZ(k,z)
   uv.setXY(k,center+u*Math.max(.001,half-.003),1-v)
  }
  o.geometry.computeVertexNormals();rail.attach(o,j,side)
 }
}))

// Torn contact sheets on the side walls, out of the main sight line.
for(const side of [-1,1])for(let i=0;i<5;i++){
 const tex=paint(320,448,c=>{
  c.fillStyle='#ccc6b9';c.fillRect(0,0,320,448)
  const im=photos[(i+(side>0?1:0))%4].image
  c.filter='grayscale(1) contrast(1.7)';const h=im.height,w=Math.min(im.width,h*.82)
  c.drawImage(im,(im.width-w)*.5,0,w,h,10,12,300,370)
  c.filter='none';c.fillStyle='#101010';c.font='900 43px Arial';c.fillText(i%2?'MRAK8':'08 / '+(i+1),12,430)
  c.globalCompositeOperation='destination-out'
  for(let j=0;j<320;j++){c.fillRect(j,448-Math.random()*12-Math.max(0,115-j)*.8,1,160);c.fillRect(j,0,1,Math.random()*9)}
  for(let j=0;j<1650;j++)c.fillRect(320*Math.random(),448*Math.random(),Math.random()*7,Math.random()*4)
 })
 const o=plane(tex,.5,.69,side*(4.747-i*.003),1.36+(i%2)*.44,side===1?-.7+i*.36:1.01-i*.37)
 o.rotation.y=-side*Math.PI/2;o.rotateZ([.1,-.04,.03,-.13,.14][i]);o.material.opacity=.54
}
const dustGeo=new T.BufferGeometry(),dots=[]
for(let j=0;j<540;j++)dots.push(Math.random()*4-2,.35+Math.random()*2.9,Math.random()*2.3-2.25)
dustGeo.setAttribute('position',new T.Float32BufferAttribute(dots,3))
const dust=new T.Points(dustGeo,new T.PointsMaterial({size:.006,color:0xfff9ec,transparent:true,opacity:.22,depthWrite:false}))
scene.add(dust)
const moving=!matchMedia('(prefers-reduced-motion: reduce)').matches
const spots=[[0,1.63,4.5,0,-.045],[-3.23,1.43,1.04,0,-.04],[0,1.52,1.33,0,-.05],[3.23,1.55,1.22,0,0],[0,1.73,4,Math.PI,-.018],[1.68,1.64,2.01,-Math.PI/2,0]]
const buttons=[...document.querySelectorAll('#dock button')]
let yaw=0,pitch=0,trip,drag,stick=[0,0],hover
const keys=new Set(),clock=new T.Clock(),ray=new T.Raycaster()
camera.position.set(...spots[0].slice(0,3));pitch=spots[0][4]
const highlight=board(scene,paint,plane,(z,y,open)=>{
 const back=camera.position.clone(),heading=yaw,angle=pitch
 manual();highlight(null);keys.clear()
 function fly(to,target,end,done){
  trip={from:camera.position.clone(),to,heading:target,yaw:Math.atan2(Math.sin(yaw-target),Math.cos(yaw-target)),pitch,end,t:0,done}
 }
 const distance=Math.max(.94,.97/camera.aspect)/Math.tan(camera.fov*Math.PI/360)
 fly(new T.Vector3(Math.max(-1,4.54-distance),y,z),-Math.PI/2,0,()=>{
  open().addEventListener('close',()=>fly(back,heading,angle),{once:true})
 })
})
el.addEventListener('pointerleave',()=>highlight(null))
const angles=document.getElementById('angles')
angles.children[0].onclick=()=>go(4,true)
angles.children[1].onclick=()=>go(4)
function go(i,wide=false){
 angles.hidden=i!==4
 document.body.classList.toggle('mixing',i===4&&!wide)
 Array.from(angles.children).forEach((b,j)=>b.classList.toggle('on',j===Number(!wide)))
 rail.mode(i===2)
 const s=[...spots[i]];if(camera.aspect<.8)s[2]=[5.6,1.75,1.95,1.85,4,2.01][i];if(i===5)s[0]=4.54-Math.max(2.96,1.22/(camera.aspect*Math.tan(camera.fov*Math.PI/360)));if(i===4){
  const dist=Math.min(2.45,Math.max(1.48,(camera.aspect<.8?.52:1.55)/(camera.aspect*Math.tan(camera.fov*Math.PI/360))))
  s[4]=camera.aspect<.8?-1.27:-.94
  s[1]=1.06-dist*Math.sin(s[4]);s[2]=6.5-dist*Math.cos(s[4])
  if(wide){
   s[1]=1.82;s[2]=6.5-Math.min(6,Math.max(3.13,2.38/(camera.aspect*Math.tan(camera.fov*Math.PI/360))))
   s[4]=Math.atan2(-.49,6.5-s[2])
  }
 }
 buttons.forEach((b,j)=>b.classList.toggle('on',i===j))
 trip={from:camera.position.clone(),to:i===2?rail.target():new T.Vector3(...s),yaw:yaw%(2*Math.PI),pitch,t:0}
 trip.heading=s[3];trip.yaw=Math.atan2(Math.sin(yaw-s[3]),Math.cos(yaw-s[3]));trip.end=i===2?0:s[4]
}
buttons.forEach((b,i)=>b.onclick=()=>go(i))
document.getElementById('roomHome').addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return
 e.preventDefault()
 go(0)
})
function manual(){angles.hidden=true;document.body.classList.remove("mixing");if(rail.enabled)rail.mode(false);trip=null;buttons.forEach(b=>b.classList.remove('on'))}
function pick(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 const hit=ray.intersectObjects(hits,false)[0]
 hit?.object.userData.point?.(hit.uv)
 return hit?.object
}
el.addEventListener('wheel',rail.wheel,{passive:false})
el.onpointerdown=e=>{if(!e.isPrimary)return;drag=[e.clientX,e.clientY,yaw,pitch];const hit=pick(e)
 drag.control=hit?.userData.fader
 drag.slot=hit?.userData.slot;drag.rail=rail.enabled||drag.slot!==undefined;el.setPointerCapture(e.pointerId)}
el.onpointermove=e=>{
 if(!e.isPrimary)return
 if(drag){
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(drag.control){drag.control(dx,dy);return}
 if(drag.rail){rail.dragBy(Math.abs(dx)>Math.abs(dy)?dx:0);if(Math.hypot(dx,dy)>7)drag[4]=true;return}
 if(document.body.classList.contains("mixing")){if(Math.hypot(dx,dy)>7)drag[4]=true;return}
 if(Math.hypot(dx,dy)>5||drag[4]){manual();drag[4]=true;yaw=drag[2]+dx*.004;pitch=T.MathUtils.clamp(drag[3]+dy*.004,-1.15,1.15)}
 }else{
 const o=pick(e);highlight(o);el.style.cursor=o?'pointer':'grab'
 if(hover?.userData.photo)hover.material.color.setScalar(.68)
 if(o?.userData.photo)o.material.color.setScalar(.93)
 hover=o
 }
}
el.onpointerup=e=>{
 if(!e.isPrimary||!drag)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(drag.control){drag.control(dx,dy);drag=null;return}
 rail.dragBy(0)
 if(drag.rail&&Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){
  if(!rail.enabled){rail.select(drag.slot);go(2)}
  rail.step(-Math.sign(dx))
 }else if(!drag[4])pick(e)?.userData.action()
 drag=null
}
el.onpointercancel=()=>{rail.dragBy(0);drag=null}
window.onkeydown=e=>{if(!(panel.open||deck.open||document.querySelector("#law08[open]"))){
 if(rail.enabled&&e.code==='Escape'){go(0);return}
 if(rail.enabled&&['ArrowLeft','ArrowRight'].includes(e.code)){
  e.preventDefault();if(!e.repeat)rail.step(e.code==='ArrowRight'?1:-1);return
 }
 keys.add(e.code);if(e.code==='KeyR')go(0)}}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();rail.dragBy(0);drag=null;reset()}
const pad=document.querySelector('#pad')
function move(e){
 const b=pad.getBoundingClientRect(),x=e.clientX-b.left-46,y=e.clientY-b.top-46,d=Math.max(30,Math.hypot(x,y))
 stick=[x/d,y/d];pad.firstChild.style.transform='translate('+stick[0]*30+'px,'+stick[1]*30+'px)'
}
function reset(){stick=[0,0];pad.firstChild.style.transform=''}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);move(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
pad.onlostpointercapture=reset
function tick(){
 if(document.querySelector('#law08[open]'))return
 const dt=Math.min(.06,clock.getDelta()),key=k=>Number(keys.has(k))
 if(!(panel.open||deck.open||document.querySelector("#law08[open]"))){
 const x=key('KeyD')-key('KeyA')+stick[0],z=key('KeyS')-key('KeyW')+stick[1]+key('ArrowDown')-key('ArrowUp'),r=key('ArrowLeft')-key('ArrowRight')
 if(x||z||r){
 if(camera.position.y>1.8){camera.position.y=1.63;pitch=-.25}
 if(rail.enabled)pitch=camera.rotation.x
 manual();yaw+=r*dt*1.7
 const k=dt*2.35/Math.max(1,Math.hypot(x,z)),p=camera.position
 const oldZ=p.z,oldX=p.x
 p.x=T.MathUtils.clamp(p.x+k*(x*Math.cos(yaw)+z*Math.sin(yaw)),-4.26,4.26)
 p.z=T.MathUtils.clamp(p.z+k*(z*Math.cos(yaw)-x*Math.sin(yaw)),.08,6.85)
 if(Math.abs(p.x)<2.89)p.z=Math.min(5.77,p.z)
 if(p.x< -2.35)p.z=Math.max(p.z,.2)
 if(p.x< -2.5&&p.z>3.1&&p.z<4.9){if(oldX>=-2.5)p.x=oldX;else p.z=oldZ}
 }else if(trip){
 if(rail.enabled)trip.to.copy(rail.target())
 trip.t=moving?Math.min(1,trip.t+dt/1.12):1
 const u=trip.t**2*(3-2*trip.t)
 camera.position.lerpVectors(trip.from,trip.to,u);yaw=trip.heading+trip.yaw*(1-u);pitch=trip.pitch*(1-u)+trip.end*u
 if(trip.t===1){const done=trip.done;trip=null;done?.()}
 }
 }
 if(moving){dust.position.y=.095*Math.sin(clock.elapsedTime*.28);dust.position.x=.12*Math.sin(clock.elapsedTime*.19)}
 camera.rotation.set(pitch,yaw,0,'YXZ')
 if(rail.tick(dt,trip))renderer.shadowMap.needsUpdate=true
 animateDJ(dt,moving)
 renderer.render(scene,camera)
}
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;tick();document.querySelector('#msg').hidden=true;renderer.setAnimationLoop(tick);if(location.hash==="#dj")go(4,true)





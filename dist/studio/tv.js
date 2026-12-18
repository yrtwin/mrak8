import {profiles} from './social.js'

export function installTV(T,paint,plane,camera){
 const labels=Object.entries(profiles).map(([name,url])=>name==='Instagram'?['Архив','/mrak8/journal/']:[name,url])
 labels.forEach(([name,url],j)=>{
  const sticker=paint(768,220,c=>{
   c.fillStyle='#ded9ca'
   c.beginPath()
   for(let y=0;y<=220;y+=5)c.lineTo(Math.random()*14,y)
   for(let y=220;y>=0;y-=5)c.lineTo(768-Math.random()*14,y)
   c.closePath();c.fill()
   c.fillStyle='#191816';c.font='900 119px Arial'
   c.fillText(name.toUpperCase(),38,152,565)
   c.strokeStyle='#bd241b';c.lineWidth=18
   c.beginPath();c.moveTo(637,150);c.lineTo(717,70);c.moveTo(637,70);c.lineTo(717,70);c.lineTo(717,150);c.stroke()
   c.globalAlpha=.16
   for(let i=0;i<6000;i++)c.fillRect(Math.random()*768,Math.random()*220,Math.random()*5,2)
  })
  const label=plane(sticker,.386,.118,-3.23+(j-1)*.405,.153,-.59,url?()=>window.open(url,'_blank','noopener,noreferrer'):null)
  label.rotation.z=[.04,-.025,.055][j]
  label.userData.sticker=true
  label.material.color.setScalar(.78)
 })
 const screens=[]
 const frustum=new T.Frustum(),matrix=new T.Matrix4()
 let visible=false,last=-Infinity
 for(const [i,name] of ['Instagram','TikTok'].entries()){
  const v=document.createElement('video')
  v.playsInline=true;v.muted=true;v.preload='none'
  const tex=new T.VideoTexture(v);tex.colorSpace=T.SRGBColorSpace
  let queue=[],current=null,index=0,active=false
  const play=()=>v.play().catch(()=>{})
  function load(){
   if(!queue.length)return
   index%=queue.length
   v.src=queue[index].src
   v.loop=queue.length===1
   if(active)play()
  }
  v.onloadeddata=()=>{current=queue[index]}
  v.onended=()=>{index++;load()}
  v.onerror=()=>{queue.splice(index,1);load()}
  const screen=plane(tex,.718,.532,-3.29,i?1.01:1.75,-.55,()=>{
   const post=current?.post||queue[index]?.post
   if(post)window.open(name==='Instagram'?'/mrak8/journal/':post,'_blank','noopener,noreferrer')
  })
  screen.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.299,.587,.114))*(.84+.16*sin(vMapUv.y*430.)));')
  }
  screens.push({screen,name,init(list){
   queue=list.filter(item=>item.src.startsWith('studio/clips/')&&item.post.startsWith(name==='Instagram'?'https://www.instagram.com/reel/':profiles.TikTok+'/video/'))
   if(active)load()
  },set(on){
   if(on===active)return
   active=on
   if(!active)v.pause()
   else if(!v.src)load()
   else play()
  }})
 }
 fetch('studio/clips/feed.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
  for(const s of screens)s.init(data[s.name])
 }).catch(()=>console.warn('TV feed unavailable'))
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)for(const s of screens)s.set(false)
  last=-Infinity
 })
 return ()=>{
  const now=performance.now()
  if(now-last<200)return
  last=now
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  visible=!document.hidden&&!document.querySelector('dialog[open]')&&camera.position.z>-.55
  for(const s of screens)s.set(visible&&frustum.intersectsObject(s.screen))
 }
}

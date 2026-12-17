import * as T from 'three'
import {GLTFLoader} from '../walk/GLTFLoader.js'

export async function installDJ(scene,hits,paint,lamp,deck,open,zoom){
 const booth=(await new GLTFLoader().loadAsync('studio/fm08.glb')).scene
 booth.position.z=6.5;booth.rotation.y=Math.PI;scene.add(booth)
 const get=name=>booth.getObjectByName(name), id=x=>document.getElementById(x)
 const player=deck.querySelector('video'),cones=[]
 booth.traverse(o=>{
  if(!o.isMesh)return
  o.receiveShadow=true
  if(o.name.startsWith('cone'))cones.push(o)
  if(o.material.name==='amber')o.material.emissive.setHex(0xff380e)
 })
 lamp(0,3.04,5.83,6.6).distance=4.8
 lamp(-1.9,1.66,5.1,2.4,0xd7e3ff).distance=3
 lamp(1.86,1.81,5.12,2.2).distance=3
 const pulse=lamp(0,1.02,5.53,.1,0xff361b);pulse.distance=1.5
 function surface(tex,x,y,z,w,h,act,front=false){
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true}))
  o.position.set(x,z,-y);if(!front)o.rotation.x=-Math.PI/2
  booth.add(o)
  if(act){hits.push(o);o.userData.action=act}
  return o
 }
 function text(t,x,y,z,w,h,act,bg='#18181b',fg='#eeeae2',front=false){
  const a=paint(512,128,c=>{
   c.fillStyle=bg;c.fillRect(0,0,512,128)
   c.font='900 83px Arial';c.fillStyle=fg;c.textAlign='center';c.fillText(t,256,94,474)
  })
  return surface(a,x,y,z,w,h,act,front)
 }
 const shade=paint(256,256,c=>{
  const g=c.createRadialGradient(128,128,20,128,128,128)
  g.addColorStop(0,'#000f');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,256,256)
 })
 surface(shade,0,0,.009,5.6,2.8)
 const discs=[]
 for(const s of [-1,1]){
  const vinyl=paint(1024,1024,c=>{
   c.translate(512,512)
   c.beginPath();c.arc(0,0,510,0,Math.PI*2);c.clip()
   const g=c.createConicGradient(.35,0,0)
   for(let j=0;j<=16;j++)g.addColorStop(j/16,j%8===2?'#555456':j%8===5?'#29292a':'#0a0a0b')
   c.fillStyle=g;c.fillRect(-512,-512,1024,1024)
   for(let j=150;j<505;j+=3){c.beginPath();c.arc(0,0,j,0,Math.PI*2);c.strokeStyle=j%17<2?'#080808':'#ffffff21';c.stroke()}
   c.fillStyle=s<0?'#ea301a':'#eee7d9';c.beginPath();c.arc(0,0,145,0,Math.PI*2);c.fill()
   c.fillStyle='#111';c.textAlign='center';c.font='900 69px Arial';c.fillText('MRAK8',0,-28);c.font='bold 30px monospace';c.fillText(s<0?'A / 01':'B / 02',0,72)
  })
  discs.push(surface(vinyl,s*.847,.044,1.166,.661,.661,()=>id(s<0?'playFM':'playB').click()))
  discs.at(-1).material.alphaTest=.5
  text(s<0?'MRAK8':'FM 08',s*.68,-.481,.608,.48,.112,zoom,'#131315','#d2cdc4',true)
  discs.at(-1).material.alphaTest=.5
  text(s<0?'A   /   01':'B   /   02',s*1.77,-.069,1.745,.244,.056,zoom,'#17171a','#cecbc4',true)
  surface(shade,s*1.77,.21,.01,1.18,1.28)
 }
 for(const [x,t,key] of [[-.977,'PLAY / II','playFM'],[-.667,'REPEAT','repeatFM'],[.667,'NEXT B','nextB'],[.977,'PLAY B','playB']]){
  text(t,x,-.367,1.14,.278,.094,()=>key==='nextB'?deck.stepB(1):id(key).click(),key==='playFM'?'#ed3921':'#dedbd3','#111')
 }
 const tex=new T.CanvasTexture(deck.querySelector('canvas'));tex.colorSpace=T.SRGBColorSpace
 surface(tex,0,.277,1.142,.393,.229,open)
 const pads=['ROCKSTAR','БИМЕР','МОДЕЛЬ'].map((t,j)=>text(t,(j-1)*.142,-.283,1.145,.13,.071,()=>id('tracks').children[j].click(),'#fff6e8','#111'))
 const level=id('level')
 text('VOL',-.185,-.416,1.116,.068,.025)
 text('100',.185,-.416,1.116,.068,.025)
 text('MRAK8    /    FM 08',0,.447,1.117,.341,.038)
 for(const s of [-1,1]){
  const keys=['previousFM','playFM','nextFM','repeatFM']
  keys.forEach((key,k)=>text(['<<','II / >','>>','LOOP'][k],s*.316,-.215-k*.057,1.143,.09,.036,()=>{if(s<0)id(key).click();else if(k===1)id('playB').click();else if(k===3)deck.channelB.loop=!deck.channelB.loop;else deck.stepB(k-1)},k===2?'#e34222':'#dedbd3','#111'))
 }
const eq=[0,0,0]
 for(let j=0;j<4;j++){
  const master=j===3,x=master?0:(j-1)*.142
  if(!master)text(['LOW','MID','HIGH'][j],x,.101,1.116,.114,.047)
  const target=surface(null,x,master?-.365:-.07,1.188,master?.414:.129,master?.103:.306,()=>{})
  target.material.opacity=0;target.material.depthWrite=false
  target.userData.point=uv=>{
   target.userData.fader=(dx,dy)=>{
    const pct=T.MathUtils.clamp((master?uv.x:uv.y)+(master?dx:-dy)/(innerHeight*(master?.27:.16)),0,1)
    if(master){level.value=Math.round(100*pct);level.dispatchEvent(new Event('input'))}
    else{
     eq[j]=Math.abs(pct-.5)<.055?0:24*(pct-.5)
     deck.dispatchEvent(new CustomEvent('eq',{detail:{i:j,value:eq[j]}}))
     get('EQ'+j).position.z=-eq[j]*.0104
    }
   }
  }
 }
 const meter=paint(128,512,()=>{}),ctx=meter.image.getContext('2d')
 for(const s of [-1,1])surface(meter,.238*s,.099,1.117,.035,.568)
 let bass=0,speed=[0,0]
 function sync(e){
  bass=e?.detail||0;tex.needsUpdate=true
  pads.forEach((pad,i)=>{
   const on=id('tracks').children[i].ariaCurrent==='true'
   pad.material.color.set(on?0xff3922:0xffffff)
   pad.position.y=on?1.141:1.145;get('Pad'+i).position.y=on?-.004:0
  })
  ctx.fillStyle='#060608';ctx.fillRect(0,0,128,512)
  for(let i=0;i<22;i++){
   ctx.fillStyle=i<22*bass?(i>16?'#ff3e1a':'#ffe6b5'):'#343335'
   ctx.fillRect(12,485-i*22,104,15)
  }
  meter.needsUpdate=true
 }
 sync();deck.addEventListener('meter',sync)
 const master=get('Master')
 return (dt,motion)=>{
  master.position.x=(Number(level.value)/100-.5)*.34

  if(motion)discs.forEach((o,j)=>{
   speed[j]+=(Number(!(j?deck.channelB:player).paused)-speed[j])*(1-Math.exp(-dt*5))
   o.rotation.z-=dt*speed[j]*3.49
  })
  pulse.intensity=.09+(motion?bass*.31:0)
  cones.forEach(o=>o.position.z=motion?bass*.006:0)
 }
}


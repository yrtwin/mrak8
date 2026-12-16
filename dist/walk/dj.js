import * as T from 'three'
import {mergeGeometries} from './BufferGeometryUtils.js'

export function installDJ(scene,hits,paint,lamp,deck,open){
 const root=new T.Group()
 root.position.set(0,1.46,7.1);root.rotation.y=Math.PI;scene.add(root)
 const metal=color=>new T.MeshStandardMaterial({color,roughness:.43,metalness:.32})
 const lit=color=>new T.MeshBasicMaterial({color})
 const black=metal(0x121214),panel=metal(0x323234),silver=metal(0xbab9b6),rubber=metal(0x080809)
 const red=lit(0xff3520),white=lit(0xfff4e1),batches=new Map()
 const player=deck.querySelector('video'),id=s=>document.getElementById(s)
 function mesh(g,m,x,y,z,act){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o)
  if(act){hits.push(o);o.userData.action=act}
  return o
 }
 function fixed(g,m,x,y,z){
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(g.translate(x,y,z))
 }
 const box=(x,y,z,w,h,d,m)=>fixed(new T.BoxGeometry(w,h,d),m,x,y,z)
 const disc=(x,y,z,r,h,m)=>fixed(new T.CylinderGeometry(r,r,h,48).rotateX(Math.PI/2),m,x,y,z)
 const rim=(x,y,z,r,t,m)=>fixed(new T.TorusGeometry(r,t,8,72),m,x,y,z)
 function face(tex,w,h,x,y,z,act){
  return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z,act)
 }
 function label(text,x,y,w,h,act,bg='#181819',fg='#eee'){
  const t=paint(512,128,c=>{
   c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.font='bold 84px monospace';c.textAlign='center';if(text.length===1){
    c.fillRect(126,57,260,14)
    if(text==='+')c.fillRect(231,26,50,76)
   }else c.fillText(text,256,93,460)
  })
  box(x,y,.155,w+.012,h+.012,.075,black)
  return face(t,w,h,x,y,.196,act)
 }
 function cable(points,r,m){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  fixed(new T.TubeGeometry(path,36,r,8),m,0,0,0)
 }
 const key=lamp(0,2.95,5.87,5.4)
 key.distance=4
 const spill=lamp(0,1.02,6.42,.3,0xff2a0a);spill.distance=2.2
 box(0,0,-.074,3.55,1.36,.34,black)
 box(0,0,.098,3.52,1.33,.034,silver)
 box(0,0,.119,3.48,1.29,.018,panel)
 box(0,0,.132,1.06,1.29,.018,black)
 box(0,-.705,0,3.44,.012,.08,red)
 const rotors=[],cones=[]
 for(const s of [-1,1]){
  const x=s*1.14
  // Wall-mounted monitors with recessed cones and tweeters.
  box(2.23*s,0,-.026,.78,1.47,.47,black)
  box(2.23*s,0,.215,.73,1.42,.032,panel)
  for(const [y,r] of [[-.23,.326],[.39,.175]]){
   disc(2.23*s,y,.25,r,.06,rubber)
   rim(2.23*s,y,.28,r*.92,.012,silver)
   rim(2.23*s,y,.285,r*.77,.034,black)
   fixed(new T.CylinderGeometry(r*.66,r*.32,.083,48).rotateX(Math.PI/2),panel,2.23*s,y,.267)
   cones.push(mesh(new T.SphereGeometry(r*.34,24,16),black,2.23*s,y,.285))
  }
  box(2.23*s,-.62,.24,.14,.012,.01,red)
  for(let n=0;n<3;n++)cable([[s*(1.63-n*.09),-.62,-.09],[s*1.6,-.87-n*.14,.06],[s*2.15,-.99-n*.12,.02],[s*2.35,-.65,0]],.014,n===1?metal(0x991a0c):rubber)
  // Brushed platter, vinyl, strobe marks and tonearm.
  disc(x,.065,.16,.526,.063,rubber)
  disc(x,.065,.202,.499,.04,silver)
  rim(x,.065,.225,.502,.006,s===1?red:white)
  const vinyl=paint(768,768,c=>{
   c.translate(384,384)
   c.fillStyle='#101012';c.fillRect(-384,-384,768,768)
   for(let i=112;i<365;i+=3){c.beginPath();c.arc(0,0,i,0,Math.PI*2);c.strokeStyle=i%7?'#303033':'#080808';c.stroke()}
   const g=c.createConicGradient(0,0,0)
   for(let i=0;i<=12;i++)g.addColorStop(i/12,i%6===1?'#ffffff35':'#ffffff00')
   c.fillStyle=g;c.fillRect(-384,-384,768,768)
   for(let i=0;i<120;i++){c.fillStyle='#ddd';c.fillRect(370,-2,10,4);c.rotate(Math.PI/60)}
   c.fillStyle=s<0?'#eb321c':'#eee9df';c.beginPath();c.arc(0,0,104,0,Math.PI*2);c.fill()
   c.fillStyle='#111';c.textAlign='center';c.font='900 48px Arial';c.fillText('MRAK8',0,-14);c.font='bold 23px monospace';c.fillText(s<0?'A / 01':'B / 02',0,48)
  })
  rotors.push(mesh(new T.CircleGeometry(.487,96),new T.MeshBasicMaterial({map:vinyl}),x,.065,.228,()=>id(s<0?'playFM':'nextFM').click()))
  disc(x,.065,.25,.018,.052,silver)
  disc(s*1.61,.49,.229,.083,.086,black)
  cable([[s*1.61,.49,.28],[s*1.56,.41,.29],[s*1.51,.13,.29],[s*1.39,-.06,.29]],.016,silver)
  box(s*1.39,-.06,.29,.068,.106,.045,black)
  box(s*1.39,-.112,.29,.057,.024,.044,red)
  label(s<0?'PLAY / II':'NEXT >>',x,-.532,.55,.124,()=>id(s<0?'playFM':'nextFM').click(),s<0?'#ee3923':'#e4ded2','#111')
  for(const y of [-.57,.57])disc(s*1.69,y,.14,.017,.024,silver)
  for(let j=0;j<4;j++){
   const y=.48-j*.16
   disc(.438*s,y,.167,.054,.06,panel)
   rim(.438*s,y,.2,.05,.004,silver)
   box(.438*s,y+.025,.201,.008,.039,.005,white)
  }
  for(let j=0;j<10;j++)box(.438*s,-.46+j*.032,.15,.07,.015,.016,j>6?red:white)
 }
 const screen=new T.CanvasTexture(deck.querySelector('canvas'));screen.colorSpace=T.SRGBColorSpace
 face(screen,.74,.416,0,.351,.159,open)
 label('FM 08   /   OPEN',0,.042,.7,.109,open)
 const pads=['ROCKSTAR','БИМЕР','МОДЕЛЬ'].map((name,i)=>label(name,(i-1)*.322,-.545,.302,.116,()=>id('tracks').children[i].click(),'#eeeae1','#111'))
 const level=id('level')
 for(const s of [-1,1])label(s<0?'−':'+',.274*s,-.227,.153,.136,()=>{
  level.value=Number(level.value)+s*5;level.dispatchEvent(new Event('input'))
 })
 box(0,-.23,.154,.018,.35,.01,rubber)
 for(let j=0;j<13;j++)box(0,-.386+j*.026,.163,.148,.004,.006,silver)
 const slider=mesh(new T.BoxGeometry(.185,.055,.062),silver,0,0,.205,open)
 for(const [mat,geos] of batches){
  mesh(mergeGeometries(geos),mat,0,0,0)
  geos.forEach(g=>g.dispose())
 }
 let beat=0
 function sync(e){
  beat=e?.detail||0;screen.needsUpdate=true
  pads.forEach((pad,i)=>pad.material.color.set(id('tracks').children[i].ariaCurrent==='true'?0xff4127:0xffffff))
 }
 sync();deck.addEventListener('meter',sync)
 return (dt,motion)=>{
  slider.position.y=-.386+.00312*Number(level.value)
  if(!player.paused&&motion)rotors.forEach(o=>o.rotation.z-=dt*1.62)
  spill.intensity=.22+(motion?beat*.65:0)
  cones.forEach(o=>o.position.z=.285+(motion?beat*.024:0))
 }
}

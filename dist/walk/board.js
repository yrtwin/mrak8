import * as T from 'three'
import {openArchive,files} from '../../site/js/pages/archive.js'

export function board(scene,paint,plane,visit){
 const z=2.01,y=1.64
 const frame=new T.Mesh(new T.BoxGeometry(.09,1.35,1.32),
  new T.MeshStandardMaterial({color:0x57534c,roughness:.65,metalness:.28}))
 frame.position.set(4.59,y,z);scene.add(frame)
 const papers=['ОФЕРТА','ПРИВАТНОСТЬ','ДАННЫЕ','ДОСТАВКА','ВОЗВРАТ','ПРОДАВЕЦ','ПРЕТЕНЗИИ'].map((title,i)=>({
  title,x:i<4?264+344*i:318+460*(i-4),y:i<4?500:965,
  scale:i<4?.76:1,angle:[-.042,.025,-.03,.024,-.01,.058,-.04][i]
 }))
 const tex=paint(1560,1350,c=>{
  c.fillStyle='#706e63';c.fillRect(0,0,1560,1350)
  c.fillStyle='#292924';c.fillRect(24,24,1512,1302)
  c.fillStyle='#dfdaca';c.font='bold 35px monospace';c.fillText('MRAK8    /    STORAGE 08                                       01 — 07',84,104,1390)
  c.font='900 110px Arial';c.fillText('ЮРИДИЧЕСКИЙ ОТДЕЛ',76,246,1390)
  c.fillStyle='#bd4129';c.fillRect(84,302,1392,14)
  for(const [i,{title,x,y,scale,angle}] of papers.entries()){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
   c.fillStyle='#10100d';c.fillRect(-191,-162,411,370)
   c.fillStyle=i%2?'#d9d4c3':'#c7bfa7';c.fillRect(-202,-176,408,366)
   c.fillStyle='#2e2925';c.font='bold 45px Arial';c.fillText(title,-170,-76,350);c.font='bold 32px monospace';c.fillText('0'+(i+1),-170,157)
   for(let j=0;j<13;j++)c.fillRect(-166,-41+j*14,310-Math.random()*94,4)
   c.fillStyle='#807c72';c.fillRect(-41,-192,82,40);c.fillStyle='#161512';c.fillRect(-45,-180,90,32)
   if(i%2===0){c.rotate(-.16);c.strokeStyle=c.fillStyle='#9f301de0';c.lineWidth=6;c.strokeRect(25,112,162,58);c.font='bold 39px monospace';c.fillText('АРХИВ',43,155)}
   c.restore()
  }
  for(let i=0;i<80000;i++){c.fillStyle=i%2?'#ffffff19':'#06030029';c.fillRect(Math.random()*1560,Math.random()*1350,Math.random()*6,2)}
  c.fillStyle='#eeeada';c.font='bold 40px monospace';c.fillText('АРХИВ  /  ОТКРЫТЬ ДОКУМЕНТЫ    ↗',88,1278)
 })
 let selected
 const face=plane(tex,1.32,1.35,4.54,y,z,()=>{const index=selected;visit(z,y,()=>openArchive(index))})
 face.userData.point=uv=>{
  selected=papers.findIndex(p=>{
   const dx=uv.x*1560-p.x,dy=(1-uv.y)*1350-p.y
   const cos=Math.cos(p.angle),sin=Math.sin(p.angle)
   return Math.abs(dx*cos+dy*sin)<204*p.scale && Math.abs(dy*cos-dx*sin)<183*p.scale
  })
  if(selected<0)selected=undefined
  hint.textContent=(files[selected]?.[0]||'Все документы')+' ↗'
 }
 face.rotation.y=-Math.PI/2;face.material.color.setScalar(.78)
 const hint=document.createElement('span')
 hint.id='lawHint';hint.hidden=true;hint.textContent='Открыть документы ↗';document.body.append(hint)
 return object=>{hint.hidden=object!==face;face.material.color.setScalar(hint.hidden?.78:1)}
}



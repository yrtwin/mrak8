// Model each horizontal slice as a rounded cross section with two photographed surfaces.
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const models=new Map()
function loadShape(index){
 if(models.has(index))return models.get(index)
 const task=Promise.all([false,true].map(async reverse=>{
  const img=new Image();img.src=src(index,reverse);await img.decode()
  const w=index?320:480,h=w,buffer=document.createElement('canvas')
  buffer.width=w;buffer.height=h
  const ctx=buffer.getContext('2d',{willReadFrequently:true})
  const scale=w/Math.max(img.naturalWidth,img.naturalHeight)
  const width=img.naturalWidth*scale,height=img.naturalHeight*scale
  ctx.drawImage(img,(w-width)/2,(h-height)/2,width,height)
  const pixels=ctx.getImageData(0,0,w,h).data,rows=[]
  for(let y=0;y<h;y++){
   let l=0,r=w-1
   while(l<r&&pixels[(y*w+l)*4+3]<120)l++
   while(r>l&&pixels[(y*w+r)*4+3]<120)r--
   rows.push(r-l>2?[(l+r)/2,(r-l)/2]:[w/2,0])
  }
  // Trace the curved waistband along the fabric from a continuous row.
  const waist=Math.round(w*.84),hem=new Float32Array(w+1)
  if(!index){
   const [cx,r]=rows[waist]
   for(let i=0;i<=w;i++){
    const u=i*2/w-1
    let y=waist
    while(y<w-1){
     const x=Math.round(cx+u*(r-(y-waist)*.38))
     if(pixels[(y*w+x)*4+3]<100)break
     y++
    }
    hem[i]=y
   }
   for(let i=1;i<=w;i++)hem[i]=Math.max(hem[i],hem[i-1]-1)
   for(let i=w-1;i>=0;i--)hem[i]=Math.max(hem[i],hem[i+1]-1)
  }
  return {pixels,rows,w,waist,hem}
 }))
 models.set(index,task);return task
}
function turnModel(holder,index,angle){
 holder.destination=angle
 if(holder.redraw){holder.redraw();return}
 if(holder.loading)return
 holder.loading=true
 loadShape(index).then(([front,rear])=>{
  const canvas=document.createElement('canvas'),w=front.w
  canvas.width=canvas.height=w
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,w),rgba=image.data
  function render(degrees){
   const a=degrees*Math.PI/180,C=Math.cos(a),S=Math.sin(a),side=Math.abs(S)
   if(side<1e-6){
    rgba.set(C<0?rear.pixels:front.pixels)
    ctx.putImageData(image,0,0)
    return
   }
   rgba.fill(0)
   const waist=front.waist
   for(let y=0;y<w;y++){
    const t=y/w,blend=index?0:Math.min(1,side*side*1.35)
    const band=index?0:Math.max(0,y-waist),row=y-band
    const [fx,fr]=front.rows[row],[bx,br]=rear.rows[row]
    const radius=(fr*(1+C)+br*(1-C))/2-band*.38
    if(radius<1)continue
    const depth=index?.44:Math.min(.5,w*(.083+.045*Math.exp(-((t-.18)**2)/.012))/radius)
    const k=Math.hypot(C,S*depth),span=radius*k
    const center=C>=0?fx-w/2:bx-w/2
    const stabilize=index?0:Math.min(1,side*2)*Math.min(1,Math.max(0,(t-.86)/.065))
    const mid=w/2+center*Math.abs(C)*(1-stabilize)
    const end=Math.min(w-1,Math.floor(mid+span))
    for(let x=Math.max(0,Math.ceil(mid-span));x<=end;x++){
     const u=(x-mid)/span,v=Math.sqrt(Math.max(0,1-u*u))
     const X=(C*u-S*depth*v)/k,Z=(S*depth*u+C*v)/k
     let edge=w-y,sy=row
     if(band){
      // Both sides meet at one hem, including the seam at 90 degrees.
      const col=Math.round((X+1)*w/2)
      const f=front.hem[col],b=rear.hem[w-col]
      const bottom=(f*(1+C)+b*(1-C))*.5
      const length=(bottom-waist)*(1-blend)+w*(.086-.014*u*u)*blend
      edge=length-band
      sy=waist+Math.round(band/length*Math.max(0,(Z>=0?f:b)-waist-2))
     }
     if(edge<=0)continue
     const data=Z>=0?front.pixels:rear.pixels
     const tx=Math.round(Z>=0?fx+X*Math.max(0,fr-(sy-row)*.38-2*side):bx-X*Math.max(0,br-(sy-row)*.38-2*side))
     const j=(sy*w+tx)*4,i=(y*w+x)*4
     const shade=1-side*(.05+.28*(1-v)+.09*u)
     rgba[i]=data[j]*shade;rgba[i+1]=data[j+1]*shade;rgba[i+2]=data[j+2]*shade
     rgba[i+3]=(band?255:data[j+3])*Math.min(1,edge,span-Math.abs(x-mid)+.5)
    }
   }
   ctx.putImageData(image,0,0)
   if(!index&&side>.52){
    // The visible sleeve is on the opposite side for negative yaw.
    const [fc,fr]=front.rows[Math.round(w*.55)]
    const [bc,br]=rear.rows[Math.round(w*.55)]
    const axis=w/2+((C>=0?fc:bc)-w/2)*Math.abs(C)
    const radius=(fr*(1+C)+br*(1-C))/2
    const reveal=Math.min(1,(side-.52)/.38)
    ctx.save();ctx.globalCompositeOperation='source-atop'
    ctx.globalAlpha=reveal*reveal*(3-2*reveal)
    ctx.translate(axis-Math.sign(S)*C*radius*.82,w*.55)
    ctx.scale(w*.035*side,w*.063)
    function oval(rx,ry,colors){
     const g=ctx.createLinearGradient(-rx,-ry,rx,ry)
     colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
     ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.fill()
    }
    oval(1,.99,['#827867','#eee7d9','#aa9f8c','#ded6c6','#948978'])
    ctx.strokeStyle='#594d403d';ctx.lineWidth=.024
    for(let i=0;i<80;i++){
     const x=Math.cos(i*Math.PI/40),y=Math.sin(i*Math.PI/40)
     ctx.beginPath();ctx.moveTo(.51*x,.68*y);ctx.lineTo(.94*x,.94*y);ctx.stroke()
    }
    oval(.53,.71,['#605544','#998c78','#c8bcaa'])
    ctx.restore()
   }
  }
  let current=angle,frame
  render(current);holder.replaceChildren(canvas)
  holder.redraw=()=>{
   cancelAnimationFrame(frame)
   const from=current,delta=((holder.destination-from+540)%360+360)%360-180
   if(!delta)return
   const start=performance.now(),duration=quiet.matches?0:390+Math.abs(delta)*1.95
   function tick(now){
    if(!holder.isConnected)return
    const p=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
    current=from+delta*p*p*(3-2*p);render(current)
    if(p<1)frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
  }
  if(current!==holder.destination)holder.redraw()
 }).catch(()=>{holder.loading=false;holder.querySelector('img').src=src(index,Math.abs(angle)===180)})
}

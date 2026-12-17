import {Reflector} from './Reflector.js'
import * as T from 'three'
let seed=807
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function finish(scene,room,paint,renderer,baked=false){
 const maps={}
 function surface(name){
  if(maps[name])return maps[name]
  const steel=name==='iron'||name==='chrome',size=1024
  const tex=paint(size,size,c=>{
   c.fillStyle='#aaa';c.fillRect(0,0,size,size)
   for(const n of [5,14,42,128,384,1024]){
    const a=document.createElement('canvas');a.width=n;a.height=steel&&n<384?n*3:n
    const g=a.getContext('2d'),d=g.createImageData(n,a.height)
    for(let i=0;i<d.data.length;i+=4){const x=rng();let v=x<.23?15:x>.8?248:145;d.data[i]=v;d.data[i+1]=v;d.data[i+2]=v;d.data[i+3]=255}
    g.putImageData(d,0,0);c.globalAlpha=n===1024?.24:.32;c.drawImage(a,0,0,size,size)
   }
   c.globalAlpha=1
   for(let j=0;j<3200;j++){
    const x=rng()*size,y=rng()*size,d=rng()**5
    c.fillStyle=rng()<.8?'#17140f47':'#ece9df80'
    if(steel||name==='floor')c.fillRect(x,y,1+d*85,rng()*1.7)
    else c.fillRect(x,y,1+rng()*4,d*124)
   }
   if(name==='cement'){
    for(let j=0;j<20;j++){
     let x=rng()*size,y=rng()*size;c.beginPath();c.moveTo(x,y)
     for(let k=0;k<32;k++){x+=rng()*12-6;y+=rng()*5;c.lineTo(x,y)}
     c.strokeStyle='#211f1d8a';c.stroke()
    }
    for(let x=112;x<1024;x+=256)for(let y=128;y<1024;y+=256){
     c.fillStyle='#e7e4da66';c.beginPath();c.arc(x,y+2,5,0,7);c.fill()
     c.fillStyle='#111111de';c.beginPath();c.arc(x,y,5,0,7);c.fill()
    }
   }
   const img=c.getImageData(0,0,size,size)
   for(let i=0;i<img.data.length;i+=4){
    const v=(img.data[i]-128)*(name==="chrome"?.78:1.21)+132
    img.data[i]=v+3;img.data[i+1]=v;img.data[i+2]=v-3
   }
   c.putImageData(img,0,0)
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return maps[name]=tex
 }
 room.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,id=m.name
  if(baked&&(id==="floor"||id==="cement"))return
  if(!['cement','case','iron','chrome','stripe','floor'].includes(id))return
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=[],colors=[]
  const scale=id==='cement'?.25:id==='floor'?.31:.62
  for(let i=0;i<p.count;i++){
   const h=p.getY(i),x=p.getX(i),z=p.getZ(i)
   uv.push((Math.abs(n.getX(i))>.7?z:x)*scale,(Math.abs(n.getY(i))>.7?z:h)*scale)
   let k=1
   if(id==='cement'||id==='iron')k=.22+.78*Math.min(1,h*1.6,Math.max(0,4.1-h)*1.5)
   if(id==='floor')k=.13+.87*Math.min(1,4.8-Math.abs(x),3.4+z,7.5-z)
   colors.push(k,k,k)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));m.vertexColors=id!=='floor'&&id!=='cement'
  m.map=surface(id);m.bumpMap=m.map;m.bumpScale=id==='cement'?.016:.004
  m.roughnessMap=id==='floor'?m.map:null
  m.roughness=({cement:.91,iron:.47,case:.57,chrome:.34,floor:.78,stripe:.85})[id]
  m.color.multiplyScalar(({cement:1.15,iron:2.1,chrome:2.35,case:1.5,floor:1.18,stripe:1.68})[id])
  if(id==='stripe'){m.alphaMap=m.map;m.alphaTest=.24}
 })
 if(baked)return
 if(!renderer.extensions.has('EXT_color_buffer_float'))return
 const base=Reflector.ReflectorShader
 const shader={...base,vertexShader:'varying vec2 tile;\n'+base.vertexShader.replace('vUv =','tile=position.xy;vUv ='),
 fragmentShader:'uniform sampler2D wear; varying vec2 tile;\n'+base.fragmentShader.replace(/vec4 base = texture2DProj[^;]+;\s*gl_FragColor[^;]+;/,`
 vec2 p=vUv.xy/vUv.w;
 float a=texture2D(wear,tile*.31).r;
 float b=texture2D(wear,tile*vec2(.17,1.3)).r;
 p+=vec2(.012*(a-.27),.052*(b-.27));
 vec3 r=texture2D(tDiffuse,p).rgb*.4;
 for(int i=1;i<=3;i++){
  vec2 o=vec2(0.,float(i)*.005);
  r+=.1*(texture2D(tDiffuse,p+o).rgb+texture2D(tDiffuse,p-o).rgb);
 }
 gl_FragColor=vec4(r,.11+.58*smoothstep(.15,.55,a));`)}
 const floor=new Reflector(new T.PlaneGeometry(9.48,10.6),{shader,textureWidth:448,textureHeight:256,multisample:0,clipBias:.001})
 floor.material.uniforms.wear={value:surface('floor')}
 floor.material.transparent=true;floor.material.depthWrite=false
 floor.rotation.x=-Math.PI/2;floor.position.set(0,.001,2);scene.add(floor)
}

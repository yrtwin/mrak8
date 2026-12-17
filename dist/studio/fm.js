const sound=(()=>{
 const $=id=>document.getElementById(id),d=$('deck'),v=d.querySelector('video'),canvas=d.querySelector('canvas'),c=canvas.getContext('2d')
 const songs=[['ROCKSTAR','rockstar.mp4','1:36'],['БИМЕР','bimer.mp4','2:26'],['МОДЕЛЬ','model.mp3','0:16']]
 let i=0,ctx,gain,fft,started=false
 const b=d.channelB=new Audio(),cue=$('cue'),xf=$('xf')
 let aGain,bGain
 b.loop=true
 songs.forEach(([name],j)=>cue.add(new Option(name,j)))
 cue.selectedIndex=1
 $('blend').onkeydown=e=>e.stopPropagation()
 function mix(){
  const angle=xf.value*Math.PI/200
  const a=Math.cos(angle),right=Math.sin(angle)
  if(gain){
   aGain.gain.setTargetAtTime(a,ctx.currentTime,.018)
   bGain.gain.setTargetAtTime(right,ctx.currentTime,.018)
  }else{
   v.volume=a*$('level').value/100
   b.volume=right*$('level').value/100
  }
 }
 xf.oninput=mix
 function playB(){
  connect()
  if(!b.src)b.src='walk/'+songs[cue.selectedIndex][1]
  if(+xf.value===0){xf.value=50;mix()}
  b.play().catch(update)
 }
 $('playB').onclick=()=>b.paused?playB():b.pause()
 cue.onchange=()=>{
  const resume=!b.paused
  b.src='walk/'+songs[cue.selectedIndex][1]
  if(resume)playB()
 }
 d.stepB=n=>{cue.selectedIndex=(cue.selectedIndex+n+songs.length)%songs.length;cue.onchange()}
 b.onplaying=b.onpause=b.onerror=update
 const bins=new Uint8Array(128)
 const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 function volume(){
  const n=Number($('level').value)
  $('percent').textContent=n+'%'
  if(gain)gain.gain.setTargetAtTime(n/100,ctx.currentTime,.015)
  else mix()
 }
 const eq=[0,0,0],filters=[]
 d.addEventListener('eq',e=>{
  const {i,value}=e.detail
  eq[i]=value
  if(filters[i])filters[i].gain.setTargetAtTime(value,ctx.currentTime,.018)
 })
 function connect(){
  if(!ctx&&window.AudioContext){
   try{
    ctx=new AudioContext()
    fft=ctx.createAnalyser();fft.fftSize=256
    gain=ctx.createGain()
    let input=ctx.createGain()
    aGain=ctx.createGain();bGain=ctx.createGain()
    ctx.createMediaElementSource(v).connect(aGain).connect(input)
    ctx.createMediaElementSource(b).connect(bGain).connect(input)
    ;['lowshelf','peaking','highshelf'].forEach((type,j)=>{
     const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=[160,1050,5200][j]
     f.gain.value=eq[j];filters.push(f);input=input.connect(f)
    })
    input.connect(fft).connect(gain).connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    v.volume=b.volume=1;volume();mix()
   }catch{gain=null;volume()}
  }
  ctx?.resume().catch(()=>{})
 }
 function play(){
  if(!started&&v.readyState)v.currentTime=0
  started=true
  connect()
  v.muted=false
  v.play().catch(update)
 }
 function select(n,start=true){
  i=(n+songs.length)%songs.length
  v.hidden=i===2;canvas.hidden=!v.hidden
  v.src='walk/'+songs[i][1]
  if(start)play()
  else v.play().catch(update)
  update()
 }
 const rows=songs.map(([name,file,len],j)=>{
  const b=document.createElement('button')
  b.innerHTML='0'+(j+1)+' <b>'+name+'</b> '+(j===2?'SNIPPET':'3G0TH2002')+' '+len
  b.onclick=()=>select(j);$('tracks').append(b);return b
 })
 function update(){
  const active=!v.paused&&!v.muted
  $('status').textContent=v.error?'ОШИБКА ЗАГРУЗКИ':v.paused?'ПАУЗА':v.muted?'БЕЗ ЗВУКА':'ON AIR / 0'+(i+1)
  $('playB').textContent=b.error?'Ошибка':b.paused?'▶ B':'Ⅱ B'
  $('playB').setAttribute('aria-pressed',String(!b.paused))
  $('audio').textContent=active||!b.paused?'♫ FM 08':'FM 08'
  $('playFM').textContent=active?'Ⅱ':'▶'
  $('playFM').ariaLabel=active?'Пауза':'Играть'
  rows.forEach((b,j)=>b.setAttribute('aria-current',String(j===i)))
  progress();draw()
 }
 function progress(){
  $('elapsed').textContent=time(v.currentTime)
  $('lengthFM').textContent=v.duration?time(v.duration):songs[i][2]
  $('seek').value=v.duration?1000*v.currentTime/v.duration:0
 }
 function draw(){
  fft?.getByteFrequencyData(bins)
  c.fillStyle='#111';c.fillRect(0,0,640,360)
  c.fillStyle='#eee';c.font='bold 34px monospace';c.fillText('FM 08   /   0'+(i+1)+' — 03',40,62)
  c.font='bold 84px Arial';c.fillText(songs[i][0],36,163,560)
  for(let j=0;j<56;j++){
   const h=v.paused&&b.paused?0:bins[j]*.44
   c.fillStyle=j<42?'#ebe6dc':'#f44332';c.fillRect(40+j*10,307,7,-5-h)
  }
  d.dispatchEvent(new CustomEvent('meter',{detail:v.paused&&b.paused?0:bins[3]/255}))
 }
 $('exitFM').onclick=()=>d.close()
 $('level').oninput=volume
 $('seek').oninput=e=>{if(v.duration)v.currentTime=v.duration*e.target.value/1000}
 $('previousFM').onclick=()=>select(i-1)
 $('nextFM').onclick=()=>select(i+1)
 $('playFM').onclick=()=>v.paused||v.muted?play():v.pause()
 $('repeatFM').onclick=e=>{v.loop=!v.loop;e.currentTarget.setAttribute('aria-pressed',String(v.loop))}
 v.onended=()=>select(i+1,started)
 v.ontimeupdate=progress
 v.onplaying=v.onpause=v.onerror=v.onloadedmetadata=update
 setInterval(()=>{if(!document.hidden&&fft&&(!v.paused||!b.paused))draw()},80)
 volume();v.preload='metadata';v.src='walk/'+songs[0][1];update()
 return ()=>{if(!started&&v.paused&&b.paused)play();d.showModal();update()}
})()

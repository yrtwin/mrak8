const sound=(()=>{
 const $=id=>document.getElementById(id),d=$('deck'),v=d.querySelector('video'),canvas=d.querySelector('canvas'),c=canvas.getContext('2d')
 const songs=[['ROCKSTAR','rockstar.mp4','1:36'],['БИМЕР','bimer.mp4','2:26'],['МОДЕЛЬ','model.mp3','0:16']]
 let i=0,ctx,gain,fft,started=false
 const bins=new Uint8Array(128)
 const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 function volume(){
  const n=Number($('level').value)
  $('percent').textContent=n+'%'
  if(gain)gain.gain.setTargetAtTime(n/100,ctx.currentTime,.015)
  else v.volume=n/100
 }
 function play(){
  if(!started&&v.readyState)v.currentTime=0
  started=true
  if(!ctx&&window.AudioContext){
   try{
    ctx=new AudioContext()
    fft=ctx.createAnalyser();fft.fftSize=256
    gain=ctx.createGain()
    ctx.createMediaElementSource(v).connect(fft).connect(gain).connect(ctx.destination)
    v.volume=1;volume()
   }catch{gain=null;volume()}
  }
  ctx?.resume().catch(()=>{})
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
  $('audio').textContent=active?'♫ FM 08':'FM 08'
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
   const h=v.paused?0:bins[j]*.44
   c.fillStyle=j<42?'#ebe6dc':'#f44332';c.fillRect(40+j*10,307,7,-5-h)
  }
  d.dispatchEvent(new CustomEvent('meter',{detail:v.paused?0:bins[3]/255}))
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
 setInterval(()=>{if(!document.hidden&&fft&&!v.paused)draw()},80)
 volume();v.preload='metadata';v.src='walk/'+songs[0][1];update()
 return ()=>{if(!started&&v.paused)play();d.showModal();update()}
})()

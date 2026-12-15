const photosList=['full','alt','wide','detail-print'].map(n=>'group-'+n+'.webp')
photosList.forEach((url,i)=>{
 let print=document.createElement('button')
 print.setAttribute('aria-label','Открыть фото '+(i+1))
 print.innerHTML='<img alt="" src="'+url+'">'
 print.onclick=()=>gallery(i);photos.append(print)
})
function gallery(n){
 n=(n+4)%4
 show('<img class="media print" src="'+photosList[n]+'" alt="Съёмка MRAK8"><div class="tools"><button aria-label="Предыдущее фото" onclick="gallery('+(n-1)+')">←</button> Архив / 0'+(n+1)+' из 04 <button aria-label="Следующее фото" onclick="gallery('+(n+1)+')">→</button></div>')
 let x;let el=content.querySelector('img');el.draggable=false;el.onpointerdown=e=>{x=e.clientX;el.setPointerCapture(e.pointerId)};el.onpointerup=e=>{if(Math.abs(e.clientX-x)>25)gallery(n+Math.sign(x-e.clientX))}
}
function movie(n=0){
 show('<video class="media" controls autoplay playsinline src="'+(n?'meet':'film')+'.mp4"></video><div class="tools"><h3>'+(n?'Встреча':'До рассвета')+'</h3><button onclick="movie('+(1-n)+')">Сменить канал ↻</button></div>')
}
function alignRoom(){pan.scrollLeft=(pan.scrollWidth-pan.clientWidth)/2}
alignRoom();addEventListener('resize',alignRoom)
document.addEventListener('click',()=>radio.classList.toggle('playing',!!ac))
document.querySelector('#room video').onerror=()=>tv.classList.add('offline')


for(const [id,n,label] of [['west',-1,'Посмотреть влево'],['east',1,'Посмотреть вправо']]){
 const arrow=document.createElement('button');arrow.className='look';arrow.id=id;arrow.textContent=n<0?'‹':'›';arrow.setAttribute('aria-label',label)
 arrow.onclick=()=>pan.scrollBy({left:n*(pan.scrollWidth-pan.clientWidth)/2,behavior:'smooth'})
 space.append(arrow)
}
function limits(){west.disabled=pan.scrollLeft<2;east.disabled=pan.scrollLeft>=pan.scrollWidth-pan.clientWidth-2}
pan.onscroll=limits;addEventListener('resize',limits);limits()
if(!quiet.matches)for(let k=0;k<57;k++){
 const mote=document.createElement('span')
 const r=.7+Math.random()*1.7
 mote.style.cssText='width:'+r+'px;height:'+r+'px;left:'+Math.random()*100+'%;top:'+Math.random()*80+'%;animation-duration:'+(7+Math.random()*12)+'s;animation-delay:-'+Math.random()*18+'s'
 beam.append(mote)
}

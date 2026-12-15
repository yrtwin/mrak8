const items=['cutout','leopard','camo','light','black'],names=['Зип-худи «Не дизайнер»','Графитовый леопард','Песочный камуфляж','Светлая шапка','Чёрная шапка'],price=i=>i?'1 990 ₽':'240 ₽',src=(i,b=false)=>items[i]+'-'+(b?'back':'front')+'.webp'
let active=0,back=false,order=[],start=null,dragged=false,ac,detailBack=false
function home(){panel.close();content.replaceChildren()}
panel.onclose=()=>{if(!panel.open)content.replaceChildren()}
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)home()}
function show(html){content.innerHTML=html;if(!panel.open)panel.showModal();panel.scrollTop=0}
function shop(){show('<h2>Shop <em>05</em></h2><div class="grid">'+items.map((v,i)=>'<button onclick="product('+i+')"><img src="'+src(i)+'" alt="">'+names[i]+'<p>'+price(i)+'</p></button>').join('')+'</div>')}
function product(i){detailBack=false;show('<div class="detail"><button class="viewer" onclick="detailBack=!detailBack;turnModel(this.firstChild,'+i+',detailBack?180:0)"><b><img src="'+src(i)+'" alt=""></b>⟳ Оборот</button><div><button onclick="shop()">← Каталог</button><h2>'+names[i]+'</h2><p>'+price(i)+'</p><p>'+(i?'FOUR SEASONES':'Экрю · 100% хлопок · 500 г/м²')+'</p><select aria-label="Размер" id="size">'+(i?['OS']:['XS','S','M','L','XL']).map(x=>'<option>'+x+'</option>').join('')+'</select> <button class="cta" onclick="add('+i+')">В корзину</button></div></div>');turnModel(content.querySelector(".viewer b"),i,0)}
function add(i){order.push([i,document.querySelector('#size').value]);cart()}
function cart(){bag.textContent='Корзина ['+order.length+']';show('<h2>Корзина</h2>'+order.map(([i,z],k)=>'<div class="line">'+names[i]+' · '+z+' · '+price(i)+'<button onclick="order.splice('+k+',1);cart()">Убрать</button></div>').join('')+'<p>'+(order.length?'Итого '+order.reduce((a,[i])=>a+(i?1990:240),0)+' ₽ · Демо без оплаты':'Здесь пока пусто')+'</p><button class="cta" onclick="shop()">В каталог</button>')}
function lighting(){document.body.classList.toggle('dim')}
function sound(){if(ac){ac.close();ac=null;audio.classList.remove('on');return}ac=new AudioContext();audio.classList.add('on');[55,82.41,110.3,164.81,220].forEach((f,i)=>{let o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),a=ac.createGain();o.frequency.value=f;g.gain.value=.028/(i+1);a.gain.value=g.gain.value*.85;l.frequency.value=.07+i*.024;l.connect(a).connect(g.gain);o.connect(g).connect(ac.destination);o.start();l.start()})}const photosList=['full','alt','wide','detail-print'].map(n=>'group-'+n+'.webp')
function gallery(n){
 n=(n+4)%4
 show('<img class="media print" src="'+photosList[n]+'" alt="Съёмка MRAK8"><div class="tools"><button aria-label="Предыдущее фото" onclick="gallery('+(n-1)+')">←</button> Архив / 0'+(n+1)+' из 04 <button aria-label="Следующее фото" onclick="gallery('+(n+1)+')">→</button></div>')
 let x;let el=content.querySelector('img');el.draggable=false;el.onpointerdown=e=>{x=e.clientX;el.setPointerCapture(e.pointerId)};el.onpointerup=e=>{if(Math.abs(e.clientX-x)>25)gallery(n+Math.sign(x-e.clientX))}
}
function movie(n=0){
 show('<video class="media" controls autoplay playsinline src="'+(n?'meet':'film')+'.mp4"></video><div class="tools"><h3>'+(n?'Встреча':'До рассвета')+'</h3><button onclick="movie('+(1-n)+')">Сменить канал ↻</button></div>')
}

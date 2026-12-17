const items=['cutout','leopard','camo','light','black'],names=['Зип-худи «Не дизайнер»','Графитовый леопард','Песочный камуфляж','Светлая шапка','Чёрная шапка'],price=i=>i?'1 990 ₽':'Продажи закрыты',src=(i,b=false)=>items[i]+'-'+(b?'back':'front')+'.webp'
let active=0,back=false,order=[],start=null,dragged=false,ac,detailBack=false
const slots=[3,4,0,1,2] // fixed hanger order
items.forEach((v,i)=>{let a=document.createElement('button');a.className='item '+(i?'':'zip');a.setAttribute('aria-label',names[i]);a.innerHTML='<b><img alt="" src="'+src(i)+'"></b>';a.onclick=()=>{if(!dragged){if(i===active)product(i);else step(i-active)}};rack.append(a)})
function step(n){
 active=(active+n+5)%5;back=false
 const selected=slots.indexOf(active)
 Array.from(rack.querySelectorAll('.item')).forEach((a,i)=>{
  const slot=slots.indexOf(i)
  const x=slot<selected?6+slot*14:slot>selected?94-(4-slot)*14:50+(selected-2)*13
  a.classList.toggle('focus',i===active)
  a.style.setProperty('--x',x+'%')
  turnModel(a.firstElementChild,i,i===active?0:(slot<selected?1:-1)*(i?65:76))
 })
 num.innerHTML='0'+(active+1)+' / 05';info.innerHTML='<h3>'+names[active]+' ↗</h3>'+price(active)
}
step(0)
function flip(){back=!back;turnModel(rack.querySelector('.focus b'),active,back?180:0)}
rack.onpointerdown=e=>{dragged=false;start=e.clientX}
window.onpointerup=e=>{if(start!==null&&Math.abs(e.clientX-start)>32){dragged=true;step(e.clientX<start?1:-1);setTimeout(()=>dragged=false,250)}start=null}
window.onkeydown=e=>{if(!panel.open&&!document.querySelector("#law08[open]")){if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)}}
function home(){panel.close();content.replaceChildren()}
panel.onclose=()=>{if(!panel.open)content.replaceChildren()}
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)home()}
function show(html){content.innerHTML=html;if(!panel.open)panel.showModal();panel.scrollTop=0}
function shop(){show('<h2>Shop <em>05</em></h2><div class="grid">'+items.map((v,i)=>'<button onclick="product('+i+')"><img src="'+src(i)+'" alt="">'+names[i]+'<p>'+price(i)+'</p></button>').join('')+'</div>')}
function product(i){detailBack=false;show('<div class="detail"><button class="viewer" onclick="detailBack=!detailBack;turnModel(this.firstChild,'+i+',detailBack?180:0)"><b><img src="'+src(i)+'" alt=""></b>⟳ Оборот</button><div><button onclick="shop()">← Каталог</button><h2>'+names[i]+'</h2><p>'+price(i)+'</p><p>'+(i?'В наличии · Отправка через 2–3 дня после оплаты':'Экрю · 100% хлопок · 500 г/м²')+'</p><details style="margin:14px 0"><summary style="cursor:pointer">Информация о товаре</summary><p>Сделано в России на сторонней фабрике. Сведения об изготовителе и подтверждении соответствия пока не опубликованы.</p><div class="law-links"><button data-law="3">Доставка</button><button data-law="4">Возврат и обмен</button></div></details>'+(i?'<select aria-label="Размер" id="size"><option>OS</option></select> <button class="cta" onclick="add('+i+')">В корзину</button>':'<p>Архив MRAK8 · SIG.001</p>')+'</div></div>');turnModel(content.querySelector(".viewer b"),i,0)}
function add(i){if(!i)return;if(order.some(([n])=>n===i))return cart();order.push([i,document.querySelector('#size').value]);cart()}
function cart(){bag.textContent='Корзина ['+order.length+']';show('<h2>Корзина</h2>'+order.map(([i,z],k)=>'<div class="line">'+names[i]+' · '+z+' · '+price(i)+'<button onclick="order.splice('+k+',1);cart()">Убрать</button></div>').join('')+'<p>'+(order.length?'Итого '+order.reduce((a,[i])=>a+1990,0)+' ₽ · Без доставки':'Здесь пока пусто')+'</p><div class="law-links"><button data-law="0">Оферта</button><button data-law="1">Конфиденциальность</button><button data-law>Юр. отдел</button></div>'+(order.length?'<button class="cta" onclick="dispatchOrder()">Доставка и оплата →</button> ':'')+'<button onclick="shop()">В каталог</button>')}
function lighting(){document.body.classList.toggle('dim')}
function sound(){if(ac){ac.close();ac=null;audio.classList.remove('on');return}ac=new AudioContext();audio.classList.add('on');[55,82.41,110.3,164.81,220].forEach((f,i)=>{let o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),a=ac.createGain();o.frequency.value=f;g.gain.value=.028/(i+1);a.gain.value=g.gain.value*.85;l.frequency.value=.07+i*.024;l.connect(a).connect(g.gain);o.connect(g).connect(ac.destination);o.start();l.start()})}
function dispatchOrder(){
 const rows=[1,2,3,4].map(i=>({code:['','HAT.004','HAT.003','HAT.002','HAT.001'][i],name:'Шапка · '+names[i],price:199000,qty:order.filter(([n])=>n===i).length})).filter(row=>row.qty)
 if(!rows.length)return cart()
 show('<div id="dispatch"></div>')
 window.mrakDispatch(content.firstChild,rows,cart)
}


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
function product(i){
 detailBack=false
 const inBag=order.some(([n])=>n===i)
 show(`<div class="detail">
  <button class="viewer" onclick="detailBack=!detailBack;turnModel(this.firstChild,${i},detailBack?180:0)"><b><img src="${src(i)}" alt="${names[i]}"></b>↻ Повернуть</button>
  <div><button onclick="shop()">← Каталог</button>
   <p class="meta">MRAK8 / ${articleCodes[i]||'SIG.001'}</p>
   <h2>${hatName(i)}</h2><p class="cost">${price(i)}</p>
   ${i?`<p class="info">Вязаная шапка · Единый размер OS<br>Витрина · Наличие уточняется. Заказы пока закрыты.</p>`:'<p>Экрю · 100% хлопок · 500 г/м²</p>'}
   <details class="info"><summary style="cursor:pointer">О товаре и доставке</summary>
    ${window.M8Store?.info(articleCodes[i]||"SIG.001")||""}
    <div class="law-links"><button data-law="3">Доставка</button><button data-law="4">Возврат и обмен</button></div>
   </details>
   ${i?`<div class="buy"><button class="cta" onclick="add(${i})">${inBag?'Открыть корзину':'В корзину'} →</button></div>`:'<p>Архив MRAK8 · SIG.001</p>'}
  </div></div>`)
 const holder=content.querySelector('.viewer b')
 if((i===1||i===2)&&window.showBeanie)showBeanie(holder,i)
 else turnModel(holder,i,0)
}
function add(i){
 if(!articleCodes[i])return
 if(!order.some(([n])=>n===i))order.push([i,'OS'])
 cart()
}
function cart(){
 saveBag()
 show(`<h2 data-shared-cart>Корзина <em>${order.length}</em></h2>
  ${order.map(([i,z],k)=>`<div class="line"><div>${hatName(i)}<br><small class="meta">${articleCodes[i]} · ${z} · ${price(i)}</small></div><button onclick="order.splice(${k},1);cart()">Убрать</button></div>`).join('')}
  ${order.length?`<p class="cost">${(order.length*1990).toLocaleString('ru-RU')} ₽</p><p class="meta">Без доставки · Без резерва и оплаты</p>
  <button class="cta" onclick="dispatchOrder()">${publicRoom?'Запросить сведения':'Тестовая оплата'} →</button>`:'<p>Здесь пока пусто</p>'}
  <button onclick="shop()">В каталог</button>
  <div class="law-links"><button data-law="0">Оферта</button><button data-law="1">Конфиденциальность</button><button data-law>Юр. отдел</button></div>`)
}
function lighting(){document.body.classList.toggle('dim')}
function sound(){if(ac){ac.close();ac=null;audio.classList.remove('on');return}ac=new AudioContext();audio.classList.add('on');[55,82.41,110.3,164.81,220].forEach((f,i)=>{let o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),a=ac.createGain();o.frequency.value=f;g.gain.value=.028/(i+1);a.gain.value=g.gain.value*.85;l.frequency.value=.07+i*.024;l.connect(a).connect(g.gain);o.connect(g).connect(ac.destination);o.start();l.start()})}
const publicRoom=!!window.M8Store
function restoreBag(){
 if(!publicRoom)return
 order=M8Store.load().map(p=>articleCodes.indexOf(p.code)).filter(i=>i>0).map(i=>[i,'OS'])
 bag.textContent='Корзина ['+order.length+']'
 if(panel.open&&content.querySelector('[data-shared-cart],#dispatch'))cart()
}
function saveBag(){
 bag.textContent='Корзина ['+order.length+']'
 if(publicRoom)M8Store.save(order.map(([i])=>articleCodes[i]))
}
window.addEventListener('storage',e=>{if(!e.key||e.key===window.M8Store?.key)restoreBag()})
window.addEventListener('pageshow',e=>{if(e.persisted)restoreBag()})
const articleCodes=['','HAT.004','HAT.003','HAT.002','HAT.001']
function hatName(i){return names[i]}
restoreBag()
function dispatchOrder(){
 const rows=[1,2,3,4].map(i=>({code:['','HAT.004','HAT.003','HAT.002','HAT.001'][i],name:'Шапка · '+names[i],price:199000,qty:order.filter(([n])=>n===i).length})).filter(row=>row.qty)
 if(!rows.length)return cart()
 show('<div id="dispatch"></div>')
 window.mrakDispatch(content.firstChild,rows,cart)
}


const items=['cutout','leopard','camo','light','black'],names=['Зип-худи «Не дизайнер»','Графитовый леопард','Песочный камуфляж','Светлая шапка','Чёрная шапка'],price=i=>i?'1 990 ₽':'Продажи закрыты',src=(i,b=false)=>(i===1||i===2?'walk/':'')+items[i]+'-'+(b?'back':'front')+'.webp'
let active=0,back=false,order=[],start=null,dragged=false,ac,detailBack=false
function home(){panel.close();content.replaceChildren()}
panel.onclose=()=>{if(!panel.open)content.replaceChildren()}
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)home()}
function show(html){content.innerHTML=html;if(!panel.open)panel.showModal();panel.scrollTop=0}
function shop(){show('<h2>Shop <em>05</em></h2><div class="grid">'+items.map((v,i)=>'<button onclick="product('+i+')"><img src="'+src(i)+'" alt="">'+names[i]+'<p>'+price(i)+'</p></button>').join('')+'</div>')}
function product(i){detailBack=false;show('<div class="detail"><button class="viewer" onclick="detailBack=!detailBack;turnModel(this.firstChild,'+i+',detailBack?180:0)"><b><img src="'+src(i)+'" alt=""></b>⟳ Оборот</button><div><button onclick="shop()">← Каталог</button><h2>'+names[i]+'</h2><p>'+price(i)+'</p><p>'+(i?'В наличии · Отправка через 2–3 дня после оплаты':'Экрю · 100% хлопок · 500 г/м²')+'</p><details style="margin:14px 0"><summary style="cursor:pointer">Информация о товаре</summary><p>Сделано в России на сторонней фабрике. Сведения об изготовителе и подтверждении соответствия пока не опубликованы.</p><div class="law-links"><button data-law="3">Доставка</button><button data-law="4">Возврат и обмен</button></div></details>'+(i?'<select aria-label="Размер" id="size"><option>OS</option></select> <button class="cta" onclick="add('+i+')">В корзину</button>':'<p>Архив MRAK8 · SIG.001</p>')+'</div></div>');const holder=content.querySelector(".viewer b");if((i===1||i===2)&&window.showBeanie)showBeanie(holder,i);else turnModel(holder,i,0)}
function add(i){if(!i)return;if(order.some(([n])=>n===i))return cart();order.push([i,document.querySelector('#size').value]);cart()}
function cart(){bag.textContent='Корзина ['+order.length+']';show('<h2>Корзина</h2>'+order.map(([i,z],k)=>'<div class="line">'+names[i]+' · '+z+' · '+price(i)+'<button onclick="order.splice('+k+',1);cart()">Убрать</button></div>').join('')+'<p>'+(order.length?'Итого '+order.reduce((a,[i])=>a+1990,0)+' ₽ · Без доставки':'Здесь пока пусто')+'</p><div class="law-links"><button data-law="0">Оферта</button><button data-law="1">Конфиденциальность</button><button data-law>Юр. отдел</button></div>'+(order.length?'<button class="cta" onclick="dispatchOrder()">Доставка и оплата →</button> ':'')+'<button onclick="shop()">В каталог</button>')}
function lighting(){document.body.classList.toggle('dim')}
const photosList=['full','alt','wide','detail-print'].map(n=>'group-'+n+'.webp')
function gallery(n){
 n=(n+4)%4
 show('<img class="media print" src="'+photosList[n]+'" alt="Съёмка MRAK8"><div class="tools"><button aria-label="Предыдущее фото" onclick="gallery('+(n-1)+')">←</button> Архив / 0'+(n+1)+' из 04 <button aria-label="Следующее фото" onclick="gallery('+(n+1)+')">→</button></div>')
 let x;let el=content.querySelector('img');el.draggable=false;el.onpointerdown=e=>{x=e.clientX;el.setPointerCapture(e.pointerId)};el.onpointerup=e=>{if(Math.abs(e.clientX-x)>25)gallery(n+Math.sign(x-e.clientX))}
}

function movie(n){
 const music=document.querySelector('#deck video')
 const resume=!music.paused
 music.pause()
 show('<video class="media" controls autoplay playsinline src="'+(n?'meet':'film')+'.mp4"></video><div class="tools">'+(n?'Встреча':'До рассвета')+'</div>')
 panel.addEventListener('close',()=>{if(resume)music.play().catch(()=>{})},{once:true})
}

const articleCodes=['','HAT.004','HAT.003','HAT.002','HAT.001']
function dispatchOrder(){
 const rows=[1,2,3,4].map(i=>({code:articleCodes[i],name:'Шапка · '+names[i],price:199000,qty:order.filter(([n])=>n===i).length})).filter(row=>row.qty)
 if(!rows.length)return cart()
 show('<div id="dispatch"></div>')
 window.mrakDispatch(content.firstChild,rows,cart)
}

async function paymentReturn(quote){
 show(`<section id="payment-result">
 <small>MRAK8 / STORAGE 08 &nbsp; · &nbsp; ЮKassa / Тестовый магазин</small>
 <h2 role="status">Проверяем платёж…</h2>
 <p data-summary></p><p>Реального списания и отправки нет.</p>
 <button class="cta" data-check>Обновить статус</button>
 <button data-repeat hidden>Вернуться к оформлению</button>
 <button onclick="home()">В комнату ↗</button></section>`)
 const receipt=document.getElementById('payment-result')
 const title=receipt.querySelector('h2'),refresh=receipt.querySelector('[data-check]')
 const retry=receipt.querySelector('[data-repeat]')
 let timer,attempts=0
 function stop(){
  clearTimeout(timer)
  history.replaceState(null,'',location.pathname)
 }
 panel.addEventListener('close',stop,{once:true})
 async function check(){
  clearTimeout(timer)
  refresh.disabled=true
  try{
   const response=await fetch('/api/checkout/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({quote}),signal:AbortSignal.timeout(15000)})
   if(!response.ok)throw Error()
   const data=await response.json()
   if(!receipt.isConnected||!panel.open)return
   const indexes=data.items.map(row=>articleCodes.indexOf(row.code)).filter(i=>i>0)
   receipt.querySelector('[data-summary]').textContent=indexes.map(i=>names[i]).join(', ')+' · ПВЗ '+data.point+' · '+Number(data.amount).toLocaleString('ru-RU')+' ₽ с доставкой'
   if(data.state==='succeeded'||data.state==='canceled'){
    const success=data.state==='succeeded'
    title.textContent=success?'Тестовый платёж прошёл':'Оплата отменена'
    refresh.hidden=true
    if(!success){
     order=indexes.map(i=>[i,'OS'])
     bag.textContent='Корзина ['+order.length+']'
     retry.hidden=false
     retry.className='cta'
     retry.onclick=dispatchOrder
    }
    stop()
   }else{
    title.textContent='Ждём подтверждения ЮKassa'
    if(++attempts<6)timer=setTimeout(check,4000)
   }
  }catch{title.textContent='Статус не подтверждён. Повторите проверку.'}
  finally{refresh.disabled=false}
 }
 refresh.onclick=check
 await check()
}
const returnedQuote=new URLSearchParams(location.search).get('payment')
if(document.querySelector('meta[name=mrak8-gateway][content=sandbox]')&&/^[a-f0-9-]{36}$/.test(returnedQuote))paymentReturn(returnedQuote)


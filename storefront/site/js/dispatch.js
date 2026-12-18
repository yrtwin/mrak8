// Shared by the storefront and both STORAGE 08 views. Money is in kopecks.
(() => {
 const money=n=>(n/100).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽'
 const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const samples=[['Москва',350,1,2],['Санкт-Петербург',490,2,4],['Казань',530,3,5],['Екатеринбург',640,4,6],['Новосибирск',760,5,8],['Владивосток',980,7,12]]
 const connected=document.querySelector('meta[name=mrak8-gateway]')!=null
 const payments=document.querySelector('meta[name=mrak8-gateway]')?.content==='sandbox'
 const receipts=payments && !!document.querySelector('meta[name=mrak8-receipts]')
 async function request(action,params){
  const res=await fetch('/api/checkout/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)})
  if(!res.ok)throw Error('Сервис временно недоступен. Повторите попытку.')
  return res.json()
 }
 const css=`
 :host{display:block;color:#22211f;text-align:left;background:#f1eee6;font:15px/1.45 Arial,sans-serif;letter-spacing:0;text-transform:none;--ink:#1a1918;--red:#a02b16}
 *{box-sizing:border-box} [hidden]{display:none!important}
 .box{padding:clamp(16px,3vw,34px);max-width:980px;margin:auto}
 .bar,.row,.sum{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
 .bar,small,label,.step{font:12px/1.45 monospace;letter-spacing:.035em}
 .bar{border-bottom:2px solid;padding-bottom:10px}
 .step{color:var(--red);font-weight:bold;text-transform:uppercase}
 h2{margin:18px 0 6px;font:bold clamp(28px,4vw,48px)/1 Arial;letter-spacing:-.055em}
 p{margin:10px 0} .grid{display:grid;grid-template-columns:1.15fr 1fr;gap:28px;margin-top:22px}
 aside{background:#e2ded3;padding:18px;align-self:start}aside p{font-size:13px}
 input,select,button{font:inherit;color:inherit;border:0;border-radius:0}
 input,select{width:100%;padding:12px 9px;border:1px solid #938e82;background:#fffdf6;margin-top:4px;font-size:16px}
 button,a{cursor:pointer;background:none;text-decoration:underline;text-underline-offset:3px;padding:0;color:inherit}
 button:disabled{opacity:.5;cursor:default}
 .primary{padding:15px 10px;background:var(--ink);color:white;width:100%;margin-top:14px;text-decoration:none}
 .primary:hover:enabled{background:#922913}
 label{display:block;margin-top:14px} .row{padding:12px 0;border-bottom:1px solid #bfb9aa;font-size:14px}
 .row span:last-child{white-space:nowrap} .sum{font-size:21px;font-weight:bold;margin-top:14px}
 .links{display:flex;gap:12px;flex-wrap:wrap;font-size:13px;margin:12px 0}
 .notice{font:13px/1.45 monospace;color:#85331f}
 .contacts{border-top:1px solid #bfb9aa;padding-top:16px;margin-top:16px}
 .contacts small{display:block;margin:7px 0;color:#575146}
 .contacts input[aria-invalid=true]{border-color:var(--red)}
 .contacts .error{color:var(--red);margin:4px 0}
 .contacts .error:empty{display:none}
 .contacts button{font:13px monospace;margin:5px 0;color:#85331f}
 .search{display:flex;gap:6px;align-items:stretch}.search button{padding:0 12px;border:1px solid;margin-top:4px}
 :focus-visible{outline:2px solid #ac301a;outline-offset:3px}
 @media(max-width:720px){.grid{grid-template-columns:1fr;gap:14px}.bar{font-size:10px}.box{padding:14px}aside{padding:14px}}
 `
 function inquiry(root,items,total,back){
  const summary=items.map(i=>i.name+' ('+i.code+', OS) × '+i.qty+' — '+money(i.price*i.qty)).join('\n')
  const message=['Здравствуйте! Подскажите, пожалуйста, информацию о моделях MRAK8.',summary,'Без доставки — '+money(total)+'.','Интересуют наличие, размер, состав, изготовитель и документы соответствия. Это запрос информации, без оформления заказа.'].join('\n')
  root.innerHTML=`<style>${css}
   .primary{display:block;text-align:center;font-weight:bold}
   .primary:hover{background:#922913}
   .row{gap:16px}.row b{font-weight:500;overflow-wrap:anywhere}
   .row small{display:block;margin-top:5px}
   textarea{width:100%;padding:12px;min-height:180px;font:14px/1.5 monospace;background:#fffdf6;color:#222}
   summary{cursor:pointer}aside a{overflow-wrap:anywhere}
   h2{line-height:1.04}.links{margin-top:18px}
  </style><section class="box">
   <div class="bar"><button id="back">← Корзина</button><span>MRAK8 / 08</span></div>
   <h2>Запрос продавцу</h2>
   <div class="grid"><div>
   ${items.map(i=>`<div class="row"><b>${safe(i.name)}<small>${safe(i.code)} · OS · ${i.qty} шт.</small></b><span>${money(i.price*i.qty)}</span></div>`).join('')}
   <div class="sum">Без доставки <span>${money(total)}</span></div>
   <p>Предварительный расчёт только по товарам. Доставка и предзаказы пока недоступны.</p>
   <p class="notice">Корзина не резервирует товар. Заказ не создаётся. Деньги не переводите.</p></div>
   <aside><strong>Связаться с MRAK8</strong>
   <p>Выберите почту или Telegram. Откроется черновик с артикулами и ценами. При переходе в Telegram эти сведения попадут в ссылку. Не указывайте данные карты, адрес и телефон.</p>
   <a class="primary" id="telegram" target="_blank" rel="noopener noreferrer">Открыть Telegram ↗</a>
   <div class="links"><button id="copy">Скопировать запрос</button><a id="email">Написать на почту</a></div>
   <small role="status"></small>
   <details><summary>Посмотреть текст</summary><textarea readonly aria-label="Запрос продавцу"></textarea></details>
   <p>Если чат не открылся, отправьте запрос на mrak8.world@mail.ru.</p></aside></div>
   <div class="links"><a href="/mrak8/shipping/" target="_blank" rel="noopener">Доставка и возврат</a><a href="/mrak8/privacy/" target="_blank" rel="noopener">Обработка данных</a></div>
  </section>`
  const field=root.querySelector('textarea')
  field.value=message
  root.querySelector('#back').onclick=back
  root.querySelector('#telegram').href='https://t.me/Mrak8_order?text='+encodeURIComponent(message)
  root.querySelector('#email').href='mailto:mrak8.world@mail.ru?subject=MRAK8&body='+encodeURIComponent(message)
  root.querySelector('#copy').onclick=async()=>{
   const status=root.querySelector('[role=status]')
   try{await navigator.clipboard.writeText(message);status.textContent='Запрос скопирован.'}
   catch{field.parentElement.open=true;field.select();status.textContent='Скопируйте выделенный текст.'}
  }
 }
 function mount(host,items,back){
  const root=host.shadowRoot||host.attachShadow({mode:'open'})
  const total=items.reduce((sum,i)=>sum+i.qty*i.price,0)
  if(!connected)return inquiry(root,items,total,back)
  const lines=items.map(({code,qty})=>({code,qty}))
  const $=sel=>root.querySelector(sel)
  const scroll=()=>{host.closest('dialog')?.scrollTo(0,0);host.scrollIntoView({block:'nearest'})}
  let city,point,rate,serial=0
  root.innerHTML=`<style>${css}</style><div class="box">
   <div class="bar"><button id="back">← Корзина</button><span>MRAK8 / ОТПРАВЛЕНИЕ 08</span></div>
   <h2>Доставка и оплата</h2>
   <p class="notice">${payments?'Тестовый магазин ЮKassa · Только тестовые карты':connected?'Пункты и расчёт СДЭК · Имитация оплаты':'Предпросмотр · Пункты, тарифы и сроки в пути условные'}. Деньги не списываются.</p>
   <div class="grid"><div>
   <div class="step">01 / СДЭК · до пункта выдачи</div>
   <p>Из Москвы · Отправка через 2–3 дня после оплаты</p>
   ${connected?'<label for="query">Город в России</label><form class="search"><input id="query" minlength="2" maxlength="70" required placeholder="Введите город"><button>Найти</button></form>':''}
   <label>Город<select id="city"></select></label>
   <label>Пункт выдачи<select id="point" disabled><option>Сначала выберите город</option></select></label>
   <p id="details"></p><p id="info" class="notice" role="status"></p>
   <div class="links"><a href="https://t.me/Mrak8_order" target="_blank" rel="noopener noreferrer">За пределы России · Telegram ↗</a></div>
   <div class="contacts">
    <div class="step">02 / Получатель</div>
    <small>Все поля обязательны. Для теста используйте вымышленные данные.</small>
    <button id="sample" type="button">Заполнить тестовыми данными</button>
    <label for="receiver">Имя и фамилия получателя</label>
    <input id="receiver" required maxlength="100" autocomplete="off" placeholder="Иван Петров" aria-describedby="receiver-error">
    <small class="error" id="receiver-error"></small>
    <label for="phone">Телефон для СДЭК</label>
    <input id="phone" required type="tel" autocomplete="off" maxlength="24" placeholder="+7 900 000-00-00" aria-describedby="phone-error">
    <small class="error" id="phone-error"></small>
    <label for="email">Электронная почта для чека</label>
    <input id="email" required type="email" maxlength="254" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="buyer@example.com" aria-describedby="email-error receipt-help">
    <small class="error" id="email-error"></small>
    <small id="receipt-help">${receipts?'Для проверки чека почта передаётся тестовому магазину ЮKassa. Письмо не отправляется.':'В этом режиме контакты остаются в форме. Чек не отправляется.'}</small>
   </div>
   </div><aside><div class="step">03 / Состав заказа</div>
   ${items.map(i=>`<div class="row"><span>${safe(i.name)}<br><small>OS × ${i.qty}</small></span><span>${money(i.price*i.qty)}</span></div>`).join('')}
   <div class="row">Товары<span>${money(total)}</span></div>
   <div class="row">СДЭК<span id="fee">—</span></div>
   <div class="sum">Итого<span id="sum">—</span></div>
   <p>100% предоплата за вещи и доставку одним платежом. В тесте заказ не отправляется.</p>
   <div class="links"><button data-law="0">Оферта</button><button data-law="1">Конфиденциальность</button><button data-law="3">Доставка</button></div>
   <button id="pay" class="primary" disabled>${payments?'ЮKassa · Тестовая оплата ↗':'Проверить оплату →'}</button>
   </aside></div><div id="result" hidden></div></div>`
  root.querySelectorAll('[data-law]').forEach(b=>b.onclick=()=>{
   const temp=document.createElement('button')
   temp.dataset.law=b.dataset.law;temp.hidden=true;host.append(temp);temp.click();temp.remove()
  })
  $('#back').onclick=back
  const contacts=['receiver','phone','email']
  function validate(key){
   const field=$('#'+key),value=field.value.trim()
   const messages={
    receiver:/^[\p{L}.'’\-]+(?:\s+[\p{L}.'’\-]+)+$/u.test(value)&&value.split(/\s+/).every(word=>/\p{L}/u.test(word))?'':'Укажите имя и фамилию получателя.',
    phone:/^(?:\+7|7|8)\d{10}$/.test(value.replace(/[\s()\-]/g,''))?'':'Введите российский номер с +7 или 8 и ещё 10 цифрами.',
    email:field.validity.valid && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)?'':'Проверьте почту, например buyer@example.com.'
   }
   $('#'+key+'-error').textContent=messages[key]
   field.setAttribute('aria-invalid',String(!!messages[key]))
   return !messages[key]
  }
  for(const key of contacts){
   const el=$('#'+key)
   el.onblur=()=>validate(key)
   el.oninput=()=>{if(el.getAttribute('aria-invalid')==='true')validate(key)}
  }
  $('#sample').onclick=()=>{
   const sample={receiver:'Иван Петров',phone:'+7 000 000-00-00',email:'buyer@example.com'}
   for(const key of contacts){$('#'+key).value=sample[key];validate(key)}
  }
  const clear=()=>{
   serial++;rate=null;$('#pay').disabled=true;$('#fee').textContent='—';$('#sum').textContent='—'
   $('#details').textContent='';$('#info').textContent=''
  }
  function options(selector,list,prompt){
   const el=$(selector)
   el.replaceChildren(new Option(prompt,''),...list.map((v,i)=>new Option(v.name,String(i))))
   el.disabled=!list.length
  }
  let cities=connected?[]:samples.map(([name],i)=>({name,code:i}))
  let points=[]
  options('#city',cities,connected?'Сначала найдите город':'Выберите город')
  if(connected){
   $('#query').oninput=()=>{clear();options('#city',[],'Найдите город');options('#point',[],'Сначала выберите город')}
   $('form').onsubmit=async e=>{
    e.preventDefault();$('#query').oninput();const token=serial;$('#info').textContent='Ищем города…'
    try{
     const list=await request('cities',{name:$('#query').value.trim()})
     if(token!==serial)return
     cities=list;options('#city',list,'Выберите город');$('#info').textContent=list.length?'':'Город не найден'
     if(list.length===1){$('#city').value='0';$('#city').onchange()}
    }catch(err){if(token===serial)$('#info').textContent=err.message}
   }
  }
  $('#city').onchange=async()=>{
   clear();city=cities[$('#city').value];options('#point',[],'Сначала выберите город')
   if(!city)return
   const token=serial;$('#info').textContent='Загружаем пункты…'
   try{
    const list=connected?await request('points',{city:city.code}):['Центр','Север','Юг'].map((name,i)=>({name:'Пример № '+(i+1)+' · '+name,code:String(i)}))
    if(token!==serial)return
    points=list;options('#point',list,'Выберите пункт');$('#info').textContent=list.length?'':'Нет доступных пунктов'
   }catch(err){if(token===serial)$('#info').textContent=err.message}
  }
  $('#point').onchange=async()=>{
   clear();point=points[$('#point').value];if(!point)return
   const token=serial;$('#info').textContent='Расчёт доставки…'
   try{
    const data=connected?await request('quote',{city:city.code,point:point.code,lines,room:document.querySelector('#world')?'walk':'shop'}):{
     fee:samples[city.code][1]*100,min:samples[city.code][2],max:samples[city.code][3],subtotal:total}
    if(token!==serial)return
    if(total!==data.subtotal)throw Error('Стоимость изменилась. Обновите корзину.')
    rate=data;$('#info').textContent=''
    $('#details').textContent=point.name+' · В пути '+data.min+'–'+data.max+' дн.'+(point.hours?' · '+point.hours:'')
    $('#fee').textContent=money(data.fee);$('#sum').textContent=money(total+data.fee);$('#pay').disabled=false
   }catch(err){if(token===serial)$('#info').textContent=err.message}
  }
  function result(title,body){
   $('.grid').hidden=true
   $('#result').hidden=false
   $('#result').innerHTML=`<h2 tabindex="-1">${title}</h2><p>${safe(city.name)} · ${safe(point.name)}</p><p>${money(total+rate.fee)} с доставкой · Списано 0 ₽</p>${body}<button class="primary" id="edit">Вернуться к доставке</button>`
   $('#edit').onclick=()=>{$('#result').hidden=true;$('.grid').hidden=false;scroll()}
   $('#result h2').focus();scroll()
  }
  $('#pay').onclick=async()=>{
   if(!rate)return
   const invalid=contacts.filter(key=>!validate(key))
   if(invalid.length){$('#'+invalid[0]).focus();return}
   if(payments){
    $('#pay').disabled=true;$('#info').textContent='Переход в тестовый магазин…'
    const token=serial
    try{
     const {url}=await request('pay',{quote:rate.quote,...(receipts?{email:$('#email').value.trim()}:{})})
     if(token===serial && host.isConnected)location.assign(url)
    }catch{if(token===serial){$('#info').textContent='Не удалось перейти к оплате. Выберите ПВЗ заново для обновления расчёта.';$('#pay').disabled=false}}
    return
   }
   result('Проверка оплаты','<p>Выберите результат для проверки интерфейса. Связи с банком нет.</p><div class="links"><button id="success">Успех</button><button id="decline">Отказ</button><button id="cancel">Отмена</button></div>')
   for(const [key,title] of Object.entries({success:'Тест пройден',decline:'Платёж отклонён',cancel:'Оплата отменена'})){
    $('#'+key).onclick=()=>result(title,'<p>Тест завершён. Заказ не создан, корзина сохранена.</p>')
   }
  }
 }
 window.mrakDispatch=mount
})()

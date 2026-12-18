// Static catalogue only. Prices here are never authorisation for payment.
;(()=>{
 if(document.querySelector('meta[name=mrak8-gateway]'))return
 const catalog=[
  {
    "id": 9,
    "slug": "mrak8-beanie-leopard",
    "name": "Шапка MRAK8 — графитовый леопард",
    "price": 199000,
    "color": "Графитовый леопард",
    "size": "OS",
    "qty": 1,
    "code": "HAT.004",
    "image": "/mrak8/media/products/2026/12/leopard-front.webp",
    "max": 1
  },
  {
    "id": 8,
    "slug": "mrak8-beanie-camo",
    "name": "Шапка MRAK8 — песочный камуфляж",
    "price": 199000,
    "color": "Песочный камуфляж",
    "size": "OS",
    "qty": 1,
    "code": "HAT.003",
    "image": "/mrak8/media/products/2026/12/camo-front.webp",
    "max": 1
  },
  {
    "id": 7,
    "slug": "mrak8-beanie-light",
    "name": "Шапка MRAK8 — светлая",
    "price": 199000,
    "color": "Светлая",
    "size": "OS",
    "qty": 1,
    "code": "HAT.002",
    "image": "/mrak8/media/products/2026/12/light-front.webp",
    "max": 1
  },
  {
    "id": 6,
    "slug": "mrak8-beanie-black",
    "name": "Шапка MRAK8 — чёрная",
    "price": 199000,
    "color": "Чёрная",
    "size": "OS",
    "qty": 1,
    "code": "HAT.001",
    "image": "/mrak8/media/products/2026/12/black-front.webp",
    "max": 1
  }
]
 // Publish only verified public facts. No private records in this bundle.
 const verified={}
 const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 function facts(code){
  const v=verified[code]
  if(!v)return '<p>Страна производства — Россия. Изготовитель, рекомендации по уходу и документы соответствия пока не опубликованы. Состав шапок требует подтверждения.</p>'
  const labels={maker:'Изготовитель',address:'Адрес изготовителя',place:'Место изготовления',material:'Состав',care:'Уход',size:'Размер',warranty:'Гарантия'}
  let html=Object.entries(labels).filter(([k])=>v[k]).map(([k,label])=>'<p>'+label+' — '+escape(v[k])+'</p>').join('')
  if(v.registry&&/^https:\/\/pub\.fsa\.gov\.ru\/(rds|rss)\//.test(v.registry))html+='<p><a target="_blank" rel="noopener noreferrer" href="'+escape(v.registry)+'">Проверить документ в реестре ↗</a></p>'
  return html
 }
 const key='mrak8.cart.v1',legacy='mrak8.walk.v1'
 let memory=[]
 function read(name){
  try{const a=JSON.parse(localStorage.getItem(name));return Array.isArray(a)?a:[]}catch{return []}
 }
 function normalize(codes){
  return [...new Set(codes)].map(code=>catalog.find(p=>p.code===code)).filter(Boolean).map(p=>({...p}))
 }
 function save(codes){
  memory=normalize(codes)
  try{
   localStorage.setItem(key,JSON.stringify(memory))
   localStorage.removeItem(legacy)
  }catch{}
  return memory
 }
 function load(){
  const old=read(legacy)
  const codes=read(key).filter(p=>p?.qty>0 && p?.size==='OS').map(p=>p.code).concat(old)
  memory=old.length?save(codes):normalize(codes)
  return memory
 }
 function clear(){
  save([])
  try{for(const k of [key,legacy,'mrak8:head-cm'])localStorage.removeItem(k);return true}catch{return false}
 }
 function info(code){
  const hat=catalog.find(p=>p.code===code)
  return '<p>'+(hat?'Вязаная шапка · '+hat.code+' · '+hat.color+'<br>Один размер (OS). Измерьте обхват головы над бровями и ушами. Сверьте посадку перед покупкой.':'Архивная модель. Продажи закрыты.')+'</p>'+
   facts(code)+
   '<p>Изображения и 3D-модель показывают форму изделия. Оттенок может зависеть от экрана.</p>'+
   '<div class="law-links"><button type="button" data-law="7">Паспорт изделия ↗</button> <button type="button" data-law="6">Задать вопрос ↗</button></div>'
 }
 window.M8Store={load,save,clear,info,key}
})()

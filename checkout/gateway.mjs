import {randomUUID,createHash} from 'node:crypto'

function requireValue(value){
 if(!value)throw new Error('Invalid request or provider response')
}
export function gateway(config,products,send=fetch){
 const {CDEK_ID,CDEK_SECRET,YOOKASSA_SHOP_ID,YOOKASSA_SECRET,ORIGIN}=config
 const payments=Boolean(YOOKASSA_SHOP_ID||YOOKASSA_SECRET)
 const receipts=config.TEST_RECEIPTS==='1'
 const vat=[Number(config.HAT_VAT_CODE),Number(config.SHIPPING_VAT_CODE)]
 if(receipts)requireValue(payments&&vat.every(n=>Number.isInteger(n)&&n>=1&&n<=12))
 const relay=config.CDEK_RELAY==='1'
 requireValue(relay || (CDEK_ID && CDEK_SECRET))
 if(payments)requireValue(/^\d+$/.test(YOOKASSA_SHOP_ID) && YOOKASSA_SECRET?.startsWith('test_'))
 requireValue(new URL(ORIGIN).origin===ORIGIN && (ORIGIN.startsWith('https://')||/^http:\/\/127\.0\.0\.1:\d+$/.test(ORIGIN)))
 const quotes=new Map()
 let token,renew=0
 const cdek='https://api.cdek.ru/v2/'
 async function json(url,init){
  const res=await send(url,{...init,signal:AbortSignal.timeout(12000),redirect:'error'})
  if(!res.ok)throw Error('Provider request failed: '+res.status)
  return res.json()
 }
 async function shipping(path,data){
  if(!token || Date.now()>renew){
   const auth=await json(cdek+'oauth/token',{method:'POST',body:new URLSearchParams({grant_type:'client_credentials',client_id:CDEK_ID,client_secret:CDEK_SECRET})})
   requireValue(auth.access_token && auth.expires_in>0)
   token=auth.access_token
   renew=Date.now()+1000*(auth.expires_in-60)
  }
  const result=await json(cdek+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)})
  requireValue(!result.errors?.length)
  return result
 }
 async function offices(code){
  requireValue(Number.isSafeInteger(code)&&code>0)
  const list=await shipping('deliverypoints?type=PVZ&city_code='+code+'&country_code=RU&is_handout=true')
  return list.filter(p=>p.location?.city_code===code && p.location.country_code==='RU' && p.type==='PVZ' && p.is_handout!==false)
   .map(p=>({code:p.code,name:p.location.address+' · '+p.code,hours:p.work_time}))
 }
 function remember({city,point,lines,room},{subtotal,fee,min,max}){
  requireValue(Number.isSafeInteger(subtotal)&&subtotal>0&&Number.isSafeInteger(fee)&&fee>0)
  const quote=randomUUID()
  const route=room==='walk'?'/mrak8/storage08/walk/':'/mrak8/checkout/'
  quotes.set(quote,{lines,point,city,route,fee,subtotal,expires:Date.now()+900000,amount:{value:((subtotal+fee)/100).toFixed(2),currency:'RUB'}})
  return {quote,subtotal,fee,min,max}
 }
 async function calculate({city,point,lines,room}){
  requireValue(Array.isArray(lines)&&lines.length>0&&lines.length<=4)
  const seen=new Set()
  let subtotal=0,count=0
  for(const {code,qty} of lines){
   const item=products.find(p=>p.code===code)
   requireValue(item && !item.is_sold_out && /^HAT\.00[1-4]$/.test(code) && !seen.has(code))
   requireValue(Number.isSafeInteger(qty)&&qty>0&&qty<=item.inventory.find(s=>s.size==='OS')?.quantity)
   seen.add(code);count+=qty;subtotal+=Math.round(Number(item.price)*100)*qty
  }
  requireValue(Number.isSafeInteger(subtotal)&&subtotal>0)
  requireValue((await offices(city)).some(p=>p.code===point))
  // Москва, склад → склад. One provisional parcel per hat.
  const tariff=await shipping('calculator/tariff',{
   type:1,tariff_code:136,from_location:{code:44},to_location:{code:city},
   packages:Array.from({length:count},()=>({length:25,width:20,height:6,weight:500}))
  })
  const fee=Math.round(Number(tariff.total_sum)*100),min=tariff.period_min,max=tariff.period_max
  requireValue(Number.isSafeInteger(fee)&&fee>0&&Number.isInteger(min)&&Number.isInteger(max)&&min>=0&&max>=min)
  return remember({city,point,lines,room},{subtotal,fee,min,max})
 }
 const payment=(path,init={})=>json('https://api.yookassa.ru/v3/payments'+path,{...init,headers:{
  Authorization:'Basic '+Buffer.from(YOOKASSA_SHOP_ID+':'+YOOKASSA_SECRET).toString('base64'),
  'Content-Type':'application/json',...init.headers
 }})
 return async function handle(action,input){
  for(const [key,q] of quotes)if(Date.now()>q.expires)quotes.delete(key)
  if(relay && ['cities','points','quote'].includes(action)){
   const origin='http://127.0.0.1:8098'
   const data=await json(origin+'/api/checkout/'+action,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(input)})
   return action==='quote'?remember(input,data):data
  }
  if(action==='cities'){
   const name=input.name?.trim()
   requireValue(name?.length>=2 && name.length<=70)
   const result=await shipping('location/cities?country_codes=RU&size=50&city='+encodeURIComponent(name))
   return result.filter(c=>c.country_code==='RU').map(c=>({name:[c.city,c.region].filter(Boolean).join(', '),code:c.code}))
  }
  if(action==='points')return offices(input.city)
  if(action==='quote')return calculate(input)
  requireValue(payments)
  const {quote}=input
  const q=quotes.get(quote)
  requireValue(q)
  if(action==='pay'){
   let receipt
   if(receipts){
    const email=input.email?.trim()
    requireValue(email && email.length<=254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))
    const digest=createHash('sha256').update(quote+email).digest('hex')
    requireValue(!q.contactDigest||q.contactDigest===digest)
    const row=(description,value,quantity,subject,vat_code)=>({
     description,amount:{value:(value/100).toFixed(2),currency:'RUB'},quantity:String(quantity),
     vat_code,payment_mode:'full_prepayment',payment_subject:subject,measure:'piece'
    })
    let sum=0
    const items=q.lines.map(({code,qty})=>{
     const product=products.find(p=>p.code===code)
     requireValue(product&&Number.isSafeInteger(qty)&&qty>0)
     const price=Math.round(Number(product.price)*100)
     sum+=price*qty
     return row(product.name||code,price,qty,'commodity',vat[0])
    })
    requireValue(sum===q.subtotal)
    items.push(row('Доставка СДЭК',q.fee,1,'service',vat[1]))
    receipt={customer:{email},items}
    q.contactDigest=digest
   }
   if(q.url)return {url:q.url}
   const result=await payment('',{method:'POST',headers:{'Idempotence-Key':quote},body:JSON.stringify({
    amount:q.amount,capture:true,receipt,description:'MRAK8 · Тестовая покупка с доставкой СДЭК',
    metadata:{quote},confirmation:{type:'redirect',return_url:ORIGIN+q.route+'?payment='+quote}
   })})
   requireValue(result.test===true && result.id && result.confirmation?.confirmation_url)
   const url=new URL(result.confirmation.confirmation_url)
   requireValue(url.protocol==='https:' && /(^|\.)(yookassa\.ru|yoomoney\.ru)$/.test(url.hostname))
   q.id=result.id;q.url=url.href;q.expires=Date.now()+86400000
   return {url:q.url}
  }
  requireValue(action==='status'&&q.id)
  const result=await payment('/'+encodeURIComponent(q.id))
  requireValue(result.test===true && result.id===q.id && result.metadata?.quote===quote &&
   result.amount?.currency==='RUB' && result.amount.value===q.amount.value)
  if(result.status==='succeeded')requireValue(result.paid===true)
  return {state:result.status,amount:q.amount.value,point:q.point,items:q.lines.map(({code,qty})=>({code,qty}))}
 }
}

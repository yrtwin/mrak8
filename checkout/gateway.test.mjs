import test from 'node:test'
import assert from 'node:assert/strict'
import {gateway} from './gateway.mjs'
const config={CDEK_ID:'id',CDEK_SECRET:'placeholder',YOOKASSA_SHOP_ID:'123',YOOKASSA_SECRET:'test_placeholder',ORIGIN:'http://127.0.0.1:8098'}
const products=[{code:'HAT.001',price:'1990.00',inventory:[{size:'OS',quantity:1}]}]
const input={city:137,point:'SPB1',lines:[{code:'HAT.001',qty:1,price:1}],fee:0}
test('isolated calculation, repeat redirect and settlement verification',async()=>{
 let creates=0,quote,paid='2480.00'
 const api=gateway(config,products,async(url,init)=>{
  const reply=body=>Response.json(body)
  if(url.endsWith('/oauth/token'))return reply({access_token:'token',expires_in:3600})
  if(url.includes('location/cities'))return reply([{city:'Санкт-Петербург',country_code:'RU',code:137}])
  if(url.includes('deliverypoints'))return reply([{code:'SPB1',location:{address:'Пример',city_code:137,country_code:'RU'},type:'PVZ'}])
  if(url.endsWith('calculator/tariff')){
   const body=JSON.parse(init.body)
   assert.deepEqual(body.packages,[{length:25,width:20,height:6,weight:500}])
   assert.equal(body.from_location.code,44)
   return reply({total_sum:490,period_min:2,period_max:4})
  }
  if(url.endsWith('/payments')){
   creates++
   const body=JSON.parse(init.body)
   assert.equal(body.amount.value,'2480.00')
   assert.equal(init.headers['Idempotence-Key'],quote)
   return reply({id:'pay1',test:true,confirmation:{confirmation_url:'https://yookassa.ru/test'}})
  }
  assert.ok(url.endsWith('/payments/pay1'))
  return reply({id:'pay1',test:true,metadata:{quote},status:'succeeded',paid:true,amount:{value:paid,currency:'RUB'}})
 })
 assert.equal((await api('cities',{name:'Санкт-Петербург'}))[0].code,137)
 const q=await api('quote',input)
 assert.equal(q.subtotal+q.fee,248000)
 quote=q.quote
 await api('pay',{quote});await api('pay',{quote})
 assert.equal(creates,1)
 assert.equal((await api('status',{quote})).state,'succeeded')
 paid='1.00'
 await assert.rejects(api('status',{quote}))
 await assert.rejects(api('quote',{...input,point:'UNKNOWN'}))
 await assert.rejects(api('quote',{...input,lines:[{code:'SIG.001',qty:1}]}))
 await assert.rejects(api('quote',{...input,lines:[{code:'HAT.001',qty:2}]}))
 await assert.rejects(api('pay',{quote:'unknown'}))
 assert.throws(()=>gateway({...config,YOOKASSA_SECRET:'live_placeholder'},products))
})

test('3D payment uses a server-side CDEK quote and returns to STORAGE 08',async()=>{
 const api=gateway({...config,CDEK_ID:'',CDEK_SECRET:'',CDEK_RELAY:'1'},products,async(url,init)=>{
  if(url==='http://127.0.0.1:8098/api/checkout/quote'){
   assert.equal(init.headers.Origin,'http://127.0.0.1:8098')
   return Response.json({fee:30500,subtotal:199000,min:1,max:2})
  }
  assert.equal(url,'https://api.yookassa.ru/v3/payments')
  const body=JSON.parse(init.body)
  assert.equal(body.confirmation.return_url,config.ORIGIN+'/mrak8/storage08/walk/?payment='+body.metadata.quote)
  assert.equal(body.amount.value,'2295.00')
  return Response.json({test:true,id:'test',confirmation:{confirmation_url:'https://yoomoney.ru/checkout/test'}})
 })
 const {quote}=await api('quote',{...input,room:'walk'})
 assert.equal((await api('pay',{quote})).url,'https://yoomoney.ru/checkout/test')
})

test('test receipt validates email, totals and separates shipping', async()=>{
 const options={...config,CDEK_RELAY:'1',TEST_RECEIPTS:'1',HAT_VAT_CODE:'1',SHIPPING_VAT_CODE:'11'}
 assert.throws(()=>gateway({...options,HAT_VAT_CODE:''},products))
 const api=gateway(options,products,async(url,init)=>{
  if(url.endsWith('/quote'))return Response.json({fee:30500,subtotal:199000,min:1,max:2})
  const {receipt,amount,metadata}=JSON.parse(init.body)
  assert.deepEqual(receipt.customer,{email:'buyer@example.com'})
  assert.deepEqual(receipt.items.map(i=>[i.amount.value,i.payment_subject,i.vat_code]),[['1990.00','commodity',1],['305.00','service',11]])
  assert.equal(receipt.items.reduce((s,i)=>s+Number(i.amount.value)*i.quantity,0),Number(amount.value))
  assert.ok(!JSON.stringify(metadata).includes('@'))
  return Response.json({test:true,id:'test',confirmation:{confirmation_url:'https://yoomoney.ru/checkout/test'}})
 })
 const {quote}=await api('quote',input)
 await assert.rejects(api('pay',{quote}))
 await assert.rejects(api('pay',{quote,email:'invalid@domain'}))
 await api('pay',{quote,email:'buyer@example.com'})
 await assert.rejects(api('pay',{quote,email:'other@example.com'}))
})

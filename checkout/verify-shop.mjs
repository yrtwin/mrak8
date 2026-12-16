export async function verifyShop(id, secret, send=fetch){
 if(!/^\d+$/.test(id||''))return 'shopId должен содержать только цифры.'
 if(!/^test_\S+$/.test(secret||''))return 'Нужен секретный ключ тестового магазина с началом test_ без пробелов.'
 try{
  const auth=Buffer.from(id+':'+secret).toString('base64')
  const response=await send('https://api.yookassa.ru/v3/me',{
   headers:{Authorization:'Basic '+auth,Accept:'application/json'},
   redirect:'error',signal:AbortSignal.timeout(15000)
  })
  if(!response.ok){
   const detail=({
    401:'Авторизация не прошла. Проверьте shopId и полный действующий ключ одного тестового магазина.',
    403:'Доступ запрещён. Проверьте права ключа и ограничения доступа в ЮKassa.',
    429:'Слишком много запросов. Подождите перед повторной попыткой.'
   })[response.status] || 'ЮKassa не подтвердила доступ. Проверьте журнал запросов магазина.'
   return 'HTTP '+response.status+'. '+detail
  }
  const account=await response.json()
  if(account.test!==true)return 'ЮKassa не подтвердила тестовый режим. Оплата отключена.'
  if(String(account.account_id)!==id)return 'Идентификатор ответа не совпал с shopId.'
  return null
 }catch{
  return 'Не удалось получить ответ API ЮKassa. Проверьте сеть и повторите попытку.'
 }
}

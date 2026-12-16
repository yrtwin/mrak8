import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {gateway} from './gateway.mjs'
import {verifyShop} from './verify-shop.mjs'

const root=fileURLToPath(new URL('../unpack/',import.meta.url))
const port=Number(process.env.PORT||8098)
const origin='http://127.0.0.1:'+port
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/products/index.json'),'utf8')).results
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.glb':'model/gltf-binary','.mp4':'video/mp4','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2'}
const keys=['CDEK_ID','CDEK_SECRET','YOOKASSA_SHOP_ID','YOOKASSA_SECRET']
const payments=Boolean(process.env.YOOKASSA_SHOP_ID || process.env.YOOKASSA_SECRET)
let api
if(keys.some(k=>process.env[k])){
 if(process.env.CDEK_RELAY!=='1'&&(!process.env.CDEK_ID||!process.env.CDEK_SECRET))throw Error('Для расчёта нужны оба параметра СДЭК.')
 if(payments){
  const error=await verifyShop(process.env.YOOKASSA_SHOP_ID,process.env.YOOKASSA_SECRET)
  if(error){console.error(error);process.exit(2)}
 }
 api=gateway({...process.env,ORIGIN:origin},catalog)
}
http.createServer(async(req,res)=>{
 function end(status,body=''){res.writeHead(status);res.end(body)}
 try{
  if(req.headers.host!==new URL(origin).host)return end(403)
  const {pathname}=new URL(req.url,origin)
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  if(pathname.startsWith('/api/checkout/')){
   if(!api||req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return end(403)
   let body=''
   for await (const chunk of req.setEncoding('utf8')){body+=chunk;if(body.length>4096)return end(413)}
   const data=await api(pathname.slice('/api/checkout/'.length),JSON.parse(body))
   res.setHeader('Content-Type','application/json')
   return end(200,JSON.stringify(data))
  }
  if(pathname==='/'){res.setHeader('Location','/mrak8/storage08/walk/');return end(302)}
  if(!pathname.startsWith('/mrak8/') || req.method!=='GET')return end(404)
  const name=decodeURIComponent(pathname.slice(7))+(pathname.endsWith('/')?'index.html':'')
  if(!/^[a-zA-Z0-9_./-]+$/.test(name)||name.includes('..'))return end(404)
  const file=path.resolve(root,name)
  if(!file.startsWith(root)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return end(404)
  const ext=path.extname(file)
  res.setHeader('Content-Type',types[ext]||'application/octet-stream')
  if(ext==='.html' && api){
   const receipts=process.env.TEST_RECEIPTS==='1'?'<meta name="mrak8-receipts" content="test">':''
   const html=fs.readFileSync(file,'utf8').replace('<meta charset',receipts+'<meta name="mrak8-gateway" content="'+(payments?'sandbox':'cdek')+'"><meta charset')
   return end(200,html)
  }
  fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 }catch{end(400)}
}).listen(port,'127.0.0.1',()=>console.log(origin+'/mrak8/storage08/walk/',api?(payments?'СДЭК + тестовый магазин ЮKassa':'СДЭК · имитация оплаты'):'Автономный просмотр'))

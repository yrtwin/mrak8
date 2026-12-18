// Private operator tool. Never include the database in the Pages artifact.
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'

export function ledger(file) {
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS stock(code TEXT PRIMARY KEY, free INTEGER NOT NULL CHECK(free>=0));
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, items TEXT NOT NULL, state TEXT NOT NULL, tracking TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP);`)
 const read=id=>db.prepare('SELECT * FROM orders WHERE id=?').get(id)
 function adjust(code,qty){
  if(!/^HAT\.00[1-4]$/.test(code)||!Number.isSafeInteger(qty)||!qty)throw Error('Проверьте артикул и количество')
  db.prepare('INSERT OR IGNORE INTO stock VALUES(?,0)').run(code)
  if(!db.prepare('UPDATE stock SET free=free+? WHERE code=? AND free+?>=0').run(qty,code,qty).changes)throw Error('Недостаточно товара '+code)
 }
 function run(cmd,...args){
  if(cmd==='list')return {stock:db.prepare('SELECT * FROM stock').all(),orders:db.prepare('SELECT * FROM orders ORDER BY rowid DESC').all()}
  db.exec('BEGIN IMMEDIATE')
  try{
   let [id,value]=args
   let result
   if(cmd==='stock' && args.length===2){
    adjust(id,Number(value))
    result=db.prepare('SELECT * FROM stock WHERE code=?').get(id)
   }else if(cmd==='reserve' && args.length){
    const items={}
    for(const line of args){
     if(!/^HAT\.00[1-4]=[1-9]\d*$/.test(line))throw Error('Формат HAT.001=1')
     const [code,n]=line.split('=')
     adjust(code,-Number(n))
     items[code]=(items[code]||0)+Number(n)
    }
    id=randomUUID()
    db.prepare("INSERT INTO orders(id,items,state) VALUES(?,?,'reserved')").run(id,JSON.stringify(items))
    result=read(id)
   }else{
    const row=read(id)
    if(!row||row.state!=='reserved'||!(cmd==='cancel'&&args.length===1||cmd==='ship'&&args.length===2&&/^[A-Za-z0-9-]{4,40}$/.test(value)))throw Error('Проверьте команду, резерв и трек-номер')
    if(cmd==='cancel')for(const [code,n] of Object.entries(JSON.parse(row.items)))adjust(code,n)
    db.prepare('UPDATE orders SET state=?, tracking=? WHERE id=?').run(cmd==='ship'?'shipped':'canceled',value||null,id)
    result=read(id)
   }
   db.exec('COMMIT')
   return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 return {run,close:()=>db.close()}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const db=ledger(new URL('orders.sqlite',import.meta.url))
 try{console.log(db.run(...process.argv.slice(2)))}catch(e){console.error(e.message);process.exitCode=1}finally{db.close()}
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {ledger} from './orders.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('atomic reserve, restart, cancellation and shipping',()=>{
 const file=join(mkdtempSync(join(tmpdir(),'mrak8-')),'db')
 let db=ledger(file)
 db.run('stock','HAT.001','1')
 assert.throws(()=>db.run('reserve','HAT.001=1','HAT.002=1'))
 const {id}=db.run('reserve','HAT.001=1')
 db.close()
 db=ledger(file)
 assert.throws(()=>db.run('reserve','HAT.001=1'))
 db.run('cancel',id)
 assert.throws(()=>db.run('cancel',id))
 const next=db.run('reserve','HAT.001=1')
 assert.equal(db.run('ship',next.id,'123456').tracking,'123456')
 assert.throws(()=>db.run('cancel',next.id))
 assert.equal(db.run('list').stock[0].free,0)
 db.close()
})

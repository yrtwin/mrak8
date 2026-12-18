import unittest
import uuid
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
from ledger import connect, reserve, simulate


def uid():
    return str(uuid.uuid4())


class Rehearsal(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = tmp.name + '/test.sqlite'
        self.db = connect(self.path)
        self.addCleanup(self.db.close)
        self.db.execute("INSERT INTO inventory VALUES('HAT.001',1)")
        self.db.commit()

    def test_race(self):
        def attempt(_):
            db = connect(self.path)
            try:
                reserve(db,uid(),['HAT.001'])
                return 1
            except ValueError as exc:
                self.assertEqual(str(exc),'out of stock')
                return 0
            finally:
                db.close()
        with ThreadPoolExecutor(15) as pool:
            self.assertEqual(sum(pool.map(attempt, range(15))),1)

    def test_expiry_cancel_and_rollback(self):
        for items in [['SIG.001'],['HAT.001','HAT.002'],['HAT.001']*2,[]]:
            with self.assertRaises(ValueError):
                reserve(self.db,uid(),items,0)
        a = reserve(self.db,uid(),['HAT.001'],0)
        b = reserve(self.db,uid(),['HAT.001'],600)
        with self.assertRaises(ValueError):
            simulate(self.db,uid(),a['id'],'paid',199000,601)
        simulate(self.db,uid(),b['id'],'cancel',0,602)
        self.assertEqual(self.db.execute('SELECT free FROM inventory').fetchone()[0],1)

    def test_payment(self):
        token = uid()
        a = reserve(self.db,token,['HAT.001'])
        self.assertEqual(a,reserve(self.db,token,['HAT.001']))
        with self.assertRaises(ValueError):
            simulate(self.db,uid(),a['id'],'paid',1)
        event = uid()
        for _ in range(2):
            simulate(self.db,event,a['id'],'paid',199000)
        simulate(self.db,uid(),a['id'],'refund',100000)
        with self.assertRaises(ValueError):
            simulate(self.db,uid(),a['id'],'refund',100000)
        simulate(self.db,uid(),a['id'],'refund',99000)
        self.assertEqual(self.db.execute('SELECT state FROM orders').fetchone()[0],'refunded')

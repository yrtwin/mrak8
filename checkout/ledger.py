"""Offline rehearsal only. No contacts, external requests or money."""
import json
import sqlite3
import time
import uuid

PRICES = {f'HAT.{i:03d}': 199000 for i in range(1, 5)}
VERSION = 'draft-2026-12-19-5'


def connect(path):
    db = sqlite3.connect(path, timeout=15)
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE IF NOT EXISTS inventory(sku TEXT PRIMARY KEY, free INTEGER CHECK(free>=0));
        CREATE TABLE IF NOT EXISTS orders(
          id TEXT PRIMARY KEY, token TEXT UNIQUE, basket TEXT, total INTEGER,
          terms TEXT, deadline INTEGER, state TEXT, refunded INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS events(
          event TEXT PRIMARY KEY, oid TEXT, kind TEXT, amount INTEGER);
    """)
    return db


def release(db, order, state):
    for sku in json.loads(order['basket']):
        db.execute('UPDATE inventory SET free=free+1 WHERE sku=?', (sku,))
    db.execute('UPDATE orders SET state=? WHERE id=?', (state, order['id']))


def reserve(db, token, items, now=None):
    now = int(time.time()) if now is None else now
    if not isinstance(items, list) or not items or not all(type(k) is str and k in PRICES for k in items):
        raise ValueError('bad basket')
    if len(set(items)) != len(items) or str(uuid.UUID(token)) != token:
        raise ValueError('bad request')
    basket = json.dumps({sku: PRICES[sku] for sku in sorted(items)})
    with db:
        db.execute('BEGIN IMMEDIATE')
        for row in db.execute("SELECT * FROM orders WHERE state='held' AND deadline<=?", (now,)).fetchall():
            release(db, row, 'expired')
        old = db.execute('SELECT * FROM orders WHERE token=?', (token,)).fetchone()
        if old:
            if old['basket'] != basket:
                raise ValueError('token conflict')
            return dict(old)
        for sku in items:
            if not db.execute('UPDATE inventory SET free=free-1 WHERE sku=? AND free>0', (sku,)).rowcount:
                raise ValueError('out of stock')
        oid = str(uuid.uuid4())
        db.execute("INSERT INTO orders VALUES(?,?,?,?,?,?,'held',0)",
                   (oid, token, basket, sum(PRICES[k] for k in items), VERSION, now+600))
        return dict(db.execute('SELECT * FROM orders WHERE id=?', (oid,)).fetchone())


def simulate(db, event, oid, kind, amount, now=None):
    """Trusted local test fixture only, never expose as a webhook."""
    now = int(time.time()) if now is None else now
    if type(amount) is not int or amount < 0 or str(uuid.UUID(event)) != event:
        raise ValueError('bad event')
    with db:
        db.execute('BEGIN IMMEDIATE')
        seen = db.execute('SELECT oid,kind,amount FROM events WHERE event=?', (event,)).fetchone()
        if seen:
            if tuple(seen) != (oid, kind, amount):
                raise ValueError('event conflict')
            return
        row = db.execute('SELECT * FROM orders WHERE id=?', (oid,)).fetchone()
        if not row:
            raise ValueError('unknown order')
        if kind == 'cancel' and row['state']=='held' and amount==0:
            release(db, row, 'cancelled')
        elif kind == 'paid' and row['state']=='held' and now<row['deadline'] and amount==row['total']:
            db.execute("UPDATE orders SET state='paid' WHERE id=?", (oid,))
        elif kind == 'refund' and row['state']=='paid' and 0<amount<=row['total']-row['refunded']:
            # Stock is restored separately, only after inspection and marking checks.
            total = amount + row['refunded']
            db.execute('UPDATE orders SET refunded=?,state=? WHERE id=?',
                       (total, 'refunded' if total==row['total'] else 'paid', oid))
        else:
            raise ValueError('reconcile event manually')
        db.execute('INSERT INTO events VALUES(?,?,?,?)', (event, oid, kind, amount))

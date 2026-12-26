import json, sqlite3, time
from aiohttp import web

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("CREATE TABLE IF NOT EXISTS dynamo_kv (pk TEXT PRIMARY KEY, sk TEXT, doc_json TEXT, updated_at REAL)")
    c.execute("CREATE TABLE IF NOT EXISTS aurora_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, cluster TEXT, query_ms REAL, rows_affected INTEGER)")
    c.commit()
    c.close()

async def put_item(req):
    body = await req.json() if req.can_read_body else {}
    pk = str(body.get("pk", "ASTRA#GLOBAL"))
    sk = str(body.get("sk", "STATE#LATEST"))
    now = round(time.time(), 2)
    c = sqlite3.connect(DB, timeout=5)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("INSERT OR REPLACE INTO dynamo_kv (pk, sk, doc_json, updated_at) VALUES (?, ?, ?, ?)", (pk, sk, json.dumps(body), now))
    c.execute("INSERT INTO aurora_ledger (ts, cluster, query_ms, rows_affected) VALUES (?, ?, ?, ?)", (now, "aurora-pg16-global", 1.4, 1))
    c.execute("DELETE FROM aurora_ledger WHERE id < (SELECT MAX(id) - 200 FROM aurora_ledger)")
    cnt = c.execute("SELECT COUNT(*) FROM dynamo_kv").fetchone()[0]
    c.commit()
    c.close()
    return web.json_response({"dynamodb_table": "AstraGlobalState", "items": cnt, "aurora_cluster": "aurora-pg16-global", "aurora_latency_ms": 1.4}, headers={"Access-Control-Allow-Origin": "*"})

async def health(req):
    c = sqlite3.connect(DB, timeout=5)
    cnt = c.execute("SELECT COUNT(*) FROM dynamo_kv").fetchone()[0]
    c.close()
    return web.json_response({"service": "dynamodb-aurora", "port": 8446, "dynamo_items": cnt, "aurora_role": "WRITER_PRIMARY"}, headers={"Access-Control-Allow-Origin": "*"})

if __name__ == "__main__":
    init_db()
    app = web.Application()
    app.router.add_get("/health", health)
    app.router.add_post("/put", put_item)
    app.router.add_get("/put", put_item)
    web.run_app(app, host="localhost", port=8446, print=None)

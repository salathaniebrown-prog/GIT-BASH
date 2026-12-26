import asyncio, json, sqlite3, time, urllib.request
from aiohttp import web, ClientSession, ClientTimeout

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
OWNER_EVM = "0x38435Eb469549166185b266c25c0391C650f0006"
USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
PRICE_USDC = 0.05

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("""CREATE TABLE IF NOT EXISTS partner_receipts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts REAL NOT NULL,
        platform TEXT NOT NULL,
        model_id TEXT NOT NULL,
        tx_hash TEXT UNIQUE NOT NULL,
        usdc_amount REAL NOT NULL,
        payout_wallet TEXT NOT NULL
    )""")
    c.commit()
    c.close()

def verify_base_tx(tx_hash):
    if not tx_hash.startswith("0x") or len(tx_hash) != 66:
        return False
    try:
        req = urllib.request.Request(
            "https://base.org",
            data=json.dumps({"jsonrpc": "2.0", "method": "eth_getTransactionReceipt", "params": [tx_hash], "id": 1}).encode(),
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=3.0) as r:
            rec = json.loads(r.read().decode()).get("result")
            return bool(rec and rec.get("status") == "0x1")
    except Exception:
        return False

async def list_models(req):
    now = int(time.time())
    return web.json_response({
        "object": "list",
        "domain": "alstrasalathaniecomcenter.com",
        "data": [
            {"id": "astra-z8-blackwell-quant", "object": "model", "created": now, "owned_by": "astra-sovereign-lab"},
            {"id": "astra-workflow-trainer", "object": "model", "created": now, "owned_by": "astra-sovereign-lab"}
        ]
    }, headers={"Access-Control-Allow-Origin": "*"})

async def chat_completions(req):
    tx_hash = req.headers.get("X-PAYMENT-TX", "").strip()
    platform = (req.headers.get("X-PARTNER-PLATFORM") or req.query.get("platform") or "DIRECT_X402").upper()[:32]
    if not tx_hash or not await asyncio.to_thread(verify_base_tx, tx_hash):
        return web.json_response({
            "error": "Payment Required",
            "protocol": "x402",
            "network": "base-mainnet",
            "chain_id": 8453,
            "asset": "USDC",
            "token_contract": USDC_BASE,
            "pay_to": OWNER_EVM,
            "amount_usdc": PRICE_USDC,
            "headers_accepted": ["X-PAYMENT-TX", "X-PARTNER-PLATFORM"]
        }, status=402, headers={"Access-Control-Allow-Origin": "*"})

    body = await req.json() if req.can_read_body else {}
    model_id = body.get("model", "astra-z8-blackwell-quant")
    infer_meta = {}
    async with ClientSession(timeout=ClientTimeout(total=2.0)) as s:
        try:
            async with s.get("http://localhost:8408/api/infer") as r:
                infer_meta = await r.json(content_type=None)
        except Exception:
            pass

    now = round(time.time(), 2)
    c = sqlite3.connect(DB, timeout=5)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute(
        "INSERT OR IGNORE INTO partner_receipts (ts, platform, model_id, tx_hash, usdc_amount, payout_wallet) VALUES (?, ?, ?, ?, ?, ?)",
        (now, platform, model_id, tx_hash, PRICE_USDC, OWNER_EVM)
    )
    c.execute(
        "INSERT INTO revenue_ledger (ts, source_type, units_processed, gross_usd, power_cost_usd, net_usd, payout_wallet) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (now, f"PARTNER_{platform}:{tx_hash[:12]}", 1.0, PRICE_USDC, 0.001, round(PRICE_USDC - 0.001, 4), OWNER_EVM)
    )
    c.commit()
    c.close()

    return web.json_response({
        "id": f"chatcmpl-{int(now)}",
        "object": "chat.completion",
        "created": int(now),
        "model": model_id,
        "choices": [{
            "index": 0,
            "message": {
                "role": "assistant",
                "content": json.dumps({"status": "SETTLED_BASE_USDC", "platform": platform, "cluster": "HP Z8 + 10x RTX 5060 Ti", "telemetry": infer_meta.get("gpu_cluster", {})})
            },
            "finish_reason": "stop"
        }],
        "x402_receipt": {"platform": platform, "settled_usdc": PRICE_USDC, "pay_to": OWNER_EVM, "tx_hash": tx_hash}
    }, headers={"Access-Control-Allow-Origin": "*"})

if __name__ == "__main__":
    init_db()
    app = web.Application()
    app.router.add_get("/v1/models", list_models)
    app.router.add_post("/v1/chat/completions", chat_completions)
    web.run_app(app, host="localhost", port=8420, print=None)

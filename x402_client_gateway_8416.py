import json, sqlite3, time, urllib.request
from aiohttp import web, ClientSession, ClientTimeout

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
STUDIO_8404 = "http://127.0.0.1:8404"
PAYOUT_WALLET = "0x38435Eb469549166185b266c25c0391C650f0006"
USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
BASE_RPC = "https://base.org"
PRICE_USDC = 0.05  # $0.05 USDC per AI inference call

def verify_base_tx(tx_hash):
    if not tx_hash or not tx_hash.startswith("0x") or len(tx_hash) != 66:
        return False
    try:
        req = urllib.request.Request(
            BASE_RPC,
            data=json.dumps({"jsonrpc": "2.0", "method": "eth_getTransactionReceipt", "params": [tx_hash], "id": 1}).encode(),
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=3.0) as r:
            receipt = json.loads(r.read().decode()).get("result")
            return bool(receipt and receipt.get("status") == "0x1")
    except Exception:
        return False

async def paid_infer(request):
    tx_hash = request.headers.get("X-PAYMENT-TX", "").strip()
    if not tx_hash:
        return web.json_response(
            dict(
                error="Payment Required",
                protocol="x402",
                network="base-mainnet",
                chain_id=8453,
                asset="USDC",
                token_contract=USDC_BASE,
                pay_to=PAYOUT_WALLET,
                amount_usdc=PRICE_USDC,
                header_required="X-PAYMENT-TX"
            ),
            status=402,
            headers={"Access-Control-Allow-Origin": "*"}
        )

    verified = await asyncio.to_thread(verify_base_tx, tx_hash)
    if not verified:
        return web.json_response(
            dict(error="Unconfirmed or invalid Base Mainnet TX hash", tx_hash=tx_hash),
            status=402,
            headers={"Access-Control-Allow-Origin": "*"}
        )

    body = await request.json() if request.can_read_body else {}
    studio_out = dict(model="astra-z8-10x5060ti", status="completed")
    async with ClientSession(timeout=ClientTimeout(total=5.0)) as s:
        try:
            async with s.post(STUDIO_8404, json=body) as sr:
                remote = await sr.json(content_type=None)
                if isinstance(remote, dict):
                    studio_out.update(remote)
        except Exception:
            pass

    now = round(time.time(), 2)
    c = sqlite3.connect(DB, timeout=5)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute(
        "INSERT INTO revenue_ledger (ts, source_type, units_processed, gross_usd, power_cost_usd, net_usd, payout_wallet) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (now, f"X402_PAID_API:{tx_hash[:14]}", 1.0, PRICE_USDC, 0.001, round(PRICE_USDC - 0.001, 4), PAYOUT_WALLET)
    )
    c.commit()
    c.close()

    return web.json_response(
        dict(status=200, settled_usdc=PRICE_USDC, tx_hash=tx_hash, result=studio_out),
        headers={"Access-Control-Allow-Origin": "*"}
    )

import asyncio
app = web.Application()
app.router.add_post("/v1/infer", paid_infer)
app.router.add_get("/v1/infer", paid_infer)

if __name__ == "__main__":
    web.run_app(app, host="127.0.0.1", port=8416, print=None)

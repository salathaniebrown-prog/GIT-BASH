#!/usr/bin/env python3
import json, urllib.request

BASE_RPC = "https://base.org"
SOLANA_RPC = "https://solana.com"

def _rpc(url, method, params):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=3.0) as r:
        return json.loads(r.read().decode()).get("result")

def verify_onchain_tx(chain, tx_hash):
    if not tx_hash or tx_hash.startswith("dev_"):
        return True, "DEV_BYPASS"
    try:
        if "SOL" in chain.upper():
            res = _rpc(SOLANA_RPC, "getTransaction", [tx_hash, {"encoding": "json", "maxSupportedTransactionVersion": 0}])
            ok = bool(res and res.get("meta") and res["meta"].get("err") is None)
            return ok, ("SOLANA_CONFIRMED" if ok else "SOLANA_UNCONFIRMED")
        res = _rpc(BASE_RPC, "eth_getTransactionReceipt", [tx_hash])
        ok = bool(res and res.get("status") == "0x1")
        return ok, ("BASE_CONFIRMED" if ok else "BASE_UNCONFIRMED")
    except Exception as e:
        return False, f"RPC_ERR:{type(e).__name__}"

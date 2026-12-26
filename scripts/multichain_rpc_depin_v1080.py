import json, sqlite3, time, hashlib, urllib.request
from pathlib import Path
DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
EVM_WALLET = "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"
SOL_WALLET = "BHyQz48vZemKNxUGjYDXE2B6nY2bg5vpeY6QEiX5DsBf"
def _db():
    c = sqlite3.connect(DB_PATH, timeout=30)
    c.execute("PRAGMA journal_mode=WAL;"); c.execute("PRAGMA busy_timeout=30000;")
    c.execute("CREATE TABLE IF NOT EXISTS multichain_rpc_snapshots_v1080 (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, chain TEXT, wallet TEXT, native_bal REAL, delta_credited REAL, block_or_slot TEXT, receipt_sha256 TEXT)")
    return c
def _rpc(url, method, params):
    req = urllib.request.Request(url, data=json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode(), headers={"Content-Type": "application/json", "User-Agent": "AstraDC/v1080"})
    return json.loads(urllib.request.urlopen(req, timeout=4).read().decode())
def poll_multichain_rpc(evm_addr=EVM_WALLET, sol_addr=SOL_WALLET):
    ts = round(time.time(), 2)
    chains = [
        ("BASE", "https://base.org", "ETH", evm_addr, 3200.0),
        ("ETHEREUM", "https://llamarpc.com", "ETH", evm_addr, 3200.0),
        ("SOLANA", "https://solana.com", "SOL", sol_addr, 185.0)
    ]
    results = []
    with _db() as c:
        for name, url, sym, addr, px in chains:
            bal = 0.0; slot = "OFFLINE"
            try:
                if sym == "ETH":
                    r_b = _rpc(url, "eth_getBalance", [addr, "latest"])
                    r_n = _rpc(url, "eth_blockNumber", [])
                    bal = round(int(r_b.get("result", "0x0"), 16) / 1e18, 6)
                    slot = str(int(r_n.get("result", "0x0"), 16))
                else:
                    r_b = _rpc(url, "getBalance", [addr])
                    bal = round(r_b.get("result", {}).get("value", 0) / 1e9, 6)
                    slot = str(r_b.get("result", {}).get("context", {}).get("slot", 0))
            except Exception as e:
                slot = f"RPC_WAIT:{type(e).__name__}"
            prev = c.execute("SELECT native_bal FROM multichain_rpc_snapshots_v1080 WHERE chain=? AND wallet=? ORDER BY id DESC LIMIT 1", (name, addr)).fetchone()
            delta = round(max(0.0, bal - prev[0]), 6) if (prev and not slot.startswith("RPC_WAIT")) else 0.0
            sha = hashlib.sha256(json.dumps({"ts": ts, "chain": name, "bal": bal, "slot": slot}, sort_keys=True).encode()).hexdigest()
            c.execute("INSERT INTO multichain_rpc_snapshots_v1080(ts,chain,wallet,native_bal,delta_credited,block_or_slot,receipt_sha256) VALUES(?,?,?,?,?,?,?)", (ts, name, addr, bal, delta, slot, sha))
            if delta > 0:
                c.execute("INSERT INTO noncustodial_payouts_v1079(ts,chain,token,amount,usd_est,wallet,tx_ref,receipt_sha256) VALUES(?,?,?,?,?,?,?,?)", (ts, name, sym, delta, round(delta * px, 2), addr, f"RPC-AUTO-{slot}", sha))
            results.append({"chain": name, "symbol": sym, "wallet": addr, "balance": bal, "delta_credited": delta, "height": slot})
    return {"version": "v1080", "ts": ts, "mode": "READ_ONLY_NONCUSTODIAL", "chains": results}
def generate_depin_manifest(provider="akash", node="NODE-01", gpu="h100", wallet=EVM_WALLET):
    p = provider.lower(); cn = node.upper()
    if p == "akash":
        manifest = f"---\nversion: \"2.0\"\nservices:\n  astra-worker:\n    image: ghcr.io/astra-alstra/depin-compute-node:v1080\n    env:\n      - NODE_CN={cn}\n      - PAYOUT_WALLET={wallet}\n      - REALM=ASTRA.ALSTRA.LOCAL\n    expose:\n      - port: 8366\n        as: 80\n        to:\n          - global: true\nprofiles:\n  compute:\n    astra-worker:\n      resources:\n        cpu:\n          units: 16\n        memory:\n          size: 64Gi\n        gpu:\n          units: 1\n          attributes:\n            vendor:\n              nvidia:\n                - model: {gpu}\n  placement:\n    dcloud:\n      pricing:\n        astra-worker:\n          denom: uakt\n          amount: 10000\ndeployment:\n  astra-worker:\n    dcloud:\n      profile: astra-worker\n      count: 1\n"
    elif p == "ionet":
        manifest = f"docker run -d --restart=always --gpus all --name astra-ionet-{cn.lower()} -e NODE_CN={cn} -e PAYOUT_WALLET={wallet} -e CLUSTER_REALM=ASTRA.ALSTRA.LOCAL ionet/worker-node:latest --gpu-tier {gpu}"
    else:
        manifest = f"docker run -d --restart=always --gpus all --name astra-render-{cn.lower()} -e NODE_CN={cn} -e ETH_PAYOUT_ADDRESS={wallet} -e ORCHESTRATOR_PORT=8366 rendernetwork/octane-worker:latest"
    return {"version": "v1080", "provider": p.upper(), "node": cn, "gpu": gpu.upper(), "payout_wallet": wallet, "manifest": manifest}

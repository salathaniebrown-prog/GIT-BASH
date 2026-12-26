import json, urllib.request
from pathlib import Path

BASE_DIR = Path("/data/data/com.termux/files/home/projects/GIT-BASH")
WATCHLIST = BASE_DIR / "wallet_watchlist.json"
WALLET = "0x38435Eb469549166185b266c25c0391C650f0006"
USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"

def load_watchlist():
    if WATCHLIST.exists():
        try:
            d = json.loads(WATCHLIST.read_text())
            d.setdefault("evm_wallets", [])
            d.setdefault("btc_wallets", [])
            d.setdefault("sol_wallets", [])
            return d
        except Exception:
            pass
    return {"evm_wallets": [{"address": WALLET, "label": "PRIMARY"}], "btc_wallets": [], "sol_wallets": []}

def rpc_call(url, payload):
    req = urllib.request.Request(
        url, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "User-Agent": "ASTRA/1.0"}
    )
    with urllib.request.urlopen(req, timeout=2.5) as r:
        return json.loads(r.read().decode()).get("result")

def read_btc_sats(addr):
    try:
        with urllib.request.urlopen(f"https://mempool.space{addr}", timeout=2.5) as r:
            d = json.loads(r.read().decode())
            cs, ms = d.get("chain_stats", {}), d.get("mempool_stats", {})
            return (cs.get("funded_txo_sum", 0) - cs.get("spent_txo_sum", 0)) + (ms.get("funded_txo_sum", 0) - ms.get("spent_txo_sum", 0))
    except Exception:
        return 0

def read_sol_lamports(addr):
    try:
        res = rpc_call("https://solana.com", {"jsonrpc": "2.0", "id": 1, "method": "getBalance", "params": [addr]})
        if isinstance(res, dict):
            return int(res.get("value", 0))
    except Exception:
        pass
    return 0

def read_treasury():
    wl = load_watchlist()
    evm_list = [w["address"] for w in wl["evm_wallets"] if w.get("address", "").startswith("0x")] or [WALLET]
    btc_list = [w["address"] for w in wl["btc_wallets"] if w.get("address") and "YourPublic" not in w["address"]]
    sol_list = [w["address"] for w in wl["sol_wallets"] if w.get("address")]

    b_eth, b_usdc, l1_eth, btc_sats, sol_lamps = 0.0, 0.0, 0.0, 0, 0
    for addr in evm_list:
        try:
            res = rpc_call("https://base.org", {"jsonrpc": "2.0", "method": "eth_getBalance", "params": [addr, "latest"], "id": 1}) or "0x0"
            b_eth += int(res, 16) / 1e18
        except Exception:
            pass
        try:
            data = "0x70a08231" + addr.lower().replace("0x", "").zfill(64)
            res = rpc_call("https://base.org", {"jsonrpc": "2.0", "method": "eth_call", "params": [{"to": USDC_BASE, "data": data}, "latest"], "id": 2}) or "0x0"
            b_usdc += int(res, 16) / 1e6
        except Exception:
            pass
        try:
            res = rpc_call("https://llamarpc.com", {"jsonrpc": "2.0", "method": "eth_getBalance", "params": [addr, "latest"], "id": 3}) or "0x0"
            l1_eth += int(res, 16) / 1e18
        except Exception:
            pass

    for b_addr in btc_list:
        btc_sats += read_btc_sats(b_addr)
    for s_addr in sol_list:
        sol_lamps += read_sol_lamports(s_addr)

    try:
        with urllib.request.urlopen("http://localhost:8374/health", timeout=1.0) as r:
            btc_sats += int(json.loads(r.read().decode()).get("total_sats", 0))
    except Exception:
        pass

    return dict(
        evm_count=len(evm_list), btc_count=len(btc_list), sol_count=len(sol_list),
        base_eth=round(b_eth, 6), base_usdc=round(b_usdc, 2),
        eth_l1=round(l1_eth, 6), btc_btc=round(btc_sats / 1e8, 8), sol_sol=round(sol_lamps / 1e9, 6)
    )

def read_asic_8385(rate_kwh=0.112):
    ths, kw = 819.4, 5.45
    try:
        with urllib.request.urlopen("http://localhost:8385/health", timeout=1.0) as r:
            d = json.loads(r.read().decode())
            ths = float(d.get("total_ths", d.get("hashrate_ths", ths)))
            kw = float(d.get("power_kw", kw))
    except Exception:
        pass
    gross = round(ths * 0.0020, 3)
    pwr = round(kw * rate_kwh, 3)
    return dict(fleet="S19 Hydro + Bitaxe", total_ths=round(ths, 2), power_kw=round(kw, 3), hourly_gross_usd=gross, hourly_power_usd=pwr, hourly_net_usd=round(gross - pwr, 3))

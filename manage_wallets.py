#!/data/data/com.termux/files/usr/bin/python3
import json, re, sys
from pathlib import Path
from asic_chain_reader import rpc_call, read_btc_sats, read_sol_lamports, USDC_BASE

WL = Path("/data/data/com.termux/files/home/projects/GIT-BASH/wallet_watchlist.json")
data = json.loads(WL.read_text()) if WL.exists() else {}
data.setdefault("evm_wallets", [])
data.setdefault("btc_wallets", [])
data.setdefault("sol_wallets", [])

cmd = sys.argv[1].lower() if len(sys.argv) > 1 else "list"
if cmd == "add" and len(sys.argv) > 2:
    addr = sys.argv[2].strip()
    label = sys.argv[3].strip() if len(sys.argv) > 3 else "WATCH_WALLET"
    if "YourPublic" in addr:
        print("SKIPPED PLACEHOLDER: Supply your real BitPay Bitcoin address.")
    elif re.fullmatch(r"0x[a-fA-F0-9]{40}", addr):
        if not any(w["address"].lower() == addr.lower() for w in data["evm_wallets"]):
            data["evm_wallets"].append({"address": addr, "label": label})
        WL.write_text(json.dumps(data, indent=2))
        print(f"ADDED EVM WALLET: {addr} ({label})")
    elif addr.startswith(("bc1", "1", "3")) and 26 <= len(addr) <= 64:
        if not any(w["address"] == addr for w in data["btc_wallets"]):
            data["btc_wallets"].append({"address": addr, "label": label})
        WL.write_text(json.dumps(data, indent=2))
        print(f"ADDED BTC WALLET: {addr} ({label})")
    elif re.fullmatch(r"[1-9A-HJ-NP-Za-km-z]{32,44}", addr):
        if not any(w["address"] == addr for w in data["sol_wallets"]):
            data["sol_wallets"].append({"address": addr, "label": label})
        WL.write_text(json.dumps(data, indent=2))
        print(f"ADDED SOLANA WALLET: {addr} ({label})")
    else:
        print("INVALID ADDRESS FORMAT.")
elif cmd == "balances":
    print("==================================================================")
    print(" ASTRA MULTI-CHAIN PER-WALLET BREAKDOWN (READ-ONLY)")
    print("==================================================================")
    for w in data["evm_wallets"]:
        a = w["address"]
        try:
            b_eth = int(rpc_call("https://base.org", {"jsonrpc": "2.0", "method": "eth_getBalance", "params": [a, "latest"], "id": 1}) or "0x0", 16) / 1e18
            cd = "0x70a08231" + a.lower().replace("0x", "").zfill(64)
            b_usdc = int(rpc_call("https://base.org", {"jsonrpc": "2.0", "method": "eth_call", "params": [{"to": USDC_BASE, "data": cd}, "latest"], "id": 2}) or "0x0", 16) / 1e6
            l1_eth = int(rpc_call("https://llamarpc.com", {"jsonrpc": "2.0", "method": "eth_getBalance", "params": [a, "latest"], "id": 3}) or "0x0", 16) / 1e18
        except Exception:
            b_eth, b_usdc, l1_eth = 0.0, 0.0, 0.0
        print(f" [EVM] {w['label']}: {a}")
        print(f"       Base: {b_usdc:.2f} USDC | {b_eth:.6f} ETH || L1: {l1_eth:.6f} ETH")
    for w in data["sol_wallets"]:
        a = w["address"]
        sol = read_sol_lamports(a) / 1e9
        print(f" [SOL] {w['label']}: {a} -> {sol:.6f} SOL")
    for w in data["btc_wallets"]:
        a = w["address"]
        btc = read_btc_sats(a) / 1e8
        print(f" [BTC] {w['label']}: {a} -> {btc:.8f} BTC")
    print("==================================================================")
else:
    print(json.dumps(data, indent=2))

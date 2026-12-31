#!/usr/bin/env python3
import json, os, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = os.path.expanduser("~/projects/GIT-BASH")
WATCH = os.path.join(BASE, "btc_watchlist.json")
DB = os.path.join(BASE, "astra_datalab.db")

state = {"version": "v772-btc-utxo-readonly", "port": 8374, "watched": 0, "total_sats": 0, "utxo_count": 0, "results": []}

def scan_btc():
    while True:
        try:
            addrs = json.load(open(WATCH)).get("addresses", [])
            out, sats, utxos = [], 0, 0
            for a in addrs:
                url = f"https://blockstream.info{a.strip()}/utxo"
                req = urllib.request.Request(url, headers={"User-Agent": "ASTRA-v772-ReadOnly"})
                with urllib.request.urlopen(req, timeout=4) as r:
                    items = json.loads(r.read().decode())
                bal = sum(int(x.get("value", 0)) for x in items)
                sats += bal
                utxos += len(items)
                out.append({"address": a, "sats": bal, "btc": round(bal / 1e8, 8), "utxos": len(items)})
            state.update({"watched": len(addrs), "total_sats": sats, "utxo_count": utxos, "results": out})
            c = sqlite3.connect(DB, timeout=20.0)
            c.execute("PRAGMA journal_mode=WAL;")
            c.execute("CREATE TABLE IF NOT EXISTS v772_btc_utxo (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, watched INT, total_sats INT, utxos INT)")
            c.execute("INSERT INTO v772_btc_utxo (ts, watched, total_sats, utxos) VALUES (?, ?, ?, ?)", (time.time(), len(addrs), sats, utxos))
            c.commit(); c.close()
        except Exception:
            pass
        time.sleep(30)

class H(BaseHTTPRequestHandler):
    def _send(self, obj):
        b = json.dumps(obj).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Content-Length", str(len(b)))
        self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if self.path.split("?")[0] == "/shell-catcher":
            import pathlib as _pldc
            body = (_pldc.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            out = _jdc.dumps(_scdc.get_dashboard_state()).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path.startswith('/api/v1163/nasa_compute'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            payload = json.dumps(get_nasa_compute_telemetry()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
        if self.path.startswith('/api/v1163/athena_audit'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            payload = json.dumps(get_athena_wal_audit(12)).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
            self._send(state)
    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        n = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(n).decode()) if n else {}
        addr = body.get("address", "").strip()
        if addr:
            cfg = json.load(open(WATCH))
            if addr not in cfg["addresses"]:
                cfg["addresses"].append(addr)
                json.dump(cfg, open(WATCH, "w"), indent=2)
        self._send(state)
    def log_message(self, *a): pass

if __name__ == "__main__":
    threading.Thread(target=scan_btc, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8374), H).serve_forever()

# v774 Read-Only ERC-20 Token Watch Scanner (Wired to erc20_watchlist.json)
def _v774_erc20_loop():
    erc_file = os.path.join(BASE, "erc20_watchlist.json")
    state["erc20_tokens"] = []
    while True:
        try:
            if os.path.exists(erc_file):
                cfg = json.load(open(erc_file))
                rpc = cfg.get("rpc", "https://base.org")
                w = cfg.get("wallet", "").lower().replace("0x", "").zfill(64)
                call_data = "0x70a08231" + w
                found = []
                for t in cfg.get("tokens", []):
                    payload = {"jsonrpc": "2.0", "id": 1, "method": "eth_call", "params": [{"to": t["contract"], "data": call_data}, "latest"]}
                    req = urllib.request.Request(rpc, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "User-Agent": "ASTRA-v774"})
                    with urllib.request.urlopen(req, timeout=3) as r:
                        raw_hex = json.loads(r.read().decode()).get("result", "0x0")
                    raw_val = int(raw_hex, 16) if raw_hex and raw_hex != "0x" else 0
                    bal = round(raw_val / (10 ** int(t.get("decimals", 6))), 6)
                    found.append({"symbol": t.get("symbol", "TOKEN"), "balance": bal})
                state["erc20_tokens"] = found
        except Exception:
            pass
        time.sleep(25)

threading.Thread(target=_v774_erc20_loop, daemon=True).start()

# v774 Read-Only ERC-20 Token Watch Scanner (Wired to erc20_watchlist.json)
def _v774_erc20_loop():
    erc_file = os.path.join(BASE, "erc20_watchlist.json")
    state["erc20_tokens"] = []
    while True:
        try:
            if os.path.exists(erc_file):
                cfg = json.load(open(erc_file))
                rpc = cfg.get("rpc", "https://base.org")
                w = cfg.get("wallet", "").lower().replace("0x", "").zfill(64)
                call_data = "0x70a08231" + w
                found = []
                for t in cfg.get("tokens", []):
                    payload = {"jsonrpc": "2.0", "id": 1, "method": "eth_call", "params": [{"to": t["contract"], "data": call_data}, "latest"]}
                    req = urllib.request.Request(rpc, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "User-Agent": "ASTRA-v774"})
                    with urllib.request.urlopen(req, timeout=3) as r:
                        raw_hex = json.loads(r.read().decode()).get("result", "0x0")
                    raw_val = int(raw_hex, 16) if raw_hex and raw_hex != "0x" else 0
                    bal = round(raw_val / (10 ** int(t.get("decimals", 6))), 6)
                    found.append({"symbol": t.get("symbol", "TOKEN"), "balance": bal})
                state["erc20_tokens"] = found
        except Exception:
            pass
        time.sleep(25)

threading.Thread(target=_v774_erc20_loop, daemon=True).start()

# v776 Multi-Wallet (W1-W5) ERC-20 Read-Only Aggregator
def _v776_multi_erc20_loop():
    erc_file = os.path.join(BASE, "erc20_watchlist.json")
    while True:
        try:
            if os.path.exists(erc_file):
                cfg = json.load(open(erc_file))
                rpc = cfg.get("rpc", "https://base.org")
                wlist = cfg.get("wallets") or ([cfg["wallet"]] if cfg.get("wallet") else [])
                totals = {t["symbol"]: 0.0 for t in cfg.get("tokens", [])}
                for addr in wlist:
                    padded = addr.lower().replace("0x", "").zfill(64)
                    for t in cfg.get("tokens", []):
                        payload = {"jsonrpc": "2.0", "id": 1, "method": "eth_call", "params": [{"to": t["contract"], "data": "0x70a08231" + padded}, "latest"]}
                        req = urllib.request.Request(rpc, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "User-Agent": "ASTRA-v776"})
                        with urllib.request.urlopen(req, timeout=3) as r:
                            raw_hex = json.loads(r.read().decode()).get("result", "0x0")
                        raw_val = int(raw_hex, 16) if raw_hex and raw_hex != "0x" else 0
                        totals[t["symbol"]] += raw_val / (10 ** int(t.get("decimals", 6)))
                state["erc20_tokens"] = [{"symbol": k, "balance": round(v, 6), "wallets": len(wlist)} for k, v in totals.items()]
        except Exception:
            pass
        time.sleep(30)

threading.Thread(target=_v776_multi_erc20_loop, daemon=True).start()

# v776 Multi-Wallet (W1-W5) ERC-20 Read-Only Aggregator
def _v776_multi_erc20_loop():
    erc_file = os.path.join(BASE, "erc20_watchlist.json")
    while True:
        try:
            if os.path.exists(erc_file):
                cfg = json.load(open(erc_file))
                rpc = cfg.get("rpc", "https://base.org")
                wlist = cfg.get("wallets") or ([cfg["wallet"]] if cfg.get("wallet") else [])
                totals = {t["symbol"]: 0.0 for t in cfg.get("tokens", [])}
                for addr in wlist:
                    padded = addr.lower().replace("0x", "").zfill(64)
                    for t in cfg.get("tokens", []):
                        payload = {"jsonrpc": "2.0", "id": 1, "method": "eth_call", "params": [{"to": t["contract"], "data": "0x70a08231" + padded}, "latest"]}
                        req = urllib.request.Request(rpc, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "User-Agent": "ASTRA-v776"})
                        with urllib.request.urlopen(req, timeout=3) as r:
                            raw_hex = json.loads(r.read().decode()).get("result", "0x0")
                        raw_val = int(raw_hex, 16) if raw_hex and raw_hex != "0x" else 0
                        totals[t["symbol"]] += raw_val / (10 ** int(t.get("decimals", 6)))
                state["erc20_tokens"] = [{"symbol": k, "balance": round(v, 6), "wallets": len(wlist)} for k, v in totals.items()]
        except Exception:
            pass
        time.sleep(30)

threading.Thread(target=_v776_multi_erc20_loop, daemon=True).start()

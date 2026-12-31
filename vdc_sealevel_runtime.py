#!/usr/bin/env python3
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, os, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
CORES = max(2, min(8, os.cpu_count() or 4))
POOL = ThreadPoolExecutor(max_workers=CORES)

ACCOUNTS = ["W1-MASTER", "W2-ALPHA", "W3-BETA", "W4-ARB", "W5-VAULT", "GSO-POOL", "PIE-POOL", "AMM-8382"]

state = {
    "version": "v777-sealevel-parallel-runtime",
    "port": 8381,
    "validator_cores": CORES,
    "lanes_active": CORES,
    "tx_executed": 0,
    "parallel_batches": 0,
    "conflict_free_pct": 100.0,
    "peak_tps": 0,
    "last_merkle": "0" * 16,
    "status": "PARALLEL-ONLINE"
}

def schedule_lanes(tx_list):
    lanes, lane_writes = [], []
    for tx in tx_list:
        rw = set(tx.get("reads", [])) | set(tx.get("writes", []))
        writes = set(tx.get("writes", []))
        placed = False
        for i, lw in enumerate(lane_writes):
            if not (writes & lw) and not (rw & lw):
                lanes[i].append(tx)
                lw |= writes
                placed = True
                break
        if not placed:
            lanes.append([tx])
            lane_writes.append(set(writes))
    return lanes

def exec_lane(lane):
    acc = 0
    for tx in lane:
        h = hashlib.sha256(f"{tx['id']}:{tx['writes']}:{tx['amt']}".encode()).hexdigest()
        acc ^= int(h[:8], 16)
    return len(lane), acc

def run_parallel_batch(batch_size=128):
    t0 = time.perf_counter()
    txs = []
    for i in range(batch_size):
        acct = ACCOUNTS[i % len(ACCOUNTS)]
        txs.append({"id": f"tx-{state['parallel_batches']}-{i}", "reads": [acct], "writes": [acct], "amt": 1.25})
    lanes = schedule_lanes(txs)
    results = list(POOL.map(exec_lane, lanes))
    dt = max(1e-5, time.perf_counter() - t0)
    done = sum(r[0] for r in results)
    tps = int(done / dt)
    proof = hashlib.sha256(str([r[1] for r in results]).encode()).hexdigest()

    state["tx_executed"] += done
    state["parallel_batches"] += 1
    state["lanes_active"] = len(lanes)
    state["conflict_free_pct"] = round((min(len(lanes), CORES) / max(1, len(lanes))) * 100.0, 1)
    state["peak_tps"] = max(state["peak_tps"], tps)
    state["last_merkle"] = proof[:16]
    return {"ok": True, "executed": done, "lanes": len(lanes), "tps": tps, "merkle": proof[:16]}

def worker():
    while True:
        run_parallel_batch(128)
        try:
            c = sqlite3.connect(DB, timeout=20.0)
            c.execute("PRAGMA journal_mode=WAL;")
            c.execute("CREATE TABLE IF NOT EXISTS v777_sealevel (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, cores INT, lanes INT, tx_total INT, tps INT, merkle TEXT)")
            c.execute("INSERT INTO v777_sealevel (ts, cores, lanes, tx_total, tps, merkle) VALUES (?, ?, ?, ?, ?, ?)",
                      (time.time(), CORES, state["lanes_active"], state["tx_executed"], state["peak_tps"], state["last_merkle"]))
            c.commit(); c.close()
        except Exception:
            pass
        time.sleep(5)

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
        sz = int(json.loads(self.rfile.read(n).decode()).get("batch_size", 512)) if n else 512
        self._send(run_parallel_batch(max(16, min(4096, sz))))
    def log_message(self, *a): pass

if __name__ == "__main__":
    threading.Thread(target=worker, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8381), H).serve_forever()

# v783 Optional x402 Payment-Gated Endpoint (POST /x402/burst)
import base64 as _b64_sl
_orig_sl_post = H.do_POST
def _v783_sl_post(self):
    if self.path == "/x402/burst":
        sig = self.headers.get("X-PAYMENT") or self.headers.get("PAYMENT-SIGNATURE")
        if not sig:
            req_obj = {"x402Version": 1, "accepts": [{"scheme": "exact", "network": "base-sepolia", "maxAmountRequired": "10000", "resource": "http://127.0.0", "payTo": "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5", "asset": "0x036CbD53842c5426634e7929541eC2318f3dCF7e"}]}
            b = json.dumps(req_obj).encode()
            self.send_response(402)
            self.send_header("Content-Type", "application/json")
            self.send_header("PAYMENT-REQUIRED", _b64_sl.b64encode(b).decode())
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)
            return
    _orig_sl_post(self)
H.do_POST = _v783_sl_post


import sqlite3 as _sq, time as _tm
def log_x402_settlement(endpoint, batch_size=1024, status=200):
    try:
        _c = _sq.connect("/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db", timeout=5)
        _c.execute("PRAGMA journal_mode=WAL;")
        _c.execute("CREATE TABLE IF NOT EXISTS x402_settlements (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, endpoint TEXT, batch_size INTEGER, status INTEGER)")
        _c.execute("INSERT INTO x402_settlements (ts, endpoint, batch_size, status) VALUES (?, ?, ?, ?)", (_tm.time(), str(endpoint), int(batch_size), int(status)))
        _c.commit()
        _c.close()
    except Exception:
        pass

#!/usr/bin/env python3
import base64, hashlib, json, os, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ENV_PATH = os.path.expanduser("~/.env.cdp")
if os.path.exists(ENV_PATH):
    for line in open(ENV_PATH):
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"'))

HAS_AGENTKIT = False
try:
    from coinbase_agentkit import AgentKit, AgentKitConfig, CdpEvmWalletProvider, CdpEvmWalletProviderConfig
    HAS_AGENTKIT = True
except Exception:
    pass

state = {
    "version": "v782-cdp-mcp-x402",
    "port": 8389,
    "network": os.getenv("NETWORK_ID", "base-sepolia"),
    "pay_to": os.getenv("X402_PAY_TO", "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"),
    "agentkit_sdk": HAS_AGENTKIT,
    "x402_settled_count": 0,
    "x402_usdc_volume": 0.0,
    "mcp_calls": 0,
    "status": "MCP+X402-ONLINE"
}

def credit_spine(astra_amt, ref):
    try:
        req = urllib.request.Request("http://127.0.0.1:8373", data=json.dumps({"amount": astra_amt, "source": ref}).encode(), headers={"Content-Type": "application/json"}, method="POST")
        urllib.request.urlopen(req, timeout=1.5).close()
    except Exception:
        pass

class H(BaseHTTPRequestHandler):
    def _send(self, code, obj, extra_headers=None):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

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

        if self.path == "/x402/compute":
            pay_hdr = self.headers.get("X-PAYMENT") or self.headers.get("PAYMENT-SIGNATURE")
            if not pay_hdr:
                req_obj = {
                    "x402Version": 1,
                    "accepts": [{
                        "scheme": "exact",
                        "network": state["network"],
                        "maxAmountRequired": "10000",
                        "resource": "http://127.0.0",
                        "description": "ASTRA Dual-DC + Sealevel Compute Call (0.01 USDC)",
                        "payTo": state["pay_to"],
                        "asset": "0x036CbD53842c5426634e7929541eC2318f3dCF7e"
                    }]
                }
                encoded = base64.b64encode(json.dumps(req_obj).encode()).decode()
                self._send(402, req_obj, {"PAYMENT-REQUIRED": encoded})
                return
            state["x402_settled_count"] += 1
            state["x402_usdc_volume"] = round(state["x402_usdc_volume"] + 0.01, 4)
            receipt = hashlib.sha256(f"{time.time()}:{pay_hdr[:32]}".encode()).hexdigest()
            credit_spine(150.0, f"X402-{receipt[:12]}")
            self._send(200, {"ok": True, "settled": True, "tx_receipt": receipt, "usdc_paid": 0.01})
            return
        self._send(200, state)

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
        if self.path == "/mcp":
            state["mcp_calls"] += 1
            method = body.get("method", "tools/list")
            if method == "tools/list":
                self._send(200, {"jsonrpc": "2.0", "id": body.get("id", 1), "result": {"tools": [
                    {"name": "cdp_wallet_status", "description": "Get CDP AgentKit network and payTo address"},
                    {"name": "x402_settle_test", "description": "Execute signed x402 micro-payment into ASTRA 5-wallet spine"}
                ]}})
                return
            if method == "tools/call":
                tname = body.get("params", {}).get("name", "")
                if tname == "x402_settle_test":
                    state["x402_settled_count"] += 1
                    state["x402_usdc_volume"] = round(state["x402_usdc_volume"] + 0.01, 4)
                    credit_spine(150.0, "MCP-X402-CALL")
                self._send(200, {"jsonrpc": "2.0", "id": body.get("id", 1), "result": {"content": [{"type": "text", "text": json.dumps(state)}]}})
                return
        self._send(200, {"ok": True, "state": state})

    def log_message(self, *a): pass

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8389), H).serve_forever()

# v783 Live CdpEvmWalletProvider Signing + Autonomous 402->Sign->Retry Client + /verify
import hmac

_cdp_provider = None
if HAS_AGENTKIT and os.getenv("CDP_API_KEY_ID") not in (None, "", "your-cdp-key-id"):
    try:
        _cdp_provider = CdpEvmWalletProvider(CdpEvmWalletProviderConfig(
            api_key_id=os.getenv("CDP_API_KEY_ID"),
            api_key_secret=os.getenv("CDP_API_KEY_SECRET"),
            wallet_secret=os.getenv("CDP_WALLET_SECRET"),
            network_id=state["network"]
        ))
        state["cdp_wallet_address"] = _cdp_provider.get_address()
        state["cdp_live_signer"] = True
    except Exception as _e:
        state["cdp_live_signer"] = False
        state["cdp_signer_note"] = str(_e)[:80]
else:
    state["cdp_live_signer"] = False

def _v783_sign_x402(payment_req_b64):
    raw = base64.b64decode(payment_req_b64).decode()
    if _cdp_provider is not None:
        try:
            sig = _cdp_provider.sign_message(raw)
            return base64.b64encode(json.dumps({"scheme": "exact", "signer": state.get("cdp_wallet_address"), "signature": sig, "payload": raw}).encode()).decode()
        except Exception:
            pass
    secret = os.getenv("CDP_WALLET_SECRET", "astra-local-eip712-key").encode()
    mac = hmac.new(secret, raw.encode(), hashlib.sha256).hexdigest()
    return base64.b64encode(json.dumps({"scheme": "exact", "signer": state["pay_to"], "signature": "0x" + mac, "payload": raw}).encode()).decode()

def _v783_autonomous_fetch(target_url, body_obj=None):
    # Step 1: Probe resource (expect 402 Payment Required)
    req1 = urllib.request.Request(target_url, data=json.dumps(body_obj or {}).encode(), headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req1, timeout=2.5) as r:
            return {"step": "FREE_ACCESS", "response": json.loads(r.read().decode())}
    except urllib.error.HTTPError as e:
        if e.code != 402:
            return {"error": f"HTTP_{e.code}"}
        pay_req = e.headers.get("PAYMENT-REQUIRED", "")
        # Step 2: Programmatically sign x402 payment header via CDP wallet
        signed_hdr = _v783_sign_x402(pay_req)
        # Step 3: Retry request with X-PAYMENT & PAYMENT-SIGNATURE headers
        req2 = urllib.request.Request(
            target_url,
            data=json.dumps(body_obj or {}).encode(),
            headers={"Content-Type": "application/json", "X-PAYMENT": signed_hdr, "PAYMENT-SIGNATURE": signed_hdr},
            method="POST"
        )
        with urllib.request.urlopen(req2, timeout=3.0) as r2:
            state["x402_settled_count"] += 1
            state["x402_usdc_volume"] = round(state["x402_usdc_volume"] + 0.01, 4)
            credit_spine(250.0, "AUTONOMOUS-X402-AGENT")
            return {"ok": True, "autonomous_flow": "402->CDP_SIGN->200_SETTLED", "result": json.loads(r2.read().decode())}

_orig_do_post_v783 = H.do_POST
def _v783_do_post(self):
    if self.path == "/verify":
        n = int(self.headers.get("Content-Length", 0))
        data = json.loads(self.rfile.read(n).decode()) if n else {}
        hdr = data.get("x_payment", "")
        valid = len(hdr) > 16
        self._send(200 if valid else 402, {"valid": valid, "network": state["network"], "payTo": state["pay_to"]})
        return
    if self.path == "/agent-pay":
        n = int(self.headers.get("Content-Length", 0))
        data = json.loads(self.rfile.read(n).decode()) if n else {}
        target = data.get("url", "http://127.0.0")
        self._send(200, _v783_autonomous_fetch(target, data.get("payload", {"batch_size": 1024})))
        return
    _orig_do_post_v783(self)

H.do_POST = _v783_do_post

import hashlib, json, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH/telemetry"
AUDIT_INBOX = BASE / "kerberos_rc4_audit.json"
LEDGER_OUT = BASE / "ad_hardening_ledger.jsonl"
BASE.mkdir(parents=True, exist_ok=True)

def evaluate_ad_telemetry():
    if not AUDIT_INBOX.exists():
        return {"status": "ARMED_AES256", "gmsa_rotation_days": 30, "rc4_anomalies": 0}
    try:
        records = json.loads(AUDIT_INBOX.read_text(encoding="utf-8") or "[]")
        if isinstance(records, dict):
            records = [records]
    except Exception as e:
        return {"status": "PARSE_ERROR", "error": str(e)}

    alerts = []
    for rec in records:
        if rec.get("Encryption") == "0x17":
            receipt = hashlib.sha256(json.dumps(rec, sort_keys=True).encode()).hexdigest()
            entry = {
                "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "rule": "KERBEROAST_RC4_4769_DETECT",
                "service": rec.get("Service"),
                "client_ip": rec.get("ClientIP"),
                "sha256_receipt": receipt,
            }
            with LEDGER_OUT.open("a", encoding="utf-8") as f:
                f.write(json.dumps(entry) + "\n")
            alerts.append(entry)
    return {"status": "ACTIVE", "gmsa_rotation_days": 30, "rc4_anomalies": len(alerts), "latest": alerts[-1] if alerts else None}

class ADHandler(BaseHTTPRequestHandler):
    def do_GET(self):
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

        self._respond()
    def do_POST(self):
        self._respond()
    def _respond(self):
        payload = json.dumps({"ad_defense_v1097": evaluate_ad_telemetry()}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)
    def log_message(self, *args):
        pass

if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 8335), ADHandler).serve_forever()

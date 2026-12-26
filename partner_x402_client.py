#!/data/data/com.termux/files/usr/bin/python3
import json, sys, urllib.error, urllib.request

URL = "http://localhost:8416/v1/infer"
TX_HASH = sys.argv[1] if len(sys.argv) > 1 else ""
PROMPT = sys.argv[2] if len(sys.argv) > 2 else "Analyze Base L2 liquidity & compute load"

headers = {"Content-Type": "application/json"}
if TX_HASH:
    headers["X-PAYMENT-TX"] = TX_HASH

req = urllib.request.Request(URL, data=json.dumps({"prompt": PROMPT}).encode(), headers=headers)
try:
    with urllib.request.urlopen(req, timeout=5) as r:
        print(json.dumps(json.loads(r.read().decode()), indent=2))
except urllib.error.HTTPError as e:
    print(f"HTTP {e.code} PAYMENT TERMS:")
    print(json.dumps(json.loads(e.read().decode()), indent=2))

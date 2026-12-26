#!/usr/bin/env bash
set -euo pipefail

ALSTRA="$HOME/alstra-workspace"

# 1. Restore clean empty __init__.py markers inside jeti_virtual_env
find "$ALSTRA/.jeti_virtual_env" -name "__init__.py" -exec truncate -s 0 {} + 2>/dev/null || true

# 2. Rebuild full working code for the 4 Alstra core modules across their mirrored paths
python3 - << 'PY'
import os

base = os.path.expanduser("~/alstra-workspace")

modules = {
    "telemetry_stream.py": '''import json, time, socket

def stream_snapshot(ports=(8080, 8088, 8090, 8310, 8321, 8322, 8325, 8330, 8335, 8340, 8350, 8355, 8372, 8472, 8501)):
    status = {}
    for p in ports:
        s = socket.socket()
        s.settimeout(0.25)
        status[str(p)] = "UP" if s.connect_ex(("127.0.0.1", p)) == 0 else "DOWN"
        s.close()
    return {"ts": time.time(), "node": "GREENSBORO-NODE-01", "ports": status}

if __name__ == "__main__":
    print(json.dumps(stream_snapshot(), indent=2))
''',
    "telemetry_reporter.py": '''import json, time
from telemetry_stream import stream_snapshot

def build_report():
    snap = stream_snapshot()
    up = sum(1 for v in snap["ports"].values() if v == "UP")
    return {"timestamp": time.strftime("%Y-%m-%d %H:%M:%S"), "online": up, "total": len(snap["ports"]), "ports": snap["ports"]}

if __name__ == "__main__":
    print(json.dumps(build_report(), indent=2))
''',
    "astra_banking_core.py": '''import sqlite3, os, json, time

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_vdc_unified.db")

def ledger_summary():
    if not os.path.exists(DB_PATH):
        return {"status": "standby", "settlements": 0, "active_wallets": 0}
    c = sqlite3.connect(DB_PATH)
    s_cnt = c.execute("SELECT COUNT(*) FROM x402_settlements").fetchone()[0]
    w_cnt = c.execute("SELECT COUNT(*) FROM active_wallets").fetchone()[0]
    c.close()
    return {"status": "online", "ts": time.time(), "x402_settlements": s_cnt, "active_wallets": w_cnt}

if __name__ == "__main__":
    print(json.dumps(ledger_summary(), indent=2))
''',
    "astra_skill_synthesizer.py": '''import os, glob, json

def list_skills():
    root = os.path.expanduser("~/projects/GIT-BASH/mcp-servers")
    plugins = sorted(os.path.basename(p) for p in glob.glob(os.path.join(root, "plugins_v623", "*.py")))
    return {"status": "online", "plugin_count": len(plugins), "plugins": plugins}

if __name__ == "__main__":
    print(json.dumps(list_skills(), indent=2))
'''
}

for dirpath, _, filenames in os.walk(base):
    if ".jeti_virtual_env" in dirpath:
        continue
    for fn in filenames:
        if fn in modules:
            fp = os.path.join(dirpath, fn)
            with open(fp, "w", encoding="utf-8") as f:
                f.write(modules[fn])
            print(f"REBUILT FULL MODULE: {fp}")
PY

# 3. Verify live ports & test rebuilt banking + telemetry modules
python3 "$ALSTRA/telemetry_stream.py"
python3 "$ALSTRA/astra_banking_core.py"

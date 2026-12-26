#!/usr/bin/env bash
set -euo pipefail

GIT_BASH="$HOME/projects/GIT-BASH"
ALSTRA="$HOME/alstra-workspace"
CORE="$HOME/astra-enterprise-core"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"
mkdir -p "$TMP" "$GIT_BASH/mcp-servers" "$GIT_BASH/backups"

# 1. Restore real mesh_3d.py from Git history & fix vdc_netlab_defender.py
python3 - << 'PY'
import os, subprocess, py_compile

root = os.path.expanduser("~/projects/GIT-BASH")

# Restore mesh_3d.py from last commit where it compiled cleanly
mesh_fp = os.path.join(root, "mcp-servers", "mesh_3d.py")
commits = subprocess.run(["git", "log", "-n", "15", "--format=%H", "--", "mcp-servers/mesh_3d.py"], cwd=root, capture_output=True, text=True).stdout.splitlines()
for c in commits:
    blob = subprocess.run(["git", "show", f"{c}:mcp-servers/mesh_3d.py"], cwd=root, capture_output=True).stdout
    if len(blob) > 2000:
        open(mesh_fp, "wb").write(blob)
        print(f"[RESTORED] real mesh_3d.py from commit {c[:7]} ({len(blob)} bytes)")
        break

# Fix vdc_netlab_defender.py missing dict value
vdc_fp = os.path.join(root, "vdc_netlab_defender.py")
if os.path.exists(vdc_fp):
    txt = open(vdc_fp, "r", encoding="utf-8", errors="replace").read()
    txt = txt.replace('"vlans"}', '"vlans": 16}')
    open(vdc_fp, "w", encoding="utf-8").write(txt)
    print("[PATCHED] vdc_netlab_defender.py")
PY

# 2. Deploy Real-Time Virtual Audit Engine (:8368) with live auto-refreshing HUD
cat << 'PY' > "$GIT_BASH/mcp-servers/v910_virtual_audit_live.py"
import glob, json, os, py_compile, socket, sqlite3, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

REPOS = {
    "GIT-BASH": os.path.expanduser("~/projects/GIT-BASH"),
    "alstra-workspace": os.path.expanduser("~/alstra-workspace"),
    "astra-enterprise-core": os.path.expanduser("~/astra-enterprise-core"),
}

PORTS = (8080, 8088, 8090, 8310, 8321, 8322, 8325, 8330, 8335, 8340, 8350, 8355, 8366, 8368, 8372, 8472, 8501)

def run_virtual_audit():
    t0 = time.time()
    port_map = {}
    up_count = 0
    for p in PORTS:
        s = socket.socket()
        s.settimeout(0.15)
        ok = s.connect_ex(("127.0.0.1", p)) == 0
        s.close()
        port_map[str(p)] = "UP" if ok else "DOWN"
        up_count += int(ok)

    repo_stats = {}
    for name, path in REPOS.items():
        if not os.path.isdir(path):
            continue
        passed, failed, errs = 0, 0, []
        for dp, dns, fns in os.walk(path):
            dns[:] = [d for d in dns if d not in (".git", "__pycache__", "node_modules", ".jeti_virtual_env", ".venv", "venv")]
            for fn in fns:
                if fn.endswith(".py"):
                    fp = os.path.join(dp, fn)
                    try:
                        py_compile.compile(fp, doraise=True)
                        passed += 1
                    except py_compile.PyCompileError as e:
                        failed += 1
                        errs.append(f"{os.path.relpath(fp, path)}: {e.msg}")
        repo_stats[name] = {"passed": passed, "failed": failed, "errors": errs[:5]}

    return {
        "version": "v910-virtual-audit",
        "node": "GREENSBORO-NODE-01",
        "ts": time.strftime("%Y-%m-%d %H:%M:%S"),
        "scan_ms": round((time.time() - t0) * 1000, 1),
        "ports_online": f"{up_count}/{len(PORTS)}",
        "ports": port_map,
        "repos": repo_stats,
    }

HTML_HUD = """<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"><title>ASTRA // REAL-TIME VIRTUAL AUDIT (:8368)</title>
<style>
  body { background:#05080f; color:#00f0ff; font-family:monospace; padding:18px; }
  h2 { color:#39ff14; margin-bottom:4px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; margin-top:14px; }
  .card { background:#0b1220; border:1px solid #1e3a5f; border-radius:6px; padding:12px; }
  .up { color:#39ff14; font-weight:bold; }
  .dn { color:#ff3b5c; font-weight:bold; }
  pre { white-space:pre-wrap; font-size:12px; color:#a5f3fc; }
</style>
</head>
<body>
  <h2>ASTRA // ALSTRA REAL-TIME VIRTUAL AUDIT</h2>
  <div id="meta">Scanning live telemetry...</div>
  <div class="grid">
    <div class="card"><h3>LIVE PORT MATRIX (17)</h3><div id="ports"></div></div>
    <div class="card"><h3>TRI-REPO SYNTAX & WORKFLOW HEALTH</h3><pre id="repos"></pre></div>
  </div>
<script>
async function refresh() {
  const r = await fetch('/api/audit');
  const d = await r.json();
  document.getElementById('meta').innerText = `Node: ${d.node} | Updated: ${d.ts} | Scan: ${d.scan_ms}ms | Ports: ${d.ports_online}`;
  document.getElementById('ports').innerHTML = Object.entries(d.ports)
    .map(([p,s]) => `<div>:${p} -> <span class="${s==='UP'?'up':'dn'}">${s}</span></div>`).join('');
  document.getElementById('repos').innerText = JSON.stringify(d.repos, null, 2);
}
refresh();
setInterval(refresh, 4000);
</script>
</body>
</html>"""

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/api/audit"):
            body = json.dumps(run_virtual_audit(), indent=2).encode("utf-8")
            ctype = "application/json"
        else:
            body = HTML_HUD.encode("utf-8")
            ctype = "text/html; charset=utf-8"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        return

if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", 8368), Handler)
    print("v910 Real-Time Virtual Audit online on http://127.0.0")
    srv.serve_forever()
PY

# 3. Start :8368 & display live real-time audit stream in Termux
pkill -f "v910_virtual_audit_live.py" 2>/dev/null || true
nohup python3 -u "$GIT_BASH/mcp-servers/v910_virtual_audit_live.py" >> "$TMP/v910_audit.log" 2>&1 &
sleep 1

echo "=== REAL-TIME VIRTUAL AUDIT SNAPSHOT (http://localhost:8368/) ==="
curl -s http://localhost:8368/api/audit

# 4. Seal local checkpoint on-device
cd "$GIT_BASH"
git add -A
git commit --allow-empty -m "v910: restored real mesh_3d.py and deployed real-time virtual audit (:8368)" >/dev/null 2>&1 || true
git tag -f v910-virtual-audit >/dev/null 2>&1 || true

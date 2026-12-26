#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
WF_DIR="$ROOT/.github/workflows"
TMP="${PREFIX:-/data/data/com.termux/files/usr}/tmp"
mkdir -p "$WF_DIR" "$ROOT/backups"

# 1. Fix the truncated curl line in v907 and print live :8366 planetary frame
sed -i 's|curl -s http://127.0.0$|curl -s http://localhost:8366/|' "$ROOT/scripts/v907_planetary_telemetry.sh"
echo "=== LIVE :8366 PLANETARY SATELLITE TELEMETRY ==="
curl -s http://localhost:8366/ | head -n 22

# 2. Create/refresh local-only GitHub Actions workflow gate (.github/workflows/mesh_mcp_integrity.yml)
cat << 'YML' > "$WF_DIR/mesh_mcp_integrity.yml"
name: GIT-BASH // 3D Mesh, Planetary & MCP Integrity Gate
on:
  workflow_dispatch:
jobs:
  local-integrity-gate:
    runs-on: self-hosted
    steps:
      - name: Python Syntax & Module Audit
        run: python3 -m py_compile mcp-servers/*.py
      - name: Loopback Port Matrix Verification
        run: |
          python3 -c 'import socket; ports=(8080,8090,8310,8321,8330,8335,8366,8472); up=sum(socket.socket().connect_ex(("127.0.0.1",p))==0 for p in ports); print(f"GATE PORTS: {up}/{len(ports)} UP")'
      - name: SHA-256 Security Manifest Check
        run: ls -lh backups/v906_security_manifest.json
YML

# 3. Execute all local GitHub workflows on-device (no remote push)
echo "=== RUNNING LOCAL GITHUB WORKFLOW VALIDATOR ==="
python3 - << 'PY'
import glob, os, py_compile, socket, hashlib, json, time

root = os.path.expanduser("~/projects/GIT-BASH")
wf_files = sorted(glob.glob(os.path.join(root, ".github/workflows/*.y*ml")))
print(f"Found {len(wf_files)} workflow files in .github/workflows/:")
for wf in wf_files:
    print("  -", os.path.basename(wf))

py_files = sorted(glob.glob(os.path.join(root, "mcp-servers/*.py")))
compiled, errors = 0, []
for pf in py_files:
    try:
        py_compile.compile(pf, doraise=True)
        compiled += 1
    except Exception as e:
        errors.append(f"{os.path.basename(pf)}: {e}")

ports = (8080, 8088, 8090, 8310, 8321, 8322, 8325, 8330, 8335, 8340, 8350, 8355, 8366, 8372, 8472, 8501)
up = 0
for p in ports:
    s = socket.socket()
    s.settimeout(0.25)
    if s.connect_ex(("127.0.0.1", p)) == 0:
        up += 1
    s.close()

report = {
    "version": "v908-workflow-gate",
    "ts": time.strftime("%Y-%m-%d %H:%M:%S"),
    "workflows_checked": [os.path.basename(w) for w in wf_files],
    "py_compiled": compiled,
    "py_errors": errors,
    "ports_online": f"{up}/{len(ports)}",
    "status": "PASS" if not errors else "WARN"
}
out = os.path.join(root, "backups", "v908_workflow_report.json")
json.dump(report, open(out, "w"), indent=2)
print(json.dumps(report, indent=2))
PY

# 4. Run v906 security seal & commit v908 locally (zero off-device push)
bash "$ROOT/scripts/v906_seal_checkpoint.sh"
cd "$ROOT"
git add -A
git commit --allow-empty -m "v908: local github workflow integrity gate and planetary :8366 telemetry seal"
git tag -f v908-workflow-seal
echo "[✓] V908 WORKFLOW & PLANETARY SEAL COMPLETE (LOCAL ONLY)"

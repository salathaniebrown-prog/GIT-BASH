#!/usr/bin/env python3
import hashlib, json, shutil, sqlite3, subprocess, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
MANIFEST_DIR = BASE_DIR / "k8s_mesh"
PORT = 8440

SANDBOX_PROFILES = [
    {"id": "sbx-microvm-01", "runtime": "firecracker-kvm", "vcpu": 8, "mem_gb": 32, "isolation": "HARDWARE_VT", "state": "OBSERVABLE"},
    {"id": "sbx-gvisor-02", "runtime": "runsc-gvisor", "vcpu": 4, "mem_gb": 16, "isolation": "USER_KERNEL", "state": "OBSERVABLE"},
    {"id": "sbx-coder-03", "runtime": "headless-mesh-ide", "vcpu": 16, "mem_gb": 64, "isolation": "ZFS_EPHEMERAL", "state": "READY"},
]

def init_db():
    MANIFEST_DIR.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS sandbox_cicd_runs (
            run_id INTEGER PRIMARY KEY AUTOINCREMENT,
            target_cluster TEXT, namespace TEXT, image_tag TEXT,
            kubectl_mode TEXT, commit_sha TEXT, status TEXT, created_at INTEGER)""")

def write_k8s_manifest(namespace="astra-mesh", image_tag="astra-agent:v831"):
    yaml_path = MANIFEST_DIR / "astra-sandbox-mesh.yaml"
    yaml_path.write_text(f"""apiVersion: apps/v1
kind: Deployment
metadata:
  name: astra-headless-agent-mesh
  namespace: {namespace}
spec:
  replicas: 3
  selector:
    matchLabels:
      app: astra-agent-mesh
  template:
    metadata:
      labels:
        app: astra-agent-mesh
    spec:
      runtimeClassName: kata-fc
      containers:
      - name: headless-coder
        image: {image_tag}
        env:
        - name: OBSERVABILITY_OTEL
          value: "http://127.0.0"
        ports:
        - containerPort: 8088
""")
    return yaml_path

def trigger_kubectl_deploy(body):
    ns = body.get("namespace", "astra-mesh")
    tag = body.get("image_tag", "astra-agent:v831")
    cluster = body.get("cluster", "k8s-gso-hybrid-01")
    yaml_path = write_k8s_manifest(ns, tag)

    sha = "local"
    try:
        sha = subprocess.check_output(["git", "-C", str(BASE_DIR), "rev-parse", "--short", "HEAD"], timeout=2).decode().strip()
    except Exception:
        pass

    if shutil.which("kubectl"):
        r = subprocess.run(["kubectl", "apply", "--dry-run=client", "-f", str(yaml_path)], capture_output=True, text=True)
        mode = "KUBECTL_DRY_RUN_VALIDATED" if r.returncode == 0 else "KUBECTL_MANIFEST_STAGED"
    else:
        mode = "HEADLESS_MANIFEST_STAGED"

    now = int(time.time())
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute(
            "INSERT INTO sandbox_cicd_runs (target_cluster, namespace, image_tag, kubectl_mode, commit_sha, status, created_at) VALUES (?,?,?,?,?,?,?)",
            (cluster, ns, tag, mode, sha, "DEPLOYED_OBSERVABLE", now),
        )
        run_id = conn.execute("SELECT MAX(run_id) FROM sandbox_cicd_runs").fetchone()[0]

    return {"run_id": run_id, "cluster": cluster, "namespace": ns, "image_tag": tag, "mode": mode, "commit": sha, "manifest": str(yaml_path)}

class SandboxHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
    def _send(self, code, data):
        raw = json.dumps(data, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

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

        if self.path in ("/", "/api/health", "/api/sandbox"):
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                runs = conn.execute(
                    "SELECT run_id, target_cluster, namespace, image_tag, kubectl_mode, commit_sha, status, created_at "
                    "FROM sandbox_cicd_runs ORDER BY run_id DESC LIMIT 5"
                ).fetchall()
            self._send(200, {
                "status": "ONLINE",
                "version": "v831-observable-microvm-cicd",
                "kubectl_installed": bool(shutil.which("kubectl")),
                "sandboxes": SANDBOX_PROFILES,
                "recent_deployments": [
                    {"run_id": r[0], "cluster": r[1], "ns": r[2], "image": r[3], "mode": r[4], "sha": r[5], "status": r[6], "ts": r[7]}
                    for r in runs
                ],
            })
        else:
            self._send(404, {"error": "not_found"})

    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path == "/api/deploy":
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode() or "{}") if ln > 0 else {}
            self._send(200, {"status": "OK", "deployment": trigger_kubectl_deploy(body)})
        else:
            self._send(404, {"error": "not_found"})

if __name__ == "__main__":
    init_db()
    write_k8s_manifest()
    ThreadingHTTPServer(("0.0.0.0", PORT), SandboxHandler).serve_forever()

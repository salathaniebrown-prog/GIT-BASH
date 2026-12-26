#!/data/data/com.termux/files/usr/bin/bash
set -e
ROOT="$HOME/projects/GIT-BASH"
export MALLOC_ARENA_MAX=1
export PYTHONDONTWRITEBYTECODE=1
export PYTHONMALLOC=malloc
unset NODE_OPTIONS

# 1. Replace lightweight mesh_3d.py on :8321 with full spatial+datacenter host (mesh_3d_8321_host.py)
python3 - << 'PY'
import os, signal, socket, subprocess, time
from pathlib import Path

me = os.getpid()
for pid in os.listdir("/proc"):
    if pid.isdigit() and int(pid) != me:
        try:
            cmd = open(f"/proc/{pid}/cmdline", "rb").read().decode("utf-8", "ignore")
            if "mcp-servers/mesh_3d.py" in cmd or "mesh_3d_8321_host.py" in cmd:
                os.kill(int(pid), signal.SIGTERM)
        except Exception:
            pass

time.sleep(1.0)
root = Path.home() / "projects" / "GIT-BASH"
backends = [
    (8321, root / "mcp-servers" / "mesh_3d_8321_host.py", root / "logs" / "mesh_3d_8321_host.log"),
    (8325, root / "mcp-servers" / "hypermesh_8325.py", root / "logs" / "hypermesh_8325.log"),
    (8395, root / "mcp-servers" / "v933_single_process_spine.py", root / "logs" / "v933_spine.log"),
    (8366, root / "scripts" / "v1130_perm_edge_cloud_spine.py", root / "logs" / "v1130_spine.log"),
]
for port, script, logf in backends:
    if socket.socket().connect_ex(("127.0.0.1", port)) != 0 and script.exists():
        subprocess.Popen(["python3", str(script)], stdout=open(logf, "a"), stderr=subprocess.STDOUT, start_new_session=True)

time.sleep(2.0)
ports = (8080, 8090, 8100, 8321, 8325, 8350, 8366, 8395)
print("SPINE_PORTS:", {p: ("UP" if socket.socket().connect_ex(("127.0.0.1", p)) == 0 else "DOWN") for p in ports})
PY

# 2. Ensure PM2 compressed multiplexer stays online & saved
pm2 resurrect 2>/dev/null || true
pm2 save >/dev/null 2>&1 || true

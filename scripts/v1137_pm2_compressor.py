#!/usr/bin/env python3
import json, os, subprocess, time
from pathlib import Path

HOME = Path.home()
DUMP = HOME / ".pm2" / "dump.pm2"
OUT = HOME / "projects" / "GIT-BASH" / "ecosystem.v1137.compressed.config.js"

if not DUMP.exists():
    print("NO_DUMP_FOUND:", DUMP)
    raise SystemExit(1)

apps = json.loads(DUMP.read_text())
compressed = []
for a in apps:
    name = a.get("name", "astra-svc")
    script = a.get("pm_exec_path", "")
    if not script or not os.path.exists(script):
        continue
    interp = "python3" if script.endswith(".py") else ("bash" if script.endswith(".sh") else "node")
    entry = {
        "name": name,
        "script": script,
        "interpreter": interp,
        "cwd": a.get("pm_cwd", str(HOME / "projects" / "GIT-BASH")),
        "max_memory_restart": "95M",
        "autorestart": True,
        "min_uptime": "10s",
        "max_restarts": 8,
        "restart_delay": 3000,
        "env": {
            "MALLOC_ARENA_MAX": "1",
            "PYTHONDONTWRITEBYTECODE": "1",
            "PYTHONMALLOC": "malloc",
        },
    }
    if interp == "node":
        entry["node_args"] = "--max-old-space-size=96"
    compressed.append(entry)

OUT.write_text("module.exports = { apps: " + json.dumps(compressed, indent=2) + " };\n")
print(f"COMPRESSED_APPS: {len(compressed)} -> {OUT}")

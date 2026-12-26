import os
import json
import signal
import subprocess
from collections import defaultdict

MAX_WORKERS = 18

def enforce_max_18_workers():
    try:
        raw = subprocess.check_output(["pm2", "jlist"], stderr=subprocess.DEVNULL, text=True)
        procs = json.loads(raw)
    except Exception:
        procs = []

    seen_names = set()
    to_delete = []
    kept = []

    for p in sorted(procs, key=lambda x: x.get("pm_id", 9999)):
        pm_id = p.get("pm_id")
        name = p.get("name", "")
        restarts = p.get("pm2_env", {}).get("restart_time", 0)
        status = p.get("pm2_env", {}).get("status", "")

        if name in seen_names:
            to_delete.append(str(pm_id))
            continue
        if name == "cloudflared" and (restarts > 20 or status != "online"):
            to_delete.append(str(pm_id))
            continue
        if len(kept) >= MAX_WORKERS:
            to_delete.append(str(pm_id))
            continue

        seen_names.add(name)
        kept.append(name)

    if to_delete:
        subprocess.run(["pm2", "delete"] + to_delete, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(["pm2", "save", "--force"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    py_pruned = 0
    try:
        out = subprocess.check_output(["ps", "-eo", "pid,args"], stderr=subprocess.DEVNULL, text=True).splitlines()
        by_script = defaultdict(list)
        for line in out[1:]:
            parts = line.strip().split(None, 1)
            if len(parts) < 2:
                continue
            pid, cmd = int(parts[0]), parts[1]
            if pid == os.getpid() or "python" not in cmd:
                continue
            tokens = cmd.split()
            key = next((t for t in tokens[1:] if not t.startswith("-")), cmd)
            by_script[key].append(pid)
        for key, pids in by_script.items():
            if len(pids) > 1:
                for pid in sorted(pids)[1:]:
                    try:
                        os.kill(pid, signal.SIGTERM)
                        py_pruned += 1
                    except Exception:
                        pass
    except Exception:
        pass

    py_count = 0
    try:
        out = subprocess.check_output(["pgrep", "-fc", "python"], stderr=subprocess.DEVNULL, text=True).strip()
        py_count = int(out)
    except Exception:
        pass

    print(f"[v1110-GUARD] PM2={len(kept)}/{MAX_WORKERS} | pm2_pruned={len(to_delete)} | py_pruned={py_pruned} | python_workers={py_count}")

if __name__ == "__main__":
    enforce_max_18_workers()

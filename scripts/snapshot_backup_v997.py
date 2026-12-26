#!/usr/bin/env python3
import glob, os, shutil, subprocess, tarfile, time

BASE = os.path.expanduser("~/projects/GIT-BASH")
BDIR = os.path.join(BASE, "backups")
os.makedirs(BDIR, exist_ok=True)

ts = time.strftime("%Y%m%d_%H%M%S")
archive = os.path.join(BDIR, f"astra_mesh_snap_{ts}.tar.gz")
pg_dump_file = os.path.join(BDIR, "astra_telemetry_latest.sql")

subprocess.run(["pg_dump", "-U", "postgres", "-d", "astra_telemetry", "-f", pg_dump_file], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
subprocess.run(["redis-cli", "BGSAVE"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

with tarfile.open(archive, "w:gz") as tar:
    for sub in ["config", "scripts", "k8s", "grafana", "observability"]:
        p = os.path.join(BASE, sub)
        if os.path.exists(p):
            tar.add(p, arcname=sub)
    if os.path.exists(pg_dump_file):
        tar.add(pg_dump_file, arcname="astra_telemetry_latest.sql")

snaps = sorted(glob.glob(os.path.join(BDIR, "astra_mesh_snap_*.tar.gz")))
for old in snaps[:-5]:
    os.remove(old)
print(f"[✓] Created rolling backup archive: {os.path.basename(archive)} (kept {min(5, len(snaps))}/5)")

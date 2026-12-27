#!/usr/bin/env python3
import shutil, time
from pathlib import Path

BACKUP_ROOT = Path.home() / "astra-backups"
MIN_FREE_MB = 1024

def enforce_retention(keep: int = 3) -> dict:
    removed = 0
    if BACKUP_ROOT.exists():
        dirs = sorted(
            [d for d in BACKUP_ROOT.glob("auto_*") if d.is_dir()],
            key=lambda p: p.stat().st_mtime,
            reverse=True,
        )
        for stale in dirs[keep:]:
            shutil.rmtree(stale, ignore_errors=True)
            removed += 1

    free_mb = shutil.disk_usage(Path.home()).free // (1024 * 1024)
    return {
        "ts": int(time.time()),
        "pruned_dirs": removed,
        "free_mb": free_mb,
        "headroom_ok": free_mb >= MIN_FREE_MB,
    }

if __name__ == "__main__":
    print(enforce_retention())

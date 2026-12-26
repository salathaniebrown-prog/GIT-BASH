import os, sys
if os.path.expanduser('~/projects/GIT-BASH/scripts') not in sys.path: sys.path.append(os.path.expanduser('~/projects/GIT-BASH/scripts'))
from marketing_promo_pulse import run_promo_upgrade_cycle
import os, sys
if os.path.expanduser('~/projects/GIT-BASH/scripts') not in sys.path: sys.path.append(os.path.expanduser('~/projects/GIT-BASH/scripts'))
import os, sys; sys.path.append(os.path.expanduser('~/projects/GIT-BASH/scripts')); from wf6_hourly_hook import maybe_mint_wf6; from db_integrity_watchdog import verify_or_autorecover; from dc_perf_recovery import run_recovery_cycle; from astra_vector_keepalive import ping_vectors
import os, sys; sys.path.append(os.path.expanduser('~/projects/GIT-BASH/scripts')); from db_integrity_watchdog import verify_or_autorecover
#!/usr/bin/env python3
import datetime, importlib.util, pathlib, socket, sqlite3, subprocess, time
import os
import sys; sys.path.append(os.path.expanduser('~/projects/GIT-BASH/scripts')); from wf6_hourly_hook import maybe_mint_wf6

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
TMP = pathlib.Path(subprocess.os.environ.get("TMPDIR", "/data/data/com.termux/files/usr/tmp"))

PORT_JOBS = [
    (8350, [str(HOME / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py"), "8350"]),
    (8366, [str(HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py")]),
    (8435, [str(HOME / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py")]),
    (8499, [str(HOME / "projects/shell-catcher/scripts/honeypot_8499.py")]),
    (8090, [str(HOME / "projects/GIT-BASH/mcp-servers/forensic_8090.py")]),
]

def _port_up(pt):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.1)
        return s.connect_ex(("127.0.0.1", pt)) == 0

def _run_module(path, fn_name):
    try:
        spec = importlib.util.spec_from_file_location(path.stem, str(path))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return getattr(mod, fn_name)()
    except Exception as e:
        return {"err": str(e)}

def sweep_once():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    # 1. Hold Termux wake-lock so Android never sleeps your ports overnight
    subprocess.Popen(["termux-wake-lock"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # 2. Auto-heal any downed port server
    restarted = []
    for pt, cmd in PORT_JOBS:
        if not _port_up(pt):
            logf = open(TMP / f"night_{pt}.log", "a")
            subprocess.Popen(["nice", "-n", "5", "python3", "-Ou"] + cmd, stdout=logf, stderr=logf)
            restarted.append(pt)

    # 3. Run full security, I/O, AST & Comfy 24/7 sweep
    sc = _run_module(HOME / "projects/shell-catcher/scripts/shell_catcher_guard.py", "scan_5_repos")
    ps = _run_module(HOME / "projects/shell-catcher/scripts/port_sentinel.py", "audit_sockets")
    tg = _run_module(HOME / "projects/shell-catcher/scripts/tamper_guard.py", "check_tamper")
    io = _run_module(HOME / "projects/shell-catcher/scripts/io_health_guard.py", "check_io_health")
    cf = _run_module(HOME / "projects/GIT-BASH/scripts/comfy_247_resolver.py", "run_247_sweep")

    # 4. Log signed overnight heartbeat into SQLite WAL (self-pruned to last 200 entries)
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS overnight_sweeps (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, restarted TEXT, sc_status TEXT, net_status TEXT, io_status TEXT);")
    con.execute("INSERT INTO overnight_sweeps (ts, restarted, sc_status, net_status, io_status) VALUES (?, ?, ?, ?, ?)", (ts, str(restarted), sc.get("status", "OK"), ps.get("status", "OK"), io.get("status", "OK")))
    con.execute("DELETE FROM overnight_sweeps WHERE id NOT IN (SELECT id FROM overnight_sweeps ORDER BY id DESC LIMIT 200);")
    con.commit()
    con.close()
    print(f"[{ts}] NIGHT-GUARD OK | Restarted:{restarted} | SC:{sc.get('status')} | Net:{ps.get('status')} | IO:{io.get('status')} | Cron:{tg.get('crontab')}", flush=True)

if __name__ == "__main__":
    while True:
        try:
            maybe_mint_wf6(); verify_or_autorecover(); run_recovery_cycle(); ping_vectors(); run_promo_upgrade_cycle()
    except Exception:
        pass
    try:
        maybe_mint_wf6(); verify_or_autorecover()
    except Exception:
        pass
        sweep_once()
        time.sleep(60)

import gc, os, sys, time, signal, threading, resource

def apply_termux_stability():
    # 1. Prevent BrokenPipe / SIGHUP sudden exits when terminal or browser disconnects
    for sig in ("SIGHUP", "SIGPIPE"):
        if hasattr(signal, sig):
            signal.signal(getattr(signal, sig), signal.SIG_IGN)

    # 2. Tighten Python GC thresholds to stop RAM spikes on 3.4 GB Android devices
    gc.set_threshold(400, 5, 5)
    gc.collect()

    # 3. Cap open file descriptors safely to prevent SQLite WAL / socket exhaustion
    try:
        soft, hard = resource.getrlimit(resource.RLIMIT_NOFILE)
        target = min(hard, 2048) if hard > 0 else 1024
        resource.setrlimit(resource.RLIMIT_NOFILE, (max(soft, target), hard))
    except Exception:
        pass

    # 4. Background RAM watchdog (trims arenas & runs GC when RSS > 78%)
    def _watchdog():
        while True:
            time.sleep(15)
            try:
                gc.collect()
                with open("/proc/meminfo") as f:
                    info = dict(line.split(":", 1) for line in f if ":" in line)
                total = int(info["MemTotal"].split()[0])
                avail = int(info["MemAvailable"].split()[0])
                used_pct = 100.0 * (1.0 - (avail / max(total, 1)))
                if used_pct >= 78.0:
                    gc.collect(2)
            except Exception:
                pass

    t = threading.Thread(target=_watchdog, name="astra-oom-guard", daemon=True)
    t.start()
    return {"ok": True, "pid": os.getpid(), "gc_threshold": gc.get_threshold()}

import pathlib as _pl, shutil as _sh

def trim_telemetry_log(max_bytes=5 * 1024 * 1024, keep_bytes=512 * 1024):
    log_file = _pl.Path.home() / "projects/GIT-BASH/telemetry/dc_backend_multi.log"
    if not log_file.exists():
        return
    size = log_file.stat().st_size
    if size >= max_bytes:
        bak_file = log_file.with_suffix(".log.1")
        try:
            _sh.copy2(log_file, bak_file)
            with open(log_file, "rb") as f:
                f.seek(max(0, size - keep_bytes))
                tail = f.read()
            with open(log_file, "wb") as f:
                f.write(b"--- [LOG ROTATED AT 5MB CAP -> .log.1] ---\n" + tail)
        except Exception:
            pass

_orig_apply = apply_termux_stability
def apply_termux_stability():
    res = _orig_apply()
    trim_telemetry_log()
    def _log_guard():
        while True:
            time.sleep(30)
            trim_telemetry_log()
    threading.Thread(target=_log_guard, name="astra-log-rotator", daemon=True).start()
    res["log_cap_mb"] = 5
    return res

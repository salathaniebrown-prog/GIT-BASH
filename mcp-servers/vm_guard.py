import hashlib, json, os, time
from pathlib import Path
from vm_index import WRITE_Q

HOME = Path.home()
PRIMARY = HOME / "projects/GIT-BASH/mcp-servers"
MIRRORS = [
    HOME / "astra-enterprise-core/mcp-servers",
    HOME / "alstra-workspace/live-command-center/mcp-servers",
    HOME / "mesh3d_live/live-command-center/mcp-servers",
]
WATCH_FILES = ("server.py", "start.sh", "vm_index.py", "vm_exec.py", "vm_telemetry.py", "vm_frontier.py", "vm_dcim.py", "vm_substation.py", "vm_bim.py", "vm_twin_cx.py", "vm_peering_mep.py", "vm_tandem.py", "vm_infinite.py", "vm_guard.py", "vm_iot_wsn.py", "vm_ecc.py", "vm_hyperscale_bio.py", "vm_render_uv.py", "vm_gis_media.py", "vm_soc.py", "vm_governance.py", "vm_finops_energy.py", "vm_gis_media.py", "vm_soc.py", "vm_gis_media.py", "vm_ras_cxl.py", "vm_phys_twin.py", "vm_cooling_tiers.py", "vm_cfd_neural.py", "vm_hyperscale_co_design.py", "vm_rtx_sim2real.py", "vm_ui.html")

def _sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()[:16]

def scan_listening_ports():
    local_only, exposed = [], []
    for proc_net in ("/proc/net/tcp", "/proc/net/tcp6"):
        p = Path(proc_net)
        if not p.exists():
            continue
        for line in p.read_text().splitlines()[1:]:
            cols = line.split()
            if len(cols) < 4 or cols[3] != "0A":
                continue
            addr_hex, port_hex = cols[1].split(":")
            port = int(port_hex, 16)
            is_loopback = addr_hex in ("0100007F", "00000000000000000000000001000000", "0000000000000000FFFF00000100007F")
            (local_only if is_loopback else exposed).append(port)
    return sorted(set(local_only)), sorted(set(exposed))

def run_host_guard(auto_heal=True):
    local_ports, exposed_ports = scan_listening_ports()
    drift, healed = [], []
    hashes = {}

    for fn in WATCH_FILES:
        src = PRIMARY / fn
        if not src.exists():
            continue
        s_hash = _sha(src)
        hashes[fn] = s_hash
        for mdir in MIRRORS:
            mdir.mkdir(parents=True, exist_ok=True)
            dst = mdir / fn
            if not dst.exists() or _sha(dst) != s_hash:
                drift.append(f"{mdir.parent.name}/{fn}")
                if auto_heal:
                    if dst.exists():
                        dst.unlink()
                    os.link(src, dst)
                    healed.append(f"{mdir.parent.name}/{fn}")

    seal = hashlib.sha256(json.dumps(hashes, sort_keys=True).encode()).hexdigest()[:16]
    res = {
        "ok": True,
        "status": "SECURE_LOCALHOST" if not exposed_ports else "WARN_EXPOSED_PORT",
        "pid": os.getpid(),
        "local_ports": local_ports,
        "exposed_ports": exposed_ports,
        "mirror_seal": seal,
        "drift_detected": len(drift),
        "auto_healed": healed
    }
    WRITE_Q.put((time.time(), 8355, "guard.audit", json.dumps(res)[:256]))
    return res

LOCK_FILE = HOME / ".astra_backups/main_baseline_lock.json"

def lock_main_baseline():
    LOCK_FILE.parent.mkdir(parents=True, exist_ok=True)
    hashes = {}
    for fn in WATCH_FILES:
        src = PRIMARY / fn
        if src.exists():
            hashes[fn] = _sha(src)
    seal = hashlib.sha256(json.dumps(hashes, sort_keys=True).encode()).hexdigest()[:16]
    payload = {"branch": "main", "sealed_ts": round(time.time(), 2), "seal": seal, "hashes": hashes}
    LOCK_FILE.write_text(json.dumps(payload, indent=2))
    try:
        os.chmod(LOCK_FILE, 0o600)
    except Exception:
        pass
    res = {"ok": True, "locked_branch": "main", "baseline_seal": seal, "files_locked": len(hashes)}
    WRITE_Q.put((time.time(), 8355, "guard.lock_main", json.dumps(res)[:256]))
    return res

def verify_main_baseline():
    if not LOCK_FILE.exists():
        return lock_main_baseline()
    locked = json.loads(LOCK_FILE.read_text())
    expected = locked.get("hashes", {})
    tampered = []
    for fn, exp_sha in expected.items():
        src = PRIMARY / fn
        if not src.exists() or _sha(src) != exp_sha:
            tampered.append(fn)
    status = "MAIN_LOCKED_INTACT" if not tampered else "ALERT_BASELINE_DRIFT"
    res = {"ok": True, "status": status, "baseline_seal": locked.get("seal"), "tampered_files": tampered}
    if tampered:
        WRITE_Q.put((time.time(), 8355, "guard.drift_alert", json.dumps(res)[:256]))
    return res

def restore_sealed_main():
    if not LOCK_FILE.exists():
        return {"ok": False, "error": "No sealed main baseline found"}
    locked = json.loads(LOCK_FILE.read_text())
    expected = locked.get("hashes", {})
    restored = []
    for fn, exp_sha in expected.items():
        src = PRIMARY / fn
        if not src.exists() or _sha(src) != exp_sha:
            os.system(f'git -C "{HOME / "projects/GIT-BASH"}" checkout main -- "mcp-servers/{fn}" 2>/dev/null')
            restored.append(fn)
    run_host_guard(auto_heal=True)
    res = {"ok": True, "restored_files": restored, "baseline_seal": locked.get("seal")}
    WRITE_Q.put((time.time(), 8355, "guard.restore_main", json.dumps(res)[:256]))
    return res

def restore_sealed_main():
    if not LOCK_FILE.exists():
        return {"ok": False, "error": "No sealed main baseline found"}
    locked = json.loads(LOCK_FILE.read_text())
    expected = locked.get("hashes", {})
    restored = []
    for fn, exp_sha in expected.items():
        src = PRIMARY / fn
        if not src.exists() or _sha(src) != exp_sha:
            os.system(f'git -C "{HOME / "projects/GIT-BASH"}" checkout main -- "mcp-servers/{fn}" 2>/dev/null')
            restored.append(fn)
    run_host_guard(auto_heal=True)
    res = {"ok": True, "restored_files": restored, "baseline_seal": locked.get("seal")}
    WRITE_Q.put((time.time(), 8355, "guard.restore_main", json.dumps(res)[:256]))
    return res

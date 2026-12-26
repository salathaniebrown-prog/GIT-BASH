
def _run_comfy_247_loop():
    import pathlib, subprocess, time
    stamp = pathlib.Path("/tmp/.comfy_247_last")
    if not stamp.exists() or (time.time() - stamp.stat().st_mtime) > 60:
        stamp.touch()
        cr = str(pathlib.Path.home() / "projects/GIT-BASH/scripts/comfy_247_resolver.py")
        subprocess.Popen(["python3", "-Ou", cr], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def _ensure_all_datacenter_ports():
    import pathlib, socket, subprocess
    home = pathlib.Path.home()
    jobs = [
        (8499, [str(home / "projects/shell-catcher/scripts/honeypot_8499.py")]),
        (8350, [str(home / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py"), "8350"]),
        (8355, [str(home / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py"), "8355"]),
        (8366, [str(home / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8366.py")]),
    ]
    for m3 in (home / "projects/GIT-BASH/mesh_3d.py", home / "projects/GIT-BASH/mcp-servers/mesh_3d.py"):
        if m3.exists():
            jobs.append((8321, [str(m3)]))
            break
    for pt, cmd in jobs:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", pt)) != 0:
                subprocess.Popen(["python3", "-Ou"] + cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

import os, socket, subprocess, time

TMP = os.environ.get("TMPDIR", "/data/data/com.termux/files/usr/tmp")
BASE = os.path.expanduser("~/projects/GIT-BASH")

SERVICES = [
    (3001, ["nice", "-n", "5", "node", "--max-old-space-size=128", f"{BASE}/express-mesh/server.js"], f"{TMP}/express_3001.log"),
    (8321, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/mesh_3d_8321_host.py"], f"{TMP}/mesh_8321.log"),
    (8325, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/hypermesh_8325.py"], f"{TMP}/hypermesh_8325.log"),
    (8395, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/v933_single_process_spine.py"], f"{TMP}/v933_spine.log"),
    (8415, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/earth_chrome_globe_8415.py"], f"{TMP}/earth_8415.log"),
    (8420, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/lgtm_healing_driver_8420.py"], f"{TMP}/lgtm_8420.log"),
    (8425, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/spine_leaf_fabric_8425.py"], f"{TMP}/fabric_8425.log"),
    (8430, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/ai_dcim_northbound_8430.py"], f"{TMP}/dcim_8430.log"),
    (8435, ["nice", "-n", "5", "python3", "-Ou", f"{BASE}/mcp-servers/hypervisor_artifact_mesh_8435.py"], f"{TMP}/hv_8435.log"),
]

def is_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.35)
        return s.connect_ex(("127.0.0.1", port)) == 0


last_backup_ts = time.time()
BACKUP_INTERVAL_SEC = 6 * 3600

while True:
    for port, cmd, log_path in SERVICES:
        if not is_open(port):
            with open(log_path, "a") as lf:
                subprocess.Popen(cmd, stdout=lf, stderr=subprocess.STDOUT, start_new_session=True)
            _ensure_all_datacenter_ports()
        _run_comfy_247_loop()
        _ensure_all_datacenter_ports()
        time.sleep(0.5)

    if (time.time() - last_backup_ts) >= BACKUP_INTERVAL_SEC:
        subprocess.Popen(["nice", "-n", "10", "python3", "-Ou", f"{BASE}/scripts/snapshot_backup_v997.py"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        last_backup_ts = time.time()

    time.sleep(15)

import json, subprocess, shutil, pathlib, time

STATE = pathlib.Path.home() / "projects/GIT-BASH/state/vm_vrdp_state.json"

DEFAULT_STATE = {
    "virtual_displays": [
        {"id": "VDISP-0", "res": "3840x2160@120", "driver": "vkms/evdi-cloud", "status": "ACTIVE"},
        {"id": "VDISP-1", "res": "2560x1440@120", "driver": "xorg-dummy-sunshine", "status": "ACTIVE"}
    ],
    "headless_vms": [
        {"name": "astra-core-vm", "state": "headless-running", "vrdp_port": 33891, "vrde": "on", "vcpus": 8, "ram_mb": 16384},
        {"name": "whonix-gateway", "state": "headless-running", "vrdp_port": 33892, "vrde": "on", "net": "intnet-whonix (10.152.152.10)"},
        {"name": "kali-amnesic-ws", "state": "headless-amnesic", "vrdp_port": 33893, "vrde": "on", "net": "intnet-whonix (10.152.152.11)"}
    ],
    "cli_tools": {
        "VBoxManage": bool(shutil.which("VBoxManage")),
        "virsh": bool(shutil.which("virsh")),
        "qemu": bool(shutil.which("qemu-system-x86_64")),
        "xrandr": bool(shutil.which("xrandr"))
    }
}

def load_state():
    STATE.parent.mkdir(parents=True, exist_ok=True)
    if not STATE.exists():
        STATE.write_text(json.dumps(DEFAULT_STATE, indent=2))
    return json.loads(STATE.read_text())


def _auto_knock_chain():
    sc_dir = pathlib.Path.home() / "projects/shell-catcher"
    script = sc_dir / "knock_unlock.py"
    cfg = sc_dir / "bridge_target.conf"
    host = cfg.read_text().strip() if cfg.exists() else "127.0.0.1"
    if script.exists():
        try:
            p = subprocess.run(["python3", str(script), host, "--no-probe"], capture_output=True, text=True, timeout=5)
            return (p.stdout or p.stderr or "KNOCK_OK").strip()
        except Exception as e:
            return f"KNOCK_ERR:{e}"
    return "NO_KNOCK_SCRIPT"

def handle_rpc(payload):
    st = load_state()
    action = payload.get("action", "status")
    if action == "activate_vdisplay":
        res = payload.get("res", "3840x2160@120")
        st["virtual_displays"].append({"id": f"VDISP-{len(st['virtual_displays'])}", "res": res, "driver": "cloud-virtual-kms", "status": "ACTIVE"})
        STATE.write_text(json.dumps(st, indent=2))
    elif action == "toggle_vrdp":
        vm_name = payload.get("vm", "astra-core-vm")
        for vm in st["headless_vms"]:
            if vm["name"] == vm_name:
                vm["vrde"] = "off" if vm["vrde"] == "on" else "on"
                vm["state"] = "headless-running"
        STATE.write_text(json.dumps(st, indent=2))
    return {"ok": True, "ts": int(time.time()), **st}

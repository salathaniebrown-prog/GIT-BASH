import time

ONE_STATE = {
    "cluster": "OPENNEBULA-6.10-LTS // UBUNTU-24.04-GPU-CLOUD",
    "daemons": {
        "oned_core": {"port": 2633, "status": "ACTIVE"},
        "sunstone_ui": {"port": 9869, "status": "ACTIVE"},
        "onegate_meta": {"port": 5030, "status": "ACTIVE"},
        "oneflow_scale": {"port": 2474, "status": "ACTIVE"}
    },
    "gpu_passthrough_pool": [
        {"host": "ubuntu-gpu-01", "gpu": "NVIDIA H100 80GB PCIe", "vfio": "BOUND", "vm_assigned": "astra-train-01"},
        {"host": "ubuntu-gpu-02", "gpu": "NVIDIA H100 80GB PCIe", "vfio": "READY", "vm_assigned": "unassigned"}
    ],
    "oneflow_services": [
        {"id": 101, "name": "astra-inference-tier", "roles": 3, "vms_running": 6, "state": "RUNNING"},
        {"id": 102, "name": "vsan-edge-gateway", "roles": 2, "vms_running": 4, "state": "RUNNING"}
    ]
}

def handle_one_rpc(method: str, params: dict):
    if method == "one.status":
        return {"ok": True, "ts": int(time.time()), **ONE_STATE}
    if method == "one.flow_scale":
        svc_id = int(params.get("id", 101))
        delta = int(params.get("delta", 1))
        for svc in ONE_STATE["oneflow_services"]:
            if svc["id"] == svc_id:
                svc["vms_running"] = max(1, svc["vms_running"] + delta)
                return {"ok": True, "service": svc}
        return {"ok": False, "error": f"Unknown OneFlow service {svc_id}"}
    return None

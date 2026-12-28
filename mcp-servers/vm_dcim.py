import json, os, time
from pathlib import Path
from vm_index import DB_PATH, WRITE_Q

BMC_STATE = {
    "PROX-A01-H100": {"power": "On", "rack": "R01-U04", "kw": 42.5, "gpu": "16x H100", "temp_c": 34.2, "lat_ms": 0.41},
    "PROX-A02-H100": {"power": "On", "rack": "R01-U12", "kw": 44.1, "gpu": "16x H100", "temp_c": 35.8, "lat_ms": 0.48},
    "PROX-B01-5060": {"power": "On", "rack": "R02-U08", "kw": 18.4, "gpu": "10x RTX5060Ti", "temp_c": 32.1, "lat_ms": 0.36},
    "STOR-A03-NVME": {"power": "On", "rack": "R02-U24", "kw": 9.2, "gpu": "48PB NVMe-oF", "temp_c": 29.5, "lat_ms": 0.19},
    "DWDM-A04-CORE": {"power": "On", "rack": "R03-U40", "kw": 6.8, "gpu": "3.2Tb/s Optical", "temp_c": 31.0, "lat_ms": 0.12},
}

def measure_disk_latency():
    t0 = time.perf_counter()
    try:
        if DB_PATH.exists():
            with open(DB_PATH, "rb") as f:
                f.read(4096)
    except Exception:
        pass
    return round((time.perf_counter() - t0) * 1000.0, 3)

def get_dcim_state():
    disk_ms = measure_disk_latency()
    total_kw = round(sum(n["kw"] for n in BMC_STATE.values() if n["power"] == "On"), 1)
    nodes = []
    for nid, info in BMC_STATE.items():
        nodes.append({
            "id": nid,
            "power": info["power"],
            "rack": info["rack"],
            "kw": info["kw"],
            "spec": info["gpu"],
            "temp_c": info["temp_c"],
            "disk_lat_ms": round(info["lat_ms"] + disk_ms, 2)
        })
    return {
        "ok": True,
        "facility": {
            "name": "FACILITY-A // 1 GW AI DATACENTER",
            "geo": "36.0726 N, 79.7920 W (GREENSBORO-WEST)",
            "capacity_mw": 1000,
            "active_it_kw": total_kw,
            "pue": 1.08,
            "disk_io_ms": disk_ms
        },
                "cooling": {
            "system": "HONEYCOMB_EVAPORATIVE_AIR_LOOP",
            "intake_ambient_c": 18.4,
            "cold_aisle_supply_c": 13.8,
            "hot_aisle_exhaust_c": 34.6,
            "delta_t_c": 20.8,
            "water_flow_lpm": 4820,
            "wue_l_kwh": 0.14
        },
                "optical_mpoe": {
            "trunk": "MPOE-01..04 // 3,000-STRAND DWDM",
            "bandwidth_tbps": 3.2,
            "optical_loss_db": 1.18,
            "span": "GREENSBORO-WEST <-> PIEDMONT-EAST"
        },
        "ae_storage": {
            "raw_capacity_pb": 24.0,
            "usable_pb": 21.6,
            "codec": "DUAL-NET-AUTOENCODER-Z16",
            "compression_ratio": "4.8:1",
            "active_datasets_pb": 18.4
        },
        "nodes": nodes,
        "topology": [
            "PROX-A01-H100 -> STOR-A03-NVME (400GbE RoCEv2)",
            "PROX-A02-H100 -> STOR-A03-NVME (400GbE RoCEv2)",
            "PROX-B01-5060 -> DWDM-A04-CORE (1.6Tb/s Spine)",
            "STOR-A03-NVME -> DWDM-A04-CORE (3.2Tb/s Bridge)"
        ]
    }

def bmc_power_action(node_id, action):
    if node_id not in BMC_STATE:
        return {"ok": False, "error": f"Unknown Redfish node: {node_id}"}
    if action in ("On", "GracefulRestart", "PowerCycle"):
        BMC_STATE[node_id]["power"] = "On"
    elif action == "ForceOff":
        BMC_STATE[node_id]["power"] = "Off"
    res = {"ok": True, "redfish_target": node_id, "reset_type": action, "power_state": BMC_STATE[node_id]["power"]}
    WRITE_Q.put((time.time(), 8355, "redfish.bmc", json.dumps(res)[:256]))
    return res

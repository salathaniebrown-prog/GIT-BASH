#!/usr/bin/env python3
import datetime, json, math, os, pathlib, sqlite3, time

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"

UPSTREAM_REFS = [
    {"repo": "NVIDIA/nccl", "url": "https://github.com", "role": "GPUDirect RDMA & Ring/Tree AllReduce"},
    {"repo": "openucx/ucx", "url": "https://github.com", "role": "Zero-Copy InfiniBand & RoCEv2 Transport"},
    {"repo": "sonic-net/sonic-buildimage", "url": "https://github.com", "role": "800G Leaf-Spine & Optical Switch NOS"},
    {"repo": "openbmc/openbmc", "url": "https://github.com", "role": "CDU Loop, Thermal Buffer & CPU Boundary BMC"},
    {"repo": "opencomputeproject/OCP-Rack-And-Power", "url": "https://github.com", "role": "ORv3 48V Busbar & PG25 Blind-Mate Manifold"},
]

def compute_hyperscale_telemetry(gpus=2048, gpus_per_rack=16):
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    load_1m = os.getloadavg()[0]
    phase = math.sin(time.time() / 30.0)
    racks = math.ceil(gpus / gpus_per_rack)
    nodes = math.ceil(gpus / 8)

    # 1. Reality-Sized PG25 Liquid Loop & Thermal Buffer Tank (Q = m * cp * dT)
    rack_kw = round(94.0 + 4.0 * phase, 1)
    it_mw = round((racks * rack_kw) / 1000.0, 2)
    pg25_cp = 3.92  # kJ/(kg*K) for 25% propylene glycol at 32C (vs 4.184 water -> +6.7% flow)
    delta_t_k = 10.5
    # Flow (L/s) = Power_kW / (rho ~1.022 kg/L * cp * dT)
    total_flow_lps = round((it_mw * 1000.0) / (1.022 * pg25_cp * delta_t_k), 1)
    tcs_loop_volume_l = round(racks * 42.0 + total_flow_lps * 18.0, 0)
    # Thermal buffer sized for 5.0 min (300s) ride-through across 8.0K allowable buffer swing
    buffer_minutes = 5.0
    thermal_buffer_l = round((it_mw * 1000.0 * buffer_minutes * 60.0) / (1.022 * pg25_cp * 8.0), 0)

    # 2. The CPU Boundary (Host-to-Device PCIe Gen5/Gen6, NUMA & Thermal Envelope)
    host_cpus = nodes * 2
    pcie_bw_gbs = 64.0  # PCIe Gen5 x16 bidirectional per GPU
    cpu_throttle_pct = 0.0 if load_1m < 6.0 else round(min(10.0, (load_1m - 6.0) * 1.4), 2)

    # 3. One Logical Supercomputer & High-Bandwidth Optical Fiber Pathways
    leaf_switches = math.ceil(gpus / 32)
    spine_switches = math.ceil(leaf_switches / 2)
    ocs_optical_ports = leaf_switches * 32
    fiber_strands = 3000 + (racks * 24)
    bisection_tbps = round((gpus * 800) / 1000.0, 1)  # 800G XDR/NDR non-blocking bisection
    substation_mw = round(it_mw * 1.11, 2)

    payload = {
        "ts": ts,
        "logical_supercomputer": {
            "domain": "ONE-LOGICAL-SUPERCOMPUTER-FABRIC",
            "accelerators": gpus,
            "compute_nodes": nodes,
            "racks_48u": racks,
            "bisection_bandwidth_tbps": bisection_tbps,
            "optical_fiber_pathways": {
                "trunks": f"{fiber_strands}-Strand Redundant OS2/OM5 MPOE Pathways",
                "transceivers": "800G OSFP DR8 / 2xFR4 Co-Packaged & Pluggable Optics",
                "optical_circuit_switches": f"{ocs_optical_ports}-Port MEMS/Silicon-Photonics OCS Spine",
                "hop_latency_ns": 580,
            },
        },
        "liquid_loop_and_thermal_buffer": {
            "coolant_chemistry": "PG25 (25% Inhibited Propylene Glycol + DI Water)",
            "supply_return_c": f"{round(28.0 + 0.5 * phase, 1)}C -> {round(38.5 + 0.5 * phase, 1)}C (dT={delta_t_k}K)",
            "reality_flow_lps": total_flow_lps,
            "secondary_tcs_volume_l": int(tcs_loop_volume_l),
            "thermal_buffer_tank_l": int(thermal_buffer_l),
            "cutover_ride_through_min": buffer_minutes,
        },
        "cpu_boundary": {
            "dual_socket_hosts": host_cpus,
            "pcie_gen5_dma_gbs_per_gpu": pcie_bw_gbs,
            "numa_cxl_pool_tb": nodes * 4,
            "cpu_cold_plate_share_pct": 14.5,
            "throttle_pct": cpu_throttle_pct,
            "boundary_state": "ZERO_HOST_STARVATION",
        },
        "grid_to_chip_mw": {
            "substation_draw_mw": substation_mw,
            "it_compute_mw": it_mw,
            "pue": 1.11,
            "rectifier_busbar": "138kV -> 480V -> ORv3 54V DC (97.6% Eff)",
        },
        "repo_references": UPSTREAM_REFS,
    }

    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS hyperscale_dc_telemetry (id INTEGER PRIMARY KEY, ts TEXT, gpus INT, it_mw REAL, sub_mw REAL, payload_json TEXT);")
    con.execute("INSERT OR REPLACE INTO hyperscale_dc_telemetry (id, ts, gpus, it_mw, sub_mw, payload_json) VALUES (1, ?, ?, ?, ?, ?)", (ts, gpus, it_mw, substation_mw, json.dumps(payload)))
    con.commit()
    con.close()
    return payload

if __name__ == "__main__":
    print(json.dumps(compute_hyperscale_telemetry(), indent=2))

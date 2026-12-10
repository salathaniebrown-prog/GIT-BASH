import gc, json, math, os, socket, threading, time, urllib.request

EVENT = threading.Event()
STATE = {
    "link": "8323_WAIT", "rssi_dbm": -90.0, "stability_pct": 0.0,
    "horizon_60s": "HOLD", "rx_mb": 0.0, "port_8080_up": False,
    "active_nodes": 0, "cpu_pct": 15.0, "ram_pct": 40.0,
    "ram_mb": 0, "temp_c": 32.0, "flux_hz": 122.5, "phase_deg": 0.0, "apex_z": 3.45, "base_r": 0.98, "conical_lock": True, "ram_shield": False, "omega_sr": 0.24, "coherence_pct": 94.0, "vault_count": 0,
    "fusion_score": 0.0, "core_energy": 0.0, "servo_torque": 12.0,
    "rot_speed": 0.015, "stance": "STABILIZE", "manual_gain": 1.0,
    "hub_8088_up": False, "udp_8155_up": False,
    "surgical_phase": "LOCALIZATION", "who_checklist_ok": True,
    "joint_angles_deg": [0.0, 14.5, -22.0, 8.4, 0.0, 31.2],
    "ext_force_mn": 0.0, "force_limit_mn": 25.0,
    "target_offset_mm": {"x": 12.4, "y": -4.8, "z": 18.2},
    "target_preset": "STN-L", "source_bridge": "8323_8080_FUSION"
}

def get_json(url, timeout=0.7):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return json.loads(r.read().decode(errors="ignore"))
    except Exception:
        return None

def port_open(port):
    try:
        with socket.create_connection(("localhost", port), timeout=0.35):
            return True
    except Exception:
        return False

def poll_loop():
    udp = None
    try:
        udp = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        udp.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        udp.bind(("localhost", 8155))
        udp.setblocking(False)
    except Exception:
        if udp:
            try: udp.close()
            except Exception: pass
        udp = None

    tick = 0
    while True:
        try:
            d83 = get_json("http://localhost:8323/cellular-ai") or {}
            stab = float(d83.get("stability_pct", 0.0))
            rssi = float(d83.get("rssi_dbm", -90.0))
            ram_mb = int(d83.get("ram_mb", 0))
            temp_c = float(d83.get("temp_c", 32.0))
            conical = d83.get("conical") if isinstance(d83.get("conical"), dict) else {}
            flux_hz = float(conical.get("flux_hz", 122.5))
            phase_deg = float(conical.get("phase_deg", 0.0))
            apex_z = float(conical.get("apex_z", 3.45))
            base_r = float(conical.get("base_r", 0.98))
            c_lock = bool(conical.get("lock", True))
            slant = math.hypot(apex_z, base_r)
            omega_sr = round(2.0 * math.pi * (1.0 - (apex_z / max(0.1, slant))), 3)
            phase_err = abs(((phase_deg + 180.0) % 360.0) - 180.0)
            coherence = round(max(10.0, min(99.9, (100.0 - phase_err * 0.15) * (1.0 if c_lock else 0.72))), 1)
            v_count = int(d83.get("vault_count", 0))

            ports_map = d83.get("ports") if isinstance(d83.get("ports"), dict) else {}
            p80 = bool(ports_map.get("8080")) or port_open(8080)
            nodes = sum(1 for v in ports_map.values() if v) if ports_map else (1 if p80 else 0)

            cpu, ram = 15.0, 40.0
            try:
                with open("/proc/loadavg") as f:
                    cpu = min(100.0, round((float(f.read().split()[0]) / max(1, os.cpu_count() or 4)) * 100.0, 1))
                with open("/proc/meminfo") as f:
                    m = {l.split()[0].rstrip(":"): float(l.split()[1]) for l in f if len(l.split()) >= 2}
                if m.get("MemTotal", 0) > 0:
                    ram = round(((m["MemTotal"] - m.get("MemAvailable", m.get("MemFree", 0))) / m["MemTotal"]) * 100.0, 1)
            except Exception:
                pass

            d88 = get_json("http://localhost:8088/api/telemetry") or get_json("http://localhost:8088/telemetry")
            hub_up = isinstance(d88, dict)
            if hub_up:
                STATE["surgical_phase"] = d88.get("phase", d88.get("surgical_phase", STATE["surgical_phase"]))
                STATE["who_checklist_ok"] = bool(d88.get("checklist_ok", d88.get("who_checklist_ok", True)))
                STATE["joint_angles_deg"] = d88.get("joints", d88.get("joint_angles_deg", STATE["joint_angles_deg"]))
                STATE["ext_force_mn"] = float(d88.get("force_mn", d88.get("tip_force_mn", 0.0)))
                STATE["source_bridge"] = "PORT_8088_HUB"

            udp_up = False
            if udp:
                try:
                    pkt = json.loads(udp.recvfrom(4096)[0].decode(errors="ignore"))
                    udp_up = True
                    STATE["joint_angles_deg"] = pkt.get("joints", pkt.get("joint_angles_deg", STATE["joint_angles_deg"]))
                    STATE["ext_force_mn"] = float(pkt.get("force_mn", pkt.get("tip_force_mn", 0.0)))
                    STATE["source_bridge"] = "UDP_8155_ROS2"
                except Exception:
                    pass

            if not hub_up and not udp_up:
                STATE["source_bridge"] = "8323_MESH_FUSION"

            gain = STATE["manual_gain"]
            thermal_guard = 1.0 if temp_c < 40.0 else max(0.7, 1.0 - (temp_c - 40.0) * 0.03)
            fusion = round(((stab * 0.50) + ((min(100.0, 60.0 + nodes * 6.0) if p80 else 0.0) * 0.25) + (max(0.0, 100.0 - (cpu + ram) * 0.5) * 0.25)) * thermal_guard, 1)
            energy = round(min(100.0, fusion * gain), 1)

            STATE.update({
                "link": d83.get("link", "8323_WAIT"), "rssi_dbm": rssi, "stability_pct": stab,
                "horizon_60s": d83.get("horizon_60s", "HOLD"), "rx_mb": d83.get("rx_mb", 0.0),
                "port_8080_up": p80, "active_nodes": nodes, "cpu_pct": cpu, "ram_pct": ram,
                "ram_mb": ram_mb, "temp_c": temp_c, "flux_hz": flux_hz, "phase_deg": phase_deg, "apex_z": apex_z, "base_r": base_r, "conical_lock": c_lock, "omega_sr": omega_sr, "coherence_pct": coherence, "vault_count": v_count,
                "fusion_score": fusion, "core_energy": energy,
                "servo_torque": round(max(12.0, ((120.0 + rssi) * 1.1 + fusion * 0.6) * gain), 1),
                "rot_speed": round(0.008 + (energy / 100.0) * 0.032, 4),
                "stance": "OVERDRIVE" if energy >= 80 else ("LOCK" if energy >= 55 else "STABILIZE"),
                "hub_8088_up": hub_up, "udp_8155_up": udp_up
            })
            EVENT.set()
            EVENT.clear()
        except Exception:
            pass
        tick += 1
        shield = STATE.get("ram_pct", 0.0) >= 84.0
        STATE["ram_shield"] = shield
        if shield or tick % 3 == 0:
            gc.collect()
        time.sleep(6.0 if shield else 3.5)

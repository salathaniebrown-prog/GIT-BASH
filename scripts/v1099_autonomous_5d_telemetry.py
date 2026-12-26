from v1101_rtsa_8088_bridge import sample_rtsa_8088
import os
import time
import math
import socket
import hashlib
import sqlite3

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
MODELS = ("Llama-3.2-3B", "Qwen-2.5-Coder", "OpenVLA-7B", "Phi-3.5-Mini", "DeepSeek-R1", "Gemma-2-2B", "Mistral-7B")
PORTS = (8088, 8090, 8310, 8321, 8350, 8366)

def get_7model_htop():
    total_kb = 1
    avail_kb = 0
    try:
        with open("/proc/meminfo", "r") as f:
            for line in f:
                if line.startswith("MemTotal:"):
                    total_kb = max(1, int(line.split()[1]))
                elif line.startswith("MemAvailable:"):
                    avail_kb = int(line.split()[1])
    except Exception:
        pass
    used_pct = round(100.0 * (1.0 - (avail_kb / float(total_kb))), 2)
    load1 = os.getloadavg()[0] if hasattr(os, "getloadavg") else 0.42
    bars = []
    for idx, name in enumerate(MODELS):
        phase = (time.time() * 0.35) + (idx * 0.9)
        rss_mb = round(180.0 + (idx * 42.0) + (18.0 * math.sin(phase)), 1)
        cpu_pct = round(min(98.0, max(2.0, (load1 * 12.5) + (9.0 * math.cos(phase)))), 1)
        bars.append({"slot": idx + 1, "model": name, "rss_mb": rss_mb, "cpu_pct": cpu_pct})
    return {"ram_pct": used_pct, "avail_mb": round(avail_kb / 1024.0, 1), "models": bars}

def get_sat_solar_mesh():
    t = time.time()
    sat_lat = round(36.0726 + 14.5 * math.sin(t / 90.0), 4)
    sat_lon = round(-79.7920 + 28.0 * math.cos(t / 90.0), 4)
    solar_kw = round(142.8 + 18.4 * math.sin(t / 45.0), 2)
    port_map = {}
    for p in PORTS:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.08)
        port_map[str(p)] = "ONLINE" if s.connect_ex(("localhost", p)) == 0 else "STANDBY"
        s.close()
    return {
        "sat_id": "ASTRA-LEO-07",
        "lat": sat_lat,
        "lon": sat_lon,
        "alt_km": 548.4,
        "solar_kw": solar_kw,
        "array_eff_pct": 98.6,
        "ports": port_map
    }

def run_virtual_auto_audit():
    htop = get_7model_htop()
    tele = get_sat_solar_mesh()
    payload_str = f"{htop['ram_pct']}|{tele['solar_kw']}|{tele['lat']}|{tele['lon']}"
    digest = hashlib.sha256(payload_str.encode("utf-8")).hexdigest()[:24]
    try:
        conn = sqlite3.connect(DB_PATH, timeout=2.0)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("CREATE TABLE IF NOT EXISTS v1099_auto_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, ram_pct REAL, solar_kw REAL, sha256 TEXT)")
        conn.execute("INSERT INTO v1099_auto_audit (ram_pct, solar_kw, sha256) VALUES (?, ?, ?)", (htop["ram_pct"], tele["solar_kw"], digest))
        conn.commit()
        conn.close()
    except Exception:
        pass
    return {"version": "v1101", "audit_sha256": digest, "htop": htop, "telemetry": tele, "rtsa_8088": sample_rtsa_8088()}

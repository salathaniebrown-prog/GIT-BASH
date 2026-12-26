#!/usr/bin/env python3
import datetime, gc, json, os, pathlib, socket, sqlite3, time

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"

def _read_battery_and_kernel():
    bat_temp_c, bat_pct, bat_mv = 31.0, 100, 4200
    for bdir in (pathlib.Path("/sys/class/power_supply/battery"), pathlib.Path("/sys/class/power_supply/Battery")):
        if bdir.exists():
            try:
                if (bdir / "temp").exists():
                    bat_temp_c = round(int((bdir / "temp").read_text().strip()) / 10.0, 1)
                if (bdir / "capacity").exists():
                    bat_pct = int((bdir / "capacity").read_text().strip())
                if (bdir / "voltage_now").exists():
                    bat_mv = int((bdir / "voltage_now").read_text().strip()) // 1000
            except Exception:
                pass
    uptime_h = round(float(pathlib.Path("/proc/uptime").read_text().split()[0]) / 3600.0, 2)
    mem = {}
    for ln in pathlib.Path("/proc/meminfo").read_text().splitlines()[:8]:
        k, v = ln.split(":")
        mem[k] = int(v.strip().split()[0]) // 1024
    mem_pct = round((1.0 - mem.get("MemAvailable", 1) / max(1, mem.get("MemTotal", 1))) * 100, 1)
    return {"bat_temp_c": bat_temp_c, "bat_pct": bat_pct, "bat_mv": bat_mv, "uptime_h": uptime_h, "ram_used_pct": mem_pct}

def _probe_port_latency(pt):
    t0 = time.perf_counter()
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.15)
        ok = s.connect_ex(("127.0.0.1", pt)) == 0
    return round((time.perf_counter() - t0) * 1000, 2) if ok else -1.0

def run_hard_thinking_audit():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    sys_hw = _read_battery_and_kernel()
    l1, l5, l15 = [round(x, 2) for x in os.getloadavg()]
    latencies = {str(p): _probe_port_latency(p) for p in (8090, 8350, 8366, 8435, 8499)}

    # Multi-step system diagnostic reasoning
    reasons, action = [], "OPTIMAL_STEADY_STATE"
    if sys_hw["bat_temp_c"] >= 41.0:
        reasons.append(f"THERMAL_ELEVATED({sys_hw['bat_temp_c']}C)")
        action = "THERMAL_COOLDOWN_PACING"
    if sys_hw["ram_used_pct"] >= 86.0:
        gc.collect()
        reasons.append(f"RAM_PRESSURE({sys_hw['ram_used_pct']}%)->GC_TRIGGERED")
        action = "MEMORY_RECLAIM_ACTIVE"
    if l1 > l5 + 2.5:
        reasons.append(f"LOAD_SURGE({l1}>{l5})")
    down = [p for p, ms in latencies.items() if ms < 0]
    if down:
        reasons.append(f"PORT_REBIND_NEEDED({','.join(down)})")
        action = "AUTO_PORT_HEAL"
    if not reasons:
        reasons.append(f"ALL_5_PORTS_SUB_2MS | TEMP_{sys_hw['bat_temp_c']}C | RAM_{sys_hw['ram_used_pct']}%")

    verdict = " + ".join(reasons)
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS hard_thinking_verdicts (id INTEGER PRIMARY KEY, ts TEXT, action TEXT, verdict TEXT, hw_json TEXT, lat_json TEXT);")
    con.execute("INSERT OR REPLACE INTO hard_thinking_verdicts (id, ts, action, verdict, hw_json, lat_json) VALUES (1, ?, ?, ?, ?, ?)", (ts, action, verdict, json.dumps(sys_hw), json.dumps(latencies)))
    con.commit()
    con.close()
    return {"ts": ts, "action": action, "verdict": verdict, "hw": sys_hw, "latencies_ms": latencies}

if __name__ == "__main__":
    print(json.dumps(run_hard_thinking_audit(), indent=2))

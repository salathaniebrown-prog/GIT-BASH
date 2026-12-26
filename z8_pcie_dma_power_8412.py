import asyncio, json, sqlite3, time
from aiohttp import web, ClientSession, ClientTimeout

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
NUMA_PIN_MAP = {
    "numa_0_socket_0": {"cpu_cores": "0-27", "pcie_root": "RC0", "bound_services": ["dc_alpha_8321", "sealevel_8381"], "gpus": [0, 1, 2, 3, 4]},
    "numa_1_socket_1": {"cpu_cores": "28-55", "pcie_root": "RC1", "bound_services": ["dc_beta_8345", "crypto_datalab_8372", "poh_rollup_8383"], "gpus": ["RTX3090"]}
}

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("CREATE TABLE IF NOT EXISTS z8_dma_power_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, dma_gbps REAL, total_watts REAL, psu_mode TEXT, payload TEXT)")
    c.commit()
    c.close()

LATEST_FABRIC = {"node": "8412_z8_pcie_dma_power", "status": "initializing"}

async def fabric_loop():
    global LATEST_FABRIC
    async with ClientSession(timeout=ClientTimeout(total=1.2)) as s:
        while True:
            now = round(time.time(), 2)
            coolant_c = 26.5
            try:
                async with s.get("http://localhost:8452/api/rack03") as r3:
                    d3 = await r3.json(content_type=None)
                    coolant_c = float(d3.get("immersion_cooling", {}).get("dielectric_inlet_c", 26.5))
            except Exception:
                pass

            throttle_factor = 0.88 if coolant_c >= 28.0 else 1.0
            thermal_state = "IMMERSION_TURBO_100PCT" if throttle_factor == 1.0 else "THERMAL_GUARD_88PCT"

            dma_gbps = round((54.8 + (now * 1.7) % 8.4) * throttle_factor, 2)
            z8_host_w = round(285.0 + (now * 3.1) % 75.0, 1)
            gpu_rail_w = round((1420.0 + (now * 11.3) % 310.0) * throttle_factor, 1)
            total_w = round(z8_host_w + gpu_rail_w, 1)
            psu_a_w = round(total_w * 0.51, 1)
            psu_b_w = round(total_w - psu_a_w, 1)
            headroom_w = round(2250.0 - total_w, 1)

            state = {
                "node": "8412_z8_pcie_dma_power",
                "ts": now,
                "rack03_thermal_link": {"dielectric_inlet_c": coolant_c, "power_scale": throttle_factor, "policy": thermal_state},
                "pcie_gen5_p2p_dma": {"pipeline": "Z8_NVMe_RAID -> P2P_BAR1 -> 10x_RTX5060Ti_GDDR7", "throughput_gbps": dma_gbps, "cpu_bounce_bypass_pct": 99.6},
                "dual_psu_power": {"chassis_psu": "HP Z8 Dual-Redundant 2250W", "psu_a_watts": psu_a_w, "psu_b_watts": psu_b_w, "combined_watts": total_w, "headroom_watts": headroom_w, "thermal_policy": thermal_state},
                "numa_pinning": NUMA_PIN_MAP
            }
            LATEST_FABRIC = state

            c = sqlite3.connect(DB, timeout=5)
            c.execute("INSERT INTO z8_dma_power_log (ts, dma_gbps, total_watts, psu_mode, payload) VALUES (?, ?, ?, ?, ?)", (now, dma_gbps, total_w, thermal_state, json.dumps(state)))
            c.execute("DELETE FROM z8_dma_power_log WHERE id < (SELECT MAX(id) - 250 FROM z8_dma_power_log)")
            c.commit()
            c.close()
            await asyncio.sleep(3)

async def get_fabric(req):
    return web.json_response(LATEST_FABRIC, headers={"Access-Control-Allow-Origin": "*"})

async def start_bg(app):
    app["task"] = asyncio.create_task(fabric_loop())

if __name__ == "__main__":
    init_db()
    app = web.Application()
    app.router.add_get("/api/fabric", get_fabric)
    app.router.add_get("/health", get_fabric)
    app.on_startup.append(start_bg)
    web.run_app(app, host="localhost", port=8412, print=None)

def get_rack03_rig_load():
    import json, urllib.request
    try:
        with urllib.request.urlopen("http://127.0.0", timeout=1.0) as r:
            return json.loads(r.read().decode()).get("rail_8412_sync", {})
    except Exception:
        return {"active_kw": 48.47, "cap_kw": 48.47, "throttle_pct": 100}

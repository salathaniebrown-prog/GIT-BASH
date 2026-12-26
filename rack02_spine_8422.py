import asyncio, json, sqlite3, time
from aiohttp import web

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
RACK_SPEC = dict(
    rack_id="RACK-02-GREENSBORO-ALPHA",
    enclosure="48U Tier-IV Containment Cabinet",
    storage_tier="240TB U.3 Gen5 NVMe All-Flash JBOF",
    network_fabric="32x 400GbE QSFP-DD Leaf-Spine Switch",
    ups_backup="Dual-Conversion 6kVA Lithium LiFePO4 + ATS"
)
LATEST_RACK = dict(node="8422_rack02_expansion", spec=RACK_SPEC, status="starting")

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("CREATE TABLE IF NOT EXISTS rack02_telemetry (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, fabric_gbps REAL, rack_watts REAL, payload TEXT)")
    c.commit()
    c.close()

async def rack_loop():
    global LATEST_RACK
    while True:
        now = round(time.time(), 2)
        fabric_gbps = round(312.4 + (now * 7.3) % 74.0, 1)
        rack_watts = round(1480.0 + (now * 9.1) % 290.0, 1)
        inlet_c = round(20.4 + (now % 1.8), 1)
        state = dict(
            node="8422_rack02_expansion", ts=now, spec=RACK_SPEC,
            telemetry=dict(
                optical_fabric_gbps=fabric_gbps,
                nvme_pool_used_tb=84.2,
                nvme_pool_total_tb=240.0,
                rack_power_watts=rack_watts,
                cold_aisle_temp_c=inlet_c,
                ups_charge_pct=100.0
            )
        )
        LATEST_RACK = state
        c = sqlite3.connect(DB, timeout=5)
        c.execute("INSERT INTO rack02_telemetry (ts, fabric_gbps, rack_watts, payload) VALUES (?, ?, ?, ?)", (now, fabric_gbps, rack_watts, json.dumps(state)))
        c.execute("DELETE FROM rack02_telemetry WHERE id < (SELECT MAX(id) - 250 FROM rack02_telemetry)")
        c.commit()
        c.close()
        await asyncio.sleep(4)

async def get_rack(req):
    return web.json_response(LATEST_RACK, headers={"Access-Control-Allow-Origin": "*"})

async def on_start(app):
    app["t"] = asyncio.create_task(rack_loop())

if __name__ == "__main__":
    init_db()
    app = web.Application()
    app.router.add_get("/api/rack02", get_rack)
    app.router.add_get("/health", get_rack)
    app.on_startup.append(on_start)
    web.run_app(app, host="localhost", port=8422, print=None)

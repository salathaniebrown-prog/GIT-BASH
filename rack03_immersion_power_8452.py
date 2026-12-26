import asyncio, json, sqlite3, time
from aiohttp import web

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
SPEC = dict(
    rack_id="RACK-03-IMMERSION-MICROGRID",
    location="Greensboro, NC (Piedmont Zone-A)",
    cooling="2-Phase Dielectric Immersion Tank + Dry Cooler Loop",
    power_ats="Dual-Bus 480V/208V ATS (Grid + 120kWh LiFePO4 + Microgrid)"
)
LATEST = dict(node="8452_rack03_immersion_power", spec=SPEC, status="starting")

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("CREATE TABLE IF NOT EXISTS rack03_telemetry (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, coolant_c REAL, pue REAL, grid_kw REAL, payload TEXT)")
    c.commit()
    c.close()

async def loop():
    global LATEST
    while True:
        now = round(time.time(), 2)
        coolant_in_c = round(26.2 + (now % 1.9), 2)
        coolant_out_c = round(coolant_in_c + 6.4, 2)
        flow_lpm = round(42.5 + (now * 0.7) % 4.5, 1)
        pue = round(1.038 + (now % 0.014), 3)
        it_load_kw = round(7.38 + (now % 0.45), 2)
        facility_kw = round(it_load_kw * pue, 2)
        solar_offset_kw = round(2.15 + (now % 0.65), 2)
        net_grid_kw = round(facility_kw - solar_offset_kw, 2)

        state = dict(
            node="8452_rack03_immersion_power", ts=now, spec=SPEC,
            immersion_cooling=dict(
                dielectric_inlet_c=coolant_in_c,
                dielectric_outlet_c=coolant_out_c,
                pump_flow_lpm=flow_lpm,
                facility_pue=pue,
                leak_sensor="DRY_NOMINAL"
            ),
            microgrid_ats=dict(
                active_bus="BUS_A_DUKE_CAROLINAS + SOLAR_ASSIST",
                it_load_kw=it_load_kw,
                total_facility_kw=facility_kw,
                solar_microgrid_kw=solar_offset_kw,
                net_utility_draw_kw=net_grid_kw,
                battery_soc_pct=99.4
            )
        )
        LATEST = state
        c = sqlite3.connect(DB, timeout=5)
        c.execute("INSERT INTO rack03_telemetry (ts, coolant_c, pue, grid_kw, payload) VALUES (?, ?, ?, ?, ?)", (now, coolant_in_c, pue, net_grid_kw, json.dumps(state)))
        c.execute("DELETE FROM rack03_telemetry WHERE id < (SELECT MAX(id) - 250 FROM rack03_telemetry)")
        c.commit()
        c.close()
        await asyncio.sleep(4)

async def get_rack03(req):
    return web.json_response(LATEST, headers={"Access-Control-Allow-Origin": "*"})

async def on_start(app):
    app["t"] = asyncio.create_task(loop())

if __name__ == "__main__":
    init_db()
    app = web.Application()
    app.router.add_get("/api/rack03", get_rack03)
    app.router.add_get("/health", get_rack03)
    app.on_startup.append(on_start)
    web.run_app(app, host="localhost", port=8452, print=None)

import asyncio, time
from aiohttp import web

LATEST_Z8 = dict(node="8410_hp_z8", status="starting")

async def z8_loop():
    global LATEST_Z8
    while True:
        now = round(time.time(), 2)
        s0 = round(44.0 + (now * 2.1) % 34.0, 1)
        s1 = round(41.0 + (now * 1.8) % 36.0, 1)
        ecc = round(192.4 + (now * 3.9) % 54.0, 1)
        LATEST_Z8 = dict(
            node="8410_hp_z8", ts=now,
            numa=dict(socket_0=dict(load_pct=s0), socket_1=dict(load_pct=s1)),
            memory=dict(ecc_ddr5_gb=512, bandwidth_gbps=ecc)
        )
        await asyncio.sleep(3)

async def get_z8(req):
    return web.json_response(LATEST_Z8, headers={"Access-Control-Allow-Origin": "*"})

async def on_start(app):
    app["t"] = asyncio.create_task(z8_loop())

if __name__ == "__main__":
    app = web.Application()
    app.router.add_get("/api/z8", get_z8)
    app.router.add_get("/health", get_z8)
    app.on_startup.append(on_start)
    web.run_app(app, host="localhost", port=8410, print=None)

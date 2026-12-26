import asyncio, sqlite3, time
from aiohttp import web, ClientSession, ClientTimeout

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
DCS = dict(
    dc_alpha="http://127.0.0.1:8321",
    dc_beta="http://127.0.0.1:8345"
)
CRYPTO_URL = "http://127.0.0.1:8372"

async def probe_dc(session, name, url):
    t0 = time.perf_counter()
    try:
        async with session.get(url) as r:
            ms = round((time.perf_counter() - t0) * 1000, 2)
            return name, dict(online=r.status < 500, rtt_ms=ms, code=r.status, url=url)
    except Exception as e:
        return name, dict(online=False, rtt_ms=9999.0, err=str(e), url=url)

async def select_primary():
    async with ClientSession(timeout=ClientTimeout(total=1.2)) as s:
        res = await asyncio.gather(
            probe_dc(s, "dc_alpha", DCS.get("dc_alpha")),
            probe_dc(s, "dc_beta", DCS.get("dc_beta"))
        )
        dc_map = dict(res)
        online_dcs = list(item for item in res if item[1].get("online"))
        if online_dcs:
            best = min(online_dcs, key=lambda item: item[1].get("rtt_ms", 9999.0))
            primary_name, primary_info = best[0], best[1]
        else:
            primary_name, primary_info = "dc_alpha", dc_map.get("dc_alpha")

        try:
            async with s.get(CRYPTO_URL) as cr:
                crypto_up = cr.status < 500
        except Exception:
            crypto_up = False

    return primary_name, primary_info, dc_map, crypto_up

async def overview(request):
    primary_name, primary_info, dc_map, crypto_up = await select_primary()
    try:
        c = sqlite3.connect(DB, timeout=5)
        c.execute("PRAGMA journal_mode=WAL;")
        cnt = c.execute("SELECT COUNT(*) FROM x402_settlements").fetchone()[0]
        c.close()
    except Exception:
        cnt = 0

    return web.json_response(dict(
        ts=round(time.time(), 2),
        primary_dc=primary_name,
        primary_url=primary_info.get("url"),
        failover_mode="auto_lowest_rtt",
        datacenters=dc_map,
        crypto_lab=dict(online=crypto_up, url=CRYPTO_URL),
        x402_settled_total=cnt
    ), headers=dict([("Access-Control-Allow-Origin", "*")]))

async def route_active_dc(request):
    _, primary_info, _, _ = await select_primary()
    raise web.HTTPFound(primary_info.get("url"))

async def route_crypto(request):
    raise web.HTTPFound(CRYPTO_URL)

app = web.Application()
app.router.add_get("/", overview)
app.router.add_get("/dc", route_active_dc)
app.router.add_get("/dc/active", route_active_dc)
app.router.add_get("/crypto", route_crypto)

if __name__ == "__main__":
    web.run_app(app, host="127.0.0.1", port=8098, print=None)

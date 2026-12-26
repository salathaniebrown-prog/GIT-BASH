import asyncio, csv, datetime, json, sqlite3, time
from pathlib import Path
from aiohttp import web
from asic_chain_reader import WALLET, read_treasury, read_asic_8385

BASE_DIR = Path("/data/data/com.termux/files/home/projects/GIT-BASH")
DB = str(BASE_DIR / "astra_datalab.db")
EXPORTS = BASE_DIR / "exports"
EXPORTS.mkdir(exist_ok=True)
RATE_KWH = 0.112

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("CREATE TABLE IF NOT EXISTS revenue_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, source_type TEXT, units_processed REAL, gross_usd REAL, power_cost_usd REAL, net_usd REAL, payout_wallet TEXT)")
    c.commit()
    c.close()

def export_tax():
    tag = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    csv_f = EXPORTS / f"astra_tax_{tag}.csv"
    c = sqlite3.connect(DB, timeout=10)
    rows = c.execute("SELECT id, ts, source_type, units_processed, gross_usd, power_cost_usd, net_usd, payout_wallet FROM revenue_ledger ORDER BY id ASC").fetchall()
    c.close()
    gross = round(sum(r[4] for r in rows), 4)
    pwr = round(sum(r[5] for r in rows), 4)
    net = round(sum(r[6] for r in rows), 4)
    with open(csv_f, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "utc", "source", "units", "gross_usd", "power_usd", "net_usd", "wallet"])
        for r in rows:
            w.writerow([r[0], datetime.datetime.fromtimestamp(r[1], tz=datetime.timezone.utc).isoformat(), r[2], r[3], f"{r[4]:.6f}", f"{r[5]:.6f}", f"{r[6]:.6f}", r[7]])
    for old in sorted(EXPORTS.glob("astra_tax_*.csv"), key=lambda p: p.stat().st_mtime, reverse=True)[3:]:
        old.unlink(missing_ok=True)
    return dict(status="EXPORT_OK", jurisdiction="US / North Carolina", record_count=len(rows), gross_compute_income_usd=gross, deductible_power_expense_usd=pwr, net_taxable_income_usd=net, csv_path=str(csv_f))

LATEST = dict(node="8414_revenue", status="starting")

async def loop():
    global LATEST
    tick, mc = 0, dict(base_eth=0.0, base_usdc=0.0, eth_l1=0.0, btc_btc=0.0)
    while True:
        now = round(time.time(), 2)
        if tick % 10 == 0:
            mc = await asyncio.to_thread(read_treasury)
        asic = await asyncio.to_thread(read_asic_8385, RATE_KWH)
        tick += 1
        g_gross, g_pwr = 2.40, round(1.74 * RATE_KWH, 3)
        tot_gross = round(g_gross + asic["hourly_gross_usd"], 3)
        tot_pwr = round(g_pwr + asic["hourly_power_usd"], 3)
        tot_net = round(tot_gross - tot_pwr, 3)
        hr = 6.0 / 3600.0
        c = sqlite3.connect(DB, timeout=5)
        c.execute("INSERT INTO revenue_ledger VALUES (NULL, ?, ?, ?, ?, ?, ?, ?)", (now, "GPU+ASIC_METER", round(10 + asic["total_ths"], 2), round(tot_gross * hr, 6), round(tot_pwr * hr, 6), round(tot_net * hr, 6), WALLET))
        paid = c.execute("SELECT COUNT(*) FROM revenue_ledger WHERE source_type LIKE 'X402_PAID_API:%'").fetchone()[0]
        c.execute("DELETE FROM revenue_ledger WHERE id < (SELECT MAX(id) - 500 FROM revenue_ledger)")
        c.commit()
        c.close()
        LATEST = dict(ts=now, payout_wallet=WALLET, x402_client_paid_count=paid, multichain_treasury=mc, asic_mining_8385=asic, unit_economics=dict(gpu_hourly_net_usd=round(g_gross - g_pwr, 3), hourly_net_margin_usd=tot_net))
        await asyncio.sleep(6)

async def rev_ep(req):
    return web.json_response(LATEST, headers={"Access-Control-Allow-Origin": "*"})

async def tax_ep(req):
    return web.json_response(await asyncio.to_thread(export_tax), headers={"Access-Control-Allow-Origin": "*"})

async def on_start(app):
    app["t"] = asyncio.create_task(loop())

if __name__ == "__main__":
    init_db()
    app = web.Application()
    app.router.add_get("/api/revenue", rev_ep)
    app.router.add_get("/api/tax/export", tax_ep)
    app.router.add_get("/health", rev_ep)
    app.on_startup.append(on_start)
    web.run_app(app, host="localhost", port=8414, print=None)

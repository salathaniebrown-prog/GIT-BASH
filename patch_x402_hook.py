from pathlib import Path

agent_file = Path("vdc_cdp_x402_agent.py")
hook_snippet = """
import sqlite3 as _sq, time as _tm
def log_x402_settlement(endpoint, batch_size=1024, status=200):
    try:
        _c = _sq.connect("/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db", timeout=5)
        _c.execute("PRAGMA journal_mode=WAL;")
        _c.execute("CREATE TABLE IF NOT EXISTS x402_settlements (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, endpoint TEXT, batch_size INTEGER, status INTEGER)")
        _c.execute("INSERT INTO x402_settlements (ts, endpoint, batch_size, status) VALUES (?, ?, ?, ?)", (_tm.time(), str(endpoint), int(batch_size), int(status)))
        _c.commit()
        _c.close()
    except Exception:
        pass
"""

if agent_file.exists():
    txt = agent_file.read_text()
    if "log_x402_settlement" not in txt:
        txt = hook_snippet + "\n" + txt
        txt = txt.replace('"status": 200', '"status": 200, "db_logged": log_x402_settlement(target_url if "target_url" in locals() else "/api/settle", 1024, 200)')
        agent_file.write_text(txt)

hud_file = Path("vdc_cockpit_hud.js")
hud_ticker = """
setInterval(async () => {
  try {
    const r = await fetch("http://localhost:8406/x402/stats");
    const d = await r.json();
    let el = document.getElementById("x402-live-badge");
    if (!el) {
      el = document.createElement("div");
      el.id = "x402-live-badge";
      el.style.cssText = "position:fixed;top:10px;right:12px;z-index:99999;background:#07131f;color:#00ffcc;border:1px solid #00ffcc55;padding:5px 10px;font:11px monospace;border-radius:4px;";
      document.body.appendChild(el);
    }
    el.textContent = `x402 SETTLED: ${d.tx_settled} | PoH BATCHED: ${d.poh_items_batched} | SEALEVEL PEAK: ${d.sealevel_peak_tps} TPS`;
  } catch (e) {}
}, 2000);
"""
if hud_file.exists() and "x402-live-badge" not in hud_file.read_text():
    hud_file.write_text(hud_file.read_text() + "\n" + hud_ticker)

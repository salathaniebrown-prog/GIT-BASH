import os, time, json, sqlite3, socket
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
ENV_FILE = Path.home() / ".astra_sentinel.env"
DB_PATH = BASE / "astra_datalab.db"

def load_sentinel_env():
    cfg = {
        "COINBASE_API_KEY": os.environ.get("COINBASE_API_KEY", "").strip(),
        "COINBASE_API_SECRET": os.environ.get("COINBASE_API_SECRET", "").strip(),
        "COINBASE_SANDBOX_MODE": os.environ.get("COINBASE_SANDBOX_MODE", "true").strip(),
    }
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            if k in cfg and not cfg[k]:
                cfg[k] = v.strip().strip('"').strip("'")
    if "\\n" in cfg["COINBASE_API_SECRET"]:
        cfg["COINBASE_API_SECRET"] = cfg["COINBASE_API_SECRET"].replace("\\n", "\n")
    return cfg

def record_sync_event(ts, mode, status, btc_price, account_count):
    if not DB_PATH.exists():
        return
    conn = sqlite3.connect(str(DB_PATH), timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute(
        "CREATE TABLE IF NOT EXISTS coinbase_vm_sync_ledger ("
        "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, vm_host TEXT, "
        "mode TEXT, status TEXT, btc_usd REAL, accounts INTEGER)"
    )
    conn.execute(
        "INSERT INTO coinbase_vm_sync_ledger (ts, vm_host, mode, status, btc_usd, accounts) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        (ts, socket.gethostname(), mode, status, btc_price, account_count),
    )
    conn.execute(
        "DELETE FROM coinbase_vm_sync_ledger WHERE id NOT IN ("
        "SELECT id FROM coinbase_vm_sync_ledger ORDER BY id DESC LIMIT 500)"
    )
    conn.commit()
    conn.close()

def sync_coinbase_vm():
    ts = int(time.time())
    cfg = load_sentinel_env()
    api_key = cfg["COINBASE_API_KEY"]
    api_secret = cfg["COINBASE_API_SECRET"]
    sandbox = cfg["COINBASE_SANDBOX_MODE"].lower() == "true"

    try:
        from coinbase.rest import RESTClient
        sdk_installed = True
    except ImportError:
        sdk_installed = False

    if not sdk_installed:
        res = {
            "ok": False,
            "ts": ts,
            "vm_host": socket.gethostname(),
            "status": "SDK_MISSING",
            "hint": "Run: pip install coinbase-advanced-py",
        }
        record_sync_event(ts, "UNINITIALIZED", "SDK_MISSING", 0.0, 0)
        return res

    if not api_key or not api_secret:
        res = {
            "ok": True,
            "ts": ts,
            "vm_host": socket.gethostname(),
            "sdk": "coinbase-advanced-py",
            "mode": "SANDBOX" if sandbox else "LIVE",
            "status": "AWAITING_CDP_KEYS",
            "key_configured": False,
            "env_file": str(ENV_FILE),
        }
        record_sync_event(ts, res["mode"], "AWAITING_CDP_KEYS", 0.0, 0)
        return res

    try:
        base_url = "https://coinbase.com" if sandbox else "https://coinbase.com"
        client = RESTClient(api_key=api_key, api_secret=api_secret, base_url=base_url)
        accts = client.get_accounts(limit=25)
        acct_list = getattr(accts, "accounts", []) or []
        product = client.get_product("BTC-USD")
        btc_price = float(getattr(product, "price", 0.0) or 0.0)

        res = {
            "ok": True,
            "ts": ts,
            "vm_host": socket.gethostname(),
            "sdk": "coinbase-advanced-py",
            "mode": "SANDBOX" if sandbox else "LIVE",
            "status": "CONNECTED_SYNCED",
            "key_configured": True,
            "btc_usd": btc_price,
            "account_count": len(acct_list),
        }
        record_sync_event(ts, res["mode"], "CONNECTED_SYNCED", btc_price, len(acct_list))
        return res
    except Exception as exc:
        res = {
            "ok": False,
            "ts": ts,
            "vm_host": socket.gethostname(),
            "status": "AUTH_OR_NETWORK_ERROR",
            "error": str(exc)[:180],
        }
        record_sync_event(ts, "ERROR", "AUTH_OR_NETWORK_ERROR", 0.0, 0)
        return res

if __name__ == "__main__":
    print(json.dumps(sync_coinbase_vm(), indent=2))

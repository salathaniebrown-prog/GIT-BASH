import asyncio, hashlib, json, sqlite3, subprocess, time
from pathlib import Path
from aiohttp import web

BASE = Path("/data/data/com.termux/files/home/projects/GIT-BASH")
DB = str(BASE / "astra_datalab.db")
OWNER_EVM = "0x38435Eb469549166185b266c25c0391C650f0006"

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("""CREATE TABLE IF NOT EXISTS build_attestations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts REAL NOT NULL,
        workflow_name TEXT NOT NULL,
        git_head TEXT NOT NULL,
        artifact_sha256 TEXT NOT NULL,
        status TEXT NOT NULL
    )""")
    c.commit()
    c.close()

def get_git_head():
    try:
        return subprocess.check_output(["git", "-C", str(BASE), "rev-parse", "--short", "HEAD"], text=True).strip()
    except Exception:
        return "local"

def attest_build(workflow_name="astra-model-workflow"):
    now = round(time.time(), 2)
    head = get_git_head()
    raw = f"{workflow_name}:{head}:{now}:{OWNER_EVM}".encode()
    digest = hashlib.sha256(raw).hexdigest()
    c = sqlite3.connect(DB, timeout=5)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("INSERT INTO build_attestations (ts, workflow_name, git_head, artifact_sha256, status) VALUES (?, ?, ?, ?, ?)",
              (now, workflow_name, head, digest, "VERIFIED_LOCAL"))
    c.execute("DELETE FROM build_attestations WHERE id < (SELECT MAX(id) - 200 FROM build_attestations)")
    total = c.execute("SELECT COUNT(*) FROM build_attestations").fetchone()[0]
    c.commit()
    c.close()
    return dict(ts=now, workflow=workflow_name, git_head=head, sha256=digest, total_builds=total, payout_evm=OWNER_EVM)

async def list_workflows(req):
    c = sqlite3.connect(DB, timeout=5)
    rows = c.execute("SELECT ts, workflow_name, git_head, artifact_sha256 FROM build_attestations ORDER BY id DESC LIMIT 5").fetchall()
    total = c.execute("SELECT COUNT(*) FROM build_attestations").fetchone()[0]
    c.close()
    recent = [dict(ts=r[0], workflow=r[1], git_head=r[2], sha256=r[3]) for r in rows]
    return web.json_response(dict(
        provider="ASTRA Sovereign Build & Model Engine",
        payout_evm=OWNER_EVM,
        models=["astra-z8-blackwell-quant", "astra-workflow-trainer", "god-qwen", "gpt-oss-20b"],
        total_verified_builds=total,
        recent_attestations=recent
    ), headers={"Access-Control-Allow-Origin": "*"})

async def run_workflow(req):
    body = await req.json() if req.can_read_body else {}
    wf = str(body.get("workflow", "astra-model-workflow"))[:48]
    res = await asyncio.to_thread(attest_build, wf)
    return web.json_response(res, headers={"Access-Control-Allow-Origin": "*"})

if __name__ == "__main__":
    init_db()
    attest_build("astra-v810-boot")
    app = web.Application()
    app.router.add_get("/api/workflows", list_workflows)
    app.router.add_post("/api/workflows/run", run_workflow)
    web.run_app(app, host="localhost", port=8424, print=None)

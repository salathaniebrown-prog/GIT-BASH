import hashlib, json, sqlite3, time
from aiohttp import web, ClientSession, ClientTimeout

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
STATE = {"events_routed": 0, "lambda_invocations": 0, "step_executions": 0}

def init_db():
    c = sqlite3.connect(DB, timeout=10)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("CREATE TABLE IF NOT EXISTS step_executions (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, machine TEXT, step TEXT, status TEXT)")
    c.commit()
    c.close()

async def invoke_workflow(req):
    body = await req.json() if req.can_read_body else {}
    machine = str(body.get("state_machine", "astra-unified-cloud-pipeline"))
    now = round(time.time(), 2)
    exec_id = hashlib.sha256(f"{machine}:{now}".encode()).hexdigest()[:12]
    exec_arn = f"arn:astra:states:us-east-1:execution:{machine}:{exec_id}"

    trace = {}
    async with ClientSession(timeout=ClientTimeout(total=2.0)) as s:
        # Step 1: Kinesis & Redshift Lakehouse Ingest (:8450)
        async with s.get("http://localhost:8450/api/lakehouse") as r1:
            lake = await r1.json(content_type=None)
            trace["1_kinesis_lakehouse_8450"] = {
                "shards": lake.get("kinesis_stream", {}).get("shards", 8),
                "redshift_net_usd": lake.get("redshift_warehouse", {}).get("net_usd_sum", 0)
            }

        # Step 2: Trainium / Inferentia2 Neuron Scoring (:8448)
        async with s.get("http://localhost:8448/api/neuron") as r2:
            neuron = await r2.json(content_type=None)
            trace["2_trainium_inferentia_8448"] = {
                "trn2_util_pct": neuron.get("accelerators", {}).get("trainium_trn2", {}).get("util_pct", 0),
                "inf2_latency_ms": neuron.get("accelerators", {}).get("inferentia2_inf2", {}).get("latency_ms", 0)
            }

        # Step 3: DynamoDB & Aurora Global Commit (:8446)
        db_payload = {"pk": f"EXEC#{exec_id}", "sk": f"TS#{int(now)}", "machine": machine, "lake": trace["1_kinesis_lakehouse_8450"], "neuron": trace["2_trainium_inferentia_8448"]}
        async with s.post("http://localhost:8446/put", json=db_payload) as r3:
            db_res = await r3.json(content_type=None)
            trace["3_dynamodb_aurora_8446"] = {
                "dynamo_items": db_res.get("items", 0),
                "aurora_latency_ms": db_res.get("aurora_latency_ms", 1.4)
            }

        # Step 4: KMS CMK Envelope HMAC Signing (:8444)
        async with s.post("http://localhost:8444/kms/encrypt", json={"plaintext": db_payload}) as r4:
            kms_res = await r4.json(content_type=None)
            trace["4_kms_envelope_seal_8444"] = {
                "key_id": kms_res.get("key_id", "alias/astra-cmk-256"),
                "ciphertext_mac": kms_res.get("ciphertext_mac", "")[:24] + "..."
            }

    steps = ["KINESIS_INGEST_8450", "NEURON_SCORE_8448", "DYNAMO_AURORA_COMMIT_8446", "KMS_HMAC_SIGN_8444"]
    c = sqlite3.connect(DB, timeout=5)
    c.execute("PRAGMA journal_mode=WAL;")
    for st in steps:
        c.execute("INSERT INTO step_executions (ts, machine, step, status) VALUES (?, ?, ?, ?)", (now, machine, st, "SUCCEEDED"))
    c.execute("DELETE FROM step_executions WHERE id < (SELECT MAX(id) - 200 FROM step_executions)")
    c.commit()
    c.close()

    STATE["events_routed"] += 1
    STATE["lambda_invocations"] += 4
    STATE["step_executions"] += 1

    return web.json_response({
        "status": "SUCCEEDED",
        "execution_arn": exec_arn,
        "chained_pipeline": trace,
        "metrics": STATE
    }, headers={"Access-Control-Allow-Origin": "*"})

async def health(req):
    return web.json_response({"service": "stepfn-orchestrator-chain", "port": 8442, **STATE}, headers={"Access-Control-Allow-Origin": "*"})

if __name__ == "__main__":
    init_db()
    app = web.Application()
    app.router.add_get("/health", health)
    app.router.add_post("/execute", invoke_workflow)
    app.router.add_get("/execute", invoke_workflow)
    web.run_app(app, host="localhost", port=8442, print=None)

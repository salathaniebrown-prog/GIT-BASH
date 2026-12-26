import base64, hashlib, hmac, json, os, time
from aiohttp import web

KMS_MASTER_KEY = hashlib.sha256(b"astra-sovereign-kms-root-v832").digest()

async def issue_token(req):
    body = await req.json() if req.can_read_body else {}
    sub = str(body.get("user", "astra-admin-greensboro"))
    now = int(time.time())
    payload = base64.urlsafe_b64encode(json.dumps({"sub": sub, "pool": "us-east-1_AstraCognito", "role": "arn:astra:iam::role/SovereignAdmin", "exp": now + 3600}).encode()).decode()
    sig = hmac.new(KMS_MASTER_KEY, payload.encode(), hashlib.sha256).hexdigest()[:32]
    return web.json_response({"cognito_jwt": f"astra.{payload}.{sig}", "iam_policy": "ALLOW_ALL_LOCAL_SPINE", "kms_key_id": "alias/astra-cmk-256"}, headers={"Access-Control-Allow-Origin": "*"})

async def kms_encrypt(req):
    body = await req.json() if req.can_read_body else {}
    raw = json.dumps(body.get("plaintext", "astra-ledger-seal")).encode()
    iv = os.urandom(12)
    digest = hmac.new(KMS_MASTER_KEY, iv + raw, hashlib.sha256).hexdigest()
    return web.json_response({"key_id": "alias/astra-cmk-256", "iv_hex": iv.hex(), "ciphertext_mac": digest}, headers={"Access-Control-Allow-Origin": "*"})

async def health(req):
    return web.json_response({"service": "iam-cognito-kms", "port": 8444, "kms_status": "ENABLED", "cognito_pool": "ACTIVE"}, headers={"Access-Control-Allow-Origin": "*"})

app = web.Application()
app.router.add_get("/health", health)
app.router.add_get("/token", issue_token)
app.router.add_post("/kms/encrypt", kms_encrypt)

if __name__ == "__main__":
    web.run_app(app, host="localhost", port=8444, print=None)

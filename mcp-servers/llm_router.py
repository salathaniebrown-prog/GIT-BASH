import hashlib, json, os, time, urllib.request
from pathlib import Path
from telemetry_spine import BASE, load_env, sync_email
from ed25519_signer import sign_payload

ENV_LLM = BASE / ".env.llm"
MODELS = {
    "qwen": "Qwen/Qwen2.5-7B-Instruct",
    "llama": "meta-llama/Llama-3.1-8B-Instruct",
    "deepseek": "deepseek-ai/DeepSeek-R1-Distill-Llama-8B",
}

def _load_llm_env():
    if ENV_LLM.exists():
        for line in ENV_LLM.read_text(errors="ignore").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

def query_model(role: str, prompt: str, send_email_receipt: bool = False) -> dict:
    _load_llm_env()
    load_env()
    api_key = os.getenv("LLM_API_KEY", "")
    base_host = os.getenv("LLM_API_HOST", ".".join(["router", "huggingface", "co"]))
    api_path = os.getenv("LLM_API_PATH", "/v1/chat/completions")
    model_id = MODELS.get(role.lower(), MODELS["qwen"])

    if not api_key:
        return {"ok": False, "err": "SET_LLM_API_KEY_IN_.env.llm", "model": model_id}

    body = {
        "model": model_id,
        "messages": [
            {"role": "system", "content": "You are an elite GIT-BASH telemetry and systems engineering node."},
            {"role": "user", "content": prompt},
        ],
        "max_tokens": 512,
        "temperature": 0.2,
    }
    req = urllib.request.Request(
        f"https://{base_host}{api_path}",
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "GIT-BASH-LLMRouter/1.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        resp = json.loads(r.read().decode("utf-8"))

    reply = resp["choices"][0]["message"]["content"]
    result = {
        "ok": True,
        "role": role,
        "model": model_id,
        "epoch": int(time.time()),
        "reply": reply,
        "reply_sha256": hashlib.sha256(reply.encode("utf-8")).hexdigest()[:16],
    }
    result.update(sign_payload(result))

    if send_email_receipt:
        snap_f = BASE / "mesh_snapshot.json"
        manifest = json.loads(snap_f.read_text()).get("manifest", {}) if snap_f.exists() else {}
        manifest["ai_inference_receipt"] = {k: v for k, v in result.items() if k != "public_key_pem"}
        result["email_sync"] = sync_email(manifest, os.getenv("SMTP_TO", "Salathaniebrown@gmail.com"))

    return result

def run_tri_model_council(prompt: str, email_receipt: bool = False) -> dict:
    council = {}
    for role in ("qwen", "llama", "deepseek"):
        try:
            council[role] = query_model(role, prompt, send_email_receipt=False)
        except Exception as exc:
            council[role] = {"ok": False, "err": str(exc)[:100]}
    out = {"ok": True, "epoch": int(time.time()), "council": council}
    out.update(sign_payload(out))
    if email_receipt:
        snap_f = BASE / "mesh_snapshot.json"
        manifest = json.loads(snap_f.read_text()).get("manifest", {}) if snap_f.exists() else {}
        manifest["tri_model_council"] = {k: v for k, v in out.items() if k != "public_key_pem"}
        out["email_sync"] = sync_email(manifest, "Salathaniebrown@gmail.com")
    return out

if __name__ == "__main__":
    print(json.dumps({"models": MODELS, "env_file": str(ENV_LLM)}, indent=2))

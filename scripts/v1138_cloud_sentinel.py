import json, os, shutil, subprocess, time, urllib.request
from pathlib import Path


ENV_FILE = Path.home() / ".astra_sentinel.env"
if ENV_FILE.exists():
    for line in ENV_FILE.read_text().splitlines():
        if line.startswith("export ") and "=" in line:
            k, v = line[7:].split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"'))

BASE = Path.home() / "projects" / "GIT-BASH"
MANIFEST = BASE / "data" / "gdrive_expected_manifest.json"
MANIFEST.parent.mkdir(parents=True, exist_ok=True)

if not MANIFEST.exists():
    MANIFEST.write_text(json.dumps({
        "remote": "gdrive:",
        "required_paths": [
            "00 - Recovery Vault",
            "CCB Master Recovery & Operations Index",
            "alstra-workspace",
            "astra_datalab.db"
        ]
    }, indent=2))

def check_vector_endpoint():
    url = os.environ.get("ASTRA_VECTOR_URL", "").strip()
    tok = os.environ.get("ASTRA_VECTOR_TOKEN", "").strip()
    if not url:
        return {"status": "STANDBY_NO_URL", "hint": "export ASTRA_VECTOR_URL & ASTRA_VECTOR_TOKEN"}
    t0 = time.perf_counter()
    headers = {"Content-Type": "application/json"}
    if tok:
        headers["Token"] = tok
        headers["Authorization"] = f"Bearer {tok}"
    try:
        api_url = url.rstrip("/") + "/api/json/v1/default_keyspace"
        req = urllib.request.Request(api_url, data=b'{"findCollections":{}}', headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=4.0) as r:
            code = r.status
        return {"status": "WARM_OK", "http": code, "ms": round((time.perf_counter() - t0) * 1000, 1)}
    except Exception as e:
        code = getattr(e, "code", 0)
        return {"status": "REACHABLE" if code in (401, 404, 405) else "ERR", "http": code, "ms": round((time.perf_counter() - t0) * 1000, 1)}

def check_gdrive_missing():
    cfg = json.loads(MANIFEST.read_text())
    remote = cfg.get("remote", "gdrive:")
    req_items = cfg.get("required_paths", [])
    if not shutil.which("rclone"):
        return {"status": "RCLONE_NOT_INSTALLED", "missing": req_items}
    try:
        res = subprocess.run(["rclone", "lsf", remote, "--max-depth", "2"], capture_output=True, text=True, timeout=12)
        if res.returncode != 0:
            return {"status": "AUTH_NEEDED", "err": res.stderr.strip()[:120], "missing": []}
        present = {line.strip().rstrip("/") for line in res.stdout.splitlines() if line.strip()}
        missing = [item for item in req_items if not any(item in p for p in present)]
        return {"status": "MISSING_ALERT" if missing else "ALL_PRESENT", "present_count": len(present), "missing": missing}
    except Exception as e:
        return {"status": "TIMEOUT", "err": str(e)[:80], "missing": []}

def retry_failed_gh_actions(ast_clean: bool):
    tok = os.environ.get("GITHUB_TOKEN", "").strip()
    if not ast_clean or not tok:
        return {"status": "SKIPPED", "reason": "NO_GITHUB_TOKEN" if not tok else "AST_DIRTY"}
    owner = "Salathaniebrown-prog"
    repos = ("GIT-BASH", "astra-enterprise-core", "live-command-center", "eagle-eyes", "shell-catcher")
    retried = []
    headers = {"Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json", "User-Agent": "ASTRA-v1138"}
    for repo in repos:
        try:
            u = f"https://github.com{owner}/{repo}/actions/runs?status=failure&per_page=1"
            req = urllib.request.Request(u, headers=headers)
            with urllib.request.urlopen(req, timeout=4.0) as r:
                runs = json.loads(r.read().decode()).get("workflow_runs", [])
            if runs:
                run_id = runs[0]["id"]
                ru = f"https://github.com{owner}/{repo}/actions/runs/{run_id}/rerun-failed-jobs"
                urllib.request.urlopen(urllib.request.Request(ru, data=b"{}", headers=headers, method="POST"), timeout=4.0)
                retried.append(f"{repo}#{run_id}")
        except Exception:
            pass
    return {"status": "ACTIVE", "retried": retried}

def run_all(ast_clean=True):
    return {
        "ok": True,
        "vector": check_vector_endpoint(),
        "gdrive": check_gdrive_missing(),
        "gh_actions": retry_failed_gh_actions(ast_clean),
        "ts": round(time.time(), 1),
    }

if __name__ == "__main__":
    print(json.dumps(run_all(True), indent=2))

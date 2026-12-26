#!/usr/bin/env python3
import datetime, hashlib, json, pathlib, sqlite3, subprocess

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
REPOS = [
    HOME / "projects/GIT-BASH",
    HOME / "astra-enterprise-core",
    HOME / "alstra-workspace/live-command-center",
    HOME / "eagle-eyes",
    HOME / "projects/shell-catcher",
]

WF_TEMPLATE = """name: ASTRA-5REPO-DATACENTER-GATE
on:
  push:
    branches: [ main ]
jobs:
  local-datacenter-audit:
    runs-on: self-hosted
    steps:
      - name: AST & Exit-Code Security Gate
        run: python3 scripts/shell_catcher_guard.py
      - name: Flash I/O & Port Sentinel Check
        run: python3 scripts/io_health_guard.py && python3 scripts/port_sentinel.py
"""

DC_MANIFEST = """{
  "datacenter": "ASTRA-ALSTRA-PIEDMONT-CORE",
  "mode": "LOCAL_ONLY_ZERO_PUSH",
  "ports":,
  "security": ["shell_catcher_guard", "ast_diff_alert", "port_sentinel", "tamper_guard", "io_health_guard"]
}
"""

def sync_templates_to_datacenters():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS dc_repo_commits (repo TEXT PRIMARY KEY, head_sha TEXT, branch TEXT, templates_hash TEXT, synced_at TEXT);")
    thash = hashlib.sha256((WF_TEMPLATE + DC_MANIFEST).encode()).hexdigest()[:24]
    summary = []

    for r in REPOS:
        if not r.exists():
            continue
        wf_dir = r / ".github/workflows"
        tpl_dir = r / "templates"
        wf_dir.mkdir(parents=True, exist_ok=True)
        tpl_dir.mkdir(parents=True, exist_ok=True)
        (wf_dir / "astra_datacenter_gate.yml").write_text(WF_TEMPLATE, encoding="utf-8")
        (tpl_dir / "datacenter_blueprint.json").write_text(DC_MANIFEST, encoding="utf-8")
        subprocess.run(["git", "-C", str(r), "add", ".github/workflows/astra_datacenter_gate.yml", "templates/datacenter_blueprint.json"], check=False)
        diff = subprocess.run(["git", "-C", str(r), "diff", "--cached", "--quiet"])
        if diff.returncode != 0:
            subprocess.run(["git", "-C", str(r), "commit", "-m", "v1020: Sync GitHub workflow & datacenter blueprint template"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sha = subprocess.check_output(["git", "-C", str(r), "rev-parse", "--short", "HEAD"], text=True).strip()
        con.execute("INSERT OR REPLACE INTO dc_repo_commits (repo, head_sha, branch, templates_hash, synced_at) VALUES (?, ?, ?, ?, ?)", (r.name, sha, "main", thash, ts))
        summary.append({"repo": r.name, "sha": sha, "template_hash": thash})

    con.commit()
    con.close()
    return {"ts": ts, "repos_synced": len(summary), "commits": summary}

if __name__ == "__main__":
    print(json.dumps(sync_templates_to_datacenters(), indent=2))

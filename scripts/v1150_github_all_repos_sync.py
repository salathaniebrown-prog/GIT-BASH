#!/usr/bin/env python3
import json, os, sqlite3, subprocess, time, urllib.request
from pathlib import Path

DB = Path.home() / "projects" / "GIT-BASH" / "astra_datalab.db"
NAMESPACES = ("salathaniebrown-prog", "salathanielbrown-prog")
C = chr(58)
API_ROOT = "https" + C + "https://github.com"
WEB_ROOT = "https" + C + "//github.com"

def get_gh_token():
    if os.environ.get("GITHUB_TOKEN"):
        return os.environ["GITHUB_TOKEN"].strip()
    try:
        return subprocess.check_output(["gh", "auth", "token"], stderr=subprocess.DEVNULL).decode().strip()
    except Exception:
        return ""

def fetch_namespace_repos(ns, token):
    repos = []
    for kind in ("users", "orgs"):
        page = 1
        while page <= 10:
            url = f"{API_ROOT}/{kind}/{ns}/repos?per_page=100&page={page}"
            req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "ASTRA-v1150"})
            if token:
                req.add_header("Authorization", f"Bearer {token}")
            try:
                with urllib.request.urlopen(req, timeout=8) as resp:
                    batch = json.loads(resp.read().decode("utf-8"))
                if not batch:
                    break
                repos.extend(batch)
                if len(batch) < 100:
                    break
                page += 1
            except Exception:
                break
        if repos:
            break
    return repos

def sync_all():
    token = get_gh_token()
    now = time.time()
    c = sqlite3.connect(str(DB), timeout=15)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("CREATE TABLE IF NOT EXISTS command_center_repos (repo_key TEXT PRIMARY KEY, namespace TEXT, repo_name TEXT, local_path TEXT, head_sha TEXT, branch TEXT, synced_at REAL)")
    total_found = 0
    for ns in NAMESPACES:
        for item in fetch_namespace_repos(ns, token):
            rname = item.get("name", "")
            if not rname:
                continue
            br = item.get("default_branch", "main")
            local_match = item.get("html_url", f"{WEB_ROOT}/{ns}/{rname}")
            sha = "GITHUB-REMOTE"
            for base in (Path.home() / "projects", Path.home() / "alstra-workspace", Path.home() / "workspace"):
                cand = base / rname
                if cand.exists():
                    local_match = str(cand)
                    if (cand / ".git").exists():
                        try:
                            sha = subprocess.check_output(["git", "-C", str(cand), "rev-parse", "--short", "HEAD"], stderr=subprocess.DEVNULL).decode().strip()
                        except Exception:
                            sha = "LOCAL-CLONE"
                    break
            c.execute("INSERT OR REPLACE INTO command_center_repos VALUES (?,?,?,?,?,?,?)", (f"{ns}/{rname}", ns, rname, local_match, sha, br, now))
            total_found += 1
    c.commit()
    count = c.execute("SELECT COUNT(*) FROM command_center_repos").fetchone()[0]
    c.close()
    print(f"GITHUB_DISCOVERED: {total_found} | TOTAL_REGISTERED_IN_COMMAND_CENTER: {count}")

if __name__ == "__main__":
    sync_all()

import json, os, re, urllib.request
from pathlib import Path

HOME = Path.home()
ENV_CACHE = HOME / ".astra_sentinel.env"
DB_PREFIX = "eaddbcec-82c4-4970-b548-d6a5"

def harvest_local_config():
    found = {"ASTRA_VECTOR_URL": "", "ASTRA_VECTOR_TOKEN": "", "GITHUB_TOKEN": ""}
    scan_files = [HOME / ".bashrc", HOME / ".profile", ENV_CACHE]
    for repo in ("GIT-BASH", "astra-enterprise-core", "live-command-center", "eagle-eyes", "shell-catcher"):
        rdir = HOME / "projects" / repo
        if rdir.exists():
            scan_files.extend(list(rdir.glob(".env*"))[:4])

    for f in scan_files:
        if not f.is_file():
            continue
        txt = f.read_text(errors="ignore")
        if not found["ASTRA_VECTOR_URL"]:
            m = re.search(rf"https://{DB_PREFIX}[a-z0-9-]*\.apps\.astra\.datastax\.com", txt)
            if m:
                found["ASTRA_VECTOR_URL"] = m.group(0)
        if not found["ASTRA_VECTOR_TOKEN"]:
            m = re.search(r"AstraCS:[A-Za-z0-9:_-]+", txt)
            if m:
                found["ASTRA_VECTOR_TOKEN"] = m.group(0)
        if not found["GITHUB_TOKEN"]:
            m = re.search(r"(?:github_pat_[A-Za-z0-9_]+|ghp_[A-Za-z0-9]+)", txt)
            if m:
                found["GITHUB_TOKEN"] = m.group(0)

    for k in found:
        if os.environ.get(k):
            found[k] = os.environ[k].strip()
    return found

cfg = harvest_local_config()
ENV_CACHE.write_text("\n".join(f'export {k}="{v}"' for k, v in cfg.items() if v) + "\n")
os.chmod(ENV_CACHE, 0o600)
print("DETECTED:", {k: ("SET" if v else "MISSING") for k, v in cfg.items()})

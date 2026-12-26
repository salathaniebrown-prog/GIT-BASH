#!/usr/bin/env python3
import json, re, sys, time
from pathlib import Path

KIND = sys.argv[1]
URL_FILE = Path(sys.argv[2])
META_FILE = Path.home() / "projects" / "GIT-BASH" / "exports" / "tunnel_meta.json"
URL_RE = re.compile(r"https://[a-zA-Z0-9-]+\.trycloudflare\.com")

def save_meta(url, location, protocol):
    try:
        meta = json.loads(META_FILE.read_text()) if META_FILE.exists() else {}
    except Exception:
        meta = {}
    meta[KIND] = {
        "url": url,
        "location": location or "unknown",
        "protocol": protocol or "quic",
        "updated_at": int(time.time()),
    }
    META_FILE.write_text(json.dumps(meta, indent=2))

for raw in sys.stdin:
    line = raw.strip()
    if not line:
        continue
    url, loc, proto = "", "", ""
    try:
        obj = json.loads(line)
        msg = str(obj.get("message", "")) + " " + json.dumps(obj)
        m = URL_RE.search(msg)
        if m:
            url = m.group(0)
        loc = str(obj.get("location") or obj.get("colo") or "")
        proto = str(obj.get("protocol") or "quic")
    except Exception:
        m = URL_RE.search(line)
        if m:
            url = m.group(0)
            proto = "quic"
    if url:
        clean = url.replace("https://", "") if KIND == "SSH" else url
        URL_FILE.write_text(clean + "\n")
        save_meta(clean, loc, proto)

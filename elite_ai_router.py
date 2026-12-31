import os, json, time, urllib.request, urllib.parse
from http.server import BaseHTTPRequestHandler, HTTPServer

KEYS = {k: os.environ.get(f"{k.upper()}_API_KEY", "") for k in ("gemini", "openai", "anthropic", "groq")}

def req_json(url, headers=None, payload=None, timeout=15):
    data = json.dumps(payload).encode() if payload is not None else None
    r = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(r, timeout=timeout) as res:
        return json.loads(res.read().decode())

def get_ctx(q):
    out = []
    try:
        g = req_json("http://localhost:8355/api/ports/audit", timeout=2).get("governor", {})
        out.append(f"[GOV:8355] Ports={g.get('open_ports')} RSS={g.get('actual_rss_mb')}MB")
    except Exception: pass
    try:
        v = req_json("http://localhost:8360/api/vec/query", {"Content-Type": "application/json"}, {"query": q, "top_k": 2}, 3)
        out.extend(f"[VEC:8360] {m.get('text')}" for m in v.get("matches", []))
    except Exception: pass
    return "\n".join(out)

def ask(prov, mod, prompt):
    t0 = time.time()
    p = f"Telemetry:\n{get_ctx(prompt)}\n\nQuery: {prompt}"
    if prov == "gemini" and KEYS["gemini"]:
        u = f"https://googleapis.com{mod or 'gemini-2.5-flash'}:generateContent?key={KEYS['gemini']}"
        txt = req_json(u, {"Content-Type": "application/json"}, {"contents": [{"parts": [{"text": p}]}]})["candidates"][0]["content"]["parts"][0]["text"]
    elif prov in ("openai", "groq") and KEYS[prov]:
        u = "https://openai.com" if prov == "openai" else "https://groq.com"
        m = mod or ("gpt-4o" if prov == "openai" else "llama-3.3-70b-versatile")
        txt = req_json(u, {"Content-Type": "application/json", "Authorization": f"Bearer {KEYS[prov]}"}, {"model": m, "messages": [{"role": "user", "content": p}]})["choices"][0]["message"]["content"]
    elif prov == "anthropic" and KEYS["anthropic"]:
        h = {"Content-Type": "application/json", "x-api-key": KEYS["anthropic"], "anthropic-version": "2023-06-01"}
        txt = req_json("https://anthropic.com", h, {"model": mod or "claude-3-7-sonnet-latest", "max_tokens": 512, "messages": [{"role": "user", "content": p}]})["content"][0]["text"]
    else:
        return {"provider": prov, "error": "Key missing", "ms": 0}
    return {"provider": prov, "reply": txt, "ms": round((time.time() - t0) * 1000)}

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, obj):
        self.send_response(code); self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers()
        self.wfile.write(json.dumps(obj).encode())
    def do_GET(self):
        if self.path.split("?")[0] == "/shell-catcher":
            import pathlib as _pldc
            body = (_pldc.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            out = _jdc.dumps(_scdc.get_dashboard_state()).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path.startswith('/api/v1163/nasa_compute'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            payload = json.dumps(get_nasa_compute_telemetry()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
        if self.path.startswith('/api/v1163/athena_audit'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            payload = json.dumps(get_athena_wal_audit(12)).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return

        u = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(u.query)
        q = qs.get("q", ["Audit live ports and vectors"])[0]
        if u.path == "/api/ai/models":
            self._send(200, {"port": 8365, "active": {k: bool(v) for k, v in KEYS.items()}})
        elif u.path == "/api/ai/council":
            self._send(200, {"council": {k: ask(k, "", q) for k, v in KEYS.items() if v}})
        elif u.path.startswith("/api/ai/"):
            prov = u.path.split("/")[-1]
            self._send(200, ask(prov, qs.get("m", [""])[0], q))
        else:
            self._send(404, {"error": "not_found"})

if __name__ == "__main__":
    HTTPServer(("localhost", 8365), Handler).serve_forever()

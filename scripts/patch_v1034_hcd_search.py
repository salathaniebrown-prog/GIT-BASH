import pathlib, py_compile

HOME = pathlib.Path.home()
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = deck.read_text(encoding="utf-8")

route = '''        if self.path.startswith("/hcd-search"):
            import importlib.util, urllib.parse
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            q = qs.get("q", ["OpenUSD PG25 optical fiber"])[0]
            spec = importlib.util.spec_from_file_location("hcd_mod", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/astra_hcd_langflow_pipeline.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.run_hcd_langflow_pipeline(query=q)).encode(), "application/json")
            return
        if self.path.startswith("/usd-twin"):'''

if 'startswith("/hcd-search")' not in src:
    src = src.replace('        if self.path.startswith("/usd-twin"):', route, 1)

old_hcd = '<div id="hcdBody" style="margin-top:4px;color:#cbd5e1;line-height:1.5">Indexing multimodal OpenUSD, IoT &amp; security embeddings...</div></div>'
new_hcd = '''<div style="display:flex;gap:6px;margin-top:6px"><input id="hcdQ" placeholder="Query HCD Vectors (e.g. PG25 thermal, 800G fiber, ComfyUI, AST)..." style="flex:1;background:#020617;color:#f8fafc;border:1px solid #3b82f6;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:11px"><button onclick="searchHcd()" style="background:#1d4ed8;color:#fff;border:0;border-radius:5px;padding:4px 10px;font-family:monospace;font-size:11px">RAG SEARCH</button></div>
<div id="hcdBody" style="margin-top:6px;color:#cbd5e1;line-height:1.5">Indexing multimodal OpenUSD, IoT &amp; security embeddings...</div></div>'''

hcd_js = '''async function searchHcd(){{const q=(document.getElementById('hcdQ')||{{}}).value||'OpenUSD PG25 optical fiber';const r=await fetch('/hcd-search?q='+encodeURIComponent(q));const d=await r.json();const m=d.top_match||{{}};const b=document.getElementById('hcdBody');if(b)b.innerHTML=`<b>Engine:</b> ${{d.engine}} (${{d.rag_latency_ms}} ms) | <b>Top Match [${{m.modality}}]:</b> <code>${{m.doc_id}}</code> (Score: <b style="color:#4ade80">${{m.score}}</b>, GovHash: <code>${{m.gov_hash}}</code>)<br><span style="color:#94a3b8">${{m.snippet||''}}</span>`;}}searchHcd();\nasync function loadUsdTwin()'''

if 'id="hcdQ"' not in src:
    src = src.replace(old_hcd, new_hcd, 1)
    src = src.replace("async function loadUsdTwin()", hcd_js, 1)

deck.write_text(src, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired Interactive HCD Vector RAG Search Bar into :8366")

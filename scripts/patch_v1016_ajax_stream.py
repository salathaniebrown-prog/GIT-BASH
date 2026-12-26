import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = p.read_text(encoding="utf-8")

old_htop = '<b>TERMUX HTOP:</b> RAM Avail <b>{ht["ram_avail_mb"]}/{ht["ram_total_mb"]} MB</b> | CPU Load <b>{ht["load_1m"]}</b> | Flash Free <b>{ht["free_gb"]} GB</b> | Satellite &amp; Solar Telemetry: <b style="color:#4ade80">LOCKED</b></div>'
new_htop = '<span id="htopLive"><b>TERMUX HTOP:</b> RAM Avail <b>{ht["ram_avail_mb"]}/{ht["ram_total_mb"]} MB</b> | CPU Load <b>{ht["load_1m"]}</b> | Flash Free <b>{ht["free_gb"]} GB</b> | Satellite &amp; Solar Telemetry: <b style="color:#4ade80">LOCKED</b></span></div>'

old_badges = '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">{p_badges}</div>'
new_badges = '<div id="portBadges" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">{p_badges}</div>'

ajax_js = '''setInterval(async()=>{try{const r=await fetch('/api');const d=await r.json();const h=d.htop||{};const hb=document.getElementById('htopLive');if(hb)hb.innerHTML=`<b>TERMUX HTOP:</b> RAM Avail <b>${h.ram_avail_mb}/${h.ram_total_mb} MB</b> | CPU Load <b>${h.load_1m}</b> | Flash Free <b>${h.free_gb} GB</b> | Stream: <b style="color:#4ade80">AJAX-GZIP LIVE</b>`;const pb=document.getElementById('portBadges');if(pb&&d.ports)pb.innerHTML=Object.entries(d.ports).map(([pt,up])=>`<a href="http://localhost:${pt}" target="_blank" style="text-decoration:none;padding:6px 10px;border-radius:6px;background:${up?'#052e16':'#3f1d2e'};border:1px solid ${up?'#22c55e':'#f43f5e'};color:#f8fafc;font-size:11px">:${pt} ${up?'UP':'WAIT'}</a>`).join('');}catch(e){}},2000);'''

if "id=\"htopLive\"" not in src:
    src = src.replace(old_htop, new_htop, 1)
    src = src.replace(old_badges, new_badges, 1)
    src = src.replace("setTimeout(()=>location.reload(),20000);", ajax_js, 1)
    p.write_text(src, encoding="utf-8")
    py_compile.compile(str(p), doraise=True)
    print("[✓] Patched :8365 for zero-reload 2s Gzip AJAX telemetry")

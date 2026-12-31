import gc, json, math, os, pathlib, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = pathlib.Path.home() / "projects/GIT-BASH"
DB_PATH = BASE / "telemetry_control.db"

STATS = {k: {"n": 0, "mean": 0.0, "m2": 0.0} for k in ("stab", "flux", "force", "ram")}

CTRL = {
    "recording": True, "interval_sec": 5.0, "ports": tuple((8321, 8323, 8501)),
    "samples_saved": 0, "ai_state": "CALIBRATING",
    "predicted_stab_60s": 0.0, "z_scores": {},
    "bottlenecks": {"fd_count": 0, "swap_used_pct": 0.0, "avail_mb": 0, "status": "CLEAR"},
    "last_snapshot": {}
}

def check_bottlenecks():
    fd_cnt = 0
    try:
        fd_cnt = len(os.listdir("/proc/self/fd"))
    except Exception:
        pass
    avail_mb, swap_pct = 0, 0.0
    try:
        m = {}
        with open("/proc/meminfo") as f:
            for line in f:
                parts = line.split()
                if len(parts) >= 2:
                    m[parts[0].rstrip(":")] = float(parts[1])
        avail_mb = int(m.get("MemAvailable", 0)) // 1024
        st = m.get("SwapTotal", 0.0)
        if st > 0:
            swap_pct = round(((st - m.get("SwapFree", 0.0)) / st) * 100.0, 1)
    except Exception:
        pass
    status = "RAM_CRITICAL" if avail_mb < 250 else ("SWAP_THRASH" if swap_pct > 75.0 else ("FD_HIGH" if fd_cnt > 120 else "CLEAR"))
    CTRL["bottlenecks"] = {"fd_count": fd_cnt, "swap_used_pct": swap_pct, "avail_mb": avail_mb, "status": status}
    return status


def remediate_bottlenecks(manual=False):
    gc.collect()
    try:
        urllib.request.urlopen("http://127.0.0", timeout=0.5).close()
    except Exception:
        pass
    try:
        con = sqlite3.connect(DB_PATH, timeout=30.0)
        con.execute("DELETE FROM frames WHERE id NOT IN (SELECT id FROM frames ORDER BY id DESC LIMIT 400)")
        con.commit()
        con.close()
    except Exception:
        pass
    if CTRL["interval_sec"] < 15.0:
        CTRL["interval_sec"] = 15.0
    CTRL["heal_count"] = int(CTRL.get("heal_count", 0)) + 1
    CTRL["last_heal_ts"] = round(time.time(), 1)
    if manual:
        check_bottlenecks()

def update_welford(key, x):
    s = STATS[key]
    s["n"] += 1
    delta = x - s["mean"]
    s["mean"] += delta / s["n"]
    s["m2"] += delta * (x - s["mean"])
    std = math.sqrt(s["m2"] / s["n"]) if s["n"] > 1 else 1.0
    return round((x - s["mean"]) / max(0.01, std), 2)

def init_db():
    con = sqlite3.connect(DB_PATH, timeout=30.0)
    con.execute("CREATE TABLE IF NOT EXISTS frames (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, port INTEGER, features TEXT, payload TEXT)")
    con.execute("DELETE FROM frames WHERE id NOT IN (SELECT id FROM frames ORDER BY id DESC LIMIT 1200)")
    con.commit(); con.close()

def fetch_port(port):
    for path in ("/cellular-ai", "/neuro-telemetry", "/api/status", "/"):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=0.6) as r:
                raw = r.read().decode(errors="ignore")
                if raw.strip().startswith("{"):
                    return json.loads(raw)
        except Exception:
            continue
    return None

def ml_workflow_loop():
    init_db()
    tick = 0
    prev_stab = 80.0
    while True:
        b_stat = check_bottlenecks()
        if b_stat != "CLEAR":
            remediate_bottlenecks(manual=False)

        if CTRL["recording"]:
            con = sqlite3.connect(DB_PATH, timeout=30.0)
            snap = {}
            for p in CTRL["ports"]:
                d = fetch_port(p)
                if d:
                    snap[str(p)] = d
            c83 = snap.get("8323") or {}
            conical = c83.get("conical") if isinstance(c83.get("conical"), dict) else {}
            stab = float(c83.get("stability_pct", prev_stab))
            flux = float(conical.get("flux_hz", 122.5))
            force = float(c83.get("tip_force_mn", 18.0))
            ram = float(c83.get("ram_pct", 65.0))

            zs = {
                "stab": update_welford("stab", stab),
                "flux": update_welford("flux", flux),
                "force": update_welford("force", force),
                "ram": update_welford("ram", ram)
            }
            vel = stab - prev_stab
            prev_stab = stab
            pred_60s = round(max(0.0, min(100.0, stab + vel * 3.0)), 1)
            max_z = max(abs(v) for v in zs.values())
            ai_state = b_stat if b_stat != "CLEAR" else ("ANOMALY_DRIFT" if max_z > 2.5 else "OPTIMAL_FLOW")

            CTRL.update({
                "ai_state": ai_state, "predicted_stab_60s": pred_60s,
                "z_scores": zs, "last_snapshot": snap
            })

            feat = tuple((stab, flux, force, ram, pred_60s, max_z, 1 if ai_state == "OPTIMAL_FLOW" else 0))
            if snap:
                con.execute("INSERT INTO frames (ts, port, features, payload) VALUES (?, ?, ?, ?)", (time.time(), 8323, json.dumps(feat), json.dumps(snap)))
                CTRL["samples_saved"] += 1
            if tick % 20 == 0:
                con.execute("DELETE FROM frames WHERE id NOT IN (SELECT id FROM frames ORDER BY id DESC LIMIT 1200)")
            con.commit(); con.close()
        tick += 1
        if tick % 3 == 0:
            gc.collect()
        time.sleep(max(2.0, float(CTRL["interval_sec"])))

HTML = """<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ASTRA ENTERPRISE ML & BOTTLENECKS // 8325</title>
<style>
body{margin:0;background:#02060c;color:#6ef7ff;font-family:monospace;padding:12px}
.box{max-width:460px;margin:auto;background:#04101e;border:1px solid #00f0ff;border-radius:10px;padding:12px}
.row{display:flex;justify-content:space-between;align-items:center;margin:6px 0;font-size:12px}
button,a{background:#07192b;color:#6ef7ff;border:1px solid #00f0ff;border-radius:6px;padding:4px 8px;font-family:monospace;font-size:11px;cursor:pointer;text-decoration:none}
button.on{background:#00ffaa;color:#02060c;font-weight:bold;border-color:#00ffaa}
pre{background:#020812;border:1px solid #0a2a42;padding:8px;border-radius:6px;font-size:10px;max-height:210px;overflow:auto;color:#a8f9ff}
</style></head><body>
<div class="box">
  <div class="row"><b style="color:#00ffaa;font-size:13px">ASTRA ENTERPRISE ML // 8325</b><span id="cnt">0</span></div>
  <div class="row"><span>AI STATE: <b id="ais" style="color:#00ffaa">--</b></span><span>60s PRED: <b id="prd">--</b>%</span></div>
  <div class="row"><span>BOTTLENECK: <b id="bnk">--</b></span><span>AVAIL: <b id="avl">--</b>MB</span></div>
  <div class="row"><span>Z-DRIFT: <b id="zsc">--</b></span></div>
  <div class="row">
    <button id="recBtn" class="on" onclick="cmd('rec='+(rec?0:1))">REC: ON</button>
    <button onclick="cmd('sec=3')">3s</button>
    <button onclick="cmd('sec=8')">8s</button>
    <button onclick="cmd('sec=15')">15s</button>
    <button style="border-color:#ffbb44;color:#ffbb44" onclick="cmd('heal=1')">HEAL NOW</button>
    <a href="/ml-export">ML JSONL</a>
  </div>
  <pre id="out">Syncing enterprise pipeline...</pre>
</div>
<script>
let rec=true;
function cmd(q){fetch('/ctrl?'+q).then(sync)}
async function sync(){
  const d=await (await fetch('/state')).json();
  rec=d.recording; recBtn.textContent=rec?'REC: ON':'PAUSED'; recBtn.className=rec?'on':'';
  cnt.textContent=d.samples_saved+' vecs ('+d.interval_sec+'s)';
  ais.textContent=d.ai_state; ais.style.color=d.ai_state==='OPTIMAL_FLOW'?'#00ffaa':'#ffbb44';
  prd.textContent=d.predicted_stab_60s; zsc.textContent=JSON.stringify(d.z_scores);
  if(d.bottlenecks){
    bnk.textContent=d.bottlenecks.status+' (FD:'+d.bottlenecks.fd_count+' SWP:'+d.bottlenecks.swap_used_pct+'%)';
    bnk.style.color=d.bottlenecks.status==='CLEAR'?'#00ffaa':'#ff4466';
    avl.textContent=d.bottlenecks.avail_mb;
  }
  out.textContent=JSON.stringify(d.last_snapshot,null,2);
}
setInterval(sync,3500); sync();
</script><script>
<!DOCTYPE html><html lang="en" class="bg-paper dark:bg-dark-page"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="description" content="UNPKG is a fast, global content delivery network for everything on npm. Load any file from any package by URL. Files are served from Cloudflare's edge."/><meta name="color-scheme" content="light dark"/><meta property="og:type" content="website"/><meta property="og:site_name" content="UNPKG"/><meta property="og:title" content="UNPKG — The CDN for everything on npm"/><meta property="og:description" content="UNPKG is a fast, global content delivery network for everything on npm. Load any file from any package by URL. Files are served from Cloudflare's edge."/><meta property="og:url" content="https://unpkg.com/"/><meta name="twitter:title" content="UNPKG — The CDN for everything on npm"/><meta name="twitter:description" content="UNPKG is a fast, global content delivery network for everything on npm. Load any file from any package by URL. Files are served from Cloudflare's edge."/><meta property="og:image" content="https://unpkg.com/social-card.png"/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/><meta property="og:image:alt" content="UNPKG is a fast, global content delivery network for everything on npm. Load any file from any package by URL. Files are served from Cloudflare's edge."/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:site" content="@unpkg"/><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"/><meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)"/><link rel="icon" type="image/png" href="/favicon.png"/><link rel="canonical" href="https://unpkg.com/"/><link rel="alternate" type="text/markdown" href="https://unpkg.com/index.md"/><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://unpkg.com/#org","name":"UNPKG","url":"https://unpkg.com/","sameAs":["https://github.com/unpkg","https://x.com/unpkg"]},{"@type":"WebSite","name":"UNPKG","url":"https://unpkg.com/"},{"@type":"WebPage","name":"UNPKG — The CDN for everything on npm","description":"UNPKG is a fast, global content delivery network for everything on npm. Load any file from any package by URL. Files are served from Cloudflare's edge.","url":"https://unpkg.com/","isPartOf":{"@id":"https://unpkg.com/#org"}}]}</script><script>try{var t=localStorage.getItem("unpkg-theme");if(t!=="light"&&t!=="dark"){var m=document.cookie.match(/(?:^|; )unpkg-theme=(light|dark)/);t=m?m[1]:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="light";}</script><link rel="stylesheet" href="https://unpkg.com/_assets/styles-PXYOHUJV.css"/><link rel="stylesheet" href="https://unpkg.com/_assets/code-light-B2LHUSJR.css"/><link rel="stylesheet" href="https://unpkg.com/_assets/code-dark-FCC2CF2V.css"/><script type="importmap">{"imports":{"preact":"https://unpkg.com/preact@10.25.4/dist/preact.module.js","preact/hooks":"https://unpkg.com/preact@10.25.4/hooks/dist/hooks.module.js","preact/jsx-runtime":"https://unpkg.com/preact@10.25.4/jsx-runtime/dist/jsxRuntime.module.js"}}</script><script type="module" src="https://unpkg.com/_assets/scripts-X4N3R6RV.js" defer></script><title>UNPKG — The CDN for everything on npm</title><script async src="https://www.googletagmanager.com/gtag/js?id=G-LS43PRL4YE"></script><script>window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-LS43PRL4YE');</script></head><body class="bg-paper dark:bg-dark-page dark:text-dark-foreground"><header class="sticky top-0 z-10 bg-paper dark:bg-dark-page border-b border-hairline dark:border-dark-border"><div class="mx-auto lg:max-w-screen-md px-8 py-4 flex items-center justify-between gap-6"><a href="/" class="text-2xl font-black text-ink dark:text-dark-foreground" aria-label="UNPKG home">UNPKG</a><nav aria-label="Site"><ul class="flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-slate-600 dark:text-dark-secondary"><li><a href="/network" class="hover:text-slate-900 dark:hover:text-dark-foreground hover:underline">Network</a></li><li><a href="/guides" class="hover:text-slate-900 dark:hover:text-dark-foreground hover:underline">Guides</a></li><li><a href="/status" class="hover:text-slate-900 dark:hover:text-dark-foreground hover:underline">Status</a></li><li><a href="/about" class="hover:text-slate-900 dark:hover:text-dark-foreground hover:underline">About</a></li><li><a href="https://shield.unpkg.com/" class="hover:text-slate-900 dark:hover:text-dark-foreground hover:underline">Shield</a></li><li><button type="button" id="theme-toggle" aria-label="Toggle dark mode" title="Toggle dark mode" class="block p-1.5 rounded-md hover:bg-paper-alt dark:hover:bg-dark-panel focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-deep"><svg class="theme-icon-moon w-5 h-5" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"></path></svg><svg class="theme-icon-sun w-5 h-5" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"></path></svg></button></li></ul></nav></div></header><header class="mx-auto lg:max-w-screen-md px-8 text-slate-900 dark:text-dark-secondary"><h1 class="mt-24 text-7xl text-center font-black text-ink dark:text-dark-foreground">UNPKG</h1><p class="mt-8 text-center text-xl text-slate-900 dark:text-dark-secondary leading-relaxed">The CDN for everything on <a class="inline-link text-accent dark:text-dark-link hover:underline" href="https://www.npmjs.com/">npm</a>. Load any file from any package by URL. Files are served from Cloudflare's edge.</p><p class="mt-10 flex flex-wrap items-center justify-center gap-3"><a class="inline-block px-5 py-2.5 rounded-md bg-accent-deep text-white font-semibold hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-deep" href="/guides">Get started</a><a class="inline-block px-5 py-2.5 rounded-md border border-hairline-strong dark:border-dark-border-strong bg-white dark:bg-dark-panel text-ink dark:text-dark-foreground font-semibold hover:border-accent dark:hover:border-dark-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-deep" href="/react/">Browse a package</a></p><p class="mt-10 p-4 text-center bg-paper-alt dark:bg-dark-panel"><code class="text-sm sm:hidden">unpkg.com/:pkg@:ver/:file</code><code class="text-sm hidden sm:block">https://unpkg.com/:package@:version/:file</code></p><div class="mt-8"><div data-hydrate="{&quot;key&quot;:&quot;UrlBuilder&quot;,&quot;props&quot;:{&quot;esmOrigin&quot;:&quot;https://esm.unpkg.com&quot;,&quot;origin&quot;:&quot;https://unpkg.com&quot;}}"><div class="border border-hairline-strong dark:border-dark-border-strong bg-white dark:bg-dark-panel p-4 text-slate-900 dark:text-dark-secondary"><label class="block text-base font-semibold text-ink dark:text-dark-foreground" for="url-builder-package">Try it: build a URL</label><input id="url-builder-package" type="text" value="preact" placeholder="package name, e.g. react" class="mt-2 w-full px-3 py-2 text-base bg-paper dark:bg-dark-page border border-hairline-strong dark:border-dark-border-strong text-ink dark:text-dark-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-deep"/><ul class="mt-3 text-base space-y-1.5"><li>File: <a class="inline-link text-accent dark:text-dark-link hover:underline break-all" href="/preact">https://unpkg.com/preact</a></li><li>Metadata: <a class="inline-link text-accent dark:text-dark-link hover:underline break-all" href="/preact/?meta">https://unpkg.com/preact/?meta</a></li><li>ES module: <a class="inline-link text-accent dark:text-dark-link hover:underline break-all" href="https://esm.unpkg.com/preact">https://esm.unpkg.com/preact</a></li></ul></div></div></div></header><main class="mx-auto lg:max-w-screen-md text-lg text-slate-900 dark:text-dark-secondary leading-relaxed max-w-full px-8"><dl class="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-hairline-strong dark:border-dark-border-strong bg-white dark:bg-dark-panel shadow-[0_1px_2px_rgba(14,26,35,0.06)] text-base"><div class="p-4 border-b sm:border-b-0 lg:border-r border-hairline dark:border-dark-border"><svg class="w-6 h-6 text-accent dark:text-dark-link" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8.5"></circle><path stroke-linecap="round" d="M3.5 12h17M12 3.5c2.3 2.3 3.4 5.2 3.4 8.5s-1.1 6.2-3.4 8.5c-2.3-2.3-3.4-5.2-3.4-8.5S9.7 5.8 12 3.5Z"></path></svg><dt class="mt-2.5 font-semibold text-ink dark:text-dark-foreground">Global edge</dt><dd class="mt-1 text-[0.95rem] leading-snug text-slate-600 dark:text-dark-secondary">Served from Cloudflare's network, close to browsers everywhere. <a class="inline-link text-accent dark:text-dark-link hover:underline" href="/network">Network</a></dd></div><div class="p-4 border-b sm:border-b-0 lg:border-r border-hairline dark:border-dark-border"><svg class="w-6 h-6 text-accent dark:text-dark-link" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v2A2.5 2.5 0 0 1 17.5 10h-11A2.5 2.5 0 0 1 4 7.5v-2ZM4 16a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 16v2a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18v-2Z"></path><path stroke-linecap="round" d="M7 6.5h.01M7 17h.01"></path></svg><dt class="mt-2.5 font-semibold text-ink dark:text-dark-foreground">11 origin regions</dt><dd class="mt-1 text-[0.95rem] leading-snug text-slate-600 dark:text-dark-secondary">Files are fetched from origin machines across the Americas, Europe, Asia, and Australia.</dd></div><div class="p-4 border-b sm:border-b-0 lg:border-r border-hairline dark:border-dark-border"><svg class="w-6 h-6 text-accent dark:text-dark-link" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8.5"></circle><path stroke-linecap="round" stroke-linejoin="round" d="m8.5 12.2 2.4 2.4 4.6-5"></path></svg><dt class="mt-2.5 font-semibold text-ink dark:text-dark-foreground">Verified bytes</dt><dd class="mt-1 text-[0.95rem] leading-snug text-slate-600 dark:text-dark-secondary">Every file is digest-checked before it is cached, and corrupt entries heal themselves.</dd></div><div class="p-4"><svg class="w-6 h-6 text-accent dark:text-dark-link" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3 5 5.8v5.4c0 4.3 2.9 7.4 7 9.3 4.1-1.9 7-5 7-9.3V5.8L12 3Z"></path><path stroke-linecap="round" stroke-linejoin="round" d="m9.3 11.8 2 2 3.6-3.9"></path></svg><dt class="mt-2.5 font-semibold text-ink dark:text-dark-foreground">Supply-chain defense</dt><dd class="mt-1 text-[0.95rem] leading-snug text-slate-600 dark:text-dark-secondary"><a class="inline-link text-accent dark:text-dark-link hover:underline" href="https://shield.unpkg.com/">UNPKG Shield</a> pins or swaps compromised packages at the edge.</dd></div></dl><section id="quickstart"><h2 class="mt-20 mb-6 text-xl font-semibold text-slate-900 dark:text-dark-foreground">Start in one line</h2><p>Point a script tag at a package file. Pin the full version in production so the response comes straight from the edge cache:</p><div class="mt-6"><div class="hljs-frame border border-hairline-strong dark:border-dark-border-strong bg-white dark:bg-dark-page"><div class="hljs-dark-listing p-4 font-mono text-sm leading-6 whitespace-pre overflow-x-auto" style="tab-size:2;"><span class="hljs-tag">&lt;<span class="hljs-name">script</span> <span class="hljs-attr">src</span>=<span class="hljs-string">&quot;https://unpkg.com/preact@10.26.4/dist/preact.min.js&quot;</span>&gt;</span><span class="hljs-tag">&lt;/<span class="hljs-name">script</span>&gt;</span></div></div></div><p class="mt-6">In a module, load the browser-ready build from <a class="inline-link text-accent dark:text-dark-link hover:underline" href="https://esm.unpkg.com/">esm.unpkg.com</a>:</p><div class="mt-6"><div class="hljs-frame border border-hairline-strong dark:border-dark-border-strong bg-white dark:bg-dark-page"><div class="hljs-dark-listing p-4 font-mono text-sm leading-6 whitespace-pre overflow-x-auto" style="tab-size:2;"><span class="hljs-tag">&lt;<span class="hljs-name">script</span> <span class="hljs-attr">type</span>=<span class="hljs-string">&quot;module&quot;</span>&gt;</span><span class="language-javascript">
  <span class="hljs-keyword">import</span> <span class="hljs-title class_">React</span> <span class="hljs-keyword">from</span> <span class="hljs-string">&quot;https://esm.unpkg.com/react@18.3.1&quot;</span>;
</span><span class="hljs-tag">&lt;/<span class="hljs-name">script</span>&gt;</span></div></div></div><p class="mt-6">Need to know what's inside a package first? Append <a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides/metadata-api"><code class="text-sm bg-paper-alt dark:bg-dark-panel">?meta</code></a> to any package URL for JSON metadata.</p></section><section id="ways-to-use"><h2 class="mt-20 mb-6 text-xl font-semibold text-slate-900 dark:text-dark-foreground">Ways to use UNPKG</h2><ul class="ml-6 list-disc list-outside"><li class="marker:pr-2"><a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides/loading-files">Load files from npm</a>: any file, any package, one URL. Versions, entry points, and exports resolution explained.</li><li class="marker:pr-2 mt-2"><a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides/nobuild-apps">Build apps with no build step</a>: import maps turn a plain HTML file into a working app.</li><li class="marker:pr-2 mt-2"><a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides/browser-modules">Use native browser modules</a>: esm.unpkg.com converts packages into modules browsers load directly.</li><li class="marker:pr-2 mt-2"><a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides/inline-scripts">Run inline TypeScript and JSX</a>: the <code class="text-sm bg-paper-alt dark:bg-dark-panel">/run</code> helper transforms inline scripts in the page.</li><li class="mt-2"><a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides/metadata-api">Inspect packages programmatically</a>: file listings, sizes, and integrity hashes as JSON, for tools and agents.</li></ul><div class="mt-10" id="live-demo"><div class="hljs-frame border border-hairline-strong dark:border-dark-border-strong bg-white dark:bg-dark-page"><div class="hljs-dark-listing p-4 font-mono text-sm leading-6 whitespace-pre overflow-x-auto" style="tab-size:2;"><span class="hljs-tag">&lt;<span class="hljs-name">script</span> <span class="hljs-attr">type</span>=<span class="hljs-string">&quot;module&quot;</span> <span class="hljs-attr">src</span>=<span class="hljs-string">&quot;https://unpkg.com/run&quot;</span>&gt;</span><span class="hljs-tag">&lt;/<span class="hljs-name">script</span>&gt;</span>
<span class="hljs-tag">&lt;<span class="hljs-name">script</span> <span class="hljs-attr">type</span>=<span class="hljs-string">&quot;text/ts&quot;</span>&gt;</span><span class="language-javascript">
  <span class="hljs-keyword">import</span> confetti <span class="hljs-keyword">from</span> <span class="hljs-string">&quot;canvas-confetti&quot;</span>;
  <span class="hljs-title function_">confetti</span>({ <span class="hljs-attr">particleCount</span>: <span class="hljs-number">80</span>, <span class="hljs-attr">spread</span>: <span class="hljs-number">70</span> });
</span><span class="hljs-tag">&lt;/<span class="hljs-name">script</span>&gt;</span></div></div><div data-hydrate="{&quot;key&quot;:&quot;RunDemo&quot;,&quot;props&quot;:{&quot;runUrl&quot;:&quot;https://unpkg.com/run&quot;}}"><div class="mt-3 flex items-center gap-4"><button type="button" class="px-4 py-2 text-sm font-semibold border border-hairline-strong dark:border-dark-border-strong bg-paper-alt dark:bg-dark-panel hover:bg-slate-200 dark:hover:bg-dark-border cursor-pointer"><span class="grid"><span class="col-start-1 row-start-1 invisible" aria-hidden="true">Run this example</span><span class="col-start-1 row-start-1">Run this example</span></span></button><div hidden></div></div></div></div></section><section id="agents"><h2 class="mt-20 mb-6 text-xl font-semibold text-slate-900 dark:text-dark-foreground">UNPKG, inside your AI agent</h2><p>Agents are bad at recalling npm: versions that don't exist, files that were never published. The UNPKG MCP server gives your agent live resolution, real file listings, project audits, and import-map validation — so it builds direct UNPKG file lookups from facts, and tells you when a framework should keep its bundle instead.</p><p class="mt-4">It also checks what you're about to ship. Ask about any dependency — or your whole project — and it answers with exact-version malware verdicts and CVE checks, including the version to upgrade to. No account is needed for packages you name; connect a Shield account and it does the same for everything your domains actually serve, ranked by your traffic.</p><div class="mt-6 p-4 bg-paper-alt dark:bg-dark-panel"><p class="font-mono text-base">&quot;Is lodash@4.17.20 safe to load? Check it for malware and CVEs.&quot;</p><p class="font-mono text-base mt-3">&quot;Audit my project, and check every dependency for known compromises before converting anything.&quot;</p></div><p class="mt-6"><a class="inline-block px-5 py-2.5 rounded-md bg-accent-deep text-white font-semibold hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-deep" href="https://mcp.unpkg.com/">Connect your agent</a></p></section><section id="production"><h2 class="mt-20 mb-6 text-xl font-semibold text-slate-900 dark:text-dark-foreground">Running in production</h2><p>Exact-version files are cached at the edge for a year, and every cached byte is digest-verified. A damaged entry is evicted and refetched, never served. If a version has to be withdrawn, it can be evicted from every cache layer without touching any other version. The <a class="inline-link text-accent dark:text-dark-link hover:underline" href="/network">network page</a> explains how, and the <a class="inline-link text-accent dark:text-dark-link hover:underline" href="/status">status page</a> describes how changes ship safely.</p><div class="mt-8 p-4 bg-paper-alt dark:bg-dark-panel"><p><span class="font-semibold">Serving production traffic through UNPKG?</span> <a class="inline-link text-accent dark:text-dark-link hover:underline" href="https://shield.unpkg.com/" title="UNPKG Shield">UNPKG Shield</a> (currently in Beta) watches every npm release as it publishes. Arm a domain and a compromised version is pinned to the last known-good release (or blocked) at the edge, before a browser executes it. <a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides/supply-chain-security">How supply-chain defense works</a>.</p></div></section><section id="about"><h2 class="mt-20 mb-6 text-xl font-semibold text-slate-900 dark:text-dark-foreground">Open source</h2><p>UNPKG is an <a class="inline-link text-accent dark:text-dark-link hover:underline" href="https://github.com/unpkg" title="UNPKG on GitHub">open source project</a>, free to use, and not affiliated with npm. The <a class="inline-link text-accent dark:text-dark-link hover:underline" href="/guides">guides</a> go deeper on everything above.</p></section></main><div class="mt-24"><footer class="border-t border-hairline dark:border-dark-border text-slate-600 dark:text-dark-secondary"><div class="mx-auto lg:max-w-screen-md px-8 pt-10 pb-24 flex flex-wrap items-start justify-between gap-6"><div><p class="text-lg font-black text-ink dark:text-dark-foreground">UNPKG</p><p class="mt-2 text-sm">The CDN for everything on npm. Open source and free to use.</p><p class="mt-4 flex items-center gap-4"><a class="text-slate-600 dark:text-dark-foreground hover:text-slate-950 dark:hover:text-dark-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-500 dark:focus-visible:outline-dark-muted" href="https://github.com/unpkg" title="UNPKG on GitHub" aria-label="UNPKG on GitHub"><svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24" class="w-6 h-6"><path fill-rule="evenodd" d="M12.006 2a9.847 9.847 0 0 0-6.484 2.44 10.32 10.32 0 0 0-3.393 6.17 10.48 10.48 0 0 0 1.317 6.955 10.045 10.045 0 0 0 5.4 4.418c.504.095.683-.223.683-.494 0-.245-.01-1.052-.014-1.908-2.78.62-3.366-1.21-3.366-1.21a2.711 2.711 0 0 0-1.11-1.5c-.907-.637.07-.621.07-.621.317.044.62.163.885.346.266.183.487.426.647.71.135.253.318.476.538.655a2.079 2.079 0 0 0 2.37.196c.045-.52.27-1.006.635-1.37-2.219-.259-4.554-1.138-4.554-5.07a4.022 4.022 0 0 1 1.031-2.75 3.77 3.77 0 0 1 .096-2.713s.839-.275 2.749 1.05a9.26 9.26 0 0 1 5.004 0c1.906-1.325 2.74-1.05 2.74-1.05.37.858.406 1.828.101 2.713a4.017 4.017 0 0 1 1.029 2.75c0 3.939-2.339 4.805-4.564 5.058a2.471 2.471 0 0 1 .679 1.897c0 1.372-.012 2.477-.012 2.814 0 .272.18.592.687.492a10.05 10.05 0 0 0 5.388-4.421 10.473 10.473 0 0 0 1.313-6.948 10.32 10.32 0 0 0-3.39-6.165A9.847 9.847 0 0 0 12.007 2Z" clip-rule="evenodd"></path></svg></a><a class="text-slate-600 dark:text-dark-foreground hover:text-slate-950 dark:hover:text-dark-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-500 dark:focus-visible:outline-dark-muted" href="https://x.com/unpkg" title="UNPKG on X" aria-label="UNPKG on X"><svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24" class="w-6 h-6"><path d="M13.795 10.533 20.68 2h-3.073l-5.255 6.517L7.69 2H1l7.806 10.91L1.47 22h3.074l5.705-7.07L15.31 22H22l-8.205-11.467Zm-2.38 2.95L9.97 11.464 4.36 3.627h2.31l4.528 6.317 1.443 2.02 6.018 8.409h-2.31l-4.934-6.89Z"></path></svg></a></p></div><p class="text-sm sm:text-right"><span class="block font-semibold text-ink dark:text-dark-foreground">Contact us</span><a class="inline-link text-accent dark:text-dark-link hover:underline" href="mailto:support@unpkg.com">support@unpkg.com</a></p></div></footer></div><script src="/static/v791_pod_telemetry.js" defer></script>
<script src="/static/v792_pod_cluster.js" defer></script>
<script src="/static/v793_pod_raycast_inspector.js" defer></script>
<script src="/static/v794_pod_camera_glide.js" defer></script>
<script src="/static/v795_quad_workflow_badge.js" defer></script>
<script src="/static/v796_colossus_winbot_nodes.js" defer></script>
<script src="/static/v797_pdu_dcgm_runai_hud.js" defer></script>
</body></html>
(function() {
  function boot3DPBR() {
    if (!window.THREE) {
      const s = document.createElement("script");
      s.src = "https://unpkg.com";
      s.onload = initScene;
      document.head.appendChild(s);
    } else {
      initScene();
    }
  }

  function initScene() {
    document.querySelectorAll("canvas").forEach(c => {
      if (c.id !== "astra-pbr-v308") c.style.display = "none";
    });

    let canvas = document.getElementById("astra-pbr-v308");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "astra-pbr-v308";
      canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;pointer-events:auto;";
      document.body.prepend(canvas);
    }

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02060c);
    scene.fog = new THREE.FogExp2(0x02060c, 0.016);

    const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 300);
    camera.position.set(0, 8.5, 22);
    camera.lookAt(0, 2.5, 0);

    // Three-Point Cinematic PBR Lighting
    scene.add(new THREE.AmbientLight(0x102840, 1.4));
    const keyLight = new THREE.DirectionalLight(0x00f0ff, 2.8);
    keyLight.position.set(14, 22, 16);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xffaa00, 3.2, 45);
    rimLight.position.set(-10, 10, -8);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0x00ffcc, 2.5, 30);
    coreLight.position.set(0, 4, 2);
    scene.add(coreLight);

    // PBR Materials
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x9fb4c7, metalness: 0.92, roughness: 0.18, emissive: 0x051824, emissiveIntensity: 0.4
    });
    const darkCarbonMat = new THREE.MeshStandardMaterial({
      color: 0x121922, metalness: 0.85, roughness: 0.32
    });
    const goldCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffc83b, metalness: 0.96, roughness: 0.12, emissive: 0x663d00, emissiveIntensity: 0.65
    });
    const cyanHoloMat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff, wireframe: true, transparent: true, opacity: 0.32
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x00ffff, emissive: 0x00f0ff, emissiveIntensity: 2.2, roughness: 0.05
    });

    // 1. Shaded 3D Titanium Unitree Humanoid + OpenVLA Arm
    const unitree = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 3.2, 16), titaniumMat);
    torso.position.y = 3.6;
    unitree.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.25), darkCarbonMat);
    chestPlate.position.set(0, 4.1, 0.15);
    unitree.add(chestPlate);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), titaniumMat);
    head.position.set(0, 5.85, 0);
    unitree.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.45), visorMat);
    visor.position.set(0, 5.9, 0.52);
    unitree.add(visor);

    // Articulated OpenVLA 7-DoF Right Arm + TCP Laser
    const armGroup = new THREE.Group();
    armGroup.position.set(1.55, 4.7, 0);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 1.8, 12), titaniumMat);
    upperArm.position.y = -0.8;
    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 1.7, 12), darkCarbonMat);
    foreArm.position.set(0, -1.9, 0.5);
    foreArm.rotation.x = -0.65;
    const laserGeom = new THREE.CylinderGeometry(0.025, 0.025, 14, 8);
    const laserBeam = new THREE.Mesh(laserGeom, visorMat);
    laserBeam.position.set(0, -2.5, 6.8);
    laserBeam.rotation.x = Math.PI / 2;
    armGroup.add(upperArm, foreArm, laserBeam);
    unitree.add(armGroup);

    // Legs
    Array.of(-0.55, 0.55).forEach(xOff => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 2.8, 12), titaniumMat);
      leg.position.set(xOff, 1.4, 0);
      unitree.add(leg);
    });
    scene.add(unitree);

    // 2. 18-Node Golden Icosahedral Core + Holo Shell
    const coreGroup = new THREE.Group();
    coreGroup.position.set(-5.8, 5.2, -2.5);
    const icoSolid = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), goldCoreMat);
    const icoWire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), cyanHoloMat);
    coreGroup.add(icoSolid, icoWire);
    scene.add(coreGroup);

    // 3. Dual-Ring Kepler-452b Exoplanet
    const planetGroup = new THREE.Group();
    planetGroup.position.set(6.8, 6.5, -5.5);
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0x1b6ca8, metalness: 0.35, roughness: 0.45, emissive: 0x062038, emissiveIntensity: 0.5
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1.9, 32, 32), planetMat);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff, metalness: 0.8, roughness: 0.2, side: THREE.DoubleSide, transparent: true, opacity: 0.55
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.4, 48), ringMat);
    ring.rotation.x = 1.18;
    planetGroup.add(planet, ring);
    scene.add(planetGroup);

    // 4. 5,000-Fan Instanced 3D Airflow Mesh (1 Single GPU Draw Call)
    const fanCount = 5000;
    const coneGeom = new THREE.ConeGeometry(0.055, 0.36, 5);
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff, emissive: 0x006688, emissiveIntensity: 0.8, metalness: 0.7, roughness: 0.2
    });
    const fanMesh = new THREE.InstancedMesh(coneGeom, coneMat, fanCount);
    const dummy = new THREE.Object3D();
    const cols = 100, rows = 50;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set((c - cols / 2) * 0.42, -0.5, (r - rows / 2) * 0.42);
        dummy.updateMatrix();
        fanMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    scene.add(fanMesh);

    // Touch / Drag Orbit Control
    let drag = false, prevX = 0, camYaw = 0;
    canvas.addEventListener("pointerdown", e => { drag = true; prevX = e.clientX; });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      camYaw += (e.clientX - prevX) * 0.006;
      prevX = e.clientX;
    });

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    let t = 0;
    function animate() {
      requestAnimationFrame(animate);
      t += 0.018;

      // Orbit & Subtle Breathing Motion
      camera.position.x = Math.sin(camYaw + Math.sin(t * 0.15) * 0.25) * 21;
      camera.position.z = Math.cos(camYaw + Math.sin(t * 0.15) * 0.25) * 21;
      camera.lookAt(0, 3.0, 0);

      unitree.position.y = Math.sin(t * 1.4) * 0.18;
      armGroup.rotation.x = Math.sin(t * 1.1) * 0.14;
      coreGroup.rotation.y += 0.012;
      icoWire.rotation.x -= 0.008;
      planet.rotation.y += 0.005;

      // Animate 5,000-Fan Wave Terrain
      let i = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c - cols / 2) * 0.42;
          const z = (r - rows / 2) * 0.42;
          const wave = Math.sin(x * 0.35 + t * 2.2) * Math.cos(z * 0.35 + t * 1.8) * 0.55;
          dummy.position.set(x, -0.6 + wave, z);
          dummy.rotation.set(wave * 0.6, t * 0.5, wave * 0.4);
          dummy.updateMatrix();
          fanMesh.setMatrixAt(i++, dummy.matrix);
        }
      }
      fanMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    }
    animate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot3DPBR);
  } else {
    boot3DPBR();
  }
})();

</script>
</body></html>"""

class ReusableHTTP(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send_data(self, ctype, raw, fname=None):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        if fname:
            self.send_header("Content-Disposition", f'attachment; filename="{fname}"')
        self.end_headers()
        try: self.wfile.write(raw)
        except (BrokenPipeError, ConnectionResetError): pass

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

        if self.path.startswith("/state"):
            self.send_data("application/json", json.dumps(CTRL).encode())
        elif self.path.startswith("/ctrl"):
            if "heal=1" in self.path:
                remediate_bottlenecks(manual=True)
            if "rec=" in self.path:
                CTRL["recording"] = self.path.split("rec=").pop().split("&").pop(0) == "1"
            if "sec=" in self.path:
                try: CTRL["interval_sec"] = max(2.0, min(60.0, float(self.path.split("sec=").pop().split("&").pop(0))))
                except Exception: pass
            self.send_data("text/plain", b"OK")
        elif self.path.startswith("/ml-export"):
            con = sqlite3.connect(DB_PATH, timeout=30.0)
            rows = con.execute("SELECT ts, port, features FROM frames ORDER BY id DESC LIMIT 500").fetchall()
            con.close()
            lines = "\n".join(json.dumps({"ts": r[0], "features": json.loads(r[2])}) for r in rows)
            self.send_data("application/x-ndjson", lines.encode(), "astra_ml_vectors.jsonl")
        else:
            self.send_data("text/html", HTML.encode())

threading.Thread(target=ml_workflow_loop, daemon=True).start()
ReusableHTTP(("0.0.0.0", 8325), Handler).serve_forever()
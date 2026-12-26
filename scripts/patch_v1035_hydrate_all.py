import pathlib, py_compile

HOME = pathlib.Path.home()
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = deck.read_text(encoding="utf-8")

# Replace the entire <script>...</script> block on :8366 with clean, self-contained, error-isolated JS
clean_script = """<script>
const c=document.getElementById('gpuCanvas'),x=c?c.getContext('2d'):null;let t=0;
function draw(){if(c&&x){c.width=c.clientWidth;x.clearRect(0,0,c.width,c.height);for(let i=0;i<5;i++){x.beginPath();x.strokeStyle=['#38bdf8','#22c55e','#a855f7','#f59e0b','#f43f5e'][i];for(let px=0;px<c.width;px+=6){const py=60+Math.sin(px*0.02+t+i)*24*Math.cos(px*0.005-t*0.5);px?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}t+=0.05;}requestAnimationFrame(draw);}
draw();

async function runWf(w){
  const o=document.getElementById('wfOut');if(o)o.innerHTML='Executing '+w+'...';
  const r=await fetch('/run?wf='+encodeURIComponent(w));const d=await r.json();
  if(o)o.innerHTML=`<b style="color:#4ade80">[✓ RECEIPT ${d.receipt}]</b> ${d.workflow||w} @ ${d.ts}`;
  const wt=document.getElementById('wfTbl');
  if(wt&&Array.isArray(d.recent))wt.innerHTML=d.recent.map(x=>`<tr style="border-bottom:1px solid #052e16"><td>${x.ts}</td><td><b>${x.wf}</b></td><td><code>${x.sha}</code></td><td>${x.out}</td></tr>`).join('');
}

async function loadHs(g){
  const r=await fetch('/hyperscale?gpus='+g);const d=await r.json();
  const l=d.liquid_loop_and_thermal_buffer||{},c=d.cpu_boundary||{},s=d.logical_supercomputer||{},f=s.optical_fiber_pathways||{},mw=d.grid_to_chip_mw||{};
  const b=document.getElementById('hsBody');
  if(b)b.innerHTML=`<b>Thermal Buffer Tank:</b> <span style="color:#38bdf8">${l.thermal_buffer_tank_l} L</span> (${l.cutover_ride_through_min}m ride-through) | <b>PG25 Loop:</b> ${l.reality_flow_lps} L/s (${l.secondary_tcs_volume_l} L TCS, ${l.supply_return_c})<br><b>CPU Boundary:</b> ${c.dual_socket_hosts} Host CPUs | PCIe Gen5 DMA: <b>${c.pcie_gen5_dma_gbs_per_gpu} GB/s/GPU</b> | CXL: <b>${c.numa_cxl_pool_tb} TB</b> | <b style="color:#4ade80">${c.boundary_state}</b><br><b>One Logical Supercomputer:</b> Bisection <b>${s.bisection_bandwidth_tbps} Tbps</b> | <b>${f.trunks}</b> | Hop: <b>${f.hop_latency_ns} ns</b> | Substation: <b style="color:#fbbf24">${mw.substation_draw_mw} MW</b> (PUE ${mw.pue})`;
}

async function loadUsdTwin(){
  const r=await fetch('/usd-twin');const d=await r.json();
  const g=d.geospatial_usgs||{},u=d.openusd_stage||{},s=d.simready_and_cabling_ai||{},t=(d.tft_forecast||{}).horizons||{};
  const b=document.getElementById('usdTwinBody');
  if(b)b.innerHTML=`<b>USGS Geospatial:</b> ${g.elevation_m}m ASL (${g.source}) | ${g.grade_clearance}<br><b>OpenUSD Stage:</b> <code>${u.root}</code> (${u.composed_layers} Layers, SHA <code>${u.usd_sha256}</code>) | <b>CAD:</b> ${u.multi_cad}<br><b>SimReady &amp; Cabling AI:</b> <span style="color:#4ade80">${s.equipment_validated}</span> | ${s.cabling_audit}<br><b>TFT Forecast:</b> +15m: <b>${(t['+15m']||{}).pred_mw} MW</b> (${(t['+15m']||{}).cold_plate_c}°C) | +1h: <b>${(t['+1h']||{}).pred_mw} MW</b> | +6h: <b>${(t['+6h']||{}).pred_mw} MW</b>`;
}

async function searchHcd(){
  const q=(document.getElementById('hcdQ')||{}).value||'OpenUSD PG25 optical fiber';
  const r=await fetch('/hcd-search?q='+encodeURIComponent(q));const d=await r.json();
  const m=d.top_match||{},b=document.getElementById('hcdBody');
  if(b)b.innerHTML=`<b>Engine:</b> ${d.engine} (${d.rag_latency_ms} ms) | <b>Top Match [${m.modality}]:</b> <code>${m.doc_id}</code> (Score: <b style="color:#4ade80">${m.score}</b>, GovHash: <code>${m.gov_hash}</code>)<br><span style="color:#94a3b8">${m.snippet||''}</span>`;
}

async function refreshApi(){
  const r=await fetch('/api');const d=await r.json();
  const h=d.htop||{},hb=document.getElementById('htopLive');
  if(hb)hb.innerHTML=`<b>TERMUX HTOP:</b> RAM Avail <b>${h.ram_avail_mb}/${h.ram_total_mb} MB</b> | CPU Load <b>${h.load_1m}</b> | Flash Free <b>${h.free_gb} GB</b> | Stream: <b style="color:#4ade80">AJAX-GZIP LIVE</b>`;
  const ss=d.sat_solar||{},sat=ss.sat||{},sol=ss.solar||{};
  const sc=document.getElementById('satCard');
  if(sc&&sat.constellation)sc.innerHTML=`<b style="color:#38bdf8">GLOBAL SATELLITE // ${sat.constellation}</b><div style="margin-top:4px;color:#cbd5e1">Elev: <b>${sat.gso_elev_deg}°</b> | Ka: <b>${sat.ka_ghz} GHz</b> | Doppler: <b>${sat.doppler_khz} kHz</b> | <b style="color:#4ade80">${sat.link}</b></div>`;
  const sl=document.getElementById('solCard');
  if(sl&&sol.noaa_f107_sfu)sl.innerHTML=`<b style="color:#fbbf24">SOLAR TELEMETRY // NOAA F10.7: ${sol.noaa_f107_sfu} SFU</b><div style="margin-top:4px;color:#cbd5e1">Irradiance: <b>${sol.irradiance_wm2} W/m²</b> | Array: <b style="color:#4ade80">${sol.grid_yield_kw} kW</b> (${sol.source})</div>`;
  const rt=d.repo_templates||{},rc=document.getElementById('repoCard');
  if(rc&&Array.isArray(rt.commits))rc.innerHTML=`<b style="color:#a855f7">5-REPO WORKFLOWS, COMMITS &amp; DATACENTER TEMPLATES (${rt.repos_synced}/5 SYNCED)</b><div style="margin-top:4px;color:#cbd5e1">${rt.commits.map(c=>`<code>${c.repo}@${c.sha}</code>`).join(' | ')}</div>`;
  const gw=d.gh_workflows||[],gb=document.getElementById('ghWfBox');
  if(gb&&gw.length)gb.innerHTML=`<b style="color:#4ade80">PUBLIC GITHUB WORKFLOWS (${gw.length} MAIN BLUEPRINTS ACTIVE ACROSS 5 REPOS)</b><div style="margin-top:4px;color:#cbd5e1">${gw.map(w=>`<code>${w.name}</code>`).join(' | ')}</div>`;
  const pb=document.getElementById('portBadges');
  if(pb&&d.ports)pb.innerHTML=Object.entries(d.ports).map(([pt,up])=>`<a href="http://localhost:${pt}" target="_blank" style="text-decoration:none;padding:6px 10px;border-radius:6px;background:${up?'#052e16':'#3f1d2e'};border:1px solid ${up?'#22c55e':'#f43f5e'};color:#f8fafc;font-size:11px">:${pt} ${up?'UP':'WAIT'}</a>`).join('');
}

loadHs(16384);loadUsdTwin();searchHcd();refreshApi();
setInterval(refreshApi, 3000);
</script>"""

# Escape curly braces for Python f-string
escaped_script = clean_script.replace("{", "{{").replace("}", "}}")
s_idx = src.find("<script>")
e_idx = src.find("</script>", s_idx) + len("</script>")
if s_idx != -1 and e_idx != -1:
    src = src[:s_idx] + escaped_script + src[e_idx:]

# Point :8355 VDC-BETA nav link to :8350/?twin=beta so it always opens HTML, and add :8090 FORENSIC link
for f in (HOME / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py", deck, HOME / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"):
    if not f.exists():
        continue
    t = f.read_text(encoding="utf-8") if f != deck else src
    t = t.replace('href="http://localhost:8355"', 'href="http://localhost:8350/?twin=beta"')
    if "8090/forensic" not in t and ":8435 SEC+SQLVM</a></div>" in t:
        t = t.replace(':8435 SEC+SQLVM</a></div>', ':8435 SEC+SQLVM</a><a href="http://localhost:8090/forensic" style="color:#fbbf24;text-decoration:none;padding:3px 7px;border:1px solid #b45309;border-radius:5px">:8090 FORENSIC</a></div>', 1)
    f.write_text(t, encoding="utf-8")
    py_compile.compile(str(f), doraise=True)
    print("[✓] Hydrated & compiled:", f.name)

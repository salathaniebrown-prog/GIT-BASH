import pathlib, py_compile

HOME = pathlib.Path.home()
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = deck.read_text(encoding="utf-8")

# 1. Add /hyperscale?gpus=N dynamic sizing API route
hs_route = '''        if self.path.startswith("/hyperscale"):
            import importlib.util, urllib.parse
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            gpus = max(64, min(65536, int(qs.get("gpus", ["2048"])[0])))
            spec = importlib.util.spec_from_file_location("hs_mod", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/hyperscale_ai_center_v1028.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.compute_hyperscale_telemetry(gpus=gpus)).encode(), "application/json")
            return
        if self.path.startswith("/run"):'''

if 'startswith("/hyperscale")' not in src:
    src = src.replace('        if self.path.startswith("/run"):', hs_route, 1)

# 2. Add interactive One-Logical-Supercomputer panel with GPU scale selector (512 -> 16,384 GPUs)
panel = '''<div style="background:#0f172a;border:1px solid #0ea5e9;border-radius:8px;padding:10px;margin-top:8px;font-size:11px">
<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
<b style="color:#38bdf8">ONE LOGICAL SUPERCOMPUTER // THERMAL BUFFER + PG25 LOOP + CPU BOUNDARY + OPTICAL FIBER</b>
<select id="gpuScaleSel" onchange="loadHs(this.value)" style="background:#020617;color:#4ade80;border:1px solid #38bdf8;border-radius:5px;padding:3px 6px;font-family:monospace;font-size:11px">
<option value="512">512 GPUs (32 Racks)</option>
<option value="2048" selected>2,048 GPUs (128 Racks)</option>
<option value="8192">8,192 GPUs (512 Racks)</option>
<option value="16384">16,384 GPUs (1,024 Racks)</option>
</select></div>
<div id="hsBody" style="margin-top:6px;color:#cbd5e1;line-height:1.5">Sizing thermal buffer, PG25 liquid loop, CPU boundary &amp; optical fiber trunks...</div></div>
<div id="portBadges"'''

hs_js = '''async function loadHs(g){{const r=await fetch('/hyperscale?gpus='+g);const d=await r.json();const l=d.liquid_loop_and_thermal_buffer||{{}};const c=d.cpu_boundary||{{}};const s=d.logical_supercomputer||{{}};const f=s.optical_fiber_pathways||{{}};const mw=d.grid_to_chip_mw||{{}};const b=document.getElementById('hsBody');if(b)b.innerHTML=`<b>Thermal Buffer Tank:</b> <span style="color:#38bdf8">${{l.thermal_buffer_tank_l}} L</span> (${{l.cutover_ride_through_min}}m ride-through) | <b>PG25 Liquid Loop:</b> ${{l.reality_flow_lps}} L/s (${{l.secondary_tcs_volume_l}} L TCS, ${{l.supply_return_c}})<br><b>CPU Boundary:</b> ${{c.dual_socket_hosts}} Host CPUs | PCIe Gen5 DMA: <b>${{c.pcie_gen5_dma_gbs_per_gpu}} GB/s/GPU</b> | CXL Pool: <b>${{c.numa_cxl_pool_tb}} TB</b> | State: <b style="color:#4ade80">${{c.boundary_state}}</b><br><b>One Logical Supercomputer:</b> Bisection <b>${{s.bisection_bandwidth_tbps}} Tbps</b> | <b>${{f.trunks}}</b> | Hop: <b>${{f.hop_latency_ns}} ns</b> | Substation: <b style="color:#fbbf24">${{mw.substation_draw_mw}} MW</b> (PUE ${{mw.pue}})`;}}loadHs(2048);\nasync function runWf(w)'''

if 'id="hsBody"' not in src:
    src = src.replace('<div id="portBadges"', panel, 1)
    src = src.replace("async function runWf(w)", hs_js, 1)

deck.write_text(src, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired One-Logical-Supercomputer HUD & live GPU scale selector into :8366")

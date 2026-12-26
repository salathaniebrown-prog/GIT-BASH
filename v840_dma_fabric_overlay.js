(function () {
  const ID = "astra-v865-deck";
  const old = document.getElementById(ID);
  if (old) old.remove();

  const API = window.location.origin;
  let open = false, tab = "nvl", ov = true, dpc = 1, vmode = "nvswitch";

  const wrap = document.createElement("div");
  wrap.id = ID;
  wrap.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:10000;font-family:monospace;font-size:11px;color:#e2e8f0;";

  const btn = document.createElement("button");
  btn.textContent = "⚡ ASTRA DECK [OPEN]";
  btn.style.cssText = "padding:6px 12px;border-radius:6px;border:1px solid #38bdf8;background:#080e1a;color:#38bdf8;font-family:monospace;font-weight:bold;cursor:pointer;";

  const box = document.createElement("div");
  box.style.cssText = "display:none;margin-top:6px;width:345px;max-height:76vh;overflow-y:auto;background:rgba(8,14,26,0.96);border:1px solid #38bdf8;border-radius:8px;padding:10px;line-height:1.45;";

  const ovBtn = document.createElement("button");
  ovBtn.textContent = "⚡ 100% OVERDRIVE (Tap for 85%)";
  ovBtn.style.cssText = "width:100%;margin-bottom:6px;padding:4px;border-radius:4px;border:1px solid #fbbf24;background:#78350f;color:#fef3c7;font-family:monospace;font-size:10.5px;cursor:pointer;";

  const row = document.createElement("div");
  row.style.cssText = "display:flex;gap:4px;margin-bottom:8px;";

  const body = document.createElement("div");
  body.textContent = "Loading telemetry...";

  [["pc", "9995WX PC"], ["racks", "Rack-03"], ["nvl", "NVL72/Mem"], ["ports", "All Ports"]].forEach(([k, label]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "flex:1;padding:4px;border-radius:4px;border:1px solid #334155;background:#0f172a;color:#cbd5e1;font-family:monospace;font-size:10px;cursor:pointer;";
    b.onclick = () => { tab = k; draw(); };
    row.appendChild(b);
  });

  box.append(ovBtn, row, body);
  wrap.append(btn, box);
  document.body.appendChild(wrap);

  window.__astraSetMem = async (m, v) => {
    if (m) dpc = m;
    if (v) vmode = v;
    await fetch(`${API}/api/fabric?dpc=${dpc}`).catch(() => {});
    await fetch(`${API}/api/nvl72?mode=${vmode}&profile=VR200-NVL72&util=${ov ? 100 : 85}`).catch(() => {});
    draw();
  };

  btn.onclick = () => {
    open = !open;
    box.style.display = open ? "block" : "none";
    btn.textContent = open ? "⚡ ASTRA DECK [HIDE]" : "⚡ ASTRA DECK [OPEN]";
    if (open) draw();
  };

  ovBtn.onclick = async () => {
    ov = !ov;
    ovBtn.textContent = ov ? "⚡ 100% OVERDRIVE (Tap for 85%)" : "● NOMINAL 85% (Tap for 100%)";
    ovBtn.style.background = ov ? "#78350f" : "#0f172a";
    await fetch(`${API}/api/workstation9995?mode=${ov ? "overdrive" : "nominal"}`).catch(() => {});
    await window.__astraSetMem(dpc, vmode);
  };

  async function draw() {
    if (!open) return;
    try {
      const d = await (await fetch(`${API}/health`, { cache: "no-store" })).json();
      const t = d.telemetry || {};
      const ws = t["workstation_9995wx_8472.py"] || {};
      const r3 = t["rack03_autosync.py"] || {};
      const phys = t["rack_physics_bus_8462.py"] || {};
      const pcm = t["pcm_3d_feed_8466.py"] || {};
      const nvl = await (await fetch(`${API}/api/nvl72?mode=${vmode}`, { cache: "no-store" })).json();
      const mem = await (await fetch(`${API}/api/fabric?dpc=${dpc}`, { cache: "no-store" })).json();

      if (tab === "pc") {
        const gpus = (ws.gpus || []).map(g => `GPU${g.gpu}: <b>${g.vram_used_gb}/${g.vram_gb}GB</b> · ${g.sm_clock_mhz}MHz · ${g.temp_c}°C`).join("<br>");
        const nvme = (ws.nvme_32tb_smart || [])[0] || {};
        body.innerHTML = `<b style="color:#10b981;">WS-9995WX-384GB (:8472)</b><br>Power: <b>${ws.total_power_w || 1515}W</b> | 512GB DDR5 | 32TB NVMe (${nvme.health_remaining_pct || 99}% Life)<br>${gpus}`;
      } else if (tab === "racks") {
        const slots = (r3.slots || []).map(s => `• ${s.slot_id}: <b>${s.kw_draw}kW</b>`).join("<br>");
        const pbuf = pcm.pcm_thermal_buffer || {};
        const sv2 = phys.stratum_v2 || {};
        body.innerHTML = `<b style="color:#34d399;">RACK-03 & PCM (:8460/:8462/:8466)</b><br>${slots}<br>PCM: <b>${pbuf.phase || "ACTIVE"}</b> (${pbuf.latent_reserve_pct || 100}%)<br>Stratum v2: <b>${sv2.sha256_shares_accepted || 0}</b> SHA256 | <b>${sv2.x11_shares_accepted || 0}</b> X11`;
      } else if (tab === "nvl") {
        const hw = nvl.hardware_specs || {}, hyp = nvl.hypervisor_topology || {}, roi = nvl.breakeven_roi || {}, ddr = mem.ddr5_subsystem || {};
        const bStyle = (on) => `padding:3px 6px;border-radius:4px;border:1px solid #38bdf8;background:${on ? "#0284c7" : "#0f172a"};color:#fff;font-family:monospace;font-size:10px;cursor:pointer;`;
        body.innerHTML = [
          `<b style="color:#fbbf24;">NVL72 & MEMORY FABRIC (:8470/:8464)</b>`,
          `Domain: <b>${hyp.interconnect || "NVSwitch"}</b> (${hyp.effective_fabric_gbs || 3000} GB/s | ${hyp.mig_virtual_gpu_slices || 72} Slices)`,
          `DDR5 (${ddr.dpc_mode || dpc} DPC): <b>${ddr.mt_s || 6400} MT/s</b> (${ddr.peak_bw_gbs || 1228.8} GB/s)`,
          `ROI Payback: <b>${roi.payback_months || "--"} mos</b> ($${roi.net_savings_per_hr || 0}/hr net)`,
          `<div style="display:flex;gap:4px;margin-top:6px;">`,
          `<button style="${bStyle(dpc===1)}" onclick="window.__astraSetMem(1,null)">1 DPC (6400)</button>`,
          `<button style="${bStyle(dpc===2)}" onclick="window.__astraSetMem(2,null)">2 DPC (4400)</button></div>`,
          `<div style="display:flex;gap:4px;margin-top:4px;">`,
          `<button style="${bStyle(vmode==='nvswitch')}" onclick="window.__astraSetMem(null,'nvswitch')">NVSwitch</button>`,
          `<button style="${bStyle(vmode==='mig')}" onclick="window.__astraSetMem(null,'mig')">7x MIG</button>`,
          `<button style="${bStyle(vmode==='vfio')}" onclick="window.__astraSetMem(null,'vfio')">VFIO PCIe</button></div>`
        ].join("<br>");
      } else {
        const links = [
          ["8321", "3D Floor (Untouched)", "/"],
          ["8080", "Master Gateway Health", "/health"],
          ["8460", "Rack-03 & Corsair 9000D", "/api/rack03"],
          ["8462", "Physics & Stratum v2", "/api/physics"],
          ["8464", "DDR5 / HBM3e Fabric", "/api/fabric"],
          ["8466", "PCM Thermal Buffer", "/api/pcm"],
          ["8468", "SALATHOCTO-PRIME LiDAR", "/api/trl7"],
          ["8470", "NVL72 Hypervisor", "/api/nvl72"],
          ["8472", "9995WX Quad-Blackwell", "/api/workstation9995"],
          ["8080", "Command Brown Sr. Cyber", "/api/security"]
        ].map(([pt, n, u]) => `<b>:${pt}</b> ${n} — <a href="${API}${u}" target="_blank" style="color:#38bdf8;">Open</a>`).join("<br>");
        body.innerHTML = `<b style="color:#c084fc;">ALL PORTS (VIA :8322)</b><br>${links}`;
      }
    } catch (e) {
      body.textContent = "Gateway syncing...";
    }
  }
  setInterval(draw, 3000);
})();

(function () {
  setInterval(async () => {
    const deck = document.getElementById("astra-v865-deck");
    if (!deck || deck.dataset.v900) return;
    const body = deck.querySelector("div > div:last-child");
    if (!body || !body.innerHTML.includes("ALL PORTS")) return;
    try {
      const m = await (await fetch(window.location.origin + "/api/memory")).json();
      const rows = (m.ports || []).map(x => `<b>:${x.port}</b> ${x.name} — <span style="color:${x.status==='ACTIVE_LOCKED'?'#34d399':'#fbbf24'};">${x.status}</span>`).join("<br>");
      body.innerHTML = `<b style="color:#c084fc;">v1→v900 LOCKED PORT MEMORY</b><br>${rows}`;
    } catch (e) {}
  }, 2500);
})();

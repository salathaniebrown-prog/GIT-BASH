(function () {
  if (window.__ASTRA_V171_ACTIVE) return;
  window.__ASTRA_V171_ACTIVE = true;

  const old = Array.of("astra-v140-rpc-panel", "astra-v154-dock", "astra-v143-aos-card", "astra-v139-hud");
  for (let i = 0; i < old.length; i++) {
    const el = document.getElementById(old.at(i));
    if (el) el.remove();
  }

  const hud = document.createElement("div");
  hud.id = "astra-v171-cockpit";
  hud.style.cssText = "position:fixed;top:44px;left:50%;transform:translateX(-50%);width:min(58vw,345px);z-index:10020;background:rgba(4,12,24,0.93);border:1px solid #00e5ff;color:#cffaff;font:9.5px monospace;padding:6px 8px;border-radius:7px;";
  document.body.appendChild(hud);

  const topRow = document.createElement("div");
  topRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;";
  const title = document.createElement("b");
  title.style.color = "#00ffa6";
  title.textContent = "ASTRA v175 // COMMAND";
  topRow.appendChild(title);

  const rptBtn = document.createElement("button");
  rptBtn.textContent = "RPT";
  rptBtn.style.cssText = "background:#102238;color:#9efcff;border:1px solid #00d4ff;font:8.5px monospace;padding:1px 6px;border-radius:3px;";
  topRow.appendChild(rptBtn);
  hud.appendChild(topRow);

  const r1 = document.createElement("div");
  const r2 = document.createElement("div");
  r2.style.color = "#7affc6";
  const r3 = document.createElement("div");
  r3.style.color = "#b8ff66";
  const logEl = document.createElement("div");
  logEl.style.cssText = "margin-top:4px;background:#020810;padding:3px 5px;border-radius:3px;font:8.5px monospace;color:#9efcff;";
  logEl.textContent = "READY // ALL SUBSYSTEMS UNIFIED";
  hud.appendChild(r1);
  hud.appendChild(r2);
  hud.appendChild(r3);

  const btnBar = document.createElement("div");
  btnBar.style.cssText = "margin-top:4px;display:flex;flex-wrap:wrap;gap:3px;";
  const acts = Array.of("NODES", "TWIST", "COLCON", "SEAL", "G1", "H1", "USD");
  for (let j = 0; j < acts.length; j++) {
    const label = acts.at(j);
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#082436;color:#7cf7ff;border:1px solid #00a8cc;font:8.5px monospace;padding:2px 5px;border-radius:3px;";
    b.addEventListener("click", function () { runAction(label); });
    btnBar.appendChild(b);
  }
  hud.appendChild(btnBar);
  hud.appendChild(logEl);

  async function runAction(act) {
    logEl.textContent = "EXEC " + act + "...";
    let url = "http://localhost:8321/api/rpc_exec?method=ros2.introspect";
    if (act === "TWIST") url = "http://localhost:8321/api/rpc_exec?method=ros2.publish_twist&prompt=forward";
    if (act === "COLCON") url = "http://localhost:8321/api/rpc_exec?method=workspace.colcon_build";
    if (act === "SEAL") url = "http://localhost:8321/api/vault_chain?seal=1";
    if (act === "G1") url = "http://localhost:8321/api/isaac_sim?model=unitree_g1";
    if (act === "H1") url = "http://localhost:8321/api/isaac_sim?model=unitree_h1";
    if (act === "USD") url = "http://localhost:8321/api/isaac_lab?export=1";
    try {
      const res = await fetch(url);
      const d = await res.json();
      logEl.textContent = act + " OK // " + JSON.stringify(d).slice(0, 75);
      poll();
    } catch (e) {
      logEl.textContent = act + " ERR";
    }
  }

  rptBtn.addEventListener("click", async function () {
    const res = await fetch("http://localhost:8321/api/read_report");
    const d = await res.json();
    alert((d.filename || "REPORT") + "\n\n" + (d.content || "").slice(0, 900));
  });

  async function poll() {
    try {
      const res = await fetch("http://localhost:8321/api/cockpit_bundle");
      const b = await res.json();
      const aos = b.aos || {};
      const ae = aos.autoencoder || {};
      const ig = b.vault || {};
      const cl = b.cluster || {};
      const sim = b.isaac || {};
      const rl = b.rl || {};
      r1.textContent = "AOS: " + aos.backhaul_gbps + "Gbps | AE:" + ae.anomaly_sigma + "σ | MESH:" + (cl.cluster_online || "3/5");
      r2.textContent = "VAULT: " + (ig.valid ? "VALID" : "REPAIR") + " #" + (ig.total_blocks || 0) + " (" + (ig.head_hash || "0000") + ")";
      r3.textContent = "ISAAC: " + (sim.stage_prim || "/World/G1").replace("/World/", "") + " | RL#" + (rl.iteration || 0) + " R:" + (rl.mean_reward || 0);
    } catch (e) {}
  }

  setInterval(poll, 2400);
  poll();
})();

(function() {
  const mods = Array.of(
    "/static/v184_frustum_cull.js",
    "/static/v185_hud_ring.js",
    "/static/v186_instanced_cloud.js",
    "/static/v186_ros2_tf_axes.js",
    "/static/v186_vault_beacon.js",
    "/static/v187_ros2_tf_axes.js",
    "/static/v187_instanced_cloud.js",
    "/static/v187_isaac_bounds.js",
    "/static/v188_cluster_nodes.js"
  );
  mods.forEach(function(src) {
    if (!document.querySelector('script[src="' + src + '"]')) {
      const s = document.createElement("script");
      s.src = src;
      s.defer = true;
      document.head.appendChild(s);
    }
  });
})();

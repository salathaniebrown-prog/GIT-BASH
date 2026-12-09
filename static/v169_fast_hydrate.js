(function () {
  if (window.__ASTRA_V169_ACTIVE) return;
  window.__ASTRA_V169_ACTIVE = true;

  async function hydrateOlderRows() {
    const vEl = document.getElementById("v154-l2");
    if (vEl && vEl.firstChild) {
      try {
        const rv = await fetch("http://localhost:8321/api/vault_chain");
        const dv = await rv.json();
        const ig = dv.integrity || {};
        vEl.firstChild.textContent = "VAULT: " + (ig.valid ? "VALID" : "REPAIR") + " | BLK #" + (ig.total_blocks || 0) + " | " + (ig.head_hash || "0000");
        vEl.firstChild.style.color = ig.valid ? "#7affc6" : "#ff8585";
      } catch (e) {}
    }

    const cEl = document.getElementById("v154-l3");
    if (cEl && cEl.firstChild) {
      try {
        const rc = await fetch("http://localhost:8321/api/cluster_mesh");
        const dc = await rc.json();
        const nds = dc.nodes || Array.of();
        const tag = nds.map(function (n) {
          return n.node.split("_").at(0) + ":" + (n.state === "ONLINE" ? n.rtt_ms + "ms" : "STBY");
        }).join(" ");
        cEl.firstChild.textContent = "MESH [" + (dc.cluster_online || "3/5") + "]: " + tag;
      } catch (e) {}
    }

    const iEl = document.getElementById("v167-isaac-txt");
    if (iEl) {
      try {
        const ri = await fetch("http://localhost:8321/api/isaac_sim");
        const di = await ri.json();
        iEl.textContent = "ISAAC [" + (di.stage_prim || "/World/G1").replace("/World/", "") + "] " + (di.physx_hz || 120) + "Hz | F:" + (di.contact_force_n || 0) + "N";
      } catch (e) {}
    }
  }

  setInterval(hydrateOlderRows, 2800);
  setTimeout(hydrateOlderRows, 400);
})();

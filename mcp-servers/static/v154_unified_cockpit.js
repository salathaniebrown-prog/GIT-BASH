(function () {
  if (window.__ASTRA_V154_ACTIVE) return;
  window.__ASTRA_V154_ACTIVE = true;

  const oldIds = Array.of("astra-v143-aos-card", "astra-v136-tf-hud", "astra-v137-status", "astra-v139-hud");
  for (let i = 0; i < oldIds.length; i++) {
    const el = document.getElementById(oldIds.at(i));
    if (el) el.remove();
  }

  const dock = document.createElement("div");
  dock.id = "astra-v154-dock";
  dock.style.cssText = "position:fixed;top:118px;left:50%;transform:translateX(-50%);width:min(92vw,420px);z-index:10002;background:rgba(4,12,24,0.92);border:1px solid #00e5ff;color:#bff8ff;font:9.5px monospace;padding:5px 9px;border-radius:6px;box-shadow:0 0 14px rgba(0,229,255,0.22);";
  dock.innerHTML = "<div id='v154-l1' style='display:flex;justify-content:space-between;align-items:center;'><span>AOS // SYNCING...</span><button id='v154-rca' style='background:#261204;color:#ffbe6b;border:1px solid #ff9d00;font:8.5px monospace;padding:1px 5px;border-radius:3px;'>RCA</button></div><div id='v154-l2' style='margin-top:3px;display:flex;justify-content:space-between;align-items:center;color:#7affc6;'><span>VAULT // CHECKING...</span><button id='v154-seal' style='background:#04291d;color:#6bffb8;border:1px solid #00ffa6;font:8.5px monospace;padding:1px 5px;border-radius:3px;'>SEAL</button></div><div id='v154-l3' style='margin-top:3px;display:flex;justify-content:space-between;align-items:center;color:#9efcff;'><span>CLUSTER // PROBING...</span><button id='v154-scan' style='background:#072438;color:#7cf7ff;border:1px solid #00d4ff;font:8.5px monospace;padding:1px 5px;border-radius:3px;'>SCAN</button></div>";
  document.body.appendChild(dock);

  function keepDockPositioned() {
    const rpc = document.getElementById("astra-v140-rpc-panel");
    if (rpc) {
      const r = rpc.getBoundingClientRect();
      if (r.height > 15) dock.style.top = Math.round(r.bottom + 5) + "px";
    }
  }

  async function refreshAll(forceRca, forceSeal, forceScan) {
    keepDockPositioned();
    try {
      const r1 = await fetch(forceRca ? "http://localhost:8321/api/aos_backhaul?rca=1" : "http://localhost:8321/api/aos_backhaul");
      const aos = await r1.json();
      const ae = aos.autoencoder || {};
      document.getElementById("v154-l1").firstChild.textContent =
        "AOS: " + aos.backhaul_gbps + "Gbps | " + aos.cadu_frames_sec + " CADU/s | AE: " + ae.anomaly_sigma + "σ (" + (aos.anomaly_active ? "ALERT" : "OK") + ")";
    } catch (e) {}

    try {
      const r2 = await fetch(forceSeal ? "http://localhost:8321/api/vault_chain?seal=1" : "http://localhost:8321/api/vault_chain");
      const vl = await r2.json();
      const v = vl.integrity || {};
      const s2 = document.getElementById("v154-l2").firstChild;
      s2.textContent = "VAULT: " + (v.valid ? "VALID" : "REPAIR_NEEDED") + " | BLK #" + (v.total_blocks || 0) + " | HEAD:" + (v.head_hash || "0000");
      s2.style.color = v.valid ? "#7affc6" : "#ff7b7b";
    } catch (e) {}

    try {
      const r3 = await fetch(forceScan ? "http://localhost:8321/api/discover_peers" : "http://localhost:8321/api/cluster_mesh");
      const cl = await r3.json();
      if (cl.nodes) {
        const peerTxt = cl.nodes.map(function (n) {
          return n.node.split("_").at(0) + ":" + (n.state === "ONLINE" ? n.rtt_ms + "ms" : "STBY");
        }).join(" ");
        document.getElementById("v154-l3").firstChild.textContent = "MESH [" + cl.cluster_online + "]: " + peerTxt;
      }
    } catch (e) {}
  }

  document.getElementById("v154-rca").addEventListener("click", function () { refreshAll(true, false, false); });
  document.getElementById("v154-seal").addEventListener("click", function () { refreshAll(false, true, false); });
  document.getElementById("v154-scan").addEventListener("click", function () { refreshAll(false, false, true); });

  setInterval(keepDockPositioned, 250);
  setInterval(function () { refreshAll(false, false, false); }, 2500);
  refreshAll(false, false, false);
})();

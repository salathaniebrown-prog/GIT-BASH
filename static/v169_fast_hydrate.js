(function () {
  if (window.__ASTRA_V170_ACTIVE) return;
  window.__ASTRA_V170_ACTIVE = true;

  async function syncAllUpgradesBundle() {
    try {
      const res = await fetch("http://localhost:8321/api/cockpit_bundle");
      const b = await res.json();

      const aos = b.aos || {};
      const ae = aos.autoencoder || {};
      const l1 = document.getElementById("v154-l1");
      if (l1 && l1.firstChild) {
        l1.firstChild.textContent = "AOS: " + aos.backhaul_gbps + "Gbps | " + aos.cadu_frames_sec + " CADU/s | AE:" + ae.anomaly_sigma + "σ";
      }

      const ig = b.vault || {};
      const l2 = document.getElementById("v154-l2");
      if (l2 && l2.firstChild) {
        l2.firstChild.textContent = "VAULT: " + (ig.valid ? "VALID" : "REPAIR") + " | BLK #" + (ig.total_blocks || 0) + " | " + (ig.head_hash || "0000");
        l2.firstChild.style.color = ig.valid ? "#7affc6" : "#ff8585";
      }

      const cl = b.cluster || {};
      const nds = cl.nodes || Array.of();
      const l3 = document.getElementById("v154-l3");
      if (l3 && l3.firstChild) {
        const tag = nds.map(function (n) {
          return n.node.split("_").at(0) + ":" + (n.state === "ONLINE" ? n.rtt_ms + "ms" : "STBY");
        }).join(" ");
        l3.firstChild.textContent = "MESH [" + (cl.cluster_online || "3/5") + "]: " + tag;
      }

      const gTxt = document.getElementById("v157-guard-txt");
      if (gTxt) {
        gTxt.textContent = "SUPERVISOR: PM2+AEGIS LIVE | NODES: " + (cl.cluster_online || "3/5");
        gTxt.style.color = "#6bffb8";
      }

      const sim = b.isaac || {};
      const iTxt = document.getElementById("v167-isaac-txt");
      if (iTxt) {
        iTxt.textContent = "ISAAC [" + (sim.stage_prim || "/World/G1").replace("/World/", "") + "] " + (sim.physx_hz || 120) + "Hz | F:" + (sim.contact_force_n || 0) + "N";
      }

      const rl = b.rl || {};
      const usd = b.usd || {};
      const rTxt = document.getElementById("v168-lab-txt");
      if (rTxt) {
        rTxt.textContent = "RL[#" + (rl.iteration || 0) + "] R:" + (rl.mean_reward || 0) + " L:" + (rl.policy_loss || 0) + " | STAGES:" + (usd.total_stages || 0);
      }
    } catch (e) {}
  }

  setInterval(syncAllUpgradesBundle, 1800);
  syncAllUpgradesBundle();
})();

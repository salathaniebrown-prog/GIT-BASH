(function () {
  if (window.__ASTRA_V151_ACTIVE) return;
  window.__ASTRA_V151_ACTIVE = true;

  function mountClusterStrip() {
    const aosCard = document.getElementById("astra-v143-aos-card");
    if (!aosCard || document.getElementById("astra-v151-cluster-row")) return;

    const row = document.createElement("div");
    row.id = "astra-v151-cluster-row";
    row.style.cssText = "margin-top:4px;padding-top:4px;border-top:1px solid rgba(0,229,255,0.22);font:9px monospace;color:#9efcff;white-space:pre-wrap;";
    row.textContent = "CLUSTER MESH // PROBING LAN & TAILSCALE PEERS...";
    aosCard.appendChild(row);
  }

  async function pollCluster() {
    mountClusterStrip();
    const row = document.getElementById("astra-v151-cluster-row");
    if (!row) return;
    try {
      const res = await fetch("http://localhost:8321/api/cluster_mesh");
      const d = await res.json();
      const nodes = d.nodes || Array.of();
      const summary = nodes.map(function (n) {
        return n.node.split("_").at(0) + ":" + n.state + "(" + n.rtt_ms + "ms)";
      }).join(" | ");
      row.textContent = "CLUSTER [" + (d.cluster_online || "0/5") + "]: " + summary;
    } catch (e) {
      row.textContent = "CLUSTER // SYNCING";
    }
  }

  setInterval(pollCluster, 3500);
  pollCluster();
})();

(function () {
  if (window.__ASTRA_V191_ACTIVE) return;
  window.__ASTRA_V191_ACTIVE = true;

  window.ASTRA_TELEMETRY = window.ASTRA_TELEMETRY || {};

  async function syncBundle() {
    try {
      const res = await fetch("http://localhost:8321/api/cockpit_bundle", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const tel = window.ASTRA_TELEMETRY;
      if (data.vault_hash) tel.vault_hash = data.vault_hash;
      if (data.mahalanobis_dist !== undefined) tel.mahalanobis_dist = data.mahalanobis_dist;
      if (data.anomaly_score !== undefined) tel.anomaly_score = data.anomaly_score;
      if (data.cluster_nodes) tel.cluster_nodes = data.cluster_nodes;
      tel.last_sync_ms = Date.now();
    } catch (e) {}
  }

  window.ASTRA_V191 = { sync: syncBundle };
  syncBundle();
  setInterval(syncBundle, 2000);
})();

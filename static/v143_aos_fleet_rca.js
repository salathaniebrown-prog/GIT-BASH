(function () {
  if (window.__ASTRA_V143_ACTIVE) return;
  window.__ASTRA_V143_ACTIVE = true;

  let backhaulRingBuilt = false;

  const card = document.createElement("div");
  card.id = "astra-v143-aos-card";
  card.style.cssText = "position:fixed;bottom:148px;left:12px;width:min(88vw,340px);z-index:10002;background:rgba(4,12,24,0.92);border:1px solid #00e5ff;color:#bff8ff;font:10px monospace;padding:7px 9px;border-radius:6px;box-shadow:0 0 14px rgba(0,229,255,0.22);";
  card.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;'><b>CCSDS AOS // 10G ETH BACKHAUL + AE-RCA</b><button id='btn-v143-rca' style='background:#261204;color:#ffbe6b;border:1px solid #ff9d00;font:9px monospace;padding:2px 6px;border-radius:4px;'>RUN LLM RCA</button></div><div id='v143-aos-body' style='white-space:pre-wrap;line-height:1.35;'>SYNCING AOS VIRTUAL CHANNELS...</div>";
  document.body.appendChild(card);

  const bodyEl = document.getElementById("v143-aos-body");

  function attach3DBackhaulLinks() {
    if (backhaulRingBuilt || !window.THREE) return;
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || typeof sc.add !== "function") return;
    const pts = Array.of(
      new window.THREE.Vector3(0, 1.8, 0),
      new window.THREE.Vector3(-2.4, 0.4, 1.6),
      new window.THREE.Vector3(2.4, 0.4, 1.6),
      new window.THREE.Vector3(2.0, -1.1, -1.9),
      new window.THREE.Vector3(-2.0, -1.1, -1.9),
      new window.THREE.Vector3(0, 1.8, 0)
    );
    const geom = new window.THREE.BufferGeometry().setFromPoints(pts);
    const mat = new window.THREE.LineBasicMaterial({ color: 0x00ffe1, transparent: true, opacity: 0.72 });
    const meshRing = new window.THREE.Line(geom, mat);
    meshRing.name = "aos_10g_ethernet_backhaul_ring";
    sc.add(meshRing);
    backhaulRingBuilt = true;
  }

  async function pollAOS(forceRca) {
    attach3DBackhaulLinks();
    try {
      const url = forceRca ? "http://localhost:8321/api/aos_backhaul?rca=1" : "http://localhost:8321/api/aos_backhaul";
      const res = await fetch(url);
      const d = await res.json();
      const ae = d.autoencoder || {};
      const fleet = (d.fleet_nodes || Array.of()).map(function (n) {
        return n.id.split("_").at(0) + ":" + n.link_gbps + "G(" + n.status + ")";
      }).join(" | ");

      card.style.borderColor = d.anomaly_active ? "#ff9d00" : "#00e5ff";
      bodyEl.textContent = Array.of(
        "BACKHAUL: " + d.backhaul_gbps + " Gbps | " + d.cadu_frames_sec + " CADU/s | VC: " + d.vc_utilization_pct + "%",
        "UNSUPERVISED AE: LOSS=" + ae.loss + " | SIGMA=" + ae.anomaly_sigma + "σ (STEPS:" + ae.steps + ")",
        "FLEET: " + fleet,
        "[" + d.rca_engine + "] " + d.rca_report
      ).join("\n");
    } catch (e) {
      bodyEl.textContent = "AOS TELEMETRY // RECONNECTING :8321";
    }
  }

  document.getElementById("btn-v143-rca").addEventListener("click", function () {
    pollAOS(true);
  });

  setInterval(function () { pollAOS(false); }, 1800);
  pollAOS(false);
})();

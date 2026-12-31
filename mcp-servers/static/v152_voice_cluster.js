(function () {
  if (window.__ASTRA_V152_ACTIVE) return;
  window.__ASTRA_V152_ACTIVE = true;

  function mountScanButton() {
    const aosHead = document.querySelector("#astra-v143-aos-card div");
    if (!aosHead || document.getElementById("btn-v152-scan")) return;

    const btn = document.createElement("button");
    btn.id = "btn-v152-scan";
    btn.textContent = "SCAN LAN/TS";
    btn.style.cssText = "background:#072438;color:#7cf7ff;border:1px solid #00d4ff;font:9px monospace;padding:2px 6px;border-radius:4px;margin-left:4px;";
    btn.addEventListener("click", async function () {
      btn.textContent = "SCANNING...";
      try {
        const res = await fetch("http://localhost:8321/api/discover_peers");
        const d = await res.json();
        btn.textContent = "FOUND:" + (d.newly_discovered ? d.newly_discovered.length : 0);
        setTimeout(function () { btn.textContent = "SCAN LAN/TS"; }, 3000);
      } catch (e) {
        btn.textContent = "SCAN ERR";
      }
    });
    aosHead.appendChild(btn);
  }

  async function speakLiveBriefing() {
    if (!("speechSynthesis" in window)) return;
    try {
      const rAos = await fetch("http://localhost:8321/api/aos_backhaul");
      const aos = await rAos.json();
      const rCl = await fetch("http://localhost:8321/api/cluster_mesh");
      const cl = await rCl.json();
      const rVl = await fetch("http://localhost:8321/api/vault_chain");
      const vl = await rVl.json();
      const ae = aos.autoencoder || {};
      const v = vl.integrity || {};
      const msg = Array.of(
        "Astra Spatial Core telemetry briefing.",
        "Cluster online ratio " + (cl.cluster_online || "4 of 5") + ".",
        "AOS Ethernet backhaul running at " + aos.backhaul_gbps + " gigabits per second.",
        "Autoencoder anomaly score is " + ae.anomaly_sigma + " sigma.",
        "Vault hash chain is " + (v.valid ? "valid" : "alert") + " at block " + (v.total_blocks || 0) + "."
      ).join(" ");
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(msg);
      utter.rate = 1.04;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (t && (t.textContent || "").includes("SPEAK BRIEFING")) {
      speakLiveBriefing();
    }
  });

  setInterval(mountScanButton, 1000);
  mountScanButton();
})();

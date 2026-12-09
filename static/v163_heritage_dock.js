(function () {
  if (window.__ASTRA_V163_ACTIVE) return;
  window.__ASTRA_V163_ACTIVE = true;

  const oldDock = document.getElementById("astra-v154-dock");
  if (oldDock) oldDock.remove();

  const bar = document.createElement("div");
  bar.id = "astra-v163-bar";
  bar.style.cssText = "position:fixed;bottom:108px;left:50%;transform:translateX(-50%);width:min(95vw,760px);z-index:10015;background:rgba(4,12,24,0.93);border:1px solid #00e5ff;color:#bff8ff;font:9.5px monospace;padding:4px 9px;border-radius:6px;box-shadow:0 0 14px rgba(0,229,255,0.28);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;";
  bar.innerHTML = "<span id='v163-aos'>AOS: SYNCING...</span><span id='v163-vault' style='color:#7affc6;'>VAULT: ...</span><span id='v163-mesh' style='color:#9efcff;'>MESH: ...</span><span><button id='v163-rca' style='background:#261204;color:#ffbe6b;border:1px solid #ff9d00;font:8.5px monospace;padding:1px 5px;border-radius:3px;margin-right:3px;'>RCA</button><button id='v163-seal' style='background:#04291d;color:#6bffb8;border:1px solid #00ffa6;font:8.5px monospace;padding:1px 5px;border-radius:3px;margin-right:3px;'>SEAL</button><button id='v163-exp' style='background:#1e1035;color:#dbbfff;border:1px solid #9d6bff;font:8.5px monospace;padding:1px 5px;border-radius:3px;margin-right:3px;'>EXPORT</button><button id='v163-view' style='background:#102238;color:#9efcff;border:1px solid #00d4ff;font:8.5px monospace;padding:1px 5px;border-radius:3px;'>VIEW RPT</button></span>";
  document.body.appendChild(bar);

  function restoreSideCards() {
    const allDivs = Array.from(document.querySelectorAll("div"));
    for (let i = 0; i < allDivs.length; i++) {
      const el = allDivs.at(i);
      if (!el || !el.style) continue;
      const txt = (el.textContent || "");
      if (
        (txt.includes("UE6 // HLOD") ||
         txt.includes("REAL-DATA HYPER-MESH") ||
         txt.includes("KNOWLEDGE TRACES") ||
         txt.includes("5D SAT + MANIFEST") ||
         txt.includes("NEURAL CORE SPINE") ||
         txt.includes("DIGITAL TWIN") ||
         txt.includes("SENTINEL //")) &&
        el.style.display === "none"
      ) {
        el.style.display = "block";
      }
    }
  }

  async function openReportModal() {
    let modal = document.getElementById("astra-v159-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "astra-v159-modal";
      modal.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(92vw,480px);max-height:72vh;z-index:10030;background:rgba(3,10,20,0.97);border:1px solid #00ffa6;color:#d6fff0;font:10px monospace;padding:10px;border-radius:8px;box-shadow:0 0 24px rgba(0,255,166,0.35);display:flex;flex-direction:column;";
      modal.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;border-bottom:1px solid rgba(0,255,166,0.3);padding-bottom:4px;'><b id='v159-modal-title'>AUDIT REPORT</b><button id='v159-modal-close' style='background:#2b0909;color:#ff9494;border:1px solid #ff5252;font:9px monospace;padding:1px 6px;border-radius:4px;'>CLOSE</button></div><pre id='v159-modal-body' style='margin:0;overflow:auto;white-space:pre-wrap;line-height:1.4;color:#bff8ff;'>LOADING...</pre>";
      document.body.appendChild(modal);
      document.getElementById("v159-modal-close").addEventListener("click", function () { modal.style.display = "none"; });
    }
    modal.style.display = "flex";
    const res = await fetch("http://localhost:8321/api/read_report");
    const d = await res.json();
    document.getElementById("v159-modal-title").textContent = (d.filename || "REPORT") + " (" + (d.total_reports || 1) + ")";
    document.getElementById("v159-modal-body").textContent = d.content || "";
  }

  async function refreshStrip(forceRca, forceSeal) {
    restoreSideCards();
    try {
      const r1 = await fetch(forceRca ? "http://localhost:8321/api/aos_backhaul?rca=1" : "http://localhost:8321/api/aos_backhaul");
      const aos = await r1.json();
      const ae = aos.autoencoder || {};
      document.getElementById("v163-aos").textContent =
        "AOS:" + aos.backhaul_gbps + "G|" + aos.cadu_frames_sec + "f/s|AE:" + ae.anomaly_sigma + "σ";
    } catch (e) {}

    try {
      const r2 = await fetch(forceSeal ? "http://localhost:8321/api/vault_chain?seal=1" : "http://localhost:8321/api/vault_chain");
      const vl = await r2.json();
      const v = vl.integrity || {};
      const vEl = document.getElementById("v163-vault");
      vEl.textContent = "VAULT:" + (v.valid ? "OK" : "ERR") + " #" + (v.total_blocks || 0);
      vEl.style.color = v.valid ? "#7affc6" : "#ff7b7b";
    } catch (e) {}

    try {
      const r3 = await fetch("http://localhost:8321/api/cluster_mesh");
      const cl = await r3.json();
      document.getElementById("v163-mesh").textContent = "MESH:" + (cl.cluster_online || "3/5");
    } catch (e) {}
  }

  document.getElementById("v163-rca").addEventListener("click", function () { refreshStrip(true, false); });
  document.getElementById("v163-seal").addEventListener("click", function () { refreshStrip(false, true); });
  document.getElementById("v163-exp").addEventListener("click", async function () {
    const b = document.getElementById("v163-exp");
    b.textContent = "SAVED";
    await fetch("http://localhost:8321/api/export_report").catch(function () {});
    setTimeout(function () { b.textContent = "EXPORT"; }, 2000);
  });
  document.getElementById("v163-view").addEventListener("click", openReportModal);

  setInterval(function () { refreshStrip(false, false); }, 2500);
  refreshStrip(false, false);
})();

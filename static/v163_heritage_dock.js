(function () {
  if (window.__ASTRA_V164_ACTIVE) return;
  window.__ASTRA_V164_ACTIVE = true;

  function mountInsideRpcCard() {
    const rpc = document.getElementById("astra-v140-rpc-panel");
    if (!rpc || document.getElementById("astra-v164-strip")) return;

    const strip = document.createElement("div");
    strip.id = "astra-v164-strip";
    strip.style.cssText = "margin-top:5px;padding-top:4px;border-top:1px solid rgba(0,229,255,0.35);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px;font:9px monospace;color:#bff8ff;";
    strip.innerHTML = "<span id='v164-aos'>AOS: SYNC...</span><span id='v164-vault' style='color:#7affc6;'>VAULT: ...</span><span id='v164-mesh' style='color:#9efcff;'>MESH: ...</span><span><button id='v164-rca' style='background:#261204;color:#ffbe6b;border:1px solid #ff9d00;font:8px monospace;padding:1px 4px;border-radius:3px;margin-right:2px;'>RCA</button><button id='v164-seal' style='background:#04291d;color:#6bffb8;border:1px solid #00ffa6;font:8px monospace;padding:1px 4px;border-radius:3px;margin-right:2px;'>SEAL</button><button id='v164-exp' style='background:#1e1035;color:#dbbfff;border:1px solid #9d6bff;font:8px monospace;padding:1px 4px;border-radius:3px;margin-right:2px;'>EXP</button><button id='v164-view' style='background:#102238;color:#9efcff;border:1px solid #00d4ff;font:8px monospace;padding:1px 4px;border-radius:3px;'>RPT</button></span>";
    rpc.appendChild(strip);

    document.getElementById("v164-rca").addEventListener("click", function () { syncStrip(true, false); });
    document.getElementById("v164-seal").addEventListener("click", function () { syncStrip(false, true); });
    document.getElementById("v164-exp").addEventListener("click", async function () {
      const b = document.getElementById("v164-exp");
      b.textContent = "OK";
      await fetch("http://localhost:8321/api/export_report").catch(function () {});
      setTimeout(function () { b.textContent = "EXP"; }, 2000);
    });
    document.getElementById("v164-view").addEventListener("click", openReportModal);
  }

  async function openReportModal() {
    let modal = document.getElementById("astra-v159-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "astra-v159-modal";
      modal.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(92vw,480px);max-height:72vh;z-index:99999;background:rgba(3,10,20,0.97);border:1px solid #00ffa6;color:#d6fff0;font:10px monospace;padding:10px;border-radius:8px;box-shadow:0 0 24px rgba(0,255,166,0.35);display:flex;flex-direction:column;";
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

  async function syncStrip(forceRca, forceSeal) {
    mountInsideRpcCard();
    const aosEl = document.getElementById("v164-aos");
    if (!aosEl) return;
    try {
      const r1 = await fetch(forceRca ? "http://localhost:8321/api/aos_backhaul?rca=1" : "http://localhost:8321/api/aos_backhaul");
      const aos = await r1.json();
      const ae = aos.autoencoder || {};
      aosEl.textContent = "AOS:" + aos.backhaul_gbps + "G|AE:" + ae.anomaly_sigma + "σ";
    } catch (e) {}

    try {
      const r2 = await fetch(forceSeal ? "http://localhost:8321/api/vault_chain?seal=1" : "http://localhost:8321/api/vault_chain");
      const vl = await r2.json();
      const v = vl.integrity || {};
      const vEl = document.getElementById("v164-vault");
      vEl.textContent = "VAULT:" + (v.valid ? "OK" : "ERR") + "#" + (v.total_blocks || 0);
      vEl.style.color = v.valid ? "#7affc6" : "#ff7b7b";
    } catch (e) {}

    try {
      const r3 = await fetch("http://localhost:8321/api/cluster_mesh");
      const cl = await r3.json();
      document.getElementById("v164-mesh").textContent = "MESH:" + (cl.cluster_online || "3/5");
    } catch (e) {}
  }

  setInterval(function () { syncStrip(false, false); }, 2500);
  syncStrip(false, false);
})();

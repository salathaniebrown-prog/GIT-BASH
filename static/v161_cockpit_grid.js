(function () {
  if (window.__ASTRA_V162_ACTIVE) return;
  window.__ASTRA_V162_ACTIVE = true;

  function ensureDock() {
    let dock = document.getElementById("astra-v154-dock");
    if (!dock) {
      dock = document.createElement("div");
      dock.id = "astra-v154-dock";
      dock.style.cssText = "position:fixed;top:116px;left:50%;transform:translateX(-50%);width:min(64vw,380px);z-index:10007;background:rgba(4,12,24,0.94);border:1px solid #00e5ff;color:#bff8ff;font:9.5px monospace;padding:5px 9px;border-radius:6px;box-shadow:0 0 14px rgba(0,229,255,0.25);";
      dock.innerHTML = "<div id='v162-l1' style='display:flex;justify-content:space-between;align-items:center;'><span>AOS // SYNCING...</span><button id='v162-rca' style='background:#261204;color:#ffbe6b;border:1px solid #ff9d00;font:8.5px monospace;padding:1px 5px;border-radius:3px;'>RCA</button></div><div id='v162-l2' style='margin-top:3px;display:flex;justify-content:space-between;align-items:center;color:#7affc6;'><span>VAULT // CHECKING...</span><button id='v162-seal' style='background:#04291d;color:#6bffb8;border:1px solid #00ffa6;font:8.5px monospace;padding:1px 5px;border-radius:3px;'>SEAL</button></div><div id='v162-l3' style='margin-top:3px;display:flex;justify-content:space-between;align-items:center;color:#9efcff;'><span>MESH // PROBING...</span><span><button id='v162-exp' style='background:#1e1035;color:#dbbfff;border:1px solid #9d6bff;font:8.5px monospace;padding:1px 5px;border-radius:3px;margin-right:3px;'>EXPORT</button><button id='v162-view' style='background:#102238;color:#9efcff;border:1px solid #00d4ff;font:8.5px monospace;padding:1px 5px;border-radius:3px;'>VIEW RPT</button></span></div>";
      document.body.appendChild(dock);

      document.getElementById("v162-rca").addEventListener("click", function () { syncAll(true, false); });
      document.getElementById("v162-seal").addEventListener("click", function () { syncAll(false, true); });
      document.getElementById("v162-exp").addEventListener("click", async function () {
        const b = document.getElementById("v162-exp");
        b.textContent = "SAVING";
        await fetch("http://localhost:8321/api/export_report").catch(function () {});
        b.textContent = "SAVED";
        setTimeout(function () { b.textContent = "EXPORT"; }, 2000);
      });
      document.getElementById("v162-view").addEventListener("click", openModal);
    }

    const rpc = document.getElementById("astra-v140-rpc-panel");
    if (rpc) {
      rpc.style.left = "50%";
      rpc.style.top = "44px";
      rpc.style.width = "min(64vw, 380px)";
      const r = rpc.getBoundingClientRect();
      if (r.height > 15) {
        dock.style.left = "50%";
        dock.style.top = Math.round(r.bottom + 5) + "px";
        dock.style.width = "min(64vw, 380px)";
      }
    }
  }

  async function openModal() {
    let modal = document.getElementById("astra-v159-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "astra-v159-modal";
      modal.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(92vw,460px);max-height:72vh;z-index:10025;background:rgba(3,10,20,0.97);border:1px solid #00ffa6;color:#d6fff0;font:10px monospace;padding:10px;border-radius:8px;box-shadow:0 0 24px rgba(0,255,166,0.35);display:flex;flex-direction:column;";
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

  async function syncAll(forceRca, forceSeal) {
    ensureDock();
    try {
      const r1 = await fetch(forceRca ? "http://localhost:8321/api/aos_backhaul?rca=1" : "http://localhost:8321/api/aos_backhaul");
      const aos = await r1.json();
      const ae = aos.autoencoder || {};
      document.getElementById("v162-l1").firstChild.textContent =
        "AOS: " + aos.backhaul_gbps + "Gbps | " + aos.cadu_frames_sec + " CADU/s | AE:" + ae.anomaly_sigma + "σ";
    } catch (e) {}

    try {
      const r2 = await fetch(forceSeal ? "http://localhost:8321/api/vault_chain?seal=1" : "http://localhost:8321/api/vault_chain");
      const vl = await r2.json();
      const v = vl.integrity || {};
      const s2 = document.getElementById("v162-l2").firstChild;
      s2.textContent = "VAULT: " + (v.valid ? "VALID" : "TAMPER") + " | BLK #" + (v.total_blocks || 0) + " | " + (v.head_hash || "0000");
      s2.style.color = v.valid ? "#7affc6" : "#ff7b7b";
    } catch (e) {}

    try {
      const r3 = await fetch("http://localhost:8321/api/cluster_mesh");
      const cl = await r3.json();
      if (cl.nodes) {
        const peerTxt = cl.nodes.map(function (n) {
          return n.node.split("_").at(0) + ":" + (n.state === "ONLINE" ? n.rtt_ms + "ms" : "STBY");
        }).join(" ");
        document.getElementById("v162-l3").firstChild.textContent = "MESH [" + cl.cluster_online + "]: " + peerTxt;
      }
    } catch (e) {}
  }

  setInterval(ensureDock, 250);
  setInterval(function () { syncAll(false, false); }, 2500);
  syncAll(false, false);
})();

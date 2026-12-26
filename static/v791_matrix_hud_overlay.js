(function () {
  const HUD_ID = "v791-compute-matrix-hud";
  if (document.getElementById(HUD_ID)) return;

  const panel = document.createElement("div");
  panel.id = HUD_ID;
  Object.assign(panel.style, {
    position: "fixed",
    top: "14px",
    right: "14px",
    width: "340px",
    maxHeight: "48vh",
    overflowY: "auto",
    background: "rgba(6, 12, 22, 0.88)",
    border: "1px solid #00f0ff",
    borderRadius: "6px",
    padding: "10px 12px",
    color: "#e0f7fa",
    fontFamily: "monospace",
    fontSize: "11px",
    lineHeight: "1.4",
    zIndex: "9999",
    pointerEvents: "auto",
    boxShadow: "0 0 16px rgba(0, 240, 255, 0.25)"
  });

  panel.innerHTML = "<div style='color:#00f0ff;font-weight:bold'>COMPUTE MATRIX :8395 -> :8321</div><div id='v791-body'>Syncing SQLite WAL...</div>";
  document.body.appendChild(panel);

  function fmt(num) {
    return Number(num || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });
  }

  async function refreshMatrixHUD() {
    const body = document.getElementById("v791-body");
    if (!body) return;
    try {
      const res = await fetch("http://localhost:8395/api/matrix", { cache: "no-store" });
      const data = await res.json();
      const hwList = Array.isArray(data.on_prem_workstations) ? data.on_prem_workstations : Array.of();
      const vmList = Array.isArray(data.cloud_vms) ? data.cloud_vms : Array.of();

      let html = "<div style='margin-top:6px;color:#76ff03;font-weight:bold'>ON-PREM NODES (" + hwList.length + ")</div>";
      hwList.slice(0, 4).forEach(function (hw) {
        html += "<div>" + hw.name + " | $" + fmt(hw.prebuilt_usd) + " | " + hw.vram_gb + "GB VRAM | " + hw.sustained_watts + "W</div>";
      });

      html += "<div style='margin-top:8px;color:#ffab00;font-weight:bold'>CLOUD VM BENCHMARKS (" + vmList.length + ")</div>";
      vmList.slice(0, 4).forEach(function (vm) {
        html += "<div>" + vm.provider + " " + vm.instance + " | $" + vm.hr_usd + "/hr ($" + fmt(vm.mo_usd) + "/mo)</div>";
      });

      html += "<div style='margin-top:6px;color:#80deea;font-size:10px'>NODE: " + (data.node || "DC-ALPHA") + " | LIVE POLL 5s</div>";
      body.innerHTML = html;
    } catch (err) {
      body.innerHTML = "<div style='color:#ff5252'>OFFLINE :8395 - Awaiting v790_matrix</div>";
    }
  }

  refreshMatrixHUD();
  setInterval(refreshMatrixHUD, 5000);
})();

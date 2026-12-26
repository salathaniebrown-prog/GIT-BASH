(function () {
  const prev = document.getElementById("astra-multidomain-panel");
  if (prev) prev.remove();

  const panel = document.createElement("div");
  panel.id = "astra-multidomain-panel";
  panel.style.cssText = Array.of(
    "position:fixed", "bottom:42px", "left:12px", "width:310px",
    "z-index:9998", "background:rgba(4,9,15,0.94)",
    "border:1px solid #00d8ff", "color:#d8f8ff",
    "font-family:monospace", "font-size:10px",
    "padding:6px 8px", "border-radius:4px",
    "box-shadow:0 0 10px rgba(0,216,255,0.22)"
  ).join(";");
  document.body.appendChild(panel);

  let activeTab = "ALL";
  let lastData = null;

  function renderPanel() {
    if (!lastData) {
      panel.innerHTML = "<b style='color:#00f0ff'>MULTI-DOMAIN FUSION // SYNCING...</b>";
      return;
    }
    const d = lastData;
    const tabs = Array.of("ALL", "NAVY", "SUB", "SAT", "UA").map(function (t) {
      const sel = activeTab === t;
      return "<button data-tab='" + t + "' style='background:" + (sel ? "#00f0ff" : "#071824") +
        ";color:" + (sel ? "#02060c" : "#7fd8ff") +
        ";border:1px solid #00d8ff;font-family:monospace;font-size:9px;padding:1px 5px;margin-right:3px;cursor:pointer'>" + t + "</button>";
    }).join("");

    const rows = Array.of();
    if (activeTab === "ALL" || activeTab === "NAVY") {
      rows.push("<div><span style='color:#5ce1e6'>NAVY:</span> " + d.naval_radar.band + " | " + d.naval_radar.sweep_deg + "deg | GAIN:" + d.naval_radar.beam_gain_db + "dB</div>");
    }
    if (activeTab === "ALL" || activeTab === "SUB") {
      rows.push("<div><span style='color:#5ce1e6'>SUB:</span> " + d.submarine_link.node + " | SNR:" + d.submarine_link.acoustic_snr_db + "dB | " + d.submarine_link.hull_depth_m + "m</div>");
    }
    if (activeTab === "ALL" || activeTab === "SAT") {
      rows.push("<div><span style='color:#5ce1e6'>SAT:</span> " + d.satellite_mesh.constellation + " | " + d.satellite_mesh.velocity_kms + "km/s | " + d.satellite_mesh.modulation + "</div>");
    }
    if (activeTab === "ALL" || activeTab === "UA") {
      rows.push("<div><span style='color:#5ce1e6'>UA-GRID:</span> " + d.ukraine_grid.freq_hz + "Hz | " + d.ukraine_grid.bus_kv + "kV | LOAD:" + d.ukraine_grid.substation_load_pct + "%</div>");
    }

    panel.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:4px'>" +
      "<b style='color:#00ff9d'>FUSION // " + d.governance + "</b>" +
      "<span id='astra-md-ts' style='color:#6c8899'>LIVE</span></div>" +
      "<div style='margin-bottom:4px'>" + tabs + "</div>" +
      rows.join("");

    Array.of.apply(null, panel.querySelectorAll("button[data-tab]")).forEach(function (btn) {
      btn.onclick = function () {
        activeTab = btn.getAttribute("data-tab");
        renderPanel();
      };
    });
  }

  async function pollDomains() {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(function () { ctrl.abort(); }, 3000);
      const r = await fetch("http://localhost:8321/api/multi_domain_telemetry", {
        cache: "no-store",
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      lastData = await r.json();
      renderPanel();
    } catch (e) {
      panel.innerHTML = "<span style='color:#ff3b5c'>MULTI-DOMAIN FUSION: RECONNECTING...</span>";
    }
  }

  renderPanel();
  pollDomains();
  setInterval(pollDomains, 4000);
})();

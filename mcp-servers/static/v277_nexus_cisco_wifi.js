(function () {
  const prev = document.getElementById("astra-nexus-cisco-card");
  if (prev) prev.remove();

  const card = document.createElement("div");
  card.id = "astra-nexus-cisco-card";
  card.style.cssText = Array.of(
    "position:fixed", "top:44px", "right:12px", "width:310px",
    "z-index:9998", "background:rgba(3,9,16,0.93)",
    "border:1px solid #00d8ff", "border-radius:4px",
    "padding:6px 8px", "font-family:monospace", "font-size:10px",
    "color:#d8f8ff", "box-shadow:0 0 12px rgba(0,216,255,0.22)"
  ).join(";");
  card.innerHTML = "<b style='color:#00d8ff'>NEXUS + CISCO + WIFI // SYNCING...</b>";
  document.body.appendChild(card);

  async function pollFabric() {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(function () { ctrl.abort(); }, 2500);
      const r = await fetch("http://localhost:8321/api/nexus_cisco_fabric", {
        cache: "no-store",
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      const w = d.wifi_phy || {};
      const n = d.nexus_command || {};
      const c = d.cisco_nxos_aci || {};
      card.innerHTML = Array.of(
        "<div style='display:flex;justify-content:space-between;margin-bottom:3px'>",
        "<b style='color:#00f0ff'>🌐 NEXUS + CISCO ACI</b>",
        "<span style='color:#00ff9d'>WIFI:" + w.rssi_dbm + "dBm</span></div>",
        "<div><span style='color:#ffbe0b'>WLAN0:</span> RX:" + w.rx_total_mb + "MB | TX:" + w.tx_total_mb + "MB (" + w.mode + ")</div>",
        "<div><span style='color:#5ce1e6'>NEXUS:</span> :8188[" + n.hud_8188 + "] | :8095[" + n.telemetry_8095 + "]</div>",
        "<div><span style='color:#5ce1e6'>CISCO:</span> " + c.apic_fabric + " | NODES:" + c.configured_targets + " | PUE:" + c.pue_ratio + "</div>"
      ).join("");
    } catch (e) {
      card.innerHTML = "<span style='color:#ff3b5c'>NEXUS + CISCO FABRIC: RECONNECTING...</span>";
    }
  }

  pollFabric();
  setInterval(pollFabric, 3500);
})();

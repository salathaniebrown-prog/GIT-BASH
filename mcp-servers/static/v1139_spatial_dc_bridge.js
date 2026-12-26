(function wireV1139SpatialDCBridge() {
  if (window.__V1139_DC_BRIDGE__) return;
  window.__V1139_DC_BRIDGE__ = true;

  async function pushDatacenterTelemetry() {
    try {
      const [muxRes, aidRes] = await Promise.allSettled([
        fetch("http://127.0.0", { headers: { Accept: "application/json" } }),
        fetch("http://127.0.0", { headers: { Accept: "application/json" } })
      ]);
      let statusLine = "DC-ALPHA 512xH100 | DC-BETA 512xH100 | EDGE-CLOUD :8366";
      if (aidRes.status === "fulfilled" && aidRes.value.ok) {
        const aid = await aidRes.value.json();
        statusLine += ` | ${aid.online}/${aid.online + aid.aid_bridged} PORTS ${aid.horizon_days}D-LOCKED`;
      } else if (muxRes.status === "fulfilled" && muxRes.value.ok) {
        const mux = await muxRes.value.json();
        const up = Object.values(mux.ports || {}).filter(v => v === "ONLINE").length;
        statusLine += ` | MUX ${up}/${Object.keys(mux.ports || {}).length} ONLINE`;
      }
      window.__ASTRA_LIVE_DC_PUSH__ = { ts: Date.now(), summary: statusLine };
      const cmdInput = document.querySelector('input[placeholder*="Ask ASTRA"]');
      if (cmdInput && !cmdInput.value) cmdInput.placeholder = statusLine;
    } catch (_) {}
  }

  pushDatacenterTelemetry();
  setInterval(pushDatacenterTelemetry, 6000);
})();

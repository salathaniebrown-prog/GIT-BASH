(function wireV1144SpatialModelBridge() {
  if (window.__V1144_MODEL_BRIDGE__) return;
  window.__V1144_MODEL_BRIDGE__ = true;

  async function pollModelTelemetry() {
    try {
      const res = await fetch("http://127.0.0.1:8337/", { headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const data = await res.json();
      window.__ASTRA_MODELS_LIVE__ = data.models || [];
      const line = `MODELS ${data.models_total}/10 ACTIVE | 72B-VLA-FP8 + OPENVLA-7DOF + CELL-AI-60S + EXO-SCAN-v249`;
      const cmdInput = document.querySelector('input[placeholder*="Ask ASTRA"]');
      if (cmdInput && !cmdInput.value) cmdInput.placeholder = line;
    } catch (_) {}
  }

  pollModelTelemetry();
  setInterval(pollModelTelemetry, 7000);
})();

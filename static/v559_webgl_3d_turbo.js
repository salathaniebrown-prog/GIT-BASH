(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:355px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v559-3d-turbo-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.93);border:1px solid #00ff8877;border-left:3px solid #00ff88;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";

  let gpuRenderer = "WebGL2 Hardware";
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2", {powerPreference: "high-performance"}) || c.getContext("webgl");
    if (gl) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      if (ext) gpuRenderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    }
  } catch (_) {}

  window.tuneMeshDpr = (dprVal, label) => {
    try {
      Object.defineProperty(window, "devicePixelRatio", {get: () => dprVal, configurable: true});
      window.dispatchEvent(new Event("resize"));
    } catch (_) {}
    render(dprVal, label);
  };

  function render(dprVal, label) {
    card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#00ff88">3D MESH GPU ACCEL &amp; DPR [v559]</b>
      <div>
        <button onclick="window.tuneMeshDpr(1.0,'TERMUX 1.0x')" style="background:#38bdf822;border:1px solid #38bdf8;color:#7dd3fc;font-size:8px;padding:1px 4px;cursor:pointer;">1.0x</button>
        <button onclick="window.tuneMeshDpr(1.5,'BALANCED 1.5x')" style="background:#a855f722;border:1px solid #a855f7;color:#e9d5ff;font-size:8px;padding:1px 4px;cursor:pointer;">1.5x</button>
        <button onclick="window.tuneMeshDpr(2.0,'PC ULTRA 2.0x')" style="background:#00ff8822;border:1px solid #00ff88;color:#00ff88;font-size:8px;padding:1px 4px;cursor:pointer;">2.0x</button>
      </div>
    </div>
    <div>GPU: <span style="color:#00ffcc">${gpuRenderer.slice(0, 42)}</span></div>
    <div>RENDER: <span style="color:#a6ff00">${label}</span> (DPR ${dprVal.toFixed(1)}) | <span style="color:#00ff88">HIGH-PERF POWER</span></div>`;
  }
  stack.appendChild(card);
  render(window.devicePixelRatio || 1.0, "NATIVE AUTO");
})();
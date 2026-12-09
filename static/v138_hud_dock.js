(function () {
  if (window.__ASTRA_V138_ACTIVE) return;
  window.__ASTRA_V138_ACTIVE = true;

  const old136 = document.getElementById("astra-v136-tf-hud");
  const old137 = document.getElementById("astra-v137-status");
  if (old136) old136.style.cssText = "position:fixed;top:48px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(6,16,28,0.88);border:1px solid #00f0ff;color:#9efcff;font:10px monospace;padding:4px 10px;border-radius:6px;pointer-events:none;white-space:pre;text-align:center;";
  if (old137) old137.style.cssText = "position:fixed;top:104px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(8,14,26,0.88);border:1px solid #ff9d00;color:#ffdca8;font:10px monospace;padding:4px 10px;border-radius:6px;pointer-events:none;white-space:pre;text-align:center;";

  let declutterEnabled = true;
  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (t && (t.textContent || "").includes("LBL:")) {
      declutterEnabled = !declutterEnabled;
      const nodes = Array.from(document.querySelectorAll("span, div"));
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes.at(i);
        if (el && el.style && el.style.opacity === "0.22" && !declutterEnabled) {
          el.style.opacity = "0.95";
        }
      }
    }
  });
})();

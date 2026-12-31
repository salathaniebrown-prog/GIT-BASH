(() => {
  if (window.__v697Mounted) return;
  window.__v697Mounted = true;

  const bar = document.createElement("div");
  Object.assign(bar.style, {
    position: "fixed",
    top: "212px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "9999",
    padding: "3px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#40c4ff",
    background: "rgba(4, 14, 26, 0.92)",
    border: "1px solid rgba(64, 196, 255, 0.55)",
    cursor: "pointer"
  });
  bar.textContent = "VXLAN L2-OVER-L3 (16.7M VNIs | UDP 4789) | [TAP RECOVERY DRILL]";
  document.body.appendChild(bar);

  bar.onclick = async () => {
    bar.textContent = "RUNNING DATA MACHINE RECOVERY & VXLAN STRESS DRILL...";
    try {
      const r = await fetch("http://localhost:8372/api/v697/recovery_drill", { method: "POST" });
      const d = await r.json();
      if (d.ok) {
        bar.textContent = `DRILL PASSED (${d.drill_duration_ms}ms) | ${d.vxlan_tunnels_active} VXLAN VNIs | USDA SYNCED: ${d.usda_twin_synced}`;
      }
    } catch (_) {}
  };
})();

(() => {
  if (window.__v682Mounted) return;
  window.__v682Mounted = true;

  const btn = document.createElement("div");
  Object.assign(btn.style, {
    position: "fixed",
    bottom: "38px",
    right: "12px",
    zIndex: "9999",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#ffcc80",
    background: "rgba(28, 16, 4, 0.9)",
    border: "1px solid rgba(255, 183, 77, 0.55)",
    cursor: "pointer"
  });
  btn.textContent = "TEST 90s GEN CUTOVER (20x)";
  document.body.appendChild(btn);

  btn.onclick = async () => {
    try {
      const r = await fetch("http://localhost:8364/api/v682/trigger_cutover", { method: "POST" });
      const d = await r.json();
      if (d.ok) btn.textContent = `CUTOVER ACTIVE: ${d.remaining_sec}s (20 GENS)`;
    } catch (_) {}
  };

  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8364/api/v682/cutover_status", { cache: "no-store" });
      const d = await r.json();
      btn.textContent = d.active ? `CUTOVER ACTIVE: ${d.remaining_sec}s (20 GENS)` : "TEST 90s GEN CUTOVER (20x)";
    } catch (_) {}
  }, 2000);
})();

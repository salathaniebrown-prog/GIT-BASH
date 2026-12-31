(() => {
  if (window.__v686HudMounted) return;
  window.__v686HudMounted = true;

  const bar = document.createElement("div");
  Object.assign(bar.style, {
    position: "fixed",
    top: "124px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "9999",
    padding: "3px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#b388ff",
    background: "rgba(10, 8, 26, 0.9)",
    border: "1px solid rgba(179, 136, 255, 0.5)",
    cursor: "pointer"
  });
  bar.textContent = "HYBRID: EDGE CONTAINERS + TYPE-1 VMs | SPINE-LEAF ECMP 1:1 | MPC 2/3 [TAP TEST]";
  document.body.appendChild(bar);

  bar.onclick = async () => {
    bar.textContent = "RUNNING 2-OF-3 THRESHOLD MPC + ECMP TRACE...";
    try {
      const r = await fetch("http://localhost:8372/api/v686/mpc_sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: "0x" + Date.now().toString(16), shards: [0, 1] })
      });
      const d = await r.json();
      if (d.ok) {
        bar.textContent = `MPC QUORUM ${d.quorum} SIGNED: ${d.combined_signature.slice(0, 14)}... | ZERO KEY EXPOSURE`;
      }
    } catch (_) {}
  };
})();

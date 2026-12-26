(() => {
  if (window.__v689ToggleMounted) return;
  window.__v689ToggleMounted = true;

  const btn = document.createElement("div");
  Object.assign(btn.style, {
    position: "fixed",
    top: "10px",
    left: "12px",
    zIndex: "10005",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#00ff88",
    background: "rgba(4, 18, 22, 0.92)",
    border: "1px solid rgba(0, 255, 136, 0.55)",
    cursor: "pointer"
  });
  btn.textContent = "HUD: FULL [TAP TO CLEAR VIEW]";
  document.body.appendChild(btn);

  let compact = false;
  btn.onclick = () => {
    compact = !compact;
    btn.textContent = compact ? "HUD: COMPACT [TAP TO EXPAND]" : "HUD: FULL [TAP TO CLEAR VIEW]";
    document.querySelectorAll("div").forEach((el) => {
      if (el !== btn && el.style && el.style.position === "fixed" && Number(el.style.zIndex) >= 9999 && Number(el.style.zIndex) <= 10002) {
        el.style.display = compact ? "none" : "block";
      }
    });
  };
})();

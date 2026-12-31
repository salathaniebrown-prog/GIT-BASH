(function () {
  const prev = document.getElementById("astra-ram-purge-btn");
  if (prev) prev.remove();

  const btn = document.createElement("button");
  btn.id = "astra-ram-purge-btn";
  btn.style.cssText = Array.of(
    "position:fixed", "top:10px", "left:12px", "z-index:10001",
    "background:rgba(4,14,22,0.95)", "border:1px solid #00f0ff",
    "color:#00f0ff", "font-family:monospace", "font-weight:bold",
    "font-size:11px", "padding:5px 9px", "border-radius:4px",
    "cursor:pointer", "box-shadow:0 0 10px rgba(0,240,255,0.25)"
  ).join(";");
  btn.textContent = "⚡ PURGE RAM";
  document.body.appendChild(btn);

  async function purgeNow() {
    btn.style.color = "#ffbe0b";
    btn.textContent = "⏳ TRIMMING...";
    try {
      window.devicePixelRatio = 1;
      if (window.gc) window.gc();
      const r = await fetch("http://localhost:8321/api/run_all_exact_order", { cache: "no-store" });
      const d = await r.json();
      btn.style.borderColor = "#00ff9d";
      btn.style.color = "#00ff9d";
      btn.textContent = "⚡ FREE: " + (d.avail_mb || 0) + "MB";
    } catch (e) {
      btn.style.color = "#ff3b5c";
      btn.textContent = "⚡ RETRY";
    }
  }

  btn.onclick = purgeNow;
  setInterval(purgeNow, 30000);
})();

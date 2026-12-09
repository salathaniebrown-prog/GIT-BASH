(function () {
  if (window.__ASTRA_V198_ACTIVE) return;
  window.__ASTRA_V198_ACTIVE = true;

  let folded = false;

  function applyFold(bar, toggleBtn) {
    const kids = Array.from(bar.children);
    kids.forEach(function (el) {
      if (el.id === "astra-v190-status" || el.id === "astra-v198-aegis" || el.id === "astra-v198-fold") return;
      el.style.display = folded ? "none" : "";
    });
    toggleBtn.textContent = folded ? "CTRL +" : "CTRL -";
  }

  function updateAegis() {
    const badge = document.getElementById("astra-v198-aegis");
    if (!badge) return;
    const tel = window.ASTRA_TELEMETRY || {};
    const fresh = tel.last_sync_ms && (Date.now() - tel.last_sync_ms < 8000);
    const ok = tel.aegis_active !== false && fresh;
    badge.textContent = ok ? "AEGIS:GUARD" : "AEGIS:IDLE";
    badge.style.color = ok ? "#00ff99" : "#ffaa00";
    badge.style.borderColor = ok ? "#00ff99" : "#ffaa00";
  }

  function attachControls() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v198-fold")) return;
    bar.style.flexWrap = "wrap";
    bar.style.maxWidth = "95vw";

    const badge = document.createElement("span");
    badge.id = "astra-v198-aegis";
    badge.textContent = "AEGIS:GUARD";
    badge.style.cssText = "border:1px solid #00ff99;color:#00ff99;border-radius:4px;padding:1px 5px;font-size:10px";

    const foldBtn = document.createElement("button");
    foldBtn.id = "astra-v198-fold";
    foldBtn.textContent = "CTRL -";
    foldBtn.style.cssText = "background:#162436;color:#aef6ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";
    foldBtn.onclick = function () {
      folded = !folded;
      applyFold(bar, foldBtn);
    };

    bar.insertBefore(badge, bar.firstChild);
    bar.appendChild(foldBtn);
  }

  setInterval(attachControls, 800);
  setInterval(updateAegis, 1000);
})();

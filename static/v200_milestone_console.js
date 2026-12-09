(function () {
  if (window.__ASTRA_V200_ACTIVE) return;
  window.__ASTRA_V200_ACTIVE = true;

  let panel = null;
  let statsEl = null;
  let frames = 0;
  let lastT = performance.now();
  let fps = 60;

  function buildPanel() {
    if (panel) return;
    panel = document.createElement("div");
    panel.id = "astra-v200-panel";
    panel.style.cssText = "position:fixed;top:12px;right:12px;z-index:10000;background:rgba(8,14,24,0.95);border:1px solid #ffd166;border-radius:8px;padding:10px 12px;font-family:monospace;font-size:11px;color:#fff3cc;width:290px;display:none;flex-direction:column;gap:8px";

    const head = document.createElement("div");
    head.style.cssText = "display:flex;justify-content:space-between;align-items:center;color:#ffd166;font-weight:bold";
    head.textContent = "ASTRA SPATIAL COCKPIT v=200";

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.style.cssText = "background:transparent;color:#ff2a55;border:1px solid #ff2a55;border-radius:3px;padding:0 5px;font-family:monospace;font-size:10px;cursor:pointer";
    closeBtn.onclick = function () { panel.style.display = "none"; };
    head.appendChild(closeBtn);

    statsEl = document.createElement("div");
    statsEl.style.cssText = "line-height:1.45;color:#d6fbff";

    const snapBtn = document.createElement("button");
    snapBtn.textContent = "FULL SNAPSHOT (VAULT+AUDIT+USDA)";
    snapBtn.style.cssText = "background:#2a2108;color:#ffd166;border:1px solid #ffd166;border-radius:4px;padding:5px 8px;font-family:monospace;font-size:10px;cursor:pointer;font-weight:bold";
    snapBtn.onclick = function () {
      snapBtn.textContent = "EXECUTING SNAPSHOT...";
      if (window.ASTRA_V191 && window.ASTRA_V191.sync) window.ASTRA_V191.sync();
      const bAudit = document.getElementById("astra-v196-audit");
      const bUsda = document.getElementById("astra-v197-usda");
      if (bAudit) bAudit.click();
      if (bUsda) bUsda.click();
      setTimeout(function () { snapBtn.textContent = "SNAPSHOT COMPLETE"; }, 900);
      setTimeout(function () { snapBtn.textContent = "FULL SNAPSHOT (VAULT+AUDIT+USDA)"; }, 2600);
    };

    panel.appendChild(head);
    panel.appendChild(statsEl);
    panel.appendChild(snapBtn);
    document.body.appendChild(panel);
  }

  function refreshStats() {
    if (!statsEl || panel.style.display === "none") return;
    const mods = Array.of("V189", "V190", "V191", "V192", "V193", "V194", "V195", "V196", "V197", "V198", "V199", "V200");
    const active = mods.filter(function (m) { return Boolean(window["__ASTRA_" + m + "_ACTIVE"]); });
    const hooks = (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.length) || 0;
    const mem = (performance.memory && Math.round(performance.memory.usedJSHeapSize / 1048576) + "MB") || "N/A";
    statsEl.textContent = "MODULES: " + active.length + "/12 OK | HOOKS: " + hooks + " | FPS: " + fps + " | HEAP: " + mem;
  }

  function attachBtn() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v200-btn")) return;
    const btn = document.createElement("button");
    btn.id = "astra-v200-btn";
    btn.textContent = "v200 DIAG";
    btn.style.cssText = "background:#2a2108;color:#ffd166;border:1px solid #ffd166;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;font-weight:bold;cursor:pointer";
    btn.onclick = function () {
      buildPanel();
      panel.style.display = panel.style.display === "none" ? "flex" : "none";
      refreshStats();
    };
    bar.appendChild(btn);
  }

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function () {
      frames++;
      const now = performance.now();
      if (now - lastT >= 1000) {
        fps = frames;
        frames = 0;
        lastT = now;
        refreshStats();
      }
    });
  }

  setInterval(attachBtn, 800);
})();

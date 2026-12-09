(function () {
  if (window.__ASTRA_V197_ACTIVE) return;
  window.__ASTRA_V197_ACTIVE = true;

  const history = Array.of(0.5, 0.7, 0.65, 0.9, 1.0);
  let polyEl = null;

  function renderSparkline() {
    const tel = window.ASTRA_TELEMETRY || {};
    const val = Number(tel.rl_reward !== undefined ? tel.rl_reward : 1.0);
    history.push(val);
    if (history.length > 20) history.shift();
    if (!polyEl) return;

    const minV = Math.min.apply(null, history);
    const maxV = Math.max.apply(null, history);
    const span = (maxV - minV) || 1;
    const pts = history.map(function (v, idx) {
      const x = (idx / Math.max(1, history.length - 1)) * 56;
      const y = 16 - ((v - minV) / span) * 14;
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    polyEl.setAttribute("points", pts);
  }

  async function triggerUsda(btn) {
    const orig = btn.textContent;
    btn.textContent = "WRITING...";
    const tel = window.ASTRA_TELEMETRY || {};
    const payload = {
      rl_reward: Number(tel.rl_reward || 1.0),
      vault_hash: tel.vault_hash || "SHA256:WAL-OK",
      cluster_nodes: Array.isArray(tel.cluster_nodes) ? tel.cluster_nodes : Array.of()
    };
    try {
      let res = await fetch("http://localhost:8321/api/export_usda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        res = await fetch("http://localhost:8310/rpc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "isaac.export_usda", params: payload })
        });
      }
      btn.textContent = res.ok ? "USDA OK" : "ERR";
    } catch (e) {
      btn.textContent = "ERR";
    }
    setTimeout(function () { btn.textContent = orig; }, 2000);
  }

  function attachUi() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v197-usda")) return;

    const svg = document.createElementNS("http://w3.org", "svg");
    svg.setAttribute("width", "58");
    svg.setAttribute("height", "18");
    svg.style.cssText = "border:1px solid rgba(180,105,255,0.4);border-radius:3px;background:rgba(16,10,28,0.7)";
    polyEl = document.createElementNS("http://w3.org", "polyline");
    polyEl.setAttribute("fill", "none");
    polyEl.setAttribute("stroke", "#00ff99");
    polyEl.setAttribute("stroke-width", "1.5");
    svg.appendChild(polyEl);

    const btn = document.createElement("button");
    btn.id = "astra-v197-usda";
    btn.textContent = "EXPORT USDA";
    btn.style.cssText = "background:#102820;color:#00ff99;border:1px solid #00ff99;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";
    btn.onclick = function () { triggerUsda(btn); };

    bar.appendChild(svg);
    bar.appendChild(btn);
    renderSparkline();
  }

  setInterval(attachUi, 800);
  setInterval(renderSparkline, 1500);
})();

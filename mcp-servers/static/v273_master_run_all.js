(function () {
  const prev = document.getElementById("astra-master-runall-wrap");
  if (prev) prev.remove();

  const wrap = document.createElement("div");
  wrap.id = "astra-master-runall-wrap";
  wrap.style.cssText = Array.of(
    "position:fixed", "top:10px", "left:50%", "transform:translateX(-50%)",
    "z-index:10001", "display:flex", "gap:4px", "align-items:center",
    "background:rgba(4,14,22,0.95)", "border:1px solid #00ff9d",
    "padding:4px 8px", "border-radius:4px",
    "box-shadow:0 0 12px rgba(0,255,157,0.3)"
  ).join(";");

  const btn = document.createElement("button");
  btn.id = "astra-master-runall";
  btn.style.cssText = Array.of(
    "background:transparent", "border:none", "color:#00ff9d",
    "font-family:monospace", "font-weight:bold", "font-size:11px",
    "cursor:pointer", "padding:0 4px"
  ).join(";");
  btn.textContent = "▶ RUN ALL: EXACT ORDER";

  const sel = document.createElement("select");
  sel.id = "astra-master-timer";
  sel.style.cssText = Array.of(
    "background:#061f2e", "color:#ffbe0b", "border:1px solid #ffbe0b",
    "font-family:monospace", "font-size:10px", "padding:1px 4px",
    "border-radius:3px", "cursor:pointer"
  ).join(";");
  sel.innerHTML = Array.of(
    "<option value='0'>AUTO: OFF</option>",
    "<option value='10000'>AUTO: 10s</option>",
    "<option value='30000'>AUTO: 30s</option>",
    "<option value='60000'>AUTO: 60s</option>"
  ).join("");

  wrap.appendChild(btn);
  wrap.appendChild(sel);
  document.body.appendChild(wrap);

  let timerId = null;

  async function executeRunAll(sourceLabel) {
    if (btn.dataset.busy === "1") return;
    btn.dataset.busy = "1";
    wrap.style.borderColor = "#ffbe0b";
    btn.style.color = "#ffbe0b";
    btn.textContent = "⏳ " + sourceLabel + " 1..6...";
    try {
      window.devicePixelRatio = 1;
      const ctrl = new AbortController();
      const abortT = setTimeout(function () { ctrl.abort(); }, 6000);
      const r = await fetch("http://localhost:8321/api/run_all_exact_order", {
        cache: "no-store",
        signal: ctrl.signal
      });
      clearTimeout(abortT);
      const d = await r.json();
      if (d.git_skipped) {
        wrap.style.borderColor = "#ffbe0b";
        btn.style.color = "#ffbe0b";
        btn.textContent = "⚠ OOM PAUSE (GIT SKIP) | " + d.avail_mb + "MB<" + d.floor_mb + "MB";
      } else {
        wrap.style.borderColor = "#00ff9d";
        btn.style.color = "#00ff9d";
        btn.textContent = "✓ SEALED | FREE:" + (d.avail_mb || 0) + "MB";
      }
    } catch (e) {
      wrap.style.borderColor = "#ff3b5c";
      btn.style.color = "#ff3b5c";
      btn.textContent = "! RETRY RUN ALL";
    }
    setTimeout(function () {
      btn.dataset.busy = "0";
      wrap.style.borderColor = "#00ff9d";
      btn.style.color = "#00ff9d";
      btn.textContent = "▶ RUN ALL: EXACT ORDER";
    }, 3500);
  }

  function applySchedule(ms) {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    try { localStorage.setItem("ASTRA_RUNALL_INTERVAL", String(ms)); } catch (e) {}
    if (ms > 0) {
      timerId = setInterval(function () {
        executeRunAll("AUTO-" + (ms / 1000) + "s");
      }, ms);
    }
  }

  btn.onclick = function () { executeRunAll("MANUAL"); };
  sel.onchange = function () { applySchedule(parseInt(sel.value, 10) || 0); };

  try {
    const saved = parseInt(localStorage.getItem("ASTRA_RUNALL_INTERVAL") || "0", 10);
    if (saved > 0) {
      sel.value = String(saved);
      applySchedule(saved);
    }
  } catch (e) {}
})();

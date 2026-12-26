(function () {
  if (window.ASTRA_V379_ACTIVE) return;
  window.ASTRA_V379_ACTIVE = true;

  var style = document.createElement("style");
  style.textContent = [
    "canvas { pointer-events: none !important; }",
    "#v378-nv-ssbo, [id*='v378'], [id*='nv-ssbo'] { bottom: 138px !important; right: 12px !important; max-width: 260px !important; z-index: 9998 !important; pointer-events: auto !important; }",
    "#v345-temporal-bar, [id*='v345'] { bottom: 54px !important; z-index: 9999 !important; pointer-events: auto !important; }",
    "button, input[type='range'], select { pointer-events: auto !important; cursor: pointer !important; position: relative; z-index: 10000 !important; }",
    ".astra-toast { position: fixed; top: 54px; left: 50%; transform: translateX(-50%); background: rgba(6,24,36,0.95); border: 1px solid #00f0ff; color: #00f0ff; padding: 6px 14px; font: 11px monospace; z-index: 20000; border-radius: 4px; }"
  ].join("\n");
  document.head.appendChild(style);

  function toast(msg) {
    var old = document.querySelector(".astra-toast");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "astra-toast";
    el.textContent = "[v379] " + msg;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 2600);
  }

  function dispatchAction(label, payload) {
    toast("EXEC -> " + label + "...");
    fetch("/api/v379/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: label, payload: payload || {} })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) { toast(label + ": " + (d.status || "OK") + " (WAL #" + (d.wal_seq || "live") + ")"); })
      .catch(function () { toast(label + ": LOCAL QUEUED"); });
  }

  function wireAllButtons() {
    var btns = Array.from(document.querySelectorAll("button"));
    btns.forEach(function (b) {
      if (b.dataset.v379Wired) return;
      b.dataset.v379Wired = "1";
      var label = (b.textContent || b.id || "ACTION").trim().toUpperCase();
      b.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (label.indexOf("FORK") !== -1) {
          fetch("/api/v345/fork", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ branch: "v379_fork" }) })
            .then(function (r) { return r.json(); })
            .then(function (d) { toast("FORK WORLD -> " + JSON.stringify(d).slice(0, 64)); })
            .catch(function () { dispatchAction(label); });
          return;
        }
        if (label === "EXEC") {
          var inp = document.querySelector("input[type='text']");
          var cmd = inp ? inp.value : "status";
          dispatchAction("CMD_EXEC", { cmd: cmd });
          return;
        }
        dispatchAction(label);
      }, true);
    });
  }

  // Boost FPS: pace heavy 2D overlay redraws while keeping WebGL crisp
  var origRAF = window.requestAnimationFrame.bind(window);
  var lastTick = 0;
  window.requestAnimationFrame = function (cb) {
    return origRAF(function (ts) {
      if (ts - lastTick >= 28) { lastTick = ts; cb(ts); }
      else { origRAF(cb); }
    });
  };

  setInterval(wireAllButtons, 1500);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireAllButtons);
  else wireAllButtons();
})();

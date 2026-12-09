(function () {
  if (window.__ASTRA_V193_ACTIVE) return;
  window.__ASTRA_V193_ACTIVE = true;

  async function callRpc(method, btn) {
    const orig = btn.textContent;
    btn.textContent = "RUNNING...";
    try {
      const res = await fetch("http://localhost:8310/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: method, params: {} })
      });
      btn.textContent = res.ok ? "OK" : "ERR";
    } catch (e) {
      btn.textContent = "OFFLINE";
    }
    setTimeout(function () { btn.textContent = orig; }, 1800);
  }

  function attachButtons() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v193-ros2")) return;

    const style = "background:#102232;color:#7cf5ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";

    const b1 = document.createElement("button");
    b1.id = "astra-v193-ros2";
    b1.textContent = "ROS2 INTROSPECT";
    b1.style.cssText = style;
    b1.onclick = function () { callRpc("ros2.introspect", b1); };

    const b2 = document.createElement("button");
    b2.id = "astra-v193-colcon";
    b2.textContent = "COLCON BUILD";
    b2.style.cssText = style;
    b2.onclick = function () { callRpc("workspace.colcon_build", b2); };

    bar.appendChild(b1);
    bar.appendChild(b2);
  }

  setInterval(attachButtons, 800);
})();

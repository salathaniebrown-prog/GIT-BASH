(function () {
  if (window.__ASTRA_V140_ACTIVE) return;
  window.__ASTRA_V140_ACTIVE = true;

  const panel = document.createElement("div");
  panel.id = "astra-v140-rpc-panel";
  panel.style.cssText = "position:fixed;top:98px;left:50%;transform:translateX(-50%);width:min(92vw,440px);z-index:10001;background:rgba(4,12,22,0.94);border:1px solid #00ffa6;color:#c9ffea;font:10px monospace;padding:7px 10px;border-radius:6px;box-shadow:0 0 16px rgba(0,255,166,0.22);";
  panel.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;'><b>JSON-RPC 2.0 // ROS2 + COLCON PRIMITIVES</b><span><button id='rpc-btn-nodes' style='background:#082436;color:#7cf7ff;border:1px solid #00d4ff;font:9px monospace;padding:2px 5px;margin-right:3px;'>NODES</button><button id='rpc-btn-twist' style='background:#082436;color:#7cf7ff;border:1px solid #00d4ff;font:9px monospace;padding:2px 5px;margin-right:3px;'>TWIST</button><button id='rpc-btn-build' style='background:#1d1606;color:#ffd27d;border:1px solid #ff9d00;font:9px monospace;padding:2px 5px;'>COLCON</button></span></div><pre id='astra-v140-out' style='margin:0;max-height:76px;overflow:auto;white-space:pre-wrap;color:#9efcff;'>READY // Type NL Twist (e.g. 'drive forward 0.8') or tap NODES / COLCON</pre>";
  document.body.appendChild(panel);

  const outEl = document.getElementById("astra-v140-out");

  async function callRpc(method, paramsObj) {
    outEl.textContent = "EXEC " + method + " ...";
    try {
      const res = await fetch("http://localhost:8321/api/jsonrpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: method, params: paramsObj || {} })
      });
      const data = await res.json();
      const r = data.result || data.error || {};
      const ex = r.exec || r;
      const code = (ex.exit_code !== undefined) ? ex.exit_code : 0;
      const errTxt = (ex.stderr && String(ex.stderr).trim()) ? String(ex.stderr).trim() : "NONE";
      const summary = Array.of(
        "METHOD: " + method + " | EXIT_CODE: " + code + " | STDERR: " + errTxt,
        JSON.stringify(r).slice(0, 260)
      ).join("\n");
      outEl.textContent = summary;
      outEl.style.color = (code === 0) ? "#9efcff" : "#ff8a8a";
    } catch (e) {
      outEl.textContent = "RPC TRANSPORT ERR: " + String(e);
      outEl.style.color = "#ff8a8a";
    }
  }

  document.getElementById("rpc-btn-nodes").addEventListener("click", function () {
    callRpc("ros2.introspect", {});
  });
  document.getElementById("rpc-btn-twist").addEventListener("click", function () {
    const box = document.querySelector("input");
    const p = (box && box.value.trim()) ? box.value.trim() : "forward 0.5";
    callRpc("ros2.publish_twist", { prompt: p });
  });
  document.getElementById("rpc-btn-build").addEventListener("click", function () {
    callRpc("workspace.colcon_build", {});
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target && ev.target.tagName === "INPUT") {
      const val = (ev.target.value || "").trim();
      const low = val.toLowerCase();
      if (low.includes("colcon") || low.includes("build")) {
        callRpc("workspace.colcon_build", {});
      } else if (low.includes("node") || low.includes("topic") || low.includes("introspect")) {
        callRpc("ros2.introspect", {});
      } else if (low.includes("twist") || low.includes("forward") || low.includes("left") || low.includes("right") || low.includes("stop") || low.includes("back")) {
        callRpc("ros2.publish_twist", { prompt: val });
      }
    }
  });
})();

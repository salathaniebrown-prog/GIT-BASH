(function () {
  if (window.__ASTRA_V142_ACTIVE) return;
  window.__ASTRA_V142_ACTIVE = true;

  const PRESETS = {
    introspect: JSON.stringify({ jsonrpc: "2.0", id: 101, method: "ros2.introspect", params: {} }, null, 2),
    twist: JSON.stringify({ jsonrpc: "2.0", id: 102, method: "ros2.publish_twist", params: { prompt: "drive forward 0.8 and turn left" } }, null, 2),
    colcon: JSON.stringify({ jsonrpc: "2.0", id: 103, method: "workspace.colcon_build", params: { package: "" } }, null, 2),
    register: JSON.stringify({ jsonrpc: "2.0", id: 104, method: "rpc.register_tool", params: { name: "mesh.audit", script_relpath: "src/astra_mesh_node/test/test_mesh_json.py", desc: "Audit mesh JSON" } }, null, 2)
  };

  function buildDrawer() {
    const panel = document.getElementById("astra-v140-rpc-panel");
    const headerSpan = panel ? panel.querySelector("span") : null;
    if (!panel || !headerSpan || document.getElementById("rpc-btn-raw")) return;

    const toggleBtn = document.createElement("button");
    toggleBtn.id = "rpc-btn-raw";
    toggleBtn.textContent = "RAW RPC";
    toggleBtn.style.cssText = "background:#09261b;color:#5cffb1;border:1px solid #00ffa6;font:9px monospace;padding:2px 5px;margin-left:3px;";
    headerSpan.appendChild(toggleBtn);

    const drawer = document.createElement("div");
    drawer.id = "astra-v142-drawer";
    drawer.style.cssText = "display:none;margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,255,166,0.35);";

    const bar = document.createElement("div");
    bar.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:4px;";

    const sel = document.createElement("select");
    sel.style.cssText = "background:#061522;color:#9efcff;border:1px solid #00a8cc;font:9px monospace;padding:2px 4px;border-radius:4px;";
    const opts = Array.of(
      Array.of("introspect", "TEMPLATE: ros2.introspect"),
      Array.of("twist", "TEMPLATE: ros2.publish_twist"),
      Array.of("colcon", "TEMPLATE: workspace.colcon_build"),
      Array.of("register", "TEMPLATE: rpc.register_tool")
    );
    for (let i = 0; i < opts.length; i++) {
      const o = document.createElement("option");
      o.value = opts.at(i).at(0);
      o.textContent = opts.at(i).at(1);
      sel.appendChild(o);
    }

    const sendBtn = document.createElement("button");
    sendBtn.textContent = "SEND JSON-RPC";
    sendBtn.style.cssText = "background:#003b29;color:#7affc6;border:1px solid #00ffa6;font:9px monospace;padding:2px 7px;border-radius:4px;font-weight:bold;";

    bar.appendChild(sel);
    bar.appendChild(sendBtn);

    const editor = document.createElement("textarea");
    editor.id = "astra-v142-textarea";
    editor.rows = 5;
    editor.spellcheck = false;
    editor.value = PRESETS.introspect;
    editor.style.cssText = "width:100%;box-sizing:border-box;background:#020912;color:#b8ffea;border:1px solid #0088aa;font:10px monospace;padding:5px;border-radius:4px;resize:vertical;";

    const metaRow = document.createElement("div");
    metaRow.id = "astra-v142-meta";
    metaRow.style.cssText = "margin-top:4px;font:9px monospace;color:#9efcff;";
    metaRow.textContent = "EXIT_CODE: -- | STDERR LINES: 0 | LATENCY: --";

    const traceBox = document.createElement("pre");
    traceBox.id = "astra-v142-trace";
    traceBox.style.cssText = "margin:4px 0 0 0;max-height:125px;overflow:auto;background:#01060c;border:1px solid rgba(255,157,0,0.45);padding:5px;border-radius:4px;font:9px monospace;color:#ffdca8;white-space:pre-wrap;word-break:break-word;";
    traceBox.textContent = "// Full JSON-RPC response & multi-line stderr trace will appear here";

    drawer.appendChild(bar);
    drawer.appendChild(editor);
    drawer.appendChild(metaRow);
    drawer.appendChild(traceBox);
    panel.appendChild(drawer);

    sel.addEventListener("change", function () {
      editor.value = PRESETS[sel.value] || PRESETS.introspect;
    });

    toggleBtn.addEventListener("click", function () {
      const open = drawer.style.display === "none";
      drawer.style.display = open ? "block" : "none";
      toggleBtn.style.background = open ? "#00593d" : "#09261b";
    });

    sendBtn.addEventListener("click", async function () {
      const rawText = editor.value.trim();
      const t0 = performance.now();
      metaRow.textContent = "DISPATCHING TO http://localhost:8321/api/jsonrpc ...";
      try {
        JSON.parse(rawText);
      } catch (parseErr) {
        metaRow.textContent = "EXIT_CODE: -32700 (CLIENT JSON SYNTAX ERROR)";
        metaRow.style.color = "#ff7b7b";
        traceBox.textContent = String(parseErr);
        return;
      }

      try {
        const res = await fetch("http://localhost:8321/api/jsonrpc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: rawText
        });
        const ms = Math.round(performance.now() - t0);
        const data = await res.json();
        const r = data.result || data.error || {};
        const ex = r.exec || r;
        const code = (ex.exit_code !== undefined) ? ex.exit_code : (data.error ? -32600 : 0);
        const stderrFull = (ex.stderr !== undefined && ex.stderr !== null) ? String(ex.stderr) : "";
        const errLines = stderrFull.trim() ? stderrFull.trim().split("\n").length : 0;

        metaRow.textContent = "EXIT_CODE: " + code + " | STDERR LINES: " + errLines + " | LATENCY: " + ms + "ms";
        metaRow.style.color = (code === 0 && errLines === 0) ? "#6bffb8" : "#ff8585";

        const blocks = Array.of(
          "=== STDERR TRACE (" + errLines + " lines) ===",
          stderrFull.trim() ? stderrFull : "(clean — 0 bytes on stderr)",
          "",
          "=== JSON-RPC 2.0 PAYLOAD ===",
          JSON.stringify(data, null, 2)
        );
        traceBox.textContent = blocks.join("\n");
        traceBox.style.color = (code === 0 && errLines === 0) ? "#aefbff" : "#ffb3b3";
      } catch (netErr) {
        metaRow.textContent = "EXIT_CODE: 7 (CONNECTION FAILED)";
        metaRow.style.color = "#ff7b7b";
        traceBox.textContent = String(netErr);
      }
    });
  }

  setInterval(buildDrawer, 1000);
  buildDrawer();
})();

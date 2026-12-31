(function () {
  if (window.__ASTRA_V141_ACTIVE) return;
  window.__ASTRA_V141_ACTIVE = true;

  function mountToolsButton() {
    const headerSpan = document.querySelector("#astra-v140-rpc-panel span");
    const outEl = document.getElementById("astra-v140-out");
    if (!headerSpan || !outEl || document.getElementById("rpc-btn-tools")) return;

    const btn = document.createElement("button");
    btn.id = "rpc-btn-tools";
    btn.textContent = "TOOLS";
    btn.style.cssText = "background:#14102b;color:#d6b8ff;border:1px solid #9d6bff;font:9px monospace;padding:2px 5px;margin-left:3px;";
    headerSpan.appendChild(btn);

    btn.addEventListener("click", async function () {
      outEl.textContent = "INTROSPECTING JSON-RPC 2.0 SCHEMAS...";
      try {
        const res = await fetch("http://localhost:8321/api/jsonrpc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "rpc.list_tools", params: {} })
        });
        const data = await res.json();
        const tools = (data.result && data.result.tools) ? data.result.tools : Array.of();
        const names = tools.map(function (t) { return t.name; }).join(", ");
        outEl.textContent = "REGISTERED PRIMITIVES (" + tools.length + ") | EXIT_CODE: 0 | STDERR: NONE\n" + names;
        outEl.style.color = "#d6b8ff";
      } catch (e) {
        outEl.textContent = "SCHEMA ERR: " + String(e);
        outEl.style.color = "#ff8a8a";
      }
    });
  }

  setInterval(mountToolsButton, 1000);
  mountToolsButton();
})();

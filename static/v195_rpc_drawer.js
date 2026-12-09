(function () {
  if (window.__ASTRA_V195_ACTIVE) return;
  window.__ASTRA_V195_ACTIVE = true;

  let drawerEl = null;
  let preEl = null;

  function ensureDrawer() {
    if (drawerEl) return;
    drawerEl = document.createElement("div");
    drawerEl.id = "astra-v195-drawer";
    drawerEl.style.cssText = "position:fixed;bottom:48px;right:10px;z-index:9999;background:rgba(8,14,24,0.94);border:1px solid #00f0ff;border-radius:6px;padding:8px 10px;font-family:monospace;font-size:10px;color:#aef6ff;width:300px;max-height:170px;display:none;flex-direction:column;gap:6px";

    const head = document.createElement("div");
    head.style.cssText = "display:flex;justify-content:space-between;align-items:center;color:#00f0ff;font-weight:bold";
    head.textContent = "JSON-RPC 2.0 RESPONSE";

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.style.cssText = "background:transparent;color:#ff2a55;border:1px solid #ff2a55;border-radius:3px;padding:0 5px;font-family:monospace;font-size:10px;cursor:pointer";
    closeBtn.onclick = function () { drawerEl.style.display = "none"; };
    head.appendChild(closeBtn);

    preEl = document.createElement("pre");
    preEl.style.cssText = "margin:0;overflow:auto;max-height:130px;white-space:pre-wrap;word-break:break-word;color:#d6fbff";

    drawerEl.appendChild(head);
    drawerEl.appendChild(preEl);
    document.body.appendChild(drawerEl);
  }

  const origFetch = window.fetch;
  window.fetch = async function (input, init) {
    const res = await origFetch.apply(this, arguments);
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.indexOf(":8310/rpc") !== -1) {
      try {
        const clone = res.clone();
        const data = await clone.json();
        ensureDrawer();
        preEl.textContent = JSON.stringify(data, null, 2);
        drawerEl.style.display = "flex";
      } catch (e) {}
    }
    return res;
  };
})();

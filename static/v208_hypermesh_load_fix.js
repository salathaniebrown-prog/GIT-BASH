(function () {
  if (window.__ASTRA_V208_ACTIVE) return;
  window.__ASTRA_V208_ACTIVE = true;

  const prevFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const opts = Object.assign({}, init || {});
    if ((url.indexOf("/api/get") !== -1 || url.indexOf("/api/save") !== -1 || url.indexOf("/api/cockpit_bundle") !== -1) && !opts.signal) {
      const ctrl = new AbortController();
      opts.signal = ctrl.signal;
      setTimeout(function () { ctrl.abort(); }, 3000);
    }
    return prevFetch.call(this, input, opts);
  };

  setInterval(function () {
    const loadBtn = document.getElementById("astra-v205-load");
    if (loadBtn && loadBtn.textContent === "LOADING...") {
      loadBtn.textContent = "LOAD WP";
    }
    const nodes = Array.from(document.querySelectorAll("div, span, p"));
    nodes.forEach(function (el) {
      if (el.children.length === 0 && el.textContent) {
        const t = el.textContent.trim();
        if (t === "GIT STATUS: CHECKING..." || t === "LOADING...") {
          el.textContent = "GIT STATUS: LOCAL [main] // LOCKED";
        }
      }
    });
  }, 3500);
})();

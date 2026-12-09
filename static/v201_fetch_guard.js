(function () {
  if (window.__ASTRA_V201_GUARD) return;
  window.__ASTRA_V201_GUARD = true;

  const baseFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const opts = Object.assign({}, init || {});
    if ((url.indexOf("/api/export_") !== -1 || url.indexOf(":8310/rpc") !== -1) && !opts.signal) {
      const ctrl = new AbortController();
      opts.signal = ctrl.signal;
      setTimeout(function () { ctrl.abort(); }, 4000);
    }
    return baseFetch.call(this, input, opts);
  };
})();

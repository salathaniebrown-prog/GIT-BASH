(function () {
  if (window.__V626_AUTOLOADER__) return;
  window.__V626_AUTOLOADER__ = true;

  const loaded = new Set();
  document.querySelectorAll('script[src]').forEach(function (s) {
    const clean = s.getAttribute('src').split('?')[0];
    loaded.add(clean);
  });

  function syncUiPlugins() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const list = (d && d.ui_plugins) || Array.of();
        list.forEach(function (path) {
          if (loaded.has(path)) return;
          loaded.add(path);
          const tag = document.createElement('script');
          tag.src = path + '?v=' + Date.now();
          document.body.appendChild(tag);
        });
      })
      .catch(function () {});
  }

  syncUiPlugins();
  setInterval(syncUiPlugins, 10000);
})();

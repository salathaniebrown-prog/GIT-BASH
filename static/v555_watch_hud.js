// --- ASTRA v555 POLL :8330 AUTO-COMPRESSION WATCHER ---
(function () {
  if (window.__V555_WATCH_HUD__) return;
  window.__V555_WATCH_HUD__ = true;

  async function pollWatcher() {
    try {
      const res = await fetch('http://localhost:8330/api/v555/status');
      const data = await res.json();
      const w = data && data.watcher;
      if (w && w.auto_count > 0 && window.__ASTRA_V547__) {
        window.__ASTRA_V547__.backend = 'WATCH:' + w.auto_count + ' AUTO';
        if (w.last_file && w.last_file !== 'NONE') {
          window.__ASTRA_V547__.sourceFile = w.last_file;
          window.__ASTRA_V547__.savedArtifact = w.last_artifact;
        }
      }
    } catch (e) {}
  }

  setInterval(pollWatcher, 4000);
  setTimeout(pollWatcher, 1000);
})();

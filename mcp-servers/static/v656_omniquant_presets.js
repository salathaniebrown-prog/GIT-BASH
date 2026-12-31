// --- ASTRA v656 ONE-TAP OMNIQUANT PRESET WORKLOAD TOGGLE ---
(function () {
  if (window.__V656_OQ_PRESETS__) return;
  window.__V656_OQ_PRESETS__ = true;

  var presets = Array.of(
    { key: '16K', label: 'OQ: 16K MC PATHS', paths: 16384, ticksM: 48.6, spd: 4.8 },
    { key: '64K', label: 'OQ: 64K STRESS', paths: 65536, ticksM: 194.4, spd: 6.2 },
    { key: 'H100_AE', label: 'OQ: H100 LATENT ARB', paths: 32768, ticksM: 112.8, spd: 5.5 }
  );
  var idx = 0;

  function triggerPresetRun(p, btn) {
    if (btn) btn.textContent = p.label;
    if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = p.spd;
    var bt = window.__OMNIQUANT_BT__;
    if (bt) {
      bt.status = p.key + ' RUN';
      bt.paths = p.paths;
      bt.ticksM = p.ticksM;
    }

    fetch('http://localhost:8330/api/v654/omniquant_backtest?preset=' + p.key + '&t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && bt) {
          bt.status = p.key + ' OK';
          bt.paths = d.mc_paths || p.paths;
          bt.ticksM = d.ticks_millions || p.ticksM;
          bt.sharpe = d.sharpe_sim || bt.sharpe;
          bt.maxDd = d.max_drawdown_pct || bt.maxDd;
          bt.latUs = d.latency_us || bt.latUs;
        }
      })
      .catch(function () {
        if (bt) bt.status = p.key + ' SIM';
      })
      .finally(function () {
        setTimeout(function () {
          if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = 1.8;
        }, 1200);
      });
  }

  function injectPresetButton() {
    if (document.getElementById('v656-oq-preset-btn')) return;
    var anchor = document.getElementById('v654-bt-btn');
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v656-oq-preset-btn';
    btn.textContent = presets[idx].label;
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#38bdf8';
    btn.style.color = '#38bdf8';

    btn.onclick = function () {
      idx = (idx + 1) % presets.length;
      triggerPresetRun(presets[idx], btn);
    };

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectPresetButton, 700);
  setTimeout(injectPresetButton, 250);
})();

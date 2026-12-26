// --- ASTRA v659 PARALLEL 50/50 DC-ALPHA (:8330) + DC-BETA (:8345) BACKTEST DISPATCHER ---
(function () {
  if (window.__V659_DUAL_BT__) return;
  window.__V659_DUAL_BT__ = true;

  var activePreset = '16K';

  function runParallelSplit(presetKey, btn) {
    activePreset = presetKey || activePreset;
    var bt = window.__OMNIQUANT_BT__;
    if (btn) btn.textContent = '50/50 SPLIT...';
    if (bt) bt.status = 'ALPHA+BETA 50/50';
    if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = 6.4;

    var urlAlpha = 'http://localhost:8330/api/v654/omniquant_backtest?preset=' + activePreset + '&t=' + Date.now();
    var urlBeta = 'http://localhost:8345/api/v659/beta_backtest?preset=' + activePreset + '&t=' + Date.now();

    Promise.all([
      fetch(urlAlpha).then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch(urlBeta).then(function (r) { return r.json(); }).catch(function () { return null; })
    ]).then(function (res) {
      var a = res[0], b = res[1];
      if (bt && a && a.ok) {
        if (b && b.ok) {
          bt.status = '50/50 SEALED';
          bt.paths = a.mc_paths || bt.paths;
          bt.ticksM = a.ticks_millions || bt.ticksM;
          bt.sharpe = +(((a.sharpe_sim + b.sharpe_sim) * 0.5).toFixed(2));
          bt.maxDd = +(((a.max_drawdown_pct + b.max_drawdown_pct) * 0.5).toFixed(2));
          bt.latUs = +(Math.min(a.latency_us, b.latency_us).toFixed(2));
        } else {
          bt.status = 'ALPHA SEALED';
          bt.sharpe = a.sharpe_sim || bt.sharpe;
          bt.maxDd = a.max_drawdown_pct || bt.maxDd;
          bt.latUs = a.latency_us || bt.latUs;
        }
      }
    }).finally(function () {
      if (btn) btn.textContent = 'OMNIQUANT BT';
      setTimeout(function () {
        if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = 1.8;
      }, 1300);
    });
  }

  function hookButtons() {
    var btBtn = document.getElementById('v654-bt-btn');
    if (btBtn && !btBtn.dataset.v659Hooked) {
      btBtn.dataset.v659Hooked = '1';
      btBtn.onclick = function (e) {
        e.stopImmediatePropagation();
        runParallelSplit(activePreset, btBtn);
      };
    }

    var presetBtn = document.getElementById('v656-oq-preset-btn');
    if (presetBtn && !presetBtn.dataset.v659PresetHooked) {
      presetBtn.dataset.v659PresetHooked = '1';
      var keys = Array.of('16K', '64K', 'H100_AE');
      var labels = Array.of('OQ: 16K MC PATHS', 'OQ: 64K STRESS', 'OQ: H100 LATENT ARB');
      var kIdx = 0;
      presetBtn.onclick = function (e) {
        e.stopImmediatePropagation();
        kIdx = (kIdx + 1) % keys.length;
        presetBtn.textContent = labels[kIdx];
        runParallelSplit(keys[kIdx], btBtn);
      };
    }
  }

  setInterval(hookButtons, 700);
  setTimeout(hookButtons, 300);
})();

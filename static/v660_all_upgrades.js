// === ASTRA v662 LIVE UPGRADES LOADER ===

// --- v653_dc_physics_3d.js ---
try {
// --- ASTRA v653 COUPLED DATACENTER PHYSICS + UNOBSTRUCTED 3D HALL GRAPHICS ---
(function () {
  if (window.__V653_PHYSICS__) return;
  window.__V653_PHYSICS__ = true;

  var sim = {
    kwPerRack: 42.5,
    rdsKwPerSqm: 68.0,
    honeycombEvapDropC: 8.4,
    ambientC: 27.6,
    supplyAirC: 19.2,
    switchThroughputTbps: 1.48,
    switchRamUsedGb: 812,
    fiberStrandsActive: 3000,
    mpoeLinks: 4,
    aeStep: 0
  };
  window.__ASTRA_SIM__ = sim;

  // 1Hz Coupled Thermal, Power, Optical & Autoencoder Physics
  setInterval(function () {
    var s46 = window.__ASTRA_V546__ || {};
    var flow = window.__ASTRA_FLOW__ || {};
    sim.aeStep++;

    var loadFactor = (s46.mode === 'DIFFUSION' || s46.mode === 'INFERENCE') ? 1.18 : 1.0;
    sim.kwPerRack = +(41.2 * loadFactor + Math.sin(sim.aeStep * 0.4) * 1.4).toFixed(1);
    sim.rdsKwPerSqm = +(66.5 * loadFactor + Math.cos(sim.aeStep * 0.3) * 1.8).toFixed(1);
    sim.switchThroughputTbps = +(1.38 * loadFactor + Math.abs(Math.sin(sim.aeStep * 0.5)) * 0.21).toFixed(2);
    sim.switchRamUsedGb = Math.min(1024, Math.round(740 * loadFactor + (sim.aeStep % 45)));

    // Honeycomb evaporative cooling equilibrium
    var targetDrop = 8.4 * loadFactor;
    sim.honeycombEvapDropC += (targetDrop - sim.honeycombEvapDropC) * 0.2;
    sim.supplyAirC = +(sim.ambientC - sim.honeycombEvapDropC).toFixed(1);

    if (flow.pulseSpeed) {
      flow.pulseSpeed = +(1.4 + (sim.switchThroughputTbps / 1.6) * 2.8 + (s46.gridFailoverSec > 0 ? 1.5 : 0)).toFixed(2);
    }
  }, 1000);

  // Render coupled physical telemetry bar + crisp 3D optical/thermal depth lines
  function renderPhysicsHud() {
    var cvs = document.querySelector('canvas');
    if (cvs) {
      var ctx = cvs.getContext('2d');
      if (ctx) {
        var w = cvs.width, h = cvs.height;
        var t = performance.now() * 0.002;
        ctx.save();

        // Honeycomb evaporative cooling intake vectors along both walls
        ctx.strokeStyle = 'rgba(114, 239, 221, 0.35)';
        ctx.lineWidth = 1.2;
        for (var i = 0; i < 6; i++) {
          var y = h * (0.30 + i * 0.07);
          var wave = Math.sin(t * 2 + i) * 12;
          ctx.beginPath();
          ctx.moveTo(8, y);
          ctx.lineTo(44 + wave, y + 6);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(w - 8, y);
          ctx.lineTo(w - 44 - wave, y + 6);
          ctx.stroke();
        }

        // Live coupled physics strip right above the UV shader bar
        var bx = w * 0.5 - 155, by = h * 0.72 - 18;
        ctx.fillStyle = 'rgba(2, 12, 22, 0.88)';
        ctx.strokeStyle = '#72efdd';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 18);
        ctx.strokeRect(bx, by, 310, 18);

        ctx.font = 'bold 9.5px monospace';
        ctx.fillStyle = '#72efdd';
        ctx.fillText(
          'FAB:' + sim.switchThroughputTbps + '/1.6Tb(' + sim.switchRamUsedGb + 'GB) | EVAP:' + sim.supplyAirC + 'C | RDS:' + sim.rdsKwPerSqm + 'kW/m2',
          bx + 6, by + 12
        );
        ctx.restore();
      }
    }
    requestAnimationFrame(renderPhysicsHud);
  }

  requestAnimationFrame(renderPhysicsHud);
})();

} catch(e) { console.error('v653_dc_physics_3d.js', e); }

// --- v655_hall_only_toggle.js ---
try {
// --- ASTRA v655 ONE-TAP VIEW: 3D HALL ONLY / GLOBE + HALL TOGGLE ---
(function () {
  if (window.__V655_HALL_TOGGLE__) return;
  window.__V655_HALL_TOGGLE__ = true;

  var hallOnly = false;
  window.__ASTRA_HALL_ONLY__ = false;

  function applyViewMode(btn) {
    window.__ASTRA_HALL_ONLY__ = hallOnly;
    if (btn) {
      btn.textContent = hallOnly ? 'VIEW: 3D HALL ONLY' : 'VIEW: GLOBE + HALL';
      btn.style.borderColor = hallOnly ? '#00f5d4' : '#ffbe0b';
      btn.style.color = hallOnly ? '#00f5d4' : '#ffbe0b';
    }

    // Automatically toggle GLOBE / HUD clutter if present
    var globeBtn = Array.from(document.querySelectorAll('button')).find(function (b) {
      var t = (b.textContent || '').toUpperCase();
      return t.indexOf('GLOBE:') === 0 && b.id !== 'v655-view-btn';
    });
    if (globeBtn) {
      var gTxt = (globeBtn.textContent || '').toUpperCase();
      if (hallOnly && gTxt.indexOf('OFF') === -1) {
        globeBtn.click();
      } else if (!hallOnly && gTxt.indexOf('OFF') !== -1) {
        globeBtn.click();
      }
    }

    // Ensure DC HALL is forced ON when entering 3D HALL ONLY mode
    if (hallOnly) {
      var dcOffBtn = Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').toUpperCase().indexOf('DC HALL: OFF') !== -1;
      });
      if (dcOffBtn) dcOffBtn.click();
    }
  }

  function injectToggleBtn() {
    if (document.getElementById('v655-view-btn')) return;
    var anchor = document.getElementById('v654-bt-btn') ||
      Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').toUpperCase().indexOf('DC HALL') !== -1;
      });
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v655-view-btn';
    btn.textContent = 'VIEW: GLOBE + HALL';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ffbe0b';
    btn.style.color = '#ffbe0b';

    btn.onclick = function () {
      hallOnly = !hallOnly;
      applyViewMode(btn);
    };

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectToggleBtn, 700);
  setTimeout(injectToggleBtn, 250);
})();

} catch(e) { console.error('v655_hall_only_toggle.js', e); }

// --- v656_omniquant_presets.js ---
try {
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

} catch(e) { console.error('v656_omniquant_presets.js', e); }

// --- v657_dual_dc_mesh.js ---
try {
// --- ASTRA v657 BIDIRECTIONAL DC-ALPHA (:8321) <-> DC-BETA (:8345) DWDM FABRIC ---
(function () {
  if (window.__V657_DUAL_DC__) return;
  window.__V657_DUAL_DC__ = true;

  var mesh = {
    betaOnline: false,
    rttMs: 1.21,
    syncCount: 0,
    mirrorHash: 'SYNCING',
    combinedGpus: 1024,
    combinedPb: 48.0,
    combinedTbps: 3.2,
    dualBoost: true
  };
  window.__ASTRA_DUAL_DC__ = mesh;

  function exchangeHeartbeat() {
    var payload = {
      from: 'DC-ALPHA',
      ts: Date.now(),
      ae: window.__ASTRA_V547__ || {},
      oq: window.__OMNIQUANT_BT__ || {}
    };
    fetch('http://localhost:8345/api/v657/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) {
        mesh.betaOnline = true;
        mesh.syncCount = d.sync_packets || (mesh.syncCount + 1);
        mesh.mirrorHash = d.mirrored_sha256 || mesh.mirrorHash;
        mesh.rttMs = d.dwdm_rtt_ms || 1.21;
      }
    }).catch(function () {
      mesh.betaOnline = false;
    });
  }

  function injectDualToggle() {
    if (document.getElementById('v657-dual-btn')) return;
    var anchor = document.getElementById('v655-view-btn') || document.getElementById('v654-bt-btn');
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v657-dual-btn';
    btn.textContent = 'DUAL-DC: ACTIVE (1024 H100)';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#00f5d4';
    btn.style.color = '#00f5d4';

    btn.onclick = function () {
      mesh.dualBoost = !mesh.dualBoost;
      btn.textContent = mesh.dualBoost ? 'DUAL-DC: ACTIVE (1024 H100)' : 'DUAL-DC: SINGLE (512 H100)';
      btn.style.borderColor = mesh.dualBoost ? '#00f5d4' : '#ff70a6';
      btn.style.color = mesh.dualBoost ? '#00f5d4' : '#ff70a6';
      if (window.__ASTRA_FLOW__) window.__ASTRA_FLOW__.pulseSpeed = mesh.dualBoost ? 4.4 : 1.8;
      exchangeHeartbeat();
    };

    anchor.insertAdjacentElement('afterend', btn);
  }

  function renderBidirectionalBridge() {
    var cvs = document.querySelector('canvas');
    if (cvs) {
      var ctx = cvs.getContext('2d');
      if (ctx) {
        var w = cvs.width, h = cvs.height;
        var t = performance.now() * 0.0025;
        ctx.save();

        // Bidirectional DWDM 3,000-Strand Cross-Site Bridge (Left DC-ALPHA <-> Right DC-BETA)
        if (mesh.dualBoost) {
          var yBridge = h * 0.72 - 58;
          ctx.strokeStyle = mesh.betaOnline ? 'rgba(0, 245, 212, 0.55)' : 'rgba(255, 190, 11, 0.45)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(14, yBridge);
          ctx.lineTo(w - 14, yBridge);
          ctx.stroke();

          // Opposing light packets streaming Alpha -> Beta and Beta -> Alpha
          var pEast = ((t * 0.55) % 1) * (w - 28) + 14;
          var pWest = (1 - ((t * 0.55) % 1)) * (w - 28) + 14;

          ctx.fillStyle = '#00f5d4';
          ctx.beginPath();
          ctx.arc(pEast, yBridge - 2, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffbe0b';
          ctx.beginPath();
          ctx.arc(pWest, yBridge + 2, 3.2, 0, Math.PI * 2);
          ctx.fill();

          // Mid-plane Dual-Datacenter Banner
          var bx = w * 0.5 - 155, by = yBridge - 20;
          ctx.fillStyle = 'rgba(2, 14, 24, 0.90)';
          ctx.strokeStyle = '#00f5d4';
          ctx.lineWidth = 1;
          ctx.fillRect(bx, by, 310, 18);
          ctx.strokeRect(bx, by, 310, 18);

          ctx.font = 'bold 9.5px monospace';
          ctx.fillStyle = '#00f5d4';
          var stTxt = mesh.betaOnline ? ('DC-BETA:8345 SYNC #' + mesh.syncCount + ' (' + mesh.rttMs + 'ms)') : 'DC-BETA:8345 LINKING...';
          ctx.fillText('DUAL-DC [1024 H100 | 48PB | 3.2Tb] // ' + stTxt, bx + 6, by + 12);
        }
        ctx.restore();
      }
    }
    requestAnimationFrame(renderBidirectionalBridge);
  }

  setInterval(exchangeHeartbeat, 2500);
  setInterval(injectDualToggle, 700);
  setTimeout(function () { injectDualToggle(); exchangeHeartbeat(); }, 300);
  requestAnimationFrame(renderBidirectionalBridge);
})();

} catch(e) { console.error('v657_dual_dc_mesh.js', e); }

// --- v659_dual_bt_dispatch.js ---
try {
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

} catch(e) { console.error('v659_dual_bt_dispatch.js', e); }

// --- v661_nextgen_dc.js ---
try {
// --- ASTRA v661 VOLUMETRIC THERMAL SHADERS + AE/HDC/PQC FUSION + CLEAN DOCK ---
(function () {
  if (window.__V661_NEXTGEN__) return;
  window.__V661_NEXTGEN__ = true;

  var fusion = {
    tokPerSec: 3186,
    hdcDensity: 0.5012,
    pqcSeal: '9f8e7d6c5b4a3210',
    aeRatio: '256:1',
    aeMse: 0.0014
  };
  window.__ASTRA_FUSION__ = fusion;

  function runFusionCycle() {
    fetch('http://localhost:8330/api/v661/fusion_pipeline?t=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok) {
          fusion.tokPerSec = d.dual_dc_tok_s || 3186;
          fusion.hdcDensity = d.hdc_density || 0.5012;
          fusion.pqcSeal = d.pqc_kem1024_seal || fusion.pqcSeal;
          fusion.aeRatio = d.ae_ratio || fusion.aeRatio;
          fusion.aeMse = d.ae_mse || fusion.aeMse;
          if (window.__ASTRA_V547__) {
            window.__ASTRA_V547__.backend = 'AE+HDC+PQC LIVE';
            window.__ASTRA_V547__.ratio = fusion.aeRatio;
            window.__ASTRA_V547__.mse = fusion.aeMse;
          }
        }
      })
      .catch(function () {});
  }

  // Cleanly append OMNIQUANT BT, OQ PRESET, and EXPORT DUAL .USDA onto the bottom dock
  function ensureDockControls() {
    var z16Btn = document.getElementById('v556-export-z16-btn');
    if (z16Btn && z16Btn.parentElement && !document.getElementById('v661-dual-usda-btn')) {
      var dualUsda = document.createElement('button');
      dualUsda.id = 'v661-dual-usda-btn';
      dualUsda.textContent = 'EXPORT DUAL .USDA';
      dualUsda.style.cssText = z16Btn.style.cssText || '';
      dualUsda.style.marginLeft = '4px';
      dualUsda.style.borderColor = '#ffbe0b';
      dualUsda.style.color = '#ffbe0b';
      dualUsda.onclick = function () {
        fetch('/reports/astra_dual_dc_twin.usda?t=' + Date.now())
          .then(function (r) { return r.text(); })
          .then(function (txt) {
            var a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
            a.download = 'astra_dual_dc_twin_v661.usda';
            a.click();
          });
      };
      z16Btn.insertAdjacentElement('afterend', dualUsda);

      var oqBtn = document.createElement('button');
      oqBtn.id = 'v661-oq-run-btn';
      oqBtn.textContent = 'OMNIQUANT 50/50';
      oqBtn.style.cssText = z16Btn.style.cssText || '';
      oqBtn.style.marginLeft = '4px';
      oqBtn.style.borderColor = '#00f5d4';
      oqBtn.style.color = '#00f5d4';
      oqBtn.onclick = function () {
        runFusionCycle();
        var hiddenBt = document.getElementById('v654-bt-btn');
        if (hiddenBt) hiddenBt.click();
      };
      dualUsda.insertAdjacentElement('afterend', oqBtn);
    }
  }

  // Volumetric Cold-Aisle Laminar Floor Glow + Hot-Aisle Thermal Exhaust Shaders
  function renderVolumetricDatacenter() {
    var cvs = document.querySelector('canvas');
    if (cvs) {
      var ctx = cvs.getContext('2d');
      if (ctx) {
        var w = cvs.width, h = cvs.height;
        var t = performance.now() * 0.0018;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 1. Chilled Cold-Aisle Volumetric Floor Reflection (19.2C Honeycomb Supply)
        var floorGlow = ctx.createRadialGradient(w * 0.5, h * 0.62, 12, w * 0.5, h * 0.62, w * 0.34);
        floorGlow.addColorStop(0, 'rgba(0, 245, 212, 0.14)');
        floorGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.06)');
        floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = floorGlow;
        ctx.fillRect(w * 0.16, h * 0.32, w * 0.68, h * 0.42);

        // 2. Rising Thermal Plumes from 16x H100 + MI350P Racks into Overhead Return Plenum
        for (var i = 0; i < 6; i++) {
          var rx = w * (0.24 + i * 0.104);
          var rise = ((t * 0.45 + i * 0.19) % 1);
          var py = h * (0.58 - rise * 0.24);
          var plume = ctx.createRadialGradient(rx, py, 0, rx, py, 22);
          plume.addColorStop(0, 'rgba(255, 112, 166, ' + (0.16 * (1 - rise)) + ')');
          plume.addColorStop(1, 'rgba(255, 112, 166, 0)');
          ctx.fillStyle = plume;
          ctx.beginPath();
          ctx.arc(rx, py, 22, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3. Discovered Tech Fusion Telemetry Strip (AE-16D + HDC-10KBIT + ML-KEM-1024)
        ctx.globalCompositeOperation = 'source-over';
        var bx = w * 0.5 - 155, by = h * 0.72 - 98;
        ctx.fillStyle = 'rgba(4, 10, 22, 0.90)';
        ctx.strokeStyle = '#ff70a6';
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, 310, 18);
        ctx.strokeRect(bx, by, 310, 18);

        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#ff70a6';
        ctx.fillText(
          'FUSION: AE(' + fusion.aeRatio + ') + HDC(' + fusion.hdcDensity + ') + KEM1024:' + fusion.pqcSeal.slice(0, 8) + ' | ' + fusion.tokPerSec + ' tok/s',
          bx + 5, by + 12
        );
        ctx.restore();
      }
    }
    requestAnimationFrame(renderVolumetricDatacenter);
  }

  setInterval(ensureDockControls, 700);
  setInterval(runFusionCycle, 4000);
  setTimeout(function () { ensureDockControls(); runFusionCycle(); }, 400);
  requestAnimationFrame(renderVolumetricDatacenter);
})();

} catch(e) { console.error('v661_nextgen_dc.js', e); }

// --- v662_clean_hall.js ---
try {
// --- ASTRA v662 ONE-TAP CLEAN HALL OVERLAY MINIMIZER ---
(function () {
  if (window.__V662_CLEAN_HALL__) return;
  window.__V662_CLEAN_HALL__ = true;

  var clean = false;
  window.__ASTRA_CLEAN_HALL__ = false;

  function injectCleanBtn() {
    if (document.getElementById('v662-clean-btn')) return;
    var anchor = document.getElementById('v661-oq-run-btn') || document.getElementById('v661-dual-usda-btn');
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v662-clean-btn';
    btn.textContent = 'CLEAN HALL: OFF';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ff70a6';
    btn.style.color = '#ff70a6';

    btn.onclick = function () {
      clean = !clean;
      window.__ASTRA_CLEAN_HALL__ = clean;
      btn.textContent = clean ? 'CLEAN HALL: ON' : 'CLEAN HALL: OFF';
      btn.style.borderColor = clean ? '#00f5d4' : '#ff70a6';
      btn.style.color = clean ? '#00f5d4' : '#ff70a6';
      var hud = document.getElementById('hud-zen-btn') || Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').indexOf('HUD ZEN:') === 0;
      });
      if (hud) hud.click();
    };
    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectCleanBtn, 700);
  setTimeout(injectCleanBtn, 300);
})();

} catch(e) { console.error('v662_clean_hall.js', e); }
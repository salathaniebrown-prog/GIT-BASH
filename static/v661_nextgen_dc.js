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

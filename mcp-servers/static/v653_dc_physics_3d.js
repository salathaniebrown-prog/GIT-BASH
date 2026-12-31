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

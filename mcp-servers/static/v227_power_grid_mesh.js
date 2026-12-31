(function(){
  if (window.ASTRA_V227_GRID) return;
  window.ASTRA_V227_GRID = true;

  var cvs = document.createElement("canvas");
  cvs.id = "astra-v227-powergrid";
  cvs.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:54;pointer-events:none;";
  document.body.appendChild(cvs);
  var ctx = cvs.getContext("2d");

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = window.innerWidth * dpr;
    cvs.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  var grid = {
    region: "PIEDMONT_TRIAD_GRID // NC",
    frequency_hz: 60.002,
    regional_load_mw: 1598.4,
    geomagnetic_kp: 3.67,
    grid_stress: "NOMINAL",
    node_voltage_v: 12.32,
    node_temp_c: 23.5
  };

  var layers = { GRID: true, ARCS: true, UNITREE: true, CORE: true };

  async function pollGrid() {
    var ctrl = new AbortController();
    var tid = setTimeout(function(){ ctrl.abort(); }, 3500);
    try {
      var res = await fetch("/api/power_grid", { signal: ctrl.signal });
      if (res.ok) {
        var d = await res.json();
        if (d && d.ok) grid = d;
      }
    } catch (e) {}
    clearTimeout(tid);
  }
  setInterval(pollGrid, 5000);
  pollGrid();

  // Re-hydrate legacy HUD matrix buttons so they actively control live layers
  document.addEventListener("click", function(e) {
    var btn = e.target;
    if (!btn || !btn.innerText) return;
    var label = btn.innerText.trim();
    if (label === "GRAV-GRID" || label === "GRID") {
      layers.GRID = !layers.GRID;
      btn.style.outline = layers.GRID ? "1px solid #00f5d4" : "none";
    } else if (label === "5-NODE" || label === "SWARM" || label === "CRYPTO RING") {
      layers.ARCS = !layers.ARCS;
      btn.style.outline = layers.ARCS ? "1px solid #fbbf24" : "none";
    } else if (label === "TWIN" || label === "G1" || label === "H1") {
      layers.UNITREE = !layers.UNITREE;
      var c225 = document.getElementById("astra-v225-photoreal");
      if (c225) c225.style.opacity = layers.UNITREE ? "1" : "0.18";
    }
  }, true);

  var subs = Array.of(
    { rx: 0.24, ry: 0.72, name: "SUB-01 // GREENSBORO-HV" },
    { rx: 0.50, ry: 0.76, name: "SUB-02 // ASTRA-CORE-BUS" },
    { rx: 0.76, ry: 0.72, name: "SUB-03 // PIEDMONT-TIE" },
    { rx: 0.36, ry: 0.64, name: "SUB-04 // SOLAR-INVERTER" },
    { rx: 0.64, ry: 0.64, name: "SUB-05 // KEV-SHIELD-RELAY" }
  );

  function frame(now) {
    requestAnimationFrame(frame);
    var t = now * 0.001;
    var w = window.innerWidth;
    var h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    var stress = grid.geomagnetic_kp >= 5.0;
    var baseCol = stress ? "255, 42, 109" : "0, 245, 212";

    // 1. Perspective Volumetric Power Grid Floor with Live Frequency Wave
    if (layers.GRID) {
      var horizonY = h * 0.56;
      var floorY = h * 0.84;
      ctx.strokeStyle = "rgba(" + baseCol + ", 0.22)";
      ctx.lineWidth = 1;

      for (var gx = -6; gx <= 6; gx++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + gx * (w * 0.035), horizonY);
        ctx.lineTo(w * 0.5 + gx * (w * 0.13), floorY);
        ctx.stroke();
      }

      var freqSpeed = (grid.frequency_hz - 59.8) * 14.0;
      for (var gz = 1; gz <= 7; gz++) {
        var p = ((gz / 7) + (t * 0.12 * Math.max(0.5, freqSpeed))) % 1;
        var y = horizonY + Math.pow(p, 1.65) * (floorY - horizonY);
        var wave = Math.sin(t * 4.0 + gz) * (2.5 + grid.geomagnetic_kp * 0.6);
        ctx.strokeStyle = "rgba(" + baseCol + ", " + (0.12 + p * 0.32).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(w * 0.12, y + wave);
        ctx.quadraticCurveTo(w * 0.5, y - wave, w * 0.88, y + wave);
        ctx.stroke();
      }
    }

    // 2. High-Voltage Substation Nodes & Traveling Power Surge Pulses
    if (layers.ARCS) {
      for (var i = 0; i < subs.length; i++) {
        var a = subs.at(i);
        var b = subs.at((i + 1) % subs.length);
        var ax = w * a.rx, ay = h * a.ry;
        var bx = w * b.rx, by = h * b.ry;

        ctx.strokeStyle = "rgba(251, 191, 36, 0.38)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + bx) * 0.5, Math.min(ay, by) - 24, bx, by);
        ctx.stroke();

        // Traveling MW surge packet
        var u = ((t * 0.55 + i * 0.2) % 1);
        var px = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * ((ax + bx) * 0.5) + u * u * bx;
        var py = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * (Math.min(ay, by) - 24) + u * u * by;
        ctx.fillStyle = stress ? "#ff2a6d" : "#fbbf24";
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Substation Pylon Diamond
        ctx.strokeStyle = "#00f5d4";
        ctx.fillStyle = "rgba(6, 24, 44, 0.85)";
        ctx.beginPath();
        ctx.moveTo(ax, ay - 6);
        ctx.lineTo(ax + 6, ay);
        ctx.lineTo(ax, ay + 6);
        ctx.lineTo(ax - 6, ay);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.font = "600 8px monospace";
        ctx.fillStyle = "#7dd3fc";
        ctx.fillText(a.name, ax - 36, ay + 15);
      }
    }

    // 3. Live Power Grid Telemetry Pill (Top-Center/Left under status)
    ctx.fillStyle = "rgba(5, 16, 30, 0.82)";
    ctx.strokeStyle = stress ? "#ff2a6d" : "rgba(0, 245, 212, 0.55)";
    ctx.lineWidth = 1;
    var bx0 = w * 0.27, by0 = 42, bw = Math.min(w * 0.46, 260), bh = 28;
    ctx.fillRect(bx0, by0, bw, bh);
    ctx.strokeRect(bx0, by0, bw, bh);

    ctx.font = "600 9px monospace";
    ctx.fillStyle = "#00f5d4";
    ctx.fillText("GRID: " + grid.frequency_hz.toFixed(3) + "Hz | " + grid.regional_load_mw + "MW", bx0 + 8, by0 + 11);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("KP:" + grid.geomagnetic_kp + " | BUS:" + grid.node_voltage_v + "V | " + grid.grid_stress, bx0 + 8, by0 + 22);
  }
  requestAnimationFrame(frame);
})();

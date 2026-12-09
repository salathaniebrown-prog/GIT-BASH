(function(){
  if (window.ASTRA_V225_ENGINE) return;
  window.ASTRA_V225_ENGINE = true;

  var cvs = document.createElement("canvas");
  cvs.id = "astra-v225-photoreal";
  cvs.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:55;pointer-events:none;filter:drop-shadow(0 0 8px rgba(0,245,212,0.55));";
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

  // 18-node golden icosahedral vertices
  var ico = Array.of();
  for (var i = 0; i < 18; i++) {
    var phi = Math.acos(-1 + (2 * i) / 18);
    var th = Math.sqrt(18 * Math.PI) * phi;
    ico.push({ x: Math.cos(th) * Math.sin(phi), y: Math.sin(th) * Math.sin(phi), z: Math.cos(phi) });
  }

  // 4D Tesseract vertices
  var tess = Array.of();
  for (var v = 0; v < 16; v++) {
    tess.push({
      x: (v & 1) ? 1 : -1,
      y: (v & 2) ? 1 : -1,
      z: (v & 4) ? 1 : -1,
      w: (v & 8) ? 1 : -1
    });
  }

  function drawAxes(x, y, s, ang) {
    var cols = Array.of("#ff2a6d", "#00e676", "#38bdf8");
    for (var a = 0; a < 3; a++) {
      var th = ang + a * 2.094;
      ctx.strokeStyle = cols.at(a);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(th) * s, y + Math.sin(th) * s * 0.65);
      ctx.stroke();
    }
  }

  function drawUnitree(cx, cy, h, t) {
    var bob = Math.sin(t * 2.4) * 4;
    var y0 = cy + h * 0.45 + bob;
    var hipY = y0 - h * 0.36;
    var shY = hipY - h * 0.34;
    var headY = shY - h * 0.14;

    // Ground holographic ring
    ctx.strokeStyle = "rgba(0, 245, 212, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, y0 + 6, h * 0.28, h * 0.06, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing exoskeleton gradient
    var grad = ctx.createLinearGradient(cx, headY, cx, y0);
    grad.addColorStop(0, "rgba(0, 245, 212, 0.95)");
    grad.addColorStop(0.5, "rgba(56, 189, 248, 0.85)");
    grad.addColorStop(1, "rgba(251, 191, 36, 0.85)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2;

    // Legs (Hip -> Knee -> Ankle)
    var stride = Math.sin(t * 2.0) * 6;
    var lKneeX = cx - h * 0.08, lKneeY = (hipY + y0) * 0.5 + stride * 0.3;
    var rKneeX = cx + h * 0.08, rKneeY = (hipY + y0) * 0.5 - stride * 0.3;
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.07, hipY); ctx.lineTo(lKneeX, lKneeY); ctx.lineTo(cx - h * 0.09, y0);
    ctx.moveTo(cx + h * 0.07, hipY); ctx.lineTo(rKneeX, rKneeY); ctx.lineTo(cx + h * 0.09, y0);
    ctx.stroke();

    // Armored Torso Polygon
    ctx.fillStyle = "rgba(6, 24, 44, 0.55)";
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.13, shY);
    ctx.lineTo(cx + h * 0.13, shY);
    ctx.lineTo(cx + h * 0.08, hipY);
    ctx.lineTo(cx - h * 0.08, hipY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pulsing Chest Reactor Core
    var pulse = 6 + Math.sin(t * 5.0) * 2.5;
    ctx.fillStyle = "rgba(0, 245, 212, 0.9)";
    ctx.beginPath();
    ctx.arc(cx, shY + h * 0.12, pulse, 0, Math.PI * 2);
    ctx.fill();

    // Head Dome + 360 Sweeping LiDAR Fan
    ctx.beginPath();
    ctx.arc(cx, headY, h * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    var scanW = h * (0.28 + 0.1 * Math.sin(t * 3.2));
    var scanGrad = ctx.createLinearGradient(cx - scanW, headY, cx + scanW, headY);
    scanGrad.addColorStop(0, "rgba(0,245,212,0)");
    scanGrad.addColorStop(0.5, "rgba(0,245,212,0.32)");
    scanGrad.addColorStop(1, "rgba(0,245,212,0)");
    ctx.fillStyle = scanGrad;
    ctx.beginPath();
    ctx.moveTo(cx, headY - 4);
    ctx.lineTo(cx - scanW, headY - 22);
    ctx.lineTo(cx + scanW, headY - 22);
    ctx.closePath();
    ctx.fill();

    // Left Stabilizer Arm
    ctx.strokeStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.13, shY + 4);
    ctx.lineTo(cx - h * 0.19, shY + h * 0.17);
    ctx.lineTo(cx - h * 0.17, shY + h * 0.31);
    ctx.stroke();

    // Right OpenVLA 7-DoF Manipulator Arm (Gold/Cyan)
    var elbX = cx + h * 0.21, elbY = shY + h * 0.13 + Math.sin(t * 1.8) * 6;
    var tcpX = cx + h * 0.31 + Math.cos(t * 1.5) * 8, tcpY = shY + h * 0.04 + Math.sin(t * 2.1) * 10;
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.13, shY + 4);
    ctx.lineTo(elbX, elbY);
    ctx.lineTo(tcpX, tcpY);
    ctx.stroke();

    // RViz2 TCP [GRASP] Gizmo & Label
    drawAxes(tcpX, tcpY, 18, t * 1.4);
    ctx.font = "600 9px monospace";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("TCP [GRASP]", tcpX + 10, tcpY - 8);
    ctx.fillStyle = "#00f5d4";
    ctx.fillText("UNITREE H1 // OPENVLA 7-DOF", cx - 68, headY - 26);
  }

  function drawGoldenCore(cx, cy, r, t) {
    var proj = Array.of();
    for (var i = 0; i < ico.length; i++) {
      var p = ico.at(i);
      var x1 = p.x * Math.cos(t * 0.6) - p.z * Math.sin(t * 0.6);
      var z1 = p.x * Math.sin(t * 0.6) + p.z * Math.cos(t * 0.6);
      var y1 = p.y * Math.cos(0.4) - z1 * Math.sin(0.4);
      proj.push({ x: cx + x1 * r, y: cy + y1 * r * 0.72 });
    }
    ctx.strokeStyle = "rgba(251, 191, 36, 0.42)";
    ctx.lineWidth = 1.1;
    for (var a = 0; a < proj.length; a++) {
      for (var b = a + 1; b < proj.length; b++) {
        var dx = proj.at(a).x - proj.at(b).x;
        var dy = proj.at(a).y - proj.at(b).y;
        if (dx * dx + dy * dy < (r * 0.95) * (r * 0.95)) {
          ctx.beginPath();
          ctx.moveTo(proj.at(a).x, proj.at(a).y);
          ctx.lineTo(proj.at(b).x, proj.at(b).y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(proj.at(a).x, proj.at(a).y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw4DTesseract(cx, cy, r, t) {
    var pts = Array.of();
    for (var i = 0; i < tess.length; i++) {
      var p = tess.at(i);
      var xw = p.x * Math.cos(t) - p.w * Math.sin(t);
      var ww = p.x * Math.sin(t) + p.w * Math.cos(t);
      var yz = p.y * Math.cos(t * 0.7) - p.z * Math.sin(t * 0.7);
      var zz = p.y * Math.sin(t * 0.7) + p.z * Math.cos(t * 0.7);
      var k = 2.2 / (3.2 - ww);
      pts.push({ x: cx + xw * k * r, y: cy + yz * k * r });
    }
    ctx.strokeStyle = "rgba(0, 245, 212, 0.55)";
    ctx.lineWidth = 1.1;
    for (var i = 0; i < 16; i++) {
      for (var bit = 0; bit < 4; bit++) {
        var j = i ^ (1 << bit);
        if (i < j) {
          ctx.beginPath();
          ctx.moveTo(pts.at(i).x, pts.at(i).y);
          ctx.lineTo(pts.at(j).x, pts.at(j).y);
          ctx.stroke();
        }
      }
    }
  }

  function drawKepler(cx, cy, r, t) {
    var g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, "rgba(125, 211, 252, 0.95)");
    g.addColorStop(0.55, "rgba(14, 165, 233, 0.65)");
    g.addColorStop(1, "rgba(2, 132, 199, 0.05)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.85, r * 0.42, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "600 9px monospace";
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText("KEPLER-452B [1402LY]", cx - 42, cy + r + 14);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var t = now * 0.001;
    var w = window.innerWidth;
    var h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // 1. Golden 18-Node Icosahedral Core above center
    drawGoldenCore(w * 0.5, h * 0.34, Math.min(w, h) * 0.14, t);

    // 2. Giant Holographic Unitree H1/G1 + OpenVLA 7-DoF Arm center-stage
    drawUnitree(w * 0.5, h * 0.52, Math.min(w * 0.72, h * 0.44), t);

    // 3. 4D Tesseract Core top-right
    draw4DTesseract(w * 0.86, h * 0.31, 22, t);

    // 4. Kepler-452b lower-left horizon
    drawKepler(w * 0.18, h * 0.66, 20, t);

    // 5. Twin Astra Interceptor Jets streaking across upper arc
    for (var j = 0; j < 2; j++) {
      var p = ((t * 0.22 + j * 0.5) % 1);
      var jx = w * (0.15 + p * 0.72);
      var jy = h * (0.28 - Math.sin(p * Math.PI) * 0.08 + j * 0.03);
      ctx.strokeStyle = j === 0 ? "rgba(0, 245, 212, 0.75)" : "rgba(251, 191, 36, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(jx - 28, jy + 6);
      ctx.lineTo(jx, jy);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(jx, jy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  requestAnimationFrame(frame);
})();

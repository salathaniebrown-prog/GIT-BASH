(function(){
  if (window.ASTRA_V229_TITANIUM) return;
  window.ASTRA_V229_TITANIUM = true;

  var cvs = document.createElement("canvas");
  cvs.id = "astra-v229-titanium";
  cvs.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:58;pointer-events:none;filter:drop-shadow(0 0 12px rgba(56,189,248,0.65));";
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

  function drawShadedPlanet(cx, cy, r, t) {
    ctx.save();
    // 1. Outer Atmospheric Fresnel Rim
    var halo = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.48);
    halo.addColorStop(0, "rgba(56, 189, 248, 0.45)");
    halo.addColorStop(0.55, "rgba(0, 245, 212, 0.16)");
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // 2. Clipped Sphere with Specular Terminator & Animated Cloud Bands
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    var sphereGrad = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.35, r * 0.08, cx + r * 0.2, cy + r * 0.2, r * 1.15);
    sphereGrad.addColorStop(0, "#e0f2fe");
    sphereGrad.addColorStop(0.28, "#0284c7");
    sphereGrad.addColorStop(0.68, "#082f49");
    sphereGrad.addColorStop(1, "#020617");
    ctx.fillStyle = sphereGrad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Subsurface Cyan/Gold Atmospheric Bands
    for (var b = -3; b <= 3; b++) {
      var by = cy + b * (r * 0.24) + Math.sin(t * 0.8 + b) * 1.5;
      ctx.strokeStyle = b % 2 === 0 ? "rgba(0, 245, 212, 0.28)" : "rgba(251, 191, 36, 0.22)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, by, r * 0.96, r * 0.11, -0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Dual Specular Orbital Rings
    ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.95, r * 0.42, -0.26, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(0, 245, 212, 0.45)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 2.25, r * 0.50, -0.26, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawTitaniumArmor(cx, cy, h, t) {
    var bob = Math.sin(t * 2.4) * 4;
    var y0 = cy + h * 0.45 + bob;
    var hipY = y0 - h * 0.36;
    var shY = hipY - h * 0.34;
    var headY = shY - h * 0.14;

    // Brushed Titanium Chestplate Overlay with Specular Highlight
    var armorGrad = ctx.createLinearGradient(cx - h * 0.14, shY, cx + h * 0.14, hipY);
    armorGrad.addColorStop(0, "rgba(186, 230, 253, 0.36)");
    armorGrad.addColorStop(0.45, "rgba(14, 165, 233, 0.22)");
    armorGrad.addColorStop(1, "rgba(251, 191, 36, 0.28)");

    ctx.fillStyle = armorGrad;
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.135, shY);
    ctx.lineTo(cx + h * 0.135, shY);
    ctx.lineTo(cx + h * 0.085, hipY);
    ctx.lineTo(cx - h * 0.085, hipY);
    ctx.closePath();
    ctx.fill();

    // Glowing Visor Slit & Shoulder Pauldrons
    ctx.fillStyle = "rgba(0, 245, 212, 0.95)";
    ctx.fillRect(cx - h * 0.042, headY - 2, h * 0.084, 3.5);

    ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx - h * 0.13, shY + 3, 7, Math.PI * 0.8, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + h * 0.13, shY + 3, 7, Math.PI * 1.1, Math.PI * 2.2);
    ctx.stroke();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var t = now * 0.001;
    var w = window.innerWidth;
    var h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Shaded Kepler-452b + Twin Specular Rings
    drawShadedPlanet(w * 0.18, h * 0.66, 22, t);

    // Titanium Armor & Visor Layer over Unitree H1
    drawTitaniumArmor(w * 0.5, h * 0.52, Math.min(w * 0.72, h * 0.44), t);
  }
  requestAnimationFrame(frame);
})();

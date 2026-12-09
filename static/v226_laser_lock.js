(function(){
  if (window.ASTRA_V226_FX) return;
  window.ASTRA_V226_FX = true;

  var cvs = document.createElement("canvas");
  cvs.id = "astra-v226-fx";
  cvs.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:56;pointer-events:none;filter:drop-shadow(0 0 10px rgba(251,191,36,0.75));";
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

  var beamTimer = 0;
  var activeProfile = "H1";
  var targetIdx = 0;
  var targets = Array.of(
    { rx: 0.62, ry: 0.56, label: "MSP-1001 [P1]" },
    { rx: 0.42, ry: 0.57, label: "CARBON [GSO]" },
    { rx: 0.58, ry: 0.62, label: "HYDRO [TYO]" },
    { rx: 0.18, ry: 0.66, label: "KEPLER-452B" }
  );

  document.addEventListener("click", function(e) {
    var txt = (e.target && e.target.innerText || "").trim();
    if (txt === "G1" || txt === "H1") {
      activeProfile = txt;
      beamTimer = 4.0;
    } else if (txt === "RUN" || txt === "TWIST" || txt === "RUN PATH" || txt === "SEAL") {
      beamTimer = 5.0;
      targetIdx = (targetIdx + 1) % targets.length;
    }
  }, true);

  function frame(now) {
    requestAnimationFrame(frame);
    var t = now * 0.001;
    var w = window.innerWidth;
    var h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Sync TCP endpoint matching v225 Unitree right arm
    var uh = Math.min(w * 0.72, h * 0.44);
    var cx = w * 0.5;
    var cy = h * 0.52;
    var bob = Math.sin(t * 2.4) * 4;
    var shY = (cy + uh * 0.45 + bob) - uh * 0.70;
    var tcpX = cx + uh * 0.31 + Math.cos(t * 1.5) * 8;
    var tcpY = shY + uh * 0.04 + Math.sin(t * 2.1) * 10;

    // Auto-pulse laser lock periodically or when triggered by user buttons
    if (beamTimer > 0) beamTimer -= 0.016;
    var autoPulse = Math.sin(t * 0.65) > 0.35;
    if (beamTimer > 0 || autoPulse) {
      var tgt = targets.at(targetIdx);
      var tx = w * tgt.rx;
      var ty = h * tgt.ry;

      var grad = ctx.createLinearGradient(tcpX, tcpY, tx, ty);
      grad.addColorStop(0, "rgba(251, 191, 36, 0.95)");
      grad.addColorStop(0.5, "rgba(0, 245, 212, 0.85)");
      grad.addColorStop(1, "rgba(255, 42, 109, 0.9)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = beamTimer > 0 ? 2.4 : 1.4;
      ctx.setLineDash(Array.of(6, 4));
      ctx.lineDashOffset = -t * 45;
      ctx.beginPath();
      ctx.moveTo(tcpX, tcpY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash(Array.of());

      // Target Lock Reticle Ring
      var r = 12 + Math.sin(t * 6.0) * 3;
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = "600 9px monospace";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("LOCK // " + tgt.label + " [" + activeProfile + "]", tx + 15, ty + 3);
    }
  }
  requestAnimationFrame(frame);
})();

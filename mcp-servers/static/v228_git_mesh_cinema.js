(function(){
  if (window.ASTRA_V228_CINEMA) return;
  window.ASTRA_V228_CINEMA = true;

  var cvs = document.createElement("canvas");
  cvs.id = "astra-v228-cinema";
  cvs.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:57;pointer-events:none;mix-blend-mode:screen;";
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

  var gitData = { repo: "GIT-BASH (LOCAL)", branch: "main", nodes: Array.of() };

  async function syncGitMesh() {
    var ctrl = new AbortController();
    var tid = setTimeout(function(){ ctrl.abort(); }, 3500);
    try {
      var r = await fetch("/api/git_mesh", { signal: ctrl.signal });
      if (r.ok) {
        var d = await r.json();
        if (d && d.ok) gitData = d;
      }
    } catch (e) {}
    clearTimeout(tid);
  }
  setInterval(syncGitMesh, 8000);
  syncGitMesh();

  function frame(now) {
    requestAnimationFrame(frame);
    var t = now * 0.001;
    var w = window.innerWidth;
    var h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    var cx = w * 0.5;
    var cy = h * 0.48;

    // 1. Cinematic Volumetric God-Rays & Atmospheric Corona
    var rays = 7;
    for (var r = 0; r < rays; r++) {
      var ang = -Math.PI * 0.5 + Math.sin(t * 0.25 + r * 0.9) * 0.55;
      var len = h * 0.52;
      var rg = ctx.createLinearGradient(cx, cy - 40, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      rg.addColorStop(0, "rgba(0, 245, 212, 0.09)");
      rg.addColorStop(0.5, "rgba(56, 189, 248, 0.04)");
      rg.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 40);
      ctx.lineTo(cx + Math.cos(ang - 0.06) * len, cy + Math.sin(ang - 0.06) * len);
      ctx.lineTo(cx + Math.cos(ang + 0.06) * len, cy + Math.sin(ang + 0.06) * len);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Local Git Repository 3D Orbital Constellation Mesh
    var nodes = gitData.nodes;
    var count = Math.min(nodes.length, 10);
    var pts = Array.of();
    for (var i = 0; i < count; i++) {
      var orbitA = (i / Math.max(1, count)) * Math.PI * 2 + t * 0.16;
      var rx = w * (0.26 + (i % 3) * 0.055);
      var ry = h * (0.14 + (i % 2) * 0.035);
      var nx = cx + Math.cos(orbitA) * rx;
      var ny = cy + Math.sin(orbitA) * ry + 18;
      var depth = 0.65 + 0.35 * Math.sin(orbitA);
      pts.push({ x: nx, y: ny, d: depth, item: nodes.at(i) });
    }

    // Connect Git Commit DAG Edges
    for (var j = 0; j < pts.length; j++) {
      var p1 = pts.at(j);
      if (j + 1 < pts.length) {
        var p2 = pts.at(j + 1);
        ctx.strokeStyle = "rgba(56, 189, 248, " + (0.28 * p1.d).toFixed(2) + ")";
        ctx.lineWidth = 1.2 * p1.d;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      // Glowing Commit Node Sphere + Specular Highlight
      var rad = 4.2 * p1.d;
      var ng = ctx.createRadialGradient(p1.x - 1, p1.y - 1, 0.5, p1.x, p1.y, rad * 2.2);
      ng.addColorStop(0, "#ffffff");
      ng.addColorStop(0.35, j === 0 ? "#fbbf24" : "#00f5d4");
      ng.addColorStop(1, "rgba(0, 245, 212, 0)");
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, rad * 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (p1.d > 0.72) {
        ctx.font = "600 8px monospace";
        ctx.fillStyle = j === 0 ? "#fbbf24" : "#bae6fd";
        ctx.fillText(p1.item.hash + " // " + p1.item.msg, p1.x + 8, p1.y + 3);
      }
    }
  }
  requestAnimationFrame(frame);
})();

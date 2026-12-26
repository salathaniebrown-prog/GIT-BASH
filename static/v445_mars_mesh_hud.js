(function() {
  const old = document.getElementById("astra-mars-mesh");
  if (old) old.remove();
  const box = document.createElement("div");
  box.id = "astra-mars-mesh";
  box.style.cssText = "position:fixed;top:185px;right:10px;z-index:9999;background:rgba(14,7,8,0.95);border:1px solid #ff6b35;border-radius:4px;padding:6px;width:320px;font:10px monospace;color:#ffe5dc;";
  box.innerHTML = "<div style='display:flex;justify-content:space-between;margin-bottom:4px'><b style='color:#ff6b35'>MARS ORBITAL MESH // CCSDS (:8380)</b><span id='mars-fec'>LDPC+RS</span></div>" +
    "<canvas id='mars-3d' width='308' height='140' style='background:#090405;border:1px solid #4a1c14;display:block'></canvas>" +
    "<div id='mars-route' style='margin-top:4px;color:#ffb088;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>MESH: SYNCING...</div>" +
    "<div id='mars-audit' style='margin-top:2px;color:#7ef9ff;font-size:9px'>STATIC GUARD: CPPCHECK + INFER READY</div>";
  document.body.appendChild(box);

  const cvs = document.getElementById("mars-3d");
  const ctx = cvs.getContext("2d");

  async function tickMars() {
    try {
      const d = await (await fetch("http://localhost:8380/api/mars/mesh")).json();
      document.getElementById("mars-fec").textContent = "CRC:" + d.ccsds_frame.crc32;
      document.getElementById("mars-route").textContent = "HOP-PATH[" + d.active_mesh_route.length + "/6]: " + d.active_mesh_route.join("->");
      if (!ctx) return;
      ctx.clearRect(0, 0, 308, 140);
      // Draw 3D Mars Sphere Wireframe
      ctx.strokeStyle = "#8c2d19";
      ctx.beginPath(); ctx.arc(154, 70, 28, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(154, 70, 28, 10, 0, 0, Math.PI * 2); ctx.stroke();
      // Bounded render loop (upper bound = 6 nodes)
      const pts = Array.of();
      const count = Math.min(d.mars_nodes.length, 6);
      for (let i = 0; i < count; i++) {
        const n = d.mars_nodes[i];
        const sx = 154 + n.pos_3d[0] * 55;
        const sy = 70 + n.pos_3d[2] * 24 + n.pos_3d[1] * 28;
        pts.push({ x: sx, y: sy, ok: n.link_ok, id: n.id });
        ctx.fillStyle = n.link_ok ? "#39ff14" : "#ff3b6b";
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
        ctx.fillStyle = "#ffd6c9";
        ctx.fillText(n.id.split("-")[0] + " " + n.snr_db + "dB", sx + 5, sy + 3);
      }
      ctx.strokeStyle = "#ff8c42";
      for (let j = 0; j < pts.length - 1; j++) {
        if (pts[j].ok && pts[j + 1].ok) {
          ctx.beginPath(); ctx.moveTo(pts[j].x, pts[j].y); ctx.lineTo(pts[j + 1].x, pts[j + 1].y); ctx.stroke();
        }
      }
    } catch (e) {}
  }

  async function checkStaticGuard() {
    try {
      const a = await (await fetch("http://localhost:8380/api/mars/audit")).json();
      document.getElementById("mars-audit").textContent =
        "GUARD: cppcheck=" + (a.cppcheck_installed ? "ON" : "N/A") +
        " infer=" + (a.meta_infer_installed ? "ON" : "N/A") + " | " + a.findings[0];
    } catch (e) {}
  }

  tickMars();
  checkStaticGuard();
  setInterval(tickMars, 1500);
  setInterval(checkStaticGuard, 15000);
})();

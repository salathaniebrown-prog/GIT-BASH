(function() {
  const old = document.getElementById("astra-doom-ubo");
  if (old) old.remove();
  const wrap = document.createElement("div");
  wrap.id = "astra-doom-ubo";
  wrap.style.cssText = "position:fixed;top:10px;right:10px;z-index:9999;background:rgba(6,10,18,0.95);border:1px solid #00f0ff;border-radius:4px;padding:6px;width:320px;font:10px monospace;color:#d8f8ff;";
  wrap.innerHTML = "<div style='display:flex;justify-content:space-between;margin-bottom:4px'><b style='color:#00f0ff'>DOOM-BSP // 4D UBO + NDVI (:8375)</b><span id='ubo-w'>W:0.00</span></div>" +
    "<canvas id='ubo-gl' width='308' height='150' style='background:#03050a;border:1px solid #16324f;display:block'></canvas>" +
    "<div id='ubo-q' style='margin-top:4px;color:#7ef9ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>QUEUE: INIT</div>";
  document.body.appendChild(wrap);

  const cvs = document.getElementById("ubo-gl");
  const ctx = cvs.getContext("2d");

  async function renderTick() {
    try {
      const d = await (await fetch("http://localhost:8375/api/engine/frame")).json();
      document.getElementById("ubo-w").textContent = "W:" + d.w_4d_slice + " | MARS:" + (d.mars_hops || 0);
      document.getElementById("ubo-q").textContent = "RHI[" + d.cmd_queue.length + "]: " + d.cmd_queue[0].op + " | HEAD:" + d.baseline_head;
      if (!ctx) return;
      ctx.clearRect(0, 0, 308, 150);
      ctx.strokeStyle = "#123854";
      for (let x = 0; x < 308; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(154, 70); ctx.stroke(); }
      d.entities.forEach(function(e) {
        const m = e.ubo_model_col16;
        const sx = 154 + m[12] * 18;
        const sy = 68 + m[14] * 7 + m[13] * 11;
        ctx.fillStyle = e.online ? "#39ff14" : "#ff3b6b";
        ctx.fillRect(sx - 4, sy - 4, 8, 8);
        ctx.fillStyle = "#9be7ff";
        ctx.fillText(e.id.replace("SAT-NODE-", ":") + " #" + e.ledger_hash.slice(0, 4), sx + 6, sy + 3);
      });
      // :8385 Multispectral NDVI 4-Band Bar (Bottom Strip)
      const ndvi = Array.from(d.astro_ndvi_head || Array.of(0.25, 0.18, 0.10, 0.02));
      ctx.fillStyle = "#0a1626";
      ctx.fillRect(4, 132, 300, 14);
      ndvi.forEach(function(v, idx) {
        const w = Math.max(8, Math.min(68, Math.round((v + 0.5) * 65)));
        ctx.fillStyle = v > 0.15 ? "#39ff14" : (v > 0 ? "#00f0ff" : "#ff6b35");
        ctx.fillRect(8 + idx * 74, 135, w, 8);
      });
    } catch (err) {}
  }
  renderTick();
  setInterval(renderTick, 1400);
})();

(function(){
  const box = document.createElement("div");
  box.id = "cellular-ai-hud";
  box.style.cssText = "position:fixed;top:304px;left:10px;z-index:99997;background:rgba(0,0,0,0.92);border:1px solid #ffaa00;border-radius:6px;padding:6px 9px;font-family:monospace;font-size:9.5px;color:#ffdd66;box-shadow:0 0 12px rgba(255,170,0,0.3);width:235px;";
  box.innerHTML = "<b>[CELLULAR AI // 60s PREDICT]</b><div id=\"cell-ai-out\" style=\"margin-top:3px;color:#e6ffff;line-height:1.4;\">CALIBRATING RF MODEL...</div>";
  document.body.appendChild(box);

  const out = document.getElementById("cell-ai-out");
  async function pollCell(){
    try {
      const r = await fetch("http://localhost:8323/cellular-ai");
      const d = await r.json();
      const col = d.stability_pct >= 78 ? "#00ff88" : (d.stability_pct >= 55 ? "#ffdd66" : "#ff4466");
      box.style.borderColor = col;
      out.innerHTML = `LINK: <b>${d.link}</b> (${d.rssi_dbm} dBm)<br>STABILITY: <b style="color:${col};">${d.stability_pct}%</b> | RX: ${d.rx_mb} MB<br>60s FORECAST: <b style="color:${col};">${d.horizon_60s}</b><br>VAULT SHIELD: <b>${d.pre_sealed ? "AUTO-SEALED ✓" : (d.cooldown_s > 0 ? "ARMED (" + d.cooldown_s + "s)" : "STANDBY")}</b>`;
    } catch(e) {}
  }
  pollCell();
  setInterval(pollCell, 4500);
})();
(function(){
  const box = document.createElement("div");
  box.id = "hotspot-mesh-hud";
  box.style.cssText = "position:fixed;top:248px;left:10px;z-index:99997;background:rgba(0,0,0,0.92);border:1px solid #00e5ff;border-radius:6px;padding:6px 9px;font-family:monospace;font-size:9.5px;color:#00e5ff;box-shadow:0 0 12px rgba(0,229,255,0.3);width:235px;";
  box.innerHTML = "<b>[HOTSPOT MESH // UDP 8329]</b><div id=\"hs-info\" style=\"margin-top:3px;color:#aaddff;\">SCANNING LAN IP...</div>";
  document.body.appendChild(box);

  const info = document.getElementById("hs-info");
  async function pollHS(){
    try {
      const r = await fetch("http://localhost:8323/hotspot");
      const d = await r.json();
      const list = Object.values(d.hotspot_peers || {});
      const master = list.find(p => p.node === "MASTER_HOTSPOT") || list[0];
      const ip = master ? master.ip : "127.0.0.1";
      info.innerHTML = `LAN LINK: <b style="color:#00ff88;">http://${ip}:8321</b><br>ACTIVE NODES: ${list.length} | AUTO-HEAL: ON`;
    } catch(e) {}
  }
  pollHS();
  setInterval(pollHS, 5000);
})();
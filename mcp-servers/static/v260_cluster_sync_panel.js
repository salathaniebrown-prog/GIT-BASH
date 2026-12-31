(function(){
  const box = document.createElement("div");
  box.id = "cluster-sync-panel";
  box.style.cssText = "position:fixed;top:108px;left:10px;z-index:99998;background:rgba(0,0,0,0.92);border:1px solid #00ff88;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:10px;color:#00ff88;box-shadow:0 0 12px rgba(0,255,136,0.25);width:235px;";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;">
      <b>[CLUSTER MESH // 30 NODES]</b>
      <button id="cl-sync-btn" style="background:#002b18;color:#00ff88;border:1px solid #00ff88;border-radius:3px;padding:1px 6px;font-family:monospace;font-size:9px;cursor:pointer;">SYNC</button>
    </div>
    <div id="cl-stats" style="margin-top:4px;color:#aaddff;font-size:9.5px;line-height:1.4;">SYNCING CLUSTER...</div>`;
  document.body.appendChild(box);

  const stats = document.getElementById("cl-stats");
  async function syncCluster(){
    try {
      const r = await fetch("http://localhost:8323/cluster");
      const d = await r.json();
      stats.innerHTML = `MASTER: ${d.master_node} | NODES: ${d.total_nodes}<br>PORTS: ${d.active_ports}/5 | RAM: ${d.ram_mb}MB | ${d.temp_c}°C<br><span style="color:#00ff88;">${d.mesh_tail.slice(-65)}</span>`;
    } catch(e) { stats.textContent = "CLUSTER API SYNCING (15s)..."; }
  }
  document.getElementById("cl-sync-btn").onclick = syncCluster;
  syncCluster();
  setInterval(syncCluster, 6000);
})();
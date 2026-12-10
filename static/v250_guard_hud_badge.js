(function(){
  const box = document.createElement("div");
  box.id = "elite-guard-hud-badge";
  box.style.cssText = "position:fixed;top:10px;right:10px;z-index:99999;background:rgba(8,14,24,0.92);border:1px solid #00f0ff;border-radius:6px;padding:8px 10px;font-family:monospace;font-size:11px;color:#00f0ff;box-shadow:0 0 12px rgba(0,240,255,0.3);pointer-events:auto;line-height:1.45;width:245px;";
  box.innerHTML = `<div id="eg-stats">GUARD: SYNCING...</div>
    <input id="eg-note-input" type="text" placeholder="Enter vault note..." style="margin-top:6px;width:100%;box-sizing:border-box;background:#040810;color:#00f0ff;border:1px solid #0088aa;border-radius:4px;padding:3px 6px;font-family:monospace;font-size:10px;outline:none;"/>
    <div style="display:flex;gap:4px;margin-top:5px;">
      <button id="eg-seal-btn" style="flex:2;background:#002b36;color:#00ff88;border:1px solid #00ff88;border-radius:4px;padding:3px 6px;font-family:monospace;font-size:10px;font-weight:bold;cursor:pointer;">SEAL VAULT NOW</button>
      <button id="eg-hist-btn" style="flex:1;background:#001a26;color:#00f0ff;border:1px solid #00f0ff;border-radius:4px;padding:3px 4px;font-family:monospace;font-size:10px;cursor:pointer;">HIST</button><button id="eg-git-btn" style="flex:1;background:#1a1026;color:#d088ff;border:1px solid #d088ff;border-radius:4px;padding:3px 4px;font-family:monospace;font-size:10px;cursor:pointer;">GIT</button>
    </div>
    <div id="eg-hist-drawer" style="display:none;margin-top:6px;border-top:1px solid #005566;padding-top:5px;font-size:9.5px;color:#aaddff;max-height:115px;overflow-y:auto;"></div>`;
  document.body.appendChild(box);

  const statsEl = document.getElementById("eg-stats");
  const inputEl = document.getElementById("eg-note-input");
  const btnEl = document.getElementById("eg-seal-btn");
  const histBtn = document.getElementById("eg-hist-btn");
  const gitBtn = document.getElementById("eg-git-btn");
  gitBtn.addEventListener("click", async () => { gitBtn.textContent = "..."; try { const r = await fetch("http://localhost:8323/git-snap"); render(await r.json()); gitBtn.textContent = "OK ✓"; setTimeout(() => { gitBtn.textContent = "GIT"; }, 1500); } catch(e) { gitBtn.textContent = "ERR"; } });
  const drawerEl = document.getElementById("eg-hist-drawer");

  function render(d){
    const ok = d.forever && d.guard;
    box.style.borderColor = ok ? "#00ff88" : "#ff4444";
    statsEl.style.color = ok ? "#00ff88" : "#ff4444";
    statsEl.innerHTML = `<b>[ELITE GUARD ${ok ? "LOCKED" : "HEALING"}]</b><br>RAM: ${d.ram_mb} MB | COOLANT: ${d.temp_c||32}°C | VAULT: #${d.vault_count} (${d.vault_hash})<br>PORTS: ${Object.entries(d.ports||{}).map(([k,v])=>`${k}:${v?"✓":"✕"}`).join(" ")}<br>PORTS: ${Object.entries(d.ports||{}).map(([k,v])=>`${k}:${v?"✓":"✕"}`).join(" ")}<br>DAEMONS: F:${d.forever?1:0} G:${d.guard?1:0} C:${d.crond?1:0}`;
    if (d.history && d.history.length){
      drawerEl.innerHTML = d.history.map(h => `<div style="margin-bottom:3px;"><b>#${h.seq} [${h.tag}]</b> ${h.msg} <span style="color:#00ff88;">(${h.hash})</span></div>`).join("");
    }
  }

  async function poll(){
    try{
      const r = await fetch("http://localhost:8323/status");
      render(await r.json());
    }catch(e){
      box.style.borderColor = "#ffaa00";
      statsEl.innerHTML = "[ELITE GUARD] API RECONNECTING...";
    }
  }

  async function sealNote(){
    const note = encodeURIComponent(inputEl.value.trim());
    btnEl.textContent = "SEALING...";
    try{
      const r = await fetch(`http://localhost:8323/seal?note=${note}`);
      render(await r.json());
      inputEl.value = "";
      btnEl.textContent = "VAULT SEALED ✓";
      setTimeout(() => { btnEl.textContent = "SEAL VAULT NOW"; }, 1800);
    }catch(e){
      btnEl.textContent = "RETRY SEAL";
    }
  }

  btnEl.addEventListener("click", sealNote);
  inputEl.addEventListener("keydown", (e) => { if (e.key === "Enter") sealNote(); });
  histBtn.addEventListener("click", () => {
    drawerEl.style.display = drawerEl.style.display === "none" ? "block" : "none";
  });

  poll();
  setInterval(poll, 4000);
})();
(function(){
  const box = document.createElement("div");
  box.id = "self-emissive-forge";
  box.style.cssText = "position:fixed;top:174px;left:10px;z-index:99998;background:rgba(0,0,0,0.94);border:1px solid #00ffaa;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:10px;color:#00ffaa;box-shadow:0 0 16px rgba(0,255,170,0.38);width:235px;";
  box.innerHTML = `<b>[SELF-EMISSIVE FORGE // v261]</b>
    <div style="display:flex;gap:4px;margin-top:5px;">
      <input id="forge-spec" type="text" placeholder="Describe module to self-code..." style="flex:1;background:#040810;color:#00ffaa;border:1px solid #00aa77;border-radius:4px;padding:3px 5px;font-family:monospace;font-size:10px;outline:none;"/>
      <button id="forge-btn" style="background:#002b1f;color:#00ffaa;border:1px solid #00ffaa;border-radius:4px;padding:3px 7px;font-family:monospace;font-size:10px;font-weight:bold;cursor:pointer;">FORGE</button>
    </div>
    <div id="forge-status" style="margin-top:4px;color:#aaffee;font-size:9.5px;">READY // AUTO-WRITES & SEALS JS</div>`;
  document.body.appendChild(box);

  const inp = document.getElementById("forge-spec");
  const st = document.getElementById("forge-status");
  async function runForge(){
    const spec = inp.value.trim();
    if (!spec) return;
    st.textContent = "SYNTHESIZING CODE...";
    try {
      const r = await fetch("http://localhost:8323/forge?spec=" + encodeURIComponent(spec));
      const d = await r.json();
      st.innerHTML = `FORGED: <b>${d.forged}</b> (v${d.version})<br>INJECTED & SEALED TO VAULT ✓`;
      inp.value = "";
      const s = document.createElement("script");
      s.src = "/static/" + d.forged + "?t=" + Date.now();
      document.body.appendChild(s);
    } catch(e) { st.textContent = "FORGE API SYNCING (15s)..."; }
  }
  document.getElementById("forge-btn").onclick = runForge;
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") runForge(); });
})();
(function () {
  document.getElementById("sov-led-rack")?.remove();
  const host = window.location.hostname || Array.of("127", "0", "0", "1").join(".");
  const led = document.createElement("div");
  led.id = "sov-led-rack";
  led.style.cssText = "position:fixed;bottom:12px;left:12px;z-index:99998;width:360px;padding:8px 10px;background:#03080f;border:2px solid #1e293b;border-radius:6px;box-shadow:0 0 20px rgba(0,255,204,.22);font:11px monospace;color:#00ffcc";
  led.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:10px;color:#94a3b8"><span>10" RACK LED // SOVEREIGN VDC v731</span><div><button id="led-mode" style="background:#0f172a;color:#00ffcc;border:1px solid #00ffcc;border-radius:3px;padding:1px 5px;font:10px monospace">WOPR</button> <button id="led-bri" style="background:#0f172a;color:#fbbf24;border:1px solid #fbbf24;border-radius:3px;padding:1px 5px;font:10px monospace">BRT:HI</button> <button id="led-col" style="background:#0f172a;color:#38bdf8;border:1px solid #38bdf8;border-radius:3px;padding:1px 5px;font:10px monospace">COL:CYN</button> <button id="led-spd" style="background:#0f172a;color:#c084fc;border:1px solid #c084fc;border-radius:3px;padding:1px 5px;font:10px monospace">1X</button></div></div><canvas id="led-canvas" width="336" height="36" style="width:100%;height:36px;background:#010409;border:1px solid #0f172a;border-radius:3px;display:block"></canvas><div id="led-ticker" style="margin-top:4px;white-space:nowrap;overflow:hidden;color:#39ff14;font-weight:bold">SYNCING SOVEREIGN VDC...</div><div style="display:flex;gap:4px;margin-top:4px"><input id="led-msg" placeholder="MQTT / Custom banner..." style="flex:1;background:#0f172a;color:#e0fdfb;border:1px solid #334155;border-radius:3px;padding:3px 6px;font:10px monospace"><button id="led-send" style="background:#00ffcc;color:#041018;border:0;border-radius:3px;padding:3px 8px;font:bold 10px monospace">PUSH</button></div>`;
  document.body.appendChild(led);
  const cv = document.getElementById("led-canvas"), ctx = cv.getContext("2d");
  const modes = Array.of("WOPR", "MATRIX", "KNIGHT"), bris = Array.of(Array.of("HI", 1.0), Array.of("MED", 0.65), Array.of("LO", 0.35));
  let mi = 0, bi = 0, ci = 0, si2 = 0, step = 0, cols = Array.of(Array.of("CYN","#00ffcc"),Array.of("AMB","#f59e0b"),Array.of("EMR","#39ff14"),Array.of("CRM","#ef4444")), spds = Array.of(Array.of("1X",2500),Array.of("2X",1200),Array.of("0.5X",4500)); customMsg = "", slides = Array.of("BOOTING SOVEREIGN VDC...");
  const drops = Array.from({ length: 42 }, () => Math.random() * 5), strips = new Map();
  document.getElementById("led-mode").onclick = () => { mi = (mi + 1) % 3; document.getElementById("led-mode").textContent = modes.at(mi); };
  document.getElementById("led-bri").onclick = () => { bi = (bi + 1) % 3; document.getElementById("led-bri").textContent = "BRT:" + bris.at(bi).at(0); cv.style.opacity = bris.at(bi).at(1); };
  document.getElementById("led-col").onclick = () => { ci = (ci + 1) % 4; document.getElementById("led-col").textContent = "COL:" + cols.at(ci).at(0); };
  document.getElementById("led-spd").onclick = () => { si2 = (si2 + 1) % 3; document.getElementById("led-spd").textContent = spds.at(si2).at(0); };
  document.getElementById("led-send").onclick = () => { customMsg = document.getElementById("led-msg").value.trim(); };
  setInterval(() => {
    ctx.fillStyle = "rgba(1,4,9,0.35)"; ctx.fillRect(0, 0, 336, 36); step++;
    const m = modes.at(mi), b = bris.at(bi).at(1);
    if (window.THREE && window.scene) window.scene.children.filter(o => o.name?.startsWith("VDC_")).forEach((rk, i) => {
      let bar = strips.get(rk.name);
      if (!bar) { bar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.22, 0.14), new THREE.MeshStandardMaterial({ color: "#00ffcc", emissive: "#00ffcc", emissiveIntensity: 1.2 })); rk.add(bar); strips.set(rk.name, bar); }
      const col = cols.at(ci).at(1);
      bar.material.color.set(col); bar.material.emissive.set(col); bar.material.emissiveIntensity = b * (0.65 + 0.65 * Math.sin(step * 0.45 + i)); bar.position.set(0, 0.35, 0.74);
    });
    if (m === "WOPR") { for (let x = 0; x < 42; x++) for (let y = 0; y < 5; y++) if ((x * 7 + y * 13 + step) % 5 === 0) { ctx.fillStyle = (x + y + step) % 9 === 0 ? "#ef4444" : "#00ffcc"; ctx.fillRect(x * 8 + 2, y * 7 + 2, 5, 5); } }
    else if (m === "MATRIX") { ctx.fillStyle = "#39ff14"; drops.forEach((y, i) => { ctx.fillRect(i * 8 + 2, (y % 5) * 7, 5, 5); drops.splice(i, 1, y + 0.6); }); }
    else { const pos = Math.abs((step % 82) - 41); for (let k = -3; k <= 3; k++) { ctx.fillStyle = `rgba(239,68,68,${1 - Math.abs(k) * 0.25})`; ctx.fillRect((pos + k) * 8, 11, 6, 14); } }
  }, 90);
  let si = 0;
  async function syncLed() {
    try {
      const [mk, pf, sp, hv, pt, tw] = await Promise.all(Array.of(fetch(`http://${host}:8382/api/crypto/market`).then(r => r.json()), fetch(`http://${host}:8378/api/vdc/perf`).then(r => r.json()), fetch(`http://${host}:8376/api/vdc/spatial-scene`).then(r => r.json()), fetch(`http://${host}:8384/api/crypto/harvest`).then(r => r.json()), fetch(`http://${host}:8386/api/ports/matrix`).then(r => r.json()), fetch(`http://${host}:8374/api/vdc/physical-twin`).then(r => r.json())));
      slides = Array.of(`ASTRA $${Number(mk.pools?.["ASTRA/USDC"]?.spot_price || 0.85).toFixed(4)} | ETH ${Number(mk.pools?.["ASTRA/ETH"]?.spot_price || 0.00026).toFixed(6)}`, `PoPC #${(sp.ledger_tip || Array.of(0)).at(0)} | YIELD ${Number(hv.total_harvested_astra || 0).toFixed(2)} ASTRA`, `PORTS ${pt.online_count || 22}/${pt.total_tracked || 22} | SLA ${Number(pf.rolling_sla_pct || 99.8).toFixed(3)}%`, `TWIN ${tw.total_kw || 802} kW | ΔT ${tw.evap_delta_t_c || 12.6}°C | DWDM ${tw.dwdm_gbps || 2800} Gb/s`);
    } catch (_) {}
  }
  setInterval(() => { document.getElementById("led-ticker").textContent = customMsg ? `[MQTT] ${customMsg}` : slides.at(si++ % slides.length); }, 2500);
  syncLed(); setInterval(syncLed, 4000);
})();

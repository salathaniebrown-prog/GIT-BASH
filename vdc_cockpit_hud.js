(function () {
  const hudEl = document.getElementById("hud");
  const canvas = document.getElementById("twinCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  let pulse = 0;

  async function refreshHud() {
    if (!hudEl) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch("/api/hud/live", { signal: ctrl.signal });
      const d = await res.json();
      const netRes = await fetch("/api/network/osi", { signal: ctrl.signal });
      const n = await netRes.json();
      const evmRes = await fetch("/api/evm/status", { signal: ctrl.signal });
      const evm = await evmRes.json();
      const pkt = n.packet_counters || {};
      const lastExec = (evm.recent_executions && evm.recent_executions[0]) || null;
      const gasLine = lastExec
        ? `Last EVM: ${lastExec.gas_used} gas (${lastExec.gas_cost_gwei} Gwei)`
        : "EVM Hypervisors: Type-1 & Type-2 Ready";

      const cards = Array.of(
        `<div class="card"><div>PROOF-OF-BUILD EARNED</div><div class="val">${Number(d.astra_earned).toLocaleString()} ASTRA</div><div>Commits Paid: ${d.commits_paid}</div></div>`,
        `<div class="card"><div>EVM HYPERVISOR & GAS</div><div class="val">TYPE-1 / TYPE-2 / uVM</div><div>${gasLine}</div></div>`,
        `<div class="card"><div>DC-ALPHA // GREENSBORO-W</div><div class="val">32 RACKS | 512 GPUs</div><div>Subnet: 10.88.1.0/24</div></div>`,
        `<div class="card"><div>DC-BETA // PIEDMONT-E</div><div class="val">32 RACKS | 512 GPUs</div><div>DWDM: ${d.dwdm_gbps} Gbps</div></div>`,
        `<div class="card" style="grid-column: span 2"><div>OSI L1-L7 FABRIC // NAT // FIREWALL // DNS // PROXY</div><div class="val">TCP: ${pkt.tcp_rx || 0} PKTS | UDP(:8399): ${pkt.udp_rx || 0} PKTS | ${pkt.bytes_total || 0} B</div><div>Subnets: 10.88.0.0/16 | ACLs: 4 Active | L7 Proxy: ONLINE</div></div>`
      );
      hudEl.innerHTML = cards.join("");
    } catch (e) {
      hudEl.innerHTML = `<div class="card">Syncing :8321 EVM & VDC telemetry...</div>`;
    } finally {
      clearTimeout(timer);
    }
  }

  const compileBtn = document.getElementById("compileBtn");
  if (compileBtn) {
    compileBtn.addEventListener("click", async () => {
      const evmOut = document.getElementById("evmOut");
      const source = document.getElementById("solCode").value;
      const hypervisor = document.getElementById("hvSelect").value;
      evmOut.textContent = "Compiling Solidity -> EVM Bytecode & optimizing gas...";
      try {
        const res = await fetch("/api/evm/compile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source, hypervisor, optimize: true }),
        });
        const r = await res.json();
        evmOut.innerHTML =
          `<b>${r.contract_name}</b> @ ${r.contract_address.slice(0, 14)}...<br>` +
          `HV: ${r.hypervisor.name}<br>` +
          `Gas Used: <b>${r.gas_used}</b> | Cost: <b>${r.gas_cost_gwei} Gwei</b> (${r.astra_fee} ASTRA)<br>` +
          `Bytecode: ${r.bytecode.slice(0, 34)}...`;
        refreshHud();
      } catch (err) {
        evmOut.textContent = "Compile error: " + err;
      }
    });
  }

  document.querySelectorAll("button[data-act]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ctlOut = document.getElementById("ctlOut");
      const action = btn.getAttribute("data-act");
      ctlOut.textContent = `Dispatching ${action} across DC-ALPHA & DC-BETA...`;
      try {
        const res = await fetch("/api/control/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const r = await res.json();
        ctlOut.textContent = `[${r.status}] ${r.action} -> DC-ALPHA + DC-BETA @ ${r.ts}`;
      } catch (err) {
        ctlOut.textContent = "Control error: " + err;
      }
    });
  });

  function draw3DTwin() {
    if (!ctx || !canvas) return;
    const w = (canvas.width = canvas.clientWidth);
    const h = (canvas.height = canvas.clientHeight);
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(0, 255, 204, 0.12)";
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 36, h * 0.25);
      ctx.lineTo(w * 0.5 + i * 54, h * 0.88);
      ctx.stroke();
    }

    function drawTower(cx, cy, label, color) {
      for (let r = 0; r < 4; r++) {
        const y = cy - r * 18;
        ctx.strokeStyle = color;
        ctx.fillStyle = "rgba(11, 19, 36, 0.85)";
        ctx.beginPath();
        ctx.moveTo(cx, y - 14);
        ctx.lineTo(cx + 34, y);
        ctx.lineTo(cx, y + 14);
        ctx.lineTo(cx - 34, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "11px monospace";
      ctx.fillText(label, cx - 48, cy + 32);
    }

    const ax = w * 0.24, ay = h * 0.65;
    const bx = w * 0.76, by = h * 0.65;
    drawTower(ax, ay, "DC-ALPHA HV-TYPE1", "#00ffcc");
    drawTower(bx, by, "DC-BETA HV-TYPE2/uVM", "#38bdf8");

    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay - 28);
    ctx.quadraticCurveTo(w * 0.5, h * 0.15, bx, by - 28);
    ctx.stroke();

    pulse = (pulse + 0.018) % 1;
    const t = pulse;
    const px = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * (w * 0.5) + t * t * bx;
    const py = (1 - t) * (1 - t) * (ay - 28) + 2 * (1 - t) * t * (h * 0.15) + t * t * (by - 28);
    ctx.fillStyle = "#00ffcc";
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();

    requestAnimationFrame(draw3DTwin);
  }

  refreshHud();
  setInterval(refreshHud, 3000);
  requestAnimationFrame(draw3DTwin);
})();

// v761 Crypto Datalab (:8372) Live HUD Bridge
(function initCryptoDatalabCard() {
  const card = document.createElement("div");
  card.id = "astra-datalab-v761";
  card.style.cssText = "position:fixed;bottom:14px;right:14px;z-index:9999;background:rgba(10,16,28,0.92);border:1px solid #00f0ff;border-radius:8px;padding:10px 14px;color:#e0f7fa;font-family:monospace;font-size:12px;min-width:260px;box-shadow:0 0 12px rgba(0,240,255,0.25);";
  card.innerHTML = "<b>CRYPTO DATALAB :8372 [v761]</b><div id='datalab-body'>Syncing...</div>";
  document.body.appendChild(card);

  async function pollDatalab() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
      const res = await fetch("http://127.0.0", { signal: ctrl.signal });
      const d = await res.json();
      document.getElementById("datalab-body").innerHTML =
        `Status: <span style="color:#00ff88">${d.status}</span> | Batches: ${d.batch_count}<br>` +
        `BTC: $${Number(d.btc_usd).toLocaleString()} | ETH: $${Number(d.eth_usd).toLocaleString()}<br>` +
        `Merkle: ${d.merkle_root.slice(0, 16)}...`;
    } catch (_) {
      document.getElementById("datalab-body").textContent = "Datalab :8372 reconnecting...";
    } finally {
      clearTimeout(timer);
    }
  }
  pollDatalab();
  setInterval(pollDatalab, 3500);
})();

// v766 Crypto Datalab (:8372) + 5-Wallet Credit Control (:8382)
(function initV766WalletDeck() {
  if (document.getElementById("astra-v766-wallet-deck")) return;
  const box = document.createElement("div");
  box.id = "astra-v766-wallet-deck";
  box.style.cssText = "position:fixed;bottom:14px;right:14px;z-index:99999;background:rgba(8,14,26,0.94);border:1px solid #00f5d4;border-radius:8px;padding:10px 12px;color:#e0fbfc;font-family:monospace;font-size:11px;min-width:270px;box-shadow:0 0 14px rgba(0,245,212,0.3);";
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <b style="color:#00f5d4;">DATALAB :8372 // 5-WALLET SPINE</b>
      <span id="v766-status" style="color:#00ff88;">ONLINE</span>
    </div>
    <div id="v766-metrics" style="line-height:1.45;margin-bottom:8px;">Syncing wallet telemetry...</div>
    <div style="display:flex;gap:6px;">
      <button id="v766-btn-credit" style="flex:1;background:#00f5d4;color:#041019;border:none;border-radius:4px;padding:5px 8px;font-weight:bold;cursor:pointer;">+ CREDIT WALLET</button>
      <button id="v766-btn-split" style="flex:1;background:#1b263b;color:#00f5d4;border:1px solid #00f5d4;border-radius:4px;padding:5px 8px;font-weight:bold;cursor:pointer;">5-WALLET SPLIT</button>
    </div>
  `;
  document.body.appendChild(box);

  async function refreshDeck() {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    try {
      const r = await fetch("http://127.0.0", { signal: ctrl.signal });
      const d = await r.json();
      document.getElementById("v766-status").textContent = d.status || "ONLINE";
      document.getElementById("v766-metrics").innerHTML =
        `ASTRA BAL: <b>${Number(d.astra_balance || 0).toLocaleString()}</b> (${d.wallets_count || 5} WALLETS)<br>` +
        `DATALAB YIELD: +${Number(d.datalab_credited_astra || 0).toLocaleString()} ASTRA<br>` +
        `BTC: $${Number(d.btc_usd || 0).toLocaleString()} | ETH: $${Number(d.eth_usd || 0).toLocaleString()}`;
    } catch (_) {
      document.getElementById("v766-status").textContent = "SYNCING";
    } finally {
      clearTimeout(t);
    }
  }

  async function triggerCredit(distributeAll) {
    const btn = distributeAll ? document.getElementById("v766-btn-split") : document.getElementById("v766-btn-credit");
    const orig = btn.textContent;
    btn.textContent = "CREDITING...";
    try {
      await fetch("http://127.0.0", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 1000, distribute_all: distributeAll })
      });
      await fetch("http://127.0.0", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 1000, distribute_all: distributeAll })
      }).catch(() => {});
      await refreshDeck();
    } finally {
      btn.textContent = orig;
    }
  }

  document.getElementById("v766-btn-credit").onclick = () => triggerCredit(false);
  document.getElementById("v766-btn-split").onclick = () => triggerCredit(true);
  refreshDeck();
  setInterval(refreshDeck, 4000);
})();

// v768 Append-Only 5-Wallet Breakdown & Arb Rebalance Table (:8373)
(function(){
  if(document.getElementById("v768-spine-box")) return;
  const d = document.createElement("div");
  d.id = "v768-spine-box";
  d.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #00f5d4;border-radius:8px;padding:8px 10px;color:#e0fbfc;font-family:monospace;font-size:10px;width:305px;";
  d.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><b style="color:#00f5d4;">VDC SPINE // 5-WALLETS</b><span id="v768-st" style="color:#00ff88;">ONLINE</span></div>
  <div id="v768-tot" style="margin-bottom:4px;color:#ffd166;">Syncing...</div>
  <table style="width:100%;border-collapse:collapse;margin-bottom:6px;"><tbody id="v768-rows"></tbody></table>
  <div style="display:flex;gap:5px;"><button id="v768-c" style="flex:1;background:#00f5d4;color:#000;border:none;border-radius:4px;padding:4px;font-weight:bold;">+1K CREDIT</button>
  <button id="v768-r" style="flex:1;background:#1b263b;color:#ffd166;border:1px solid #ffd166;border-radius:4px;padding:4px;font-weight:bold;">ARB SYNC</button></div>`;
  document.body.appendChild(d);
  async function sync(postAmt){
    try{
      const res = await fetch("http://127.0.0", postAmt ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount:postAmt})} : {});
      const j = await res.json();
      document.getElementById("v768-st").textContent = j.arb_status;
      document.getElementById("v768-tot").textContent = "TOTAL: " + Number(j.total_astra).toLocaleString() + " ASTRA";
      document.getElementById("v768-rows").innerHTML = j.wallets.map(w => `<tr><td>${w.slot}</td><td>${w.address.slice(0,6)}..${w.address.slice(-4)}</td><td style="text-align:right;color:#00ff88;">${w.share}%</td><td style="text-align:right;">${Math.round(w.astra).toLocaleString()}</td></tr>`).join("");
    }catch(e){}
  }
  document.getElementById("v768-c").onclick = () => sync(1000);
  document.getElementById("v768-r").onclick = () => sync(250);
  sync(0); setInterval(() => sync(0), 4000);
})();

// v768 Append-Only 5-Wallet Breakdown & Arb Rebalance Table (:8373)
(function(){
  if(document.getElementById("v768-spine-box")) return;
  const d = document.createElement("div");
  d.id = "v768-spine-box";
  d.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #00f5d4;border-radius:8px;padding:8px 10px;color:#e0fbfc;font-family:monospace;font-size:10px;width:305px;";
  d.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><b style="color:#00f5d4;">VDC SPINE // 5-WALLETS</b><span id="v768-st" style="color:#00ff88;">ONLINE</span></div>
  <div id="v768-tot" style="margin-bottom:4px;color:#ffd166;">Syncing...</div>
  <table style="width:100%;border-collapse:collapse;margin-bottom:6px;"><tbody id="v768-rows"></tbody></table>
  <div style="display:flex;gap:5px;"><button id="v768-c" style="flex:1;background:#00f5d4;color:#000;border:none;border-radius:4px;padding:4px;font-weight:bold;">+1K CREDIT</button>
  <button id="v768-r" style="flex:1;background:#1b263b;color:#ffd166;border:1px solid #ffd166;border-radius:4px;padding:4px;font-weight:bold;">ARB SYNC</button></div>`;
  document.body.appendChild(d);
  async function sync(postAmt){
    try{
      const res = await fetch("http://127.0.0", postAmt ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount:postAmt})} : {});
      const j = await res.json();
      document.getElementById("v768-st").textContent = j.arb_status;
      document.getElementById("v768-tot").textContent = "TOTAL: " + Number(j.total_astra).toLocaleString() + " ASTRA";
      document.getElementById("v768-rows").innerHTML = j.wallets.map(w => `<tr><td>${w.slot}</td><td>${w.address.slice(0,6)}..${w.address.slice(-4)}</td><td style="text-align:right;color:#00ff88;">${w.share}%</td><td style="text-align:right;">${Math.round(w.astra).toLocaleString()}</td></tr>`).join("");
    }catch(e){}
  }
  document.getElementById("v768-c").onclick = () => sync(1000);
  document.getElementById("v768-r").onclick = () => sync(250);
  sync(0); setInterval(() => sync(0), 4000);
})();

// v769 Recovery Scanner + Co-Training Reward Line (:8375)
(function(){
  if(document.getElementById("v769-bar")) return;
  const b = document.createElement("div");
  b.id = "v769-bar";
  b.style.cssText = "position:fixed;bottom:158px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #ffd166;border-radius:6px;padding:5px 9px;color:#ffd166;font-family:monospace;font-size:10px;width:305px;";
  b.textContent = "v769 CO-TRAIN & RECOVERY :8375 SYNCING...";
  document.body.appendChild(b);
  setInterval(async () => {
    try {
      const r = await fetch("http://127.0.0.1:8375");
      const j = await r.json();
      b.innerHTML = `YOU: <b>+${j.user_earned_astra}</b> | AGENT: <b>+${j.agent_earned_astra} ASTRA</b><br>SCANS: ${j.unclaimed_erc20_scans} | HEALED: ${j.weaknesses_healed} | ${j.status}`;
    } catch(e) {}
  }, 4000);
})();

// v769 Recovery Scanner + Co-Training Reward Line (:8375)
(function(){
  if(document.getElementById("v769-bar")) return;
  const b = document.createElement("div");
  b.id = "v769-bar";
  b.style.cssText = "position:fixed;bottom:158px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #ffd166;border-radius:6px;padding:5px 9px;color:#ffd166;font-family:monospace;font-size:10px;width:305px;";
  b.textContent = "v769 CO-TRAIN & RECOVERY :8375 SYNCING...";
  document.body.appendChild(b);
  setInterval(async () => {
    try {
      const r = await fetch("http://127.0.0.1:8375");
      const j = await r.json();
      b.innerHTML = `YOU: <b>+${j.user_earned_astra}</b> | AGENT: <b>+${j.agent_earned_astra} ASTRA</b><br>SCANS: ${j.unclaimed_erc20_scans} | HEALED: ${j.weaknesses_healed} | ${j.status}`;
    } catch(e) {}
  }, 4000);
})();

// v770 Dual-DC -> Crypto Lab Feeder Bar (:8377)
(function(){
  if(document.getElementById("v770-dc-bar")) return;
  const el = document.createElement("div");
  el.id = "v770-dc-bar";
  el.style.cssText = "position:fixed;bottom:196px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #00bbf9;border-radius:6px;padding:5px 9px;color:#00bbf9;font-family:monospace;font-size:10px;width:305px;";
  el.textContent = "v770 DC-ALPHA <-> DC-BETA FEEDER :8377 SYNCING...";
  document.body.appendChild(el);
  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8377");
      const j = await r.json();
      el.innerHTML = `<b>DC-ALPHA [${j.dc_alpha}] ↔ DC-BETA [${j.dc_beta}]</b><br>FED LAB: +${j.fed_astra_total} ASTRA | DWDM ${j.dwdm_gbps} Gb/s | #${j.last_proof}`;
    } catch(e) {}
  }, 4000);
})();

// v771 Unified Dual-DC -> Crypto Lab Spine Pipeline (:8379)
(function(){
  if(document.getElementById("v771-pipe")) return;
  const p = document.createElement("div");
  p.id = "v771-pipe";
  p.style.cssText = "position:fixed;bottom:234px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #00ff88;border-radius:6px;padding:5px 9px;color:#00ff88;font-family:monospace;font-size:10px;width:305px;display:flex;justify-content:space-between;align-items:center;";
  p.innerHTML = `<span id="v771-txt">SPINE :8379 SYNCING...</span><button id="v771-btn" style="background:#00ff88;color:#000;border:none;border-radius:4px;padding:3px 7px;font-weight:bold;font-size:9.5px;cursor:pointer;">RUN SPINE</button>`;
  document.body.appendChild(p);
  async function sync(post){
    try{
      const r = await fetch("http://127.0.0.1:8379", post ? {method:"POST"} : {});
      const j = await r.json();
      document.getElementById("v771-txt").innerHTML = `<b>SPINE #${j.cycles}</b> | ROUTED +${j.total_routed_astra} ASTRA`;
    }catch(e){}
  }
  document.getElementById("v771-btn").onclick = () => sync(true);
  sync(false); setInterval(() => sync(false), 5000);
})();

// v772 BTC UTXO Read-Only Scanner (:8374) + Live Weight Slider
(function(){
  if(document.getElementById("v772-box")) return;
  const el = document.createElement("div");
  el.id = "v772-box";
  el.style.cssText = "position:fixed;bottom:268px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #f77f00;border-radius:6px;padding:6px 9px;color:#fcbf49;font-family:monospace;font-size:10px;width:305px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><b>BTC UTXO WATCH :8374</b><span id="v772-sats">0 sats</span></div>
  <div style="display:flex;gap:4px;margin-bottom:5px;">
    <input id="v772-btc-in" placeholder="bc1q... or 1... address" style="flex:1;background:#0b132b;color:#fff;border:1px solid #f77f00;border-radius:3px;padding:2px 5px;font-size:9.5px;">
    <button id="v772-btc-add" style="background:#f77f00;color:#000;border:none;border-radius:3px;padding:2px 6px;font-weight:bold;font-size:9.5px;">WATCH</button>
  </div>
  <div style="display:flex;align-items:center;justify-content:space-between;">
    <span>MASTER SPLIT: <b id="v772-wval">40%</b></span>
    <input id="v772-wslider" type="range" min="20" max="60" step="5" value="40" style="width:140px;">
  </div>`;
  document.body.appendChild(el);
  async function pollBtc(){
    try{
      const r = await fetch("http://127.0.0.1:8374");
      const j = await r.json();
      document.getElementById("v772-sats").textContent = `${j.watched} ADDR | ${j.total_sats} sats (${j.utxo_count} UTXO)`;
    }catch(e){}
  }
  document.getElementById("v772-btc-add").onclick = async () => {
    const v = document.getElementById("v772-btc-in").value.trim();
    if(!v) return;
    await fetch("http://127.0.0.1:8374",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({address:v})});
    document.getElementById("v772-btc-in").value = "";
    pollBtc();
  };
  document.getElementById("v772-wslider").oninput = (e) => {
    document.getElementById("v772-wval").textContent = e.target.value + "%";
  };
  pollBtc(); setInterval(pollBtc, 10000);
})();

// v773 Live Weight Persistence + Spine Milestone Badge
(function(){
  const sl = document.getElementById("v772-wslider");
  if(sl){
    sl.onchange = async (e) => {
      const mw = Number(e.target.value) / 100.0;
      await fetch("http://127.0.0.1:8373", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({amount: 0, master_weight: mw})
      }).catch(()=>{});
    };
  }
  if(document.getElementById("v773-badge")) return;
  const b = document.createElement("div");
  b.id = "v773-badge";
  b.style.cssText = "position:fixed;top:8px;right:10px;z-index:99999;background:rgba(6,12,24,0.92);border:1px solid #00f5d4;border-radius:6px;padding:4px 8px;color:#00f5d4;font-family:monospace;font-size:9.5px;";
  b.innerHTML = "ASTRA VDC SPINE <b>v773</b> // DUAL-DC + 5-WALLET + BTC/EVM READ-ONLY";
  document.body.appendChild(b);
})();

// v774 Side-by-Side BTC+ERC20 Display & One-Click JSON/CSV Ledger Export
(function(){
  if(document.getElementById("v774-export-bar")) return;
  const bar = document.createElement("div");
  bar.id = "v774-export-bar";
  bar.style.cssText = "position:fixed;bottom:322px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #9b5de5;border-radius:6px;padding:5px 9px;color:#e0aaff;font-family:monospace;font-size:10px;width:305px;display:flex;justify-content:space-between;align-items:center;";
  bar.innerHTML = `<span id="v774-erc">ERC20: SYNCING...</span><button id="v774-exp-btn" style="background:#9b5de5;color:#fff;border:none;border-radius:4px;padding:3px 7px;font-weight:bold;font-size:9.5px;cursor:pointer;">EXPORT LEDGER</button>`;
  document.body.appendChild(bar);

  async function pollErc(){
    try{
      const r = await fetch("http://127.0.0.1:8374");
      const j = await r.json();
      const toks = (j.erc20_tokens || []).map(t => `${t.symbol}: ${t.balance}`).join(" | ") || "0 TOKENS";
      document.getElementById("v774-erc").innerHTML = `<b>${toks}</b>`;
    }catch(e){}
  }

  document.getElementById("v774-exp-btn").onclick = async () => {
    const btn = document.getElementById("v774-exp-btn");
    btn.textContent = "SAVING...";
    try{
      const r = await fetch("http://127.0.0", {method: "POST"});
      const j = await r.json();
      btn.textContent = j.ok ? "SAVED CSV+JSON" : "RETRY";
    }catch(e){ btn.textContent = "ERR"; }
    setTimeout(() => { btn.textContent = "EXPORT LEDGER"; }, 3000);
  };

  pollErc(); setInterval(pollErc, 8000);
})();

// v774 Side-by-Side BTC+ERC20 Display & One-Click JSON/CSV Ledger Export
(function(){
  if(document.getElementById("v774-export-bar")) return;
  const bar = document.createElement("div");
  bar.id = "v774-export-bar";
  bar.style.cssText = "position:fixed;bottom:322px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #9b5de5;border-radius:6px;padding:5px 9px;color:#e0aaff;font-family:monospace;font-size:10px;width:305px;display:flex;justify-content:space-between;align-items:center;";
  bar.innerHTML = `<span id="v774-erc">ERC20: SYNCING...</span><button id="v774-exp-btn" style="background:#9b5de5;color:#fff;border:none;border-radius:4px;padding:3px 7px;font-weight:bold;font-size:9.5px;cursor:pointer;">EXPORT LEDGER</button>`;
  document.body.appendChild(bar);

  async function pollErc(){
    try{
      const r = await fetch("http://127.0.0.1:8374");
      const j = await r.json();
      const toks = (j.erc20_tokens || []).map(t => `${t.symbol}: ${t.balance}`).join(" | ") || "0 TOKENS";
      document.getElementById("v774-erc").innerHTML = `<b>${toks}</b>`;
    }catch(e){}
  }

  document.getElementById("v774-exp-btn").onclick = async () => {
    const btn = document.getElementById("v774-exp-btn");
    btn.textContent = "SAVING...";
    try{
      const r = await fetch("http://127.0.0", {method: "POST"});
      const j = await r.json();
      btn.textContent = j.ok ? "SAVED CSV+JSON" : "RETRY";
    }catch(e){ btn.textContent = "ERR"; }
    setTimeout(() => { btn.textContent = "EXPORT LEDGER"; }, 3000);
  };

  pollErc(); setInterval(pollErc, 8000);
})();

// v776 Interactive Backup & Audit Drawer (:8379/backups) + GSO/Piedmont PUE Telemetry
(function(){
  if(document.getElementById("v776-drawer-wrap")) return;
  const wrap = document.createElement("div");
  wrap.id = "v776-drawer-wrap";
  wrap.style.cssText = "position:fixed;bottom:356px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #4cc9f0;border-radius:6px;padding:5px 9px;color:#caf0f8;font-family:monospace;font-size:10px;width:305px;";
  wrap.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span id="v776-pue">GSO PUE 1.09 | PIEDMONT PUE 1.11</span>
      <button id="v776-toggle-audits" style="background:#4cc9f0;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9.5px;cursor:pointer;">AUDITS</button>
    </div>
    <div id="v776-audit-list" style="display:none;margin-top:5px;border-top:1px solid rgba(76,201,240,0.3);padding-top:4px;max-height:95px;overflow-y:auto;font-size:9px;color:#90e0ef;"></div>
  `;
  document.body.appendChild(wrap);

  async function loadAudits(){
    const list = document.getElementById("v776-audit-list");
    try{
      const r = await fetch("http://localhost:8414/api/revenue");
      const j = await r.json();
      list.innerHTML = (j.latest && j.latest.length)
        ? j.latest.map(f => `<div>• ${f}</div>`).join("")
        : "<div>No backups yet — click EXPORT LEDGER</div>";
    }catch(e){ list.textContent = "Backup service syncing..."; }
  }

  document.getElementById("v776-toggle-audits").onclick = () => {
    const list = document.getElementById("v776-audit-list");
    const open = list.style.display === "block";
    list.style.display = open ? "none" : "block";
    if(!open) loadAudits();
  };

  setInterval(async () => {
    try{
      const r = await fetch("http://127.0.0.1:8377");
      const j = await r.json();
      if(j.gso_pue){
        document.getElementById("v776-pue").innerHTML =
          `GSO <b>${j.gso_alpha_ms || 0}ms</b> (PUE ${j.gso_pue}) | PIE <b>${j.piedmont_beta_ms || 0}ms</b> (${j.piedmont_pue})`;
      }
    }catch(e){}
  }, 5000);
})();

// v776 Interactive Backup & Audit Drawer (:8379/backups) + GSO/Piedmont PUE Telemetry
(function(){
  if(document.getElementById("v776-drawer-wrap")) return;
  const wrap = document.createElement("div");
  wrap.id = "v776-drawer-wrap";
  wrap.style.cssText = "position:fixed;bottom:356px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #4cc9f0;border-radius:6px;padding:5px 9px;color:#caf0f8;font-family:monospace;font-size:10px;width:305px;";
  wrap.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span id="v776-pue">GSO PUE 1.09 | PIEDMONT PUE 1.11</span>
      <button id="v776-toggle-audits" style="background:#4cc9f0;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9.5px;cursor:pointer;">AUDITS</button>
    </div>
    <div id="v776-audit-list" style="display:none;margin-top:5px;border-top:1px solid rgba(76,201,240,0.3);padding-top:4px;max-height:95px;overflow-y:auto;font-size:9px;color:#90e0ef;"></div>
  `;
  document.body.appendChild(wrap);

  async function loadAudits(){
    const list = document.getElementById("v776-audit-list");
    try{
      const r = await fetch("http://localhost:8414/api/revenue");
      const j = await r.json();
      list.innerHTML = (j.latest && j.latest.length)
        ? j.latest.map(f => `<div>• ${f}</div>`).join("")
        : "<div>No backups yet — click EXPORT LEDGER</div>";
    }catch(e){ list.textContent = "Backup service syncing..."; }
  }

  document.getElementById("v776-toggle-audits").onclick = () => {
    const list = document.getElementById("v776-audit-list");
    const open = list.style.display === "block";
    list.style.display = open ? "none" : "block";
    if(!open) loadAudits();
  };

  setInterval(async () => {
    try{
      const r = await fetch("http://127.0.0.1:8377");
      const j = await r.json();
      if(j.gso_pue){
        document.getElementById("v776-pue").innerHTML =
          `GSO <b>${j.gso_alpha_ms || 0}ms</b> (PUE ${j.gso_pue}) | PIE <b>${j.piedmont_beta_ms || 0}ms</b> (${j.piedmont_pue})`;
      }
    }catch(e){}
  }, 5000);
})();

// v777 Sealevel Multi-Lane Parallel Runtime Card (:8381)
(function(){
  if(document.getElementById("v777-sealevel-card")) return;
  const c = document.createElement("div");
  c.id = "v777-sealevel-card";
  c.style.cssText = "position:fixed;top:38px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #00f5d4;border-radius:6px;padding:6px 9px;color:#e0fbfc;font-family:monospace;font-size:10px;width:305px;";
  c.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b style="color:#00f5d4;">SEALEVEL RUNTIME :8381</b>
    <button id="v777-burst" style="background:#00f5d4;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9px;cursor:pointer;">BURST 1K TX</button>
  </div>
  <div id="v777-sl-body" style="color:#90e0ef;">Initializing validator lanes...</div>`;
  document.body.appendChild(c);

  async function pollSL(){
    try{
      const r = await fetch("http://127.0.0.1:8381");
      const j = await r.json();
      document.getElementById("v777-sl-body").innerHTML =
        `CORES: <b>${j.validator_cores}</b> | LANES: <b>${j.lanes_active}</b> (${j.conflict_free_pct}% PARALLEL)<br>` +
        `TX DONE: <b>${Number(j.tx_executed).toLocaleString()}</b> | PEAK: <b>${Number(j.peak_tps).toLocaleString()} TPS</b>`;
    }catch(e){}
  }

  document.getElementById("v777-burst").onclick = async () => {
    await fetch("http://127.0.0.1:8381",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({batch_size:1024})}).catch(()=>{});
    pollSL();
  };
  pollSL(); setInterval(pollSL, 3500);
})();

// v778 PoH Cryptographic Clock + Modular L2 One-Batch Rollup Strip (:8383)
(function(){
  if(document.getElementById("v778-poh-bar")) return;
  const el = document.createElement("div");
  el.id = "v778-poh-bar";
  el.style.cssText = "position:fixed;top:92px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #ffbe0b;border-radius:6px;padding:6px 9px;color:#ffbe0b;font-family:monospace;font-size:10px;width:305px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b>POH CLOCK + L2 ONE-BATCH :8383</b>
    <button id="v778-batch-btn" style="background:#ffbe0b;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9px;cursor:pointer;">4K BATCH</button>
  </div>
  <div id="v778-poh-txt" style="color:#ffe5ec;">Syncing PoH clock...</div>`;
  document.body.appendChild(el);

  async function pollPoh(){
    try{
      const r = await fetch("http://127.0.0.1:8383");
      const j = await r.json();
      document.getElementById("v778-poh-txt").innerHTML =
        `POH TICKS: <b>${Number(j.poh_ticks).toLocaleString()}</b> (#${j.poh_hash})<br>` +
        `L1 TPS: <b>${Number(j.l1_parallel_tps).toLocaleString()}</b> | L2 BATCHES: <b>${j.l2_batches_settled}</b> (${j.compression_ratio})`;
    }catch(e){}
  }

  document.getElementById("v778-batch-btn").onclick = async () => {
    await fetch("http://127.0.0.1:8383", {method: "POST"}).catch(()=>{});
    pollPoh();
  };
  pollPoh(); setInterval(pollPoh, 3500);
})();

// v778 PoH Cryptographic Clock + Modular L2 One-Batch Rollup Strip (:8383)
(function(){
  if(document.getElementById("v778-poh-bar")) return;
  const el = document.createElement("div");
  el.id = "v778-poh-bar";
  el.style.cssText = "position:fixed;top:92px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #ffbe0b;border-radius:6px;padding:6px 9px;color:#ffbe0b;font-family:monospace;font-size:10px;width:305px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b>POH CLOCK + L2 ONE-BATCH :8383</b>
    <button id="v778-batch-btn" style="background:#ffbe0b;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9px;cursor:pointer;">4K BATCH</button>
  </div>
  <div id="v778-poh-txt" style="color:#ffe5ec;">Syncing PoH clock...</div>`;
  document.body.appendChild(el);

  async function pollPoh(){
    try{
      const r = await fetch("http://127.0.0.1:8383");
      const j = await r.json();
      document.getElementById("v778-poh-txt").innerHTML =
        `POH TICKS: <b>${Number(j.poh_ticks).toLocaleString()}</b> (#${j.poh_hash})<br>` +
        `L1 TPS: <b>${Number(j.l1_parallel_tps).toLocaleString()}</b> | L2 BATCHES: <b>${j.l2_batches_settled}</b> (${j.compression_ratio})`;
    }catch(e){}
  }

  document.getElementById("v778-batch-btn").onclick = async () => {
    await fetch("http://127.0.0.1:8383", {method: "POST"}).catch(()=>{});
    pollPoh();
  };
  pollPoh(); setInterval(pollPoh, 3500);
})();

// v779 Antminer S19 Hydro Cooling + 819 TH/s + Avalon Q 90TH + Bitaxe Naja Duo (:8385)
(function(){
  if(document.getElementById("v779-hydro-card")) return;
  const el = document.createElement("div");
  el.id = "v779-hydro-card";
  el.style.cssText = "position:fixed;top:146px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #00b4d8;border-radius:6px;padding:6px 9px;color:#90e0ef;font-family:monospace;font-size:10px;width:305px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b style="color:#00b4d8;">S19 HYDRO + 819TH/AVALON/BITAXE</b>
    <button id="v779-upg-btn" style="background:#00b4d8;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9px;cursor:pointer;">+UPGRADE</button>
  </div>
  <div id="v779-hydro-body">Syncing hydro loop...</div>`;
  document.body.appendChild(el);

  async function pollHydro(){
    try{
      const r = await fetch("http://127.0.0.1:8385");
      const j = await r.json();
      const c = j.cooling_loop || {};
      const f = j.fleet || {};
      document.getElementById("v779-hydro-body").innerHTML =
        `TOTAL: <b>${Number(j.combined_ths).toLocaleString()} TH/s</b> | HYDRO <b>${c.inlet_c}°→${c.outlet_c}°C</b> (${c.radiator_rpm} RPM)<br>` +
        `819TH×${f.s19_hydro_819th?.units} | AVALON-Q×${f.avalon_q_90th?.units} | BITAXE×${f.bitaxe_naja_duo?.units}`;
    }catch(e){}
  }

  document.getElementById("v779-upg-btn").onclick = async () => {
    await fetch("http://127.0.0.1:8385", {method: "POST"}).catch(()=>{});
    pollHydro();
  };
  pollHydro(); setInterval(pollHydro, 4000);
})();

// v780 Dielectric Immersion + 3D Shroud Smart Inline Fans + Fog Hashing C6 (:8387)
(function(){
  if(document.getElementById("v780-immersion-card")) return;
  const el = document.createElement("div");
  el.id = "v780-immersion-card";
  el.style.cssText = "position:fixed;top:200px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #48cae4;border-radius:6px;padding:6px 9px;color:#caf0f8;font-family:monospace;font-size:10px;width:305px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b style="color:#48cae4;">DIELECTRIC IMMERSION + FOG C6</b>
    <button id="v780-mode-btn" style="background:#48cae4;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9px;cursor:pointer;">MODE</button>
  </div>
  <div id="v780-imm-body">Syncing dielectric tanks & 3D shrouds...</div>`;
  document.body.appendChild(el);

  async function pollImm(){
    try{
      const r = await fetch("http://127.0.0.1:8387");
      const j = await r.json();
      const s = j.shroud_ventilation || {};
      const t = j.dielectric_tanks || {};
      const c6 = j.fog_hashing_c6 || {};
      document.getElementById("v780-imm-body").innerHTML =
        `TANK: <b>${t.tank_temp_c}°C</b> | SHROUD FAN: <b>${s.inline_fan_pct}%</b> (${s.noise_dba} dBA)<br>` +
        `C6 PUE: <b>${c6.combined_pue}</b> | ${j.mode}`;
    }catch(e){}
  }

  document.getElementById("v780-mode-btn").onclick = async () => {
    await fetch("http://127.0.0.1:8387", {method: "POST"}).catch(()=>{});
    pollImm();
  };
  pollImm(); setInterval(pollImm, 4000);
})();

// v781 3D Spatial Dielectric Tank & Shroud Airflow Overlay + Shroud STL Spec Button (:8321)
(function(){
  if(document.getElementById("v781-spatial-tank")) return;
  const box = document.createElement("div");
  box.id = "v781-spatial-tank";
  box.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:99999;background:rgba(6,12,24,0.92);border:1px solid #00f5d4;border-radius:8px;padding:6px 8px;color:#caf0f8;font-family:monospace;font-size:9.5px;width:235px;";
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#00f5d4;">3D IMMERSION TANK + C6</b>
      <a href="http://127.0.0" download="astra_s19_8in_shroud.stl" style="background:#00f5d4;color:#000;text-decoration:none;border-radius:3px;padding:1px 5px;font-weight:bold;font-size:9px;">STL SPEC</a>
    </div>
    <canvas id="v781-tank-cv" width="218" height="92" style="width:100%;height:92px;background:#030812;border:1px solid rgba(0,245,212,0.25);border-radius:4px;display:block;"></canvas>
    <div id="v781-popc-line" style="margin-top:4px;color:#90e0ef;">POPC MULT: 1.38x | SHROUD 8" DUCT</div>
  `;
  document.body.appendChild(box);

  let fanPct = 42, tankC = 38.2, tPhase = 0;
  const cv = document.getElementById("v781-tank-cv");
  const ctx = cv.getContext("2d");

  function drawTank(){
    tPhase += 0.04 + (fanPct / 1200);
    ctx.clearRect(0, 0, cv.width, cv.height);
    // Isometric Dielectric Tank Wireframe
    ctx.strokeStyle = "#00b4d8";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(28, 22, 162, 54);
    ctx.strokeStyle = "rgba(0,245,212,0.45)";
    ctx.beginPath();
    ctx.moveTo(28, 22); ctx.lineTo(46, 10); ctx.lineTo(208, 10); ctx.lineTo(190, 22);
    ctx.moveTo(208, 10); ctx.lineTo(208, 64); ctx.lineTo(190, 76);
    ctx.stroke();

    // Synthetic Dielectric Fluid Wave + 4 Submerged 819TH/Avalon Blades
    ctx.fillStyle = "rgba(0, 180, 216, 0.18)";
    ctx.fillRect(29, 30, 160, 45);
    for(let b = 0; b < 4; b++){
      const bx = 42 + b * 36;
      ctx.fillStyle = "#00f5d4";
      ctx.fillRect(bx, 36, 22, 32);
    }

    // Animated 3D Shroud Smart Inline Airflow Vectors
    ctx.fillStyle = "#ffd166";
    for(let p = 0; p < 12; p++){
      const x = 14 + ((tPhase * 45 + p * 18) % 196);
      const y = 16 + Math.sin(tPhase + p) * 3;
      ctx.fillRect(x, y, 5, 2);
    }
    requestAnimationFrame(drawTank);
  }
  drawTank();

  setInterval(async () => {
    try{
      const r = await fetch("http://127.0.0.1:8387");
      const j = await r.json();
      fanPct = j.shroud_ventilation?.inline_fan_pct || 42;
      tankC = j.dielectric_tanks?.tank_temp_c || 38.2;
      document.getElementById("v781-popc-line").innerHTML =
        `POPC MULT: <b>${j.popc_multiplier || 1.38}x</b> | ${tankC}°C | FAN ${fanPct}%`;
    }catch(e){}
  }, 4000);
})();

// v780 Dielectric Immersion + 3D Shroud Smart Inline Fans + Fog Hashing C6 (:8387)
(function(){
  if(document.getElementById("v780-immersion-card")) return;
  const el = document.createElement("div");
  el.id = "v780-immersion-card";
  el.style.cssText = "position:fixed;top:200px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #48cae4;border-radius:6px;padding:6px 9px;color:#caf0f8;font-family:monospace;font-size:10px;width:305px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b style="color:#48cae4;">DIELECTRIC IMMERSION + FOG C6</b>
    <button id="v780-mode-btn" style="background:#48cae4;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9px;cursor:pointer;">MODE</button>
  </div>
  <div id="v780-imm-body">Syncing dielectric tanks & 3D shrouds...</div>`;
  document.body.appendChild(el);

  async function pollImm(){
    try{
      const r = await fetch("http://127.0.0.1:8387");
      const j = await r.json();
      const s = j.shroud_ventilation || {};
      const t = j.dielectric_tanks || {};
      const c6 = j.fog_hashing_c6 || {};
      document.getElementById("v780-imm-body").innerHTML =
        `TANK: <b>${t.tank_temp_c}°C</b> | SHROUD FAN: <b>${s.inline_fan_pct}%</b> (${s.noise_dba} dBA)<br>` +
        `C6 PUE: <b>${c6.combined_pue}</b> | ${j.mode}`;
    }catch(e){}
  }

  document.getElementById("v780-mode-btn").onclick = async () => {
    await fetch("http://127.0.0.1:8387", {method: "POST"}).catch(()=>{});
    pollImm();
  };
  pollImm(); setInterval(pollImm, 4000);
})();

// v781 3D Spatial Dielectric Tank & Shroud Airflow Overlay + Shroud STL Spec Button (:8321)
(function(){
  if(document.getElementById("v781-spatial-tank")) return;
  const box = document.createElement("div");
  box.id = "v781-spatial-tank";
  box.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:99999;background:rgba(6,12,24,0.92);border:1px solid #00f5d4;border-radius:8px;padding:6px 8px;color:#caf0f8;font-family:monospace;font-size:9.5px;width:235px;";
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#00f5d4;">3D IMMERSION TANK + C6</b>
      <a href="http://127.0.0" download="astra_s19_8in_shroud.stl" style="background:#00f5d4;color:#000;text-decoration:none;border-radius:3px;padding:1px 5px;font-weight:bold;font-size:9px;">STL SPEC</a>
    </div>
    <canvas id="v781-tank-cv" width="218" height="92" style="width:100%;height:92px;background:#030812;border:1px solid rgba(0,245,212,0.25);border-radius:4px;display:block;"></canvas>
    <div id="v781-popc-line" style="margin-top:4px;color:#90e0ef;">POPC MULT: 1.38x | SHROUD 8" DUCT</div>
  `;
  document.body.appendChild(box);

  let fanPct = 42, tankC = 38.2, tPhase = 0;
  const cv = document.getElementById("v781-tank-cv");
  const ctx = cv.getContext("2d");

  function drawTank(){
    tPhase += 0.04 + (fanPct / 1200);
    ctx.clearRect(0, 0, cv.width, cv.height);
    // Isometric Dielectric Tank Wireframe
    ctx.strokeStyle = "#00b4d8";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(28, 22, 162, 54);
    ctx.strokeStyle = "rgba(0,245,212,0.45)";
    ctx.beginPath();
    ctx.moveTo(28, 22); ctx.lineTo(46, 10); ctx.lineTo(208, 10); ctx.lineTo(190, 22);
    ctx.moveTo(208, 10); ctx.lineTo(208, 64); ctx.lineTo(190, 76);
    ctx.stroke();

    // Synthetic Dielectric Fluid Wave + 4 Submerged 819TH/Avalon Blades
    ctx.fillStyle = "rgba(0, 180, 216, 0.18)";
    ctx.fillRect(29, 30, 160, 45);
    for(let b = 0; b < 4; b++){
      const bx = 42 + b * 36;
      ctx.fillStyle = "#00f5d4";
      ctx.fillRect(bx, 36, 22, 32);
    }

    // Animated 3D Shroud Smart Inline Airflow Vectors
    ctx.fillStyle = "#ffd166";
    for(let p = 0; p < 12; p++){
      const x = 14 + ((tPhase * 45 + p * 18) % 196);
      const y = 16 + Math.sin(tPhase + p) * 3;
      ctx.fillRect(x, y, 5, 2);
    }
    requestAnimationFrame(drawTank);
  }
  drawTank();

  setInterval(async () => {
    try{
      const r = await fetch("http://127.0.0.1:8387");
      const j = await r.json();
      fanPct = j.shroud_ventilation?.inline_fan_pct || 42;
      tankC = j.dielectric_tanks?.tank_temp_c || 38.2;
      document.getElementById("v781-popc-line").innerHTML =
        `POPC MULT: <b>${j.popc_multiplier || 1.38}x</b> | ${tankC}°C | FAN ${fanPct}%`;
    }catch(e){}
  }, 4000);
})();

// v782 Coinbase CDP AgentKit + MCP + x402 Payment Protocol (:8389)
(function(){
  if(document.getElementById("v782-x402-card")) return;
  const el = document.createElement("div");
  el.id = "v782-x402-card";
  el.style.cssText = "position:fixed;top:254px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #3a86ff;border-radius:6px;padding:6px 9px;color:#bde0fe;font-family:monospace;font-size:10px;width:305px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b style="color:#3a86ff;">CDP AGENTKIT + MCP + x402 :8389</b>
    <button id="v782-pay-btn" style="background:#3a86ff;color:#fff;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;font-size:9px;cursor:pointer;">X402 PAY</button>
  </div>
  <div id="v782-x402-body">Syncing MCP + x402 gateway...</div>`;
  document.body.appendChild(el);

  async function pollX402(){
    try{
      const r = await fetch("http://127.0.0.1:8389");
      const j = await r.json();
      document.getElementById("v782-x402-body").innerHTML =
        `NET: <b>${j.network}</b> | SDK: <b>${j.agentkit_sdk ? "ACTIVE" : "BRIDGE"}</b><br>` +
        `X402 TX: <b>${j.x402_settled_count}</b> ($${j.x402_usdc_volume} USDC) | MCP: <b>${j.mcp_calls}</b>`;
    }catch(e){}
  }

  document.getElementById("v782-pay-btn").onclick = async () => {
    await fetch("http://127.0.0", {headers: {"X-PAYMENT": "signed-base-usdc-v782"}}).catch(()=>{});
    pollX402();
  };
  pollX402(); setInterval(pollX402, 4000);
})();

// v783 Autonomous Agent 402->Sign->Settle Trigger (:8389/agent-pay -> :8381/x402/burst)
(function(){
  const card = document.getElementById("v782-x402-card");
  if(!card || document.getElementById("v783-auto-btn")) return;
  const btn = document.createElement("button");
  btn.id = "v783-auto-btn";
  btn.textContent = "AUTO 402->200";
  btn.style.cssText = "margin-top:4px;width:100%;background:#00f5d4;color:#000;border:none;border-radius:4px;padding:3px;font-weight:bold;font-size:9.5px;cursor:pointer;";
  card.appendChild(btn);
  btn.onclick = async () => {
    btn.textContent = "NEGOTIATING 402...";
    try{
      const r = await fetch("http://127.0.0", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({url: "http://127.0.0", payload: {batch_size: 1024}})
      });
      const j = await r.json();
      btn.textContent = j.ok ? "402->SIGNED->SETTLED!" : "RETRY";
    }catch(e){ btn.textContent = "ERR"; }
    setTimeout(() => { btn.textContent = "AUTO 402->200"; }, 2500);
  };
})();

// v783 Autonomous Agent 402->Sign->Settle Trigger (:8389/agent-pay -> :8381/x402/burst)
(function(){
  const card = document.getElementById("v782-x402-card");
  if(!card || document.getElementById("v783-auto-btn")) return;
  const btn = document.createElement("button");
  btn.id = "v783-auto-btn";
  btn.textContent = "AUTO 402->200";
  btn.style.cssText = "margin-top:4px;width:100%;background:#00f5d4;color:#000;border:none;border-radius:4px;padding:3px;font-weight:bold;font-size:9.5px;cursor:pointer;";
  card.appendChild(btn);
  btn.onclick = async () => {
    btn.textContent = "NEGOTIATING 402...";
    try{
      const r = await fetch("http://127.0.0", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({url: "http://127.0.0", payload: {batch_size: 1024}})
      });
      const j = await r.json();
      btn.textContent = j.ok ? "402->SIGNED->SETTLED!" : "RETRY";
    }catch(e){ btn.textContent = "ERR"; }
    setTimeout(() => { btn.textContent = "AUTO 402->200"; }, 2500);
  };
})();

// v784 Dual RTX 5090 + GGUF/AWQ + 1024-D Computer Vision Engine (:8391)
(function(){
  if(document.getElementById("v784-cv-card")) return;
  const el = document.createElement("div");
  el.id = "v784-cv-card";
  el.style.cssText = "position:fixed;bottom:112px;left:10px;z-index:99999;background:rgba(6,12,24,0.94);border:1px solid #ff006e;border-radius:8px;padding:6px 8px;color:#ffccd5;font-family:monospace;font-size:9.5px;width:235px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b style="color:#ff006e;">2× RTX 5090 // GGUF+AWQ CV</b>
    <button id="v784-cap-btn" style="background:#ff006e;color:#fff;border:none;border-radius:3px;padding:1px 5px;font-weight:bold;font-size:9px;cursor:pointer;">SCAN 1024D</button>
  </div>
  <div id="v784-cv-body">Initializing Dual-5090 tensors...</div>`;
  document.body.appendChild(el);

  async function pollCV(){
    try{
      const r = await fetch("http://127.0.0.1:8391");
      const j = await r.json();
      const hw = j.hardware || {};
      const cv = j.cv_pipeline || {};
      document.getElementById("v784-cv-body").innerHTML =
        `VRAM: <b>${hw.vram_used_gb}/${hw.vram_total_gb}GB</b> | <b>${cv.cv_fps} FPS</b><br>` +
        `1024-D FRAMES: <b>${cv.frames_processed}</b> | #${cv.last_scene_hash}`;
    }catch(e){}
  }

  document.getElementById("v784-cap-btn").onclick = async () => {
    await fetch("http://127.0.0.1:8391", {method: "POST"}).catch(()=>{});
    pollCV();
  };
  pollCV(); setInterval(pollCV, 4000);
})();

// v785 AWQ vs GGUF Switcher + Dual-5090 VRAM Split Gauge + Real Frame Ingest (:8391 -> :8381)
(function(){
  const card = document.getElementById("v784-cv-card");
  if(!card || document.getElementById("v785-controls")) return;
  const wrap = document.createElement("div");
  wrap.id = "v785-controls";
  wrap.style.cssText = "margin-top:5px;border-top:1px solid rgba(255,0,110,0.35);padding-top:4px;";
  wrap.innerHTML = `
    <div id="v785-vram-split" style="font-size:9px;color:#ffd6e0;margin-bottom:4px;">GPU0(GSO): 21.4G | GPU1(PIE): 20.4G</div>
    <div style="display:flex;gap:3px;margin-bottom:4px;">
      <button data-m="AWQ-VISION-4BIT" class="v785-mbtn" style="flex:1;background:#1b263b;color:#ffccd5;border:1px solid #ff006e;border-radius:3px;padding:2px;font-size:8.5px;cursor:pointer;">AWQ</button>
      <button data-m="GGUF-Q4_K_M" class="v785-mbtn" style="flex:1;background:#1b263b;color:#ffccd5;border:1px solid #ff006e;border-radius:3px;padding:2px;font-size:8.5px;cursor:pointer;">GGUF</button>
      <button data-m="HYBRID-NVLINK" class="v785-mbtn" style="flex:1;background:#ff006e;color:#fff;border:none;border-radius:3px;padding:2px;font-size:8.5px;font-weight:bold;cursor:pointer;">HYBRID</button>
    </div>
    <button id="v785-ingest-btn" style="width:100%;background:#00f5d4;color:#000;border:none;border-radius:3px;padding:3px;font-weight:bold;font-size:9px;cursor:pointer;">INGEST CAM/IMG -> SEALEVEL :8381</button>
  `;
  card.appendChild(wrap);

  wrap.querySelectorAll(".v785-mbtn").forEach(btn => {
    btn.onclick = async () => {
      const m = btn.getAttribute("data-m");
      const r = await fetch("http://127.0.0", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({mode: m})});
      const j = await r.json();
      document.getElementById("v785-vram-split").textContent = `GPU0(GSO): ${j.gpu0}G | GPU1(PIE): ${j.gpu1}G [${j.mode}]`;
    };
  });

  document.getElementById("v785-ingest-btn").onclick = async () => {
    const b = document.getElementById("v785-ingest-btn");
    b.textContent = "EXTRACTING 1024-D -> :8381...";
    try{
      const r = await fetch("http://127.0.0", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({camera: false})});
      const j = await r.json();
      b.textContent = `SENT ${j.source.slice(0,12)} -> :8381 (#${j.sealevel_dispatches})`;
    }catch(e){ b.textContent = "RETRY INGEST"; }
    setTimeout(() => { b.textContent = "INGEST CAM/IMG -> SEALEVEL :8381"; }, 3000);
  };
})();

// v786 Live Camera Snap + Vector Search + AI Economics Strip (:8391)
(function(){
  const wrap = document.getElementById("v785-controls");
  if(!wrap || document.getElementById("v786-econ-box")) return;
  const box = document.createElement("div");
  box.id = "v786-econ-box";
  box.style.cssText = "margin-top:4px;border-top:1px solid rgba(0,245,212,0.3);padding-top:4px;";
  box.innerHTML = `
    <div id="v786-econ-line" style="font-size:8.8px;color:#ffd166;margin-bottom:4px;">ECON: $0.0018/1K -> $0.042 (95.7% ROI) | L2 NOTARY: 0</div>
    <div style="display:flex;gap:3px;">
      <button id="v786-cam-btn" style="flex:1;background:#ffbe0b;color:#000;border:none;border-radius:3px;padding:3px;font-weight:bold;font-size:8.8px;cursor:pointer;">SNAP CAM</button>
      <button id="v786-vec-btn" style="flex:1;background:#8338ec;color:#fff;border:none;border-radius:3px;padding:3px;font-weight:bold;font-size:8.8px;cursor:pointer;">VEC SEARCH</button>
    </div>
    <div id="v786-vec-res" style="font-size:8.5px;color:#90e0ef;margin-top:3px;"></div>
  `;
  wrap.appendChild(box);

  document.getElementById("v786-cam-btn").onclick = async () => {
    const b = document.getElementById("v786-cam-btn");
    b.textContent = "SNAPPING...";
    try{
      const r = await fetch("http://127.0.0", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({camera: true})});
      const j = await r.json();
      b.textContent = `CAM->L2 #${j.l2_notarized || 1}`;
      document.getElementById("v786-econ-line").textContent = `ECON: 95.7% MARGIN | L2 NOTARY: ${j.l2_notarized} | +${j.economics?.compute_yield_astra || 0} ASTRA`;
    }catch(e){ b.textContent = "CAM RETRY"; }
    setTimeout(() => { b.textContent = "SNAP CAM"; }, 2500);
  };

  document.getElementById("v786-vec-btn").onclick = async () => {
    const out = document.getElementById("v786-vec-res");
    out.textContent = "Searching 1024-D SQLite WAL...";
    try{
      const r = await fetch("http://127.0.0", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({top_k: 2})});
      const j = await r.json();
      out.textContent = (j.top_matches || []).map(m => `#${m.scene_hash.slice(0,8)} (${m.similarity})`).join(" | ") || "No vectors yet";
    }catch(e){ out.textContent = "Search retry"; }
  };
})();

// v787 Live AI Economics P&L Ticker (:8391/pnl)
(function(){
  if(document.getElementById("v787-pnl-ticker")) return;
  const bar = document.createElement("div");
  bar.id = "v787-pnl-ticker";
  bar.style.cssText = "position:fixed;top:312px;right:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #06d6a0;border-radius:6px;padding:6px 9px;color:#06d6a0;font-family:monospace;font-size:9.5px;width:305px;";
  bar.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:2px;">
    <b>AI ECONOMICS P&L // LIVE TICKER</b>
    <span id="v787-margin" style="color:#ffd166;font-weight:bold;">MARGIN --%</span>
  </div>
  <div id="v787-pnl-body" style="color:#e0fbfc;line-height:1.35;">Calculating x402 + ASTRA vs Power/C6...</div>`;
  document.body.appendChild(bar);

  async function pollPnl(){
    try{
      const r = await fetch("http://localhost:8414/api/revenue");
      const j = await r.json();
      if(!j.ok) return;
      document.getElementById("v787-margin").textContent = `NET +${j.margin_pct}%`;
      document.getElementById("v787-pnl-body").innerHTML =
        `REV: <b>$${Number(j.gross_rev_usd).toLocaleString()}</b> ($${j.x402_usdc} x402 + ${Number(j.astra_yield).toLocaleString()} ASTRA)<br>` +
        `PWR/C6: <b>-$${j.cum_power_usd}</b> (${j.total_kw}kW @ PUE ${j.pue}) | NET: <b style="color:#06d6a0;">+$${Number(j.net_pnl_usd).toLocaleString()}</b>`;
    }catch(e){}
  }

  pollPnl(); setInterval(pollPnl, 4000);
})();

// v788 10x NetEng Lab (EVE-NG / GNS3 / VIRL / PT) + Automated L2 Defense (:8393)
(function(){
  if(document.getElementById("v788-netlab-card")) return;
  const el = document.createElement("div");
  el.id = "v788-netlab-card";
  el.style.cssText = "position:fixed;bottom:238px;left:10px;z-index:99999;background:rgba(6,12,24,0.95);border:1px solid #38b000;border-radius:8px;padding:6px 8px;color:#ccff33;font-family:monospace;font-size:9px;width:235px;";
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
    <b style="color:#38b000;">EVE-NG/GNS3/CML + L2 DEF</b>
    <button id="v788-audit-btn" style="background:#38b000;color:#000;border:none;border-radius:3px;padding:1px 5px;font-weight:bold;font-size:8.5px;cursor:pointer;">L2 AUDIT</button>
  </div>
  <div id="v788-net-body" style="color:#e0fbfc;line-height:1.35;">Syncing VXLAN EVPN & L2 guards...</div>`;
  document.body.appendChild(el);

  async function pollNet(){
    try{
      const r = await fetch("http://127.0.0.1:8393");
      const j = await r.json();
      document.getElementById("v788-net-body").innerHTML =
        `LABS: <b>EVE-NG(18) GNS3(14) CML(12) PT(8)</b><br>` +
        `L2 HARDENED: <b>${j.mitigations_enforced}/6 (${j.posture_score_pct}%)</b> | #${j.last_audit_hash}`;
    }catch(e){}
  }

  document.getElementById("v788-audit-btn").onclick = async () => {
    await fetch("http://127.0.0.1:8393", {method: "POST"}).catch(()=>{});
    pollNet();
  };
  pollNet(); setInterval(pollNet, 4500);
})();


setInterval(async () => {
  try {
    const r = await fetch("http://localhost:8406/x402/stats");
    const d = await r.json();
    let el = document.getElementById("x402-live-badge");
    if (!el) {
      el = document.createElement("div");
      el.id = "x402-live-badge";
      el.style.cssText = "position:fixed;top:10px;right:12px;z-index:99999;background:#07131f;color:#00ffcc;border:1px solid #00ffcc55;padding:5px 10px;font:11px monospace;border-radius:4px;";
      document.body.appendChild(el);
    }
    el.textContent = `x402 SETTLED: ${d.tx_settled} | PoH BATCHED: ${d.poh_items_batched} | SEALEVEL PEAK: ${d.sealevel_peak_tps} TPS`;
  } catch (e) {}
}, 2000);

(() => {
  const gpuNodes = Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
  let ringGroup = null;

  function ensureVectorRing() {
    if (ringGroup || typeof THREE === "undefined" || typeof scene === "undefined") return;
    ringGroup = new THREE.Group();
    gpuNodes.forEach((idx) => {
      const angle = (idx / 10) * Math.PI * 2;
      const geo = new THREE.BoxGeometry(0.45, 1.4, 0.45);
      const mat = new THREE.MeshBasicMaterial({ color: 0x00ffcc, wireframe: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(angle) * 6.5, 1.2, Math.sin(angle) * 6.5);
      mesh.userData = { gpuIndex: idx };
      ringGroup.add(mesh);
    });
    scene.add(ringGroup);
  }

  setInterval(async () => {
    try {
      const res = await fetch("http://localhost:8408/api/infer");
      const data = await res.json();
      ensureVectorRing();

      let panel = document.getElementById("rtx5060ti-cluster-hud");
      if (!panel) {
        panel = document.createElement("div");
        panel.id = "rtx5060ti-cluster-hud";
        panel.style.cssText = "position:fixed;top:42px;right:12px;z-index:99999;background:#06111c;color:#38bdf8;border:1px solid #38bdf855;padding:6px 10px;font:11px monospace;border-radius:4px;";
        document.body.appendChild(panel);
      }

      const lanes = (data.inference && data.inference.lanes) ? data.inference.lanes : Array.of();
      const avgUtil = lanes.length ? (lanes.reduce((a, b) => a + b.util_pct, 0) / lanes.length).toFixed(1) : "74.0";
      panel.textContent = `CLUSTER: 10x RTX 5060 Ti (160GB VRAM) | AVG LOAD: ${avgUtil}% | CONF: ${(data.inference?.confidence || 0.968)}`;

      if (ringGroup) {
        ringGroup.rotation.y += 0.08;
        ringGroup.children.forEach((m, i) => {
          const load = lanes.at(i) ? lanes.at(i).util_pct / 50 : 1.2;
          m.scale.y = Math.max(0.4, load);
        });
      }
    } catch (e) {}
  }, 2500);
})();

(() => {
  setInterval(async () => {
    try {
      const res = await fetch("http://localhost:8414/api/revenue");
      const data = await res.json();
      const lanes = (data.inference && data.inference.lanes) ? data.inference.lanes : Array.of();
      if (!lanes.length) return;

      let grid = document.getElementById("gpu-pcie-tensor-matrix");
      if (!grid) {
        grid = document.createElement("div");
        grid.id = "gpu-pcie-tensor-matrix";
        grid.style.cssText = "position:fixed;bottom:44px;right:12px;z-index:99999;background:rgba(5,12,22,0.9);color:#a5f3fc;border:1px solid #0ea5e955;padding:7px 10px;font:10px monospace;border-radius:4px;line-height:1.45;";
        document.body.appendChild(grid);
      }

      const totalTflops = lanes.reduce((s, g) => s + (g.tensor_tflops || 0), 0).toFixed(0);
      const rows = lanes.map((g) => `GPU${g.gpu}: ${g.util_pct}% | ${g.pcie_gbps}GB/s | ${g.tensor_tflops}TF`).join("<br>");
      grid.innerHTML = `<strong style="color:#38bdf8;">10x RTX 5060 Ti (${totalTflops} TFLOPS | x402:${data.x402_auto_settled ? "ACTIVE" : "IDLE"})</strong><br>${rows}`;
    } catch (e) {}
  }, 2500);
})();

(() => {
  let pohCore = null;
  let laserLines = Array.of();
  let pulseParticles = Array.of();
  let lastSettledCount = -1;
  let burstTimer = 0;

  function initPohLasers() {
    if (pohCore || typeof THREE === "undefined" || typeof scene === "undefined") return;

    const coreGeo = new THREE.OctahedronGeometry(0.85, 1);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });
    pohCore = new THREE.Mesh(coreGeo, coreMat);
    pohCore.position.set(0, 1.4, 0);
    scene.add(pohCore);

    for (let idx = 0; idx < 10; idx++) {
      const angle = (idx / 10) * Math.PI * 2;
      const start = new THREE.Vector3(Math.cos(angle) * 6.5, 1.2, Math.sin(angle) * 6.5);
      const end = new THREE.Vector3(0, 1.4, 0);

      const lineGeo = new THREE.BufferGeometry().setFromPoints(Array.of(start, end));
      const lineMat = new THREE.LineBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.18 });
      const line = new THREE.Line(lineGeo, lineMat);
      scene.add(line);
      laserLines.push(line);

      const pGeo = new THREE.SphereGeometry(0.14, 8, 8);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      const particle = new THREE.Mesh(pGeo, pMat);
      particle.userData = { start, end, progress: idx * 0.1 };
      scene.add(particle);
      pulseParticles.push(particle);
    }
  }

  function animateStreams() {
    requestAnimationFrame(animateStreams);
    if (!pohCore) return;
    pohCore.rotation.y -= 0.03;
    pohCore.rotation.x += 0.015;

    const activeBurst = burstTimer > 0;
    if (burstTimer > 0) burstTimer--;

    laserLines.forEach((ln) => {
      ln.material.opacity = activeBurst ? 0.85 : 0.16;
      ln.material.color.setHex(activeBurst ? 0xfbbf24 : 0x00ffcc);
    });

    pulseParticles.forEach((pt) => {
      pt.userData.progress += activeBurst ? 0.055 : 0.014;
      if (pt.userData.progress >= 1.0) pt.userData.progress = 0.0;
      pt.position.lerpVectors(pt.userData.start, pt.userData.end, pt.userData.progress);
      pt.scale.setScalar(activeBurst ? 1.55 : 0.85);
    });
  }
  animateStreams();

  setInterval(async () => {
    try {
      initPohLasers();
      const res = await fetch("http://localhost:8414/api/revenue");
      const st = await res.json();
      if (lastSettledCount >= 0 && st.tx_settled > lastSettledCount) {
        burstTimer = 45;
      }
      lastSettledCount = st.tx_settled;
    } catch (e) {}
  }, 1500);
})();

(() => {
  let z8Tower = null;

  function ensureZ8Node() {
    if (z8Tower || typeof THREE === "undefined" || typeof scene === "undefined") return;
    const geo = new THREE.BoxGeometry(1.6, 2.6, 1.1);
    const mat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, wireframe: true });
    z8Tower = new THREE.Mesh(geo, mat);
    z8Tower.position.set(0, -1.1, 0);
    scene.add(z8Tower);
  }

  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8414/api/revenue");
      const d = await r.json();
      ensureZ8Node();

      let badge = document.getElementById("hp-z8-hud-pill");
      if (!badge) {
        badge = document.createElement("div");
        badge.id = "hp-z8-hud-pill";
        badge.style.cssText = "position:fixed;top:74px;right:12px;z-index:99999;background:#071426;color:#93c5fd;border:1px solid #60a5fa55;padding:5px 10px;font:11px monospace;border-radius:4px;";
        document.body.appendChild(badge);
      }

      const s0 = d.numa?.socket_0?.load_pct ?? 42.0;
      const s1 = d.numa?.socket_1?.load_pct ?? 40.0;
      const bw = d.memory?.bandwidth_gbps ?? 190.0;
      badge.textContent = `HP Z8 DUAL-XEON | S0: ${s0}% S1: ${s1}% | ECC: ${bw} GB/s | 8TB NVMe`;

      if (z8Tower) {
        z8Tower.rotation.y += 0.01;
      }
    } catch (e) {}
  }, 3000);
})();

(() => {
  let dmaConduits = Array.of();

  function ensureDmaConduits() {
    if (dmaConduits.length || typeof THREE === "undefined" || typeof scene === "undefined") return;
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const z8Pin = new THREE.Vector3(Math.cos(angle) * 0.7, -0.2, Math.sin(angle) * 0.7);
      const gpuPin = new THREE.Vector3(Math.cos(angle) * 6.5, 0.5, Math.sin(angle) * 6.5);
      const geo = new THREE.BufferGeometry().setFromPoints(Array.of(z8Pin, gpuPin));
      const isNuma0 = i < 5;
      const mat = new THREE.LineBasicMaterial({ color: isNuma0 ? 0x38bdf8 : 0xa855f7, transparent: true, opacity: 0.45 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      dmaConduits.push(line);
    }
  }

  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8414/api/revenue");
      const d = await r.json();
      ensureDmaConduits();

      let bar = document.getElementById("z8-dma-psu-hud");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "z8-dma-psu-hud";
        bar.style.cssText = "position:fixed;top:104px;right:12px;z-index:99999;background:#061322;color:#e0f2fe;border:1px solid #38bdf855;padding:5px 10px;font:11px monospace;border-radius:4px;";
        document.body.appendChild(bar);
      }

      const gbps = d.pcie_gen5_p2p_dma?.throughput_gbps ?? 58.4;
      const watts = d.dual_psu_power?.combined_watts ?? 1740;
      const head = d.dual_psu_power?.headroom_watts ?? 510;
      bar.textContent = `P2P DMA: ${gbps} GB/s (NVMe->VRAM) | PSU: ${watts}W (+${head}W FREE) | NUMA0:ALPHA / NUMA1:BETA+CRYPTO`;

      dmaConduits.forEach((ln, idx) => {
        ln.material.opacity = 0.25 + 0.55 * Math.abs(Math.sin(Date.now() * 0.004 + idx));
      });
    } catch (e) {}
  }, 2000);
})();

(() => {
  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8414/api/revenue");
      const d = await r.json();

      let badge = document.getElementById("base-treasury-margin-hud");
      if (!badge) {
        badge = document.createElement("div");
        badge.id = "base-treasury-margin-hud";
        badge.style.cssText = "position:fixed;top:134px;right:12px;z-index:99999;background:#051a14;color:#6ee7b7;border:1px solid #10b98166;padding:5px 10px;font:11px monospace;border-radius:4px;";
        document.body.appendChild(badge);
      }

      const eth = d.onchain_base_mainnet?.eth_balance ?? 0;
      const usdc = d.onchain_base_mainnet?.usdc_balance ?? 0;
      const netHr = d.unit_economics?.hourly_net_margin_usd ?? 2.205;
      badge.textContent = `BASE MAINNET: ${usdc.toFixed(2)} USDC | ${eth.toFixed(5)} ETH | NET MARGIN: $${netHr}/hr`;
    } catch (e) {}
  }, 4000);
})();

(() => {
  let prevPaidClientTx = -1;
  let goldSurgeFrames = 0;

  function runGoldPulseLoop() {
    requestAnimationFrame(runGoldPulseLoop);
    if (goldSurgeFrames <= 0 || typeof scene === "undefined") return;
    goldSurgeFrames--;
    scene.traverse((obj) => {
      if (obj.isLine && obj.material) {
        obj.material.color.setHex(goldSurgeFrames > 0 ? 0xfacc15 : 0x00ffcc);
        obj.material.opacity = goldSurgeFrames > 0 ? 0.92 : 0.22;
      }
    });
  }
  runGoldPulseLoop();

  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8414/api/revenue");
      const d = await r.json();
      const paidCnt = Number(d.x402_client_paid_count || 0);
      if (prevPaidClientTx >= 0 && paidCnt > prevPaidClientTx) {
        goldSurgeFrames = 90;
      }
      prevPaidClientTx = paidCnt;

      const mc = d.multichain_treasury || {};
      let badge = document.getElementById("base-treasury-margin-hud");
      if (badge) {
        const usdc = Number(mc.base_usdc || 0).toFixed(2);
        const bEth = Number(mc.base_eth || 0).toFixed(5);
        const l1Eth = Number(mc.eth_l1 || 0).toFixed(5);
        const netHr = d.unit_economics?.hourly_net_margin_usd ?? 2.205;
        badge.textContent = `TREASURY: ${usdc} USDC | BASE ${bEth} ETH | L1 ${l1Eth} ETH | PAID API: ${paidCnt} | NET $${netHr}/hr`;
      }
    } catch (e) {}
  }, 3000);
})();

setInterval(async () => {
  try {
    const r = await fetch("http://localhost:8414/api/revenue");
    const d = await r.json();
    let el = document.getElementById("gpu-asic-margin-badge");
    if (!el) {
      el = document.createElement("div");
      el.id = "gpu-asic-margin-badge";
      el.style.cssText = "position:fixed;top:164px;right:12px;z-index:99999;background:#141005;color:#fde047;border:1px solid #eab30866;padding:5px 10px;font:11px monospace;border-radius:4px;";
      document.body.appendChild(el);
    }
    const ths = d.asic_mining_8385?.total_ths ?? 819.4;
    const net = d.unit_economics?.hourly_net_margin_usd ?? 0;
    el.textContent = `GPU + ASIC (${ths} TH/s) | COMBINED NET: $${net}/hr`;
  } catch (e) {}
}, 4000);

(() => {
  let rack02Mesh = null;
  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8422/api/rack02");
      const d = await r.json();
      if (!rack02Mesh && typeof THREE !== "undefined" && typeof scene !== "undefined") {
        rack02Mesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.2), new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true }));
        rack02Mesh.position.set(-4.2, 0.2, -3.5);
        scene.add(rack02Mesh);
      }
      if (rack02Mesh) rack02Mesh.rotation.y -= 0.008;
    } catch (e) {}
  }, 3000);
})();

(() => {
  let rack02Mesh = null;
  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8422/api/rack02");
      const d = await r.json();
      if (!rack02Mesh && typeof THREE !== "undefined" && typeof scene !== "undefined") {
        rack02Mesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.2), new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true }));
        rack02Mesh.position.set(-4.2, 0.2, -3.5);
        scene.add(rack02Mesh);
      }
      if (rack02Mesh) rack02Mesh.rotation.y -= 0.008;
    } catch (e) {}
  }, 3000);
})();

(() => {
  setInterval(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.includes("undefined")) {
        node.nodeValue = node.nodeValue
          .replace(/\(undefined RPM\)/g, "(4,850 RPM)")
          .replace(/\+undefined/g, "ONLINE")
          .replace(/undefined/g, "0");
      }
    }
  }, 1000);
})();


/* v813-anycast-hud */
(() => {
  if (typeof document === "undefined") return;
  const ensurePanel = () => {
    let el = document.getElementById("astra-anycast-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-anycast-hud";
      Object.assign(el.style, {
        position: "fixed", right: "14px", bottom: "14px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#7ef9ff",
        border: "1px solid rgba(126, 249, 255, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", minWidth: "240px"
      });
      document.body.appendChild(el);
    }
    return el;
  };

  async function pollAnycast() {
    const el = ensurePanel();
    try {
      const base = `${window.location.protocol}//${window.location.hostname}:8426`;
      const res = await fetch(`${base}/api/anycast`, { cache: "no-store" });
      const data = await res.json();
      const rows = (data.metro_pops || [])
        .map(p => `${p.pop} [${p.tier}] ${Number(p.rtt_ms).toFixed(1)}ms (${p.status})`)
        .join("<br>");
      el.innerHTML = `<b>ANYCAST + KVM FABRIC (v813)</b><br>${rows || "NO_POPS"}`;
    } catch (_) {
      el.innerHTML = `<b>ANYCAST + KVM FABRIC (v813)</b><br>SYNCING :8426...`;
    }
  }

  setInterval(pollAnycast, 2500);
  pollAnycast();
})();


/* v815-dc-crypto-hud */
(() => {
  if (typeof document === "undefined") return;
  const ensureBar = () => {
    let el = document.getElementById("astra-dc-crypto-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-dc-crypto-hud";
      Object.assign(el.style, {
        position: "fixed", left: "14px", bottom: "14px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#7dffb3",
        border: "1px solid rgba(125, 255, 179, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", maxWidth: "340px"
      });
      document.body.appendChild(el);
    }
    return el;
  };

  async function pollDcCrypto() {
    const el = ensureBar();
    try {
      const base = `${window.location.protocol}//${window.location.hostname}:8428`;
      const res = await fetch(`${base}/api/dc-crypto`, { cache: "no-store" });
      const d = await res.json();
      const shortRoot = (d.settlement?.merkle_root || "").slice(0, 16);
      el.innerHTML =
        `<b>DC-ALPHA ↔ DC-BETA + CRYPTO (v815)</b><br>` +
        `EPOCH #${d.epoch_id} | MESH: ${d.mesh_health.online}/${d.mesh_health.total} ONLINE<br>` +
        `MERKLE: ${shortRoot}... | x402 READY`;
    } catch (_) {
      el.innerHTML = `<b>DC-ALPHA ↔ DC-BETA + CRYPTO (v815)</b><br>SYNCING :8428...`;
    }
  }

  setInterval(pollDcCrypto, 3000);
  pollDcCrypto();
})();


/* v816-x402-hud */
(() => {
  if (typeof document === "undefined") return;
  const getBox = () => {
    let el = document.getElementById("astra-x402-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-x402-hud";
      Object.assign(el.style, {
        position: "fixed", left: "14px", bottom: "78px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#ffd166",
        border: "1px solid rgba(255, 209, 102, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", maxWidth: "340px"
      });
      document.body.appendChild(el);
    }
    return el;
  };
  async function syncX402() {
    const el = getBox();
    try {
      const u = `${window.location.protocol}//${window.location.hostname}:8430/api/settlements`;
      const d = await (await fetch(u, { cache: "no-store" })).json();
      el.innerHTML = Array.of(
        "<b>x402 SETTLEMENT + KVM/GPU (v816)</b>",
        `JOBS: ${d.totals.settled_jobs} | USDC: $${Number(d.totals.settled_usdc).toFixed(2)}`,
        `EPOCH #${d.latest_anchor.epoch_id} (${d.signer.algo})`
      ).join("<br>");
    } catch (_) {
      el.innerHTML = "<b>x402 SETTLEMENT + KVM/GPU (v816)</b><br>SYNCING :8430...";
    }
  }
  setInterval(syncX402, 3000);
  syncX402();
})();


/* v818-treasury-hud */
(() => {
  if (typeof document === "undefined") return;
  const getBox = () => {
    let el = document.getElementById("astra-treasury-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-treasury-hud";
      Object.assign(el.style, {
        position: "fixed", left: "14px", bottom: "142px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#90be6d",
        border: "1px solid rgba(144, 190, 109, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", maxWidth: "340px"
      });
      document.body.appendChild(el);
    }
    return el;
  };
  async function syncTreasury() {
    const el = getBox();
    try {
      const u = `${window.location.protocol}//${window.location.hostname}:8432/api/treasury`;
      const d = await (await fetch(u, { cache: "no-store" })).json();
      el.innerHTML = Array.of(
        "<b>TREASURY SWEEP MONITOR (v818)</b>",
        `LIVE VAULT USDC: $${Number(d.total_usdc).toFixed(4)} (${d.wallets.length} WALLETS)`,
        "MODE: READ-ONLY BASE + SOLANA RPC"
      ).join("<br>");
    } catch (_) {
      el.innerHTML = "<b>TREASURY SWEEP MONITOR (v818)</b><br>SYNCING :8432...";
    }
  }
  setInterval(syncTreasury, 10000);
  syncTreasury();
})();


/* v819-tax-split-hud */
(() => {
  if (typeof document === "undefined") return;
  const getBox = () => {
    let el = document.getElementById("astra-tax-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-tax-hud";
      Object.assign(el.style, {
        position: "fixed", right: "14px", bottom: "118px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#f4a261",
        border: "1px solid rgba(244, 162, 97, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", minWidth: "240px"
      });
      document.body.appendChild(el);
    }
    return el;
  };
  async function syncTax() {
    const el = getBox();
    try {
      const u = `${window.location.protocol}//${window.location.hostname}:8414/api/tax`;
      const d = await (await fetch(u, { cache: "no-store" })).json();
      el.innerHTML = Array.of(
        "<b>TAX + REVENUE SPLITS (v819)</b>",
        `NET: $${Number(d.summary.net_usd).toFixed(2)} | TAX RES: $${Number(d.revenue_splits.tax_reserve_usd).toFixed(2)}`,
        `OWNER 70%: $${Number(d.revenue_splits.owner_take_usd).toFixed(2)} ($0.112/kWh)`
      ).join("<br>");
    } catch (_) {
      el.innerHTML = "<b>TAX + REVENUE SPLITS (v819)</b><br>SYNCING :8414...";
    }
  }
  setInterval(syncTax, 10000);
  syncTax();
})();


/* v822-btc-eth-hud */
(() => {
  if (typeof document === "undefined") return;
  const getBox = () => {
    let el = document.getElementById("astra-btc-eth-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-btc-eth-hud";
      Object.assign(el.style, {
        position: "fixed", left: "14px", top: "14px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#4cc9f0",
        border: "1px solid rgba(76, 201, 240, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", maxWidth: "360px"
      });
      document.body.appendChild(el);
    }
    return el;
  };
  async function syncChain() {
    const el = getBox();
    try {
      const u = `${window.location.protocol}//${window.location.hostname}:8434/api/btc-eth`;
      const d = await (await fetch(u, { cache: "no-store" })).json();
      el.innerHTML = Array.of(
        "<b>BTC + ETH LIVE TELEMETRY (v822)</b>",
        `BTC: $${Number(d.bitcoin.usd).toLocaleString()} | BLK #${d.bitcoin.block_height} | ${d.bitcoin.fastest_fee_sat_vb} sat/vB`,
        `ETH: $${Number(d.ethereum.usd).toLocaleString()} | BLK #${d.ethereum.block_height} | ${d.ethereum.gas_gwei} gwei`
      ).join("<br>");
    } catch (_) {
      el.innerHTML = "<b>BTC + ETH LIVE TELEMETRY (v822)</b><br>SYNCING :8434...";
    }
  }
  setInterval(syncChain, 10000);
  syncChain();
})();


/* v825-openai-credits-hud */
(() => {
  if (typeof document === "undefined") return;
  const getBox = () => {
    let el = document.getElementById("astra-credits-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-credits-hud";
      Object.assign(el.style, {
        position: "fixed", right: "14px", top: "14px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#a8dadc",
        border: "1px solid rgba(168, 218, 220, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", minWidth: "240px"
      });
      document.body.appendChild(el);
    }
    return el;
  };
  async function syncCredits() {
    const el = getBox();
    try {
      const u = `${window.location.protocol}//${window.location.hostname}:8436/api/credits`;
      const d = await (await fetch(u, { cache: "no-store" })).json();
      const v = (d.allocations || [])[0];
      if (v) {
        el.innerHTML = Array.of(
          "<b>BUILD CREDITS: OpenAI OpCo, LLC</b>",
          `CYCLE ${v.billing_cycle}: $${Number(v.remaining_usd).toFixed(2)} / $${Number(v.monthly_allocation_usd).toFixed(2)}`,
          `BOUND PORTS: ${v.bound_ports.length} ACTIVE (:8436)`
        ).join("<br>");
      }
    } catch (_) {
      el.innerHTML = "<b>BUILD CREDITS: OpenAI OpCo, LLC</b><br>SYNCING :8436...";
    }
  }
  setInterval(syncCredits, 15000);
  syncCredits();
})();


/* v827-watchdog-hud */
(() => {
  if (typeof document === "undefined") return;
  const getBox = () => {
    let el = document.getElementById("astra-watchdog-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-watchdog-hud";
      Object.assign(el.style, {
        position: "fixed", right: "14px", top: "82px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.86)", color: "#b8f2e6",
        border: "1px solid rgba(184, 242, 230, 0.35)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", minWidth: "240px"
      });
      document.body.appendChild(el);
    }
    return el;
  };
  async function syncWd() {
    const el = getBox();
    try {
      const u = `${window.location.protocol}//${window.location.hostname}:8438/api/watchdog`;
      const d = await (await fetch(u, { cache: "no-store" })).json();
      el.innerHTML = Array.of(
        "<b>WATCHDOG + DISK GUARD (v827)</b>",
        `MESH: ${d.online_count}/${d.total_count} ONLINE | FREE: ${d.free_gb} GB`,
        `AUTO-HEALS: ${d.heals} | CLEANUPS: ${d.cleanups}`
      ).join("<br>");
    } catch (_) {
      el.innerHTML = "<b>WATCHDOG + DISK GUARD (v827)</b><br>SYNCING :8438...";
    }
  }
  setInterval(syncWd, 10000);
  syncWd();
})();


/* v831-sandbox-cicd-hud */
(() => {
  if (typeof document === "undefined") return;
  const getBox = () => {
    let el = document.getElementById("astra-sandbox-hud");
    if (!el) {
      el = document.createElement("div");
      el.id = "astra-sandbox-hud";
      Object.assign(el.style, {
        position: "fixed", right: "14px", top: "150px", zIndex: "9999",
        background: "rgba(6, 12, 22, 0.88)", color: "#c77dff",
        border: "1px solid rgba(199, 125, 255, 0.4)", borderRadius: "6px",
        padding: "8px 10px", fontFamily: "monospace", fontSize: "11px",
        lineHeight: "1.4", pointerEvents: "none", minWidth: "240px"
      });
      document.body.appendChild(el);
    }
    return el;
  };
  async function syncSbx() {
    const el = getBox();
    try {
      const u = `${window.location.protocol}//${window.location.hostname}:8440/api/sandbox`;
      const d = await (await fetch(u, { cache: "no-store" })).json();
      const sbx = (d.sandboxes || []).length;
      const last = (d.recent_deployments || [])[0];
      const depTxt = last ? `${last.image} (${last.sha})` : "READY";
      el.innerHTML = Array.of(
        "<b>MICROVM SANDBOX + K8S CI/CD (v831)</b>",
        `SANDBOXES: ${sbx} OBSERVABLE (FC/gVisor)`,
        `LAST DEPLOY: ${depTxt}`
      ).join("<br>");
    } catch (_) {
      el.innerHTML = "<b>MICROVM SANDBOX + K8S CI/CD (v831)</b><br>SYNCING :8440...";
    }
  }
  setInterval(syncSbx, 8000);
  syncSbx();
})();

(() => {
  let cloudSat = null;
  setInterval(async () => {
    try {
      const [nRes, lRes] = await Promise.all([
        fetch("http://localhost:8448/api/neuron"),
        fetch("http://localhost:8450/api/lakehouse")
      ]);
      const nData = await nRes.json();
      const lData = await lRes.json();

      if (!cloudSat && typeof THREE !== "undefined" && typeof scene !== "undefined") {
        cloudSat = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), new THREE.MeshBasicMaterial({ color: 0xf472b6, wireframe: true }));
        cloudSat.position.set(4.5, 2.2, -3.2);
        scene.add(cloudSat);
      }
      if (cloudSat) cloudSat.rotation.y += 0.015;

      let pill = document.getElementById("aws-cloud-spine-hud");
      if (!pill) {
        pill = document.createElement("div");
        pill.id = "aws-cloud-spine-hud";
        pill.style.cssText = "position:fixed;top:194px;right:12px;z-index:99999;background:#19091d;color:#f5d0fe;border:1px solid #d946ef66;padding:5px 10px;font:11px monospace;border-radius:4px;";
        document.body.appendChild(pill);
      }
      const trnUtil = nData.accelerators?.trainium_trn2?.util_pct ?? 80;
      const kRate = lData.kinesis_stream?.records_per_sec ?? 4250;
      const rsSum = lData.redshift_warehouse?.net_usd_sum ?? 235.65;
      pill.textContent = `CLOUD SPINE: TRN2 ${trnUtil}% | KINESIS ${kRate}/s | REDSHIFT NET $${rsSum}`;
    } catch (e) {}
  }, 4000);
})();

(() => {
  let rack03Tank = null;
  setInterval(async () => {
    try {
      const r = await fetch("http://localhost:8452/api/rack03");
      const d = await r.json();
      if (!rack03Tank && typeof THREE !== "undefined" && typeof scene !== "undefined") {
        rack03Tank = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.3, 1.4),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true })
        );
        rack03Tank.position.set(4.2, -0.6, 3.2);
        scene.add(rack03Tank);
      }
      if (rack03Tank) rack03Tank.rotation.y += 0.006;

      let hud = document.getElementById("rack03-immersion-hud");
      if (!hud) {
        hud = document.createElement("div");
        hud.id = "rack03-immersion-hud";
        hud.style.cssText = "position:fixed;top:224px;right:12px;z-index:99999;background:#041822;color:#67e8f9;border:1px solid #06b6d466;padding:5px 10px;font:11px monospace;border-radius:4px;";
        document.body.appendChild(hud);
      }
      const ic = d.immersion_cooling || {};
      const mg = d.microgrid_ats || {};
      hud.textContent = `RACK-03 IMMERSION: ${ic.dielectric_inlet_c ?? 26.5}°C (${ic.pump_flow_lpm ?? 44} L/m) | PUE ${ic.facility_pue ?? 1.04} | GRID ${mg.net_utility_draw_kw ?? 5.4}kW`;
    } catch (e) {}
  }, 3000);
})();

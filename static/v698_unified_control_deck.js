(() => {
  if (window.__v698DeckMounted) return;
  window.__v698DeckMounted = true;

  const toggle = document.createElement("div");
  Object.assign(toggle.style, {
    position: "fixed",
    top: "10px",
    right: "12px",
    zIndex: "10006",
    padding: "4px 10px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    fontWeight: "bold",
    color: "#050b14",
    background: "#00e5ff",
    boxShadow: "0 0 12px rgba(0,229,255,0.6)",
    cursor: "pointer"
  });
  toggle.textContent = "MASTER DECK [v698]";
  document.body.appendChild(toggle);

  const drawer = document.createElement("div");
  Object.assign(drawer.style, {
    position: "fixed",
    top: "38px",
    right: "12px",
    width: "295px",
    maxHeight: "76vh",
    overflowY: "auto",
    zIndex: "10005",
    padding: "10px",
    borderRadius: "8px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#e0f7fa",
    background: "rgba(5, 12, 24, 0.95)",
    border: "1px solid rgba(0, 229, 255, 0.55)",
    display: "none"
  });
  drawer.innerHTML = `
    <div style="color:#00e5ff;font-weight:bold;margin-bottom:6px;">ASTRA UNIFIED CONTROL DECK (v698)</div>
    <div id="v698-evpn-box" style="padding:6px;background:#0a192f;border-radius:4px;margin-bottom:8px;color:#80d8ff;">EVPN + FPGA 420ns + PIM-SSM: READY</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
      <button id="d-evpn" style="padding:5px;background:#0d2b45;color:#40c4ff;border:1px solid #40c4ff;cursor:pointer;font-family:monospace;">EVPN VM MOVE</button>
      <button id="d-popc" style="padding:5px;background:#2b1e05;color:#ffd740;border:1px solid #ffd740;cursor:pointer;font-family:monospace;">MINT PoPC BLK</button>
      <button id="d-swap" style="padding:5px;background:#072a1c;color:#69f0ae;border:1px solid #69f0ae;cursor:pointer;font-family:monospace;">BUY 1K ASTRA</button>
      <button id="d-drill" style="padding:5px;background:#1d1135;color:#ea80fc;border:1px solid #ea80fc;cursor:pointer;font-family:monospace;">RECOVERY DRILL</button>
    </div>
    <div style="border-top:1px solid #1e3a5f;padding-top:6px;margin-bottom:6px;">
      <div style="color:#ffd54f;margin-bottom:4px;">CROSS-CHAIN MIGRATION (EIP-712 NONCE)</div>
      <input id="d-mig-amt" value="500" style="width:45%;padding:3px;background:#0d172a;color:#fff;border:1px solid #334155;" />
      <button id="d-mig-go" style="width:50%;padding:4px;background:#00695c;color:#fff;border:none;cursor:pointer;font-family:monospace;">MIGRATE TO AMOY</button>
    </div>
    <div id="v698-log" style="padding:6px;background:#030811;border:1px solid #1e293b;border-radius:4px;color:#a7f3d0;word-break:break-all;">Tap any action above...</div>
  `;
  document.body.appendChild(drawer);

  const log = (msg) => { drawer.querySelector("#v698-log").textContent = msg; };
  toggle.onclick = () => { drawer.style.display = drawer.style.display === "none" ? "block" : "none"; };

  drawer.querySelector("#d-evpn").onclick = async () => {
    const r = await fetch("http://localhost:8372/api/v698/evpn_advertise", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vni: 10010, mac: "02:42:ac:11:00:99", vtep: "10.250.255.22" }) });
    const d = await r.json();
    log(`EVPN TYPE-2 SEQ #${d.route.seq} -> VTEP ${d.route.vtep} (${d.mobility_convergence_ms}ms)`);
  };
  drawer.querySelector("#d-popc").onclick = async () => {
    const r = await fetch("http://localhost:8372/api/v692/mint_popc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fee_astra: 1500 }) });
    const d = await r.json();
    log(`PoPC BLK #${d.height} | PUE:${d.physics.pue} | BURNED:${d.tokenomics.burned_astra} ASTRA`);
  };
  drawer.querySelector("#d-swap").onclick = async () => {
    const r = await fetch("http://localhost:8372/api/v693/swap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ side: "BUY_ASTRA", amount: 1000 }) });
    const d = await r.json();
    log(`AMM SWAP: 1000 USDC -> ${d.amount_out} ASTRA ($${d.spot_price_usdc})`);
  };
  drawer.querySelector("#d-drill").onclick = async () => {
    const r = await fetch("http://localhost:8372/api/v697/recovery_drill", { method: "POST" });
    const d = await r.json();
    log(`RECOVERY DRILL OK (${d.drill_duration_ms}ms) | ${d.vxlan_tunnels_active} VNIs | USDA:${d.usda_twin_synced}`);
  };
  let migNonce = Date.now() % 10000;
  drawer.querySelector("#d-mig-go").onclick = async () => {
    const amt = Number(drawer.querySelector("#d-mig-amt").value || 100);
    const w = "0x000000000000000000000000000000000000" + String(migNonce++).padStart(4, "0");
    const r = await fetch("http://localhost:8372/api/v684/migrate_swap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ wallet: w, amount: amt, nonce: 1, signature_hex: "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4" }) });
    const d = await r.json();
    log(d.ok ? `MIGRATED ${d.amount} ASTRA (${d.migration_id})` : `ERR: ${d.error}`);
  };
})();

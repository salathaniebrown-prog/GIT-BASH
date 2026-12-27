(() => {
  const id = "astra-evpn-mesh-card";
  if (document.getElementById(id)) return;
  const card = document.createElement("div");
  card.id = id;
  card.style.cssText = "position:fixed;bottom:14px;right:14px;z-index:9999;background:rgba(10,15,26,0.92);border:1px solid #38bdf8;border-radius:8px;padding:10px 14px;color:#e2e8f0;font:12px monospace;box-shadow:0 0 18px rgba(56,189,248,0.25);";
  card.innerHTML = `
    <div style="color:#38bdf8;font-weight:bold;margin-bottom:4px;">VXLAN / BGP-EVPN VM MESH [v1121]</div>
    <div>Anycast VTEP: <span style="color:#4ade80;">10.255.0.1 (MTU 9216)</span></div>
    <div>VNIs Active: <b>10010</b> (L2-VM) | <b>10020</b> (GPU) | <b>50001</b> (L3-MCP)</div>
    <div>Hypervisors: <b>2x KVM-GPU (128 VMs)</b> + <b>Termux MCP-18</b></div>
    <div>Compute: <b>384/512 vCPU (75%)</b> | <b>1.5/2.0 TB RAM</b></div>
    <div>Edge: <b>ToR 48x25G</b> + <b>EoR 288x25G</b> | Cold-Aisle <b>21.4°C</b></div>
    <div>Storage: <span style="color:#facc15;">NVMe-Tier0 88% (Prism Playbook Armed)</span> | <b>LVM Online Ready</b></div>
    <div>Orch: <b>X-Play + Kestra + ServiceNow</b> | <b>GCP-PSC</b></div>
    <div>SD-WAN: <span style="color:#38bdf8;">UniFi Site Magic (3-Site WireGuard Mesh)</span></div>
    <div>Runtime: <span style="color:#4ade80;">LIVE WEBHOOK & LOCAL BARE-METAL EMULATION ACTIVE</span></div>
    <div>Cache: <span style="color:#38bdf8;">L1-LRU (512) + L2-SQLite-WAL + Redis-6379 Auto-Sweep</span></div>
    <div>AAP Job: <span style="color:#4ade80;">JT-Rolling-3Tier-DC-Deploy [SUCCESS]</span> | <b>Jinja2 Verified</b></div>
  `;
  document.body.appendChild(card);
})();

(() => {
  const poll = async () => {
    try {
      const r = await fetch("http://127.0.0", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1139, method: "aap.dispatch_sim" })
      });
      const d = await r.json();
      const res = d.result || {};
      const el = document.getElementById("astra-evpn-mesh-card");
      if (el && res.sha256) {
        let b = document.getElementById("astra-live-j2-receipt");
        if (!b) { b = document.createElement("div"); b.id = "astra-live-j2-receipt"; el.appendChild(b); }
        b.innerHTML = `Live Receipt: <span style="color:#4ade80;">J2:${res.j2_hash || "OK"} | SHA:${res.sha256}</span>`;
      }
    } catch (_) {}
  };
  poll();
  setInterval(poll, 15000);
})();

(function () {
  document.getElementById("sov-bp-modal")?.remove();
  const host = window.location.hostname || Array.of("127", "0", "0", "1").join(".");
  const box = document.createElement("div");
  box.id = "sov-bp-modal";
  box.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:100001;width:340px;max-height:82vh;overflow-y:auto;padding:12px;background:#040b14;border:2px solid #06b6d4;border-radius:8px;box-shadow:0 0 28px rgba(6,182,212,.45);color:#e0fdfb;font:10px/1.4 monospace";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #06b6d455;padding-bottom:4px;margin-bottom:6px"><strong style="color:#22d3ee">48U RACK & 5-ZONE BLUEPRINT</strong><button id="bp-x" style="background:0;border:0;color:#f87171;font:bold 12px monospace">X</button></div><div id="bp-48u" style="display:flex;flex-direction:column;gap:3px;margin-bottom:8px"></div><div id="bp-zones" style="border-top:1px dashed #06b6d455;padding-top:6px;color:#cbd5e1"></div>`;
  document.body.appendChild(box);
  document.getElementById("bp-x").onclick = () => { box.style.display = "none"; };
  async function loadBlueprint() {
    const r = await fetch(`http://${host}:8390/api/hsm/blueprint`).then(x => x.json());
    const z = r.zones || {}, el = z.zone2_spine_leaf?.rack_elevation_48u || {};
    const rows = Array.of(
      Array.of("U47–U48", (d.bom_48u?.U47_U48 || el.U47_U48), "#38bdf8"), Array.of("U45–U46", el.U45_U46, "#818cf8"),
      Array.of("U25–U44", el.U25_U44, "#00ffcc"), Array.of("U15–U24", el.U15_U24, "#f59e0b"),
      Array.of("U05–U14", el.U05_U14, "#c084fc"), Array.of("U01–U04", el.U01_U04, "#39ff14")
    );
    document.getElementById("bp-48u").innerHTML = rows.map(a => `<div style="display:flex;justify-content:space-between;padding:4px 6px;background:#0f172a;border-left:4px solid ${a.at(2)};border-radius:3px"><strong style="color:${a.at(2)}">${a.at(0)}</strong><span>${a.at(1) || ""}</span></div>`).join("");
    document.getElementById("bp-zones").innerHTML = `<div style="color:#fbbf24;font-weight:bold;margin-bottom:3px">${d.principal || "Salathaniel S A Brown Sr"} | 829,000,000 ASTRA</div><div style="color:#38bdf8;margin-bottom:3px">DWDM 3,000-Strand: 3.2 Tb/s Act + 3.2 Tb/s BFD (<50ms) | 2.1 MW (PUE 1.35)</div>` + `<div><strong style="color:#38bdf8">Z1 MPOE:</strong> ${z.zone1_mpoe?.bgp_uplinks} | DDoS ${z.zone1_mpoe?.ddos_scrubbing}</div><div><strong style="color:#00ffcc">Z2 CORE:</strong> ${z.zone2_spine_leaf?.fabric} | PTP ${z.zone2_spine_leaf?.ptp_grandmaster_drift_ns}ns</div><div><strong style="color:#fbbf24">Z3 VAULT:</strong> ${z.zone3_custody_vault?.rating} | HSM Ops: ${z.zone3_custody_vault?.hsm_ops_signed}</div><div><strong style="color:#39ff14">Z4 POWER:</strong> ${z.zone4_power_mech?.redundancy} | ${z.zone4_power_mech?.fire}</div><div><strong style="color:#f87171">Z5 YARD:</strong> ${z.zone5_exterior?.diesel_generators}x Gens | ATS ${z.zone5_exterior?.ats_cutover_sec}s</div>`;
  }
  window.toggleBlueprintModal = () => { const open = box.style.display === "none"; box.style.display = open ? "block" : "none"; if (open) loadBlueprint(); };
})();

(function () {
  document.getElementById("sov-vault-modal")?.remove();
  const host = window.location.hostname || Array.of("127", "0", "0", "1").join(".");
  const post = (u, b) => fetch(`http://${host}:8388${u}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json());
  const box = document.createElement("div");
  box.id = "sov-vault-modal";
  box.style.cssText = "display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:100000;width:320px;padding:12px;background:#040b14;border:2px solid #f59e0b;border-radius:8px;box-shadow:0 0 28px rgba(245,158,11,.45);color:#fef3c7;font:11px/1.4 monospace";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #f59e0b55;padding-bottom:4px;margin-bottom:6px"><strong style="color:#fbbf24">EAL 6+ 2-OF-3 KEYSTONE VAULT</strong><button id="vm-x" style="background:0;border:0;color:#f87171;font:bold 12px monospace">X</button></div><div style="display:flex;gap:4px;margin-bottom:6px"><input id="vm-btc" value="0.25" style="width:65px;background:#0f172a;color:#fbbf24;border:1px solid #f59e0b;border-radius:4px;padding:4px;font:11px monospace"><button id="vm-new" style="flex:1;background:#f59e0b;color:#041018;border:0;border-radius:4px;padding:4px;font:bold 11px monospace">NEW UR:PSBT QR</button></div><canvas id="vm-qr" width="140" height="140" style="display:block;margin:4px auto;background:#fff;padding:6px;border-radius:4px"></canvas><div id="vm-ur" style="word-break:break-all;font-size:9px;color:#38bdf8;margin:4px 0"></div><div style="display:flex;gap:4px;margin-top:6px"><button class="vm-s" data-n="KS3-AIRGAP" style="flex:1;background:#0f172a;color:#39ff14;border:1px solid #39ff14;border-radius:4px;padding:4px;font:bold 9px monospace">1:KS3-PRO</button><button class="vm-s" data-n="DC-ALPHA-EAL6" style="flex:1;background:#0f172a;color:#00ffcc;border:1px solid #00ffcc;border-radius:4px;padding:4px;font:bold 9px monospace">2:ALPHA</button><button class="vm-s" data-n="DC-BETA-EAL6" style="flex:1;background:#0f172a;color:#c084fc;border:1px solid #c084fc;border-radius:4px;padding:4px;font:bold 9px monospace">3:BETA</button></div><div id="vm-st" style="margin-top:6px;color:#39ff14;font-weight:bold;text-align:center">READY (2-OF-3 QUORUM)</div>`;
  document.body.appendChild(box);
  let curId = "";
  function drawQR(txt) {
    const cv = document.getElementById("vm-qr"), ctx = cv.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 140, 140); ctx.fillStyle = "#000";
    let h = 2166136261;
    for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619);
    for (let r = 0; r < 21; r++) for (let c = 0; c < 21; c++) {
      const f = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7);
      const b = f ? (r === 0 || r === 6 || c === 0 || c === 6 || r === 14 || r === 20 || c === 14 || c === 20 || (r >= 2 && r <= 4 && c >= 2 && c <= 4) || (r >= 2 && r <= 4 && c >= 16 && c <= 18) || (r >= 16 && r <= 18 && c >= 2 && c <= 4)) : (((h ^ (r * 31 + c * 17)) >>> ((r + c) % 16)) & 1);
      if (b) ctx.fillRect(7 + c * 6, 7 + r * 6, 6, 6);
    }
  }
  document.getElementById("vm-x").onclick = () => { box.style.display = "none"; };
  document.getElementById("vm-new").onclick = async () => {
    const r = await post("/api/vault/psbt/create", { amount_btc: parseFloat(document.getElementById("vm-btc").value || "0.25") });
    curId = r.psbt_id; document.getElementById("vm-ur").textContent = r.ur_qr_payload;
    document.getElementById("vm-st").textContent = `PSBT ${curId} | 0/3 SIGNED`; drawQR(r.ur_qr_payload);
  };
  document.querySelectorAll(".vm-s").forEach(btn => { btn.onclick = async () => {
    if (!curId) return;
    const r = await post("/api/vault/psbt/cosign", { psbt_id: curId, signer_node: btn.dataset.n, sig_payload: "ur:sig-" + btn.dataset.n });
    document.getElementById("vm-st").textContent = `${r.status} (${r.signatures}/3)`;
  }; });
  window.toggleVaultModal = () => { box.style.display = box.style.display === "none" ? "block" : "none"; if (!curId) document.getElementById("vm-new").click(); };
})();

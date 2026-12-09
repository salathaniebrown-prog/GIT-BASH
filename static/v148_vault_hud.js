(function () {
  if (window.__ASTRA_V148_ACTIVE) return;
  window.__ASTRA_V148_ACTIVE = true;

  function mountVaultRow() {
    const aosCard = document.getElementById("astra-v143-aos-card");
    if (!aosCard || document.getElementById("astra-v148-vault-row")) return;

    const row = document.createElement("div");
    row.id = "astra-v148-vault-row";
    row.style.cssText = "margin-top:5px;padding-top:4px;border-top:1px solid rgba(0,229,255,0.28);display:flex;justify-content:space-between;align-items:center;font:9px monospace;color:#7affc6;";

    const lbl = document.createElement("span");
    lbl.id = "v148-vault-text";
    lbl.textContent = "VAULT CHAIN // VERIFYING...";

    const sealBtn = document.createElement("button");
    sealBtn.textContent = "SEAL NOW";
    sealBtn.style.cssText = "background:#04291d;color:#6bffb8;border:1px solid #00ffa6;font:9px monospace;padding:1px 6px;border-radius:4px;";
    sealBtn.addEventListener("click", function () {
      pollVault(true);
    });

    row.appendChild(lbl);
    row.appendChild(sealBtn);
    aosCard.appendChild(row);
  }

  async function pollVault(sealNow) {
    mountVaultRow();
    const lbl = document.getElementById("v148-vault-text");
    if (!lbl) return;
    try {
      const url = sealNow ? "http://localhost:8321/api/vault_chain?seal=1" : "http://localhost:8321/api/vault_chain";
      const res = await fetch(url);
      const d = await res.json();
      const v = d.integrity || {};
      lbl.textContent = "VAULT: " + (v.valid ? "VALID" : "TAMPER") + " | BLK #" + (v.total_blocks || 0) + " | HEAD:" + (v.head_hash || "0000");
      lbl.style.color = v.valid ? "#7affc6" : "#ff7b7b";
    } catch (e) {
      lbl.textContent = "VAULT // SYNCING";
    }
  }

  setInterval(function () { pollVault(false); }, 4000);
  pollVault(false);
})();

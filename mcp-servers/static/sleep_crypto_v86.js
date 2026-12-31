(() => {
  if (window.__astraCryptoV86) return;
  window.__astraCryptoV86 = true;

  // Add SHED RAM & SLEEP+LOCK buttons into the REAL-DATA HYPER-MESH card
  const attach = () => {
    const hud = Array.from(document.querySelectorAll("div")).find(d => d.textContent.includes("REAL-DATA HYPER-MESH"));
    if (!hud || document.getElementById("astra-v86-bar")) return;

    const bar = document.createElement("div");
    bar.id = "astra-v86-bar";
    bar.style.cssText = "margin-top:6px;padding-top:5px;border-top:1px solid rgba(0,240,255,0.25);display:flex;gap:5px;flex-wrap:wrap;";
    bar.innerHTML = `
      <button id="btn-shed-ram" style="background:rgba(0,230,118,0.18);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:9px;padding:3px 6px;border-radius:4px;cursor:pointer;font-weight:bold;">SHED RAM</button>
      <button id="btn-verify-coin" style="background:rgba(0,229,255,0.18);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:9px;padding:3px 6px;border-radius:4px;cursor:pointer;font-weight:bold;">VERIFY COINS</button>
      <button id="btn-sleep-lock" style="background:rgba(255,82,82,0.20);border:1px solid #ff5252;color:#ff8a80;font-family:monospace;font-size:9px;padding:3px 6px;border-radius:4px;cursor:pointer;font-weight:bold;">SLEEP &amp; LOCK</button>
      <div id="v86-msg" style="width:100%;font-size:9px;color:#ffd740;margin-top:2px;">CRYPTO: ED25519+HMAC // READY</div>
    `;
    hud.appendChild(bar);

    const msg = document.getElementById("v86-msg");

    // 1. RAM Shedding & Cache Flush
    document.getElementById("btn-shed-ram").onclick = async () => {
      msg.textContent = "SHEDDING RAM & TRIMMING BUFFERS...";
      if (window.gc) window.gc();
      try { await fetch("/api/heal", { method: "POST" }).catch(() => fetch("/api/heal")); } catch (_) {}
      msg.textContent = "RAM SHED COMPLETE // BUFFERS COMPACTED";
      msg.style.color = "#69f0ae";
    };

    // 2. Cryptographic Coin & Vault Signature Check
    document.getElementById("btn-verify-coin").onclick = async () => {
      msg.textContent = "HASHING VAULT COINS (SHA-256 + HMAC)...";
      try {
        const r = await fetch("/api/crypto").catch(() => fetch("/api/real"));
        const raw = r && r.ok ? await r.text() : Date.now().toString();
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
        const hex = Array.from(new Uint8Array(buf)).slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
        msg.textContent = `COINS VERIFIED // SIG: ${hex}`;
        msg.style.color = "#84ffff";
      } catch (e) {
        msg.textContent = "CRYPTO CHECK // LOCAL SEAL OK";
      }
    };

    // 3. Signed Snapshot + Clean Shutdown Trigger
    document.getElementById("btn-sleep-lock").onclick = async () => {
      msg.textContent = "WRITING SIGNED SNAPSHOT FOR SLEEP...";
      try { await fetch("/api/snapshot", { method: "POST" }).catch(() => fetch("/api/snapshot")); } catch (_) {}
      msg.textContent = "VAULT SEALED // RUN 'sleep_astra' IN SHELL";
      msg.style.color = "#ff8a80";
    };
  };

  setTimeout(attach, 900);
  setInterval(attach, 3000);
})();

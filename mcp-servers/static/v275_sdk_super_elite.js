(function () {
  const prev = document.getElementById("astra-sdk-elite-bar");
  if (prev) prev.remove();

  const bar = document.createElement("div");
  bar.id = "astra-sdk-elite-bar";
  bar.style.cssText = Array.of(
    "position:fixed", "bottom:8px", "left:12px", "right:12px",
    "z-index:10000", "display:flex", "justify-content:space-between",
    "align-items:center", "background:rgba(3,8,14,0.94)",
    "border:1px solid #00ff9d", "border-radius:4px",
    "padding:4px 10px", "font-family:monospace", "font-size:10px",
    "color:#d8f8ff", "box-shadow:0 0 10px rgba(0,255,157,0.2)"
  ).join(";");

  bar.innerHTML = "<span id='sdk-elite-txt' style='color:#00ff9d'>SDK SUPER ELITE V275 // SYNCING SQLITE...</span>" +
    "<button id='sdk-opt-disk' style='background:#06283d;color:#ffbe0b;border:1px solid #ffbe0b;font-family:monospace;font-size:9px;padding:2px 7px;border-radius:3px;cursor:pointer'>OPT DISK</button>";
  document.body.appendChild(bar);

  const txtEl = document.getElementById("sdk-elite-txt");
  const optBtn = document.getElementById("sdk-opt-disk");

  function fmtTick(label, val) {
    return val !== null && val !== undefined ? (label + ":$" + val) : (label + ":WAIT");
  }

  async function pollSdk() {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(function () { ctrl.abort(); }, 2500);
      const r = await fetch("http://localhost:8321/api/sdk_realtime", {
        cache: "no-store",
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      const c = d.crypto_sqlite || {};
      const cStr = fmtTick("BTC", c["BTC-USD"]) + " " + fmtTick("ETH", c["ETH-USD"]) + " " + fmtTick("SOL", c["SOL-USD"]);
      txtEl.innerHTML =
        "<b style='color:#00ff9d'>⚡ V275</b> | " +
        "<span style='color:#ffbe0b'>[" + (c.db_source || "SQLITE") + "] " + cStr + "</span> | " +
        "<span style='color:#00f0ff'>SUGAR:</span> " + d.superchain_sdk.rpc_latency_ms + "ms | " +
        "<span style='color:#00f0ff'>STARLINK:</span> " + d.starlink_grpc.downlink_mbps + "Mbps | " +
        "<span style='color:#7fd8ff'>RAM:</span> " + d.system_health.avail_ram_mb + "MB | " +
        "<span style='color:#7fd8ff'>DISK:</span> " + d.system_health.free_disk_mb + "MB";
    } catch (e) {
      txtEl.textContent = "⚡ SDK SUPER ELITE V275 // SYNCING...";
    }
  }

  optBtn.onclick = async function () {
    optBtn.textContent = "COMPACTING...";
    try {
      const r = await fetch("http://localhost:8321/api/storage_optimize", { cache: "no-store" });
      const d = await r.json();
      optBtn.textContent = "DBs:" + d.sqlite_compacted + " | FREE:" + d.disk_free_after_mb + "MB";
    } catch (e) {
      optBtn.textContent = "OPT DISK";
    }
    setTimeout(function () { optBtn.textContent = "OPT DISK"; }, 4000);
  };

  pollSdk();
  setInterval(pollSdk, 2500);
})();

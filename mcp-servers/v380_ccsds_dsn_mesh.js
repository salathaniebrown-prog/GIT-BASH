(function () {
  if (window.ASTRA_V380_ACTIVE) return;
  window.ASTRA_V380_ACTIVE = true;

  var box = document.createElement("div");
  box.id = "v380-ccsds-hud";
  box.style.cssText = "position:fixed;top:92px;right:12px;width:272px;background:rgba(4,16,28,0.93);border:1px solid #00f0ff;border-radius:6px;padding:8px 10px;color:#d6f8ff;font:10px/1.35 monospace;z-index:9997;pointer-events:auto;box-shadow:0 0 14px rgba(0,240,255,0.22);";

  var hdr = document.createElement("div");
  hdr.style.cssText = "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(0,240,255,0.3);padding-bottom:4px;margin-bottom:6px;color:#00f0ff;font-weight:bold;";
  hdr.innerHTML = "<span>v380 DSN // CCSDS + MESH</span><span id='v380-asm'>ASM:1ACFFC1D</span>";
  box.appendChild(hdr);

  var sel = document.createElement("select");
  sel.id = "v380-codec";
  sel.style.cssText = "width:100%;background:#071e30;color:#00f0ff;border:1px solid #00a8b5;padding:3px;margin-bottom:5px;font:10px monospace;";
  var codecs = Array.of(
    "CONV(7,1/2)+RS(255,223) [VOYAGER/DSN]",
    "TURBO r=1/6 (8920b) [DEEP-SPACE]",
    "LDPC AR4JA r=1/2 (k=4096) [KA-BAND]",
    "MESHTASTIC-CCSDS LoRa->ASM [OFF-GRID]"
  );
  codecs.forEach(function (c) {
    var opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c;
    sel.appendChild(opt);
  });
  box.appendChild(sel);

  var btnRow = document.createElement("div");
  btnRow.style.cssText = "display:flex;gap:4px;margin-bottom:6px;";
  var bDec = document.createElement("button");
  bDec.textContent = "DECODE DSN";
  bDec.style.cssText = "flex:1;background:#0a3248;color:#00f0ff;border:1px solid #00f0ff;padding:4px;font:bold 9px monospace;cursor:pointer;";
  var bMesh = document.createElement("button");
  bMesh.textContent = "SOLAR MESH";
  bMesh.style.cssText = "flex:1;background:#0a382c;color:#4dffb8;border:1px solid #4dffb8;padding:4px;font:bold 9px monospace;cursor:pointer;";
  btnRow.appendChild(bDec);
  btnRow.appendChild(bMesh);
  box.appendChild(btnRow);

  var out = document.createElement("div");
  out.id = "v380-out";
  out.style.cssText = "background:rgba(0,0,0,0.45);padding:5px;border-radius:4px;min-height:54px;white-space:pre-wrap;color:#9eeeff;";
  out.textContent = "READY: Goldstone DSS-24 | Madrid DSS-65\nNodes: GSO->LUNA->MARS->PSYCHE->VGR1";
  box.appendChild(out);

  function runFec() {
    out.textContent = "LOCKING ASM 0x1ACFFC1D...";
    fetch("/api/v380/fec_decode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codec: sel.value, eb_n0_db: 1.85 })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        out.textContent =
          "CODEC: " + d.codec_short + " | GAIN: +" + d.coding_gain_db + "dB\n" +
          "RS-ERR: " + d.rs_corrected_bytes + "/16B | BER: " + d.post_ber + "\n" +
          "HEX: " + d.ccsds_header_hex + " [WAL#" + d.wal_seq + "]";
      })
      .catch(function () { out.textContent = "LOCAL SIM: ASM LOCKED | BER 1.2e-9"; });
  }

  function runMesh() {
    out.textContent = "COMPUTING CGR MULTI-HOP PATH...";
    fetch("/api/v380/mesh_route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ src: "NODE-01-GSO", dst: "VOYAGER-1", mode: sel.value })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        out.textContent =
          "PATH (" + d.hops + " HOPS): " + d.route_str + "\n" +
          "OWLT: " + d.owlt_sec + "s | MESH-PKT: " + d.mesh_frame_bytes + "B\n" +
          "DTN BPv7: " + d.status + " [WAL#" + d.wal_seq + "]";
      })
      .catch(function () { out.textContent = "ROUTE: GSO->LUNA->MARS->PSYCHE->VGR1"; });
  }

  bDec.addEventListener("click", runFec);
  bMesh.addEventListener("click", runMesh);
  document.body.appendChild(box);
})();

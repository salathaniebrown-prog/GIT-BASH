(function () {
  if (document.getElementById("astra-v1161-devboard-bar")) return;

  const bar = document.createElement("div");
  bar.id = "astra-v1161-devboard-bar";
  bar.style.cssText = "width:100%;box-sizing:border-box;background:rgba(12,12,28,0.96);border:1px solid #ec4899;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#fce7f3;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";

  const hexInp = document.createElement("input");
  hexInp.type = "text";
  hexInp.placeholder = "Paste 24-hex CCSDS frame or leave blank for live SB";
  hexInp.style.cssText = "background:#1f0a1d;color:#f9a8d4;border:1px solid #ec4899;border-radius:4px;padding:3px 7px;font-family:monospace;font-size:11px;min-width:190px;flex:1;";

  const status = document.createElement("span");
  status.textContent = "v1161 CCSDS BITFIELD DECODER + AI STUDIO DEVBOARD TERMUX BRIDGE READY";

  const outBox = document.createElement("pre");
  outBox.id = "astra-v1161-out-box";
  outBox.style.cssText = "display:none;width:100%;box-sizing:border-box;max-height:200px;overflow:auto;background:rgba(8,6,18,0.97);border:1px solid #ec4899;border-radius:6px;padding:7px;font-family:monospace;font-size:11px;color:#fbcfe8;white-space:pre-wrap;margin:4px 0 0 0;";

  let lastDevboardMd = "";

  function renderDevBoard3DLattice() {
    if (!window.THREE || !window.scene) return;
    if (window.__astraV1161DevBoardMesh) window.scene.remove(window.__astraV1161DevBoardMesh);
    const grp = new window.THREE.Group();
    grp.position.set(3.4, 1.4, -2.0);
    const board = new window.THREE.Mesh(
      new window.THREE.BoxGeometry(1.5, 0.12, 1.0),
      new window.THREE.MeshBasicMaterial({ color: 0xec4899, wireframe: true })
    );
    grp.add(board);
    for (let i = 0; i < 8; i++) {
      const pin = new window.THREE.Mesh(
        new window.THREE.BoxGeometry(0.08, 0.25, 0.08),
        new window.THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00ffd5 : 0xfbbf24 })
      );
      pin.position.set(-0.56 + i * 0.16, 0.16, 0.35);
      grp.add(pin);
    }
    window.scene.add(grp);
    window.__astraV1161DevBoardMesh = grp;
  }

  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#22091c;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }

  const decBtn = mkBtn("DECODE CCSDS + PUSH DEVBOARD", "#f472b6", async function () {
    decBtn.textContent = "PUSHING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1161/decode_devboard?hex=" + encodeURIComponent(hexInp.value.trim()));
      const d = await r.json();
      renderDevBoard3DLattice();
      const dec = d.decoded_ccsds || {};
      const hdr = dec.primary_header_48b || {};
      const pay = dec.payload_fields || {};
      const dev = d.aistudio_devboard || {};
      lastDevboardMd = d.devboard_markdown || "";
      outBox.style.display = "block";
      outBox.textContent =
        "CCSDS FRAME: " + dec.raw_hex + " | VER=" + hdr.ccsds_version + " | TYPE=" + hdr.packet_type + " | APID=" + hdr.apid_hex + " (" + hdr.apid_dec + ") | SEQ=" + hdr.seq_count + "\n" +
        "PAYLOAD: Metric1=" + pay.metric_1 + " | Metric2=" + pay.metric_2 + " | RX_CSUM=" + pay.rx_checksum + " | VALID=" + pay.checksum_valid + "\n" +
        "AI STUDIO DEVBOARD [" + dev.board_id + "]: " + JSON.stringify(dev.buses) + "\n" +
        "TERMUX PORTS: " + JSON.stringify(dev.termux_ports);
      status.textContent = "APID " + hdr.apid_hex + " VALID=" + pay.checksum_valid + " | DEVBOARD PUSHED TO :8335 & 3D MESH";
    } catch (e) {
      status.textContent = "DEVBOARD BRIDGE ERROR";
    }
    decBtn.textContent = "DECODE CCSDS + PUSH DEVBOARD";
  });

  const copyBtn = mkBtn("COPY AI STUDIO FEED", "#00ffd5", async function () {
    if (!lastDevboardMd) {
      await decBtn.onclick();
    }
    if (lastDevboardMd && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(lastDevboardMd);
        copyBtn.textContent = "COPIED FOR AI STUDIO!";
      } catch (e) {
        copyBtn.textContent = "FEED READY IN PANEL";
      }
      setTimeout(function () { copyBtn.textContent = "COPY AI STUDIO FEED"; }, 2200);
    }
  });

  const hideBtn = mkBtn("HIDE", "#94a3b8", function () {
    outBox.style.display = outBox.style.display === "none" ? "block" : "none";
  });

  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;align-items:center;flex:1;";
  grp.appendChild(hexInp);
  grp.appendChild(decBtn);
  grp.appendChild(copyBtn);
  grp.appendChild(hideBtn);
  bar.appendChild(status);
  bar.appendChild(grp);
  bar.appendChild(outBox);

  function dockIntoDrawer() {
    const drawer = document.getElementById("astra-v1156-drawer-body");
    if (drawer) {
      drawer.appendChild(bar);
      return true;
    }
    if (!bar.parentElement) {
      bar.style.position = "fixed";
      bar.style.bottom = "162px";
      bar.style.left = "10px";
      bar.style.right = "10px";
      bar.style.width = "auto";
      bar.style.zIndex = "100043";
      document.body.appendChild(bar);
    }
    return false;
  }

  let tries = 0;
  const iv = setInterval(function () {
    if (dockIntoDrawer() || ++tries > 15) clearInterval(iv);
  }, 500);
})();

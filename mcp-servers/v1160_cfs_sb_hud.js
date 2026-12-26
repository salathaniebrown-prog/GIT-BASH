(function () {
  if (document.getElementById("astra-v1160-sb-bar")) return;

  const bar = document.createElement("div");
  bar.id = "astra-v1160-sb-bar";
  bar.style.cssText = "width:100%;box-sizing:border-box;background:rgba(6,20,28,0.95);border:1px solid #22d3ee;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#cffafe;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";

  const apidSel = document.createElement("select");
  apidSel.style.cssText = "background:#08222e;color:#22d3ee;border:1px solid #22d3ee;border-radius:4px;padding:2px 6px;font-family:Calibri,sans-serif;font-size:11px;";
  Array.of(
    ["SB Pipe: ALL APIDs (0x080/084/088)", "all"],
    ["APID 0x080 (cFE_ES_HK)", "0x080"],
    ["APID 0x084 (LX2160_ECC)", "0x084"],
    ["APID 0x088 (QPU_OISL)", "0x088"]
  ).forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[1];
    o.textContent = pair[0];
    apidSel.appendChild(o);
  });

  const status = document.createElement("span");
  status.textContent = "v1160 cFS SOFTWARE BUS (SB) + CCSDS 133.0-B-2 TELEMETRY SIM READY";

  const frameBox = document.createElement("pre");
  frameBox.id = "astra-v1160-frame-box";
  frameBox.style.cssText = "display:none;width:100%;box-sizing:border-box;max-height:190px;overflow:auto;background:rgba(3,10,18,0.97);border:1px solid #22d3ee;border-radius:6px;padding:7px;font-family:monospace;font-size:11px;color:#a5f3fc;white-space:pre-wrap;margin:4px 0 0 0;";

  function pulseSb3DNodes(count) {
    if (!window.THREE || !window.scene) return;
    if (window.__astraV1160SbPulseMesh) window.scene.remove(window.__astraV1160SbPulseMesh);
    const grp = new window.THREE.Group();
    grp.position.set(0, 3.1, -1.8);
    const cols = Array.of(0x22d3ee, 0x34d399, 0xfbbf24);
    const n = Math.max(1, Math.min(count || 3, 6));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const pktMesh = new window.THREE.Mesh(
        new window.THREE.SphereGeometry(0.14, 12, 12),
        new window.THREE.MeshBasicMaterial({ color: cols[i % cols.length], wireframe: false })
      );
      pktMesh.position.set(Math.cos(a) * 1.05, 0.18, Math.sin(a) * 1.05);
      grp.add(pktMesh);
    }
    window.scene.add(grp);
    window.__astraV1160SbPulseMesh = grp;
  }

  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#07202b;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }

  const txBtn = mkBtn("PUBLISH cFS SB -> CCSDS", "#22d3ee", async function () {
    txBtn.textContent = "TRANSMITTING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1160/cfs_sb?apid=" + encodeURIComponent(apidSel.value));
      const d = await r.json();
      const frms = d.frames || Array.of();
      pulseSb3DNodes(frms.length);
      frameBox.style.display = "block";
      frameBox.textContent =
        "BUS: " + d.standard + " | FRAMES: " + d.frame_count + "\n" +
        frms.map(function (f) {
          return "[" + f.apid + " | SEQ=" + f.seq_count + "] " + f.pipe + " -> HEX: " + f.ccsds_hex + " (" + f.subsystem + ")";
        }).join("\n");
      status.textContent = "SB PUBLISHED " + d.frame_count + " CCSDS PKTS | " + ((frms[0] && frms[0].source_runtime) || "POSIX OSAL");
    } catch (e) {
      status.textContent = "cFS SB ROUTE ERROR";
    }
    txBtn.textContent = "PUBLISH cFS SB -> CCSDS";
  });

  const hideBtn = mkBtn("HIDE", "#94a3b8", function () {
    frameBox.style.display = frameBox.style.display === "none" ? "block" : "none";
  });

  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;align-items:center;";
  grp.appendChild(apidSel);
  grp.appendChild(txBtn);
  grp.appendChild(hideBtn);
  bar.appendChild(status);
  bar.appendChild(grp);
  bar.appendChild(frameBox);

  function dockIntoDrawer() {
    const drawer = document.getElementById("astra-v1156-drawer-body");
    if (drawer) {
      drawer.appendChild(bar);
      return true;
    }
    if (!bar.parentElement) {
      bar.style.position = "fixed";
      bar.style.bottom = "124px";
      bar.style.left = "10px";
      bar.style.right = "10px";
      bar.style.width = "auto";
      bar.style.zIndex = "100042";
      document.body.appendChild(bar);
    }
    return false;
  }

  let tries = 0;
  const iv = setInterval(function () {
    if (dockIntoDrawer() || ++tries > 15) clearInterval(iv);
  }, 500);
})();

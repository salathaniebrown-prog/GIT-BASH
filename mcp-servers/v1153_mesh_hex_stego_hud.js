(function () {
  if (document.getElementById("astra-v1153-drill-bar")) return;
  const bar = document.createElement("div");
  bar.id = "astra-v1153-drill-bar";
  bar.style.cssText = "position:fixed;bottom:82px;left:10px;right:10px;z-index:99999;background:rgba(5,12,22,0.95);border:1px solid #ff9f1c;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#f1faee;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";

  const sel = document.createElement("select");
  sel.style.cssText = "background:#0b192c;color:#00ffd5;border:1px solid #00ffd5;border-radius:4px;padding:2px 6px;font-family:Calibri,sans-serif;font-size:11px;max-width:210px;";
  [
    ["ELF Binary (astra_probe_elf)", "GIT-BASH/backups/v1152_binary_anatomy/astra_probe_elf"],
    ["PNG Receipt (64x64 RGBA)", "GIT-BASH/backups/v1153_stego_receipts/astra_v1153_telemetry_receipt.png"],
    ["3D Mesh JS (v945_dc_space)", "GIT-BASH/mcp-servers/v945_dc_space_full.js"],
    ["Repo 2: astra-enterprise-core", "astra-enterprise-core/README.md"],
    ["Repo 3: live-command-center", "live-command-center/README.md"],
    ["Repo 4: eagle-eyes", "eagle-eyes/README.md"],
    ["Repo 5: shell-catcher", "shell-catcher/README.md"]
  ].forEach(function (pair) {
    const o = document.createElement("option");
    o.value = pair[1];
    o.textContent = pair[0];
    sel.appendChild(o);
  });

  const status = document.createElement("span");
  status.textContent = "v1153 HEX/DISASM + STEGO-PNG + 3D BYTE-ENTROPY READY";

  const modal = document.createElement("pre");
  modal.id = "astra-v1153-modal";
  modal.style.cssText = "display:none;position:fixed;bottom:122px;left:10px;right:10px;max-height:230px;overflow:auto;z-index:100000;background:rgba(3,9,18,0.97);border:1px solid #00ffd5;border-radius:6px;padding:8px;font-family:monospace;font-size:11px;color:#a8ff78;white-space:pre-wrap;";
  document.body.appendChild(modal);

  function update3DEntropyBars(bins) {
    if (!window.THREE || !window.scene) return;
    if (window.__astraV1153ByteMesh) window.scene.remove(window.__astraV1153ByteMesh);
    const grp = new window.THREE.Group();
    grp.position.set(-4.0, 0.2, 3.2);
    (bins || []).forEach(function (v, i) {
      const h = Math.max(0.15, v * 2.4);
      const geo = new window.THREE.BoxGeometry(0.18, h, 0.18);
      const mat = new window.THREE.MeshBasicMaterial({ color: v > 0.7 ? 0xff9f1c : 0x00ffd5, wireframe: false });
      const m = new window.THREE.Mesh(geo, mat);
      m.position.set(i * 0.24, h / 2, 0);
      grp.add(m);
    });
    window.scene.add(grp);
    window.__astraV1153ByteMesh = grp;
  }

  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#0a192f;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }

  const drillBtn = mkBtn("HEX + ARM64 DISASM", "#00ffd5", async function () {
    drillBtn.textContent = "READING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1153/drilldown?file=" + encodeURIComponent(sel.value));
      const d = await r.json();
      update3DEntropyBars(d.nibble_histogram_16);
      const segTxt = (d.elf_segments || []).map(function (s) { return s.type + "[" + s.flags + "]@" + s.vaddr; }).join(" | ");
      modal.style.display = "block";
      modal.textContent =
        "FILE: " + d.file + " (" + d.size_bytes + " B) | ENTROPY: " + d.shannon_entropy + " bits/B\n" +
        (segTxt ? "ELF SEGMENTS: " + segTxt + "\n" : "") +
        ((d.dynamic_libs && d.dynamic_libs.length) ? "DYNAMIC .SO: " + d.dynamic_libs.join(", ") + "\n" : "") +
        "--- HEX / ASCII MATRIX (FIRST 256B) ---\n" + (d.hex_rows || []).slice(0, 8).join("\n") +
        "\n--- DISASSEMBLY / ASM ---\n" + (d.disassembly || []).slice(0, 8).join("\n");
      status.textContent = "ENTROPY:" + d.shannon_entropy + "b/B | 3D NIBBLE BARS UPDATED";
    } catch (e) {
      status.textContent = "DRILLDOWN ERROR";
    }
    drillBtn.textContent = "HEX + ARM64 DISASM";
  });

  const stegoBtn = mkBtn("EXPORT STEGO-PNG RECEIPT", "#ff9f1c", async function () {
    stegoBtn.textContent = "ENCODING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1153/stego_png");
      const d = await r.json();
      if (d.png_base64) {
        const a = document.createElement("a");
        a.href = "data:image/png;base64," + d.png_base64;
        a.download = "astra_v1153_telemetry_receipt.png";
        a.click();
      }
      status.textContent = "PNG tEXt RECEIPT SAVED (" + d.png_size_bytes + "B) SHA:" + (d.sha256 || "").slice(0, 14);
    } catch (e) {
      status.textContent = "PNG ENCODE ERROR";
    }
    stegoBtn.textContent = "EXPORT STEGO-PNG RECEIPT";
  });

  const closeBtn = mkBtn("HIDE PANEL", "#adb5bd", function () {
    modal.style.display = modal.style.display === "none" ? "block" : "none";
  });

  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;align-items:center;";
  grp.appendChild(sel);
  grp.appendChild(drillBtn);
  grp.appendChild(stegoBtn);
  grp.appendChild(closeBtn);
  bar.appendChild(status);
  bar.appendChild(grp);
  document.body.appendChild(bar);
})();

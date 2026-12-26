(function () {
  if (document.getElementById("astra-v1152-anatomy-bar")) return;
  const bar = document.createElement("div");
  bar.id = "astra-v1152-anatomy-bar";
  bar.style.cssText = "position:fixed;bottom:44px;left:10px;right:10px;z-index:99998;background:rgba(6,14,24,0.94);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#dff9fb;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";
  const info = document.createElement("span");
  info.textContent = "v1152 ELF/HEX/UTF-8/PNG & C->ASM->OBJ->EXEC MESH READY";
  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;gap:6px;";
  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#0a192f;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }
  const inspectBtn = mkBtn("INSPECT ELF/PNG/HEX", "#00ffd5", async function () {
    inspectBtn.textContent = "SCANNING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1152/anatomy");
      const d = await r.json();
      const elf = (d.active_inspection && d.active_inspection.elf_anatomy) || {};
      const png = (d.pipeline && d.pipeline.png_structure && d.pipeline.png_structure.png_anatomy) || {};
      info.textContent = "ELF:" + (elf.class || "OK") + " " + (elf.entry_point || "") + " | HEX:" + ((d.active_inspection && d.active_inspection.hex_head_32B) || "").slice(0, 23) + " | PNG:" + (png.signature || "89 50 4E 47");
      inspectBtn.textContent = "ELF/PNG/HEX OK";
    } catch (e) {
      inspectBtn.textContent = "INSPECT ELF/PNG/HEX";
    }
    setTimeout(function () { inspectBtn.textContent = "INSPECT ELF/PNG/HEX"; }, 2500);
  });
  const stageBtn = mkBtn("C -> ASM -> OBJ -> ELF", "#ffd166", function () {
    info.textContent = "PIPELINE: 1.C(.c) -> 2.ASM(.s) -> 3.OBJ(.o) -> 4.ELF(.so link) -> 5.execve() CPU Fetch-Decode-Execute";
  });
  grp.appendChild(inspectBtn);
  grp.appendChild(stageBtn);
  bar.appendChild(info);
  bar.appendChild(grp);
  document.body.appendChild(bar);
})();

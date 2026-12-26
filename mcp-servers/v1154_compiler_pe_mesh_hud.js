(function () {
  if (document.getElementById("astra-v1154-compiler-bar")) return;
  const bar = document.createElement("div");
  bar.id = "astra-v1154-compiler-bar";
  bar.style.cssText = "position:fixed;bottom:120px;left:10px;right:10px;z-index:99997;background:rgba(7,15,28,0.95);border:1px solid #a855f7;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#f3e8ff;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";

  const info = document.createElement("span");
  info.textContent = "v1154 PE/COFF (.text/.data/.idata) + 6-PHASE COMPILER/AST/IR/JIT + PYINSTALLER READY";

  const panel = document.createElement("pre");
  panel.id = "astra-v1154-elite-panel";
  panel.style.cssText = "display:none;position:fixed;bottom:160px;left:10px;right:10px;max-height:220px;overflow:auto;z-index:100001;background:rgba(4,9,20,0.97);border:1px solid #a855f7;border-radius:6px;padding:8px;font-family:monospace;font-size:11px;color:#e9d5ff;white-space:pre-wrap;";
  document.body.appendChild(panel);

  function render6PhaseCompilerMesh() {
    if (!window.THREE || !window.scene) return;
    if (window.__astraV1154CompilerMesh) window.scene.remove(window.__astraV1154CompilerMesh);
    const grp = new window.THREE.Group();
    grp.position.set(-3.2, 2.2, -2.5);
    const colors = [0x38bdf8, 0x818cf8, 0xa855f7, 0xec4899, 0xf59e0b, 0x10b981];
    for (let i = 0; i < 6; i++) {
      const geo = new window.THREE.OctahedronGeometry(0.32, 0);
      const mat = new window.THREE.MeshBasicMaterial({ color: colors[i], wireframe: true });
      const node = new window.THREE.Mesh(geo, mat);
      node.position.set(i * 1.15, Math.sin(i * 0.8) * 0.25, 0);
      grp.add(node);
    }
    window.scene.add(grp);
    window.__astraV1154CompilerMesh = grp;
  }

  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#130c24;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }

  const runBtn = mkBtn("6-PHASE COMPILER + PE/VM", "#c084fc", async function () {
    runBtn.textContent = "COMPILING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1154/compiler_pe");
      const d = await r.json();
      render6PhaseCompilerMesh();
      const pe = d.windows_pe_coff || {};
      const c = d.six_phase_compiler_vm || {};
      const secs = (pe.sections || []).map(function (s) { return s.section + "@" + s.rva; }).join(", ");
      panel.style.display = "block";
      panel.textContent =
        "WINDOWS PE/COFF: " + pe.dos_magic + " | " + pe.pe_signature + " | " + pe.coff_machine + " | SECTIONS: " + secs + "\n" +
        "1. LEXICAL TOKENS: " + JSON.stringify(c.phase_1_lexical_tokens) + "\n" +
        "2. SYNTAX AST: " + c.phase_2_syntax_ast + "\n" +
        "3. SEMANTIC/TYPE: " + JSON.stringify(c.phase_3_semantic_types) + "\n" +
        "4. SSA IR -> 5. OPT IR: " + (c.phase_5_optimized_ir || []).join(" ; ") + "\n" +
        "6. VM BYTECODE:\n" + (c.phase_6_vm_bytecode || []).slice(0, 5).join("\n") + "\n" +
        "NATIVE ARM64: " + ((c.target_emission && c.target_emission.arm64_asm) || []).join(" | ") + "\n" +
        "PYINSTALLER ONEFILE HELPER: " + d.pyinstaller_onefile_script;
      info.textContent = "3D 6-PHASE AST->IR->ELF MESH ACTIVE | PE:" + pe.dos_magic + " | ISA:" + ((c.target_emission && c.target_emission.host_isa) || "ARM64");
    } catch (e) {
      info.textContent = "COMPILER/PE ROUTE ERROR";
    }
    runBtn.textContent = "6-PHASE COMPILER + PE/VM";
  });

  const toggleBtn = mkBtn("TOGGLE ELITE LOG", "#38bdf8", function () {
    panel.style.display = panel.style.display === "none" ? "block" : "none";
  });

  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;gap:6px;";
  grp.appendChild(runBtn);
  grp.appendChild(toggleBtn);
  bar.appendChild(info);
  bar.appendChild(grp);
  document.body.appendChild(bar);
})();

(function () {
  if (document.getElementById("astra-v1155-expr-bar")) return;
  const bar = document.createElement("div");
  bar.id = "astra-v1155-expr-bar";
  bar.style.cssText = "position:fixed;bottom:158px;left:10px;right:10px;z-index:99996;background:rgba(4,16,24,0.95);border:1px solid #10b981;border-radius:6px;padding:6px 10px;font-family:Calibri,sans-serif;font-size:12px;color:#d1fae5;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;";

  const inp = document.createElement("input");
  inp.type = "text";
  inp.value = "out = (x * 8) + 64";
  inp.placeholder = "Enter expression e.g. out = (x * 8) + 64";
  inp.style.cssText = "background:#06202a;color:#6ee7b7;border:1px solid #10b981;border-radius:4px;padding:3px 7px;font-family:monospace;font-size:11px;min-width:190px;flex:1;";

  const status = document.createElement("span");
  status.textContent = "v1155 LIVE AST + VM + ARM64 + WASM (00 61 73 6D) READY";

  const outBox = document.createElement("pre");
  outBox.id = "astra-v1155-out-box";
  outBox.style.cssText = "display:none;position:fixed;bottom:198px;left:10px;right:10px;max-height:220px;overflow:auto;z-index:100002;background:rgba(2,10,16,0.97);border:1px solid #10b981;border-radius:6px;padding:8px;font-family:monospace;font-size:11px;color:#a7f3d0;white-space:pre-wrap;";
  document.body.appendChild(outBox);

  function pulse3DTargets() {
    if (!window.THREE || !window.scene) return;
    if (window.__astraV1155TargetMesh) window.scene.remove(window.__astraV1155TargetMesh);
    const grp = new window.THREE.Group();
    grp.position.set(1.8, 2.3, 2.2);
    const cols = [0x38bdf8, 0x10b981, 0xf59e0b, 0xec4899];
    for (let i = 0; i < 4; i++) {
      const m = new window.THREE.Mesh(
        new window.THREE.TetrahedronGeometry(0.32, 0),
        new window.THREE.MeshBasicMaterial({ color: cols[i], wireframe: true })
      );
      m.position.set(i * 0.9, 0, 0);
      grp.add(m);
    }
    window.scene.add(grp);
    window.__astraV1155TargetMesh = grp;
  }

  function mkBtn(label, color, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#05221c;color:" + color + ";border:1px solid " + color + ";border-radius:4px;padding:3px 8px;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;cursor:pointer;";
    b.onclick = fn;
    return b;
  }

  const compileBtn = mkBtn("COMPILE -> AST/VM/ARM64/WASM", "#34d399", async function () {
    compileBtn.textContent = "EMITTING...";
    try {
      const r = await fetch("http://localhost:8335/api/v1155/compile?expr=" + encodeURIComponent(inp.value));
      const d = await r.json();
      if (d.error) {
        status.textContent = d.error;
      } else {
        pulse3DTargets();
        const w = d.wasm_binary || {};
        outBox.style.display = "block";
        outBox.textContent =
          "EXPRESSION: " + d.expr + "\n" +
          "1. AST TREE: " + d.ast_tree + "\n" +
          "2. SSA IR: " + (d.ssa_ir || []).join(" | ") + "\n" +
          "3. PYTHON VM BYTECODE:\n" + (d.vm_bytecode || []).slice(0, 5).join("\n") + "\n" +
          "4. ARM64 ASM: " + (d.arm64_asm || []).join(" ; ") + "\n" +
          "5. x86_64 ASM: " + (d.x86_64_asm || []).join(" ; ") + "\n" +
          "6. WASM BINARY (" + w.size_bytes + "B): " + w.hex_bytes;
        status.textContent = "WASM:" + w.size_bytes + "B (" + w.wasm_magic + ") | 4 TARGETS EMITTED";
      }
    } catch (e) {
      status.textContent = "LIVE COMPILE ERROR";
    }
    compileBtn.textContent = "COMPILE -> AST/VM/ARM64/WASM";
  });

  const hideBtn = mkBtn("HIDE OUTPUT", "#94a3b8", function () {
    outBox.style.display = outBox.style.display === "none" ? "block" : "none";
  });

  const grp = document.createElement("div");
  grp.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1;";
  grp.appendChild(inp);
  grp.appendChild(compileBtn);
  grp.appendChild(hideBtn);
  bar.appendChild(status);
  bar.appendChild(grp);
  document.body.appendChild(bar);
})();

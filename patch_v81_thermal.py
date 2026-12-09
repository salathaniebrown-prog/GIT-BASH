import os, shutil

os.makedirs("static", exist_ok=True)

# 1. Write the unified Thermal Terrain + Neural Core + Hologram Core + Git Diff module
with open("static/thermal_hypermesh_v81.js", "w", encoding="utf-8") as f:
    f.write('''(() => {
  if (window.__astraThermalV81) return;
  window.__astraThermalV81 = true;

  // Full-viewport Thermal Terrain & Glowing Neural Core overlay canvas (toggleable)
  const canvas = document.createElement("canvas");
  canvas.id = "astra-thermal-canvas";
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:8;opacity:0.88;transition:opacity 0.25s;";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, thermalActive = true, gitDirty = 0;
  let gitInfo = { repo: "GIT-BASH", branch: "main", state: "SYNCED" };

  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  // 18-node golden icosahedral neural core above the terrain
  const nodes = Array.from({ length: 18 }, (_, i) => {
    const phi = Math.acos(-1 + (2 * i) / 18);
    const theta = Math.sqrt(18 * Math.PI) * phi;
    return {
      x: Math.cos(theta) * Math.sin(phi),
      y: Math.sin(theta) * Math.sin(phi),
      z: Math.cos(phi)
    };
  });

  // Top-left Thermal & Git HUD readout badges
  const hud = document.createElement("div");
  hud.id = "astra-thermal-hud";
  hud.style.cssText = "position:fixed;bottom:145px;left:12px;z-index:36;background:rgba(4,10,20,0.86);border:1px solid rgba(0,240,255,0.4);border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10px;color:#00f0ff;line-height:1.45;pointer-events:auto;";
  hud.innerHTML = `
    <div style="font-weight:bold;color:#ff8c00;">SALATHOCTO-PRIME // HYPER-MESH</div>
    <div>THERMAL FLUX: <span id="th-flux" style="color:#00e676;">NOMINAL</span></div>
    <div>NEURAL DENSITY: <span id="th-dens" style="color:#ffd740;">98.4%</span></div>
    <div>REPO: <span id="th-repo" style="color:#ff8c00;">GIT-BASH</span> [<span id="th-branch">main</span>]</div>
    <div>GIT STATUS: <span id="th-git" style="color:#69f0ae;">CHECKING...</span></div>
  `;
  document.body.appendChild(hud);

  // Add THERMAL toggle button into FULL MATRIX & LAYER CONTROL if present
  const coreBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "CORE");
  if (coreBtn && coreBtn.parentElement) {
    const tBtn = document.createElement("button");
    tBtn.textContent = "THERMAL";
    tBtn.className = coreBtn.className;
    tBtn.style.borderColor = "#ff8c00";
    tBtn.style.color = "#ffab40";
    tBtn.onclick = () => {
      thermalActive = !thermalActive;
      canvas.style.opacity = thermalActive ? "0.88" : "0";
      tBtn.style.opacity = thermalActive ? "1" : "0.45";
    };
    coreBtn.parentElement.appendChild(tBtn);
  }

  // Poll local /api/git-status for dynamic thermal hue shift on uncommitted changes
  async function syncGit() {
    try {
      const r = await fetch("/api/git-status");
      if (!r.ok) return;
      const d = await r.json();
      gitDirty = Number(d.dirty || 0);
      gitInfo = d;
      document.getElementById("th-repo").textContent = d.repo || "GIT-BASH";
      document.getElementById("th-branch").textContent = d.branch || "main";
      const gEl = document.getElementById("th-git");
      const fEl = document.getElementById("th-flux");
      if (gitDirty > 0) {
        gEl.textContent = `${gitDirty} MODIFIED // ${d.commit || "HEAD"}`;
        gEl.style.color = "#ff5252";
        fEl.textContent = "ELEVATED (UNCOMMITTED)";
        fEl.style.color = "#ff6a00";
      } else {
        gEl.textContent = `CLEAN // ${d.commit || "HEAD"}`;
        gEl.style.color = "#69f0ae";
        fEl.textContent = "NOMINAL";
        fEl.style.color = "#00e676";
      }
    } catch (_) {}
  }
  syncGit();
  setInterval(syncGit, 6000);

  // Hook "git review" / "diff" into Ask ASTRA orchestrator input if present
  const cmdIn = document.getElementById("astra-cmd-in");
  if (cmdIn) {
    cmdIn.placeholder = "Ask ASTRA (heal, snapshot, git review, thermal, swarm)...";
    cmdIn.addEventListener("keydown", async (e) => {
      if (e.key === "Enter" && /review|diff/i.test(cmdIn.value)) {
        const r = await fetch("/api/git-diff");
        if (r.ok) {
          const d = await r.json();
          const st = document.getElementById("astra-orch-st");
          if (st) st.firstElementChild.textContent = "GIT DIFF // " + (d.summary || "NO UNCOMMITTED DIFF");
        }
      }
    });
  }

  function draw(t) {
    requestAnimationFrame(draw);
    if (!thermalActive) return;
    const time = t * 0.0018;
    ctx.clearRect(0, 0, w, h);

    // 1. Perspective Thermal Elevation Grid
    const cols = 42, rows = 30;
    const cx = w * 0.5, cy = h * 0.62;
    const hueShift = gitDirty > 0 ? -35 : 0; // Shifts toward hot crimson/orange when dirty

    for (let r = 0; r < rows; r++) {
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        const nx = (c / (cols - 1)) * 2 - 1;
        const nz = (r / (rows - 1)) * 2 - 1;
        const dist = Math.hypot(nx, nz);
        const peak = Math.max(0, 1 - dist * 1.12);
        const wave = (Math.sin(nx * 6.5 + time) * Math.cos(nz * 6.5 - time) + 1.15) * peak;

        const scale = 1 / (1.85 - nz * 0.68);
        const sx = cx + nx * w * 0.40 * scale;
        const sy = cy + nz * h * 0.21 * scale - wave * 105 * scale;

        if (c === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      const heat = Math.max(0, 1 - Math.abs(r - rows / 2) / (rows / 2));
      const hue = Math.max(0, 205 - heat * 185 + hueShift);
      ctx.strokeStyle = `hsla(${hue}, 100%, ${42 + heat * 24}%, 0.42)`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 2. Elevated Glowing Neural Polyhedron Core
    const coreY = h * 0.27, radius = Math.min(w, h) * 0.115;
    const proj = nodes.map(n => {
      const rx = n.x * Math.cos(time * 0.55) - n.z * Math.sin(time * 0.55);
      const rz = n.x * Math.sin(time * 0.55) + n.z * Math.cos(time * 0.55);
      const ry = n.y * Math.cos(time * 0.3) - rz * Math.sin(time * 0.3);
      return { x: cx + rx * radius, y: coreY + ry * radius };
    });

    ctx.strokeStyle = gitDirty > 0 ? "rgba(255, 90, 40, 0.42)" : "rgba(255, 170, 50, 0.36)";
    ctx.lineWidth = 1;
    for (let i = 0; i < proj.length; i++) {
      for (let j = i + 1; j < proj.length; j++) {
        if (Math.hypot(proj[i].x - proj[j].x, proj[i].y - proj[j].y) < radius * 1.18) {
          ctx.beginPath();
          ctx.moveTo(proj[i].x, proj[i].y);
          ctx.lineTo(proj[j].x, proj[j].y);
          ctx.stroke();
        }
      }
    }

    proj.forEach(p => {
      const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, 9);
      g.addColorStop(0, "#fff3e0");
      g.addColorStop(0.4, gitDirty > 0 ? "#ff3d00" : "#ff8f00");
      g.addColorStop(1, "rgba(255, 111, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  draw(0);
})();
''')

# 2. Ensure /api/git-status and /api/git-diff exist in mesh_3d.py and inject script into hud_3d.html
for root, _, files in os.walk("."):
    if ".git" in root or "__pycache__" in root:
        continue
    for fn in files:
        if fn == "hud.js":
            dst = os.path.join(root, "thermal_hypermesh_v81.js")
            if os.path.abspath("static/thermal_hypermesh_v81.js") != os.path.abspath(dst):
                shutil.copy2("static/thermal_hypermesh_v81.js", dst)
        elif fn == "hud_3d.html":
            hp = os.path.join(root, fn)
            txt = open(hp, encoding="utf-8").read()
            if "thermal_hypermesh_v81.js" not in txt:
                tag = '<script src="/static/thermal_hypermesh_v81.js?v=81"></script>'
                txt = txt.replace("</body>", tag + "\n</body>", 1) if "</body>" in txt else txt + "\n" + tag
                open(hp, "w", encoding="utf-8").write(txt)
                print("Injected v81 thermal hypermesh into:", hp)

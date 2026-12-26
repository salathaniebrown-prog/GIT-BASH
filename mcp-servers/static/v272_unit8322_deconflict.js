(function () {
  if (window.__ASTRA_V281) return;
  window.__ASTRA_V281 = true;

  const st = document.createElement("style");
  st.textContent = `
    #astra-bar { position:fixed; top:6px; left:50%; transform:translateX(-50%); z-index:999999; display:flex; gap:4px; background:#040f16; border:1px solid #00ffcc; padding:4px 7px; border-radius:6px; font:10px monospace; }
    #astra-bar button { background:#08242a; color:#00ffcc; border:1px solid #00ffcc; padding:3px 6px; border-radius:4px; font-size:10px; }
    #astra-drawer { position:fixed; top:38px; left:8px; right:8px; max-height:42vh; overflow-y:auto; z-index:999990; display:none; grid-template-columns:repeat(auto-fill,minmax(165px,1fr)); gap:6px; background:rgba(4,14,20,0.95); border:1px solid #00ffcc; padding:8px; border-radius:6px; }
    .astra-flat { position:static !important; width:100% !important; max-width:100% !important; margin:0 !important; padding:5px !important; font-size:10px !important; transform:none !important; }
  `;
  document.head.appendChild(st);

  const bar = document.createElement("div");
  bar.id = "astra-bar";
  bar.innerHTML = '<b style="color:#7efce0;padding:3px">8322</b><button id="b-cards">CARDS:OFF</button><button id="b-focus">FOCUS</button><button id="b-gait">IDLE</button><button id="b-tun">TUNNEL</button><button id="b-exp">EXPORT</button>';
  document.body.appendChild(bar);

  const drw = document.createElement("div");
  drw.id = "astra-drawer";
  document.body.appendChild(drw);
  window.__ASTRA_DRW = drw;
})();
(function () {
  const drw = window.__ASTRA_DRW;
  function sweep() {
    Array.from(document.body.children).forEach((el) => {
      if (el.id === "astra-bar" || el.id === "astra-drawer" || el.tagName === "CANVAS" || el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
      if (el.classList.contains("hud-side") || el.classList.contains("hud-bottom")) {
        Array.from(el.children).forEach((c) => { c.classList.add("astra-flat"); drw.appendChild(c); });
        el.style.display = "none";
        return;
      }
      const p = getComputedStyle(el).position;
      if (p === "fixed" || p === "absolute") { el.classList.add("astra-flat"); drw.appendChild(el); }
    });
  }
  let open = false;
  document.getElementById("b-cards").onclick = function () {
    sweep(); open = !open; drw.style.display = open ? "grid" : "none";
    this.textContent = open ? "CARDS:ON" : "CARDS:OFF";
  };
  window.__GAITS = Array.of("IDLE", "PATROL", "SCAN");
  window.__GIDX = 0;
  document.getElementById("b-gait").onclick = function () {
    window.__GIDX = (window.__GIDX + 1) % 3;
    this.textContent = window.__GAITS.at(window.__GIDX);
  };
  document.getElementById("b-exp").onclick = async function () {
    const r = await fetch("/api/tunnel_status").then((x) => x.json()).catch(() => ({}));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(Array.of(JSON.stringify(r, null, 2))));
    a.download = "astra_v281.json"; a.click();
  };
  setInterval(async () => {
    if (document.hidden) return;
    const d = await fetch("/api/tunnel_status").then((x) => x.json()).catch(() => ({}));
    const b = document.getElementById("b-tun");
    if (b) b.textContent = (d.status || "").includes("LIVE") ? "TUN:LIVE" : "TUN:WAIT";
  }, 8000);
  setTimeout(sweep, 900);
  setTimeout(sweep, 2400);
})();
(function () {
  function spawn() {
    const T = window.THREE;
    const sc = window.scene || (window.__ASTRA_HOOK && window.__ASTRA_HOOK.scene) || (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.scene);
    if (!T || !sc) return false;
    const old = sc.getObjectByName("ASTRA_UNIT_8322");
    if (old) sc.remove(old);

    const root = new T.Group(); root.name = "ASTRA_UNIT_8322";
    const mA = new T.MeshStandardMaterial({ color: 0x3b4856, metalness: 0.85, roughness: 0.25 });
    const mF = new T.MeshStandardMaterial({ color: 0x161e26, metalness: 0.7, roughness: 0.4 });
    const mV = new T.MeshBasicMaterial({ color: 0x00f6ff });
    const mC = new T.MeshBasicMaterial({ color: 0xff7b29 });
    const add = (p, g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

    add(root, new T.BoxGeometry(1.18, 1.26, 0.68), mA, 0, 2.35, 0);
    add(root, new T.BoxGeometry(0.82, 0.65, 0.52), mF, 0, 1.55, 0);
    add(root, new T.OctahedronGeometry(0.17, 1), mC, 0, 2.48, 0.35);
    const head = new T.Group(); head.position.set(0, 3.05, 0);
    add(head, new T.BoxGeometry(0.56, 0.56, 0.62), mA, 0, 0.3, 0.04);
    add(head, new T.BoxGeometry(0.45, 0.11, 0.08), mV, 0, 0.32, 0.35);
    root.add(head);

    const limbs = Array.of();
    Array.of(-1, 1).forEach((s) => {
      const arm = new T.Group(); arm.position.set(s * 0.88, 2.75, 0);
      add(arm, new T.BoxGeometry(0.46, 0.5, 0.6), mA, 0, 0, 0);
      add(arm, new T.BoxGeometry(0.28, 1.2, 0.32), mA, s * 0.08, -0.85, 0.1);
      const leg = new T.Group(); leg.position.set(s * 0.34, 1.35, 0);
      add(leg, new T.BoxGeometry(0.35, 1.7, 0.4), mA, 0, -0.85, 0);
      root.add(arm); root.add(leg); limbs.push(arm, leg);
    });
    root.position.set(0, 0.5, 0); root.scale.setScalar(1.35); sc.add(root);

    document.getElementById("b-focus").onclick = () => {
      const c = window.camera || (window.__ASTRA_HOOK && window.__ASTRA_HOOK.camera);
      if (c) { c.position.set(0, 3.3, 7.2); c.lookAt(0, 2.3, 0); }
    };
    let t = 0;
    const loop = () => {
      if (!document.hidden) {
        t += 0.03;
        const g = window.__GAITS.at(window.__GIDX);
        head.rotation.y = Math.sin(t) * (g === "SCAN" ? 0.55 : 0.18);
        const sw = g === "PATROL" ? Math.sin(t * 1.8) * 0.42 : 0;
        limbs.at(0).rotation.x = -sw; limbs.at(2).rotation.x = sw;
        limbs.at(1).rotation.x = sw; limbs.at(3).rotation.x = -sw;
      }
      requestAnimationFrame(loop);
    };
    loop();
    return true;
  }
  const iv = setInterval(() => { if (spawn()) clearInterval(iv); }, 600);
})();

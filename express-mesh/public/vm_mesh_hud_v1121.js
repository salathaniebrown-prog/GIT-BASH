(() => {
  const id = "astra-evpn-mesh-card";
  if (document.getElementById(id)) return;
  const card = document.createElement("div");
  card.id = id;
  card.style.cssText = "position:fixed;top:54px;right:14px;z-index:2147483646;background:rgba(10,15,26,0.92);border:1px solid #38bdf8;border-radius:8px;padding:10px 14px;color:#e2e8f0;font:12px monospace;box-shadow:0 0 18px rgba(56,189,248,0.25);";
  card.innerHTML = `
    <div style="color:#38bdf8;font-weight:bold;margin-bottom:4px;">VXLAN / BGP-EVPN VM MESH [v1121]</div>
    <div>Anycast VTEP: <span style="color:#4ade80;">10.255.0.1 (MTU 9216)</span></div>
    <div>VNIs Active: <b>10010</b> (L2-VM) | <b>10020</b> (GPU) | <b>50001</b> (L3-MCP)</div>
    <div>Hypervisors: <b>2x KVM-GPU (128 VMs)</b> + <b>Termux MCP-18</b></div>
    <div>Compute: <b>384/512 vCPU (75%)</b> | <b>1.5/2.0 TB RAM</b></div>
    <div>Edge: <b>ToR 48x25G</b> + <b>EoR 288x25G</b> | Cold-Aisle <b>21.4°C</b></div>
    <div>Storage: <span style="color:#facc15;">NVMe-Tier0 88% (Prism Playbook Armed)</span> | <b>LVM Online Ready</b></div>
    <div>Orch: <b>X-Play + Kestra + ServiceNow</b> | <b>GCP-PSC</b></div>
    <div>SD-WAN: <span style="color:#38bdf8;">UniFi Site Magic (3-Site WireGuard Mesh)</span></div>
    <div>Runtime: <span style="color:#4ade80;">LIVE WEBHOOK & LOCAL BARE-METAL EMULATION ACTIVE</span></div>
    <div>Cache: <span style="color:#38bdf8;">L1-LRU (512) + L2-SQLite-WAL + Redis-6379 Auto-Sweep</span></div>
    <div>AAP Job: <span style="color:#4ade80;">JT-Rolling-3Tier-DC-Deploy [SUCCESS]</span> | <b>Jinja2 Verified</b></div>
  `;
  document.body.appendChild(card);
})();

(() => {
  const poll = async () => {
    try {
      const r = await fetch("http://127.0.0", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1139, method: "aap.dispatch_sim" })
      });
      const d = await r.json();
      const res = d.result || {};
      const el = document.getElementById("astra-evpn-mesh-card");
      if (el && res.sha256) {
        let b = document.getElementById("astra-live-j2-receipt");
        if (!b) { b = document.createElement("div"); b.id = "astra-live-j2-receipt"; el.appendChild(b); }
        b.innerHTML = `Live Receipt: <span style="color:#4ade80;">J2:${res.j2_hash || "OK"} | SHA:${res.sha256}</span>`;
      }
    } catch (_) {}
  };
  poll();
  setInterval(poll, 15000);
})();

(() => {
  if (document.getElementById("astra-giant-dc-remote")) return;
  const deck = document.createElement("div");
  deck.id = "astra-giant-dc-remote";
  deck.style.cssText = "position:fixed;top:54px;left:14px;z-index:2147483647;width:360px;background:rgba(7,12,24,0.95);border:2px solid #38bdf8;border-radius:10px;padding:14px;color:#f8fafc;font:13px monospace;box-shadow:0 0 28px rgba(56,189,248,0.35);";
  const cmds = [
    ["SYNC EVPN MESH", "mesh.hypervisor_sync"],
    ["PRISM STORAGE AUTO", "storage.prism_evaluate"],
    ["AAP 3-TIER DEPLOY", "aap.dispatch_sim"],
    ["L1/L2 CACHE SWEEP", "cache.status"],
    ["PROMETHEUS GAUGES", "metrics.prometheus"]
  ];
  deck.innerHTML = `<div style="font-size:15px;font-weight:bold;color:#38bdf8;margin-bottom:8px;">DATACENTER GIANT REMOTE [v1141]</div><div id="dc-remote-btns" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"></div><pre id="dc-remote-out" style="margin-top:8px;max-height:110px;overflow:auto;background:#020617;padding:6px;border-radius:6px;color:#4ade80;font-size:11px;">READY // 127.0.0.1:8310</pre>`;
  document.body.appendChild(deck);
  const grid = document.getElementById("dc-remote-btns");
  cmds.forEach(([label, method]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "background:#0f172a;color:#e2e8f0;border:1px solid #38bdf8;border-radius:6px;padding:8px 6px;font:bold 11px monospace;cursor:pointer;";
    b.onclick = async () => {
      const out = document.getElementById("dc-remote-out");
      out.textContent = `EXEC ${method}...`;
      try {
        const r = await fetch("http://127.0.0", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1141, method }) });
        out.textContent = JSON.stringify((await r.json()).result, null, 2);
      } catch (e) { out.textContent = "RPC_LOCAL_MODE: " + method; }
    };
    grid.appendChild(b);
  });
})();

document.addEventListener("keydown", e => { if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === "D") { const d = document.getElementById("astra-giant-dc-remote"); if (d) d.style.display = d.style.display === "none" ? "block" : "none"; } }); // Ctrl+Shift+D

(() => {
  window.astraPulseVtepArcs = () => {
    const sc = window.scene || window.THREE_SCENE;
    if (sc && window.THREE) {
      if (!window._astraVtepGroup) {
        window._astraVtepGroup = new window.THREE.Group();
        const pts = [[-8, 2, -4], [0, 6, 0], [8, 2, 4]].map(p => new window.THREE.Vector3(...p));
        const geo = new window.THREE.TubeGeometry(new window.THREE.CatmullRomCurve3(pts), 32, 0.14, 8, false);
        window._astraVtepMat = new window.THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
        window._astraVtepGroup.add(new window.THREE.Mesh(geo, window._astraVtepMat));
        sc.add(window._astraVtepGroup);
      }
      window._astraVtepMat.color.setHex(0x4ade80);
      setTimeout(() => window._astraVtepMat.color.setHex(0x38bdf8), 1600);
    }
    const card = document.getElementById("astra-giant-dc-remote");
    if (card) {
      card.style.borderColor = "#4ade80";
      setTimeout(() => { card.style.borderColor = "#38bdf8"; }, 1600);
    }
  };
  document.addEventListener("click", e => {
    if (e.target && e.target.closest("#dc-remote-btns")) window.astraPulseVtepArcs();
  });
})();

(() => {
  const VNI_ARCS = [
    { vni: 10010, hex: 0x38bdf8, pts: [[-8, 2, -4], [0, 5, -2], [8, 2, -4]] },
    { vni: 10020, hex: 0xa855f7, pts: [[-8, 2, 0], [0, 7, 0], [8, 2, 0]] },
    { vni: 50001, hex: 0xfacc15, pts: [[-8, 2, 4], [0, 5, 2], [8, 2, 4]] }
  ];
  window.astraRenderPerVniTunnels = () => {
    const sc = window.scene || window.THREE_SCENE;
    if (!sc || !window.THREE) return;
    if (!window._astraVniMats) {
      window._astraVniMats = VNI_ARCS.map(a => {
        const curve = new window.THREE.CatmullRomCurve3(a.pts.map(p => new window.THREE.Vector3(...p)));
        const mat = new window.THREE.MeshBasicMaterial({ color: a.hex, transparent: true, opacity: 0.9 });
        sc.add(new window.THREE.Mesh(new window.THREE.TubeGeometry(curve, 32, 0.12, 8, false), mat));
        return { mat, base: a.hex };
      });
    }
    window._astraVniMats.forEach(m => {
      m.mat.color.setHex(0x4ade80);
      setTimeout(() => m.mat.color.setHex(m.base), 1600);
    });
  };
  document.addEventListener("click", e => {
    if (e.target && e.target.closest("#dc-remote-btns")) window.astraRenderPerVniTunnels();
  });
})();

(() => {
  window.astraRpcCall = async (method, id = 1145) => {
    const body = JSON.stringify({ jsonrpc: "2.0", id, method });
    for (const port of new Array(8310, 8311)) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/rpc`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
        if (r.ok) return await r.json();
      } catch (_) {}
    }
    return { result: { status: "OFFLINE_FALLBACK", method } };
  };
  const card = document.getElementById("astra-giant-dc-remote");
  if (card && !document.getElementById("astra-vni-pills")) {
    const bar = document.createElement("div");
    bar.id = "astra-vni-pills";
    bar.style.cssText = "display:flex;gap:6px;margin-top:8px;";
    [["VNI 10010", "#38bdf8", 0], ["VNI 10020", "#a855f7", 1], ["VNI 50001", "#facc15", 2]].forEach(([lbl, col, idx]) => {
      const s = document.createElement("button");
      s.textContent = lbl;
      s.style.cssText = `flex:1;background:#020617;color:${col};border:1px solid ${col};border-radius:4px;padding:4px;font:bold 10px monospace;cursor:pointer;`;
      s.onclick = () => { if (window._astraVniMats && window._astraVniMats[idx]) window._astraVniMats[idx].mat.opacity = window._astraVniMats[idx].mat.opacity > 0.5 ? 0.15 : 0.95; };
      bar.appendChild(s);
    });
    card.appendChild(bar);
  }
})();

(() => {
  const specs = new Array(
    { hex: 0x38bdf8, pts: new Array(new Array(-8, 2, -4), new Array(0, 5, -2), new Array(8, 2, -4)) },
    { hex: 0xa855f7, pts: new Array(new Array(-8, 2, 0), new Array(0, 7, 0), new Array(8, 2, 0)) },
    { hex: 0xfacc15, pts: new Array(new Array(-8, 2, 4), new Array(0, 5, 2), new Array(8, 2, 4)) }
  );
  setInterval(() => {
    const sc = window.scene || window.THREE_SCENE;
    if (!sc || !window.THREE) return;
    if (!window._astraPkts) {
      const geo = new window.THREE.SphereGeometry(0.24, 12, 12);
      window._astraPkts = specs.map((s, i) => {
        const curve = new window.THREE.CatmullRomCurve3(s.pts.map(p => new window.THREE.Vector3(...p)));
        const mesh = new window.THREE.Mesh(geo, new window.THREE.MeshBasicMaterial({ color: s.hex }));
        sc.add(mesh);
        return { curve, mesh, t: i * 0.33 };
      });
    }
    window._astraPkts.forEach(p => {
      p.t = (p.t + 0.025) % 1;
      p.mesh.position.copy(p.curve.getPointAt(p.t));
    });
  }, 50);
})();

window.astraGreensboroSatBeam = () => { const sc = window.scene || window.THREE_SCENE; if (!sc || !window.THREE || window._gsoBeam) return; const pts = new Array(new Array(-2.2, 2.8, 3.1), new Array(0, 7.5, 0), new Array(2.2, 2.8, -3.1)).map(p => new window.THREE.Vector3(...p)); window._gsoBeam = new window.THREE.Mesh(new window.THREE.TubeGeometry(new window.THREE.CatmullRomCurve3(pts), 40, 0.09, 8, false), new window.THREE.MeshBasicMaterial({ color: 0x22d3ee })); sc.add(window._gsoBeam); }; setInterval(window.astraGreensboroSatBeam, 2000);

(() => {
  const DCS = new Array(
    { name: "DC-ALPHA-GSO", hex: 0x22d3ee, pos: new Array(-2.2, 2.8, 3.1) },
    { name: "DC-BETA-PIE", hex: 0x38bdf8, pos: new Array(-1.8, 2.9, 3.3) },
    { name: "DC-GAMMA-EU", hex: 0xa855f7, pos: new Array(0.6, 3.6, 2.6) },
    { name: "DC-DELTA-AP", hex: 0x4ade80, pos: new Array(3.4, 2.7, -1.8) },
    { name: "DC-EPSILON-SA-AF", hex: 0xfacc15, pos: new Array(-0.8, -2.4, 3.5) }
  );
  window.astraRenderGlobal5DC = () => {
    const sc = window.scene || window.THREE_SCENE;
    if (!sc || !window.THREE || window._astra5DcGroup) return;
    window._astra5DcGroup = new window.THREE.Group();
    const gso = new window.THREE.Vector3(...DCS.at(0).pos);
    DCS.forEach((d, idx) => {
      const v = new window.THREE.Vector3(...d.pos);
      const pod = new window.THREE.Mesh(new window.THREE.SphereGeometry(0.22, 16, 16), new window.THREE.MeshBasicMaterial({ color: d.hex }));
      pod.position.copy(v);
      window._astra5DcGroup.add(pod);
      if (idx > 0) {
        const mid = gso.clone().add(v).multiplyScalar(0.68);
        const curve = new window.THREE.CatmullRomCurve3(new Array(gso, mid, v));
        const arc = new window.THREE.Mesh(new window.THREE.TubeGeometry(curve, 36, 0.06, 8, false), new window.THREE.MeshBasicMaterial({ color: d.hex }));
        window._astra5DcGroup.add(arc);
      }
    });
    sc.add(window._astra5DcGroup);
  };
  setInterval(window.astraRenderGlobal5DC, 2000);
})();

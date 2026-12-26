(function () {
  document.getElementById("sov-prov-bar")?.remove();
  const host = window.location.hostname || Array.of("127", "0", "0", "1").join(".");
  const bar = document.createElement("div");
  bar.id = "sov-prov-bar";
  bar.style.cssText = "display:none;position:fixed;bottom:108px;left:12px;z-index:99999;width:360px;padding:8px 10px;background:rgba(4,11,20,.95);border:1px solid #38bdf8;border-radius:6px;box-shadow:0 0 18px rgba(56,189,248,.3);font:11px monospace;color:#e0fdfb";
  bar.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:5px"><strong style="color:#38bdf8">H100 VDC SLICE PROVISIONER</strong><button id="pv-x" style="background:0;border:0;color:#f87171;font:bold 11px monospace">X</button></div><div style="display:flex;gap:4px"><select id="pv-zone" style="flex:1;background:#0f172a;color:#00ffcc;border:1px solid #00ffcc;border-radius:4px;padding:4px;font:10px monospace"><option value="DC-ALPHA-GREENSBORO">DC-ALPHA (GSO)</option><option value="DC-BETA-PIEDMONT">DC-BETA (PIED)</option></select><select id="pv-gpu" style="background:#0f172a;color:#fbbf24;border:1px solid #fbbf24;border-radius:4px;padding:4px;font:10px monospace"><option value="32">32 H100</option><option value="64">64 H100</option></select><button id="pv-go" style="background:#22c55e;color:#041018;border:0;border-radius:4px;padding:4px 8px;font:bold 10px monospace">DEPLOY</button></div><div id="pv-msg" style="margin-top:4px;color:#39ff14;font-size:10px"></div>`;
  document.body.appendChild(bar);
  let heatOn = true;
  const halos = new Map();
  document.getElementById("pv-x").onclick = () => { bar.style.display = "none"; };
  document.getElementById("pv-go").onclick = async () => {
    const zone = document.getElementById("pv-zone").value, gpus = parseInt(document.getElementById("pv-gpu").value, 10);
    const vni = 10300 + Math.floor(Math.random() * 600);
    const r = await fetch(`http://${host}:8374/api/vdc/provision`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dc_zone: zone, h100_slices: gpus, vni: vni, nvme_tb: gpus === 64 ? 4 : 2 }) }).then(x => x.json());
    document.getElementById("pv-msg").textContent = `Provisioned ${r.provisioned} (${gpus} H100 | VNI ${vni})`;
  };
  setInterval(() => {
    if (!window.THREE || !window.scene) return;
    window.scene.children.filter(o => o.name?.startsWith("VDC_")).forEach(rk => {
      let ring = halos.get(rk.name);
      if (!ring) {
        ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.2, 24), new THREE.MeshBasicMaterial({ color: "#00ffcc", side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
        ring.rotation.x = -Math.PI / 2; window.scene.add(ring); halos.set(rk.name, ring);
      }
      ring.visible = heatOn; ring.position.set(rk.position.x, 0.06, rk.position.z);
      const load = Math.min(1, (rk.userData?.vdcMeta?.height_scale || 1) / 4);
      const col = load > 0.7 ? "#ef4444" : (load > 0.35 ? "#f59e0b" : "#00ffcc");
      ring.material.color.set(col);
      if (heatOn && rk.material) { rk.material.emissive.set(col); rk.material.emissiveIntensity = 0.55; }
    });
  }, 1000);
  window.toggleHeatmap = () => { heatOn = !heatOn; return heatOn; };
  window.toggleProvisioner = () => { bar.style.display = bar.style.display === "none" ? "block" : "none"; };
})();

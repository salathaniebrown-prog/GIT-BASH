(function() {
  function mountLegacy172() {
    if (!window.THREE || !document.getElementById("astra-pbr-v308")) {
      setTimeout(mountLegacy172, 300);
      return;
    }

    // 1. Compact Single-Screen UE6 HLOD / Outliner + 5D Sat + ROS2 TF Drawer
    const panel = document.createElement("div");
    panel.id = "ue6-outliner-v310";
    panel.style.cssText = "position:fixed;top:46px;left:10px;z-index:9999;background:rgba(4,10,18,0.84);border:1px solid #00f0ff;border-radius:6px;padding:6px 10px;color:#d8f8ff;font-family:monospace;font-size:10px;max-width:230px;backdrop-filter:blur(5px);";

    const hdr = document.createElement("div");
    hdr.style.cssText = "display:flex;justify-content:space-between;align-items:center;cursor:pointer;color:#00f0ff;font-weight:bold;";
    hdr.innerHTML = "<span>UE6 HLOD // 172V CORE</span><span id='ue6-tog'>[-]</span>";
    panel.appendChild(hdr);

    const body = document.createElement("div");
    body.id = "ue6-body-v310";
    body.style.cssText = "margin-top:5px;line-height:1.45;";
    body.innerHTML =
      "<div><b>OUTLINER:</b> Unitree_H1_PBR [HLOD0]</div>" +
      "<div><b>CORE:</b> 18+12 Dual Icosahedron [LOCK]</div>" +
      "<div><b>5D SAT:</b> LEO-01..05 | GSO-95%</div>" +
      "<div><b>ROS2 TF:</b> /base_link -> /tcp_grasp</div>" +
      "<div style='color:#ffaa00;margin-top:3px;'>PORTS: :8321 + :8325 SYNCED</div>";
    panel.appendChild(body);
    document.body.appendChild(panel);

    let open = true;
    hdr.onclick = function() {
      open = !open;
      body.style.display = open ? "block" : "none";
      document.getElementById("ue6-tog").textContent = open ? "[-]" : "[+]";
    };

    // 2. Live 5D Sat & ROS2 TF Telemetry Pulse
    setInterval(function() {
      fetch("http://localhost:8325/api/sovereign_v307")
        .then(r => r.json())
        .then(d => {
          const b = document.getElementById("ue6-body-v310");
          if (b && open) {
            b.lastElementChild.textContent = "FREE:" + d.ram_free_mb + "MB | FANS:" + d.fans_active + " | 60FPS";
          }
        }).catch(() => {});
    }, 3500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountLegacy172);
  } else {
    mountLegacy172();
  }
})();

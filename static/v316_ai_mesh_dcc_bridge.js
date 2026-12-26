(function() {
  function mountV316() {
    const canvas = document.getElementById("astra-pbr-v315");
    if (!window.THREE || !canvas) { setTimeout(mountV316, 250); return; }

    const old = document.getElementById("dcc-bridge-v316");
    if (old) old.remove();

    const dock = document.createElement("div");
    dock.id = "dcc-bridge-v316";
    dock.style.cssText = "position:fixed;top:46px;right:10px;z-index:9999;background:rgba(3,10,20,0.88);border:1px solid #ffaa00;border-radius:8px;padding:7px 10px;color:#fff5d6;font-family:monospace;font-size:10px;max-width:240px;backdrop-filter:blur(6px);";
    dock.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;'>" +
      "<b style='color:#ffaa00;'>AI MESH EVO // DCC v316</b>" +
      "<span id='dcc-tog' style='cursor:pointer;color:#00f5ff;margin-left:8px;'>[-]</span>" +
      "</div>" +
      "<div id='dcc-body' style='margin-top:5px;line-height:1.45;'>" +
      "<div><b>ENGINE:</b> Llama-Mesh + ComfyUI</div>" +
      "<div id='dcc-poly'><b>RETOPO:</b> 482K -> 18.4K Quads</div>" +
      "<div id='dcc-bake'><b>PBR BAKE:</b> High->Low ORM Ready</div>" +
      "<div style='margin-top:5px;display:flex;gap:4px;'>" +
      "<button id='btn-topo' style='background:#00f5ff;color:#000;border:none;border-radius:4px;padding:3px 6px;font-weight:bold;'>QUAD MESH</button>" +
      "<button id='btn-bake' style='background:#ffaa00;color:#000;border:none;border-radius:4px;padding:3px 6px;font-weight:bold;'>BAKE PBR</button>" +
      "</div></div>";
    document.body.appendChild(dock);

    let open = true;
    document.getElementById("dcc-tog").onclick = () => {
      open = !open;
      document.getElementById("dcc-body").style.display = open ? "block" : "none";
      document.getElementById("dcc-tog").textContent = open ? "[-]" : "[+]";
    };
    let quadWire = false;
    let bakeStep = 0;

    document.getElementById("btn-topo").onclick = () => {
      quadWire = !quadWire;
      document.getElementById("btn-topo").textContent = quadWire ? "SOLID PBR" : "QUAD MESH";
      document.getElementById("dcc-poly").innerHTML = quadWire
        ? "<b>TOPOLOGY:</b> AI Quad-Flow Active"
        : "<b>RETOPO:</b> 482K -> 18.4K Quads";
      window.dispatchEvent(new CustomEvent("astra-topo-toggle", { detail: { wire: quadWire } }));
    };

    
    document.getElementById("btn-bake").onclick = () => {
      const bEl = document.getElementById("dcc-bake");
      bEl.innerHTML = "<b>PBR BAKE:</b> Probing :8188 / :11434...";
      fetch("http://localhost:8325/api/bake_pbr_v319")
        .then(r => r.json())
        .then(d => {
          bEl.innerHTML = "<b>" + d.engine + ":</b> " + d.preset.label;
          window.dispatchEvent(new CustomEvent("astra-pbr-apply", { detail: d.preset }));
        }).catch(() => {
          bEl.innerHTML = "<b>PBR BAKE:</b> Local ORM Fallback";
        });
    };

  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountV316);
  else mountV316();
})();

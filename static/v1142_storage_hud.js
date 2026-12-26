(function () {
  window.devicePixelRatio = 1.0;
  const API = "http://localhost:8375";
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;bottom:12px;left:12px;width:350px;background:#080e18;border:1px solid #00f0ff;color:#e6f7ff;font-family:Calibri,sans-serif;font-size:12px;padding:10px;z-index:9999;";
  box.innerHTML = "<div style='display:flex;justify-content:space-between;margin-bottom:6px;'><b>STORAGE // NASA // LEADGEN (:8375)</b><span id='gsl-st' style='color:#00ff9d;'>LIVE</span></div><div id='gsl-b'>Loading...</div><div id='gsl-n' style='margin-top:5px;color:#7dd3fc;'>NASA: STANDBY</div><div id='gsl-l' style='margin-top:3px;color:#a7f3d0;'>LEAD: STANDBY</div><div style='margin-top:7px;display:grid;grid-template-columns:1fr 1fr;gap:4px;'><button id='b1'>+ NVME</button><button id='b2'>+ NASA</button><button id='b3'>+ LEAD</button><button id='b4'>COMPACT</button></div>";
  document.body.appendChild(box);

  async function pull() {
    try {
      const r = await fetch(API + "/api/telemetry");
      const d = await r.json();
      const lines = Array.of();
      d.shards.forEach(function (s) {
        lines.push("<div>" + s.node + ": " + s.rows + " blk | " + s.leads + " leads</div>");
      });
      document.getElementById("gsl-b").innerHTML = lines.join("");
      document.getElementById("gsl-n").textContent = "NASA: " + d.nasa;
      document.getElementById("gsl-l").textContent = "LEAD: " + d.lead;
    } catch (e) {
      document.getElementById("gsl-st").textContent = "OFFLINE";
    }
  }

  async function go(op) {
    const r = await fetch(API + "/api/exec?op=" + op);
    const j = await r.json();
    document.getElementById("gsl-st").textContent = j.status + " " + j.ms + "ms";
    pull();
  }

  document.getElementById("b1").onclick = function () { go("ingest"); };
  document.getElementById("b2").onclick = function () { go("nasa"); };
  document.getElementById("b3").onclick = function () { go("lead"); };
  document.getElementById("b4").onclick = function () { go("compact"); };
  setInterval(pull, 3000);
  pull();
})();

(function addNavPill() {
  if (document.getElementById("pill-8375-storage")) return;
  const links = Array.from(document.querySelectorAll("a, button, span, div"));
  const target = links.find(function (el) {
    return el.children.length === 0 && el.textContent && el.textContent.indexOf("8435") !== -1;
  });
  if (!target || !target.parentElement) return;
  const pill = document.createElement("a");
  pill.id = "pill-8375-storage";
  pill.href = "http://localhost:8375/api/telemetry";
  pill.target = "_blank";
  pill.textContent = ":8375 STORAGE+NASA";
  pill.style.cssText = "margin-left:6px;padding:3px 8px;border:1px solid #00f0ff;color:#00f0ff;background:rgba(0,240,255,0.1);font-family:Calibri,sans-serif;font-size:11px;text-decoration:none;border-radius:3px;";
  target.parentElement.insertBefore(pill, target.nextSibling);
})();

(function addGmailBtn() {
  const b4 = document.getElementById("b4");
  if (!b4 || document.getElementById("b5-gmail")) return;
  const btn = document.createElement("button");
  btn.id = "b5-gmail";
  btn.textContent = "SEND GMAIL";
  btn.style.cssText = "grid-column:span 2;background:#052e16;color:#4ade80;border:1px solid #4ade80;font-family:Calibri;cursor:pointer;margin-top:2px;";
  btn.onclick = async function () {
    const r = await fetch("http://localhost:8376/dispatch");
    const j = await r.json();
    document.getElementById("gsl-st").textContent = "SENT " + j.dispatched;
  };
  b4.parentElement.appendChild(btn);
})();

(function spawnStorage3DCluster() {
  if (!window.THREE || window.__v1144StorageGroup) return;

  function attachCluster(scene) {
    if (!scene || !scene.isScene || window.__v1144StorageGroup) return;
    const group = new THREE.Group();
    group.name = "GIANT_STORAGE_CLUSTER_V1144";
    group.position.set(5.2, 0, 0);

    const colors = Array.of(0x00f0ff, 0x38bdf8, 0x34d399);
    const racks = Array.of();

    for (let i = 0; i < 3; i++) {
      const geo = new THREE.BoxGeometry(0.9, 2.4, 1.1);
      const edges = new THREE.EdgesGeometry(geo);
      const mat = new THREE.LineBasicMaterial({ color: colors[i] });
      const tower = new THREE.LineSegments(edges, mat);
      tower.position.set(i * 1.25, 1.2, 0);
      group.add(tower);
      racks.push(tower);
    }

    scene.add(group);
    window.__v1144StorageGroup = group;

    setInterval(async function () {
      try {
        const res = await fetch("http://localhost:8375/api/telemetry");
        const data = await res.json();
        data.shards.forEach(function (s, idx) {
          if (racks[idx]) {
            const pulse = 1.0 + Math.min(0.45, (s.rows % 25) * 0.018);
            racks[idx].scale.y = pulse;
            racks[idx].position.y = 1.2 * pulse;
          }
        });
      } catch (e) {}
    }, 3000);
  }

  if (window.scene && window.scene.isScene) {
    attachCluster(window.scene);
  } else {
    const origAdd = THREE.Scene.prototype.add;
    THREE.Scene.prototype.add = function () {
      const res = origAdd.apply(this, arguments);
      attachCluster(this);
      return res;
    };
  }
})();

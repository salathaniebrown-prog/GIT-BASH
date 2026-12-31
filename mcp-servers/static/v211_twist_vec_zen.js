(function () {
  if (window.__ASTRA_V211_ACTIVE) return;
  window.__ASTRA_V211_ACTIVE = true;

  let vecArrow = null;
  let holdTimer = null;
  let lastTwist = { lx: 0, az: 0 };
  let zenMode = false;

  const baseFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.indexOf(":8310/rpc") !== -1 && init && typeof init.body === "string") {
      try {
        const body = JSON.parse(init.body);
        if (body.method === "ros2.publish_twist" && body.params) {
          const lx = Number((body.params.linear && body.params.linear.x) || 0);
          const az = Number((body.params.angular && body.params.angular.z) || 0);
          lastTwist = { lx: lx, az: az };
          const pill = document.getElementById("astra-v211-twist");
          if (pill) pill.textContent = "VX:" + lx.toFixed(2) + " AZ:" + az.toFixed(2);
        }
      } catch (e) {}
    }
    return baseFetch.apply(this, arguments);
  };

  function postTwist(lx, az) {
    baseFetch("http://localhost:8310/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "ros2.publish_twist",
        params: { linear: { x: lx, y: 0, z: 0 }, angular: { x: 0, y: 0, z: az } }
      })
    }).catch(function () {});
  }

  function bindHoldDrive() {
    const pad = document.getElementById("astra-v210-pad");
    if (!pad || pad.dataset.v211Bound) return;
    pad.dataset.v211Bound = "1";
    const map = { FWD: { lx: 0.6, az: 0 }, REV: { lx: -0.4, az: 0 }, LEFT: { lx: 0, az: 0.9 }, RIGHT: { lx: 0, az: -0.9 } };
    Array.from(pad.querySelectorAll("button")).forEach(function (btn) {
      const cfg = map[btn.textContent];
      if (!cfg) return;
      const stopHold = function () {
        if (holdTimer) { clearInterval(holdTimer); holdTimer = null; postTwist(0, 0); }
      };
      btn.addEventListener("pointerdown", function () {
        stopHold();
        postTwist(cfg.lx, cfg.az);
        holdTimer = setInterval(function () { postTwist(cfg.lx, cfg.az); }, 100);
      });
      btn.addEventListener("pointerup", stopHold);
      btn.addEventListener("pointerleave", stopHold);
    });
  }

  function toggleZen(zenBtn) {
    zenMode = !zenMode;
    Array.from(document.body.children).forEach(function (el) {
      if (el.tagName === "CANVAS" || el.id === "astra-v211-zen-dock") return;
      if (zenMode) {
        el.dataset.v211PrevDisp = el.style.display || "";
        el.style.display = "none";
      } else {
        el.style.display = el.dataset.v211PrevDisp || "";
      }
    });
    zenBtn.style.display = zenMode ? "block" : "none";
  }

  function attachUi() {
    bindHoldDrive();
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v211-twist")) return;

    const pill = document.createElement("span");
    pill.id = "astra-v211-twist";
    pill.textContent = "VX:0.00 AZ:0.00";
    pill.style.cssText = "border:1px solid #00f0ff;color:#00f0ff;border-radius:4px;padding:1px 5px;font-size:10px";

    const dock = document.createElement("button");
    dock.id = "astra-v211-zen-dock";
    dock.textContent = "EXIT ZEN";
    dock.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:10001;background:rgba(8,14,24,0.85);color:#00f0ff;border:1px solid #00f0ff;border-radius:4px;padding:4px 8px;font-family:monospace;font-size:10px;display:none;cursor:pointer";
    dock.onclick = function () { toggleZen(dock); };
    document.body.appendChild(dock);

    const zBtn = document.createElement("button");
    zBtn.id = "astra-v211-zen";
    zBtn.textContent = "ZEN";
    zBtn.style.cssText = "background:#102232;color:#7cf5ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";
    zBtn.onclick = function () { toggleZen(dock); };

    bar.appendChild(pill);
    bar.appendChild(zBtn);
  }

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene) {
      if (!window.THREE) return;
      if (!vecArrow) {
        vecArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0.2, 0), 0.8, 0x00ff99);
        scene.add(vecArrow);
      }
      const pose = (window.ASTRA_TELEMETRY && window.ASTRA_TELEMETRY.pose) || { x: 0, z: 0 };
      vecArrow.position.set(pose.x || 0, 0.2, pose.z || 0);
      const speed = Math.abs(lastTwist.lx);
      vecArrow.visible = speed > 0.01 || Math.abs(lastTwist.az) > 0.01;
      if (vecArrow.visible) {
        vecArrow.setDirection(new THREE.Vector3(Math.sin(lastTwist.az), 0, lastTwist.lx >= 0 ? -1 : 1).normalize());
        vecArrow.setLength(Math.max(0.4, speed * 1.4));
      }
    });
  }

  setInterval(attachUi, 700);
})();

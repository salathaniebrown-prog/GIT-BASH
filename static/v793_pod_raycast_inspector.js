(function () {
  if (window.__v793RaycastLoaded) return;
  window.__v793RaycastLoaded = true;

  const CARD_ID = "v793-pod-inspector-card";
  let selectedMesh = null;
  let prevIntensity = 0.65;

  function ensureCard() {
    let card = document.getElementById(CARD_ID);
    if (card) return card;
    card = document.createElement("div");
    card.id = CARD_ID;
    Object.assign(card.style, {
      position: "fixed",
      bottom: "16px",
      left: "16px",
      width: "330px",
      background: "rgba(6, 12, 22, 0.94)",
      border: "1px solid #00f0ff",
      borderRadius: "6px",
      padding: "12px 14px",
      color: "#e0f7fa",
      fontFamily: "monospace",
      fontSize: "11px",
      lineHeight: "1.45",
      zIndex: "10000",
      display: "none",
      boxShadow: "0 0 20px rgba(0, 240, 255, 0.35)"
    });
    document.body.appendChild(card);
    return card;
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function resolveScene() {
    if (window.scene && window.scene.isScene) return window.scene;
    if (window.astraScene && window.astraScene.isScene) return window.astraScene;
    return null;
  }

  function resolveCamera() {
    if (window.camera && window.camera.isCamera) return window.camera;
    if (window.astraCamera && window.astraCamera.isCamera) return window.astraCamera;
    return null;
  }

  function renderInspector(meta) {
    const card = ensureCard();
    const isOnPrem = meta.type === "ON_PREM_GPU";
    const accent = isOnPrem ? "#00f0ff" : "#ffab00";
    card.style.borderColor = accent;

    let html = "<div style='display:flex;justify-content:space-between;align-items:center;'>";
    html += "<span style='color:" + accent + ";font-weight:bold'>" + (isOnPrem ? "ON-PREM GPU NODE" : "CLOUD VM MONOLITH") + "</span>";
    html += "<span id='v793-close' style='cursor:pointer;color:#ff5252;font-weight:bold'>[X]</span></div>";
    html += "<div style='font-size:12px;font-weight:bold;margin:4px 0 6px 0;color:#ffffff'>" + (meta.label || "UNKNOWN NODE") + "</div>";

    if (isOnPrem) {
      const capex = Number(meta.usd || 0);
      const vram = Number(meta.vram_gb || 96);
      const usdPerGb = vram > 0 ? capex / vram : 0;
      const equivCloudHr = 118.56;
      const breakEvenHrs = capex / equivCloudHr;
      const breakEvenDays = breakEvenHrs / 24.0;

      html += "<div>CapEx Price: <b>$" + fmt(capex) + "</b></div>";
      html += "<div>Total VRAM: <b>" + vram + " GB</b> ($" + fmt(usdPerGb) + "/GB)</div>";
      html += "<div style='margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,240,255,0.25);color:#76ff03'>";
      html += "ROI vs. 8x B200 Cloud ($118.56/hr):<br/>";
      html += "Break-Even: <b>" + fmt(breakEvenHrs) + " hrs (" + fmt(breakEvenDays) + " days)</b></div>";
    } else {
      const hr = Number(meta.hr_usd || 0);
      const mo = hr * 730;
      const yr = hr * 8760;
      const vram = Number(meta.vram_gb || 0);

      html += "<div>On-Demand Rate: <b>$" + fmt(hr) + " / hr</b></div>";
      html += "<div>Monthly Burn (730h): <b>$" + fmt(mo) + "</b></div>";
      html += "<div>Annual Burn (8760h): <b>$" + fmt(yr) + "</b></div>";
      html += "<div>GPU VRAM Pool: <b>" + (vram > 0 ? vram + " GB" : "CPU / In-Memory Only") + "</b></div>";
    }

    card.innerHTML = html;
    card.style.display = "block";

    const closeBtn = document.getElementById("v793-close");
    if (closeBtn) {
      closeBtn.onclick = function () {
        card.style.display = "none";
        if (selectedMesh && selectedMesh.material) {
          selectedMesh.material.emissiveIntensity = prevIntensity;
          selectedMesh = null;
        }
      };
    }
  }

  function handleTap(clientX, clientY) {
    const THREE = window.THREE;
    const scene = resolveScene();
    const camera = resolveCamera();
    const canvas = document.querySelector("canvas");
    if (!THREE || !scene || !camera || !canvas) return;

    const podGroup = scene.getObjectByName("v792_compute_matrix_pods");
    if (!podGroup) return;

    const rect = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, camera);

    const targets = Array.of();
    podGroup.children.forEach(function (child) {
      if (child.isMesh && child.userData && child.userData.type) {
        targets.push(child);
      }
    });

    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const hitMesh = hits.at(0).object;
      if (selectedMesh && selectedMesh.material) {
        selectedMesh.material.emissiveIntensity = prevIntensity;
      }
      selectedMesh = hitMesh;
      if (hitMesh.material && typeof hitMesh.material.emissiveIntensity === "number") {
        prevIntensity = hitMesh.material.emissiveIntensity;
        hitMesh.material.emissiveIntensity = 1.65;
      }
      renderInspector(hitMesh.userData);
    }
  }

  window.addEventListener("pointerdown", function (ev) {
    if (ev.target && ev.target.tagName === "CANVAS") {
      handleTap(ev.clientX, ev.clientY);
    }
  }, { passive: true });
})();

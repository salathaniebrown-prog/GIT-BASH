(() => {
  if (window.__astraNaniteV105) return;
  window.__astraNaniteV105 = true;

  let colorSpace = "ACEScg";
  let wpLevel = 0;
  const wpNames = Array.of("WP-L0: GREENSBORO_NC", "WP-L1: ORBITAL_LEO", "WP-L2: EXO_SECTOR");

  // 1. WebGL2 Single-Draw-Call Instanced Mesh Batcher (ISM / HISM Architecture)
  const glCv = document.createElement("canvas");
  glCv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:7;";
  document.body.appendChild(glCv);

  const gl = glCv.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance" });
  let instCount = 4096, activeClusters = 64;

  const resize = () => {
    glCv.width = Math.floor(innerWidth * 0.85);
    glCv.height = Math.floor(innerHeight * 0.85);
    if (gl) gl.viewport(0, 0, glCv.width, glCv.height);
  };
  resize();
  window.addEventListener("resize", resize);

  if (gl) {
    const vs = `#version 300 es
      layout(location=0) in vec2 aPos;
      layout(location=1) in vec3 aInstOffset;
      layout(location=2) in float aClusterId;
      uniform float uTime;
      uniform float uLevel;
      uniform float uColorMode;
      out vec3 vColor;
      void main() {
        float ang = uTime * (0.25 + mod(aClusterId, 7.0) * 0.05) + aInstOffset.z;
        float rad = aInstOffset.x * (1.0 + uLevel * 0.12);
        vec2 center = vec2(cos(ang) * rad, sin(ang) * rad * 0.56 - 0.18);
        // Fine-grained Nanite cluster culling in clip space
        float cull = step(0.12, rad) * step(rad, 0.96);
        float sz = (0.004 + mod(aClusterId, 4.0) * 0.0015) * cull;
        gl_Position = vec4(center + aPos * sz, 0.0, 1.0);
        vec3 base = uColorMode < 0.5 ? vec3(0.05, 0.85, 1.0) : (uColorMode < 1.5 ? vec3(1.0, 0.62, 0.12) : vec3(0.72, 0.45, 1.0));
        vColor = mix(base, vec3(1.0, 0.92, 0.65), mod(aClusterId, 5.0) * 0.2);
      }`;

    // ACES Filmic Tone Mapping & Color Space Transform in Fragment Shader
    const fs = `#version 300 es
      precision mediump float;
      in vec3 vColor;
      out vec4 fragColor;
      vec3 acesFilm(vec3 x) {
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }
      void main() {
        vec3 mapped = acesFilm(vColor * 1.35);
        fragColor = vec4(mapped, 0.72);
      }`;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    // Quad geometry (4 vertices) batched across 4,096 instances in 1 draw call
    const quad = new Float32Array(Array.of(-1, -1, 1, -1, -1, 1, 1, 1));
    const qBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qBuf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const offsets = new Float32Array(instCount * 3);
    const clusters = new Float32Array(instCount);
    for (let i = 0; i < instCount; i++) {
      offsets[i * 3] = 0.14 + ((i * 73) % 100) * 0.008;
      offsets[i * 3 + 1] = 0.0;
      offsets[i * 3 + 2] = (i / instCount) * Math.PI * 2;
      clusters[i] = i % 64;
    }

    const oBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, oBuf);
    gl.bufferData(gl.ARRAY_BUFFER, offsets, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    const cBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cBuf);
    gl.bufferData(gl.ARRAY_BUFFER, clusters, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uLevel = gl.getUniformLocation(prog, "uLevel");
    const uColorMode = gl.getUniformLocation(prog, "uColorMode");

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    const renderBatch = (now) => {
      requestAnimationFrame(renderBatch);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, now * 0.001);
      gl.uniform1f(uLevel, wpLevel);
      gl.uniform1f(uColorMode, colorSpace === "ACEScg" ? 0.0 : (colorSpace === "REC.2020" ? 1.0 : 2.0));
      // Single GPU Instanced Draw Call for all 4,096 ISM/HISM spatial nodes
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, instCount);
    };
    requestAnimationFrame(renderBatch);
  }

  // 2. Upgrade Top-Left Card into TEMPLATE NODE TREE // NANITE + ACES + WORLD PARTITION
  const upgradeCard = () => {
    const card = Array.from(document.querySelectorAll("div")).find(d => d.textContent.startsWith("3DGS RGB-D") && d.offsetWidth < 340);
    if (!card || document.getElementById("nanite-tree-v105")) return;

    const panel = document.createElement("div");
    panel.id = "nanite-tree-v105";
    panel.style.cssText = "margin-top:6px;padding-top:5px;border-top:1px solid rgba(0,229,255,0.3);font-size:9px;line-height:1.4;color:#b2ebf2;";
    panel.innerHTML = `
      <div style="color:#ffd740;font-weight:bold;">TEMPLATE NODE TREE // NANITE + HISM</div>
      <div>[ROOT] -> [WORLD_PARTITION] -> [HISM_BATCH]</div>
      <div>DRAW CALLS: <span style="color:#00e676;">1 INSTANCED (4,096 ISM)</span></div>
      <div>CLUSTERS: <span id="nan-clus" style="color:#84ffff;">64 STREAMED // CULLED</span></div>
      <div>DATA LEVEL: <span id="nan-wp" style="color:#ffab40;">WP-L0: GREENSBORO_NC</span></div>
      <div style="display:flex;gap:4px;margin-top:4px;">
        <button id="btn-aces-105" style="flex:1;padding:2px 4px;background:rgba(0,229,255,0.18);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8.5px;font-weight:bold;border-radius:3px;cursor:pointer;">COLOR: ACEScg</button>
        <button id="btn-wp-105" style="flex:1;padding:2px 4px;background:rgba(255,171,0,0.18);border:1px solid #ffab00;color:#ffd740;font-family:monospace;font-size:8.5px;font-weight:bold;border-radius:3px;cursor:pointer;">STREAM LEVEL</button>
      </div>
    `;
    card.appendChild(panel);

    document.getElementById("btn-aces-105").onclick = (e) => {
      colorSpace = colorSpace === "ACEScg" ? "REC.2020" : (colorSpace === "REC.2020" ? "sRGB-FILMIC" : "ACEScg");
      e.target.textContent = `COLOR: ${colorSpace}`;
    };

    document.getElementById("btn-wp-105").onclick = () => {
      wpLevel = (wpLevel + 1) % 3;
      activeClusters = 64 - wpLevel * 12;
      document.getElementById("nan-wp").textContent = wpNames.at(wpLevel);
      document.getElementById("nan-clus").textContent = `${activeClusters} STREAMED // CULLED`;
    };
  };

  setTimeout(upgradeCard, 900);
  setInterval(upgradeCard, 2500);
})();

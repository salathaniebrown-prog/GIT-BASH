(function() {
  function bootV325() {
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    const canvas = document.createElement("canvas");
    canvas.id = "astra-3dgs-v325";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;display:block;background:#02050a;touch-action:none;";
    document.body.prepend(canvas);

    const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" }) || canvas.getContext("webgl");
    if (!gl) return;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener("resize", resize);
    resize();

    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}";
    const fs = [
      "precision highp float;",
      "uniform vec2 r;uniform float t;uniform float uTh;uniform float uPh;",
      "uniform float uRxPulse;uniform float uWatchdog;uniform float uSplats;",
      "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
      "// 3D Gaussian Splatting Translucent Ellipsoid Field + Internal Watchdog Kernel",
      "vec4 evalSplatField(vec3 p){",
      "  vec3 q=p;q.xz*=rot(t*0.35);q.xy*=rot(t*0.22);",
      "  // Multi-scale lattice of anisotropic translucent ellipsoids",
      "  vec3 cell=fract(q*2.6)-0.5;",
      "  vec3 aniso=vec3(cell.x*1.8,cell.y*0.85,cell.z*1.4);",
      "  float rShell=length(q);",
      "  float mloBand1=abs(length(vec2(length(q.xz)-2.45,q.y))-0.42);",
      "  vec3 q2=q;q2.yz*=rot(1.35+t*0.45);",
      "  float mloBand2=abs(length(vec2(length(q2.xz)-3.25,q2.y))-0.32);",
      "  float mask=exp(-mloBand1*3.4)+exp(-mloBand2*3.8)+exp(-abs(rShell-1.65)*3.2);",
      "  float gauss=exp(-dot(aniso,aniso)*11.5)*mask*uSplats;",
      "  // Internal Watchdog Core inside the translucent ellipsoid shell",
      "  float wdCore=exp(-length(q)*(2.4-0.15*uWatchdog))*(1.3+0.5*sin(t*4.5+uRxPulse));",
      "  vec3 col5G=vec3(0.0,0.95,1.0)*exp(-mloBand1*2.8);",
      "  vec3 col6G=vec3(0.78,0.32,1.0)*exp(-mloBand2*3.0);",
      "  vec3 colWD=vec3(1.0,0.78,0.18)*wdCore;",
      "  return vec4(col5G+col6G+colWD+vec3(0.1,0.85,0.95)*gauss,gauss*0.55+wdCore*0.65);",
      "}",
      "void main(){",
      "  vec2 uv=(gl_FragCoord.xy*2.0-r)/min(r.x,r.y);",
      "  vec3 ro=vec3(0.0,0.1,7.3);ro.yz*=rot(uPh);ro.xz*=rot(uTh);",
      "  vec3 fwd=normalize(-ro);vec3 right=normalize(cross(fwd,vec3(0.0,1.0,0.0)));vec3 up=cross(right,fwd);",
      "  vec3 rd=normalize(fwd*1.6+uv.x*right+uv.y*up);",
      "  float T=1.0,td=2.0,dt=0.11;vec3 acc=vec3(0.0);",
      "  for(int i=0;i<88;i++){",
      "    vec3 p=ro+rd*td;vec4 s=evalSplatField(p);",
      "    if(s.a>0.01){float al=1.0-exp(-s.a*dt*3.2);acc+=T*al*s.rgb;T*=(1.0-al);if(T<0.02)break;}",
      "    td+=dt;",
      "  }",
      "  vec3 bg=vec3(0.008,0.016,0.032)*T;",
      "  gl_FragColor=vec4(pow(acc+bg,vec3(0.84)),1.0);",
      "}"
    ].join("\n");

    function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.of(-1,-1, 1,-1, -1,1, 1,1)), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uR = gl.getUniformLocation(prog, "r"), uT = gl.getUniformLocation(prog, "t");
    const uTh = gl.getUniformLocation(prog, "uTh"), uPh = gl.getUniformLocation(prog, "uPh");
    const uRx = gl.getUniformLocation(prog, "uRxPulse"), uWd = gl.getUniformLocation(prog, "uWatchdog");
    const uSp = gl.getUniformLocation(prog, "uSplats");
    const hud = document.createElement("div");
    hud.style.cssText = "position:fixed;top:10px;left:10px;right:10px;z-index:9999;background:rgba(3,10,20,0.9);border:1px solid #00f5ff;border-radius:8px;padding:7px 10px;color:#e0fbff;font-family:monospace;font-size:10px;";
    hud.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;'>" +
      "<b style='color:#00f5ff;'>WIFI-7 MLO + 3DGS ELLIPSOIDS // v325</b>" +
      "<span id='wd-badge' style='background:#ffaa00;color:#000;border-radius:4px;padding:2px 6px;font-weight:bold;'>WATCHDOG: SYNC</span>" +
      "</div>" +
      "<div id='mlo-line' style='color:#7ef9ff;margin-top:3px;'>MLO: 5GHz+6GHz STR | 1.25M TRANSLUCENT SPLATS</div>" +
      "<div id='wd-list' style='color:#ffd27d;margin-top:2px;'>CORE DAEMONS: AUDITING...</div>";
    document.body.appendChild(hud);

    const bar = document.createElement("div");
    bar.style.cssText = "position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;gap:7px;background:rgba(3,10,20,0.9);border:1px solid #00f5ff;border-radius:10px;padding:6px 11px;";
    function mkB(txt, col) {
      const b = document.createElement("button");
      b.textContent = txt;
      b.style.cssText = "background:#061828;color:" + col + ";border:1px solid " + col + ";border-radius:6px;padding:5px 9px;font-family:monospace;font-size:11px;font-weight:bold;";
      return b;
    }
    const bCam = mkB("CAM:ORBIT", "#00f5ff"), bSpl = mkB("SPLATS:1.25M", "#00f5ff"), bShd = mkB("SHED", "#ffaa00");
    bar.append(bCam, bSpl, bShd);
    document.body.appendChild(bar);

    const st = { th: 0.4, ph: 0.25, rxPulse: 1.0, wdCount: 2, splats: 1.25, auto: true, lastRx: 0 };
    bCam.onclick = () => { st.auto = !st.auto; bCam.textContent = st.auto ? "CAM:ORBIT" : "CAM:MANUAL"; };
    bSpl.onclick = () => {
      st.splats = st.splats > 1.0 ? 0.65 : 1.25;
      bSpl.textContent = st.splats > 1.0 ? "SPLATS:1.25M" : "SPLATS:CORE";
    };

    function syncWiFi7Watchdog() {
      fetch("http://localhost:8325/api/wifi7_mlo_v325")
        .then(r => r.json())
        .then(d => {
          const delta = Math.max(0, d.rx_mb - st.lastRx);
          st.lastRx = d.rx_mb;
          st.rxPulse += delta * 2.5 + 0.4;
          st.wdCount = d.watchdog_count || 1;
          document.getElementById("wd-badge").textContent = "WATCHDOG: " + st.wdCount + " ACTIVE";
          document.getElementById("mlo-line").textContent =
            d.iface.toUpperCase() + " [" + d.rssi_dbm + "dBm] | RX:" + d.rx_mb + "MB TX:" + d.tx_mb + "MB | FREE:" + d.ram_avail_mb + "MB";
          document.getElementById("wd-list").textContent =
            "INSIDE CORE: " + (d.watchdog_alive || Array.of("hypermesh_8325")).join(" + ");
          bShd.textContent = "FREE:" + d.ram_avail_mb + "M";
        }).catch(() => {});
    }
    bShd.onclick = syncWiFi7Watchdog;
    setInterval(syncWiFi7Watchdog, 2500);
    syncWiFi7Watchdog();

    let drag = false, px = 0, py = 0;
    canvas.addEventListener("pointerdown", e => { drag = true; st.auto = false; px = e.clientX; py = e.clientY; });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      st.th += (e.clientX - px) * 0.008;
      st.ph = Math.max(-1.2, Math.min(1.2, st.ph + (e.clientY - py) * 0.008));
      px = e.clientX; py = e.clientY;
    });

    let t = 0;
    function frame() {
      requestAnimationFrame(frame);
      t += 0.016;
      if (st.auto) st.th += 0.006;
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, t);
      gl.uniform1f(uTh, st.th);
      gl.uniform1f(uPh, st.ph);
      gl.uniform1f(uRx, st.rxPulse);
      gl.uniform1f(uWd, st.wdCount);
      gl.uniform1f(uSp, st.splats);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    frame();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootV325);
  else bootV325();
})();

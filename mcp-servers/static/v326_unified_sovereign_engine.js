(function() {
  function bootUnifiedV326() {
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    const canvas = document.createElement("canvas");
    canvas.id = "astra-unified-v326";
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
      "uniform float uLayer;uniform float uRadar;uniform float uFans;uniform float uLoad;",
      "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
      "float sdTorus(vec3 p,vec2 q){return length(vec2(length(p.xz)-q.x,p.y))-q.y;}",
      "float mapSolid(vec3 p){",
      "  vec3 q=p;q.xz*=rot(t*0.35);q.xy*=rot(t*0.2);",
      "  float a=atan(q.z,q.x)*(1.7+uLoad*0.3)+q.y*1.4;",
      "  q.xz*=rot(a*0.35);",
      "  float d1=sdTorus(q,vec2(2.15,0.26));",
      "  vec3 q2=q;q2.yz*=rot(1.57+t*0.4);",
      "  float d2=sdTorus(q2,vec2(2.85,0.10));",
      "  float core=length(q)-0.98+0.14*sin(q.x*5.0+t*3.0)*sin(q.y*5.0)*sin(q.z*5.0);",
      "  float d=min(min(d1,d2),core);",
      "  if(uRadar>0.5){float flr=abs(p.y+2.3)-0.015;float rg=abs(fract(length(p.xz)*0.45-t*0.4)-0.5)-0.04;d=min(d,max(flr,rg));}",
      "  return d;",
      "}",
      "vec4 mapVolumetric(vec3 p){",
      "  vec3 q=p;q.xz*=rot(t*0.3);q.xy*=rot(t*0.18);",
      "  vec3 cell=fract(q*2.5)-0.5;",
      "  vec3 aniso=vec3(cell.x*1.7,cell.y*0.85,cell.z*1.4);",
      "  float band=abs(length(vec2(length(q.xz)-3.25,q.y))-0.45);",
      "  float gauss=exp(-dot(aniso,aniso)*11.0)*exp(-band*3.2);",
      "  float nerf=exp(-abs(length(q)-2.2)*2.6)*(0.5+0.5*sin(length(q)*3.5-t*2.2));",
      "  vec3 cSplat=mix(vec3(0.0,0.95,1.0),vec3(0.78,0.3,1.0),0.5+0.5*sin(q.y*2.0+t));",
      "  return vec4(cSplat*(gauss+nerf*0.6),(gauss*0.48+nerf*0.25)*uFans);",
      "}",
      "void main(){",
      "  vec2 uv=(gl_FragCoord.xy*2.0-r)/min(r.x,r.y);",
      "  vec3 ro=vec3(0.0,0.25,7.8);ro.yz*=rot(uPh);ro.xz*=rot(uTh);",
      "  vec3 fwd=normalize(-ro);vec3 right=normalize(cross(fwd,vec3(0.0,1.0,0.0)));vec3 up=cross(right,fwd);",
      "  vec3 rd=normalize(fwd*1.6+uv.x*right+uv.y*up);",
      "  float T=1.0,td=1.8,dt=0.11;vec3 acc=vec3(0.0);",
      "  for(int i=0;i<84;i++){",
      "    vec3 p=ro+rd*td;",
      "    if(uLayer<1.5){",
      "      float ds=mapSolid(p);",
      "      if(ds<0.004){",
      "        vec2 e=vec2(0.003,0.0);",
      "        vec3 n=normalize(vec3(mapSolid(p+e.xyy)-mapSolid(p-e.xyy),mapSolid(p+e.yxy)-mapSolid(p-e.yxy),mapSolid(p+e.yyx)-mapSolid(p-e.yyx)));",
      "        float diff=max(dot(n,normalize(vec3(0.6,0.9,0.7))),0.16);",
      "        float fres=pow(1.0-max(dot(n,-rd),0.0),3.0);",
      "        vec3 solidCol=vec3(1.0,0.78,0.22)*diff+vec3(0.0,0.96,1.0)*fres*1.7;",
      "        acc+=T*solidCol;T=0.0;break;",
      "      }",
      "    }",
      "    if(uLayer!=1.0){",
      "      vec4 v=mapVolumetric(p);",
      "      if(v.a>0.01){float al=1.0-exp(-v.a*dt*2.8);acc+=T*al*v.rgb;T*=(1.0-al);if(T<0.02)break;}",
      "    }",
      "    td+=dt;",
      "  }",
      "  acc+=vec3(0.008,0.016,0.032)*T;",
      "  gl_FragColor=vec4(pow(acc,vec3(0.84)),1.0);",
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
    const uLy = gl.getUniformLocation(prog, "uLayer"), uRd = gl.getUniformLocation(prog, "uRadar");
    const uFn = gl.getUniformLocation(prog, "uFans"), uLd = gl.getUniformLocation(prog, "uLoad");
    const hud = document.createElement("div");
    hud.style.cssText = "position:fixed;top:10px;left:10px;right:10px;z-index:9999;background:rgba(3,10,20,0.9);border:1px solid #00f5ff;border-radius:8px;padding:7px 10px;color:#e0fbff;font-family:monospace;font-size:10px;";
    hud.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;'>" +
      "<b style='color:#00f5ff;'>ASTRA v326 // UNIFIED PBR + 3DGS + NeRF</b>" +
      "<span id='wd-badge' style='background:#00f5ff;color:#000;border-radius:4px;padding:2px 6px;font-weight:bold;'>SYNCING...</span>" +
      "</div>" +
      "<div id='mlo-line' style='color:#7ef9ff;margin-top:3px;'>GOLD PBR CORE + 3DGS SPLATS + 5D NeRF + RADAR</div>" +
      "<div id='wd-list' style='color:#ffd27d;margin-top:2px;'>WATCHDOG: CONNECTING TO :8325...</div>";
    document.body.appendChild(hud);

    const bar = document.createElement("div");
    bar.style.cssText = "position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;gap:5px;background:rgba(3,10,20,0.92);border:1px solid #00f5ff;border-radius:10px;padding:6px 8px;flex-wrap:nowrap;";
    function mkB(txt, col) {
      const b = document.createElement("button");
      b.textContent = txt;
      b.style.cssText = "background:#061828;color:" + col + ";border:1px solid " + col + ";border-radius:6px;padding:5px 7px;font-family:monospace;font-size:10px;font-weight:bold;white-space:nowrap;";
      return b;
    }
    const bCam = mkB("CAM:ORBIT", "#00f5ff");
    const bLay = mkB("LAYER:ALL", "#ffaa00");
    const bRad = mkB("RADAR:ON", "#00f5ff");
    const bFan = mkB("5K-FANS:ON", "#00f5ff");
    const bShd = mkB("SHED", "#ffaa00");
    bar.append(bCam, bLay, bRad, bFan, bShd);
    document.body.appendChild(bar);

    const st = { th: 0.4, ph: 0.25, layer: 0, radar: 1, fans: 1, load: 1.0, auto: true };
    bCam.onclick = () => { st.auto = !st.auto; bCam.textContent = st.auto ? "CAM:ORBIT" : "CAM:DRAG"; };
    bLay.onclick = () => {
      st.layer = (st.layer + 1) % 3;
      const names = Array.of("LAYER:ALL", "LAYER:SOLID", "LAYER:NeRF");
      bLay.textContent = names[st.layer];
    };
    bRad.onclick = () => { st.radar = st.radar ? 0 : 1; bRad.textContent = st.radar ? "RADAR:ON" : "RADAR:OFF"; };
    bFan.onclick = () => { st.fans = st.fans ? 0 : 1; bFan.textContent = st.fans ? "5K-FANS:ON" : "5K-FANS:OFF"; };

    function syncUnified() {
      fetch("http://localhost:8325/api/unified_v326")
        .then(r => r.json())
        .then(d => {
          st.load = Math.max(0.2, Math.min(3.5, d.cpu_load || 1.0));
          document.getElementById("wd-badge").textContent = "WD:" + d.watchdog_count + " LIVE";
          document.getElementById("mlo-line").textContent =
            d.iface.toUpperCase() + " RX:" + d.rx_mb + "MB TX:" + d.tx_mb + "MB | RAM:" + d.ram_avail_mb + "/" + d.ram_total_mb + "MB";
          document.getElementById("wd-list").textContent =
            "ACTIVE: " + (d.watchdog_alive || Array.of("hypermesh_8325")).join(" + ");
          bShd.textContent = "FREE:" + d.ram_avail_mb + "M";
        }).catch(() => {});
    }
    bShd.onclick = syncUnified;
    setInterval(syncUnified, 2500);
    syncUnified();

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
      gl.uniform1f(uLy, st.layer);
      gl.uniform1f(uRd, st.radar);
      gl.uniform1f(uFn, st.fans);
      gl.uniform1f(uLd, st.load);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    frame();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootUnifiedV326);
  else bootUnifiedV326();
})();

(function() {
  function bootV330() {
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    const canvas = document.createElement("canvas");
    canvas.id = "astra-spatial-v330";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;display:block;background:#02060e;touch-action:none;";
    document.body.prepend(canvas);
    const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" }) || canvas.getContext("webgl");
    if (!gl) return;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener("resize", resize); resize();
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}";
    const fs = [
      "precision highp float;",
      "uniform vec2 r;uniform float t;uniform float uTh;uniform float uPh;uniform float uZoom;",
      "uniform float uLayer;uniform float uRadar;uniform float uFans;uniform float uSatOn;uniform vec3 uSat0;uniform vec3 uSat1;",
      "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
      "float sdTorus(vec3 p,vec2 q){return length(vec2(length(p.xz)-q.x,p.y))-q.y;}",
      "float sdCap(vec3 p,vec3 a,vec3 b,float rad){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);return length(pa-ba*h)-rad;}",
      "float mapS(vec3 p){vec3 q=p;q.xz*=rot(t*0.35);q.xy*=rot(t*0.2);float a=atan(q.z,q.x)*1.85+q.y*1.4;q.xz*=rot(a*0.35);float d1=sdTorus(q,vec2(2.15,0.26));vec3 q2=q;q2.yz*=rot(1.57+t*0.4);float d2=sdTorus(q2,vec2(2.85,0.10));float core=length(q)-0.98+0.14*sin(q.x*5.0+t*3.0)*sin(q.y*5.0)*sin(q.z*5.0);float d=min(min(d1,d2),core);if(uRadar>0.5){float flr=abs(p.y+2.3)-0.015;float rg=abs(fract(length(p.xz)*0.45-t*0.4)-0.5)-0.04;d=min(d,max(flr,rg));}if(uSatOn>0.5){d=min(d,min(min(length(p-uSat0)-0.22,length(p-uSat1)-0.20),min(sdCap(p,vec3(0.0,-2.3,0.0),uSat0,0.018),sdCap(p,uSat0,uSat1,0.014))));}return d;}",
      "vec4 mapV(vec3 p){vec3 q=p;q.xz*=rot(t*0.3);q.xy*=rot(t*0.18);vec3 cell=fract(q*2.5)-0.5;vec3 aniso=vec3(cell.x*1.7,cell.y*0.85,cell.z*1.4);float band=abs(length(vec2(length(q.xz)-3.25,q.y))-0.45);float gauss=exp(-dot(aniso,aniso)*11.0)*exp(-band*3.2);float nerf=exp(-abs(length(q)-2.2)*2.6)*(0.5+0.5*sin(length(q)*3.5-t*2.2));vec3 cS=mix(vec3(0.0,0.95,1.0),vec3(0.78,0.3,1.0),0.5+0.5*sin(q.y*2.0+t));return vec4(cS*(gauss+nerf*0.6),(gauss*0.48+nerf*0.25)*uFans);}",
      "void main(){vec2 uv=(gl_FragCoord.xy*2.0-r)/min(r.x,r.y);vec3 ro=vec3(0.0,0.25,uZoom);ro.yz*=rot(uPh);ro.xz*=rot(uTh);vec3 fwd=normalize(-ro);vec3 rt=normalize(cross(fwd,vec3(0.0,1.0,0.0)));vec3 up=cross(rt,fwd);vec3 rd=normalize(fwd*1.6+uv.x*rt+uv.y*up);float T=1.0,td=1.8,dt=0.11;vec3 acc=vec3(0.0);for(int i=0;i<84;i++){vec3 p=ro+rd*td;if(uLayer<1.5){float ds=mapS(p);if(ds<0.004){vec2 e=vec2(0.003,0.0);vec3 n=normalize(vec3(mapS(p+e.xyy)-mapS(p-e.xyy),mapS(p+e.yxy)-mapS(p-e.yxy),mapS(p+e.yyx)-mapS(p-e.yyx)));acc+=T*(vec3(1.0,0.78,0.22)*max(dot(n,normalize(vec3(0.6,0.9,0.7))),0.16)+vec3(0.0,0.96,1.0)*pow(1.0-max(dot(n,-rd),0.0),3.0)*1.7);T=0.0;break;}}if(uLayer!=1.0){vec4 v=mapV(p);if(v.a>0.01){float al=1.0-exp(-v.a*dt*2.8);acc+=T*al*v.rgb;T*=(1.0-al);if(T<0.02)break;}}td+=dt;}gl_FragColor=vec4(pow(acc+vec3(0.008,0.016,0.032)*T,vec3(0.84)),1.0);}"
    ].join("\n");
    function sh(tp, sr) { const s = gl.createShader(tp); gl.shaderSource(s, sr); gl.compileShader(s); return s; }
    const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.of(-1,-1,1,-1,-1,1,1,1)), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, "r"), uT = gl.getUniformLocation(prog, "t"), uTh = gl.getUniformLocation(prog, "uTh"), uPh = gl.getUniformLocation(prog, "uPh"), uZm = gl.getUniformLocation(prog, "uZoom"), uLy = gl.getUniformLocation(prog, "uLayer"), uRd = gl.getUniformLocation(prog, "uRadar"), uFn = gl.getUniformLocation(prog, "uFans"), uSo = gl.getUniformLocation(prog, "uSatOn"), uS0 = gl.getUniformLocation(prog, "uSat0"), uS1 = gl.getUniformLocation(prog, "uSat1");
    const topBar = document.createElement("div");
    topBar.style.cssText = "position:fixed;top:6px;left:8px;right:8px;z-index:9999;display:flex;justify-content:space-between;align-items:center;background:rgba(4,12,24,0.88);border:1px solid #133b5c;border-radius:8px;padding:5px 9px;font-family:monospace;font-size:10px;color:#dff8ff;";
    topBar.innerHTML = "<div><b style='color:#00f5ff;'>ASTRA SPATIAL CORE // :8325</b></div><div style='display:flex;gap:4px;'><span id='p-nodes' style='border:1px solid #00f5ff;color:#00f5ff;border-radius:10px;padding:1px 6px;'>NODES 5/5</span><span id='p-kp' style='border:1px solid #ffaa00;color:#ffaa00;border-radius:10px;padding:1px 6px;'>KP 3.67</span><span id='p-fps' style='border:1px solid #00ffcc;color:#00ffcc;border-radius:10px;padding:1px 6px;'>60 FPS</span></div>";
    document.body.appendChild(topBar);

    const leftRail = document.createElement("div");
    leftRail.style.cssText = "position:fixed;top:40px;left:8px;z-index:9998;width:168px;pointer-events:none;font-family:monospace;font-size:8.5px;line-height:1.35;color:#cdeeff;text-shadow:0 1px 3px #000;";
    leftRail.innerHTML = "<div style='color:#6aa8c7;'>GREENSBORO LOS</div><b id='t-los'>36.07°N 79.79°W</b><div style='color:#6aa8c7;margin-top:4px;'>MESH THROUGHPUT</div><b id='t-net' style='color:#00f5ff;'>SYNCING...</b><div style='color:#6aa8c7;margin-top:4px;'>THREAT VECTOR // CISA</div><b id='t-kev' style='color:#ffaa00;'>1814 CATALOGED</b><div style='color:#6aa8c7;margin-top:4px;'>SOLAR WIND // NOAA</div><b id='t-sol'>442 km/s</b><div style='color:#6aa8c7;margin-top:4px;'>MCP 8310 + 8321 BRIDGE</div><b style='color:#00ffcc;'>8310/8321/8325 LIVE</b><div style='color:#6aa8c7;margin-top:4px;'>CRYPTO // SHA256+HMAC</div><b id='t-sig' style='color:#ffaa00;'>ARMED</b><div style='color:#6aa8c7;margin-top:4px;'>FREE RAM</div><b id='t-ram' style='color:#00f5ff;'>AUDITING...</b>";
    document.body.appendChild(leftRail);

    const st = { th: 0.4, ph: 0.25, zoom: 7.8, layer: 0, radar: 1, fans: 1, satOn: 1, auto: true, s0: Array.of(2.2, 1.1, 1.4), s1: Array.of(-2.4, 1.5, -1.2) };
    const rightCam = document.createElement("div");
    rightCam.style.cssText = "position:fixed;top:40px;right:8px;z-index:9999;display:flex;flex-direction:column;gap:4px;";
    Array.of({ n: "GLOBAL", th: 0.4, ph: 0.25, zm: 7.8, au: true }, { n: "GSO FOCUS", th: 1.1, ph: 0.12, zm: 5.8, au: false }, { n: "ISS LOCK", th: -0.7, ph: 0.35, zm: 6.4, au: false }, { n: "SOLAR", th: 0.0, ph: 0.05, zm: 5.2, au: false }, { n: "POLAR", th: 0.2, ph: 1.12, zm: 8.2, au: false }).forEach(pr => {
      const b = document.createElement("button"); b.textContent = pr.n;
      b.style.cssText = "background:rgba(6,22,38,0.88);color:#bfefff;border:1px solid #1b4d72;border-radius:6px;padding:4px 7px;font-family:monospace;font-size:8.5px;font-weight:bold;";
      b.onclick = () => { st.th = pr.th; st.ph = pr.ph; st.zoom = pr.zm; st.auto = pr.au; };
      rightCam.appendChild(b);
    });
    document.body.appendChild(rightCam);
    const badgeEls = Array.of({ id: "SOLAR CORE // B4.2", col: "#ffaa00", p: Array.of(0, 0.2, 0) }, { id: "STARLINK-11K // KA", col: "#00f5ff", p: null }, { id: "ISS 418KM // APEX", col: "#00ffcc", p: null }, { id: "CARBON [GSO]", col: "#88e8ff", p: Array.of(-2.1, -0.3, 1.2) }, { id: "HYDRO [TYO]", col: "#ff8866", p: Array.of(1.9, -0.6, -1.1) }).map(c => {
      const el = document.createElement("div"); el.textContent = c.id;
      el.style.cssText = "position:fixed;z-index:9997;pointer-events:none;font-family:monospace;font-size:8px;font-weight:bold;color:" + c.col + ";text-shadow:0 0 4px #000;";
      document.body.appendChild(el); return { el: el, p: c.p };
    });

    const mxBox = document.createElement("div");
    mxBox.style.cssText = "position:fixed;bottom:48px;left:8px;right:8px;z-index:9999;background:rgba(4,12,24,0.92);border:1px solid #16466b;border-radius:8px;padding:6px 8px;font-family:monospace;font-size:9px;color:#dff8ff;display:none;";
    mxBox.innerHTML = "<div id='mx-chips' style='display:flex;flex-wrap:wrap;gap:4px;'></div><div id='mx-json' style='margin-top:4px;color:#00ffcc;font-size:8.5px;'>active_telemetry.json // READY</div>";
    document.body.appendChild(mxBox);
    function mkC(txt, col, fn) { const b = document.createElement("button"); b.textContent = txt; b.style.cssText = "background:#071d30;color:" + col + ";border:1px solid " + col + ";border-radius:10px;padding:2px 7px;font-family:monospace;font-size:8.5px;font-weight:bold;"; b.onclick = () => fn(b); return b; }
    document.getElementById("mx-chips").append(
      mkC("LAYER:ALL", "#ffaa00", b => { st.layer = (st.layer + 1) % 3; b.textContent = Array.of("LAYER:ALL", "LAYER:SOLID", "LAYER:NeRF")[st.layer]; }),
      mkC("SATS:ON", "#00f5ff", b => { st.satOn = st.satOn ? 0 : 1; b.textContent = st.satOn ? "SATS:ON" : "SATS:OFF"; }),
      mkC("RADAR:ON", "#00f5ff", b => { st.radar = st.radar ? 0 : 1; b.textContent = st.radar ? "RADAR:ON" : "RADAR:OFF"; }),
      mkC("5K-FANS:ON", "#00f5ff", b => { st.fans = st.fans ? 0 : 1; b.textContent = st.fans ? "5K-FANS:ON" : "5K-FANS:OFF"; }),
      mkC("EXPORT NDJSON", "#00ffcc", () => { const a = document.createElement("a"); a.href = "http://localhost:8325/api/export_ndjson_v329?t=" + Date.now(); a.download = "ccsds_sha256_ledger.ndjson"; document.body.appendChild(a); a.click(); a.remove(); })
    );

    const bot = document.createElement("div");
    bot.style.cssText = "position:fixed;bottom:8px;left:8px;right:8px;z-index:9999;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;";
    function mkB(txt, col) { const b = document.createElement("button"); b.textContent = txt; b.style.cssText = "background:rgba(6,22,38,0.92);color:" + col + ";border:1px solid #1b4d72;border-radius:7px;padding:7px 4px;font-family:monospace;font-size:9.5px;font-weight:bold;"; return b; }
    const bHeal = mkB("HEAL 5", "#00f5ff"), bCasc = mkB("CASCADE SIM", "#00ffcc"), bSync = mkB("PULSE SYNC", "#ffaa00"), bMatx = mkB("MATRIX", "#00f5ff");
    bot.append(bHeal, bCasc, bSync, bMatx); document.body.appendChild(bot);
    bMatx.onclick = () => { mxBox.style.display = mxBox.style.display === "none" ? "block" : "none"; };
    bCasc.onclick = () => { st.layer = (st.layer + 1) % 3; };

    function syncAll() {
      fetch("http://localhost:8325/api/spatial_fusion_v330").then(r => r.json()).then(d => {
        if (d.s0) st.s0 = d.s0;
        if (d.s1) st.s1 = d.s1;
        document.getElementById("p-nodes").textContent = "NODES " + d.watchdog_count + "/5";
        document.getElementById("p-kp").textContent = "KP " + d.kp_index;
        document.getElementById("t-net").textContent = "RX " + d.rx_mb + "MB // TX " + d.tx_mb + "MB";
        document.getElementById("t-kev").textContent = d.kev_total + " CATALOGED";
        document.getElementById("t-sol").textContent = d.solar_wind + " km/s // " + d.grid_hz + "Hz";
        document.getElementById("t-sig").textContent = d.crypto_hmac;
        document.getElementById("t-ram").textContent = d.ram_avail_mb + " / " + d.ram_total_mb + " MB";
        bHeal.textContent = "HEAL " + d.watchdog_count;
        document.getElementById("mx-json").textContent = JSON.stringify({ rx: d.rx_mb, free: d.ram_avail_mb, wd: d.watchdog_alive });
      }).catch(() => {});
    }
    bHeal.onclick = syncAll; bSync.onclick = syncAll; setInterval(syncAll, 2500); syncAll();

    let drag = false, px = 0, py = 0, t = 0, frames = 0, lastF = performance.now();
    canvas.addEventListener("pointerdown", e => { drag = true; st.auto = false; px = e.clientX; py = e.clientY; });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", e => { if (drag) { st.th += (e.clientX - px) * 0.008; st.ph = Math.max(-1.2, Math.min(1.2, st.ph + (e.clientY - py) * 0.008)); px = e.clientX; py = e.clientY; } });
    function frame() {
      requestAnimationFrame(frame); t += 0.016; frames++;
      const now = performance.now();
      if (now - lastF >= 1000) { document.getElementById("p-fps").textContent = frames + " FPS"; frames = 0; lastF = now; }
      if (st.auto) st.th += 0.005;
      const sx0 = st.s0[0] * Math.cos(t * 0.25) - st.s0[2] * Math.sin(t * 0.25);
      const sz0 = st.s0[0] * Math.sin(t * 0.25) + st.s0[2] * Math.cos(t * 0.25);
      const sx1 = st.s1[0] * Math.cos(-t * 0.2) - st.s1[2] * Math.sin(-t * 0.2);
      const sz1 = st.s1[0] * Math.sin(-t * 0.2) + st.s1[2] * Math.cos(-t * 0.2);
      const w = window.innerWidth, h = window.innerHeight;
      badgeEls.forEach((b, i) => {
        const pt = i === 1 ? Array.of(sx0, st.s0[1], sz0) : (i === 2 ? Array.of(sx1, st.s1[1], sz1) : b.p);
        const cx = pt[0] * Math.cos(-st.th) - pt[2] * Math.sin(-st.th), cz = pt[0] * Math.sin(-st.th) + pt[2] * Math.cos(-st.th);
        const sc = 1.6 / Math.max(2.5, st.zoom - cz);
        b.el.style.left = Math.max(8, Math.min(w - 110, w * 0.5 + cx * sc * Math.min(w, h) * 0.45)) + "px";
        b.el.style.top = Math.max(42, Math.min(h - 58, h * 0.5 - pt[1] * sc * Math.min(w, h) * 0.45)) + "px";
      });
      gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, t); gl.uniform1f(uTh, st.th); gl.uniform1f(uPh, st.ph); gl.uniform1f(uZm, st.zoom); gl.uniform1f(uLy, st.layer); gl.uniform1f(uRd, st.radar); gl.uniform1f(uFn, st.fans); gl.uniform1f(uSo, st.satOn); gl.uniform3f(uS0, sx0, st.s0[1], sz0); gl.uniform3f(uS1, sx1, st.s1[1], sz1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    frame();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootV330);
  else bootV330();
})();

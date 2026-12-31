(function() {
  function bootSharpV324() {
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    const canvas = document.createElement("canvas");
    canvas.id = "astra-sharp-v324";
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
      "uniform vec2 r;uniform float t;uniform float uTheta;uniform float uPhi;",
      "uniform float uScale;uniform float uMode;uniform float uRadar;uniform float uFans;uniform float uLoad;",
      "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
      "float sdTorus(vec3 p,vec2 q){return length(vec2(length(p.xz)-q.x,p.y))-q.y;}",
      "float mapSolid(vec3 p){",
      "  p.xz*=rot(t*0.35);p.xy*=rot(t*0.2);",
      "  vec3 q=p;float a=atan(q.z,q.x)*(1.6+uLoad*0.4)+q.y*1.4;",
      "  q.xz*=rot(a*0.36);",
      "  float d1=sdTorus(q,vec2(2.35*uScale,0.32*uScale));",
      "  vec3 p2=p;p2.yz*=rot(1.57+t*0.4);",
      "  float d2=sdTorus(p2,vec2(3.4*uScale,0.11));",
      "  float core=length(p)-1.12*uScale+0.16*sin(p.x*5.0+t*3.0)*sin(p.y*5.0)*sin(p.z*5.0);",
      "  float d=min(min(d1,d2),core);",
      "  if(uRadar>0.5){float flr=abs(p.y+2.2)-0.015;float rg=abs(fract(length(p.xz)*0.45-t*0.4)-0.5)-0.04;d=min(d,max(flr,rg));}",
      "  return d;",
      "}",
      "void main(){",
      "  vec2 uv=(gl_FragCoord.xy*2.0-r)/min(r.x,r.y);",
      "  vec3 ro=vec3(0.0,0.2,7.4);ro.yz*=rot(uPhi);ro.xz*=rot(uTheta);",
      "  vec3 fwd=normalize(-ro);vec3 right=normalize(cross(fwd,vec3(0.0,1.0,0.0)));vec3 up=cross(right,fwd);",
      "  vec3 rd=normalize(fwd*1.6+uv.x*right+uv.y*up);",
      "  vec3 col=vec3(0.008,0.016,0.032);",
      "  if(uMode<0.5){",
      "    float td=0.0,glow=0.0;",
      "    for(int i=0;i<88;i++){",
      "      vec3 p=ro+rd*td;float d=mapSolid(p);glow+=0.016/(0.035+abs(d));",
      "      if(d<0.0015){",
      "        vec2 e=vec2(0.002,0.0);",
      "        vec3 n=normalize(vec3(mapSolid(p+e.xyy)-mapSolid(p-e.xyy),mapSolid(p+e.yxy)-mapSolid(p-e.yxy),mapSolid(p+e.yyx)-mapSolid(p-e.yyx)));",
      "        float diff=max(dot(n,normalize(vec3(0.6,0.9,0.7))),0.14);",
      "        float fres=pow(1.0-max(dot(n,-rd),0.0),3.0);",
      "        col=vec3(1.0,0.78,0.22)*diff+vec3(0.0,0.96,1.0)*fres*1.7;break;",
      "      }",
      "      td+=d*0.72;if(td>18.0)break;",
      "    }",
      "    col+=vec3(0.0,0.8,1.0)*glow*0.03*(0.5+0.5*uFans);",
      "  }else{",
      "    float T=1.0,dt=0.13,td=1.8;vec3 acc=vec3(0.0);",
      "    for(int i=0;i<84;i++){",
      "      vec3 p=ro+rd*td;float d=mapSolid(p);",
      "      float sig=exp(-max(0.0,d)*4.2)*(1.1+0.35*uLoad);",
      "      if(sig>0.015){float al=1.0-exp(-sig*dt);vec3 c=mix(vec3(0.0,0.95,1.0),vec3(1.0,0.76,0.2),0.5+0.5*sin(length(p)*3.0-t*2.0));acc+=T*al*c;T*=(1.0-al);if(T<0.02)break;}",
      "      td+=dt;",
      "    }",
      "    col=acc+col*T;",
      "  }",
      "  gl_FragColor=vec4(pow(col,vec3(0.84)),1.0);",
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
    const uTh = gl.getUniformLocation(prog, "uTheta"), uPh = gl.getUniformLocation(prog, "uPhi");
    const uSc = gl.getUniformLocation(prog, "uScale"), uMd = gl.getUniformLocation(prog, "uMode");
    const uRd = gl.getUniformLocation(prog, "uRadar"), uFn = gl.getUniformLocation(prog, "uFans");
    const uLd = gl.getUniformLocation(prog, "uLoad");
    const topHud = document.createElement("div");
    topHud.style.cssText = "position:fixed;top:10px;left:10px;right:10px;z-index:9999;display:flex;justify-content:space-between;align-items:center;background:rgba(3,10,20,0.88);border:1px solid #00f5ff;border-radius:8px;padding:6px 10px;color:#e0fbff;font-family:monospace;font-size:10px;";
    topHud.innerHTML =
      "<div><b style='color:#00f5ff;'>ASTRA v324 // RETINA PBR+NeRF</b><div id='hw-real' style='color:#ffaa00;'>READING /PROC + /SYS...</div></div>" +
      "<button id='btn-mode' style='background:#ffaa00;color:#000;border:none;border-radius:5px;padding:5px 9px;font-weight:bold;font-family:monospace;'>MODE: SOLID PBR</button>";
    document.body.appendChild(topHud);

    const bar = document.createElement("div");
    bar.style.cssText = "position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;gap:7px;background:rgba(3,10,20,0.9);border:1px solid #00f5ff;border-radius:10px;padding:6px 11px;";
    function mkB(txt, col) {
      const b = document.createElement("button");
      b.textContent = txt;
      b.style.cssText = "background:#061828;color:" + col + ";border:1px solid " + col + ";border-radius:6px;padding:5px 9px;font-family:monospace;font-size:11px;font-weight:bold;";
      return b;
    }
    const bCam = mkB("CAM:ORBIT", "#00f5ff"), bRad = mkB("RADAR:ON", "#00f5ff");
    const bFan = mkB("5K-FANS:ON", "#00f5ff"), bShd = mkB("SHED", "#ffaa00");
    bar.append(bCam, bRad, bFan, bShd);
    document.body.appendChild(bar);

    const st = { th: 0.4, ph: 0.25, sc: 1.15, mode: 0, radar: 1, fans: 1, load: 1.0, cam: 0, auto: true };

    document.getElementById("btn-mode").onclick = () => {
      st.mode = st.mode === 0 ? 1 : 0;
      document.getElementById("btn-mode").textContent = st.mode === 0 ? "MODE: SOLID PBR" : "MODE: 5D NeRF";
    };
    bCam.onclick = () => {
      st.cam = (st.cam + 1) % 3;
      const lbl = Array.of("CAM:ORBIT", "CAM:CLOSE", "CAM:TOP");
      bCam.textContent = lbl[st.cam];
      st.auto = st.cam === 0;
      if (st.cam === 1) { st.sc = 1.42; st.ph = 0.15; }
      else if (st.cam === 2) { st.sc = 1.15; st.ph = 1.15; }
      else { st.sc = 1.15; st.ph = 0.25; }
    };
    bRad.onclick = () => { st.radar = st.radar ? 0 : 1; bRad.textContent = st.radar ? "RADAR:ON" : "RADAR:OFF"; };
    bFan.onclick = () => { st.fans = st.fans ? 0 : 1; bFan.textContent = st.fans ? "5K-FANS:ON" : "5K-FANS:OFF"; };

    function syncRealHardware() {
      fetch("http://localhost:8325/api/real_telemetry_v324")
        .then(r => r.json())
        .then(d => {
          st.load = Math.max(0.2, Math.min(3.5, d.cpu_load_1m || 1.0));
          const gTxt = d.grid_hz ? (" | GRID:" + d.grid_hz + "Hz") : "";
          document.getElementById("hw-real").textContent =
            "RAM:" + d.ram_avail_mb + "/" + d.ram_total_mb + "MB | LOAD:" + d.cpu_load_1m + " | " + d.soc_temp_c + "C" + gTxt;
          bShd.textContent = "FREE:" + d.ram_avail_mb + "M";
        }).catch(() => {});
    }
    bShd.onclick = syncRealHardware;
    setInterval(syncRealHardware, 3000);
    syncRealHardware();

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
      gl.uniform1f(uSc, st.sc);
      gl.uniform1f(uMd, st.mode);
      gl.uniform1f(uRd, st.radar);
      gl.uniform1f(uFn, st.fans);
      gl.uniform1f(uLd, st.load);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    frame();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootSharpV324);
  else bootSharpV324();
})();

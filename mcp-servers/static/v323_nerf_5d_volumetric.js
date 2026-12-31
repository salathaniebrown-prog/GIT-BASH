(function() {
  function bootNeRF5D() {
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    const canvas = document.createElement("canvas");
    canvas.id = "astra-nerf-v323";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;display:block;background:#02050a;touch-action:none;";
    document.body.prepend(canvas);

    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener("resize", resize);
    resize();

    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}";
    const fs = [
      "precision highp float;",
      "uniform vec2 r;uniform float t;uniform float uTheta;uniform float uPhi;uniform float uSigma;uniform vec3 uSat;",
      "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
      "vec3 posEnc(vec3 p){return sin(p*3.14159)+0.5*cos(p*6.28318);}",
      "float density5D(vec3 p,vec3 d){",
      "  vec3 pe=posEnc(p*0.85+vec3(0.0,t*0.25,0.0));",
      "  float rCore=length(p);",
      "  float shell1=abs(length(vec2(length(p.xz)-2.35,p.y))-0.38);",
      "  vec3 p2=p;p2.yz*=rot(1.2+t*0.3);p2.xz*=rot(t*0.25);",
      "  float shell2=abs(length(vec2(length(p2.xz)-3.25,p2.y))-0.22);",
      "  float satOrb=length(p-uSat*1.55);",
      "  float field=exp(-rCore*1.15)*(1.2+0.45*dot(pe,d))+exp(-shell1*4.5)*1.4+exp(-shell2*5.5)*1.2+exp(-satOrb*3.2)*1.6;",
      "  return max(0.0,field*uSigma);",
      "}",
      "vec3 radiance5D(vec3 p,vec3 d){",
      "  float viewDot=0.5+0.5*dot(normalize(p+0.001),d);",
      "  vec3 gold=vec3(1.0,0.76,0.18);",
      "  vec3 cyan=vec3(0.0,0.95,1.0);",
      "  vec3 magenta=vec3(0.85,0.25,1.0);",
      "  float band=sin(length(p)*3.2-t*1.8+viewDot*3.14);",
      "  return mix(cyan,gold,0.5+0.5*band)+magenta*pow(1.0-viewDot,3.0)*0.45;",
      "}",
      "void main(){",
      "  vec2 uv=(gl_FragCoord.xy*2.0-r)/min(r.x,r.y);",
      "  vec3 ro=vec3(0.0,0.0,7.2);",
      "  ro.yz*=rot(uPhi);ro.xz*=rot(uTheta);",
      "  vec3 fwd=normalize(-ro);",
      "  vec3 right=normalize(cross(fwd,vec3(0.0,1.0,0.0)));",
      "  vec3 up=cross(right,fwd);",
      "  vec3 rd=normalize(fwd*1.55+uv.x*right+uv.y*up);",
      "  float T=1.0;vec3 acc=vec3(0.0);float dt=0.14;float td=1.8;",
      "  for(int i=0;i<84;i++){",
      "    vec3 p=ro+rd*td;",
      "    float sig=density5D(p,rd);",
      "    if(sig>0.01){",
      "      float alpha=1.0-exp(-sig*dt);",
      "      acc+=T*alpha*radiance5D(p,rd);",
      "      T*=(1.0-alpha);",
      "      if(T<0.02)break;",
      "    }",
      "    td+=dt;",
      "  }",
      "  vec3 bg=vec3(0.01,0.02,0.05)*T;",
      "  gl_FragColor=vec4(pow(acc+bg,vec3(0.82)),1.0);",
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
    const uSig = gl.getUniformLocation(prog, "uSigma"), uSat = gl.getUniformLocation(prog, "uSat");
    const hud = document.createElement("div");
    hud.style.cssText = "position:fixed;top:10px;left:10px;z-index:9999;background:rgba(3,10,20,0.9);border:1px solid #00f5ff;border-radius:8px;padding:8px 11px;color:#e0fbff;font-family:monospace;font-size:10px;width:265px;";
    hud.innerHTML =
      "<div style='color:#00f5ff;font-weight:bold;'>5D NeRF RADIANCE FIELD // v323</div>" +
      "<div id='nf-st' style='color:#ffaa00;margin:2px 0;'>(x,y,z,θ,φ) -> (RGB,σ) | 84 RAY STEPS</div>" +
      "<div>NOVEL VIEW θ: <span id='v-th'>0.45</span><input id='s-th' type='range' min='-3.14' max='3.14' step='0.05' value='0.45' style='width:100%;'></div>" +
      "<div>NOVEL VIEW φ: <span id='v-ph'>0.28</span><input id='s-ph' type='range' min='-1.2' max='1.2' step='0.05' value='0.28' style='width:100%;'></div>" +
      "<div>VOLUME DENSITY σ: <span id='v-sg'>1.25</span><input id='s-sg' type='range' min='0.3' max='2.5' step='0.05' value='1.25' style='width:100%;'></div>" +
      "<button id='nf-sync' style='margin-top:5px;width:100%;background:#00f5ff;color:#000;border:none;border-radius:4px;padding:4px;font-weight:bold;'>SYNTHESIZE 5D VIEW + SAT</button>";
    document.body.appendChild(hud);

    const cfg = { th: 0.45, ph: 0.28, sg: 1.25, sx: 1.1, sy: 0.4, sz: -0.8, auto: true };
    function updateLabels() {
      document.getElementById("v-th").textContent = cfg.th.toFixed(2);
      document.getElementById("v-ph").textContent = cfg.ph.toFixed(2);
      document.getElementById("v-sg").textContent = cfg.sg.toFixed(2);
      document.getElementById("s-th").value = cfg.th;
      document.getElementById("s-ph").value = cfg.ph;
    }

    Array.of("s-th", "s-ph", "s-sg").forEach(id => {
      document.getElementById(id).oninput = () => {
        cfg.auto = false;
        cfg.th = parseFloat(document.getElementById("s-th").value);
        cfg.ph = parseFloat(document.getElementById("s-ph").value);
        cfg.sg = parseFloat(document.getElementById("s-sg").value);
        updateLabels();
      };
    });

    let drag = false, px = 0, py = 0;
    canvas.addEventListener("pointerdown", e => { drag = true; cfg.auto = false; px = e.clientX; py = e.clientY; });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      cfg.th += (e.clientX - px) * 0.008;
      cfg.ph = Math.max(-1.2, Math.min(1.2, cfg.ph + (e.clientY - py) * 0.008));
      px = e.clientX; py = e.clientY;
      updateLabels();
    });

    function syncNeRF() {
      const q = "?theta=" + cfg.th + "&phi=" + cfg.ph;
      fetch("http://localhost:8325/api/nerf_5d_v323" + q)
        .then(r => r.json())
        .then(d => {
          cfg.sx = d.sat_xyz[0]; cfg.sy = d.sat_xyz[1]; cfg.sz = d.sat_xyz[2];
          document.getElementById("nf-st").textContent = "5D L=" + d.pos_enc_L + " | σ_MAX:" + d.sigma_max + " | SAT:[" + cfg.sx + "," + cfg.sz + "]";
        }).catch(() => {});
    }

    document.getElementById("nf-sync").onclick = () => { cfg.auto = !cfg.auto; syncNeRF(); };
    setInterval(syncNeRF, 3000);
    syncNeRF();

    let t = 0;
    function frame() {
      requestAnimationFrame(frame);
      t += 0.016;
      if (cfg.auto) { cfg.th += 0.006; updateLabels(); }
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, t);
      gl.uniform1f(uTh, cfg.th);
      gl.uniform1f(uPh, cfg.ph);
      gl.uniform1f(uSig, cfg.sg);
      gl.uniform3f(uSat, cfg.sx, cfg.sy, cfg.sz);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    frame();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootNeRF5D);
  else bootNeRF5D();
})();

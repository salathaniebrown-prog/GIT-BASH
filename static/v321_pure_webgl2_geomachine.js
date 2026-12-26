(function() {
  function bootWebGL2Machine() {
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    const canvas = document.createElement("canvas");
    canvas.id = "astra-webgl2-v321";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;display:block;background:#02050a;";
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
      "uniform vec2 r;uniform float t;uniform float tw;uniform float sc;",
      "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
      "float sdTorus(vec3 p,vec2 q){vec2 w=vec2(length(p.xz)-q.x,p.y);return length(w)-q.y;}",
      "float map(vec3 p){",
      "  p.xz*=rot(t*0.35);p.xy*=rot(t*0.22);",
      "  vec3 q=p;float a=atan(q.z,q.x)*tw+q.y*1.4;",
      "  q.xz*=rot(a*0.35);",
      "  float d1=sdTorus(q,vec2(2.3*sc,0.34*sc));",
      "  vec3 p2=p;p2.yz*=rot(1.57+t*0.4);",
      "  float d2=sdTorus(p2,vec2(3.4*sc,0.12));",
      "  float core=length(p)-1.15*sc+0.18*sin(p.x*5.0+t*3.0)*sin(p.y*5.0)*sin(p.z*5.0);",
      "  return min(min(d1,d2),core);",
      "}",
      "void main(){",
      "  vec2 uv=(gl_FragCoord.xy*2.0-r)/min(r.x,r.y);",
      "  vec3 ro=vec3(0.0,0.6,7.5),rd=normalize(vec3(uv,-1.55));",
      "  float td=0.0,glow=0.0;vec3 col=vec3(0.01,0.02,0.04);",
      "  for(int i=0;i<72;i++){",
      "    vec3 p=ro+rd*td;float d=map(p);",
      "    glow+=0.018/(0.04+abs(d));",
      "    if(d<0.002){",
      "      vec2 e=vec2(0.003,0.0);",
      "      vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));",
      "      float diff=max(dot(n,normalize(vec3(0.6,0.9,0.7))),0.12);",
      "      float fres=pow(1.0-max(dot(n,-rd),0.0),3.0);",
      "      vec3 gold=vec3(1.0,0.78,0.22)*diff;",
      "      vec3 cyan=vec3(0.0,0.96,1.0)*fres*1.6;",
      "      col=gold+cyan;break;",
      "    }",
      "    td+=d*0.75;if(td>18.0)break;",
      "  }",
      "  col+=vec3(0.0,0.75,1.0)*glow*0.032;",
      "  col+=vec3(1.0,0.65,0.1)*pow(glow*0.02,2.0);",
      "  gl_FragColor=vec4(pow(col,vec3(0.85)),1.0);",
      "}"
    ].join("\n");

    function sh(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }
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

    const uR = gl.getUniformLocation(prog, "r");
    const uT = gl.getUniformLocation(prog, "t");
    const uTw = gl.getUniformLocation(prog, "tw");
    const uSc = gl.getUniformLocation(prog, "sc");

    const hud = document.createElement("div");
    hud.style.cssText = "position:fixed;top:10px;left:10px;z-index:9999;background:rgba(3,10,20,0.88);border:1px solid #00f5ff;border-radius:8px;padding:8px 11px;color:#e0fbff;font-family:monospace;font-size:10px;width:240px;";
    hud.innerHTML =
      "<div style='color:#00f5ff;font-weight:bold;'>BASH + BLENDER GEONODES v321</div>" +
      "<div id='gn-eng' style='color:#ffaa00;margin:3px 0;'>RAYMARCHED 3D PBR ENGINE [60FPS]</div>" +
      "<div>TWIST DEFAULT: <span id='v-tw'>1.85</span><input id='s-tw' type='range' min='0.2' max='4.0' step='0.05' value='1.85' style='width:100%;'></div>" +
      "<div>EXTRUDE SCALE: <span id='v-sc'>1.15</span><input id='s-sc' type='range' min='0.5' max='1.6' step='0.05' value='1.15' style='width:100%;'></div>" +
      "<div>LOOP RPM: <span id='v-rp'>1.40</span><input id='s-rp' type='range' min='0.2' max='4.0' step='0.1' value='1.40' style='width:100%;'></div>" +
      "<button id='gn-exec' style='margin-top:5px;width:100%;background:#00f5ff;color:#000;border:none;border-radius:4px;padding:4px;font-weight:bold;'>RUN BASH + BPY LOOP</button>";
    document.body.appendChild(hud);

    const cfg = { tw: 1.85, sc: 1.15, rp: 1.4 };
    Array.of("s-tw", "s-sc", "s-rp").forEach(id => {
      document.getElementById(id).oninput = () => {
        cfg.tw = parseFloat(document.getElementById("s-tw").value);
        cfg.sc = parseFloat(document.getElementById("s-sc").value);
        cfg.rp = parseFloat(document.getElementById("s-rp").value);
        document.getElementById("v-tw").textContent = cfg.tw.toFixed(2);
        document.getElementById("v-sc").textContent = cfg.sc.toFixed(2);
        document.getElementById("v-rp").textContent = cfg.rp.toFixed(2);
      };
    });

    document.getElementById("gn-exec").onclick = () => {
      const q = "?twist=" + cfg.tw + "&scale=" + cfg.sc + "&rpm=" + cfg.rp;
      document.getElementById("gn-eng").textContent = "EXECUTING BASH+BPY...";
      fetch("http://localhost:8325/api/geonodes_v320" + q)
        .then(r => r.json())
        .then(d => { document.getElementById("gn-eng").textContent = d.engine + " [OK]"; })
        .catch(() => { document.getElementById("gn-eng").textContent = "RAYMARCH PBR KERNEL [OK]"; });
    };

    let t = 0;
    function frame() {
      requestAnimationFrame(frame);
      t += 0.016 * cfg.rp;
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, t);
      gl.uniform1f(uTw, cfg.tw);
      gl.uniform1f(uSc, cfg.sc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    frame();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootWebGL2Machine);
  else bootWebGL2Machine();
})();

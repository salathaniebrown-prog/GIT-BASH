const clients = new Set();
let latestPacket = JSON.stringify({
  node: "NEXUS-EDGE-8323", grid_v: 48.2, solar_w: 310.0,
  stability_pct: 84.6, flux_hz: 122.5, phase_deg: 320,
  tip_force_mn: 18.2, ram_free_mb: 1400, ws_linked: true
});

const REMOTE_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ASTRA 3D REMOTE CORE // CLOUDFLARE EDGE</title>
<style>
body{margin:0;background:#02060c;color:#6ef7ff;font-family:monospace;overflow:hidden}
#hud{position:fixed;top:12px;left:12px;background:rgba(2,10,20,0.92);border:1px solid #00f0ff;padding:11px;border-radius:8px;width:295px;z-index:10;box-shadow:0 0 20px rgba(0,240,255,0.22)}
#hud.alert{border-color:#ff3355;box-shadow:0 0 24px rgba(255,51,85,0.65)}
.row{display:flex;justify-content:space-between;margin:4px 0;font-size:12px}
b{color:#fff} .ok{color:#00ffaa} .warn{color:#ffbb44} .bad{color:#ff4466}
button{background:#07192b;color:#6ef7ff;border:1px solid #00f0ff;border-radius:4px;font-family:monospace;font-size:10px;padding:2px 6px;cursor:pointer}
button.act{background:#00ffaa;color:#02060c;font-weight:bold}
canvas{display:block;width:100vw;height:100vh}
</style></head><body>
<div id="hud">
  <div class="row" style="font-size:13px;color:#00ffaa"><b>ASTRA 3D EDGE // REMOTE</b><b id="st" class="warn">SYNC</b></div>
  <div class="row"><span>NODE: <b id="nd">--</b></span><span>UP: <b id="up">0</b>s</span></div>
  <div class="row"><span>SOLAR: <b id="sol" class="ok">--</b>W</span><span>GRID: <b id="grd" class="ok">--</b>V</span></div>
  <div class="row"><span>STAB: <b id="stb">--</b>%</span><span>EDGE RAM: <b id="ram">--</b>MB</span></div>
  <hr style="border-color:#0a2a42;margin:6px 0">
  <div class="row"><span>FLUX: <b id="flx">122.5</b>Hz / <b id="phs">0</b>°</span><span>TIP: <b id="trc" class="ok">--</b>mN</span></div>
  <div class="row" style="margin-top:6px">
    <button onclick="setTgt(12.4,-4.8,18.2,this)">STN-L</button>
    <button onclick="setTgt(-12.4,-4.8,18.2,this)">STN-R</button>
    <button onclick="setTgt(14.2,-6.5,15.0,this)">VIM</button>
    <button onclick="setTgt(20.5,2.4,12.8,this)">GPI</button>
  </div>
</div>
<canvas id="c"></canvas>
<script>
const c=document.getElementById("c"),ctx=c.getContext("2d");
let w,h,ang=0,pitch=0.18,drag=false,lx=0,ly=0;
let flux=122.5,phase=320,tipF=18.2,stab=84.6,tgt=Array.of(12.4,-4.8,18.2);
function resize(){w=c.width=innerWidth;h=c.height=innerHeight} window.onresize=resize; resize();

c.addEventListener("pointerdown",e=>{drag=true;lx=e.clientX;ly=e.clientY});
window.addEventListener("pointerup",()=>drag=false);
window.addEventListener("pointermove",e=>{
  if(!drag)return;
  ang+=(e.clientX-lx)*0.007; pitch=Math.max(-0.7,Math.min(0.7,pitch+(e.clientY-ly)*0.005));
  lx=e.clientX;ly=e.clientY;
});

function setTgt(x,y,z,btn){
  document.querySelectorAll("#hud button").forEach(b=>b.className="");
  if(btn)btn.className="act"; tgt=Array.of(x,y,z);
}

function connect(){
  const ws=new WebSocket("wss://"+location.host+"/ws");
  ws.onopen=()=>{st.textContent="LIVE";st.className="ok";};
  ws.onmessage=e=>{
    try{
      const d=JSON.parse(e.data);
      nd.textContent=d.node||"NEXUS-EDGE"; up.textContent=d.uptime_s||0;
      sol.textContent=Number(d.solar_w||0).toFixed(1); grd.textContent=Number(d.grid_v||48.2).toFixed(2);
      stab=Number(d.stability_pct||0); stb.textContent=stab.toFixed(1);
      ram.textContent=d.ram_free_mb||"--";
      flux=Number(d.flux_hz||122.5); phase=Number(d.phase_deg||0); tipF=Number(d.tip_force_mn||0);
      flx.textContent=flux.toFixed(1); phs.textContent=phase.toFixed(0); trc.textContent=tipF.toFixed(2);
      const alert=tipF>25.0;
      hud.className=alert?"alert":""; trc.className=alert?"bad":"ok";
    }catch(err){}
  };
  ws.onclose=()=>{st.textContent="RETRY";st.className="warn";setTimeout(connect,2000);};
}
connect();

function proj3(x,y,z,cx,cy,sc){
  const rx=x*Math.cos(ang)-z*Math.sin(ang), rz0=x*Math.sin(ang)+z*Math.cos(ang);
  const ry=y*Math.cos(pitch)-rz0*Math.sin(pitch), rz=y*Math.sin(pitch)+rz0*Math.cos(pitch);
  const p=440/(440+rz); return Array.of(cx+rx*p*sc*1.55, cy+ry*p*sc*1.55);
}

function draw(){
  requestAnimationFrame(draw);
  ctx.clearRect(0,0,w,h);
  if(!drag) ang+=0.008+(stab/100)*0.014;
  const cx=w*0.56, cy=h*0.54, sc=Math.min(w,h)*0.0024, alert=tipF>25.0;

  // Giant Robot Frame
  ctx.strokeStyle=alert?"rgba(255,51,85,0.45)":"rgba(0,240,255,0.38)"; ctx.lineWidth=1.5;
  const pts=Array.of(Array.of(0,-150,0),Array.of(-55,-95,25),Array.of(55,-95,25),Array.of(55,-95,-25),Array.of(-55,-95,-25),Array.of(-40,10,20),Array.of(40,10,20),Array.of(40,10,-20),Array.of(-40,10,-20),Array.of(-95,-30,15),Array.of(95,-30,15),Array.of(-50,145,15),Array.of(50,145,15));
  const edges=Array.of(Array.of(0,1),Array.of(0,2),Array.of(0,3),Array.of(0,4),Array.of(1,2),Array.of(2,3),Array.of(3,4),Array.of(4,1),Array.of(1,5),Array.of(2,6),Array.of(3,7),Array.of(4,8),Array.of(5,6),Array.of(6,7),Array.of(7,8),Array.of(8,5),Array.of(1,9),Array.of(2,10),Array.of(5,11),Array.of(6,12));
  const pR=pts.map(([x,y,z])=>proj3(x,y,z,cx,cy,sc));
  edges.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(pR.at(a).at(0),pR.at(a).at(1));ctx.lineTo(pR.at(b).at(0),pR.at(b).at(1));ctx.stroke();});

  // 3D Cranial Dome
  const headY=-115, rCran=64; ctx.strokeStyle="rgba(110,247,255,0.28)"; ctx.lineWidth=1;
  for(let ring=-1;ring<=1;ring++){
    const ry=headY+ring*22, rr=Math.sqrt(Math.max(100,rCran*rCran-(ring*22)*(ring*22)));
    ctx.beginPath();
    for(let i=0;i<=24;i++){
      const th=(i/24)*Math.PI*2, pt=proj3(Math.cos(th)*rr,ry,Math.sin(th)*rr,cx,cy,sc);
      if(i===0)ctx.moveTo(pt.at(0),pt.at(1));else ctx.lineTo(pt.at(0),pt.at(1));
    }
    ctx.stroke();
  }

  // Conical Beam & Intracranial Reticle
  const tx=tgt.at(0)*1.6, ty=headY-tgt.at(2)*0.8, tz=tgt.at(1)*1.6;
  const ex=tx+45, ey=ty-95, ez=tz+38;
  const pE=proj3(ex,ey,ez,cx,cy,sc), pT=proj3(tx,ty,tz,cx,cy,sc);
  const rCol=alert?"#ff3355":"#00ffaa", spin=(phase*Math.PI)/180+ang*0.9;

  ctx.strokeStyle=alert?"rgba(255,51,85,0.3)":"rgba(0,240,255,0.28)"; ctx.lineWidth=1;
  ctx.beginPath();
  for(let k=0;k<=16;k++){
    const a=(k/16)*Math.PI*2+spin;
    const bp=proj3(ex+Math.cos(a)*22,ey+Math.sin(a)*10,ez+Math.sin(a)*22,cx,cy,sc);
    if(k===0)ctx.moveTo(bp.at(0),bp.at(1));else ctx.lineTo(bp.at(0),bp.at(1));
    if(k%2===0 && k<16){ctx.moveTo(bp.at(0),bp.at(1));ctx.lineTo(pT.at(0),pT.at(1));}
  }
  ctx.stroke();

  ctx.save(); ctx.setLineDash(Array.of(5,4)); ctx.strokeStyle=rCol; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(pE.at(0),pE.at(1)); ctx.lineTo(pT.at(0),pT.at(1)); ctx.stroke(); ctx.restore();

  const rx=pT.at(0), ry=pT.at(1), pRad=(phase*Math.PI)/180, fMod=(flux/120)*4.5;
  for(let h=1;h<=3;h++){
    const wave=((ang*fMod*0.45+pRad+h*2.09)%6.283)/6.283;
    ctx.strokeStyle="rgba(0,255,170,"+(0.5*(1-wave)).toFixed(2)+")";
    ctx.beginPath(); ctx.arc(rx,ry,8+wave*30,pRad+h,pRad+h+4.7); ctx.stroke();
  }
  ctx.strokeStyle=rCol; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(rx,ry,10,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle=rCol; ctx.font="11px monospace"; ctx.fillText("TGT("+tgt.map(v=>v.toFixed(1)).join(",")+")",rx+14,ry-8);
}
draw();
</script></body></html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
      const [client, server] = Object.values(new WebSocketPair());
      server.accept(); clients.add(server); server.send(latestPacket);
      server.addEventListener("message", evt => {
        if (typeof evt.data === "string") {
          latestPacket = evt.data;
          for (const peer of clients) {
            if (peer !== server && peer.readyState === 1) {
              try { peer.send(evt.data); } catch (e) { clients.delete(peer); }
            }
          }
        }
      });
      const cleanup = () => clients.delete(server);
      server.addEventListener("close", cleanup); server.addEventListener("error", cleanup);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === "/latest") {
      return new Response(latestPacket, { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
    return new Response(REMOTE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
};

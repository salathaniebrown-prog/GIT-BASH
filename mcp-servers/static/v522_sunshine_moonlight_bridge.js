(function(){
  const id="astra-sunshine-v522";
  document.getElementById(id)?.remove();
  let st={port:47990,codec:"AV1-NVENC",bitrate:150,maxBitrate:150,fps:120,fec:20,netMode:"HTTP-KEEPALIVE+NODELAY",status:"HTTP_LIVE",host:"localhost"};
  window.openSunshineWebUI=()=>window.open("http://localhost:47990","_blank");
  window.setSunshineBitrate=async(mbps)=>{
    st.bitrate=Math.min(150,Math.max(10,Number(mbps)||150));
    try{
      await fetch("http://localhost:47990/api/rate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bitrate_mbps:st.bitrate})});
      await fetch("/api/sunshine_net_tune",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bitrate_mbps:st.bitrate,fps:st.fps,fec_pct:st.fec,net_mode:st.netMode})});
      st.status="LOCKED_"+st.bitrate+"M";
    }catch(_){st.status="RETRYING_47990";}
  };
  setInterval(async()=>{
    try{
      const r=await fetch("http://localhost:47990/api/health",{cache:"no-store"});
      if(r.ok){const d=await r.json();st.bitrate=d.bitrate_mbps||st.bitrate;st.status="HTTP_CONNECTED";}
    }catch(_){st.status="AUTO_RECONNECT";}
  },3000);
  const h=document.createElement("div");
  h.id=id;
  h.style.cssText="background:rgba(4,11,20,0.94);border:1px solid #00ffcc77;border-left:3px solid #00ffcc;color:#d8f8ff;font-family:monospace;font-size:9px;padding:7px;";
  function loop(){
    h.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#00ffcc">HTTP STREAM BRIDGE [v524]</b>
      <div>
        <button onclick="window.setSunshineBitrate(100)" style="background:#084fc22;border:1px solid #084fc;color:#e9d5ff;font-family:monospace;font-size:8px;padding:1px 3px;cursor:pointer;">100M</button>
        <button onclick="window.setSunshineBitrate(150)" style="background:#00ffcc22;border:1px solid #00ffcc;color:#00ffcc;font-family:monospace;font-size:8px;padding:1px 3px;cursor:pointer;">150M MAX</button>
        <button onclick="window.openSunshineWebUI()" style="background:#ff9d0022;border:1px solid #ff9d00;color:#ff9d00;font-family:monospace;font-size:8px;padding:1px 4px;cursor:pointer;">OPEN :47990</button>
      </div>
    </div>
    <div>GRAPHICS: <span style="color:#00ffcc">${st.codec}</span> @ <span style="color:#a6ff00">${st.bitrate}/${st.maxBitrate} Mbps</span> (${st.fps}fps)</div>
    <div>LINK: <span style="color:#00ffcc">http://localhost:47990</span> | <span style="color:#00ff88">${st.status}</span></div>`;
    requestAnimationFrame(loop);
  }
  const deck=document.getElementById("astra-v268-deck");
  if(deck)deck.insertBefore(h,deck.children[1]||null);
  else{h.style.cssText+="position:fixed;bottom:78px;right:12px;width:295px;z-index:10000;";document.body.appendChild(h);}
  loop();
})();
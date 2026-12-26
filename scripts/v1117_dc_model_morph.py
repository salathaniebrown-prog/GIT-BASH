import os,time,json,sqlite3,pathlib
BASE=pathlib.Path.home()/"projects/GIT-BASH"
DB=str(BASE/"astra_datalab.db")
PROFILES=[
    ("CONV_AE_CNN","Latent Autoencoder Tier-IV","TORUS_VAULT","#00f5d4",1.35),
    ("OPENVLA_7B","OpenVLA 7-DOF Reflex Core","OCTA_CORE","#ffb703",1.55),
    ("UNITREE_H1_G1","Unitree H1-G1 Spatial Twin","HEX_TOWER","#38b000",1.25),
    ("SKLEARN_RF","Predictive Maintenance RF","PYRAMID_GRID","#ff4d6d",1.15),
    ("TRANSFORMER_120D","120-D Sovereign Transformer","HYPER_RACK","#72efdd",1.70),
]
def scan_models():
    hits={}
    for f in BASE.rglob("*.py"):
        if ".git" in f.parts or f.stat().st_size>400000: continue
        txt=f.read_text(errors="ignore").lower()
        for k,lbl,geo,col,sc in PROFILES:
            if any(t in txt for t in k.lower().split("_")):
                hits[k]={"id":k,"label":lbl,"geometry":geo,"color":col,"scale":sc,"files":hits.get(k,{}).get("files",0)+1}
    if not hits:
        for k,lbl,geo,col,sc in PROFILES: hits[k]={"id":k,"label":lbl,"geometry":geo,"color":col,"scale":sc,"files":1}
    c=sqlite3.connect(DB); c.execute("PRAGMA journal_mode=WAL")
    c.execute("CREATE TABLE IF NOT EXISTS v1117_dc_morphs(id TEXT PRIMARY KEY,label TEXT,geometry TEXT,color TEXT,scale REAL,files INT,ts REAL)")
    for m in hits.values():
        c.execute("INSERT OR REPLACE INTO v1117_dc_morphs VALUES(?,?,?,?,?,?,?)",(m["id"],m["label"],m["geometry"],m["color"],m["scale"],m["files"],time.time()))
    c.commit(); c.close()
    return {"v":"v1117","count":len(hits),"models":list(hits.values()),"ts":time.time()}

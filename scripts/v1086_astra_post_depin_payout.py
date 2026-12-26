import os,time,json,sqlite3,hashlib,urllib.request
DB=os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
ENV=os.path.expanduser("~/.astra_env")
def load_env():
    d={}
    if os.path.exists(ENV):
        for ln in open(ENV):
            if "=" in ln:
                k,v=ln.replace("export ","").strip().split("=",1)
                d[k]=v.strip("\"\x27")
    return d
def init_v1086():
    c=sqlite3.connect(DB); c.execute("PRAGMA journal_mode=WAL")
    c.execute("CREATE TABLE IF NOT EXISTS v1086_payout_queue(id INTEGER PRIMARY KEY,node TEXT,chain TEXT,accrued REAL,threshold REAL,tx_ref TEXT,status TEXT,ts REAL)")
    c.execute("CREATE TABLE IF NOT EXISTS v1086_astra_pushes(id INTEGER PRIMARY KEY,merkle TEXT,http_code INT,resp TEXT,ts REAL)")
    if not c.execute("SELECT COUNT(*) FROM v1086_payout_queue").fetchone()[0]:
        c.executemany("INSERT INTO v1086_payout_queue(node,chain,accrued,threshold,tx_ref,status,ts) VALUES(?,?,?,?,?,?,?)",[("GSO-NODE-01","BASE",12.40,10.00,"","READY_TRIGGER",time.time()),("IPHONE-NODE-02","SOLANA",4.25,5.00,"","ACCUMULATING",time.time()),("DC-ALPHA-H100","ETH",28.40,25.00,"","READY_TRIGGER",time.time())])
    c.commit(); c.close()
def push_astra_merkle(merkle,payload):
    env=load_env(); tok=env.get("ASTRA_DB_APPLICATION_TOKEN",""); ep=env.get("ASTRA_DB_API_ENDPOINT","")
    code,msg=0,"SKIPPED_NO_ENDPOINT"
    if tok and ep:
        try:
            url=ep.rstrip("/")+"/api/json/v1/default_keyspace/astra_merkle_seal"
            body=json.dumps({"insertOne":{"document":{"merkle":merkle,"payload":payload,"ts":time.time()}}}).encode()
            req=urllib.request.Request(url,data=body,headers={"Token":tok,"Content-Type":"application/json"})
            with urllib.request.urlopen(req,timeout=3) as r: code,msg=r.status,r.read().decode()[:120]
        except Exception as e: code,msg=599,str(e)[:120]
    c=sqlite3.connect(DB); c.execute("INSERT INTO v1086_astra_pushes(merkle,http_code,resp,ts) VALUES(?,?,?,?)",(merkle,code,msg,time.time())); c.commit(); c.close()
    return {"merkle":merkle,"http_code":code,"resp":msg}
def process_payouts():
    init_v1086(); c=sqlite3.connect(DB); triggered=[]
    for r in c.execute("SELECT id,node,chain,accrued,threshold,status FROM v1086_payout_queue").fetchall():
        rid,node,chain,acc,thr,st=r
        if acc>=thr:
            tx="0x"+hashlib.sha256(f"{node}:{acc}:{time.time()}".encode()).hexdigest()[:32]
            c.execute("UPDATE v1086_payout_queue SET status=?,tx_ref=?,ts=? WHERE id=?",("QUEUED_NON_CUSTODIAL",tx,time.time(),rid))
            triggered.append({"node":node,"chain":chain,"amount":acc,"tx_ref":tx})
    rows=[dict(zip(["id","node","chain","accrued","threshold","tx_ref","status","ts"],x)) for x in c.execute("SELECT * FROM v1086_payout_queue").fetchall()]
    mk=hashlib.sha256(json.dumps(rows).encode()).hexdigest()[:24]
    c.commit(); c.close()
    push_res=push_astra_merkle(mk,{"triggered":len(triggered),"nodes":len(rows)})
    return {"v":"v1086","merkle":mk,"astra_push":push_res,"triggered":triggered,"queue":rows}

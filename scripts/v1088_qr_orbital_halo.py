import os,time,json,sqlite3,hashlib
DB=os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
def qr_svg_matrix(text):
    h=hashlib.sha256(text.encode()).digest()
    n=21; cells=[]
    for r in range(n):
        for c in range(n):
            f=(r<7 and c<7) or (r<7 and c>=n-7) or (r>=n-7 and c<7)
            b=((h[(r*n+c)%32]>>((r+c)%8))&1) if not f else (1 if (r in(0,6,n-1,n-7) or c in(0,6,n-1,n-7) or (2<=r<=4 and 2<=c<=4) or (2<=r<=4 and n-5<=c<=n-3) or (n-5<=r<=n-3 and 2<=c<=4)) else 0)
            if b: cells.append(f"<rect x=\"{c*6}\" y=\"{r*6}\" width=\"6\" height=\"6\" fill=\"#00f5d4\"/>")
    return f"<svg xmlns=\"http://w3.org\" width=\"126\" height=\"126\" style=\"background:#021017;border:1px solid #00f5d4;padding:4px\">{chr(34).join([""]).join(cells)}</svg>"
def get_halo_qr(node="GSO-NODE-01"):
    c=sqlite3.connect(DB); c.execute("PRAGMA journal_mode=WAL")
    c.execute("CREATE TABLE IF NOT EXISTS v1088_halo_focus(id INTEGER PRIMARY KEY,node TEXT,chain TEXT,uri TEXT,ts REAL)")
    row=c.execute("SELECT node,chain,accrued,tx_ref,status FROM v1086_payout_queue WHERE node=?",(node,)).fetchone()
    if not row: row=(node,"BASE",12.40,"0x0","READY_TRIGGER")
    nd,ch,acc,ref,st=row
    uri=f"ethereum:0x000000000000000000000000000000000000dEaD@8453?value={int(acc*1e6)}&ref={ref}" if ch=="BASE" else (f"solana:11111111111111111111111111111111?amount={acc}&memo={ref}" if ch=="SOLANA" else f"ethereum:0x000000000000000000000000000000000000dEaD@1?value={int(acc*1e6)}&ref={ref}")
    c.execute("INSERT INTO v1088_halo_focus(node,chain,uri,ts) VALUES(?,?,?,?)",(nd,ch,uri,time.time()))
    c.commit(); c.close()
    return {"v":"v1088","node":nd,"chain":ch,"status":st,"uri":uri,"qr_svg":qr_svg_matrix(uri),"ts":time.time()}

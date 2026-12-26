import os,time,json,socket,subprocess,pathlib,threading
import v1115_unified_bridge as bridge
HOME=pathlib.Path.home()
VAULT=HOME/"astra_immutable_vault"
VAULT.mkdir(exist_ok=True)
def port_up(p):
    s=socket.socket(); s.settimeout(1)
    try: return s.connect_ex(("127.0.0.1",p))==0
    finally: s.close()
def write_recovery(st):
    rec={"status":"OVERNIGHT_GUARDED","updated":time.strftime("%Y-%m-%d %H:%M:%S"),"ports":st,"vault_dir":str(VAULT),"repos":["projects/GIT-BASH","astra-enterprise-core","alstra-workspace/live-command-center","eagle-eyes","projects/shell-catcher"]}
    (VAULT/"MORNING_RECOVERY.json").write_text(json.dumps(rec,indent=2))
if __name__=="__main__":
    subprocess.run(["termux-wake-lock"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    bridge.start_servers()
    while True:
        st={p:("UP" if port_up(p) else "DOWN") for p in (8321,8325,8366)}
        if st[8321]=="DOWN" or st[8366]=="DOWN": bridge.start_servers()
        write_recovery(st)
        time.sleep(15)

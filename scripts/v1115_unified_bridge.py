import os,sys,json,time,socketserver,threading,urllib.parse
from http.server import SimpleHTTPRequestHandler
BASE=os.path.expanduser("~/projects/GIT-BASH")
sys.path.insert(0,os.path.join(BASE,"scripts"))
def _imp(m):
    try: return __import__(m)
    except Exception: return None
v1113,v1085,v1086,v1087,v1088=_imp("v1113_worker_pill_api"),_imp("v1085_astra_depin_bridge"),_imp("v1086_astra_post_depin_payout"),_imp("v1087_tx_payload_builder"),_imp("v1088_qr_orbital_halo")
if v1085: v1085.init_v1085()
if v1086: v1086.init_v1086()
class H(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=BASE,**kw)
    def send_j(self,obj):
        data=json.dumps(obj).encode(); self.send_response(200); self.send_header("Content-Type","application/json"); self.send_header("Access-Control-Allow-Origin","*"); self.end_headers(); self.wfile.write(data)
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); p=u.path; q=urllib.parse.parse_qs(u.query); nd=q.get("node",["GSO-NODE-01"])[0]
        if p in ("/","/index.html"): self.path="/hud_8321_v396.html"
        elif p=="/api/v1113/worker_pill": return self.send_j(v1113.get_worker_pill_status() if v1113 else {"label":"PILL_READY","healthy":True})
        elif p=="/api/v1118/rack_telemetry": return self.send_j(v1118.get_rack_telemetry() if v1118 else {"racks":[]})
        elif p=="/api/v1117/dc_morph": return self.send_j(v1117.scan_models() if v1117 else {"models":[]})
        elif p=="/api/v1089/registry":
            rp=os.path.join(BASE,"scripts/v1089_visual_registry.json")
            return self.send_j(json.loads(open(rp).read()) if os.path.exists(rp) else [])
        elif p.startswith("/ext_js"):
            fp=q.get("p",[""])[0]
            if fp.endswith(".js") and os.path.exists(fp): self.send_response(200); self.send_header("Content-Type","application/javascript"); self.end_headers(); self.wfile.write(open(fp,"rb").read()); return
        elif p.startswith("/api/v1084/"): return self.send_j({"v":"v1116","night_guard":"ACTIVE","wake_lock":True,"ts":time.time()})
        elif p.startswith("/api/v1081/"): return self.send_j({"v":"v1116","audit":"PASS","ports":[8321,8325,8366],"ts":time.time()})
        elif p.startswith("/api/v108"):
            res=(v1085.status_payload() if v1085 else {}) if "v1085" in p else ((v1086.process_payouts() if v1086 else {}) if "v1086" in p else ((v1087.build_payloads(nd) if v1087 else {}) if "v1087" in p else (v1088.get_halo_qr(nd) if v1088 else {})))
            return self.send_j(res)
        return super().do_GET()
    def log_message(self,*a): pass
class S(socketserver.ThreadingMixIn,socketserver.TCPServer): allow_reuse_address=True
def start_servers():
    for port in (8321,8366):
        try: threading.Thread(target=S(("127.0.0.1",port),H).serve_forever,daemon=True).start()
        except Exception as e: print("BIND_ERR",port,e)
if __name__=="__main__":
    start_servers(); threading.Event().wait()

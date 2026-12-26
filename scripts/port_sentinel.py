#!/usr/bin/env python3
import datetime, json, pathlib, socket, sqlite3

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
APPROVED = [8022, 8080, 8085, 8088, 8090, 8099, 8310, 8321, 8371, 8395, 8396, 8401, 8405, 8435, 8499, 8500]
WATCH_ROGUE = [2222, 2323, 4444, 5555, 6667, 7777, 9001, 9999, 1337, 31337]

def _is_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.05)
        return s.connect_ex(("127.0.0.1", port)) == 0

def audit_sockets():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    open_ok = [p for p in APPROVED if _is_open(p)]
    rogue = [p for p in WATCH_ROGUE if _is_open(p)]
    if rogue:
        con = sqlite3.connect(str(DB), timeout=10.0)
        con.execute("PRAGMA journal_mode=WAL;")
        for rp in rogue:
            con.execute("INSERT INTO port_intrusion_log (ts, proto, local_addr, peer_addr, alert) VALUES (?, ?, ?, ?, ?)", (ts, "tcp", f"127.0.0.1:{rp}", "-", "ROGUE_LISTENER"))
        con.commit()
        con.close()
    return {"ts": ts, "active_sockets": len(open_ok), "listening_ports": open_ok, "rogue_ports": rogue, "status": "SECURE" if not rogue else f"{len(rogue)}_ROGUE"}

if __name__ == "__main__":
    print(json.dumps(audit_sockets(), indent=2))

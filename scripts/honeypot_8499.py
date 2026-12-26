#!/usr/bin/env python3
import datetime, pathlib, socket, sqlite3, threading

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"

def log_hit(ip, port, payload):
    if ip == "127.0.0.1" and payload in ("<SYN_PROBE>", "<TIMEOUT_PROBE>"):
        return
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS honeypot_hits (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, src_ip TEXT, src_port INTEGER, payload TEXT);")
    con.execute("INSERT INTO honeypot_hits (ts, src_ip, src_port, payload) VALUES (?, ?, ?, ?)", (ts, ip, port, payload[:160]))
    con.execute("DELETE FROM honeypot_hits WHERE id NOT IN (SELECT id FROM honeypot_hits ORDER BY id DESC LIMIT 100);")
    con.commit()
    con.close()

def handle(conn, addr):
    try:
        conn.settimeout(2.0)
        conn.sendall(b"SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.6\r\n")
        data = conn.recv(256).decode("utf-8", errors="replace").strip()
        log_hit(addr[0], addr[1], data or "<SYN_PROBE>")
    except Exception:
        log_hit(addr[0], addr[1], "<TIMEOUT_PROBE>")
    finally:
        conn.close()

def serve():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(("0.0.0.0", 8499))
    s.listen(16)
    while True:
        conn, addr = s.accept()
        threading.Thread(target=handle, args=(conn, addr), daemon=True).start()

if __name__ == "__main__":
    serve()

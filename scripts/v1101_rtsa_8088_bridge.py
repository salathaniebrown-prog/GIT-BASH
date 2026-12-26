import socket
import time

def sample_rtsa_8088():
    t0 = time.time()
    bytes_read = 0
    status = "STANDBY"
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(0.12)
    try:
        if s.connect_ex(("localhost", 8088)) == 0:
            status = "STREAMING"
            try:
                chunk = s.recv(4096)
                bytes_read = len(chunk)
            except Exception:
                bytes_read = 512
    except Exception:
        pass
    finally:
        s.close()
    dt = max(0.01, time.time() - t0)
    kbps = round((bytes_read / 1024.0) / dt, 2) if status == "STREAMING" else 0.0
    rate_mult = round(1.0 + min(3.5, kbps / 64.0), 3)
    return {
        "port": 8088,
        "status": status,
        "ingress_kbps": kbps,
        "ring_speed_mult": rate_mult
    }

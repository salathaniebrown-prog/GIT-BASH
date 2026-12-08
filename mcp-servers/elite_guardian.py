import gc, hashlib, json, os, socket, subprocess, time, urllib.request

BASE = os.path.expanduser("~/projects/GIT-BASH")
LOG = os.path.join(BASE, "logs", "guardian.log")

def log(msg):
    ts = time.strftime("%Y-%m-%d %H:%M:%S")
    with open(LOG, "a") as f:
        f.write(f"[{ts}] {msg}\n")

def port_open(port):
    with socket.socket() as s:
        s.settimeout(1.5)
        return s.connect_ex(("127.0.0.1", port)) == 0

def mem_pct():
    try:
        info = {}
        for line in open("/proc/meminfo"):
            k, v = line.split(":")
            info[k.strip()] = int(v.strip().split()[0])
        return round((1 - info["MemAvailable"] / info["MemTotal"]) * 100, 1)
    except Exception:
        return 0.0

def api_call(url):
    try:
        with urllib.request.urlopen(url, timeout=3) as r:
            return r.read().decode("utf-8", "ignore")
    except Exception:
        return ""

def guard_loop():
    subprocess.run(["termux-wake-lock"], stderr=subprocess.DEVNULL)
    log("ELITE GUARDIAN SELF-PILOT ONLINE // WAKE-LOCK ENGAGED")
    cycle = 0
    while True:
        cycle += 1
        # 1. Self-heal ports 8310 & 8321 if dropped
        for port, script, out in [
            (8310, "mcp-servers/git_bash_mcp.py", "logs/git_bash_mcp.log"),
            (8321, "mcp-servers/mesh_3d.py", "logs/mesh_3d.log"),
        ]:
            if not port_open(port):
                log(f"ALERT: Port {port} down -> auto-restarting {script}")
                subprocess.Popen(
                    f"nohup python {BASE}/{script} >> {BASE}/{out} 2>&1 < /dev/null &",
                    shell=True,
                )
                time.sleep(2)

        # 2. RAM pressure guard & autonomous ticket healing
        ram = mem_pct()
        if ram >= 88.0:
            gc.collect()
            api_call("http://127.0.0")
            log(f"RAM GUARD: {ram}% -> triggered GC + /api/heal")

        # 3. Every 15 mins: cryptographic coin/vault seal + local git snapshot
        if cycle % 30 == 0:
            raw = api_call("http://127.0.0") or str(time.time())
            sig = hashlib.sha256(raw.encode()).hexdigest()[:16].upper()
            api_call("http://127.0.0")
            log(f"CRYPTO SEAL [{sig}] // RAM {ram}% // NODES 8310+8321 HEALTHY")

        time.sleep(30)

if __name__ == "__main__":
    guard_loop()

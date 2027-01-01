import os, socket, subprocess, shutil

PORTS = (8085, 8090, 8125, 8310, 8321, 8329, 8355, 8395)

def check_port(p):
    with socket.socket() as s:
        s.settimeout(0.2)
        return "OPEN" if s.connect_ex(("localhost", p)) == 0 else "CLOSED"

def vacuum_and_report():
    out = subprocess.check_output(["ps", "-eo", "pid,rss,pcpu,args"], text=True, stderr=subprocess.DEVNULL)
    seen_scripts = set()
    rows = []
    reclaimed = 0
    for line in out.splitlines()[1:]:
        parts = line.split(None, 3)
        if len(parts) < 4:
            continue
        pid, rss_kb, cpu, cmd = int(parts[0]), int(parts[1]), parts[2], parts[3]
        if pid == os.getpid() or "ps -eo" in cmd:
            continue
        if "python3" in cmd and ".py" in cmd:
            key = next((tok for tok in cmd.split() if tok.endswith(".py")), cmd)
            if key in seen_scripts:
                try:
                    os.kill(pid, 15)
                    reclaimed += 1
                    continue
                except Exception:
                    pass
            seen_scripts.add(key)
        if any(k in cmd for k in ("python3", "node", "tmux", "llama")):
            rows.append((pid, round(rss_kb / 1024, 1), cpu, cmd[:52]))

    du = shutil.disk_usage(os.getenv("PREFIX", "/data/data/com.termux/files/usr"))
    print(f"=== ASTRA HTOP VACUUM | DISK FREE: {round(du.free/(1024**3), 2)} GB | DUPES PRUNED: {reclaimed} ===")
    print("PORTS:", " | ".join(f"{p}:{check_port(p)}" for p in PORTS))
    print(f"{'PID':<7} {'RAM_MB':<8} {'CPU%':<6} COMMAND")
    for pid, mb, cpu, cmd in sorted(rows, key=lambda x: x[1], reverse=True)[:12]:
        print(f"{pid:<7} {mb:<8} {cpu:<6} {cmd}")

if __name__ == "__main__":
    vacuum_and_report()

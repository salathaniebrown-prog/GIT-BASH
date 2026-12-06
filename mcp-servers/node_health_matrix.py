import json, os, socket, subprocess, time
from pathlib import Path
from ed25519_signer import sign_payload

BASE = Path.home() / "projects/GIT-BASH/mcp-servers"
MATRIX_OUT = BASE / "five_node_health_matrix.json"

TARGETS = [
    {"id": "carbon-node", "tag": "carbon", "host": "127.0.0.1", "default_port": 8330, "tier": "Compute-Core"},
    {"id": "astra-ws-hub", "tag": "astra", "host": "127.0.0.1", "default_port": 8088, "tier": "Telemetry-Hub"},
    {"id": "alstra-core", "tag": "alstra", "host": "127.0.0.1", "default_port": 8090, "tier": "AI-Orchestrator"},
    {"id": "neon-node", "tag": "neon", "host": "127.0.0.1", "default_port": 8331, "tier": "Mesh-Router"},
    {"id": "hydrogen-node", "tag": "hydrogen", "host": "127.0.0.1", "default_port": 8332, "tier": "Spine-Backbone"},
]

def _tcp_ping(host: str, port: int) -> tuple[bool, float]:
    t0 = time.perf_counter()
    try:
        with socket.create_connection((host, port), timeout=0.35):
            return True, round((time.perf_counter() - t0) * 1000.0, 2)
    except Exception:
        return False, 0.0

def _proc_metrics(tag: str) -> dict:
    # Query ps for exact matching daemon processes on Termux/Linux
    res = subprocess.run(["ps", "-eo", "pid,pcpu,rss,etime,args"], capture_output=True, text=True)
    pids = []
    cpu_pct = 0.0
    rss_mb = 0.0
    uptime = "00:00"
    if res.returncode == 0:
        for line in res.stdout.splitlines()[1:]:
            if tag in line.lower() and "ps -eo" not in line and "node_health_matrix" not in line:
                parts = line.split(None, 4)
                if len(parts) >= 4:
                    pids.append(int(parts[0]))
                    cpu_pct += float(parts[1])
                    rss_mb += int(parts[2]) / 1024.0
                    uptime = parts[3]
    return {
        "pids": pids,
        "proc_count": len(pids),
        "cpu_pct": round(cpu_pct, 2),
        "mem_rss_mb": round(rss_mb, 2),
        "uptime": uptime,
    }

def build_health_matrix() -> dict:
    state_p = BASE / "mesh_state.json"
    reg = json.loads(state_p.read_text(errors="ignore")) if state_p.exists() else {}
    auto_p = BASE / "autopilot_overnight.json"
    auto_data = json.loads(auto_p.read_text(errors="ignore")) if auto_p.exists() else {}

    rows = []
    online_ports = 0
    active_daemons = 0

    for t in TARGETS:
        nid = t["id"]
        port = int(reg.get(nid, {}).get("port", t["default_port"]))
        host = reg.get(nid, {}).get("host", t["host"])
        tcp_ok, rtt_ms = _tcp_ping(host, port)
        pm = _proc_metrics(t["tag"])
        hb_alive = tcp_ok or pm["proc_count"] > 0

        if tcp_ok:
            online_ports += 1
        if hb_alive:
            active_daemons += 1

        rows.append({
            "node": nid,
            "tier": t["tier"],
            "endpoint": f"{host}:{port}",
            "port_open": tcp_ok,
            "latency_ms": rtt_ms,
            "heartbeat": "ALIVE" if hb_alive else "STANDBY",
            "cpu_pct": pm["cpu_pct"],
            "mem_rss_mb": pm["mem_rss_mb"],
            "proc_count": pm["proc_count"],
            "uptime": pm["uptime"],
        })

    matrix = {
        "schema": "GIT-BASH-5NODE-HEALTH-MATRIX-V1",
        "epoch": int(time.time()),
        "local_time": time.strftime("%Y-%m-%d %H:%M:%S %Z"),
        "autopilot_cycle": auto_data.get("cycle", 0),
        "summary": {
            "total_nodes": len(rows),
            "active_heartbeats": active_daemons,
            "open_tcp_ports": online_ports,
            "total_cpu_pct": round(sum(r["cpu_pct"] for r in rows), 2),
            "total_mem_mb": round(sum(r["mem_rss_mb"] for r in rows), 2),
        },
        "matrix": rows,
    }
    matrix.update(sign_payload(matrix))
    MATRIX_OUT.write_text(json.dumps(matrix, indent=2) + "\n")
    return matrix

if __name__ == "__main__":
    print(json.dumps(build_health_matrix(), indent=2))

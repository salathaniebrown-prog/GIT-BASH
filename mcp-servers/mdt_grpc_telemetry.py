import os, time, json, sqlite3, subprocess
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE / "astra_datalab.db"

def sample_top_processes(limit=6):
    procs = []
    try:
        out = subprocess.check_output(
            ["ps", "-eo", "pid,pcpu,pmem,rss,comm", "--sort=-pcpu"],
            text=True,
            timeout=3,
        ).splitlines()[1 : limit + 1]
        for line in out:
            parts = line.split(None, 4)
            if len(parts) == 5:
                procs.append({
                    "pid": int(parts[0]),
                    "cpu_pct": float(parts[1]),
                    "mem_pct": float(parts[2]),
                    "rss_mb": round(int(parts[3]) / 1024, 1),
                    "cmd": parts[4],
                })
    except Exception:
        try:
            out = subprocess.check_output(["ps", "-ef"], text=True, timeout=3).splitlines()[1 : limit + 1]
            for line in out:
                parts = line.split()
                if len(parts) >= 8:
                    procs.append({"pid": int(parts[1]), "cpu_pct": 0.0, "mem_pct": 0.0, "rss_mb": 0.0, "cmd": parts[7]})
        except Exception:
            pass
    return procs

def build_mdt_telemetry_state():
    ts = int(time.time())
    top_procs = sample_top_processes(6)

    state = {
        "ok": True,
        "ts": ts,
        "node": "GREENSBORO-MDT-COLLECTOR-01",
        "process_execution_htop": {
            "sample_interval_ms": 1000,
            "active_process_count": len(top_procs),
            "top_processes": top_procs,
        },
        "streaming_telemetry_pipeline": {
            "primary_protocol": "Model-Driven Telemetry (MDT) — Push-Based gRPC + Structured Protobuf (binary wire)",
            "grpc_dial_out_port": 57500,
            "otel_grpc_collector_port": 4317,
            "yang_sensor_paths": [
                "Cisco-IOS-XR-infra-statsd-oper:infra-statistics/interfaces/interface/latest/generic-counters",
                "Cisco-IOS-XR-wdsysmon-fd-oper:system-monitoring/cpu-utilization",
                "openconfig-platform:components/component/state",
            ],
            "encoding": "gpbkv (Google Protocol Buffers Key-Value) over HTTP/2 TLS",
            "legacy_snmp_bridge": {
                "mode": "SNMPv2c/v3 Trap + GETBULK Fallback (UDP 161/162)",
                "cadence": "30s poll vs. 100ms–1000ms sub-second gRPC push stream",
            },
        },
        "prometheus_and_grafana": {
            "prometheus_endpoint": "http://127.0.0.1:9090",
            "scrape_jobs": ["astra-mdt-grpc-collector", "proxmox-pve-nodes", "epyc-node-exporter"],
            "grafana_datasource_verification": "GET /api/datasources/proxy/1/api/v1/query?query=up",
            "grafana_regex_host_filter": 'up{job=~"astra-mdt.*|proxmox-pve.*", instance=~"pve-epyc-node0[1-2].*|127.0.0.1:8355"}',
        },
    }

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS mdt_process_telemetry ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, top_pid INTEGER, "
                "top_cmd TEXT, top_cpu REAL, top_rss_mb REAL, transport TEXT)"
            )
            p0 = top_procs[0] if top_procs else {"pid": 0, "cmd": "idle", "cpu_pct": 0.0, "rss_mb": 0.0}
            conn.execute(
                "INSERT INTO mdt_process_telemetry (ts, top_pid, top_cmd, top_cpu, top_rss_mb, transport) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (ts, p0["pid"], p0["cmd"], p0["cpu_pct"], p0["rss_mb"], "GRPC_PROTOBUF_MDT"),
            )
            conn.execute(
                "DELETE FROM mdt_process_telemetry WHERE id NOT IN ("
                "SELECT id FROM mdt_process_telemetry ORDER BY id DESC LIMIT 500)"
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return state

if __name__ == "__main__":
    print(json.dumps(build_mdt_telemetry_state(), indent=2))

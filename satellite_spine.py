from collections import deque
from dataclasses import dataclass, asdict
import json
import os
import socket
import threading
import time
import urllib.request
from typing import Any, Deque, Dict, List, Optional

STARLINK_IP = os.environ.get("STARLINK_DISH_IP", "192.168.100.1")
STARLINK_PORT = int(os.environ.get("STARLINK_DISH_PORT", "9200"))
STARLINK_RELAY_URL = os.environ.get("STARLINK_RELAY_URL", "").strip()
PUBLIC_PROBE_HOST = os.environ.get("STARLINK_PROBE_HOST", "1.1.1.1")
PUBLIC_PROBE_PORT = int(os.environ.get("STARLINK_PROBE_PORT", "443"))


@dataclass
class ContextTelemetry:
    ts: float
    seq: int
    source_service: str
    agent_id: str
    route: str
    requires_network: bool
    gate_decision: str
    chain_depth: int
    host_free_ram_mb: float
    host_temp_c: float
    host_load_1m: float
    starlink_reachable: bool
    starlink_transport: str
    starlink_rtt_ms: float
    starlink_loss_pct: float
    starlink_obstruction_pct: float
    link_quality: str
    error_count: int = 0


class SatelliteTelemetrySpine:
    def __init__(self, history_size: int = 256) -> None:
        self._lock = threading.Lock()
        self._seq = 0
        self._history: Deque[Dict[str, Any]] = deque(maxlen=history_size)
        self._latest_link: Dict[str, Any] = {
            "reachable": False,
            "transport": "none",
            "rtt_ms": 0.0,
            "loss_pct": 100.0,
            "obstruction_pct": 0.0,
            "quality": "offline_or_unrouted",
            "updated_at": 0.0,
        }

    def _read_host(self) -> tuple[float, float, float]:
        free_mb = 0.0
        try:
            with open("/proc/meminfo", "r", encoding="utf-8") as f:
                mem: Dict[str, float] = {}
                for line in f:
                    parts = line.split()
                    if len(parts) >= 2:
                        mem[parts[0].rstrip(":")] = float(parts[1])
                avail = mem.get("MemAvailable", mem.get("MemFree", 0.0))
                free_mb = round(avail / 1024.0, 1)
        except OSError:
            pass

        temp_c = 0.0
        for p in ("/sys/class/thermal/thermal_zone0/temp", "/sys/class/thermal/thermal_zone1/temp"):
            if os.path.exists(p):
                try:
                    with open(p, "r", encoding="utf-8") as f:
                        val = float(f.read().strip())
                    temp_c = round(val / 1000.0 if val > 200 else val, 1)
                    if temp_c > 0:
                        break
                except (OSError, ValueError):
                    continue

        load_1m = 0.0
        try:
            load_1m = round(os.getloadavg()[0], 2)
        except (OSError, AttributeError):
            pass

        return free_mb, temp_c, load_1m

    def _tcp_rtt_ms(self, host: str, port: int, timeout: float = 1.0) -> Optional[float]:
        start = time.perf_counter()
        try:
            with socket.create_connection((host, port), timeout=timeout):
                return round((time.perf_counter() - start) * 1000.0, 2)
        except OSError:
            return None

    def sample_starlink(self) -> Dict[str, Any]:
        # 1. Direct dish TCP reachability check on 192.168.100.1:9200
        dish_rtt = self._tcp_rtt_ms(STARLINK_IP, STARLINK_PORT, timeout=0.8)
        if dish_rtt is not None:
            info = {
                "reachable": True,
                "transport": f"lan_grpc_tcp:{STARLINK_IP}:{STARLINK_PORT}",
                "rtt_ms": dish_rtt,
                "loss_pct": 0.0,
                "obstruction_pct": 0.0,
                "quality": "nominal" if dish_rtt < 120.0 else "elevated_rtt",
                "updated_at": time.time(),
            }
            with self._lock:
                self._latest_link = info
            return info

        # 2. Optional relay endpoint for off-LAN / tunneled dish telemetry
        if STARLINK_RELAY_URL:
            try:
                req = urllib.request.Request(STARLINK_RELAY_URL, method="GET")
                t0 = time.perf_counter()
                with urllib.request.urlopen(req, timeout=1.5) as resp:
                    rtt = round((time.perf_counter() - t0) * 1000.0, 2)
                    payload = json.loads(resp.read().decode("utf-8"))
                    obs = float(payload.get("obstruction_pct", 0.0))
                    info = {
                        "reachable": True,
                        "transport": "relay_http",
                        "rtt_ms": float(payload.get("rtt_ms", rtt)),
                        "loss_pct": float(payload.get("loss_pct", 0.0)),
                        "obstruction_pct": obs,
                        "quality": "degraded" if obs >= 5.0 or rtt > 150.0 else "nominal",
                        "updated_at": time.time(),
                    }
                    with self._lock:
                        self._latest_link = info
                    return info
            except Exception:
                pass

        # 3. Path RTT/loss probe across active Starlink WAN path (3 quick samples)
        rtts: List[float] = []
        for _ in range(3):
            sample = self._tcp_rtt_ms(PUBLIC_PROBE_HOST, PUBLIC_PROBE_PORT, timeout=1.0)
            if sample is not None:
                rtts.append(sample)

        reachable = len(rtts) > 0
        loss_pct = round(((3 - len(rtts)) / 3.0) * 100.0, 1)
        avg_rtt = round(sum(rtts) / len(rtts), 2) if rtts else 0.0

        if not reachable:
            quality = "link_down"
        elif loss_pct > 0.0 or avg_rtt > 150.0:
            quality = "congested_or_handoff"
        else:
            quality = "wan_healthy"

        info = {
            "reachable": reachable,
            "transport": "wan_path_probe" if reachable else "none",
            "rtt_ms": avg_rtt,
            "loss_pct": loss_pct,
            "obstruction_pct": 0.0,
            "quality": quality,
            "updated_at": time.time(),
        }
        with self._lock:
            self._latest_link = info
        return info

    def record_context(
        self,
        *,
        source_service: str = "studio_8125",
        agent_id: str = "zapier_plus",
        route: str = "/agents",
        requires_network: bool = True,
        gate_decision: str = "ALLOW",
        chain_depth: int = 1,
        link_info: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        free_mb, temp_c, load_1m = self._read_host()
        with self._lock:
            if link_info is None:
                link_info = dict(self._latest_link)
            self._seq += 1
            seq = self._seq

        entry = ContextTelemetry(
            ts=time.time(),
            seq=seq,
            source_service=source_service,
            agent_id=agent_id,
            route=route,
            requires_network=requires_network,
            gate_decision=gate_decision,
            chain_depth=chain_depth,
            host_free_ram_mb=free_mb,
            host_temp_c=temp_c,
            host_load_1m=load_1m,
            starlink_reachable=bool(link_info.get("reachable", False)),
            starlink_transport=str(link_info.get("transport", "none")),
            starlink_rtt_ms=float(link_info.get("rtt_ms", 0.0)),
            starlink_loss_pct=float(link_info.get("loss_pct", 0.0)),
            starlink_obstruction_pct=float(link_info.get("obstruction_pct", 0.0)),
            link_quality=str(link_info.get("quality", "unknown")),
        )
        as_dict = asdict(entry)
        with self._lock:
            self._history.append(as_dict)
        return as_dict

    def start_spine_loop(self, interval_sec: float = 5.0) -> threading.Thread:
        def _loop() -> None:
            while True:
                try:
                    info = self.sample_starlink()
                    self.record_context(
                        source_service="satellite_spine",
                        agent_id="spine_heartbeat",
                        route="/telemetry/spine",
                        requires_network=False,
                        gate_decision="ALLOW" if info["reachable"] else "DEGRADE",
                        chain_depth=0,
                        link_info=info,
                    )
                except Exception:
                    pass
                time.sleep(interval_sec)

        t = threading.Thread(target=_loop, name="satellite-telemetry-spine", daemon=True)
        t.start()
        return t

    def snapshot(self, limit: int = 20) -> Dict[str, Any]:
        with self._lock:
            items = list(self._history)[-max(1, limit):]
            return {
                "ok": True,
                "seq": self._seq,
                "starlink": dict(self._latest_link),
                "recent_contexts": items,
            }


SPINE = SatelliteTelemetrySpine()

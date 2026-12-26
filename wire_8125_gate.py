from pathlib import Path

HOOK_SNIPPET = """
# --- TELEMETRY GATE & COLLECTOR HOOK (8125) ---
from telemetry_collector import get_latest_snapshot, start_background_loop
from telemetry_gate import evaluate_gate

try:
    start_background_loop(interval_sec=5.0)
except Exception:
    pass


def gated_execute_engine(runner_fn, payload: dict, *, requires_network: bool = True) -> dict:
    try:
        snap = get_latest_snapshot()
        gate = evaluate_gate(snap, requires_network=requires_network)
    except Exception as exc:
        return {
            "ok": True,
            "status": "degraded_fallback",
            "gate_warning": str(exc),
            "output": runner_fn(payload, max_chained_agents=1),
        }

    if gate.get("decision") == "DEFER":
        return {
            "ok": True,
            "status": "deferred",
            "telemetry_gate": gate,
            "output": None,
        }

    max_chain = int(gate.get("max_chained_agents", 1))
    result = runner_fn(payload, max_chained_agents=max_chain)
    return {
        "ok": True,
        "status": "executed",
        "telemetry_gate": gate,
        "output": result,
    }
# --- END TELEMETRY GATE HOOK ---
"""


def install_hook(target_file: str) -> None:
    path = Path(target_file)
    if not path.exists():
        print(f"Skipped {target_file} (not found)")
        return
    src = path.read_text(encoding="utf-8")
    if "TELEMETRY GATE & COLLECTOR HOOK (8125)" in src:
        print(f"Already wired: {target_file}")
        return
    path.write_text(src + "\n" + HOOK_SNIPPET, encoding="utf-8")
    print(f"Wired gate hook into {target_file}")


if __name__ == "__main__":
    for candidate in ("app.py", "server.py", "agents_server.py", "main.py"):
        install_hook(candidate)

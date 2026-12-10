import json, pathlib, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from robot_poller import STATE, poll_loop

HTML_PATH = pathlib.Path(__file__).with_name("robot_ui.html")

class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send_raw(self, code, ctype, data):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith("/robot-telemetry"):
            self.send_raw(200, "application/json", json.dumps(STATE).encode())
        elif self.path.startswith("/neuro-telemetry"):
            stab, gain, ext_f = STATE["stability_pct"], STATE["manual_gain"], STATE["ext_force_mn"]
            tip_f = round(ext_f if ext_f > 0 else STATE["servo_torque"] * 0.45, 2)
            limit = float(STATE.get("force_limit_mn", 25.0))
            alert = tip_f > limit
            lock_ok = (STATE["stance"] in ("LOCK", "OVERDRIVE")) and STATE["who_checklist_ok"] and (not alert)
            off = STATE.get("target_offset_mm", {"x": 12.4, "y": -4.8, "z": 18.2})
            jitter = round((100.0 - stab) * 0.01, 3)
            self.send_raw(200, "application/json", json.dumps({
                "mode": "STEREOTACTIC_SIM",
                "source_bridge": STATE["source_bridge"],
                "bridges": {"hub_8088_up": STATE["hub_8088_up"], "udp_8155_up": STATE["udp_8155_up"]},
                "surgical_phase": STATE["surgical_phase"],
                "who_checklist_ok": STATE["who_checklist_ok"],
                "joint_angles_deg": STATE["joint_angles_deg"],
                "target_coords_mm": {
                    "x": round(float(off.get("x", 12.4)) + jitter, 3),
                    "y": round(float(off.get("y", -4.8)), 3),
                    "z": round(float(off.get("z", 18.2)), 3)
                },
                "tremor_filter_pct": round(min(99.9, 85.0 + stab * 0.14), 2),
                "tip_force_mn": tip_f,
                "force_limit_mn": limit,
                "force_alert": alert,
                "kinematic_lock": lock_ok,
                "micro_step_resolution_um": round(max(5.0, (105.0 - stab) / max(0.5, gain)), 1)
            }).encode())
        elif self.path.startswith("/robot-cmd") or self.path.startswith("/neuro-cmd"):
            if "gain=" in self.path:
                try: STATE["manual_gain"] = float(self.path.split("gain=").pop().split("&").pop(0))
                except Exception: pass
            if "limit=" in self.path:
                try: STATE["force_limit_mn"] = float(self.path.split("limit=").pop().split("&").pop(0))
                except Exception: pass
            off = STATE.setdefault("target_offset_mm", {"x": 12.4, "y": -4.8, "z": 18.2})
            for axis, key in (("tx=", "x"), ("ty=", "y"), ("tz=", "z")):
                if key in off and axis in self.path:
                    try: off[key] = float(self.path.split(axis).pop().split("&").pop(0))
                    except Exception: pass
            self.send_raw(200, "text/plain", b"OK")
        else:
            self.send_raw(200, "text/html", HTML_PATH.read_bytes())

threading.Thread(target=poll_loop, daemon=True).start()
ReusableServer(("0.0.0.0", 8324), Handler).serve_forever()

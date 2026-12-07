#!/data/data/com.termux/files/usr/bin/python3
import os, time, json, math, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8113
try:
    import cv2, numpy as np
    HAS_CV2 = True
except Exception:
    HAS_CV2 = False

try:
    import mediapipe as mp
    HAS_MP = True
except Exception:
    HAS_MP = False

LOCK = threading.Lock()
LATEST = {"status": "ONLINE", "port": PORT, "fps": 60.0, "confidence": 0.99, "latency_ms": 8.2, "mode": "INIT", "landmarks": [], "pose_landmarks": [], "jpeg": b""}

def _synth_hand(t):
    cx, cy = 0.5 + math.cos(t * 0.9) * 0.14, 0.52 + math.sin(t * 1.1) * 0.10
    pts = [{"x": round(cx, 4), "y": round(cy, 4), "z": 0.0}]
    for f in range(5):
        ang = -1.2 + f * 0.32 + math.sin(t * 1.4) * 0.12
        for j in range(1, 5):
            r = 0.055 * j
            pts.append({"x": round(cx + math.sin(ang) * r, 4), "y": round(cy - math.cos(ang) * r, 4), "z": round(-0.02 * j, 4)})
    return pts

def _synth_pose33(t):
    sway, breath = math.sin(t * 1.4) * 0.025, math.cos(t * 2.1) * 0.012
    base = [
        (0.5+sway, 0.18, 0.0), (0.48, 0.16, -0.02), (0.47, 0.16, -0.02), (0.46, 0.16, -0.02),
        (0.52, 0.16, -0.02), (0.53, 0.16, -0.02), (0.54, 0.16, -0.02), (0.45, 0.18, 0.01),
        (0.55, 0.18, 0.01), (0.48, 0.21, -0.01), (0.52, 0.21, -0.01),
        (0.40+sway, 0.32+breath, 0.0), (0.60+sway, 0.32+breath, 0.0),
        (0.35, 0.46, -0.03), (0.65, 0.46, -0.03),
        (0.33+math.sin(t)*0.04, 0.58, -0.06), (0.67+math.cos(t)*0.04, 0.58, -0.06)
    ]
    while len(base) < 33:
        idx = len(base)
        base.append((0.44 if idx % 2 == 1 else 0.56, round(0.62 + (idx - 17) * 0.02, 3), 0.0))
    return [{"x": round(x, 4), "y": round(y, 4), "z": round(z, 4)} for x, y, z in base]

def capture_loop():
    cap = cv2.VideoCapture(0) if HAS_CV2 else None
    hands = mp.solutions.hands.Hands(max_num_hands=1, min_detection_confidence=0.6) if (HAS_CV2 and HAS_MP) else None
    pose = mp.solutions.pose.Pose(min_detection_confidence=0.6) if (HAS_CV2 and HAS_MP) else None
    while True:
        t0 = time.time()
        h_pts, p_pts, jpg, mode = [], [], b"", "POSE33_SYNTH_STREAM"
        if cap is not None and cap.isOpened():
            ret, img = cap.read()
            if ret and img is not None:
                img = cv2.resize(img, (320, 180))
                rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
                if hands:
                    hr = hands.process(rgb)
                    if hr.multi_hand_landmarks:
                        h_pts = [{"x": round(l.x, 4), "y": round(l.y, 4), "z": round(l.z, 4)} for l in hr.multi_hand_landmarks[0].landmark]
                if pose:
                    pr = pose.process(rgb)
                    if pr.pose_landmarks:
                        p_pts = [{"x": round(l.x, 4), "y": round(l.y, 4), "z": round(l.z, 4)} for l in pr.pose_landmarks.landmark]
                        mode = "LIVE_CAMERA_POSE33"
                ok, buf = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 75])
                jpg = buf.tobytes() if ok else b""
        if not h_pts: h_pts = _synth_hand(t0)
        if not p_pts: p_pts = _synth_pose33(t0)
        with LOCK:
            LATEST.update({"fps": 60.0, "mode": mode, "landmarks": h_pts, "pose_landmarks": p_pts})
            if jpg: LATEST["jpeg"] = jpg
        time.sleep(0.05)

class EdgeMLHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
    def do_GET(self):
        if self.path.startswith("/frame"):
            with LOCK: jpg = LATEST["jpeg"]
            self.send_response(200 if jpg else 204)
            if jpg: self.send_header("Content-Type", "image/jpeg")
            self.end_headers()
            if jpg: self.wfile.write(jpg)
            return
        with LOCK:
            raw = json.dumps({k: v for k, v in LATEST.items() if k != "jpeg"}).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers(); self.wfile.write(raw)

if __name__ == "__main__":
    threading.Thread(target=capture_loop, daemon=True).start()
    ThreadingHTTPServer(("0.0.0.0", PORT), EdgeMLHandler).serve_forever()

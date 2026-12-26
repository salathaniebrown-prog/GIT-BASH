import math, time

def get_space_telemetry():
    t = time.time()
    angle = (t * 0.18) % (2 * math.pi)
    sats = [
        {"id": "ASTRA-SAT-LEO1", "orbit": "LEO 550km", "angle": round(angle, 3), "laser_gbps": round(18.4 + math.sin(t * 0.4) * 1.2, 2), "solar_kw": round(14.8 + math.cos(t * 0.2) * 0.6, 2), "status": "LOCKED"},
        {"id": "GSO-LASER-HUB", "orbit": "GEO 35786km", "angle": round((angle + 2.1) % 6.283, 3), "laser_gbps": 40.0, "solar_kw": 62.5, "status": "OPTICAL_SYNC"},
    ]
    return {"ok": True, "constellation": "ASTRA-ORBITAL-MAX", "satellites": sats}

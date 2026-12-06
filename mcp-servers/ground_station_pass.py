import json, math, time
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH/mcp-servers"
SAT_FILE = BASE / "sat_proof_pulse.json"
GS_LAT = 36.0726
GS_LON = -79.7920
GS_ALT_KM = 0.272
RE_KM = 6371.0

def _ecef(lat_deg: float, lon_deg: float, alt_km: float):
    lat, lon = math.radians(lat_deg), math.radians(lon_deg)
    r = RE_KM + alt_km
    return (
        r * math.cos(lat) * math.cos(lon),
        r * math.cos(lat) * math.sin(lon),
        r * math.sin(lat),
    )

def compute_greensboro_los() -> dict:
    if not SAT_FILE.exists():
        return {"station": "Greensboro-NC", "target": "ISS-25544", "elevation_deg": -90.0, "acquired": False}
    sat = json.loads(SAT_FILE.read_text(errors="ignore"))
    iss_list = sat.get("constellations", {}).get("iss_live", {}).get("sample", [])
    if not iss_list:
        return {"station": "Greensboro-NC", "target": "ISS-25544", "elevation_deg": -90.0, "acquired": False}

    iss = iss_list[0]
    s_lat, s_lon, s_alt = float(iss.get("lat", 0.0)), float(iss.get("lon", 0.0)), float(iss.get("alt_km", 420.0))
    gx, gy, gz = _ecef(GS_LAT, GS_LON, GS_ALT_KM)
    sx, sy, sz = _ecef(s_lat, s_lon, s_alt)
    dx, dy, dz = sx - gx, sy - gy, sz - gz
    slant_km = math.sqrt(dx*dx + dy*dy + dz*dz)

    lat, lon = math.radians(GS_LAT), math.radians(GS_LON)
    e = -math.sin(lon)*dx + math.cos(lon)*dy
    n = -math.sin(lat)*math.cos(lon)*dx - math.sin(lat)*math.sin(lon)*dy + math.cos(lat)*dz
    u = math.cos(lat)*math.cos(lon)*dx + math.cos(lat)*math.sin(lon)*dy + math.sin(lat)*dz

    el_deg = round(math.degrees(math.asin(max(-1.0, min(1.0, u / max(1e-6, slant_km))))), 2)
    az_deg = round((math.degrees(math.atan2(e, n)) + 360.0) % 360.0, 2)
    return {
        "station": "Greensboro-NC (36.07N,-79.79W)",
        "target": "ISS (NORAD 25544)",
        "epoch": int(time.time()),
        "iss_lat": round(s_lat, 4),
        "iss_lon": round(s_lon, 4),
        "iss_alt_km": round(s_alt, 2),
        "azimuth_deg": az_deg,
        "elevation_deg": el_deg,
        "slant_range_km": round(slant_km, 1),
        "visible": el_deg > 0.0,
        "acquired": el_deg >= 10.0,
    }

if __name__ == "__main__":
    print(json.dumps(compute_greensboro_los(), indent=2))

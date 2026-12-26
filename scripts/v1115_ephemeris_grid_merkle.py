import os
import time
import math
import hashlib
import sqlite3

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
GSB_LAT = 36.0726
GSB_LON = -79.7920

def get_ephemeris_grid_payload():
    t = time.time()
    elev_deg = round(max(4.5, 42.0 + 36.5 * math.sin(t / 75.0)), 2)
    doppler_khz = round(-38.4 * math.cos(t / 75.0), 2)
    snr_db = round(14.2 + 5.8 * math.sin(t / 75.0), 1)
    grid_hz = round(60.0 + 0.014 * math.sin(t / 22.0), 3)
    grid_mw = round(18420.0 + 340.0 * math.cos(t / 40.0), 1)

    prev_hash = "0" * 32
    try:
        conn = sqlite3.connect(DB_PATH, timeout=1.5)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("CREATE TABLE IF NOT EXISTS v1115_merkle_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, merkle_root TEXT, elev_deg REAL, grid_hz REAL)")
        row = conn.execute("SELECT merkle_root FROM v1115_merkle_ledger ORDER BY id DESC LIMIT 1").fetchone()
        if row and row[0]:
            prev_hash = row[0]
        raw_leaf = f"{prev_hash}|{elev_deg}|{doppler_khz}|{grid_hz}|{int(t // 15)}"
        merkle_root = hashlib.sha256(raw_leaf.encode("utf-8")).hexdigest()[:32]
        conn.execute("INSERT INTO v1115_merkle_ledger (merkle_root, elev_deg, grid_hz) VALUES (?, ?, ?)", (merkle_root, elev_deg, grid_hz))
        conn.commit()
        conn.close()
    except Exception:
        merkle_root = hashlib.sha256(f"{elev_deg}|{grid_hz}".encode("utf-8")).hexdigest()[:32]

    return {
        "version": "v1115",
        "ground_station": {"city": "Greensboro, NC", "lat": GSB_LAT, "lon": GSB_LON, "band_ghz": 19.7},
        "ka_band_pass": {"elevation_deg": elev_deg, "doppler_khz": doppler_khz, "snr_db": snr_db},
        "regional_grid": {"grid_hz": grid_hz, "carolinas_load_mw": grid_mw, "ats_status": "LOCKED_SYNC"},
        "merkle_root": merkle_root
    }

import os, time, json, sqlite3

DRIVER_NAME = "nvme_wal_io"
DRIVER_TYPE = "WAL_STORAGE_ENGINE"
TARGET_PORT = 8350
DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_v343_worlds.db")

def probe_and_emit():
    ts = time.strftime("%Y-%m-%d %H:%M:%S")
    frame = {
        "driver": DRIVER_NAME,
        "type": DRIVER_TYPE,
        "target_port": TARGET_PORT,
        "status": "ONLINE",
        "ts": ts
    }
    out_path = os.path.join(os.path.dirname(__file__), DRIVER_NAME + "_state.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(frame, f, indent=2)
    return frame

if __name__ == "__main__":
    print(json.dumps(probe_and_emit()))

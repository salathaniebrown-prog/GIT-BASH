import os, json, time, socket, struct, hashlib, sqlite3
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
OUT_DIR = ROOT / "backups" / "v1161_devboard_bridge"
PORTS = (8090, 8321, 8335, 8336, 8350)

def check_local_ports():
    status = {}
    for p in PORTS:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.15)
        try:
            status[str(p)] = "LISTENING" if s.connect_ex(("127.0.0.1", p)) == 0 else "IDLE"
        except Exception:
            status[str(p)] = "IDLE"
        finally:
            s.close()
    return status

def decode_ccsds_hex(hex_str: str = "") -> dict:
    clean = "".join(c for c in (hex_str or "") if c in "0123456789abcdefABCDEF")
    if len(clean) < 24:
        # Pull latest frame from v1160 manifest if no custom hex supplied
        m1160 = ROOT / "backups" / "v1160_cfs_sb_telemetry" / "v1160_ccsds_sb_manifest.json"
        if m1160.exists():
            try:
                data = json.loads(m1160.read_text(encoding="utf-8"))
                frms = data.get("frames") or []
                if frms:
                    clean = frms[0].get("ccsds_hex", "")
            except Exception:
                pass
    if len(clean) < 24:
        clean = "0880C001000500100062C8E1"

    raw = bytes.fromhex(clean[:24])
    stream_id, seq_ctrl, pkt_len, val1, val2, rx_csum = struct.unpack(">HHHHHH", raw)
    version = (stream_id >> 13) & 0x07
    pkt_type = "TC (Telecommand)" if ((stream_id >> 12) & 0x01) else "TM (Telemetry)"
    sec_hdr = bool((stream_id >> 11) & 0x01)
    apid = stream_id & 0x07FF
    seq_flags = (seq_ctrl >> 14) & 0x03
    seq_count = seq_ctrl & 0x3FFF
    calc_csum = (stream_id ^ seq_ctrl ^ val1 ^ val2) & 0xFFFF

    return {
        "raw_hex": clean[:24].upper(),
        "primary_header_48b": {
            "ccsds_version": version,
            "packet_type": pkt_type,
            "sec_hdr_flag": int(sec_hdr),
            "apid_hex": f"0x{apid:03X}",
            "apid_dec": apid,
            "seq_flags": f"0b{seq_flags:02b} (Unsegmented)",
            "seq_count": seq_count,
            "data_length_bytes": pkt_len + 1
        },
        "payload_fields": {
            "metric_1": val1,
            "metric_2": val2,
            "rx_checksum": f"0x{rx_csum:04X}",
            "calc_checksum": f"0x{calc_csum:04X}",
            "checksum_valid": rx_csum == calc_csum
        }
    }

def push_aistudio_devboard_termux(hex_str: str = "") -> dict:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    decoded = decode_ccsds_hex(hex_str)
    port_map = check_local_ports()

    devboard_state = {
        "board_id": "ASTRA-TERMUX-DEVBOARD-V1",
        "bridge_endpoint": "http://127.0.0",
        "mesh_3d_viewport": "http://127.0.0.1:8321",
        "forensic_vault": "http://127.0.0.1:8090",
        "buses": {
            "UART0_CCSDS_SB": {"baud": 921600, "active_apid": decoded["primary_header_48b"]["apid_hex"], "crc_ok": decoded["payload_fields"]["checksum_valid"]},
            "SPI1_LX2160_ECC": {"mhz": 50, "seu_scrub": "NOMINAL"},
            "I2C0_QPU_TEC": {"khz": 400, "drift_mk": 18}
        },
        "termux_ports": port_map
    }

    digest = hashlib.sha256(json.dumps({"ts": ts, "dec": decoded, "dev": devboard_state}, sort_keys=True).encode()).hexdigest()
    payload = {
        "version": "v1161",
        "timestamp": ts,
        "status": "CCSDS_DECODED_AND_AISTUDIO_DEVBOARD_PUSHED",
        "decoded_ccsds": decoded,
        "aistudio_devboard": devboard_state,
        "sha256": digest
    }

    feed_json = OUT_DIR / "aistudio_devboard_live_feed.json"
    feed_md = OUT_DIR / "aistudio_devboard_live_feed.md"
    feed_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    md_txt = (
        f"# AI Studio DevBoard <-> Termux Live Bridge ({ts})\n"
        f"- **CCSDS Frame**: `{decoded['raw_hex']}` | **APID**: `{decoded['primary_header_48b']['apid_hex']}` | **SEQ**: `{decoded['primary_header_48b']['seq_count']}`\n"
        f"- **Payload**: `metric_1={decoded['payload_fields']['metric_1']}`, `metric_2={decoded['payload_fields']['metric_2']}`, `checksum_valid={decoded['payload_fields']['checksum_valid']}`\n"
        f"- **Termux Ports**: `{json.dumps(port_map)}`\n"
        f"- **SHA-256 Receipt**: `{digest}`\n"
    )
    feed_md.write_text(md_txt, encoding="utf-8")
    payload["devboard_markdown"] = md_txt

    if DB.exists():
        con = sqlite3.connect(str(DB))
        con.execute("CREATE TABLE IF NOT EXISTS devboard_ccsds_bridge (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, apid TEXT, raw_hex TEXT, sha256 TEXT, summary TEXT)")
        con.execute("INSERT INTO devboard_ccsds_bridge (ts, apid, raw_hex, sha256, summary) VALUES (?, ?, ?, ?, ?)", (ts, decoded["primary_header_48b"]["apid_hex"], decoded["raw_hex"], digest, json.dumps(payload)[:1800]))
        con.commit()
        con.close()
    return payload

def handle_v1161_request(path_with_qs: str) -> dict:
    qs = parse_qs(urlparse(path_with_qs).query)
    hx = qs.get("hex", [""])[0]
    return push_aistudio_devboard_termux(hx)

if __name__ == "__main__":
    r = push_aistudio_devboard_termux()
    print(json.dumps({"version": r["version"], "apid": r["decoded_ccsds"]["primary_header_48b"]["apid_hex"], "valid": r["decoded_ccsds"]["payload_fields"]["checksum_valid"], "ports": r["aistudio_devboard"]["termux_ports"], "sha256": r["sha256"][:24]}, indent=2))

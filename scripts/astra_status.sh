#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
BASE="$HOME/projects/GIT-BASH"
REPORT_DIR="$BASE/telemetry/reports"

render_once() {
  local save_report="${1:-0}"
  if ! curl -s http://localhost:8335/ >/dev/null 2>&1; then
    bash "$BASE/scripts/guard_8335_hook.sh" >/dev/null 2>&1
    sleep 1
  fi

  RAW=$(curl -s http://localhost:8335/api/v1127/full_status_card || true)
  if [ -z "$RAW" ]; then
    echo "[!] Port 8335 returned empty response. Tail of unified_8335.log:"
    tail -n 10 "$BASE/telemetry/unified_8335.log" 2>/dev/null || true
    return 1
  fi

  printf '%s' "$RAW" | python3 - "$save_report" "$REPORT_DIR" << 'PY'
import json, pathlib, sys, time
save_rep = sys.argv[1] == "1"
rep_dir = pathlib.Path(sys.argv[2])
d = json.loads(sys.stdin.read())
c = d.get("full_status_card_v1127", {})
s = c.get("subsystems", {})
fm = d.get("forensic_merkle_8090", {})
md = fm.get("multi_domain", {})
rad = md.get("radar_phased_array", {}).get("tracks", 0)
sat = md.get("orbital_satellites", {}).get("locked_sats", 0)
sub = md.get("subsea_acoustic_nodes", {}).get("active_uuv_links", 0)
gpu = d.get("webgl_gpu_v1138", {})
g_fps = gpu.get("fps", 60)
g_ms = gpu.get("frameMs", 16.6)
g_dc = gpu.get("calls", 0)
g_tri = gpu.get("tris", 0)
g_geo = gpu.get("geos", 0)
g_tex = gpu.get("texs", 0)
ts = time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())

lines = [
    "=" * 64,
    f"  NODE   : {c.get('node', 'DC-ALPHA-TERMUX')}  [{ts}]",
    f"  HEALTH : {c.get('overall_health_pct', 0)}% [{c.get('grade', 'UNKNOWN')}]",
    "-" * 64,
    f"  AD KERBEROS   : {s.get('ad_kerberos')}   |  SDN MODE  : {s.get('sdn_microseg')}",
    f"  IPSEC SPI     : {s.get('ipsec_spi')}     |  DC PARITY : {s.get('dual_dc_parity')}",
    f"  MERKLE X-VER  : {s.get('merkle_xverify')}  |  5-PORTS   : {s.get('spine_ports_up')}",
    f"  120-AUDIT     : {s.get('audit_120')}        |  DOMAINS   : R:{rad} S:{sat} U:{sub}",
    f"  WEBGL GPU     : {g_fps} FPS ({g_ms}ms)  |  DC:{g_dc} TRI:{g_tri} | GEO:{g_geo} TEX:{g_tex}",
    "-" * 64,
    f"  MERKLE ROOT   : {c.get('merkle_root_sha256')}",
    "=" * 64,
]
out_txt = "\n".join(lines)
print(out_txt)

if save_rep:
    rep_dir.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d_%H%M%S", time.gmtime())
    md_path = rep_dir / f"astra_audit_{stamp}.md"
    json_path = rep_dir / f"astra_audit_{stamp}.json"
    md_path.write_text("# ASTRA DC-ALPHA Compliance Report\n\n```\n" + out_txt + "\n```\n", encoding="utf-8")
    json_path.write_text(json.dumps(d, indent=2), encoding="utf-8")
    print(f"[✓] Saved reports: {md_path.name} & {json_path.name}")
PY
}

case "${1:-}" in
  --watch|-w)
    INTERVAL="${2:-2}"
    trap 'printf "\n[✓] Exited astra-status watch mode.\n"; exit 0' INT TERM
    while true; do
      clear
      render_once 0
      printf "  [WATCH MODE: Refreshing every %ss | Press Ctrl+C to exit]\n" "$INTERVAL"
      sleep "$INTERVAL"
    done
    ;;
  --report|-r)
    render_once 1
    ;;
  *)
    render_once 0
    ;;
esac

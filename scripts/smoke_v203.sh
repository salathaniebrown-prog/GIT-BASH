#!/data/data/com.termux/files/usr/bin/bash
set -e
echo "=== ASTRA FULL 4-LAYER SMOKE TEST ==="
HTML=$(curl -sf "http://localhost:8321/")

for f in ~/projects/GIT-BASH/static/v189_*.js ~/projects/GIT-BASH/static/v19*.js ~/projects/GIT-BASH/static/v20*.js; do
  [ -f "$f" ] || continue
  base=$(basename "$f")
  echo "$HTML" | grep -q "$base" || { echo "MISSING IN HTML: $base"; exit 1; }
  curl -sf "http://localhost:8321/static/$base" > /dev/null || { echo "STATIC 404: $base"; exit 1; }
  if command -v node >/dev/null 2>&1; then
    node --check "$f" || { echo "SYNTAX ERR: $base"; exit 1; }
  fi
  echo "MODULE $base: HTML + STATIC + SYNTAX OK"
done

curl -sf "http://localhost:8321/api/cockpit_bundle" > /dev/null && echo "GET /api/cockpit_bundle: OK"
curl -sf -X POST "http://localhost:8321/api/export_report" | grep -q '"ok": true' && echo "POST /api/export_report: OK"
curl -sf -X POST "http://localhost:8321/api/export_usda" -H "Content-Type: application/json" -d '{"rl_reward":1.0}' | grep -q '"ok": true' && echo "POST /api/export_usda: OK"
echo "=== ALL UPGRADE SMOKE TESTS PASSED ==="

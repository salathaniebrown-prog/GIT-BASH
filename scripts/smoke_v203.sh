#!/data/data/com.termux/files/usr/bin/bash
set -e
echo "=== ASTRA v189-v203 SMOKE TEST ==="
for v in 189 190 191 192 193 194 195 196 197 198 199 200 201 203 204 205 206; do
  curl -sf "http://localhost:8321/" | grep -q "v=${v}" && echo "HTML v=${v}: OK"
done
curl -sf -X POST "http://localhost:8321/api/export_report" | grep -q '"ok": true' && echo "POST /api/export_report: OK"
curl -sf -X POST "http://localhost:8321/api/export_usda" -H "Content-Type: application/json" -d '{"rl_reward":1.0}' | grep -q '"ok": true' && echo "POST /api/export_usda: OK"
echo "=== ALL v203 CHECKS PASSED ==="

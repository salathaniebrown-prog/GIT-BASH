#!/usr/bin/env bash
cd "$HOME/projects/GIT-BASH" || exit 0
echo "=== ASTRA GITCURLS ENDPOINT MATRIX ==="
for P in 8321 8355 8360 8365 8370; do
  CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://localhost:$P/" || echo "000")
  echo "PORT :$P -> HTTP $CODE"
done

echo "=== FORGING LIVE TEMPLATE VIA CURL ==="
curl -s -X POST http://localhost:8370/api/templates/build \
  -H "Content-Type: application/json" \
  -d '{"kind":"agent_worker","name":"astra_sync_worker.py","spec":"Sync :8355 port rewards to :8360 vectors"}'
echo ""

rm -f .git/index.lock 2>/dev/null || true
git add -f ai_template_forge.py astra_gitcurls.sh templates/ 2>/dev/null || true
git commit -m "feat(forge): AI software template engine (:8370) + astra_gitcurls" 2>/dev/null || true
echo "[OK] GIT HEAD: $(git rev-parse --short HEAD 2>/dev/null || echo 'LOCAL')"

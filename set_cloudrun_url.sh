#!/bin/bash
if [ -z "$1" ]; then
  echo "Usage: ./set_cloudrun_url.sh https://run.app"
  exit 1
fi
python3 - "$1" << 'PY'
import sys
from pathlib import Path
url = sys.argv[1].rstrip("/")
p = Path("v840_dma_fabric_overlay.js")
txt = p.read_text()
txt = txt.replace('window.ASTRA_CLOUD_RUN_URL || "https://run.app"', f'window.ASTRA_CLOUD_RUN_URL || "{url}"')
p.write_text(txt)
print("Locked Cloud Run failover URL:", url)
PY
git add v840_dma_fabric_overlay.js set_cloudrun_url.sh
git commit -m "v851: Wire Cloud Run failover setter and Cloudflare Tunnel on :8080" 2>/dev/null || true

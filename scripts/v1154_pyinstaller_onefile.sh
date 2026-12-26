#!/usr/bin/env bash
set -e
TARGET="${1:-$HOME/projects/GIT-BASH/mcp-servers/plugins_v623/v1154_cross_pe_compiler_vm_engine.py}"
OUT="$HOME/projects/GIT-BASH/backups/v1154_compiler_pe_vm/dist"
mkdir -p "$OUT"
if command -v pyinstaller >/dev/null 2>&1; then
  pyinstaller --onefile --clean --distpath "$OUT" --workpath "$OUT/build" --specpath "$OUT" "$TARGET"
else
  echo "[!] pyinstaller not installed; generating standalone zipapp .pyz bundle instead"
  python3 -m zipapp "$(dirname "$TARGET")" -o "$OUT/astra_v1154_standalone.pyz" -p "/usr/bin/env python3"
fi

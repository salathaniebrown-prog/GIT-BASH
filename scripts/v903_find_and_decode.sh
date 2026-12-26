#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/projects/GIT-BASH"
ALSTRA="$HOME/alstra-workspace"

echo "=== 1. FINDING FILES WITH ENCODED / RANDOM-LOOKING TOKENS ==="
grep -rnE "[a-z0-9]{15,}" "$ROOT" "$ALSTRA" \
  --exclude-dir=.git --exclude-dir=__pycache__ --exclude-dir=node_modules --exclude="*.db*" \
  2>/dev/null | head -n 25 || true

echo "=== 2. CHECKING FOR CORRUPTED OR BINARY SOURCE FILES (.py / .js / .html / .sh) ==="
python3 - << 'PY'
import os

roots = [os.path.expanduser("~/projects/GIT-BASH"), os.path.expanduser("~/alstra-workspace")]
exts = (".py", ".js", ".html", ".sh", ".json")
bad = []

for r in roots:
    if not os.path.isdir(r):
        continue
    for dirpath, dirnames, filenames in os.walk(r):
        dirnames[:] = [d for d in dirnames if d not in (".git", "__pycache__", "node_modules", ".json_vault")]
        for f in filenames:
            if f.endswith(exts):
                fp = os.path.join(dirpath, f)
                try:
                    txt = open(fp, "r", encoding="utf-8").read()
                    if "\x00" in txt or len(txt.strip()) == 0:
                        bad.append((fp, "null-bytes or empty"))
                except UnicodeDecodeError:
                    bad.append((fp, "binary/non-utf8"))

print(f"Found {len(bad)} unreadable code/config files:")
for fp, reason in bad[:30]:
    print(f"  - {fp} ({reason})")
PY

echo "=== 3. RESTORING ANY DAMAGED TRACKED FILES FROM GIT ==="
cd "$ROOT"
git status -s

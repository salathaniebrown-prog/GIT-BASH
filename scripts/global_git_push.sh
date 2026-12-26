#!/data/data/com.termux/files/usr/bin/bash
REPOS="GIT-BASH astra-enterprise-core live-command-center eagle-eyes shell-catcher"

for r in $REPOS; do
  DIR="$HOME/projects/$r"
  if [ -d "$DIR/.git" ]; then
    cd "$DIR"
    BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "main")
    REMOTE=$(git remote get-url origin 2>/dev/null || echo "NONE")
    if [ "$REMOTE" != "NONE" ]; then
      echo "[PUSHING] $r ($BRANCH) -> $REMOTE"
      git push -u origin "$BRANCH" 2>&1 || echo "[WARN] $r push needs auth or pull --rebase"
    else
      echo "[NO REMOTE] $r (local only)"
    fi
  fi
done

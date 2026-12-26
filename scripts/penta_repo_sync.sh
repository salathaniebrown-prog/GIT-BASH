#!/usr/bin/env bash
set -euo pipefail
MSG="${1:-v1002: 5-repo AST diff alerting + Shell Catcher SQLite guard}"
REPOS=(
  "$HOME/projects/GIT-BASH"
  "$HOME/astra-enterprise-core"
  "$HOME/alstra-workspace/live-command-center"
  "$HOME/eagle-eyes"
  "$HOME/projects/shell-catcher"
)

python3 "$HOME/projects/shell-catcher/scripts/ast_diff_alert.py" >/dev/null || true

for R in "${REPOS[@]}"; do
  [ -d "$R" ] || continue
  mkdir -p "$R/scripts" "$R/mcp-servers"
  cp -f "$HOME/projects/GIT-BASH/scripts/master_watchdog_v996.py" "$R/scripts/" 2>/dev/null || true
  cp -f "$HOME/projects/shell-catcher/scripts/shell_catcher_guard.py" "$R/scripts/" 2>/dev/null || true
  cp -f "$HOME/projects/shell-catcher/scripts/log_exit_event.py" "$R/scripts/" 2>/dev/null || true
  cp -f "$HOME/projects/shell-catcher/scripts/ast_diff_alert.py" "$R/scripts/" 2>/dev/null || true
  cp -f "$HOME/projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py" "$R/mcp-servers/" 2>/dev/null || true
  git -C "$R" add -A
  git -C "$R" diff --cached --quiet || git -C "$R" commit -m "$MSG" >/dev/null
  echo "[✓] 5-repo workflow synced: $(basename "$R")"
done

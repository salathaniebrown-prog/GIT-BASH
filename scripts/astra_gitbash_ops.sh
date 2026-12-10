#!/usr/bin/env bash
set -u

GITBASH_ROOT="${GITBASH_ROOT:-$HOME/projects/GIT-BASH}"
LCC_ROOT="${LCC_ROOT:-$HOME/live-command-center}"
LOG_DIR="$HOME/.astra_logs"
HUD_JS="$GITBASH_ROOT/mcp-servers/hud.js"
MESH_HUB="$GITBASH_ROOT/mcp-servers/mesh_hub.py"
ML_PY="$GITBASH_ROOT/mcp-servers/mediapipe_edge_ml.py"
DASH_PY="$LCC_ROOT/dashboard_server.py"
GW_PY="$(find "$HOME" -maxdepth 4 -name "alstra_unified_8090_gateway.py" 2>/dev/null | head -n 1)"

mkdir -p "$LOG_DIR"

acquire_wakelock() {
  if command -v termux-wake-lock >/dev/null 2>&1; then
    termux-wake-lock 2>/dev/null || true
    echo "[LOCK] termux-wake-lock requested"
  fi
}

trim_heavy_load() {
  pkill -f "mediapipe_edge_ml\.py" 2>/dev/null || true
  pkill -f "pm2" 2>/dev/null || true
  if command -v sv >/dev/null 2>&1; then
    sv down dashboard_server 2>/dev/null || true
  fi
  echo "[TRIM] Heavy/competing loops trimmed"
}

ml_on() {
  if [ -f "$ML_PY" ]; then
    if ! pgrep -f "mediapipe_edge_ml\.py" >/dev/null 2>&1; then
      nohup python3 -u "$ML_PY" > "$LOG_DIR/mcp_8113.log" 2>&1 &
      sleep 2
    fi
    code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://127.0.0.1:8113/")"
    echo "[ML ON] Port 8113 -> HTTP $code"
  else
    echo "[ML ON] mediapipe_edge_ml.py not found"
  fi
}

ml_off() {
  pkill -f "mediapipe_edge_ml\.py" 2>/dev/null || true
  echo "[ML OFF] mediapipe_edge_ml.py stopped"
}

diag_8177() {
  echo "[DIAG 8177] Checking dashboard_server.py foreground output (first 25 lines)..."
  if [ -f "$DASH_PY" ]; then
    python3 -u "$DASH_PY" 2>&1 | head -n 25
  else
    echo "[DIAG 8177] dashboard_server.py not found at $DASH_PY"
  fi
}

patch_frontend_bash() {
  if [ -f "$MESH_HUB" ]; then
    sed -i 's/setInterval(refresh, 2000)/setInterval(refresh, 8000)/g' "$MESH_HUB"
    echo "[PATCH] mesh_hub.py interval set to 8000ms"
  fi

  if [ -f "$HUD_JS" ]; then
    cp -f "$HUD_JS" "$HUD_JS.bak"
    if ! grep -q "astra_8321_lite" "$HUD_JS"; then
      cat << 'JS_EOF' >> "$HUD_JS"

// ASTRA GIT-BASH Lite Mode Toggle & Visibility Guard
(function () {
  if (window.__astraLiteMounted) return;
  window.__astraLiteMounted = true;
  const KEY = "astra_8321_lite";
  window.ASTRA_LITE = localStorage.getItem(KEY) === "1";

  function syncLiteUI() {
    localStorage.setItem(KEY, window.ASTRA_LITE ? "1" : "0");
    document.querySelectorAll("canvas").forEach((el) => {
      el.style.display = window.ASTRA_LITE ? "none" : "";
    });
    const btn = document.getElementById("astra-lite-btn");
    if (btn) {
      btn.textContent = window.ASTRA_LITE ? "LITE: ON" : "LITE: OFF";
    }
    if (!window.ASTRA_LITE && !document.hidden) {
      if (typeof draw === "function") requestAnimationFrame(draw);
      if (typeof drawOpticalGrid === "function") requestAnimationFrame(drawOpticalGrid);
    }
  }

  function mountBtn() {
    if (document.getElementById("astra-lite-btn") || !document.body) return;
    const btn = document.createElement("button");
    btn.id = "astra-lite-btn";
    btn.type = "button";
    btn.style.cssText =
      "position:fixed;bottom:10px;right:10px;z-index:99999;padding:6px 10px;" +
      "background:#0b1220;color:#38bdf8;border:1px solid #38bdf8;font:11px monospace;";
    btn.addEventListener("click", () => {
      window.ASTRA_LITE = !window.ASTRA_LITE;
      syncLiteUI();
    });
    document.body.appendChild(btn);
    syncLiteUI();
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !window.ASTRA_LITE) {
      if (typeof draw === "function") requestAnimationFrame(draw);
      if (typeof drawOpticalGrid === "function") requestAnimationFrame(drawOpticalGrid);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountBtn);
  } else {
    mountBtn();
  }
})();
JS_EOF
    fi
    sed -i 's/requestAnimationFrame(draw);/if (!document.hidden \&\& !window.ASTRA_LITE) { requestAnimationFrame(draw); }/g' "$HUD_JS"
    sed -i 's/requestAnimationFrame(drawOpticalGrid);/if (!document.hidden \&\& !window.ASTRA_LITE) { requestAnimationFrame(drawOpticalGrid); }/g' "$HUD_JS"
    echo "[PATCH] hud.js Lite toggle, resume, and visibility guard applied"
  fi
}

ensure_service() {
  local port="$1"
  local script_path="$2"
  local log_file="$3"
  local code
  code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://127.0.0.1:${port}/")"
  if [ "$code" = "000" ] && [ -n "$script_path" ] && [ -f "$script_path" ]; then
    nohup python3 -u "$script_path" > "$log_file" 2>&1 &
    sleep 2
    code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://127.0.0.1:${port}/")"
  fi
  echo "Port $port -> HTTP $code"
}

start_services() {
  ensure_service 8090 "$GW_PY" "$LOG_DIR/gw_8090.log"
  ensure_service 8177 "$DASH_PY" "$LOG_DIR/dashboard_8177.log"
  ensure_service 8310 "$GITBASH_ROOT/mcp-servers/mcp_8310_bridge.py" "$LOG_DIR/mcp_8310.log"
  for p in 8113 8321 8323; do
    code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://127.0.0.1:${p}/")"
    echo "Port $p -> HTTP $code"
  done
}

status_report() {
  echo "--- MEMORY & LOAD ---"
  free -h
  uptime
}


stack_check() {
  echo "--- FRONTEND FILES ---"
  for f in "$GITBASH_ROOT/mcp-servers/hud.js" "$GITBASH_ROOT/mcp-servers/mesh_hub.py"; do
    [ -f "$f" ] && echo "OK: $f" || echo "MISSING: $f"
  done
  echo "--- BACKEND PORTS ---"
  for p in 8090 8113 8177 8310 8321 8323; do
    code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 "http://127.0.0.1:${p}/")"
    echo "Port $p -> HTTP $code"
  done
  status_report
}

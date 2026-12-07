# ASTRA // ALSTRA Spatial Core — System Architecture & Handoff (`127.0.0.1:8321`)

**Last Updated:** 2026-12-07  
**Workspace:** `~/projects/GIT-BASH`  
**Primary Cockpit UI:** `http://localhost:8321` (`mcp-servers/mesh_3d.py` + `mcp-servers/hud_3d.html` + `mcp-servers/hud.js`)  
**WebSocket Ledger Stream:** `ws://localhost:8322` (RFC-6455 native broadcaster inside `mesh_3d.py`)  
**Edge ML Vision Bridge:** `http://localhost:8113` (`mcp-servers/mediapipe_edge_ml.py`)

---

## 1. Vision, Physics & Camera Telemetry (`8321` & `8113`)
* **Spatial Force Vectors & Optical Mesh (`/api/vision_physics`):** Projects 3D `THREE.ArrowHelper` vectors (`VEC_VEL`, `VEC_GRAV`, `VEC_TORQ`) with floating labels alongside a 21-node optical landmark lattice.
* **Edge ML & Live Camera (`mediapipe_edge_ml.py` on `8113`):** Streams `/frame` JPEGs, 21-point hand landmarks, and 33-point full-body `pose_landmarks`, paired with an additive 3D spatial hologram plane toggle (`FEED: CORNER` / `FEED: 3D CORE`).
* **Gesture & Body-Motion Context (`/api/body_motion_context`, `/api/body_motion_ingest`):**
  * `PINCH_ZOOM`: Zooms the 3D spatial camera inward.
  * `OPEN_PALM_SNAPSHOT`: Triggers `/api/snapshot` (10s cooldown).
  * `ACTIVE_GESTURE_CMD`: DeviceMotion IMU + 33-point pose threshold triggers `HEAL 5` automatically (12s cooldown).

## 2. Business KPIs, Executive Intelligence & Crypto/Vehicle Telemetry
* **3D Mesh Artifact Beacons (`/api/business_kpi`):** Orbiting wireframe octahedrons synced to `.json_vault/` displaying Vault Revenue, MRR, Active Nodes, Blended CPA, and LTV:CPA ratio.
* **Executive & Defense Telemetry (`/api/alstra_exec_def`):** Tracks **ASTRA CEO** ARR/valuation, **ALSTRA SEO** domain authority and organic reach, and **Defense Intelligence IL5** + CISA KEV (`1814+`) threat posture.
* **Deep Space Crypto-Stack & Car-Crypto (`/api/crypto_stack`, `/api/car_crypto`):**
  * Multi-chain tracking across **BTC**, **ETH**, **SOL**, and **Base Sepolia (`Chain ID 84532`)** live RPC (`eth_blockNumber` + `eth_gasPrice` in `Gwei`).
  * Spinning 3D **26" Forgiato** rim beacon for the **2024 GMC Hummer EV 3X AWD** (`329 mi` range / `27,287 mi` odometer) and **Payload Crypto Watch**.

## 3. RHMAP MBaaS, Infrastructure Nodes & Exo-Worlds
* **RHMAP Core / OpenShift MBaaS (`/api/mbaas_core`):**
  * `POST /mbaas/auth`: Issues HMAC-SHA256 Bearer tokens (`astra_<nonce>.<sig>`, `3600s` TTL) stored in `.json_vault/mbaas_tokens.json`.
  * `POST /mbaas/push` & `POST /mbaas/sync`: Commits mobile push events and SQLite WAL sync records into `.json_vault/` (enforces `Authorization: Bearer` for external clients; trusts `127.0.0.1` loopback).
* **AI, Tunnel & LLM Infrastructure (`/api/infra_nodes`, `/api/cf_restart`):** Tracks **AI-Node** (`PX20-H100 // 10K-HDC`), **CF-Tunnel** (`cloudflared` edge URL with one-tap `CF-TUNNEL: BOOT`), and **LLM-Node** (`STUDIO-GATEWAY`).
* **Horizons Exo-Worlds (`/api/horizons_exo`, `/api/exo_cache`):** 3-world orbital ring (**TRAPPIST-1e**, **KEPLER-442b**, **PROXIMA-CEN-b**) with live `*telemetry*.db` SQLite row counts, raycast tap-to-inspect habitability (`ESI`) cards, and search-to-focus camera locks.

## 4. In-Cockpit `HTOP`, Camera Presets & No-Fail Automation
* **Live `HTOP // MESH + 3 WORLDS` Deck (`/api/htop_mesh`, `/api/world_boost`, `/api/htop_action`):** Displays real-time CPU/RAM bars, per-world compute allocation with **`[+CPU]`** weight boost buttons, and one-tap **`[RST]` / `[KILL]`** process actions.
* **Spatial Navigation:** Right-rail camera presets (**`CAR-CAM`**, **`WHEEL-CAM`**, **`INFRA-CAM`**, **`BODY-CAM`**, **`HORIZON-CAM`**, **`PATROL: OFF/ON`**), bottom layer toggles, and top-bar **`GIT`** seal badge (`/api/git_seal`).
* **No-Fail Tooling & Maintenance:**
  * `scripts/ai_code_placer.py`: AST-verified `inject_get_route()`, `inject_post_route()`, `inject_hud_script()`, `.bak` rollback (`/api/ai_rollback`), and local-only `auto_git_seal()`.
  * `scripts/prune_astra_backups.sh`: Automated 30-minute backup rotation retaining the newest 3 `.db` and `.tar.gz` archives.

---

## Safe Termux Startup & Health-Check Command
```bash
unset LD_PRELOAD && \
cd ~/projects/GIT-BASH && \
pkill -f "mesh_3d.py" 2>/dev/null || true && \
nohup python -u mcp-servers/mesh_3d.py >> logs/mesh_3d.log 2>&1 & \
sleep 2 && \
for ep in vision_physics business_kpi alstra_exec_def crypto_stack car_crypto infra_nodes mbaas_core horizons_exo htop_mesh body_motion_context ledger_stream git_seal; do
  printf "%-20s -> " "$ep"; curl -s "http://localhost:8321/api/$ep" | head -c 85; echo ""
done
```

---

## 5. Unified Flagship Modules (`AP`, `TWIN`, `SWARM`, `WD`, `CMD-AI`)
* **ASTRA Autonomous Sentinel (`/api/sentinel_autopilot` — `AP:<score>%`):** Computes live health scores and directives (`OPTIMAL_PATROL`, `LOAD_BALANCING`, `AUTO_HEAL_ENGAGED`) from CPU load, 60s Watchdog status, Port `8113` Vision, `1814` KEV Shield, and `.json_vault` nodes.
* **3D Tactical Digital Twin (`/api/digital_twin` — `TWIN`):** Links **Greensboro NC (`36.07°N, -79.79°W`)** ground anchor, live **ISS orbital telemetry**, **TRAPPIST-1e** exoplanet relay, **2024 GMC Hummer EV 3X AWD + Base Sepolia (`84532`) Escrow**, and **Port `8113` Live Camera Hologram**.
* **ASTRA-SWARM Multi-Agent Network (`/api/astra_swarm` + `ws://localhost:8322` — `SWARM`):** Coordinates `SENTINEL-01`, `TWIN-02`, `HDC-NODE-03`, and `MBAAS-04` streaming 1 Hz unanimous quorum hashes over RFC-6455 WebSocket `8322`.
* **Self-Healing 60s Watchdog (`/api/watchdog` — `WD: ON`):** Background daemon (`scripts/autostart_astra.sh`) logging auto-recoveries into `.json_vault/watchdog_events.json`.
* **Voice & Natural-Language Co-Pilot (`/api/copilot_exec` — `CMD-AI`):** Supports hands-free `MIC` and text commands (`battle stations`, `stealth`, `focus ISS`, `heal tickets`), local LLM Gateway routing (`11434`/`8080`/`8090`), and custom user-defined macros (`bind <phrase> => <ACTION>`).

---

## 5. Unified Flagship Modules (`AP`, `TWIN`, `SWARM`, `WD`, `CMD-AI`)
* **ASTRA Autonomous Sentinel (`/api/sentinel_autopilot` — `AP:<score>%`):** Computes live health scores and directives (`OPTIMAL_PATROL`, `LOAD_BALANCING`, `AUTO_HEAL_ENGAGED`) from CPU load, 60s Watchdog status, Port `8113` Vision, `1814` KEV Shield, and `.json_vault` nodes.
* **3D Tactical Digital Twin (`/api/digital_twin` — `TWIN`):** Links **Greensboro NC (`36.07°N, -79.79°W`)** ground anchor, live **ISS orbital telemetry**, **TRAPPIST-1e** exoplanet relay, **2024 GMC Hummer EV 3X AWD + Base Sepolia (`84532`) Escrow**, and **Port `8113` Live Camera Hologram**.
* **ASTRA-SWARM Multi-Agent Network (`/api/astra_swarm` + `ws://localhost:8322` — `SWARM`):** Coordinates `SENTINEL-01`, `TWIN-02`, `HDC-NODE-03`, and `MBAAS-04` streaming 1 Hz unanimous quorum hashes over RFC-6455 WebSocket `8322`.
* **Self-Healing 60s Watchdog (`/api/watchdog` — `WD: ON`):** Background daemon (`scripts/autostart_astra.sh`) logging auto-recoveries into `.json_vault/watchdog_events.json`.
* **Voice & Natural-Language Co-Pilot (`/api/copilot_exec` — `CMD-AI`):** Supports hands-free `MIC` and text commands (`battle stations`, `stealth`, `focus ISS`, `heal tickets`), local LLM Gateway routing (`11434`/`8080`/`8090`), and custom user-defined macros (`bind <phrase> => <ACTION>`).

---

## 5. Unified Flagship Modules (`AP`, `TWIN`, `SWARM`, `WD`, `CMD-AI`)
* **ASTRA Autonomous Sentinel (`/api/sentinel_autopilot` — `AP:<score>%`):** Computes live health scores and directives (`OPTIMAL_PATROL`, `LOAD_BALANCING`, `AUTO_HEAL_ENGAGED`) from CPU load, 60s Watchdog status, Port `8113` Vision, `1814` KEV Shield, and `.json_vault` nodes.
* **3D Tactical Digital Twin (`/api/digital_twin` — `TWIN`):** Links **Greensboro NC (`36.07°N, -79.79°W`)** ground anchor, live **ISS orbital telemetry**, **TRAPPIST-1e** exoplanet relay, **2024 GMC Hummer EV 3X AWD + Base Sepolia (`84532`) Escrow**, and **Port `8113` Live Camera Hologram**.
* **ASTRA-SWARM Multi-Agent Network (`/api/astra_swarm` + `ws://localhost:8322` — `SWARM`):** Coordinates `SENTINEL-01`, `TWIN-02`, `HDC-NODE-03`, and `MBAAS-04` streaming 1 Hz unanimous quorum hashes over RFC-6455 WebSocket `8322`.
* **Self-Healing 60s Watchdog (`/api/watchdog` — `WD: ON`):** Background daemon (`scripts/autostart_astra.sh`) logging auto-recoveries into `.json_vault/watchdog_events.json`.
* **Voice & Natural-Language Co-Pilot (`/api/copilot_exec` — `CMD-AI`):** Supports hands-free `MIC` and text commands (`battle stations`, `stealth`, `focus ISS`, `heal tickets`), local LLM Gateway routing (`11434`/`8080`/`8090`), and custom user-defined macros (`bind <phrase> => <ACTION>`).

---

## 5. Unified Flagship Modules (`AP`, `TWIN`, `SWARM`, `WD`, `CMD-AI`)
* **ASTRA Autonomous Sentinel (`/api/sentinel_autopilot` — `AP:<score>%`):** Computes live health scores and directives (`OPTIMAL_PATROL`, `LOAD_BALANCING`, `AUTO_HEAL_ENGAGED`) from CPU load, 60s Watchdog status, Port `8113` Vision, `1814` KEV Shield, and `.json_vault` nodes.
* **3D Tactical Digital Twin (`/api/digital_twin` — `TWIN`):** Links **Greensboro NC (`36.07°N, -79.79°W`)** ground anchor, live **ISS orbital telemetry**, **TRAPPIST-1e** exoplanet relay, **2024 GMC Hummer EV 3X AWD + Base Sepolia (`84532`) Escrow**, and **Port `8113` Live Camera Hologram**.
* **ASTRA-SWARM Multi-Agent Network (`/api/astra_swarm` + `ws://localhost:8322` — `SWARM`):** Coordinates `SENTINEL-01`, `TWIN-02`, `HDC-NODE-03`, and `MBAAS-04` streaming 1 Hz unanimous quorum hashes over RFC-6455 WebSocket `8322`.
* **Self-Healing 60s Watchdog (`/api/watchdog` — `WD: ON`):** Background daemon (`scripts/autostart_astra.sh`) logging auto-recoveries into `.json_vault/watchdog_events.json`.
* **Voice & Natural-Language Co-Pilot (`/api/copilot_exec` — `CMD-AI`):** Supports hands-free `MIC` and text commands (`battle stations`, `stealth`, `focus ISS`, `heal tickets`), local LLM Gateway routing (`11434`/`8080`/`8090`), and custom user-defined macros (`bind <phrase> => <ACTION>`).

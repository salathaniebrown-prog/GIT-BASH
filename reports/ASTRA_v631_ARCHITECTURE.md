# ASTRA v631 // Tier-IV AI Datacenter & Spatial Platform Architecture
**Anchor:** 36.07°N, 79.79°W (Greensboro, NC) | **Timestamp:** 2026-12-16 13:48 EST | **Tag:** `v631-fiber-rds-inspector`

---

## 1. Active Runtime Services & Endpoints

| Service | Script (`mcp-servers/`) | Port | Endpoints & Purpose |
| :--- | :--- | :--- | :--- |
| **Spatial Cockpit Host** | `host_8321.py` | `:8321` | `GET /` (cockpit UI), `GET /static/*` (JS modules & renders), `GET /reports/*` (`.usda` & docs), `GET /api/*` (JSON telemetry) |
| **ASTRA-177B Engine** | `astra_177b_8330.py` | `:8330` | `GET /health`, `POST /api/v547/run` (Autoencoder/Diffusion/Transformer/Inference), `GET /api/v556/latest_z16`, `GET /api/v629/decode`, `POST /api/v562/save_render`, `GET /api/v563/git_workflow`, `GET /api/v565/git_commit`, `POST /api/v626/exec_bash` |
| **Dual-Port Watchdog** | `watchdog_8330.py` | Daemon | Probes `:8321/` and `:8330/health` every 10s; auto-respawns detached and writes `$PREFIX/tmp/wd_8330_state.json` |

---

## 2. Interactive Cockpit Modules & Inspector Modals (`static/`)

* **`v623_cockpit.js`**: Renders the full-viewport procedural UV fiber/power conduits, 96-particle GPU flow stream (velocity mapped to live code execution `1.8x`–`4.8x`), 4-camera switcher (`HALL` / `AERIAL` / `RACK` / `FIBER`), `LOAD RENDER` gallery picker, `GRID TEST (90s)`, `EXPORT .USDA`, `EXPORT .Z16`, and `GIT COMMIT`.
* **`v625_z16_modal.js` (Top-Left `AUTOENCODER` Card)**: Opens the **Encoder -> Latent `Z` -> Decoder** viewer showing the 16D latent vector `Z`, compression ratio, `MSE`, and Decoder reconstructed 64-byte hex/ASCII output (`ENCODE`, `RE-DECODE`, `SAVE .Z16`).
* **`v630_hw_inspector.js` (Top-Right `16x H100` & Mid-Left `POWER + HONEYCOMB` Cards)**: Opens the **`RACK-01`..`RACK-32`** (`16x NVIDIA H100`, Compute Tray, I/O Tray, `1.6 Tb/s + 1 TB` switch, per-rack BBU) and **`GEN-01`..`GEN-20`** (`3.2 MW` each, `90s` cutover, Solar + Honeycomb evaporative cooling) inspector.
* **`v631_fiber_rds_inspector.js` (Mid-Right `3,000-STRAND FIBER + RDS POD` Card)**: Opens the **`MPOE-01`..`MPOE-04`** (`3,000-strand` trunks + Building Distribution Frame) and **`RDS POD`** (`2,400` nodes, max kW/m², compact honeycomb cooling) inspector.
* **`v626_bash_runner.js` & `v627_bash_presets.js`**: Live `GIT-BASH $` command runner bar with one-tap preset chips (`git status`, `ae vault`, `usda check`, `ports`).

---

## 3. Unreal Engine 5 Digital Twin (`reports/astra_ue5_datacenter_twin.usda` — 74 Prims)

| Prim Group | Count | Coordinates & Engineering Metadata |
| :--- | :--- | :--- |
| **`Astra_TierIV_Datacenter_Twin`** | 1 | Root `Xform` (`metersPerUnit = 1.0`, `upAxis = "Z"`, `24.0 PB`, `1.6 Tb/s`, `3,000` fiber strands) |
| **`RACK_01` .. `RACK_32`** | 32 | North (`y = 3.2`) & South (`y = -3.2`) rows; `16xH100 + Compute/IO Trays + 1.6Tb/1TB + BBU` |
| **`GEN_01` .. `GEN_20`** | 20 | North (`y = -31.5`) & South (`y = -36.5`) generator banks; `90s` cutover (`64.0 MW` total) |
| **`RDS_MicroPod_MaxDensity`** | 1 | Indoor pod at `(-18, 13.5, 1.6)`; `2,400` nodes, max kW/m², compact honeycomb loop |
| **`Honeycomb_Cooling_North/South`** | 2 | Side-wall evaporative cooling walls at `y = +23.0` and `y = -23.0` |
| **`Storage_Pool_24PB` & `Fiber_3000Strand_MPOE4`** | 2 | Redundant `24 PB` storage array (`x = 20`) & overhead `3,000-strand` spine (`z = 3.6`) |
| **`Rooftop_Solar_Canopy`** | 1 | `60m x 44m` rooftop solar array at `z = 6.4` |

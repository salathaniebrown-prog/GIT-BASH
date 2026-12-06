# GIT-BASH // ALSTRA & ASTRA Risk Operations Center — System Architecture

- **Generated:** 2026-12-06 14:39:51 EST
- **Hub Coordinates:** Greensboro, NC (`36.0726°N, -79.7920°W`)
- **Codebase Gate:** `108/108 NO_FAIL_NO_ERROR` (7521 LOC / 170 verified functions)

## 1. Active Network & Mesh Ports
| Service | Bind Address | Port | Role |
| :--- | :--- | :--- | :--- |
| `git_bash_mcp.py` | `127.0.0.1` | `8310` | Local MCP SSE & JSON-RPC Tool Server |
| `mesh_3d.py` | `127.0.0.1` | `8320` | 3D WebGL Earth/Satellite/Code-Transfer HUD & Control API |
| `mesh_3d.py` (Mirror) | `0.0.0.0` | `8321` | Read-Only LAN/Tailscale Telemetry & Proof Relay |
| `carbon-node` | `127.0.0.1` | `8091` | Carbon Core Compute Node |
| `astra-ws-hub` | `127.0.0.1` | `8088` | Astra WebSocket Telemetry Hub |
| `alstra-core` | `127.0.0.1` | `8090` | Alstra AI Core & Bidirectional Webhook |
| `neon-node` | `127.0.0.1` | `8109` | Neon Mesh Node |
| `hydrogen-node` | `127.0.0.1` | `8111` | Hydrogen Spine Node |
| `mavlink-udp` | `127.0.0.1` | `14550` | MAVLink v2 Flying Car Swarm Telemetry UDP |

## 2. 3D WebGL Spatial Layers (`8320` HUD)
- **Earth Sphere:** NASA GIBS `BlueMarble_NextGeneration` textured globe + 10° graticule + Greensboro LOS beam.
- **Zero-Trust Hexagonal Shield:** Dynamic geodesic dome (`R = 1.54`) driven by CISA KEV & RF Guard posture.
- **Polar Aurora Rings:** Live NOAA Planetary `Kp` index geomagnetic storm rings at `65°N / 65°S`.
- **Orbital Satellite Ring:** CelesTrak NORAD GP catalogs (Starlink, GPS, Galileo, GLONASS, BeiDou, Weather) + live ISS.
- **Flying Car Swarm:** 3-UAV VTOL wireframe vehicles hovering above Greensboro with `CAR_POV` cockpit chase cam.
- **3D Self-Correcting Code Mesh:** Diamond ring of Qwen 2.5 7B, Llama 3.1 8B, DeepSeek-R1, and Gemini 2.5 with animated AST-verified code packets.
- **Giant Alstra Cage:** Outer geodesic super-mesh (`R = 6.4`) + BFT Quorum pulsing core ring.

## 3. Registered MCP Tools (31 Active)
| Tool | Purpose |
| :--- | :--- |
| `local_git_status` | Check local git status without remote network calls. |
| `run_local_bash` | Run a local bash command inside the GIT BASH workspace. |
| `mesh_node_health` | Return local Termux mesh node status and active workspace. |
| `self_audit_codebase` | Compile-check, AST-inspect, and verify live daemon PIDs across all mesh Python modules. |
| `auto_fix_code_endings` | Repair truncated trailing blocks, unclosed brackets, and EOF newlines on .py, .json, or .sh files. |
| `set_3d_orbit_camera` | Get or update the 3D WebGL mesh camera yaw, pitch, zoom, and orbit lock state. |
| `run_hyper_solar_pulse` | Execute Bash hyper-solar telemetry script and return verified PV yield + SHA256 pulse. |
| `run_satellite_proof` | Fetch live multi-constellation satellite catalogs + ISS/GOES telemetry and mint an HMAC-SHA256 cryptographic proof. |
| `verify_ed25519_proof` | Verify Ed25519 signature of sat_proof_pulse.json or any signed JSON payload. |
| `ask_tri_model_council` | Query Qwen 2.5 7B, Llama 3.1 8B, and DeepSeek-R1-Distill in parallel with Ed25519 signing and optional Gmail delivery. |
| `set_satellite_flock_camera` | Snap the 3D satellite camera between ISS_NADIR, GREENSBORO_NADIR, or FREE with GSD resolution sync. |
| `run_stack_doctor` | Run full-stack diagnostics across Python modules, crypto ABI backend, NASA GIBS texture, and local ports. |
| `command_ai_drone_swarm` | Command and step the 3-UAV AI autonomous aerial mesh (ORBIT_PATROL, RTL_HOLD, ISS_SYNC) with Ed25519 telemetry. |
| `synthesize_omni_artifact` | Fuse all 7 ecosystem domains (3D Spatial, Orbital, UAV Swarm, Solar, Quad-AI, Crypto, AST Core) into one signed Omni-Artifact. |
| `mint_quorum_proof` | Compute and sign a 4-voter Byzantine Fault-Tolerant quorum attestation across Termux, MCP, Alstra, and UAV nodes. |
| `transmit_fsk_beacon` | Modulate the active Ed25519 quorum proof into a 1250Hz/1850Hz BFSK WAV beacon. |
| `decode_fsk_beacon` | Demodulate an acoustic FSK proof via Goertzel frequency bins from WAV or live Termux microphone. |
| `scan_rf_proximity` | Sweep nearby Wi-Fi APs and kernel ARP LAN neighbors into signed 3D Greensboro RF radar coordinates. |
| `check_rf_anomalies` | Compare live RF radar blips against locked baseline; mints BFT Quorum + Ed25519 alert and optional Gmail notice on unknown devices. |
| `trigger_github_workflow` | Trigger GitHub Actions workflow ('ci' for AST/Mesh gate or 'release' for weekly signed Omni-Artifact release). |
| `export_oscal_compliance_package` | Generate and Ed25519-sign a NIST OSCAL v1.1.2 SSP + POA&M JSON package covering all 546 inherited controls. |
| `archive_and_mail_oscal` | Encrypt the NIST OSCAL 1.1.2 SSP/POA&M bundle with AES-256-GCM into GIT-BASH-VAULT and email a signed receipt. |
| `search_cisa_kev` | Search and inspect CISA's live Known Exploited Vulnerabilities (KEV) catalog by CVE ID, vendor, or product with Ed25519 signing. |
| `check_kev_daily_diff` | Check for newly added CISA KEV advisories since baseline and optionally email a signed alert to Gmail. |
| `generate_sbom_inventory` | Scan Python and Termux packages into a signed CycloneDX 1.5 SBOM JSON cross-referenced against CISA KEV. |
| `run_incident_playbook` | Execute automated ROC containment playbook across unknown RF/LAN entities and CISA KEV matches with BFT Quorum + Ed25519 proof. |
| `get_five_node_matrix` | Compare live CPU %, RSS memory MB, TCP latency ms, and heartbeat state across Carbon, Astra, Alstra, Neon, and Hydrogen. |
| `heal_five_node_cluster` | Spin up any standby node across Carbon, Astra, Alstra, Neon, and Hydrogen so the 5-node mesh is 5/5 online. |
| `build_architecture_blueprint` | Auto-generate ARCHITECTURE.md documenting all live ports, 3D WebGL layers, MCP tools, and verified modules. |
| `speak_briefing` | Read the live 5-node cluster, CISA KEV, and orbital telemetry briefing aloud via Android TTS. |
| `toggle_readonly_tunnel` | Start, stop, or inspect the read-only Cloudflare tunnel exposing port 8321 safely. |

## 4. Verified Python Modules (108 Modules)
| Module | Lines | Functions | Classes | SHA-256 (12) |
| :--- | :--- | :--- | :--- | :--- |
| `acoustic_demod.py` | 85 | 2 | 0 | `71039ae3ac0f` |
| `acoustic_mic_rx.py` | 26 | 1 | 0 | `ac19cc3aa250` |
| `acoustic_modem.py` | 65 | 2 | 0 | `f59c28629ec7` |
| `alstra_astra_roc.py` | 116 | 2 | 0 | `ef1a7276f133` |
| `alstra_webhook.py` | 34 | 1 | 0 | `812182b7005b` |
| `arch_blueprint_gen.py` | 71 | 1 | 0 | `2eebec872e2c` |
| `astra_msp_engine.py` | 173 | 11 | 0 | `8822cf1d3711` |
| `astra_rmm_agent.py` | 25 | 1 | 0 | `850b3239da66` |
| `code_transfer_mesh.py` | 101 | 2 | 0 | `db5511149a14` |
| `coding_core.py` | 78 | 2 | 0 | `57701cccbc3f` |
| `context_ledger.py` | 74 | 3 | 0 | `cff81c80f9e6` |
| `crypto_compat.py` | 96 | 10 | 4 | `efc932774c1b` |
| `cw_msp_bridge.py` | 50 | 3 | 0 | `6c02275bf676` |
| `drone_flock_swarm.py` | 60 | 1 | 0 | `18183c04456f` |
| `ed25519_signer.py` | 40 | 3 | 0 | `353cb601bf66` |
| `force_fast_bind.py` | 19 | 0 | 0 | `caeb8691e880` |
| `gh_actions_status.py` | 41 | 2 | 0 | `d4df894ed8d5` |
| `gh_workflow_dispatch.py` | 43 | 2 | 0 | `5f6de0e7c97f` |
| `git_bash_mcp.py` | 309 | 35 | 1 | `7685c3e01b2a` |
| `gpu_trainer_suite.py` | 59 | 2 | 0 | `7d640d132787` |
| `ground_station_pass.py` | 99 | 4 | 0 | `8ed3f14d2731` |
| `harden_servers.py` | 56 | 0 | 0 | `77b4bc2bbbdc` |
| `incident_playbook.py` | 71 | 1 | 0 | `a43c8ed99584` |
| `json_watchdog.py` | 75 | 2 | 0 | `18508c41fce0` |
| `kev_daily_diff.py` | 73 | 1 | 0 | `7c06eb5ed18e` |
| `kev_inspector.py` | 74 | 2 | 0 | `15b068c1497a` |
| `llm_router.py` | 108 | 5 | 0 | `beb8d3f862b9` |
| `log_rotator.py` | 53 | 3 | 0 | `5861018a29ae` |
| `mavlink_sim_pulse.py` | 44 | 1 | 0 | `fdcea5d93013` |
| `mcp_manifest_gen.py` | 34 | 1 | 0 | `f6079680de77` |
| `mediapipe_edge_ml.py` | 193 | 7 | 1 | `92301f4ae34e` |
| `mesh_3d.py` | 832 | 11 | 4 | `b991f89c7533` |
| `mesh_hub.py` | 190 | 5 | 1 | `50f4aafc483f` |
| `mesh_quorum.py` | 68 | 2 | 0 | `88dff7d1f58f` |
| `morning_report.py` | 76 | 3 | 0 | `f4cf0ce40f37` |
| `nasa_gibs_earth.py` | 39 | 1 | 0 | `df70bc0c289b` |
| `node_health_matrix.py` | 87 | 3 | 0 | `6cb1692c00a5` |
| `omni_artifact_forge.py` | 93 | 1 | 0 | `b833271ca11e` |
| `orbit_persist.py` | 30 | 2 | 0 | `a979f83934f4` |
| `oscal_exporter.py` | 93 | 1 | 0 | `f95c5739ff4c` |
| `oscal_vault_mailer.py` | 67 | 1 | 0 | `6470c1d7e081` |
| `patch_3d_code_transfer_hud.py` | 113 | 0 | 0 | `4173924d73f6` |
| `patch_alstra_hud.py` | 47 | 0 | 0 | `8b932788a0e7` |
| `patch_alstra_webhook_hud.py` | 67 | 0 | 0 | `34741736913e` |
| `patch_aurora_and_rf_hud.py` | 74 | 0 | 0 | `4a4cd00410ea` |
| `patch_autofix_and_arch.py` | 81 | 0 | 0 | `b02d8f00a9bb` |
| `patch_cam_bookmarks.py` | 31 | 0 | 0 | `9a6ca84688ce` |
| `patch_car_pov_and_mav.py` | 62 | 0 | 0 | `95e4c618b4d3` |
| `patch_ci_tests.py` | 11 | 0 | 0 | `dae3a46749bd` |
| `patch_demod_and_quorum_ring.py` | 70 | 0 | 0 | `f05fe03aba7c` |
| `patch_doctor_route.py` | 17 | 0 | 0 | `5c330f13f4e5` |
| `patch_earth_tex_server.py` | 21 | 0 | 0 | `8760ffd30357` |
| `patch_full_abi_shim.py` | 43 | 0 | 0 | `53b3499d89b3` |
| `patch_gh_dispatch_wires.py` | 32 | 0 | 0 | `e0851137bf02` |
| `patch_hashes_shim.py` | 15 | 0 | 0 | `b7c306957b57` |
| `patch_health_matrix_wires.py` | 72 | 0 | 0 | `74982572745c` |
| `patch_hud_drones_aos.py` | 72 | 0 | 0 | `c0c2f3c0c8a5` |
| `patch_hud_earth.py` | 51 | 0 | 0 | `9a0d60b59149` |
| `patch_hud_earth_tex.py` | 65 | 0 | 0 | `576579d54aca` |
| `patch_hud_sat_ring.py` | 38 | 0 | 0 | `2642e93a297a` |
| `patch_hud_sat_view.py` | 80 | 0 | 0 | `0f6a39b6b37b` |
| `patch_instant_bind.py` | 27 | 0 | 0 | `78ce81010e03` |
| `patch_kev_hud_and_diff.py` | 73 | 0 | 0 | `383fd452924a` |
| `patch_kev_search_wires.py` | 36 | 0 | 0 | `f1cfb1671b45` |
| `patch_los_beam.py` | 26 | 0 | 0 | `e7ccdaf9a8e0` |
| `patch_matrix_wires.py` | 82 | 0 | 0 | `2ecc6a07712a` |
| `patch_mcp_8310_bind.py` | 31 | 0 | 0 | `5bb0027762f9` |
| `patch_mcp_abi_shim.py` | 32 | 0 | 0 | `6e4200031f95` |
| `patch_mcp_doctor_drones.py` | 22 | 0 | 0 | `e35d5158053d` |
| `patch_mcp_flock_tool.py` | 16 | 0 | 0 | `97af67ab95dc` |
| `patch_mcp_verify.py` | 22 | 0 | 0 | `a55636f5a861` |
| `patch_mesh3d_flock.py` | 29 | 0 | 0 | `27e46a952f2b` |
| `patch_mic_and_mcp_airgap.py` | 51 | 0 | 0 | `9603787efbc7` |
| `patch_morning_autopilot.py` | 36 | 0 | 0 | `d8d60c2e6cb3` |
| `patch_noaa_kp.py` | 29 | 0 | 0 | `906fb55be566` |
| `patch_o1_ledger.py` | 28 | 0 | 0 | `ebef74aa7069` |
| `patch_omni_wire.py` | 31 | 0 | 0 | `b559f6a99ccc` |
| `patch_oscal_vault_wires.py` | 60 | 0 | 0 | `b4f12191fce3` |
| `patch_oscal_wires.py` | 70 | 0 | 0 | `281682f9f9b0` |
| `patch_playbook_and_layers.py` | 77 | 0 | 0 | `50c83dbdf9f5` |
| `patch_quorum_and_modem.py` | 70 | 0 | 0 | `43973c2cefbb` |
| `patch_rf_guard_and_mcp.py` | 52 | 0 | 0 | `d403a91117f9` |
| `patch_rf_lock_hud.py` | 58 | 0 | 0 | `3010348e10cb` |
| `patch_roc_and_ci_hud.py` | 78 | 0 | 0 | `0e56ca1a4866` |
| `patch_sat_ed25519.py` | 20 | 0 | 0 | `ff193de3404d` |
| `patch_sbom_and_unified_panel.py` | 81 | 0 | 0 | `c40ecad68148` |
| `patch_suite_dispatch.py` | 27 | 0 | 0 | `45de828ed8f2` |
| `patch_timeline_and_heal_hud.py` | 86 | 0 | 0 | `cc942ef0dbd4` |
| `patch_top_hud_badges.py` | 47 | 0 | 0 | `86ce486686ee` |
| `patch_tts_and_tunnel_hud.py` | 80 | 0 | 0 | `e1f2ae0b9c1b` |
| `patch_wildcard_crypto_shim.py` | 44 | 0 | 0 | `b92f16a98c5d` |
| `patch_zt_hex_shield.py` | 53 | 0 | 0 | `eb519d394bc0` |
| `publish_omni_release.py` | 45 | 2 | 0 | `c9e0f57d59c9` |
| `register_5_nodes.py` | 21 | 0 | 0 | `02f7e15bb62b` |
| `rf_anomaly_guard.py` | 56 | 2 | 0 | `4ad32a168eeb` |
| `rf_proximity_radar.py` | 68 | 2 | 0 | `11ddb5c8b0ef` |
| `satellite_flock_cam.py` | 68 | 1 | 0 | `846ed1271b76` |
| `sbom_generator.py` | 91 | 2 | 0 | `f7c81c8d389d` |
| `stack_doctor.py` | 56 | 2 | 0 | `30ed7349658b` |
| `telemetry_spine.py` | 130 | 5 | 0 | `9a2e32c4fd1c` |
| `timeline_and_healer.py` | 88 | 3 | 0 | `890d126a2fd2` |
| `tunnel_relay.py` | 70 | 1 | 0 | `de9c338764e5` |
| `vacuum_restore.py` | 59 | 0 | 0 | `b3cc299cd646` |
| `vault_backup_sync.py` | 91 | 6 | 0 | `18dff2eca68e` |
| `voice_briefing.py` | 42 | 1 | 0 | `833301e82f96` |
| `wire_hyper_solar.py` | 28 | 0 | 0 | `b085877cd023` |
| `wire_llm_router.py` | 20 | 0 | 0 | `20d3b5377a5a` |
| `wire_sat_proof.py` | 32 | 0 | 0 | `50da700b6f49` |

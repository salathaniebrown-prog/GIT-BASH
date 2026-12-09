Continue my local Termux spatial cockpit project in ~/projects/GIT-BASH at v=213:
- Architecture: mesh_3d.py on http://localhost:8321 (logs to $TMPDIR/mesh_3d.log), git_bash_mcp.py on :8310, elite_guardian.py, api_sync_bridge.py (~/wake_astra.sh), aegis_sleep_guard.py, and astra_vault_daemon.sh.
- Active Backend & Frontend Stack (v=135 -> v=213):
  * mcp-servers/api_router_v160.py: /api/cockpit_bundle, /api/battery (cached termux-battery-status + sysfs), POST /api/export_report & /api/export_usda (writes to reports/), /api/save, /api/get, /api/jsonrpc, and /static/v*.
  * JSON-RPC 2.0 (:8310/rpc): ros2.introspect, ros2.publish_twist, workspace.colcon_build, vault.append, rpc.list_tools, rpc.register_tool.
  * Spatial WebGL & HUD Modules (v171-v213 in mcp-servers/hud_3d.html):
    - v171-v188: master cockpit, trajectory, voice, pointcloud, macro sequencer, hypermesh shader, callouts, bloom, ASTRA_SCENE_HOOKS, GPU FPS tuner, zlock, 5-node cluster ring.
    - v189-v195: Huber-Mahalanobis anomaly beacon, SHA-256 vault HUD ticker + PULSE BEACON, /api/cockpit_bundle poller, 5-node latency arcs, ROS2/COLCON RPC buttons, 3D node click inspector, JSON-RPC drawer.
    - v196-v200: node camera fly-to + RESET CAM, EXPORT AUDIT (.md), RL reward ribbon + sparkline, EXPORT USDA (.usda), AEGIS heartbeat + mobile CTRL +/- fold toggle, CCSDS 10G packet-flow + voice hooks, v200 DIAG milestone console.
    - v201-v213: 4s fetch AbortController guard, 3D grid tap waypoint queue (window.ASTRA_WP_QUEUE), autonomous waypoint runner (ros2.publish_twist), anomaly auto-e-stop + SAVE/LOAD WP, 3D waypoint sequence pylons, mission DIST/ETA + LOOP: ON/OFF, ASTRA-PRIME header + #th-git lock, mobile TELEOP D-pad + SEAL MISSION, 3D velocity arrow + 10Hz hold-to-drive + ZEN mode, 5Hz blackbox REC/REPLAY/SAVE LOG, 3D breadcrumb trail + BAT:%/C pill.
  * Local Gate: scripts/smoke_v203.sh wired into .git/hooks/pre-commit (--max-time 3).
- Rules: Keep code blocks short and mobile-clipboard-safe, use Array.of() instead of square brackets, use chr(60) when injecting HTML script tags via Python, use localhost instead of 127.0.0.1, use $TMPDIR instead of /tmp, and keep all Git commits strictly local.
- Ready for v=214!

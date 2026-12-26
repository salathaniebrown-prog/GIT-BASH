module.exports = { apps: [
  {
    "name": "mesh-30d-bus",
    "script": "/data/data/com.termux/files/home/live-command-center/mesh_telemetry_sync.py",
    "interpreter": "python3",
    "cwd": "/data/data/com.termux/files/home/live-command-center",
    "max_memory_restart": "95M",
    "autorestart": true,
    "min_uptime": "10s",
    "max_restarts": 8,
    "restart_delay": 3000,
    "env": {
      "MALLOC_ARENA_MAX": "1",
      "PYTHONDONTWRITEBYTECODE": "1",
      "PYTHONMALLOC": "malloc"
    }
  },
  {
    "name": "trinity-core",
    "script": "/data/data/com.termux/files/home/live-command-center/trinity_core.py",
    "interpreter": "python3",
    "cwd": "/data/data/com.termux/files/home/live-command-center",
    "max_memory_restart": "95M",
    "autorestart": true,
    "min_uptime": "10s",
    "max_restarts": 8,
    "restart_delay": 3000,
    "env": {
      "MALLOC_ARENA_MAX": "1",
      "PYTHONDONTWRITEBYTECODE": "1",
      "PYTHONMALLOC": "malloc"
    }
  },
  {
    "name": "hud-host-8098",
    "script": "/data/data/com.termux/files/home/live-command-center/hud_static_host.py",
    "interpreter": "python3",
    "cwd": "/data/data/com.termux/files/home/live-command-center",
    "max_memory_restart": "95M",
    "autorestart": true,
    "min_uptime": "10s",
    "max_restarts": 8,
    "restart_delay": 3000,
    "env": {
      "MALLOC_ARENA_MAX": "1",
      "PYTHONDONTWRITEBYTECODE": "1",
      "PYTHONMALLOC": "malloc"
    }
  },
  {
    "name": "salathanie-pulsar-10k",
    "script": "/data/data/com.termux/files/home/live-command-center/project_pulsar.js",
    "interpreter": "node",
    "cwd": "/data/data/com.termux/files/home",
    "max_memory_restart": "95M",
    "autorestart": true,
    "min_uptime": "10s",
    "max_restarts": 8,
    "restart_delay": 3000,
    "env": {
      "MALLOC_ARENA_MAX": "1",
      "PYTHONDONTWRITEBYTECODE": "1",
      "PYTHONMALLOC": "malloc"
    },
    "node_args": "--max-old-space-size=96"
  },
  {
    "name": "salathanie-wal-8182",
    "script": "/data/data/com.termux/files/home/live-command-center/astra_svc_8182.py",
    "interpreter": "python3",
    "cwd": "/data/data/com.termux/files/home",
    "max_memory_restart": "95M",
    "autorestart": true,
    "min_uptime": "10s",
    "max_restarts": 8,
    "restart_delay": 3000,
    "env": {
      "MALLOC_ARENA_MAX": "1",
      "PYTHONDONTWRITEBYTECODE": "1",
      "PYTHONMALLOC": "malloc"
    }
  },
  {
    "name": "salathanie-causal-shadow",
    "script": "/data/data/com.termux/files/home/live-command-center/causal_shadow.py",
    "interpreter": "python3",
    "cwd": "/data/data/com.termux/files/home",
    "max_memory_restart": "95M",
    "autorestart": true,
    "min_uptime": "10s",
    "max_restarts": 8,
    "restart_delay": 3000,
    "env": {
      "MALLOC_ARENA_MAX": "1",
      "PYTHONDONTWRITEBYTECODE": "1",
      "PYTHONMALLOC": "malloc"
    }
  },
  {
    "name": "salathanie-gw-8090",
    "script": "/data/data/com.termux/files/home/alstra_unified_8090_gateway.py",
    "interpreter": "python3",
    "cwd": "/data/data/com.termux/files/home",
    "max_memory_restart": "95M",
    "autorestart": true,
    "min_uptime": "10s",
    "max_restarts": 8,
    "restart_delay": 3000,
    "env": {
      "MALLOC_ARENA_MAX": "1",
      "PYTHONDONTWRITEBYTECODE": "1",
      "PYTHONMALLOC": "malloc"
    }
  }
] };

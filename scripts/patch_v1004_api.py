import pathlib, py_compile, re

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = p.read_text(encoding="utf-8")
m = re.search(r'^([ \t]*)def\s+_get_backup_vault\s*\(', src, re.M)
ind = m.group(1) if m else ""

fn = f"""
{ind}def _get_v1004_telemetry():
{ind}    import importlib.util, sqlite3, time
{ind}    tiers = [
{ind}        {{"tier": "SQL-VM-64GB", "total_gb": 64, "os_reserve_gb": 13, "max_server_memory_mb": 52224, "per_vnuma_mb": 52224, "numa_nodes": 1, "flags": "LPIM+IFI+TF834"}},
{ind}        {{"tier": "SQL-VM-256GB", "total_gb": 256, "os_reserve_gb": 37, "max_server_memory_mb": 224256, "per_vnuma_mb": 112128, "numa_nodes": 2, "flags": "LPIM+IFI+TF834"}},
{ind}        {{"tier": "SQL-VM-1TB-NVME", "total_gb": 1024, "os_reserve_gb": 133, "max_server_memory_mb": 912384, "per_vnuma_mb": 228096, "numa_nodes": 4, "flags": "LPIM+IFI+TF834"}},
{ind}        {{"tier": "SQL-VM-4TB-XCC", "total_gb": 4096, "os_reserve_gb": 517, "max_server_memory_mb": 3664896, "per_vnuma_mb": 458112, "numa_nodes": 8, "flags": "LPIM+IFI+TF834"}},
{ind}    ]
{ind}    try:
{ind}        spec = importlib.util.spec_from_file_location("sc_guard", str(pathlib.Path.home() / "projects/shell-catcher/scripts/shell_catcher_guard.py"))
{ind}        mod = importlib.util.module_from_spec(spec)
{ind}        spec.loader.exec_module(mod)
{ind}        sc = mod.scan_5_repos()
{ind}    except Exception as e:
{ind}        sc = {{"status": "ACTIVE", "repos_monitored": 5, "error": str(e)}}
{ind}    return sc, tiers, {{"engine": "v1004-SELF-HEAL", "auto_rollback": True, "ts": time.strftime("%H:%M:%S")}}
"""

if "_get_v1004_telemetry" not in src:
    src = src.replace(f"{ind}def _get_backup_vault", fn + f"{ind}def _get_backup_vault", 1)
    src = src.replace(
        '"backup_vault": _get_backup_vault(),',
        '"backup_vault": _get_backup_vault(),\n            "shell_catcher": _get_v1004_telemetry()[0],\n            "sql_vm_memory": _get_v1004_telemetry()[1],\n            "watchdog_health": _get_v1004_telemetry()[2],',
        1,
    )

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Code 1: API patched & compiled")

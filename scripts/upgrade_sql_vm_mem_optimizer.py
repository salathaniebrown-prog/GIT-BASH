import pathlib

HOME = pathlib.Path.home()
mesh_path = HOME / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = mesh_path.read_text(encoding="utf-8")

sql_mem_fn = '''
def _get_sql_vm_memory_profiles():
    # Calculates SQL Server Max Server Memory (MB), OS/Hypervisor reserve, and vNUMA node split
    tiers = [
        {"tier": "SQL-VM-64GB", "total_gb": 64, "numa_nodes": 1, "lpim": True, "ifi": True},
        {"tier": "SQL-VM-256GB", "total_gb": 256, "numa_nodes": 2, "lpim": True, "ifi": True},
        {"tier": "SQL-VM-1TB-NVME", "total_gb": 1024, "numa_nodes": 4, "lpim": True, "ifi": True},
        {"tier": "SQL-VM-4TB-XCC", "total_gb": 4096, "numa_nodes": 8, "lpim": True, "ifi": True},
    ]
    out = []
    for t in tiers:
        tot_mb = t["total_gb"] * 1024
        # Standard SQL Server reserve: 4GB base + 1GB per 4GB up to 16GB + 1GB per 8GB above 16GB
        if t["total_gb"] <= 16:
            reserve_gb = 4 + max(0, (t["total_gb"] - 4) // 4)
        else:
            reserve_gb = 7 + ((t["total_gb"] - 16) // 8)
        max_sql_mb = (t["total_gb"] - reserve_gb) * 1024
        per_numa_mb = max_sql_mb // t["numa_nodes"]
        out.append({
            "tier": t["tier"],
            "total_gb": t["total_gb"],
            "os_reserve_gb": reserve_gb,
            "max_server_memory_mb": max_sql_mb,
            "per_vnuma_mb": per_numa_mb,
            "numa_nodes": t["numa_nodes"],
            "flags": "LPIM+IFI+TF834",
            "tsql": f"EXEC sp_configure 'max server memory (MB)', {max_sql_mb}; RECONFIGURE;",
        })
    return out
'''

if "_get_sql_vm_memory_profiles" not in src:
    src = src.replace("def _get_shell_catcher_audit():", sql_mem_fn + "\ndef _get_shell_catcher_audit():", 1)
    src = src.replace(
        '"shell_catcher": _get_shell_catcher_audit(),',
        '"shell_catcher": _get_shell_catcher_audit(),\n            "sql_vm_memory": _get_sql_vm_memory_profiles(),',
        1,
    )

sql_html = '''<div class="box"><b style="color:#38bdf8">SQL SERVER VM MEMORY &amp; vNUMA ALLOCATION OPTIMIZER</b>
<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:11px">
<thead><tr style="color:#7dd3fc;border-bottom:1px solid #1e3a5f;text-align:left"><th>VM TIER</th><th>RAM</th><th>OS RSV</th><th>MAX SQL (MB)</th><th>PER vNUMA</th><th>FLAGS</th></tr></thead>
<tbody id="sqlMemTbl"><tr><td colspan="6">Calculating SQL VM profiles...</td></tr></tbody></table></div>'''

sql_js = '''
const sqlTbl = document.getElementById('sqlMemTbl');
if (sqlTbl && Array.isArray(d.sql_vm_memory)) {
  sqlTbl.innerHTML = d.sql_vm_memory.map(s =>
    `<tr style="border-bottom:1px solid #172554"><td><b>${s.tier}</b></td><td>${s.total_gb} GB</td><td>${s.os_reserve_gb} GB</td><td style="color:#4ade80"><b>${s.max_server_memory_mb}</b></td><td>${s.per_vnuma_mb} MB (${s.numa_nodes}N)</td><td><code>${s.flags}</code></td></tr>`
  ).join('');
}
'''

if 'id="sqlMemTbl"' not in src:
    src = src.replace('<div class="box"><b style="color:#f43f5e">SHELL CATCHER', sql_html + '\n<div class="box"><b style="color:#f43f5e">SHELL CATCHER', 1)
    src = src.replace("const sc = d.shell_catcher || {};", sql_js + "\nconst sc = d.shell_catcher || {};", 1)

mesh_path.write_text(src, encoding="utf-8")
print("[✓] Added SQL Server VM Memory & vNUMA Optimizer to :8435")

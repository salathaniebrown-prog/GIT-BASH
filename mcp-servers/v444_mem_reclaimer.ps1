# ASTRA v444 // Windows PowerShell Memory Compression & AI Idle-RAM Reclaimer
param(
    [int]$ThresholdPct = 72,
    [int]$IntervalSec = 10
)

# Auto-elevate to Administrator if needed for Enable-MMAgent
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -ThresholdPct $ThresholdPct -IntervalSec $IntervalSec" -Verb RunAs
    exit
}

Add-Type @"
using System;
using System.Runtime.InteropServices;
public class AstraMemTrim {
    [DllImport("psapi.dll")]
    public static extern bool EmptyWorkingSet(IntPtr hwProc);
}
"@

Write-Host "[ASTRA v444] Inspecting Windows Memory Manager (Get-MMAgent)..." -ForegroundColor Cyan
$mm = Get-MMAgent
if (-not $mm.MemoryCompression) {
    Enable-MMAgent -MemoryCompression -ErrorAction SilentlyContinue
    Write-Host "[ASTRA v444] Enabled Windows Memory Compression." -ForegroundColor Green
} else {
    Write-Host "[ASTRA v444] Memory Compression already ACTIVE." -ForegroundColor Green
}
Get-MMAgent | Format-List MemoryCompression, PageCombining, ApplicationPreLaunch, MaxOperationAPIFiles

$protected = @("System", "Idle", "Registry", "smss", "csrss", "wininit", "services", "lsass", "svchost", "dwm", "explorer", "powershell", "pwsh", "python", "python3")

while ($true) {
    $os = Get-CimInstance Win32_OperatingSystem
    $totalMB = [math]::Round($os.TotalVisibleMemorySize / 1024, 1)
    $freeMB  = [math]::Round($os.FreePhysicalMemory / 1024, 1)
    $usedPct = [math]::Round((($totalMB - $freeMB) / $totalMB) * 100, 1)

    $compProc = Get-Process -Name "Memory Compression" -ErrorAction SilentlyContinue
    $compMB = if ($compProc) { [math]::Round($compProc.WorkingSet64 / 1MB, 1) } else { 0 }

    Write-Host ("[{0}] RAM Used: {1}% ({2} MB Free / {3} MB Total) | Compressed Store: {4} MB" -f (Get-Date -Format "HH:mm:ss"), $usedPct, $freeMB, $totalMB, $compMB) -ForegroundColor Yellow

    if ($usedPct -ge $ThresholdPct) {
        $trimmed = 0
        Get-Process | Where-Object { $_.WorkingSet64 -gt 35MB -and ($protected -notcontains $_.ProcessName) } | ForEach-Object {
            try {
                if ([AstraMemTrim]::EmptyWorkingSet($_.Handle)) { $trimmed++ }
            } catch {}
        }
        [System.GC]::Collect()
        Write-Host ("[AI-RECLAIM] Threshold {0}% exceeded -> Trimmed {1} idle process working sets." -f $ThresholdPct, $trimmed) -ForegroundColor Green
    }
    Start-Sleep -Seconds $IntervalSec
}

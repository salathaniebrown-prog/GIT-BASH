param(
    [string[]]$StorageDirs = @("D:\HyperV\VirtualHardDisks", "E:\TriadCryptoVMs", "F:\EagleEyesFlyDC\VHDX"),
    [switch]$AutoStopRunningVMs
)
$ErrorActionPreference = "Stop"
$TotalSavedMB = 0

foreach ($Dir in $StorageDirs) {
    if (-not (Test-Path $Dir)) { continue }
    $Disks = Get-ChildItem -Path $Dir -Filter "*.vhdx" -Recurse
    foreach ($Vhd in $Disks) {
        try {
            $BeforeMB = [math]::Round($Vhd.Length / 1MB, 2)
            $AttachedVM = Get-VM | Where-Object {
                ($_.HardDrives | Where-Object { $_.Path -eq $Vhd.FullName })
            }
            $WasRunning = $false
            if ($AttachedVM -and $AttachedVM.State -eq "Running") {
                if (-not $AutoStopRunningVMs) {
                    Write-Warning "[SKIP] $($Vhd.Name) attached to running VM $($AttachedVM.Name)"
                    continue
                }
                Stop-VM -Name $AttachedVM.Name -Force
                $WasRunning = $true
            }
            Mount-VHD -Path $Vhd.FullName -ReadOnly
            Dismount-VHD -Path $Vhd.FullName
            Optimize-VHD -Path $Vhd.FullName -Mode Full
            if ($WasRunning -and $AttachedVM) { Start-VM -Name $AttachedVM.Name }

            $AfterMB = [math]::Round((Get-Item $Vhd.FullName).Length / 1MB, 2)
            $Saved = [math]::Round(($BeforeMB - $AfterMB), 2)
            $TotalSavedMB += $Saved
            Write-Output "[✓] Compacted $($Vhd.Name): $BeforeMB MB -> $AfterMB MB (Saved $Saved MB)"
        } catch {
            Write-Error "[!] Safe Error Guard on $($Vhd.Name): $_"
        }
    }
}
Write-Output "[✓] BATCH VHDX COMPACTION COMPLETE // TOTAL RECLAIMED: $TotalSavedMB MB"

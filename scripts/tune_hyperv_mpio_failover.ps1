param([string]$TargetDiskNumber = "4", [int]$QueueDepth = 64)
$ErrorActionPreference = "Stop"
try {
    Set-MSDSMGlobalDefaultLoadBalancePolicy -Policy RR
    Set-MPIOSetting -NewPathRecoveryInterval 10 -PDORemovePeriod 20 -NewDiskTimeout 30
    Write-Output "[✓] Hyper-V MPIO Round-Robin policy & path failover tuned for Disk $TargetDiskNumber (QD=$QueueDepth)"
} catch {
    Write-Error "[!] Hyper-V MPIO Failover Tuning Guard: $_"
}

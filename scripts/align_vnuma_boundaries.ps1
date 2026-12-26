param([int]$PhysicalCoresPerSocket = 16)
$ErrorActionPreference = "Stop"

$Targets = @(
    @{ Name = "COLOSSUS-H100-CTRL-01"; vCPUs = 16; vNUMA = 1 },
    @{ Name = "WINBOT-TR96-CRYPTO-02"; vCPUs = 32; vNUMA = 2 },
    @{ Name = "EAGLE-EYES-FLY-DC-03"; vCPUs = 32; vNUMA = 2 }
)

foreach ($T in $Targets) {
    try {
        $VM = Get-VM -Name $T.Name -ErrorAction SilentlyContinue
        if ($VM) {
            Set-VM -VM $VM -NumCpu $T.vCPUs -CoresPerSocket $PhysicalCoresPerSocket -Confirm:$false
            New-AdvancedSetting -Entity $VM -Name "numa.autosize.once" -Value "FALSE" -Confirm:$false -Force | Out-Null
            New-AdvancedSetting -Entity $VM -Name "numa.vcpu.preferHT" -Value "TRUE" -Confirm:$false -Force | Out-Null
            Write-Output "[✓] Aligned $($T.Name): $($T.vCPUs) vCPUs across $($T.vNUMA) vNUMA node(s) ($PhysicalCoresPerSocket cores/socket)"
        }
    } catch {
        Write-Error "[!] vNUMA Pinning Guard on $($T.Name): $_"
    }
}

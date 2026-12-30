# Automated Windows Guest Fixer for NVIDIA Error 43 / Error 12 (eGPU.io & VFIO VMs)
# Run in Elevated PowerShell inside Windows 11 Guest VM
$ErrorActionPreference = 'Stop'
Write-Host "[*] Applying NVIDIA Error 43 & Dynamic P-State Registry Fixes..."
$nvClass = "HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}"
Get-ChildItem $nvClass -ErrorAction SilentlyContinue | ForEach-Object {
    $desc = (Get-ItemProperty $_.PSPath -Name "DriverDesc" -ErrorAction SilentlyContinue).DriverDesc
    if ($desc -match "NVIDIA") {
        New-ItemProperty -Path $_.PSPath -Name "DisableDynamicPstate" -Value 1 -PropertyType DWord -Force | Out-Null
        New-ItemProperty -Path $_.PSPath -Name "RMHdcpKeyglobZero" -Value 1 -PropertyType DWord -Force | Out-Null
        New-ItemProperty -Path $_.PSPath -Name "EnableMsHybrid" -Value 1 -PropertyType DWord -Force | Out-Null
        Write-Host "[+] Patched Registry Key: $($_.PSChildName) ($desc)"
    }
}
# Resolve Error 12 / PCIe 64-bit MMIO Allocation & Enable MSI Interrupts
Get-PnpDevice -Class Display | Where-Object { $_.FriendlyName -match "NVIDIA" } | ForEach-Object {
    $msiPath = "HKLM:\SYSTEM\CurrentControlSet\Enum\$($_.InstanceId)\Device Parameters\Interrupt Management\MessageSignaledInterruptProperties"
    New-Item -Path $msiPath -Force | Out-Null
    New-ItemProperty -Path $msiPath -Name "MSISupported" -Value 1 -PropertyType DWord -Force | Out-Null
    Write-Host "[+] Enabled MSI Interrupts for $($_.FriendlyName)"
}
pnputil /scan-devices | Out-Null
Write-Host "[OK] Error 43 / Error 12 Registry & MSI Patch Complete. Reboot Guest VM to finalize."

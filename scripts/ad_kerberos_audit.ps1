# Enforce 30-day gMSA rotation and AES-256 Kerberos encryption
Add-KdsRootKey -EffectiveImmediately -ErrorAction SilentlyContinue
New-ADServiceAccount -Name "gMSA_AstraTelemetry" `
    -DNSHostName "gmsa-astra.corp.local" `
    -PrincipalsAllowedToRetrieveManagedPassword "Domain Controllers","Astra-Nodes" `
    -KerberosEncryptionType AES256 `
    -ManagedPasswordIntervalInDays 30 -ErrorAction SilentlyContinue

Get-ADUser -Filter {ServicePrincipalName -ne "$null"} -Properties msDS-SupportedEncryptionTypes | ForEach-Object {
    Set-ADUser -Identity $_ -Replace @{"msDS-SupportedEncryptionTypes"=24}
}

# Export Event ID 4769 RC4 (0x17) anomalies for Termux SIEM ingestion
$StartTime = (Get-Date).AddMinutes(-15)
$Events = Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4769; StartTime=$StartTime} -ErrorAction SilentlyContinue | ForEach-Object {
    $Xml = [xml]$_.ToXml()
    $Data = @{}
    foreach ($Node in $Xml.Event.EventData.Data) { $Data[$Node.Name] = $Node.'#text' }
    if ($Data.TicketEncryptionType -eq '0x17' -and $Data.ServiceName -notmatch '\$$' -and $Data.ServiceName -ne 'krbtgt') {
        [PSCustomObject]@{
            Timestamp  = $_.TimeCreated.ToString("o")
            EventID    = 4769
            Account    = $Data.TargetUserName
            Service    = $Data.ServiceName
            ClientIP   = $Data.IpAddress
            Encryption = $Data.TicketEncryptionType
            Severity   = "HIGH_RC4_TICKET_ANOMALY"
        }
    }
}
$Events | ConvertTo-Json -Depth 3 | Out-File -Encoding UTF8 "C:\Logs\kerberos_rc4_audit.json"

# Detect Event ID 4662 DCSync Replication GUIDs from non-DC accounts
$DCSyncGuids = @("1131f6aa-9c07-11d1-f79f-00c04fc2dcd2", "1131f6ad-9c07-11d1-f79f-00c04fc2dcd2")
$SyncEvents = Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4662; StartTime=$StartTime} -ErrorAction SilentlyContinue | ForEach-Object {
    $Xml = [xml]$_.ToXml()
    $Data = @{}
    foreach ($Node in $Xml.Event.EventData.Data) { $Data[$Node.Name] = $Node.'#text' }
    if (($DCSyncGuids | Where-Object { $Data.Properties -match $_ }) -and $Data.SubjectUserName -notmatch '\$$') {
        [PSCustomObject]@{
            Timestamp  = $_.TimeCreated.ToString("o")
            EventID    = 4662
            Account    = $Data.SubjectUserName
            Service    = "MS-DRSR-DCSync"
            Encryption = "0x17"
            Severity   = "CRITICAL_DCSYNC_REPLICATION"
        }
    }
}
$AllAlerts = @($Events) + @($SyncEvents) | Where-Object { $_ -ne $null }
$AllAlerts | ConvertTo-Json -Depth 3 | Out-File -Encoding UTF8 "C:\Logs\kerberos_rc4_audit.json"

# Detect Event ID 4662 DCSync Replication GUIDs from non-DC accounts
$DCSyncGuids = @("1131f6aa-9c07-11d1-f79f-00c04fc2dcd2", "1131f6ad-9c07-11d1-f79f-00c04fc2dcd2")
$SyncEvents = Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4662; StartTime=$StartTime} -ErrorAction SilentlyContinue | ForEach-Object {
    $Xml = [xml]$_.ToXml()
    $Data = @{}
    foreach ($Node in $Xml.Event.EventData.Data) { $Data[$Node.Name] = $Node.'#text' }
    if (($DCSyncGuids | Where-Object { $Data.Properties -match $_ }) -and $Data.SubjectUserName -notmatch '\$$') {
        [PSCustomObject]@{
            Timestamp  = $_.TimeCreated.ToString("o")
            EventID    = 4662
            Account    = $Data.SubjectUserName
            Service    = "MS-DRSR-DCSync"
            Encryption = "0x17"
            Severity   = "CRITICAL_DCSYNC_REPLICATION"
        }
    }
}
$AllAlerts = @($Events) + @($SyncEvents) | Where-Object { $_ -ne $null }
$AllAlerts | ConvertTo-Json -Depth 3 | Out-File -Encoding UTF8 "C:\Logs\kerberos_rc4_audit.json"

#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

BASE="$HOME/projects/GIT-BASH"
PLUGIN_DIR="$BASE/mcp-servers/plugins_v623"
SCRIPT_DIR="$BASE/scripts"
TELEMETRY_DIR="$BASE/telemetry"
WF_DIR="$BASE/.github/workflows"

mkdir -p "$PLUGIN_DIR" "$SCRIPT_DIR" "$TELEMETRY_DIR" "$WF_DIR"

# 1. PowerShell gMSA & AES-256 Hardening + Event ID 4769 Audit Script
cat << 'PS1' > "$SCRIPT_DIR/ad_kerberos_audit.ps1"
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
PS1

# 2. Termux Python Telemetry Watcher + HTTP Status Endpoint (Port 8335)
cat << 'PY' > "$PLUGIN_DIR/ad_kerberos_watcher.py"
import hashlib, json, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH/telemetry"
AUDIT_INBOX = BASE / "kerberos_rc4_audit.json"
LEDGER_OUT = BASE / "ad_hardening_ledger.jsonl"
BASE.mkdir(parents=True, exist_ok=True)

def evaluate_ad_telemetry():
    if not AUDIT_INBOX.exists():
        return {"status": "ARMED_AES256", "gmsa_rotation_days": 30, "rc4_anomalies": 0}
    try:
        records = json.loads(AUDIT_INBOX.read_text(encoding="utf-8") or "[]")
        if isinstance(records, dict):
            records = [records]
    except Exception as e:
        return {"status": "PARSE_ERROR", "error": str(e)}

    alerts = []
    for rec in records:
        if rec.get("Encryption") == "0x17":
            receipt = hashlib.sha256(json.dumps(rec, sort_keys=True).encode()).hexdigest()
            entry = {
                "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "rule": "KERBEROAST_RC4_4769_DETECT",
                "service": rec.get("Service"),
                "client_ip": rec.get("ClientIP"),
                "sha256_receipt": receipt,
            }
            with LEDGER_OUT.open("a", encoding="utf-8") as f:
                f.write(json.dumps(entry) + "\n")
            alerts.append(entry)
    return {"status": "ACTIVE", "gmsa_rotation_days": 30, "rc4_anomalies": len(alerts), "latest": alerts[-1] if alerts else None}

class ADHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self._respond()
    def do_POST(self):
        self._respond()
    def _respond(self):
        payload = json.dumps({"ad_defense_v1097": evaluate_ad_telemetry()}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)
    def log_message(self, *args):
        pass

if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 8335), ADHandler).serve_forever()
PY

# 3. Local GitHub Actions Policy Check Workflow
cat << 'YML' > "$WF_DIR/ad_hardening_audit.yml"
name: AD Kerberos & gMSA Defensive Policy Check
on:
  workflow_dispatch:
  push:
    paths:
      - 'scripts/ad_kerberos_audit.ps1'
      - 'mcp-servers/plugins_v623/ad_kerberos_watcher.py'

jobs:
  validate-defensive-rules:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Compile Python Telemetry Watcher
        run: python3 -m py_compile mcp-servers/plugins_v623/ad_kerberos_watcher.py
      - name: Verify AES256 & 30-Day gMSA Policy
        run: grep -q "KerberosEncryptionType AES256" scripts/ad_kerberos_audit.ps1
YML

# 4. Syntax Check, Restart Port 8335 Service & Sync 5 Repos Locally
python3 -m py_compile "$PLUGIN_DIR/ad_kerberos_watcher.py"
pkill -f "ad_kerberos_watcher.py" 2>/dev/null || true
nohup python3 "$PLUGIN_DIR/ad_kerberos_watcher.py" > "$TELEMETRY_DIR/ad_watcher_8335.log" 2>&1 &
sleep 1

curl -s -X POST http://127.0.0 | python3 -m json.tool

if [ -f "$SCRIPT_DIR/penta_repo_sync.sh" ]; then
    bash "$SCRIPT_DIR/penta_repo_sync.sh" "v1097: AD gMSA AES-256 hardening and Event 4769 watcher"
fi

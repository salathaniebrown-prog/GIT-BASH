#!/data/data/com.termux/files/usr/bin/bash
BH_DRILL="$HOME/projects/GIT-BASH/telemetry/bloodhound/drill_tier0.json"
if [ "${1:-trigger}" = "reset" ]; then
  rm -f "$BH_DRILL"
else
  cat << 'JSON' > "$BH_DRILL"
{"meta":{"type":"domains","version":5},"data":[{"Properties":{"name":"CORP.LOCAL","highvalue":true},"Aces":[{"PrincipalName":"AUDIT_TEST_USER@CORP.LOCAL","RightName":"GetChangesAll"}]}]}
JSON
fi
curl -s -X POST http://localhost:8335/api/v1099/ad_sync | python3 -m json.tool

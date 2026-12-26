#!/data/data/com.termux/files/usr/bin/bash
while true; do
  python3 ~/projects/GIT-BASH/mcp-servers/vault_ledger_v147.py >> ~/projects/GIT-BASH/logs/vault_chain.log 2>&1
  sleep 30
done

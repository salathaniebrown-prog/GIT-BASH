#!/data/data/com.termux/files/usr/bin/bash
WFD="$HOME/projects/GIT-BASH/custom_wfs"
bash "$WFD/wf_01_autoheal_sweep.sh"
python3 "$WFD/wf_02_wal_atomic_backup.py"
python3 "$WFD/wf_04_mission_bus_broadcast.py"
python3 "$WFD/wf_05_worlds_5of5_verify.py"
python3 "$WFD/wf_06_msp_sla_ledger.py"
echo 'CHAINED MASTER PIPELINE COMPLETE'

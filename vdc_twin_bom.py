#!/usr/bin/env python3
OWNER = "Salathaniel S A Brown Sr"
ASTRA_TOTAL = 829000000.0

BOM_48U = {
    "U47_U48": "2x 1.6 Tb/s ToR Switches (128 Fleet)",
    "U46": "1U 48-Port OOB Switch (64 Fleet)",
    "U44_U45": "2x MTP/MPO-24 OS2 Patch (128 Fleet)",
    "U41_U43": "10-In LED Bezel + Env Ctrl (64 Fleet)",
    "U25_U40": "2x 8-GPU Compute Trays (1,024 GPUs)",
    "U17_U24": "4x Dual EPYC SEV-SNP Nodes (256 Fleet)",
    "U05_U16": "3x NVMe Flash Shelves (48 PB Total)",
    "U01_U04": "30 kW 5-Min Lithium BBU (64 Banks)",
    "VAULT": "8x Primus X2 FIPS L3 HSM + 6x KS3 Pro"
}

DWDM_3000 = {
    "strands_0001_0064": "32 Pairs | 3.2 Tb/s Active C-Band 400G ZR+",
    "strands_0065_0128": "32 Pairs | 3.2 Tb/s Sub-50ms BFD Standby",
    "strands_0129_0144": "8 Pairs | 200 Gb/s IEEE 1588 PTP + OOB",
    "strands_0145_3000": "1,428 Pairs | 140+ Tb/s Dark Fiber Reserve"
}

POWER_2_1MW = {"racks": 64, "it_mw": 1.54, "total_mw": 2.10, "pue": 1.35, "cooling_tons": 440, "gens_200kw": 20, "ats_sec": 90, "bbu_min": 5}

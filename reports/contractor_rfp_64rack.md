# SOVEREIGN VIRTUAL DATACENTER — CONTRACTOR RFP & BID SCHEDULE (v737)
**Principal / Owner:** Salathaniel S. A. Brown Sr. (`Salathaniebrown@gmail.com`)
**Sites:** DC-ALPHA (Greensboro-West, NC — 32 Racks) & DC-BETA (Piedmont-East, NC — 32 Racks)

## 1. Electrical Engineering & Backup Power Scope (Divisions 26)
- **Utility & Distribution:** Dual 1.5 MVA utility feeds stepped down from 480V 3-phase to 2N (A+B) 415V/240V 60A & 208V 100A overhead busway whips per rack (24.0 kW peak/compute rack; 1.54 MW IT load / 2.10 MW total facility load at PUE 1.35).
- **Ride-Through & Generators:** 64x U01–U04 30 kW 5-minute Lithium BBU shelves + 20x 200 kW diesel generators (10/site) with Automatic Transfer Switches (ATS cutover <= 90 seconds) and perimeter copper Signal Reference Grid (SRG).

## 2. Mechanical, HVAC & Liquid Cooling Scope (Division 23)
- **Thermal Rejection:** 440 Tons total evaporative honeycomb cooling (220 Tons/site; 81,890 BTU/hr per AI rack) with hot/cold aisle containment (ASHRAE TC 9.9 inlet 64°F–80°F) and Direct-to-Chip CDU manifolds (`U01–U04`).
- **Fire Suppression:** VESDA laser air-sampling smoke detection paired with Novec 1230 / FM-200 clean-agent gas suppression across all compute halls and UL Class 3 custody vaults.

## 3. Outside Plant (OSP) & 3,000-Strand DWDM Fiber Scope (Division 27)
- **Dual Diverse Conduits:** 25x 144-strand OS2 single-mode armored cables (3,000 strands) split across Conduit A (Strands 1–1500) and Conduit B (Strands 1501–3000) entering opposite building faces (>= 50 ft separation).
- **Channel Patching:** Strands `0001–0064` (3.2 Tb/s active 400G ZR+ C-Band), `0065–0128` (3.2 Tb/s <50ms BFD failover), `0129–0144` (200 Gb/s IEEE 1588 PTP/OOB), `0145–3000` (140+ Tb/s dark fiber reserve).

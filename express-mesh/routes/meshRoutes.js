const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

const BASE = path.join(__dirname, "../..");

function readJsonSafe(relPath, fallback = {}) {
  try {
    const p = path.join(BASE, relPath);
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : fallback;
  } catch (e) {
    return { error: e.message };
  }
}

router.get("/health", (req, res) => {
  res.json({
    v: "v972-express-modular-mesh",
    status: "ONLINE",
    node: "GREENSBORO-DC-ALPHA",
    datacenters: ["COLOSSUS-H100-DC1", "WINBOT-TR96-DC2", "EAGLE-EYES-FLY-DC3", "PIEDMONT-DC-BETA"],
    ts: new Date().toISOString()
  });
});

router.get("/all", (req, res) => {
  res.json({
    v: "v972-unified-json-mesh",
    triad_fleet: readJsonSafe("config/permanent_hardware_fleet.json"),
    pdu_dcgm_runai: readJsonSafe("config/v961_pdu_dcgm_runai.json"),
    multicloud_finops: readJsonSafe("config/v963_multicloud_finops_pipeline.json"),
    dc_node_parity: readJsonSafe("config/v970_dc_node_parity.json"),
    dcim_northbound: readJsonSafe("config/v971_dcim_northbound_api.json"),
    quad_audit: readJsonSafe("reports/v953_quad_audit.json"),
    xid_quarantine: readJsonSafe("reports/xid_quarantine_ledger.json")
  });
});

router.get("/dc/:id", (req, res) => {
  const fleet = readJsonSafe("config/permanent_hardware_fleet.json", { systems: [] });
  const match = (fleet.systems || []).find(s => s.id.toLowerCase().includes(req.params.id.toLowerCase()));
  res.json(match || { error: "DC_NOT_FOUND", available: (fleet.systems || []).map(s => s.id) });
});

module.exports = router;

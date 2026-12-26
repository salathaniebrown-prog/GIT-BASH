const { Pool } = require("pg");

const pool = new Pool({
  host: "127.0.0.1",
  port: 5432,
  database: "astra_telemetry",
  user: "postgres",
  connectionTimeoutMillis: 1000
});

let pgOnline = false;

async function initPgTelemetry() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS dc_telemetry_ticks (
        id SERIAL PRIMARY KEY,
        dc_name TEXT NOT NULL,
        gpu_util NUMERIC,
        pdu_kw NUMERIC,
        gpu_temp_c NUMERIC DEFAULT 51.4,
        xid_errors INT DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    await pool.query("ALTER TABLE dc_telemetry_ticks ADD COLUMN IF NOT EXISTS gpu_temp_c NUMERIC DEFAULT 51.4");
    await pool.query("ALTER TABLE dc_telemetry_ticks ADD COLUMN IF NOT EXISTS xid_errors INT DEFAULT 0");
    pgOnline = true;
  } catch (_) {
    pgOnline = false;
  }
  return pgOnline;
}

async function recordTick(dcName, gpuUtil, pduKw, gpuTempC, xidErrors) {
  if (!pgOnline) await initPgTelemetry();
  if (!pgOnline) return 0;
  try {
    await pool.query(
      "INSERT INTO dc_telemetry_ticks (dc_name, gpu_util, pdu_kw, gpu_temp_c, xid_errors) VALUES ($1, $2, $3, $4, $5)",
      [dcName, gpuUtil, pduKw, gpuTempC, xidErrors]
    );
    const r = await pool.query("SELECT COUNT(*)::int AS cnt FROM dc_telemetry_ticks");
    return (r.rows.at(0) && r.rows.at(0).cnt) || 1;
  } catch (_) {
    pgOnline = false;
    return 0;
  }
}

module.exports = { initPgTelemetry, recordTick, isPgOnline: () => pgOnline };

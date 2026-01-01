import { pool } from "./db.js";

const EXPECTED_MIGRATION = "002_notes";
export const NONCE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function runCheck(fn) {
  try {
    return await withTimeout(fn(), 4000);
  } catch (error) {
    return { ok: false, detail: error.message === "timeout" ? "timed out" : "check failed" };
  }
}

export async function buildHealth(nonce) {
  const checks = {};

  checks.database = await runCheck(async () => {
    await pool.query("SELECT 1");
    return { ok: true, detail: "select 1 ok" };
  });

  checks.migrations = await runCheck(async () => {
    const result = await pool.query("SELECT 1 FROM schema_migrations WHERE version = $1", [EXPECTED_MIGRATION]);
    return result.rowCount === 1
      ? { ok: true, detail: `${EXPECTED_MIGRATION} applied` }
      : { ok: false, detail: `${EXPECTED_MIGRATION} not applied` };
  });

  checks.cors = process.env.WEB_ORIGIN
    ? { ok: true, detail: "WEB_ORIGIN set" }
    : { ok: false, detail: "WEB_ORIGIN missing" };

  if (nonce !== undefined) {
    checks.nonce = await runCheck(async () => {
      await pool.query(
        "INSERT INTO health_probe (id, nonce) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET nonce = EXCLUDED.nonce, updated_at = now()",
        [nonce],
      );
      const result = await pool.query("SELECT nonce FROM health_probe WHERE id = 1");
      return result.rows[0]?.nonce === nonce
        ? { ok: true, detail: "nonce round trip ok" }
        : { ok: false, detail: "nonce mismatch" };
    });
  }

  const ok = Object.values(checks).every((check) => check.ok);
  const body = {
    app: "vue-express-api",
    status: ok ? "ok" : "fail",
    checks,
    web_origin: process.env.WEB_ORIGIN ?? null,
  };
  if (nonce !== undefined) body.nonce = nonce;
  return { ok, body };
}

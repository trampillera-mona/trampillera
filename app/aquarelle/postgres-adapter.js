import pg from "pg";

const { Pool } = pg;
const EXPECTED_DATABASE = "aquarelle";
const APPLICATION_NAME = "aquarelle-registry";

function configurationError(message) {
  return new Error(`AQUARELLE persistence is not available: ${message}`);
}

/**
 * Construct a lazy PostgreSQL pool for the dedicated AQUARELLE database.
 * This function never falls back to DATABASE_URL and never runs migrations.
 */
export function createAquarellePool({
  env = process.env,
  PoolClass = Pool
} = {}) {
  if (env.AQUARELLE_PERSISTENCE_ENABLED !== "true") {
    throw configurationError("explicit opt-in is required (AQUARELLE_PERSISTENCE_ENABLED=true)");
  }

  const connectionString = env.AQUARELLE_DATABASE_URL;
  if (typeof connectionString !== "string" || connectionString.trim() === "") {
    throw configurationError("AQUARELLE_DATABASE_URL is required; shared DATABASE_URL fallback is forbidden");
  }

  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw configurationError("AQUARELLE_DATABASE_URL must be a valid PostgreSQL connection URL");
  }

  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    throw configurationError("only PostgreSQL connection URLs are accepted");
  }

  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (databaseName !== EXPECTED_DATABASE) {
    throw configurationError(`database name must be exactly '${EXPECTED_DATABASE}'`);
  }

  if (!parsed.hostname || !parsed.username || !parsed.password) {
    throw configurationError("host and database credentials must be explicitly configured");
  }

  return new PoolClass({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    application_name: APPLICATION_NAME
  });
}

/**
 * Explicit, read-only identity preflight. Call only after pool creation and
 * only when the operator intentionally wants to contact the configured DB.
 */
export async function verifyAquarelleDatabase(pool) {
  if (!pool || typeof pool.query !== "function") {
    throw configurationError("a configured AQUARELLE pool is required");
  }

  const result = await pool.query(`
    SELECT
      current_database() AS database_name,
      EXISTS (
        SELECT 1
        FROM information_schema.schemata
        WHERE schema_name = 'aquarelle'
      ) AS aquarelle_schema_exists
  `);

  const row = result?.rows?.[0];
  if (row?.database_name !== EXPECTED_DATABASE || row?.aquarelle_schema_exists !== true) {
    throw configurationError("database identity/schema preflight failed; refusing persistence operations");
  }

  return Object.freeze({
    database: row.database_name,
    schema: "aquarelle",
    verified: true
  });
}

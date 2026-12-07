import test from "node:test";
import assert from "node:assert/strict";
import {
  createAquarellePool,
  verifyAquarelleDatabase
} from "../aquarelle/postgres-adapter.js";

const enabledEnv = {
  AQUARELLE_PERSISTENCE_ENABLED: "true",
  AQUARELLE_DATABASE_URL: "postgresql://aquarelle_user:secret@db.example.invalid:5432/aquarelle"
};

class FakePool {
  constructor(config) {
    this.config = config;
  }
}

test("adapter requires explicit persistence opt-in", () => {
  assert.throws(
    () => createAquarellePool({ env: { ...enabledEnv, AQUARELLE_PERSISTENCE_ENABLED: "false" }, PoolClass: FakePool }),
    /explicit opt-in/
  );
});

test("adapter never falls back to the shared DATABASE_URL", () => {
  assert.throws(
    () => createAquarellePool({
      env: { AQUARELLE_PERSISTENCE_ENABLED: "true", DATABASE_URL: enabledEnv.AQUARELLE_DATABASE_URL },
      PoolClass: FakePool
    }),
    /AQUARELLE_DATABASE_URL is required/
  );
});

test("adapter rejects non-PostgreSQL URLs and any database except aquarelle", () => {
  assert.throws(
    () => createAquarellePool({ env: { ...enabledEnv, AQUARELLE_DATABASE_URL: "https://db.example.invalid/aquarelle" }, PoolClass: FakePool }),
    /only PostgreSQL/
  );
  assert.throws(
    () => createAquarellePool({ env: { ...enabledEnv, AQUARELLE_DATABASE_URL: "postgresql://u:p@host/trampillera" }, PoolClass: FakePool }),
    /database name must be exactly/
  );
});

test("pool is bounded and uses only the explicit AQUARELLE URL", () => {
  const pool = createAquarellePool({ env: enabledEnv, PoolClass: FakePool });
  assert.equal(pool.config.connectionString, enabledEnv.AQUARELLE_DATABASE_URL);
  assert.equal(pool.config.max, 3);
  assert.equal(pool.config.connectionTimeoutMillis, 5000);
  assert.equal(pool.config.idleTimeoutMillis, 30000);
  assert.equal(pool.config.application_name, "aquarelle-registry");
});

test("identity preflight confirms the dedicated database and schema", async () => {
  const pool = {
    async query() {
      return { rows: [{ database_name: "aquarelle", aquarelle_schema_exists: true }] };
    }
  };
  assert.deepEqual(await verifyAquarelleDatabase(pool), {
    database: "aquarelle",
    schema: "aquarelle",
    verified: true
  });
});

test("identity preflight rejects any unexpected database or missing schema", async () => {
  const wrongDatabase = {
    async query() {
      return { rows: [{ database_name: "trampillera", aquarelle_schema_exists: true }] };
    }
  };
  const missingSchema = {
    async query() {
      return { rows: [{ database_name: "aquarelle", aquarelle_schema_exists: false }] };
    }
  };
  await assert.rejects(() => verifyAquarelleDatabase(wrongDatabase), /identity\/schema preflight failed/);
  await assert.rejects(() => verifyAquarelleDatabase(missingSchema), /identity\/schema preflight failed/);
});

test("identity preflight is explicit and requires a pool", async () => {
  await assert.rejects(() => verifyAquarelleDatabase(null), /configured AQUARELLE pool is required/);
});

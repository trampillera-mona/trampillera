import test from "node:test";
import assert from "node:assert/strict";
import {
  createAquarelleRepository,
  AQUARELLE_REPOSITORY_COLLECTIONS
} from "../aquarelle/repository.js";

function fakePool() {
  const calls = [];
  const client = {
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (sql.startsWith("SELECT")) return { rows: [{ model_id: "m-1" }] };
      return { rows: [{ model_id: "m-1" }] };
    },
    release() { calls.push({ sql: "RELEASE", params: [] }); }
  };
  return {
    calls,
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (sql.startsWith("SELECT")) return { rows: [{ model_id: "m-1" }] };
      return { rows: [{ model_id: "m-1" }] };
    },
    async connect() { return client; }
  };
}

test("repository requires explicit database identity verification", () => {
  const pool = fakePool();
  assert.throws(() => createAquarelleRepository({ pool }), /verifyAquarelleDatabase/);
  assert.doesNotThrow(() => createAquarelleRepository({ pool, databaseVerified: true }));
});

test("all eight registry collections are mapped", () => {
  assert.deepEqual(AQUARELLE_REPOSITORY_COLLECTIONS, [
    "models", "artifacts", "computeOffers", "benchmarks",
    "jobs", "assets", "evidence", "auditEvents"
  ]);
});

test("findById binds the identifier as a parameter", async () => {
  const pool = fakePool();
  const repository = createAquarelleRepository({ pool, databaseVerified: true });
  assert.deepEqual(await repository.findById("models", "x' OR TRUE --"), { model_id: "m-1" });
  assert.deepEqual(pool.calls[0].params, ["x' OR TRUE --"]);
  assert.match(pool.calls[0].sql, /WHERE model_id = \\$1/);
});

test("create uses allowlisted identifiers and parameterized values", async () => {
  const pool = fakePool();
  const repository = createAquarelleRepository({ pool, databaseVerified: true });
  await repository.create("models", { model_id: "m-1", schema_version: "aquarelle.model.v1", record: { title: "A" } });
  assert.match(pool.calls[0].sql, /INSERT INTO aquarelle.model_registry/);
  assert.deepEqual(pool.calls[0].params, ["m-1", "aquarelle.model.v1", { title: "A" }]);
});

test("unknown collections and injected columns are rejected before SQL", async () => {
  const pool = fakePool();
  const repository = createAquarelleRepository({ pool, databaseVerified: true });
  await assert.rejects(repository.findById("models; DROP TABLE aquarelle.model_registry", "x"), /Unknown/);
  await assert.rejects(repository.create("models", { "model_id) VALUES (TRUE); --": "x" }), /Unsupported/);
  assert.equal(pool.calls.length, 0);
});

test("update cannot change the primary key and list validates sorting and limits", async () => {
  const pool = fakePool();
  const repository = createAquarelleRepository({ pool, databaseVerified: true });
  await assert.rejects(repository.update("models", "m-1", { model_id: "m-2" }), /Unsupported/);
  await assert.rejects(repository.list("models", { orderBy: "model_id; DROP TABLE" }), /sort field/);
  await assert.rejects(repository.list("models", { limit: 201 }), /limit/);
  assert.equal(pool.calls.length, 0);
});

test("transaction commits and always releases its client", async () => {
  const pool = fakePool();
  const repository = createAquarelleRepository({ pool, databaseVerified: true });
  const result = await repository.withTransaction(async tx => tx.findById("models", "m-1"));
  assert.deepEqual(result, { model_id: "m-1" });
  assert.deepEqual(pool.calls.map(call => call.sql), ["BEGIN", "SELECT * FROM aquarelle.model_registry WHERE model_id = $1 LIMIT 1", "COMMIT", "RELEASE"]);
});

test("transaction rolls back on failure and preserves the original error", async () => {
  const pool = fakePool();
  const repository = createAquarelleRepository({ pool, databaseVerified: true });
  await assert.rejects(repository.withTransaction(async () => { throw new Error("abort"); }), /abort/);
  assert.deepEqual(pool.calls.map(call => call.sql), ["BEGIN", "ROLLBACK", "RELEASE"]);
});

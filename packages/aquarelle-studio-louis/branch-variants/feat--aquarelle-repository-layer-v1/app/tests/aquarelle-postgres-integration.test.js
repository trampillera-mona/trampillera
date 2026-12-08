import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createAquarellePool,
  verifyAquarelleDatabase
} from "../aquarelle/postgres-adapter.js";

const pool = createAquarellePool();
const migrationUrl = new URL("../migrations/aquarelle/0001_registry_core.sql", import.meta.url);

before(async () => {
  const migration = await readFile(migrationUrl, "utf8");
  await pool.query(migration);
});

after(async () => {
  await pool.end();
});

test("real PostgreSQL identity preflight verifies the isolated database and schema", async () => {
  assert.deepEqual(await verifyAquarelleDatabase(pool), {
    database: "aquarelle",
    schema: "aquarelle",
    verified: true
  });
});

test("migration creates exactly the eight expected registry tables", async () => {
  const result = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'aquarelle' AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `);
  assert.deepEqual(result.rows.map(row => row.table_name), [
    "audit_events",
    "benchmarks",
    "compute_offers",
    "generation_jobs",
    "model_registry",
    "production_assets",
    "registry_evidence",
    "weight_artifacts"
  ]);
});

test("database rejects dispatch and spend authorization", async () => {
  await assert.rejects(
    pool.query(`
      INSERT INTO aquarelle.model_registry
        (model_id, schema_version, record, commercial_use, source_status, production_status, dispatch_allowed)
      VALUES ('ci-dispatch-denied', 'aquarelle.model.v1', '{}'::jsonb, 'unknown', 'discovered', 'pending', TRUE)
    `),
    error => error.code === "23514"
  );

  await assert.rejects(
    pool.query(`
      INSERT INTO aquarelle.generation_jobs
        (idempotency_key, task_type, spend_authorized)
      VALUES ('ci-spend-denied', 'integration-test', TRUE)
    `),
    error => error.code === "23514"
  );
});

test("database rejects Hugging Face artifact sources", async () => {
  await pool.query(`
    INSERT INTO aquarelle.model_registry
      (model_id, schema_version, record, commercial_use, source_status, production_status)
    VALUES ('ci-hf-exclusion-model', 'aquarelle.model.v1', '{}'::jsonb, 'unknown', 'discovered', 'pending')
  `);

  await assert.rejects(
    pool.query(`
      INSERT INTO aquarelle.weight_artifacts
        (artifact_id, model_id, source_url, license_status, artifact_status)
      VALUES ('ci-hf-exclusion-artifact', 'ci-hf-exclusion-model',
        'https://huggingface.co/example/model', 'unknown', 'research_lead')
    `),
    error => error.code === "23514"
  );
});

test("new jobs are planned and cannot mark external dispatch as started", async () => {
  const inserted = await pool.query(`
    INSERT INTO aquarelle.generation_jobs (idempotency_key, task_type)
    VALUES ('ci-default-job-state', 'integration-test')
    RETURNING status, spend_authorized, external_dispatch_started
  `);
  assert.deepEqual(inserted.rows[0], {
    status: "planned",
    spend_authorized: false,
    external_dispatch_started: false
  });

  await assert.rejects(
    pool.query(`
      UPDATE aquarelle.generation_jobs
      SET external_dispatch_started = TRUE
      WHERE idempotency_key = 'ci-default-job-state'
    `),
    error => error.code === "23514"
  );
});

test("production assets cannot bypass verification gates", async () => {
  await assert.rejects(
    pool.query(`
      INSERT INTO aquarelle.production_assets (asset_type, vault_status)
      VALUES ('video', 'verified')
    `),
    error => error.code === "23514"
  );

  const inserted = await pool.query(`
    INSERT INTO aquarelle.production_assets (asset_type)
    VALUES ('video')
    RETURNING vault_status
  `);
  assert.equal(inserted.rows[0].vault_status, "quarantined");
});

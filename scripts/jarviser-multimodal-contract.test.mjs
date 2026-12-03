import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadMigrations } from "../app/migrations.js";

const migrationPath = new URL("../app/migrations/0014_jarviser_multimodal_registry_foundation.sql", import.meta.url);
const contractPath = new URL("../docs/JARVISER-MULTIMODAL-REGISTRY-FOUNDATION.md", import.meta.url);

test("multimodal foundation remains canonical before later additive migrations", async () => {
  const migrations = await loadMigrations();
  const multimodal = migrations.find(item => item.version === "0014_jarviser_multimodal_registry_foundation");
  const next = migrations.find(item => item.version === "0015_webcodepath_video_catalog");
  assert.ok(multimodal, "the JARVISER multimodal foundation migration must remain present");
  assert.ok(next, "later additive migrations must not replace the multimodal foundation");
  assert.equal(next.sequence, multimodal.sequence + 1);
});

test("multimodal records extend the canonical source, document and claim registry", async () => {
  const sql = await readFile(migrationPath, "utf8");
  for (const table of [
    "jarviser_source_connectors",
    "jarviser_intake_jobs",
    "jarviser_media_assets",
    "jarviser_extraction_runs",
    "jarviser_media_segments",
    "jarviser_quality_assessments",
    "jarviser_contradiction_groups",
    "jarviser_contradiction_claims"
  ]) assert.match(sql, new RegExp("CREATE TABLE IF NOT EXISTS " + table));
  assert.match(sql, /REFERENCES jarviser_sources\(id\)/);
  assert.match(sql, /REFERENCES jarviser_documents\(id\)/);
  assert.match(sql, /REFERENCES jarviser_claims\(id\)/);
});

test("connector contract excludes implicit scraping and secret storage", async () => {
  const doc = await readFile(contractPath, "utf8");
  assert.match(doc, /documented APIs, authorized feeds, or user-provided material only/i);
  assert.match(doc, /Credentials and access tokens must never be stored/i);
  assert.match(doc, /does not activate connectors/i);
  assert.match(doc, /No connector, worker, model or assessment grants publication permission/i);
});

test("media segments preserve source-timeline offsets and model provenance", async () => {
  const sql = await readFile(migrationPath, "utf8");
  assert.match(sql, /start_ms BIGINT NOT NULL CHECK \(start_ms >= 0\)/);
  assert.match(sql, /end_ms BIGINT CHECK \(end_ms IS NULL OR end_ms >= start_ms\)/);
  assert.match(sql, /model_version TEXT NOT NULL/);
  assert.match(sql, /input_hash TEXT NOT NULL/);
});

test("quality dimensions are structured and contradiction claims retain relation types", async () => {
  const sql = await readFile(migrationPath, "utf8");
  assert.match(sql, /dimensions JSONB NOT NULL CHECK \(jsonb_typeof\(dimensions\)='object'\)/);
  assert.match(sql, /relation IN \('SUPPORTS','CONTRADICTS','CONTEXT'\)/);
  assert.doesNotMatch(sql, /overall_score|universal_score/i);
});

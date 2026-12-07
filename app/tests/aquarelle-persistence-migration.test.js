import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migrationUrl = new URL("../migrations/aquarelle/0001_registry_core.sql", import.meta.url);
const sql = await readFile(migrationUrl, "utf8");
const normalized = sql.toLowerCase();

const expectedTables = [
  "model_registry",
  "weight_artifacts",
  "compute_offers",
  "benchmarks",
  "generation_jobs",
  "production_assets",
  "registry_evidence",
  "audit_events"
];

test("AQUARELLE migration creates only the isolated schema and eight registry tables", () => {
  assert.match(normalized, /create schema if not exists aquarelle/);
  for (const table of expectedTables) {
    assert.match(normalized, new RegExp(`create table aquarelle\\.${table}\\b`));
  }
  assert.equal((normalized.match(/create table aquarelle\\./g) || []).length, 8);
});

test("static registry and compute records cannot authorize dispatch or spending", () => {
  assert.match(normalized, /dispatch_allowed boolean not null default false check \\(dispatch_allowed = false\\)/);
  assert.match(normalized, /spend_authorized boolean not null default false check \\(spend_authorized = false\\)/);
  assert.match(normalized, /external_dispatch_started boolean not null default false check \\(external_dispatch_started = false\\)/);
});

test("Hugging Face endpoints are excluded from artifact and evidence sources", () => {
  assert.ok((normalized.match(/huggingface\\\\\\.co\|hf\\\\\\.co\|hf\\\\\\.space/g) || []).length >= 2);
});

test("production assets remain quarantined until all verification gates pass", () => {
  assert.match(normalized, /vault_status text not null default 'quarantined'/);
  assert.match(normalized, /vault_status <> 'verified'/);
  for (const gate of ["storage_ref is not null", "sha256 is not null", "ffprobe_pass = true", "decode_integrity_pass = true", "rights_status = 'approved'", "quality_review_status = 'approved'", "verified_at is not null"]) {
    assert.ok(normalized.includes(gate), `missing verification gate: ${gate}`);
  }
});

test("jobs are planned by default and cannot self-authorize external execution", () => {
  assert.match(normalized, /status text not null default 'planned'/);
  assert.match(normalized, /approval_ref text/);
  assert.match(normalized, /approval_expires_at timestamptz/);
  assert.match(normalized, /external_dispatch_started boolean not null default false check \\(external_dispatch_started = false\\)/);
});

test("migration is additive and contains no destructive or shared-database wiring", () => {
  assert.doesNotMatch(normalized, /drop\\s+(table|schema|database)/);
  assert.doesNotMatch(normalized, /truncate\\s+/);
  assert.doesNotMatch(normalized, /database_url|trampillera-db|public\\./);
  assert.doesNotMatch(normalized, /create\\s+extension/);
});

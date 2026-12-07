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
  assert.ok(normalized.includes("create schema if not exists aquarelle"));
  for (const table of expectedTables) {
    assert.ok(normalized.includes(`create table aquarelle.${table} (`), `missing table: ${table}`);
  }
  assert.equal((normalized.match(/create table aquarelle\./g) || []).length, 8);
});

test("static registry and compute records cannot authorize dispatch or spending", () => {
  assert.ok(normalized.includes("dispatch_allowed boolean not null default false check (dispatch_allowed = false)"));
  assert.ok(normalized.includes("spend_authorized boolean not null default false check (spend_authorized = false)"));
  assert.ok(normalized.includes("external_dispatch_started boolean not null default false check (external_dispatch_started = false)"));
});

test("Hugging Face endpoints are excluded from artifact and evidence sources", () => {
  assert.ok((normalized.match(/huggingface\.co\|hf\.co\|hf\.space/g) || []).length >= 2);
});

test("production assets remain quarantined until all verification gates pass", () => {
  assert.ok(normalized.includes("vault_status text not null default 'quarantined'"));
  assert.ok(normalized.includes("vault_status <> 'verified'"));
  for (const gate of ["storage_ref is not null", "sha256 is not null", "ffprobe_pass = true", "decode_integrity_pass = true", "rights_status = 'approved'", "quality_review_status = 'approved'", "verified_at is not null"]) {
    assert.ok(normalized.includes(gate), `missing verification gate: ${gate}`);
  }
});

test("jobs are planned by default and cannot self-authorize external execution", () => {
  assert.ok(normalized.includes("status text not null default 'planned'"));
  assert.ok(normalized.includes("approval_ref text"));
  assert.ok(normalized.includes("approval_expires_at timestamptz"));
  assert.ok(normalized.includes("external_dispatch_started boolean not null default false check (external_dispatch_started = false)"));
});

test("migration is additive and contains no destructive or shared-database wiring", () => {
  assert.doesNotMatch(normalized, /drop\s+(table|schema|database)/);
  assert.doesNotMatch(normalized, /truncate\s+/);
  assert.doesNotMatch(normalized, /database_url|trampillera-db|public\./);
  assert.doesNotMatch(normalized, /create\s+extension/);
});

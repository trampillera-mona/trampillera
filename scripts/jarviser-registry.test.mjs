import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(new URL("../app/migrations/0013_jarviser_source_evidence_registry.sql", import.meta.url), "utf8");
const server = await readFile(new URL("../app/server.js", import.meta.url), "utf8");
const desk = await readFile(new URL("../app/public/control/jarviser-sources.html", import.meta.url), "utf8");

test("source registry stores rights, trust, visibility, access basis and explicit usage scope", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS jarviser_sources/);
  assert.match(migration, /access_basis TEXT NOT NULL CHECK/);
  assert.match(migration, /rights_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW'/);
  assert.match(migration, /trust_tier TEXT NOT NULL DEFAULT 'UNASSESSED'/);
  assert.match(migration, /visibility_scope TEXT NOT NULL DEFAULT 'INTERNAL'/);
  assert.match(migration, /allowed_uses JSONB NOT NULL/);
  assert.match(migration, /source_status TEXT NOT NULL DEFAULT 'DISABLED'/);
});

test("documents preserve immutable content identity and begin unverified", () => {
  assert.match(migration, /content_hash TEXT NOT NULL CHECK/);
  assert.match(migration, /UNIQUE\(source_id, content_hash\)/);
  assert.match(migration, /verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'/);
  assert.match(migration, /parser_version TEXT NOT NULL/);
});

test("evidence review and claim relations preserve provenance", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS jarviser_evidence_reviews/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS jarviser_claims/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS jarviser_claim_evidence/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS jarviser_claim_reviews/);
  assert.match(migration, /SUPPORTS/);
  assert.match(migration, /CONTRADICTS/);
});

test("all source, evidence search and review endpoints are mounted behind administrator middleware", () => {
  const gate = server.indexOf('app.use("/api/control", requireAuth, requireAdmin)');
  assert.ok(gate >= 0);
  const firstRoute = server.indexOf('app.get("/api/control/jarviser/evidence/search"');
  const nextPublicRoute = server.indexOf('app.get("/api/control/newsroom/overview"');
  assert.ok(firstRoute > gate);
  assert.ok(nextPublicRoute > firstRoute);
  assert.match(server, /app\.post\("\/api\/control\/jarviser\/documents\/:id\/review"/);
  assert.match(server, /app\.post\("\/api\/control\/jarviser\/claims\/:id\/review"/);
});

test("source registration and capture do not imply crawling, training or publication", () => {
  assert.match(server, /No crawler has been started/);
  assert.match(server, /Model extraction is a suggestion, not evidence/);
  assert.match(server, /This endpoint never publishes content/);
  assert.match(desk, /does not fetch websites or download videos/);
  assert.match(desk, /This desk records review decisions; it never publishes material/);
});

test("Control Plane exposes the authenticated source desk and visibility control", () => {
  assert.match(server, /\/control\/jarviser-sources\//);
  assert.match(desk, /\/api\/control\/jarviser/);
  assert.match(desk, /ADMIN SESSION ACTIVE/);
  assert.match(desk, /name="visibilityScope"/);
});

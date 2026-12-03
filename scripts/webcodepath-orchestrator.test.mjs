import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWebCodePathOrchestratorRouter, retrieveApprovedWebCodePathKnowledge } from "../app/webcodepath-orchestrator.js";

test("learning orchestrator routes require administrator authentication", async () => {
  const handlers = {};
  const express = { Router: () => ({
    get(path, middleware, handler) { handlers["GET " + path] = [middleware, handler]; },
    post(path, middleware, handler) { handlers["POST " + path] = [middleware, handler]; }
  }) };
  const pool = { query: async () => ({ rows: [] }) };
  let authCalls = 0;
  const requireAdmin = (_req, _res, next) => { authCalls += 1; next(); };
  createWebCodePathOrchestratorRouter(express, pool, requireAdmin);
  assert.deepEqual(Object.keys(handlers).sort(), [
    "GET /artifacts", "GET /cycles", "GET /knowledge", "GET /overview", "GET /tasks", "POST /cycles", "POST /cycles/:cycleId/enable", "POST /cycles/:cycleId/pause", "POST /tasks/:taskId/material"
  ]);
  let nextCalled = false;
  handlers["GET /overview"][0]({}, {}, () => { nextCalled = true; });
  assert.equal(authCalls, 1);
  assert.equal(nextCalled, true);
});

test("learning orchestrator migration creates governed cycle, task, artifact and skill ledgers", async () => {
  const sql = await readFile(new URL("../app/migrations/0016_webcodepath_learning_orchestrator.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS webcodepath_learning_cycles/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS webcodepath_learning_tasks/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS webcodepath_learning_artifacts/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS webcodepath_skill_catalog/);
  assert.match(sql, /WAITING_FOR_WORKER/);
  assert.match(sql, /ON CONFLICT\(skill_key\) DO NOTHING/);
  const authorized = await readFile(new URL("../app/migrations/0017_webcodepath_authorized_learning_materials.sql", import.meta.url), "utf8");
  assert.match(authorized, /CREATE TABLE IF NOT EXISTS webcodepath_learning_materials/);
  assert.match(authorized, /CREATE TABLE IF NOT EXISTS webcodepath_worker_heartbeats/);
  assert.match(authorized, /content_sha256/);
});

test("only approved and published WEBCodePath artifacts can enter agent retrieval", async () => {
  let captured = null;
  const pool = { query: async (sql, values) => { captured = { sql, values }; return { rows: [{ artifact_id: "a1", review_status: "APPROVED" }] }; } };
  const result = await retrieveApprovedWebCodePathKnowledge(pool, "JavaScript functions", 5);
  assert.equal(result[0].review_status, "APPROVED");
  assert.match(captured.sql, /review_status IN \\('APPROVED','PUBLISHED'\\)/);
  assert.deepEqual(captured.values, ["JavaScript functions", 5]);
});

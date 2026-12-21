import test from "node:test";
import assert from "node:assert/strict";
import { createMagolamaqProjectsRouter } from "./magolamaq-projects.js";

function harness({ query }) {
  const routes = new Map();
  const router = {
    use() {},
    get(path, handler) { routes.set("GET " + path, handler); },
    post(path, handler) { routes.set("POST " + path, handler); },
    patch(path, handler) { routes.set("PATCH " + path, handler); }
  };
  createMagolamaqProjectsRouter({
    express: { Router: () => router },
    pool: {
      query,
      async connect() { return { query, release() {} }; }
    },
    requireAdmin(_req, _res, next) { next(); }
  });
  return routes;
}

function response() {
  return {
    code: 200, body: null, headers: {},
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
    sendStatus(code) { this.code = code; return this; },
    set(name, value) { this.headers[name] = value; return this; }
  };
}

const projectRow = {
  id: "9f8d8c0e-37f4-4f47-9b0c-7b2c9e5f1b1a",
  title: "Wellamatores Seeds",
  format: "Feature Film",
  status: "DEVELOPMENT",
  production_data: { scripts: [], characters: [], locations: [], shots: [] },
  version: 1,
  created_at: "2026-12-21T00:00:00.000Z",
  updated_at: "2026-12-21T00:00:00.000Z"
};

test("MAGOLAMAQ status reports PostgreSQL persistence only after a successful query", async () => {
  const routes = harness({ query: async () => ({ rows: [], rowCount: 0 }) });
  const res = response();
  await routes.get("GET /status")({}, res);
  assert.equal(res.body.persistence, "POSTGRESQL");
  assert.equal(res.body.aiExecution, "NOT_CONNECTED");
});

test("MAGOLAMAQ project creation validates input before writing", async () => {
  let writes = 0;
  const routes = harness({ query: async () => { writes++; return { rows: [], rowCount: 0 }; } });
  const res = response();
  await routes.get("POST /projects")({ body: { title: " " }, session: { actor: "admin" } }, res);
  assert.equal(res.code, 400);
  assert.equal(writes, 0);
});

test("MAGOLAMAQ project creation persists a versioned project and returns it", async () => {
  const calls = [];
  const routes = harness({
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (String(sql).includes("INSERT INTO magolamaq_projects")) return { rows: [projectRow], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    }
  });
  const res = response();
  await routes.get("POST /projects")({
    body: { title: "Wellamatores Seeds", format: "Feature Film", productionData: { scripts: [] } },
    session: { actor: "admin" }
  }, res);
  assert.equal(res.code, 201);
  assert.equal(res.body.item.title, "Wellamatores Seeds");
  assert.equal(res.body.item.version, 1);
  assert.equal(calls.length, 4);
});

test("MAGOLAMAQ project update requires optimistic concurrency version", async () => {
  const routes = harness({ query: async () => ({ rows: [], rowCount: 0 }) });
  const res = response();
  await routes.get("PATCH /projects/:id")({
    params: { id: projectRow.id }, body: { title: "Changed" }, session: { actor: "admin" }
  }, res);
  assert.equal(res.code, 400);
});

test("MAGOLAMAQ project update reports concurrent edits instead of overwriting", async () => {
  let calls = 0;
  const routes = harness({
    query: async (sql) => {
      calls++;
      if (String(sql).includes("UPDATE magolamaq_projects")) return { rows: [], rowCount: 0 };
      if (String(sql).includes("SELECT version FROM magolamaq_projects")) return { rows: [{ version: 2 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    }
  });
  const res = response();
  await routes.get("PATCH /projects/:id")({
    params: { id: projectRow.id },
    body: { expectedVersion: 1, title: "Changed" },
    session: { actor: "admin" }
  }, res);
  assert.equal(res.code, 409);
  assert.equal(res.body.currentVersion, 2);
});

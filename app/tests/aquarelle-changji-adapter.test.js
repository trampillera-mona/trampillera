import test from "node:test";
import assert from "node:assert/strict";
import { createChangJiAdapter } from "../jarviser-architect-service/aquarelle-changji-adapter.js";

function response(status, body) {
  return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body) };
}

test("unconfigured adapter never dispatches", async () => {
  let calls = 0;
  const adapter = createChangJiAdapter({ fetchImpl: async () => { calls++; return response(200, { ok: true }); } });
  assert.equal(adapter.state().status, "NOT_CONFIGURED");
  assert.equal((await adapter.startRun({ project: "/tmp/demo", episodeId: "ep01", approved: true })).status, 423);
  assert.equal(calls, 0);
});

test("remote HTTP endpoints are rejected", () => {
  assert.throws(() => createChangJiAdapter({ baseUrl: "http://example.com", token: "secret" }), /HTTPS/);
  assert.throws(() => createChangJiAdapter({ baseUrl: "https://user:pass@example.com", token: "secret" }), /credentials/);
});

test("health and project APIs require the configured bearer token", async () => {
  const seen = [];
  const adapter = createChangJiAdapter({
    baseUrl: "http://127.0.0.1:8080",
    token: "test-secret-token",
    fetchImpl: async (url, options) => { seen.push({ url, options }); return response(200, { ok: true }); }
  });
  assert.equal((await adapter.health()).ok, true);
  assert.equal((await adapter.projects()).ok, true);
  assert.equal(seen.length, 2);
  assert.equal(seen[0].options.headers.Authorization, "Bearer test-secret-token");
});

test("read-only mode blocks run even with approval", async () => {
  let calls = 0;
  const adapter = createChangJiAdapter({
    baseUrl: "http://localhost:8080",
    token: "long-enough-test-token",
    dispatchEnabled: false,
    fetchImpl: async () => { calls++; return response(200, {}); }
  });
  const result = await adapter.startRun({ project: "/workspace/test", episodeId: "ep01", approved: true });
  assert.equal(result.status, 423);
  assert.equal(calls, 0);
});

test("run request uses documented ChangJi API fields and bearer auth", async () => {
  let seen;
  const adapter = createChangJiAdapter({
    baseUrl: "http://localhost:8080",
    token: "test-secret",
    dispatchEnabled: true,
    fetchImpl: async (url, options) => { seen = { url, options }; return response(202, { started: true }); }
  });
  const result = await adapter.startRun({
    project: "/workspace/film",
    episodeId: "ep01",
    shotIds: ["sh001", "sh001", "sh002"],
    approved: true
  });
  assert.equal(result.status, 202);
  assert.equal(seen.url, "http://localhost:8080/api/run");
  assert.equal(seen.options.headers.Authorization, "Bearer test-secret");
  assert.deepEqual(JSON.parse(seen.options.body), {
    project: "/workspace/film", episode_id: "ep01", skip_draft: true, shot_ids: ["sh001", "sh002"]
  });
});

test("project creation and film join require explicit approval", async () => {
  let calls = 0;
  const adapter = createChangJiAdapter({
    baseUrl: "http://localhost:8080", token: "test-secret", dispatchEnabled: true,
    fetchImpl: async () => { calls++; return response(202, { started: true }); }
  });
  assert.equal((await adapter.createProject({ path: "test-film" })).status, 403);
  assert.equal((await adapter.joinFilm("/workspace/test")).status, 403);
  assert.equal(calls, 0);
});

test("job stream endpoints preserve stream cursor and cancellation gate", async () => {
  const seen = [];
  const adapter = createChangJiAdapter({
    baseUrl: "http://localhost:8080", token: "test-secret", dispatchEnabled: true,
    fetchImpl: async (url, options) => { seen.push({ url, options }); return response(200, { ok: true }); }
  });
  await adapter.watchJob("stream-1");
  await adapter.jobEvents("stream-1", 7);
  assert.equal((await adapter.cancelJob("stream-1")).status, 403);
  await adapter.cancelJob("stream-1", true);
  assert.match(seen[1].url, /stream=stream-1&since=7$/);
  assert.equal(JSON.parse(seen[2].options.body).stream, "stream-1");
});

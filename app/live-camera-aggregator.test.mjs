import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createServer } from "node:http";
import { createLiveCameraAggregator, parseCameraSources } from "./live-camera-aggregator.js";

const hosts = new Set(["camera.example.org"]);
const source = {
  id: "melaka-01",
  name: "Melaka Example Camera",
  district: "Melaka",
  source: "Authorised operator",
  url: "https://camera.example.org/frame.jpg"
};

test("source registry accepts exact allow-listed HTTPS hosts", () => {
  assert.equal(parseCameraSources(JSON.stringify([source]), hosts).length, 1);
});

test("source registry rejects unlisted hosts, HTTP and duplicate IDs", () => {
  assert.throws(() => parseCameraSources(JSON.stringify([{ ...source, url: "https://unlisted.example/frame.jpg" }]), hosts), /CAMERA_AGGREGATOR_ALLOWED_HOSTS/i);
  assert.throws(() => parseCameraSources(JSON.stringify([{ ...source, url: "http://camera.example.org/frame.jpg" }]), hosts), /HTTPS/i);
  assert.throws(() => parseCameraSources(JSON.stringify([source, source]), hosts), /unique/i);
});

test("source registry accepts valid optional coordinates and rejects incomplete or invalid pairs", () => {
  const geocoded = parseCameraSources(JSON.stringify([{ ...source, latitude: 2.1896, longitude: 102.2501 }]), hosts)[0];
  assert.equal(geocoded.latitude, 2.1896);
  assert.equal(geocoded.longitude, 102.2501);
  assert.throws(() => parseCameraSources(JSON.stringify([{ ...source, latitude: 2.1896 }]), hosts), /both latitude and longitude/i);
  assert.throws(() => parseCameraSources(JSON.stringify([{ ...source, latitude: 95, longitude: 102.25 }]), hosts), /valid latitude and longitude/i);
});

test("source registry enforces the 100-camera capacity", () => {
  const many = Array.from({ length: 101 }, (_, i) => ({ ...source, id: "cam-" + String(i).padStart(3, "0") }));
  assert.throws(() => parseCameraSources(JSON.stringify(many), hosts), /100/);
});


test("Singapore LTA provider discovers only validated image URLs and real coordinates", async () => {
  const apiPayload = { items: [{ timestamp: "2026-12-17T10:00:00+08:00", cameras: [{
    camera_id: 2701, timestamp: "2026-12-17T10:00:00+08:00",
    image: "https://images.data.gov.sg/api/traffic-images/2026/12/example.jpg",
    location: { latitude: 1.4470, longitude: 103.7716 }
  }] }] };
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
  const calls = [];
  const app = express();
  const aggregator = createLiveCameraAggregator({
    express, env: { CAMERA_AGGREGATOR_LTA_ENABLED: "true", CAMERA_AGGREGATOR_POLL_INTERVAL_SECONDS: "60" },
    fetchImpl: async (url) => {
      calls.push(String(url));
      if (String(url) === "https://api.data.gov.sg/v1/transport/traffic-images")
        return new Response(JSON.stringify(apiPayload), { headers: { "content-type": "application/json" } });
      return new Response(jpeg, { headers: { "content-type": "image/jpeg" } });
    },
    now: () => 1_800_000_000_000
  });
  app.use("/api/live-camera-aggregator", aggregator.router);
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/api/live-camera-aggregator";
  try {
    await aggregator.refreshLtaCameras();
    await aggregator.pollAll();
    const payload = await (await fetch(base + "/cameras")).json();
    assert.equal(payload.count, 1);
    assert.equal(payload.cameras[0].id, "sg-lta-2701");
    assert.equal(payload.cameras[0].latitude, 1.447);
    assert.equal(payload.cameras[0].longitude, 103.7716);
    assert.equal(payload.cameras[0].status, "FRESH");
    assert.equal(payload.providers.singaporeLta.cameras, 1);
    assert.ok(calls.includes("https://images.data.gov.sg/api/traffic-images/2026/12/example.jpg"));
  } finally { aggregator.stop(); await new Promise(resolve => server.close(resolve)); }
});

test("Singapore LTA provider rejects untrusted image hosts", async () => {
  const apiPayload = { items: [{ cameras: [{
    camera_id: 2702, image: "https://evil.example/frame.jpg",
    location: { latitude: 1.4, longitude: 103.8 }
  }] }] };
  const aggregator = createLiveCameraAggregator({
    express, env: { CAMERA_AGGREGATOR_LTA_ENABLED: "true" },
    fetchImpl: async () => new Response(JSON.stringify(apiPayload), { headers: { "content-type": "application/json" } })
  });
  try {
    await aggregator.refreshLtaCameras();
    assert.equal(aggregator.getStatus().configuredSources, 0);
    assert.match(aggregator.getStatus().singaporeLta.lastError, /allow-listed/i);
  } finally { aggregator.stop(); }
});

async function withService({ fetchImpl, env = {} }, run) {
  const app = express();
  const aggregator = createLiveCameraAggregator({
    express,
    env: {
      CAMERA_AGGREGATOR_ALLOWED_HOSTS: "camera.example.org",
      CAMERA_AGGREGATOR_SOURCES_JSON: JSON.stringify([source]),
      CAMERA_AGGREGATOR_ADMIN_TOKEN: "test-admin-token",
      CAMERA_AGGREGATOR_LTA_ENABLED: "false",
      ...env
    },
    fetchImpl,
    now: () => 1_800_000_000_000
  });
  app.use("/api/live-camera-aggregator", aggregator.router);
  const server = createServer(app);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/api/live-camera-aggregator";
  try { await run({ base, aggregator }); }
  finally {
    aggregator.stop();
    await new Promise(resolve => server.close(resolve));
  }
}

test("camera API reports pending until a real frame is collected", async () => {
  await withService({ fetchImpl: async () => new Response(Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { headers: { "content-type": "image/jpeg" } }) }, async ({ base }) => {
    const response = await fetch(base + "/cameras");
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.capacity, 100);
    assert.equal(payload.cameras[0].status, "PENDING");
    assert.equal(payload.cameras[0].latitude, null);
    assert.equal(payload.cameras[0].longitude, null);
    assert.equal(payload.summary.pending, 1);
  });
});

test("collector caches approved image bytes and serves the snapshot", async () => {
  let upstreamOptions;
  await withService({ fetchImpl: async (_url, options) => {
    upstreamOptions = options;
    return new Response(Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { headers: { "content-type": "image/jpeg" } });
  } }, async ({ base, aggregator }) => {
    await aggregator.pollAll();
    assert.equal(upstreamOptions.redirect, "error");
    const list = await (await fetch(base + "/cameras")).json();
    assert.equal(list.cameras[0].status, "FRESH");
    const snapshot = await fetch(base + "/snapshot/melaka-01");
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.headers.get("content-type"), "image/jpeg");
    assert.equal(Buffer.from(await snapshot.arrayBuffer()).toString("hex"), "ffd8ffd9");
  });
});

test("collector rejects non-image upstream content", async () => {
  await withService({ fetchImpl: async () => new Response("not an image", { headers: { "content-type": "text/html" } }) }, async ({ base, aggregator }) => {
    await aggregator.pollAll();
    const list = await (await fetch(base + "/cameras")).json();
    assert.equal(list.cameras[0].status, "OFFLINE");
    const snapshot = await fetch(base + "/snapshot/melaka-01");
    assert.equal(snapshot.status, 404);
  });
});

test("source administration requires a bearer token and validates allowlisted URL", async () => {
  await withService({ fetchImpl: async () => new Response(Buffer.from("jpeg"), { headers: { "content-type": "image/jpeg" } }) }, async ({ base }) => {
    const body = { ...source, id: "johor-01", url: "https://unlisted.example/frame.jpg" };
    const denied = await fetch(base + "/cameras", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    assert.equal(denied.status, 401);
    const rejected = await fetch(base + "/cameras", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer test-admin-token" }, body: JSON.stringify(body) });
    assert.equal(rejected.status, 422);
  });
});

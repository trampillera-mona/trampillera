import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createAquarelleCloudflareImageRouter, cloudflareImageStatus } from "../jarviser-architect-service/aquarelle-cloudflare-image-router.js";

const token = "test-studio-secret";
const account = "0123456789abcdef0123456789abcdef";
const envReady = {
  CLOUDFLARE_ACCOUNT_ID: account,
  CLOUDFLARE_WORKERS_AI_API_TOKEN: "test-cloudflare-secret",
  AQUARELLE_GENERATION_ACCESS_TOKEN: token
};
const image = Buffer.from("fake-png-binary").toString("base64");

async function request({ env = envReady, fetchImpl, method = "POST", path = "/generate", body = {}, authorization = "Bearer " + token } = {}) {
  const app = express();
  app.use(express.json());
  app.use("/cloudflare", createAquarelleCloudflareImageRouter({ env, fetchImpl }));
  const server = app.listen(0);
  try {
    const address = server.address();
    return await fetch("http://127.0.0.1:" + address.port + "/cloudflare" + path, {
      method,
      headers: { "Content-Type": "application/json", ...(authorization ? { Authorization: authorization } : {}) },
      body: method === "POST" ? JSON.stringify(body) : undefined
    });
  } finally {
    // The response body is consumed by each test before server closure.
    server.close();
  }
}

test("status never claims availability without all three server credentials", () => {
  assert.equal(cloudflareImageStatus({}).available, false);
  assert.equal(cloudflareImageStatus({ ...envReady, CLOUDFLARE_ACCOUNT_ID: "wrong" }).configured, false);
  assert.equal(cloudflareImageStatus(envReady).available, true);
});

test("generation requires studio authorization", async () => {
  const response = await request({ authorization: "Bearer wrong", fetchImpl: async () => { throw new Error("must not call provider"); }, body: { prompt: "A cinematic golden city" , approveExternalProcessing: true } });
  assert.equal(response.status, 401);
});

test("generation requires explicit external-processing approval", async () => {
  const response = await request({ fetchImpl: async () => { throw new Error("must not call provider"); }, body: { prompt: "A cinematic golden city" } });
  assert.equal(response.status, 400);
});

test("missing provider credentials fail closed without a network request", async () => {
  const response = await request({ env: {}, fetchImpl: async () => { throw new Error("must not call provider"); }, body: { prompt: "A cinematic golden city", approveExternalProcessing: true } });
  assert.equal(response.status, 503);
});

test("successful provider response returns image bytes and explicit provenance state", async () => {
  let called = false;
  const fetchImpl = async (url, options) => {
    called = true;
    assert.equal(url, "https://api.cloudflare.com/client/v4/accounts/" + account + "/ai/run/@cf/black-forest-labs/flux-1-schnell");
    assert.equal(options.headers.Authorization, "Bearer test-cloudflare-secret");
    assert.deepEqual(JSON.parse(options.body), { prompt: "A cinematic golden city at sunset", steps: 4 });
    return { ok: true, status: 200, json: async () => ({ success: true, result: { image } }) };
  };
  const response = await request({ fetchImpl, body: { prompt: "A cinematic golden city at sunset", approveExternalProcessing: true } });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(called, true);
  assert.equal(payload.status, "COMPLETED");
  assert.equal(payload.contentType, "image/jpeg");
  assert.equal(payload.imageBase64, image);
  assert.equal(payload.provenance.persisted, false);
  assert.equal(payload.provenance.spendAuthorizedByStudio, false);
});

test("provider errors never return a fake successful asset", async () => {
  const response = await request({
    fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ success: false, errors: [{ message: "Invalid token" }] }) }),
    body: { prompt: "A cinematic golden city at sunset", approveExternalProcessing: true }
  });
  assert.equal(response.status, 502);
  const payload = await response.json();
  assert.equal(payload.status, undefined);
  assert.match(payload.error, /not successful/i);
});

test("malformed or oversized image output is rejected", async () => {
  for (const result of [{ image: "not base64!" }, { image: "A".repeat(18 * 1024 * 1024 + 1) }]) {
    const response = await request({
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ success: true, result }) }),
      body: { prompt: "A cinematic golden city at sunset", approveExternalProcessing: true }
    });
    assert.equal(response.status, 502);
  }
});

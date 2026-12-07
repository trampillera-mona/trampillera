import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { handleDryRunRequest } from "../dry-run-handler.js";

const registry = {
  policy: {
    mode: "OBSERVE_AND_DRY_RUN",
    dispatch_enabled: false,
    paid_execution_enabled: false,
    default_spend_limit: 0
  }
};
const task = {
  id: "socket-task-001",
  data_class: "PUBLIC",
  required_capabilities: ["gpu-inference"],
  allowed_regions: ["europe"]
};
const offer = {
  id: "socket-offer-001",
  provider_id: "socket-provider-001",
  region: "europe",
  capabilities: ["gpu-inference"],
  accepts_data_class: "PUBLIC",
  explicit_opt_in: true,
  isolation_attested: true,
  verification_status: "VERIFIED",
  price_per_unit: 0,
  last_heartbeat_ms: Date.now(),
  latency_ms: 100
};

async function postThroughSocket(payload) {
  const server = createServer(async (request, response) => {
    if (request.method !== "POST" || request.url !== "/toce/api/dry-run") {
      response.statusCode = 404;
      response.end();
      return;
    }
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    let body;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      response.statusCode = 400;
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify({ error: "Invalid JSON" }));
      return;
    }
    const responseFacade = {
      status(code) { response.statusCode = code; return this; },
      json(value) {
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify(value));
        return value;
      }
    };
    handleDryRunRequest(
      { body },
      responseFacade,
      registry,
      () => "socket-contract-request-id"
    );
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/toce/api/dry-run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return { status: response.status, body: await response.json() };
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("live HTTP socket returns structured 400 for malformed dry-run input", async () => {
  const response = await postThroughSocket({ task: { data_class: "public" }, offers: [] });
  assert.equal(response.status, 400);
  assert.equal(response.body.error, "Invalid dry-run payload");
  assert.ok(response.body.details.some((item) => item.includes("data_class")));
});

test("live HTTP socket returns dry-run result without dispatch or spend", async () => {
  const response = await postThroughSocket({ task, offers: [offer] });
  assert.equal(response.status, 200);
  assert.equal(response.body.request_id, "socket-contract-request-id");
  assert.equal(response.body.mode, "DRY_RUN");
  assert.equal(response.body.dispatch_performed, false);
  assert.equal(response.body.spend_authorized, false);
  assert.equal(response.body.policy.dispatch_enabled, false);
  assert.equal(response.body.selected_offer.offer_id, "socket-offer-001");
});

test("live HTTP socket preserves the no-candidate result for an empty offer list", async () => {
  const response = await postThroughSocket({ task, offers: [] });
  assert.equal(response.status, 200);
  assert.equal(response.body.selected_offer, null);
  assert.equal(response.body.evaluated_count, 0);
  assert.equal(response.body.dispatch_performed, false);
});

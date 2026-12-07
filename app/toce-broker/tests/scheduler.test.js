import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateOffer, dryRunSchedule, validateDryRunInput, HARD_FILTERS } from "../scheduler.js";
import { handleDryRunRequest } from "../dry-run-handler.js";

const now = () => Date.now();
const validTask = () => ({
  id: "test-public-video-task",
  required_capabilities: ["gpu-inference", "video-generation"],
  data_class: "PUBLIC",
  allowed_regions: ["europe"]
});
const validOffer = (overrides = {}) => ({
  id: "offer-verified-001",
  provider_id: "provider-verified-001",
  region: "europe",
  capabilities: ["gpu-inference", "video-generation"],
  accepts_data_class: "PUBLIC",
  explicit_opt_in: true,
  isolation_attested: true,
  price_per_unit: 0,
  last_heartbeat_ms: now(),
  verification_status: "VERIFIED",
  latency_ms: 250,
  ...overrides
});

test("hard-filter contract is explicit and stable", () => {
  assert.deepEqual(HARD_FILTERS, [
    "explicit_opt_in", "region_allowed", "capability_match",
    "privacy_policy_compatible", "isolation_attested", "price_known",
    "capacity_fresh", "provider_verified"
  ]);
});

test("a fully verified, opted-in offer passes every hard filter", () => {
  const result = evaluateOffer(validTask(), validOffer());
  assert.equal(result.eligible, true);
  assert.deepEqual(result.rejected, []);
  assert.ok(HARD_FILTERS.every((key) => result.checks[key] === true));
});

const rejectionCases = [
  ["explicit_opt_in", { explicit_opt_in: false }],
  ["region_allowed", { region: "north-america" }],
  ["capability_match", { capabilities: ["gpu-inference"] }],
  ["privacy_policy_compatible", { accepts_data_class: "CONFIDENTIAL" }],
  ["isolation_attested", { isolation_attested: false }],
  ["price_known", { price_per_unit: null }],
  ["capacity_fresh", { last_heartbeat_ms: now() - 120001 }],
  ["provider_verified", { verification_status: "UNVERIFIED" }],
  ["provider_verified", { provider_id: "" }]
];

for (const [filter, overrides] of rejectionCases) {
  test(`rejects offer when ${filter} fails (${JSON.stringify(overrides)})`, () => {
    const result = evaluateOffer(validTask(), validOffer(overrides), { heartbeat_ttl_ms: 120000 });
    assert.equal(result.eligible, false);
    assert.ok(result.rejected.includes(filter));
    assert.equal(result.checks[filter], false);
  });
}

test("zero price is valid and is not confused with an unknown price", () => {
  const result = evaluateOffer(validTask(), validOffer({ price_per_unit: 0 }));
  assert.equal(result.checks.price_known, true);
  assert.equal(result.eligible, true);
});

test("heartbeat within the TTL window is accepted", () => {
  const timestamp = now() - 119000;
  const result = evaluateOffer(validTask(), validOffer({ last_heartbeat_ms: timestamp }), {
    heartbeat_ttl_ms: 120000
  });
  assert.equal(result.checks.capacity_fresh, true);
});

test("dry-run ranks eligible supplied offers by price then latency", () => {
  const offers = [
    validOffer({ id: "slow", price_per_unit: 2, latency_ms: 500 }),
    validOffer({ id: "cheap", price_per_unit: 1, latency_ms: 500 }),
    validOffer({ id: "fast", price_per_unit: 1, latency_ms: 100 })
  ];
  const result = dryRunSchedule(validTask(), offers);
  assert.equal(result.selected_offer.offer_id, "fast");
  assert.equal(result.eligible_count, 3);
  assert.equal(result.evaluated_count, 3);
});

test("dry-run never dispatches and never authorizes spend", () => {
  const result = dryRunSchedule(validTask(), [validOffer()]);
  assert.equal(result.mode, "DRY_RUN");
  assert.equal(result.dispatch_performed, false);
  assert.equal(result.spend_authorized, false);
});

test("empty offers return no candidate without inventing capacity", () => {
  const result = dryRunSchedule(validTask(), []);
  assert.equal(result.selected_offer, null);
  assert.equal(result.eligible_count, 0);
  assert.equal(result.evaluated_count, 0);
  assert.match(result.reason, /No offer passed/);
});

test("registry policy keeps execution and spend disabled", () => {
  const registry = JSON.parse(readFileSync(new URL("../registry.json", import.meta.url), "utf8"));
  assert.equal(registry.policy.mode, "OBSERVE_AND_DRY_RUN");
  assert.equal(registry.policy.dispatch_enabled, false);
  assert.equal(registry.policy.paid_execution_enabled, false);
  assert.equal(registry.policy.default_spend_limit, 0);
  assert.equal(registry.policy.require_explicit_opt_in, true);
  assert.equal(registry.policy.allow_unverified_nodes, false);
  assert.ok(registry.providers.length > 0);
  assert.ok(registry.providers.every((provider) => provider.capacity_status === "UNKNOWN"));
  assert.ok(registry.providers.every((provider) => provider.discovery_status !== "VERIFIED"));
});

test("task with no optional region or capability restrictions remains evaluable", () => {
  const result = evaluateOffer({ data_class: "PUBLIC" }, validOffer({
    accepts_data_class: "PUBLIC"
  }));
  assert.equal(result.eligible, true);
});


test("strict validator accepts a well-formed dry-run request", () => {
  const result = validateDryRunInput(validTask(), [validOffer()]);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test("strict validator rejects a missing or non-object task", () => {
  assert.equal(validateDryRunInput(null, []).valid, false);
  assert.equal(validateDryRunInput("task", []).valid, false);
});

test("strict validator rejects malformed task labels and list fields", () => {
  const result = validateDryRunInput({
    data_class: "public",
    required_capabilities: "gpu-inference",
    allowed_regions: ["europe", 42]
  }, []);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("data_class")));
  assert.ok(result.errors.some((error) => error.includes("required_capabilities")));
  assert.ok(result.errors.some((error) => error.includes("allowed_regions")));
});

test("strict validator rejects a non-array offers field", () => {
  const result = validateDryRunInput(validTask(), {});
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("offers must be an array"));
});

test("strict validator rejects null and primitive offer entries", () => {
  const result = validateDryRunInput(validTask(), [null, "offer"]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("offers[0] must be an object")));
  assert.ok(result.errors.some((error) => error.includes("offers[1] must be an object")));
});

test("strict validator enforces a bounded offer list", () => {
  const result = validateDryRunInput(validTask(), Array.from({ length: 251 }, () => validOffer()));
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("offers may contain at most 250 entries"));
});

test("strict validator rejects negative price and invalid latency values", () => {
  const result = validateDryRunInput(validTask(), [validOffer({
    price_per_unit: -0.01,
    latency_ms: Number.NaN
  })]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("price_per_unit")));
  assert.ok(result.errors.some((error) => error.includes("latency_ms")));
});

test("unknown price remains representable but can never pass the price hard filter", () => {
  const offer = validOffer({ price_per_unit: null });
  const validation = validateDryRunInput(validTask(), [offer]);
  assert.equal(validation.valid, true);
  const result = evaluateOffer(validTask(), offer);
  assert.equal(result.checks.price_known, false);
  assert.equal(result.eligible, false);
});

test("strict validator rejects missing consent and isolation booleans", () => {
  const offer = validOffer();
  delete offer.explicit_opt_in;
  delete offer.isolation_attested;
  const result = validateDryRunInput(validTask(), [offer]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("explicit_opt_in")));
  assert.ok(result.errors.some((error) => error.includes("isolation_attested")));
});


test("strict validator rejects duplicate offer IDs", () => {
  const result = validateDryRunInput(validTask(), [
    validOffer({ id: "duplicate" }),
    validOffer({ id: "duplicate" })
  ]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("must be unique")));
});

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return body; }
  };
}

const registryFixture = {
  policy: {
    mode: "OBSERVE_AND_DRY_RUN",
    dispatch_enabled: false,
    paid_execution_enabled: false,
    default_spend_limit: 0
  }
};

test("dry-run request handler returns HTTP 400 with field errors for invalid task", () => {
  const res = responseRecorder();
  handleDryRunRequest({ body: { task: { data_class: "public" }, offers: [] } }, res, registryFixture);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, "Invalid dry-run payload");
  assert.ok(res.body.details.some((error) => error.includes("data_class")));
});

test("dry-run request handler rejects non-array offers instead of silently discarding them", () => {
  const res = responseRecorder();
  handleDryRunRequest({ body: { task: validTask(), offers: {} } }, res, registryFixture);
  assert.equal(res.statusCode, 400);
  assert.ok(res.body.details.includes("offers must be an array"));
});

test("dry-run request handler preserves valid response shape and safety flags", () => {
  const res = responseRecorder();
  handleDryRunRequest(
    { body: { task: validTask(), offers: [validOffer()] } },
    res,
    registryFixture,
    () => "stable-test-request-id"
  );
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.request_id, "stable-test-request-id");
  assert.equal(res.body.mode, "DRY_RUN");
  assert.equal(res.body.dispatch_performed, false);
  assert.equal(res.body.spend_authorized, false);
  assert.equal(res.body.policy.dispatch_enabled, false);
});

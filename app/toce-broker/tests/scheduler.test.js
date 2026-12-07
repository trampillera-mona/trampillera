import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateOffer, dryRunSchedule, HARD_FILTERS } from "../scheduler.js";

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

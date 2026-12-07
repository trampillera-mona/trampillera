import test from "node:test";
import assert from "node:assert/strict";
import { evaluateOffer, dryRunSchedule } from "./scheduler.js";

const task = { required_capabilities: ["gpu-inference"], data_class: "PUBLIC", allowed_regions: ["europe"] };
const good = { id: "offer-1", provider_id: "provider-1", region: "europe", capabilities: ["gpu-inference"], accepts_data_class: "PUBLIC", explicit_opt_in: true, isolation_attested: true, price_per_unit: 0, last_heartbeat_ms: Date.now(), verification_status: "VERIFIED", latency_ms: 40 };

test("rejects an offer unless every hard filter passes", () => {
  const result = evaluateOffer(task, { ...good, explicit_opt_in: false });
  assert.equal(result.eligible, false);
  assert.ok(result.rejected.includes("explicit_opt_in"));
});

test("accepts a fully verified opted-in offer", () => {
  assert.equal(evaluateOffer(task, good).eligible, true);
});

test("dry-run selects the cheapest eligible offer but never dispatches", () => {
  const result = dryRunSchedule(task, [good, { ...good, id: "offer-2", price_per_unit: 2 }]);
  assert.equal(result.selected_offer.offer_id, "offer-1");
  assert.equal(result.dispatch_performed, false);
  assert.equal(result.spend_authorized, false);
});

test("no offers means no fabricated capacity or selection", () => {
  const result = dryRunSchedule(task, []);
  assert.equal(result.selected_offer, null);
  assert.equal(result.eligible_count, 0);
});

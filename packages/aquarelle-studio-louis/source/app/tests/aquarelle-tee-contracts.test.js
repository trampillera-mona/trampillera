import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const registry = path.join(root, "../public/aquarelle/registry");
async function load(name) {
  return JSON.parse(await readFile(path.join(registry, name), "utf8"));
}

test("TEE contracts are valid JSON Schema documents", async () => {
  for (const name of ["resource-unit.schema.json", "contribution.schema.json", "exchange-offer.schema.json", "settlement.schema.json"]) {
    const schema = await load(name);
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.equal(schema.type, "object");
    assert.equal(schema.additionalProperties, false);
    assert.ok(Array.isArray(schema.required) && schema.required.length > 0);
  }
});

test("contributions are evidence-backed, idempotent and non-cash", async () => {
  const schema = await load("contribution.schema.json");
  assert.ok(schema.required.includes("evidence_refs"));
  assert.ok(schema.required.includes("idempotency_key"));
  assert.deepEqual(schema.properties.cash_redeemable, { const: false });
  assert.ok(schema.properties.status.enum.includes("reversed"));
  assert.ok(schema.properties.status.enum.includes("disputed"));
});

test("exchange offers require bilateral approval before accepted delivery states", async () => {
  const schema = await load("exchange-offer.schema.json");
  assert.deepEqual(schema.properties.dispatch_allowed, { const: false });
  assert.ok(schema.allOf.some(rule => rule.then?.required?.includes("maker_approval_ref") && rule.then?.required?.includes("counterparty_approval_ref")));
});

test("settlement requires two delivery receipts and zero cash settlement", async () => {
  const schema = await load("settlement.schema.json");
  assert.equal(schema.properties.delivery_receipt_refs.minItems, 2);
  assert.deepEqual(schema.properties.cash_amount, { const: 0 });
  assert.ok(schema.allOf.some(rule => rule.then?.properties?.accepted_by_maker?.const === true && rule.then?.properties?.accepted_by_counterparty?.const === true));
});

test("resource units explicitly exclude cash redemption", async () => {
  const schema = await load("resource-unit.schema.json");
  assert.deepEqual(schema.properties.cash_redeemable, { const: false });
  assert.ok(schema.properties.resource_class.enum.includes("compute"));
  assert.ok(schema.properties.resource_class.enum.includes("intelligence"));
});

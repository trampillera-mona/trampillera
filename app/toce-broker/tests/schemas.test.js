import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateDryRunInput } from "../scheduler.js";

const loadSchema = (name) => JSON.parse(readFileSync(new URL(`../schemas/${name}.schema.v1.json`, import.meta.url), "utf8"));

function validateSchema(value, schema, path = "$") {
  const errors = [];
  const types = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  const matchesType = (candidate, type) => ({
    object: candidate !== null && typeof candidate === "object" && !Array.isArray(candidate),
    array: Array.isArray(candidate),
    string: typeof candidate === "string",
    number: typeof candidate === "number" && Number.isFinite(candidate),
    boolean: typeof candidate === "boolean",
    null: candidate === null
  })[type];
  if (types.length && !types.some((type) => matchesType(value, type))) {
    return [`${path} has an invalid type`];
  }
  if (Object.hasOwn(schema, "const") && value !== schema.const) errors.push(`${path} must equal schema const`);
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path} is too short`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(`${path} is too long`);
    if (schema.pattern && !(new RegExp(schema.pattern).test(value))) errors.push(`${path} has an invalid format`);
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path} is below minimum`);
  }
  if (Array.isArray(value)) {
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${path} has too many items`);
    if (schema.items) value.forEach((item, index) => errors.push(...validateSchema(item, schema.items, `${path}[${index}]`)));
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const key of schema.required || []) {
      if (!Object.hasOwn(value, key)) errors.push(`${path}.${key} is required`);
    }
    for (const [key, childSchema] of Object.entries(schema.properties || {})) {
      if (Object.hasOwn(value, key)) errors.push(...validateSchema(value[key], childSchema, `${path}.${key}`));
    }
  }
  return errors;
}

const task = {
  schema_version: "1.0",
  id: "schema-contract-task",
  data_class: "PUBLIC",
  required_capabilities: ["gpu-inference", "video-generation"],
  allowed_regions: ["europe"]
};
const offer = {
  schema_version: "1.0",
  id: "offer-schema-001",
  provider_id: "provider-schema-001",
  region: "europe",
  capabilities: ["gpu-inference", "video-generation"],
  accepts_data_class: "PUBLIC",
  explicit_opt_in: true,
  isolation_attested: true,
  verification_status: "VERIFIED",
  price_per_unit: null,
  last_heartbeat_ms: null,
  latency_ms: 250
};
const node = {
  schema_version: "1.0",
  node_id: "node-schema-001",
  provider_id: "provider-schema-001",
  region: "europe",
  capabilities: ["gpu-inference"],
  accepted_data_classes: ["PUBLIC"],
  explicit_opt_in: true,
  isolation_attested: true,
  verification_status: "UNVERIFIED",
  last_heartbeat_ms: null,
  provenance: { source: "operator declaration", observed_at: "2026-12-07T12:00:00Z" }
};

test("task, offer and node schemas declare stable v1 identities", () => {
  for (const name of ["task", "offer", "node"]) {
    const schema = loadSchema(name);
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.ok(schema.$id.endsWith(`/${name}.v1.json`));
    assert.equal(schema.properties.schema_version.const, "1.0");
  }
});

test("task and offer fixtures satisfy both JSON Schema contracts and current runtime validation", () => {
  assert.deepEqual(validateSchema(task, loadSchema("task")), []);
  assert.deepEqual(validateSchema(offer, loadSchema("offer")), []);
  const runtime = validateDryRunInput(task, [offer]);
  assert.equal(runtime.valid, true);
  assert.deepEqual(runtime.errors, []);
});

test("unknown offer price and heartbeat remain valid nullable contract values", () => {
  const schemaErrors = validateSchema(offer, loadSchema("offer"));
  assert.deepEqual(schemaErrors, []);
  assert.equal(validateDryRunInput(task, [offer]).valid, true);
});

test("task schema rejects lowercase data classes and over-limit capability lists", () => {
  assert.ok(validateSchema({ ...task, data_class: "public" }, loadSchema("task")).length > 0);
  assert.ok(validateSchema({ ...task, required_capabilities: Array(33).fill("x") }, loadSchema("task")).length > 0);
});

test("offer schema rejects missing consent, invalid labels and negative prices", () => {
  const missingConsent = { ...offer };
  delete missingConsent.explicit_opt_in;
  assert.ok(validateSchema(missingConsent, loadSchema("offer")).length > 0);
  assert.ok(validateSchema({ ...offer, verification_status: "verified" }, loadSchema("offer")).length > 0);
  assert.ok(validateSchema({ ...offer, price_per_unit: -1 }, loadSchema("offer")).length > 0);
});

test("node manifest schema requires explicit opt-in and isolation declaration", () => {
  assert.deepEqual(validateSchema(node, loadSchema("node")), []);
  const unsafe = { ...node };
  delete unsafe.explicit_opt_in;
  delete unsafe.isolation_attested;
  assert.ok(validateSchema(unsafe, loadSchema("node")).length > 0);
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const registry = path.join(root, "../public/aquarelle/registry");
async function schema(name) {
  return JSON.parse(await readFile(path.join(registry, name), "utf8"));
}

test("all AQUARELLE v1 registry contracts are Draft 2020-12 object schemas", async () => {
  for (const name of ["model.schema.json", "compute-offer.schema.json", "benchmark.schema.json", "production-asset.schema.json"]) {
    const value = await schema(name);
    assert.equal(value.$schema, "https://json-schema.org/draft/2020-12/schema", name);
    assert.equal(value.type, "object", name);
    assert.equal(value.additionalProperties, false, name);
    assert.ok(Array.isArray(value.required) && value.required.length > 0, name);
  }
});

test("model registry separates code and weight licenses and keeps unknown evidence explicit", async () => {
  const value = await schema("model.schema.json");
  assert.ok(value.required.includes("code_license"));
  assert.ok(value.required.includes("weight_artifacts"));
  assert.ok(value.properties.verification.properties.weight_license.enum.includes("unknown"));
  assert.ok(value.properties.verification.properties.runtime.enum.includes("not_tested"));
  assert.deepEqual(value.properties.spend_authorized, { const: false });
  assert.equal(value.properties.weight_artifacts.items.properties.hf_excluded.const, true);
  assert.match(value.properties.source.properties.repository_url.pattern, /huggingface/);
  assert.match(value.properties.weight_artifacts.items.properties.source_url.pattern, /huggingface/);
});

test("compute offers cannot dispatch from a static registry record", async () => {
  const value = await schema("compute-offer.schema.json");
  assert.deepEqual(value.properties.dispatch_allowed, { const: false });
  assert.ok(value.properties.identity_status.enum.includes("unverified"));
  assert.ok(value.properties.capacity_status.enum.includes("unknown"));
  assert.ok(value.properties.data_policy.required.includes("external_upload_allowed"));
  assert.ok(value.properties.price.required.includes("free_quota_remaining"));
});

test("benchmark records separate measured runtime, cost and quality validation", async () => {
  const value = await schema("benchmark.schema.json");
  assert.ok(value.required.includes("gpu_model"));
  assert.ok(value.required.includes("vram_peak_mb"));
  assert.ok(value.required.includes("output_sha256"));
  assert.ok(value.properties.validation.properties.ffprobe.enum.includes("not_run"));
  assert.ok(value.properties.validation.properties.visual_quality.enum.includes("not_reviewed"));
  assert.ok(value.properties.cost.properties.actual_usd.minimum === 0);
});

test("production assets cannot enter verified vault state without validation and rights gates", async () => {
  const value = await schema("production-asset.schema.json");
  assert.ok(value.properties.vault_status.enum.includes("quarantined"));
  assert.ok(value.properties.rights_review.enum.includes("pending"));
  assert.ok(value.allOf.some(rule =>
    rule.if?.properties?.vault_status?.const === "verified" &&
    rule.then?.properties?.media_probe?.properties?.video_streams?.minItems === 1 &&
    rule.then?.required?.includes("output_file_ref")
  ));
});

test("registry schemas contain no remote schema references or Hugging Face source allowances", async () => {
  for (const name of ["model.schema.json", "compute-offer.schema.json", "benchmark.schema.json", "production-asset.schema.json"]) {
    const value = await schema(name);
    const serialized = JSON.stringify(value).toLowerCase();
    assert.ok(!serialized.includes('"$ref":"http'), name);
    assert.ok(!serialized.includes("huggingface.co"), name);
  }
});

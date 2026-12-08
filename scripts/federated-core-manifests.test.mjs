import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const schema = JSON.parse(await readFile(path.join(root, "schemas/federated-core-manifest-v1.schema.json"), "utf8"));
const manifestDir = path.join(root, "config/federated-cores");

function validate(value, rule, at="$") {
  const errors = [];
  if (rule.const !== undefined && value !== rule.const) errors.push(at+":const");
  if (rule.enum && !rule.enum.includes(value)) errors.push(at+":enum");
  if (rule.type) {
    const types = Array.isArray(rule.type) ? rule.type : [rule.type];
    const ok = types.some(type =>
      type === "object" ? value !== null && typeof value === "object" && !Array.isArray(value) :
      type === "array" ? Array.isArray(value) :
      type === "integer" ? Number.isInteger(value) :
      type === "number" ? typeof value === "number" && Number.isFinite(value) :
      type === "null" ? value === null :
      type === "string" ? typeof value === "string" :
      type === "boolean" ? typeof value === "boolean" : true
    );
    if (!ok) return [at+":type"];
  }
  if (typeof value === "string") {
    if (rule.minLength !== undefined && value.length < rule.minLength) errors.push(at+":minLength");
    if (rule.maxLength !== undefined && value.length > rule.maxLength) errors.push(at+":maxLength");
    if (rule.pattern && !(new RegExp(rule.pattern).test(value))) errors.push(at+":pattern");
  }
  if (typeof value === "number") {
    if (rule.minimum !== undefined && value < rule.minimum) errors.push(at+":minimum");
    if (rule.maximum !== undefined && value > rule.maximum) errors.push(at+":maximum");
  }
  if (Array.isArray(value)) {
    if (rule.minItems !== undefined && value.length < rule.minItems) errors.push(at+":minItems");
    if (rule.uniqueItems && new Set(value.map(item => JSON.stringify(item))).size !== value.length) errors.push(at+":uniqueItems");
    if (rule.items) value.forEach((item, i) => errors.push(...validate(item, rule.items, at+"["+i+"]")));
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of rule.required || []) if (!(key in value)) errors.push(at+"."+key+":required");
    for (const [key, child] of Object.entries(value)) {
      if (rule.properties?.[key]) errors.push(...validate(child, rule.properties[key], at+"."+key));
      else if (rule.additionalProperties === false) errors.push(at+"."+key+":additionalProperties");
    }
  }
  return errors;
}

const manifestFiles = (await readdir(manifestDir)).filter(name => name.endsWith(".json"));

test("proposed core manifest catalogue contains the expected seven declarations", () => {
  assert.deepEqual(manifestFiles.sort(), [
    "domain.core.template.json",
    "jarviser.core.json",
    "laminaria.resilience.json",
    "olamaq.execution.json",
    "rima.serendipity.json",
    "security.policy.json",
    "verification.evidence.json"
  ]);
});

for (const filename of manifestFiles) {
  test(filename+" conforms to the FMCIA manifest schema and remains proposed", async () => {
    const manifest = JSON.parse(await readFile(path.join(manifestDir, filename), "utf8"));
    assert.deepEqual(validate(manifest, schema), []);
    assert.equal(manifest.spec.lifecycle, "PROPOSED");
    assert.equal(manifest.spec.execution.correlationRequired, true);
    assert.ok(manifest.spec.permissions.prohibited.length > 0);
  });
}

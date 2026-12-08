import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MANIFEST_DIR = path.resolve(HERE, "../config/federated-cores");
const DEFAULT_SCHEMA_PATH = path.resolve(HERE, "../schemas/federated-core-manifest-v1.schema.json");

function validateNode(value, rule, at="$") {
  const errors = [];
  if (rule.const !== undefined && value !== rule.const) errors.push(at+":const");
  if (rule.enum && !rule.enum.includes(value)) errors.push(at+":enum");
  if (rule.type) {
    const types = Array.isArray(rule.type) ? rule.type : [rule.type];
    const valid = types.some(type =>
      type === "object" ? value !== null && typeof value === "object" && !Array.isArray(value) :
      type === "array" ? Array.isArray(value) :
      type === "integer" ? Number.isInteger(value) :
      type === "number" ? typeof value === "number" && Number.isFinite(value) :
      type === "null" ? value === null :
      type === "string" ? typeof value === "string" :
      type === "boolean" ? typeof value === "boolean" : false
    );
    if (!valid) return [at+":type"];
  }
  if (typeof value === "string") {
    if (rule.minLength !== undefined && value.length < rule.minLength) errors.push(at+":minLength");
    if (rule.maxLength !== undefined && value.length > rule.maxLength) errors.push(at+":maxLength");
    if (rule.pattern && !new RegExp(rule.pattern).test(value)) errors.push(at+":pattern");
    if (rule.format === "uri-reference" && value) {
      try { new URL(value, "https://trampillera.invalid"); } catch { errors.push(at+":format"); }
    }
  }
  if (typeof value === "number") {
    if (rule.minimum !== undefined && value < rule.minimum) errors.push(at+":minimum");
    if (rule.maximum !== undefined && value > rule.maximum) errors.push(at+":maximum");
  }
  if (Array.isArray(value)) {
    if (rule.minItems !== undefined && value.length < rule.minItems) errors.push(at+":minItems");
    if (rule.uniqueItems && new Set(value.map(item => JSON.stringify(item))).size !== value.length) errors.push(at+":uniqueItems");
    if (rule.items) value.forEach((item,index) => errors.push(...validateNode(item,rule.items,at+"["+index+"]")));
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const key of rule.required || []) if (!(key in value)) errors.push(at+"."+key+":required");
    for (const [key,child] of Object.entries(value)) {
      if (rule.properties?.[key]) errors.push(...validateNode(child,rule.properties[key],at+"."+key));
      else if (rule.additionalProperties === false) errors.push(at+"."+key+":additionalProperties");
    }
  }
  return errors;
}

export function validateFederatedCoreManifest(manifest, schema) {
  if (!schema || typeof schema !== "object") return ["schema_unavailable"];
  return validateNode(manifest,schema);
}

export async function loadProposedCoreManifests(options = {}) {
  const manifestDir = options.manifestDir || DEFAULT_MANIFEST_DIR;
  const schemaPath = options.schemaPath || DEFAULT_SCHEMA_PATH;
  const schema = JSON.parse(await readFile(schemaPath,"utf8"));
  const filenames = (await readdir(manifestDir,{withFileTypes:true}))
    .filter(entry => entry.isFile() && entry.name.endsWith(".json"))
    .map(entry => entry.name)
    .sort();
  const items = [];
  const seen = new Set();

  for (const filename of filenames) {
    let manifest;
    try {
      manifest = JSON.parse(await readFile(path.join(manifestDir,filename),"utf8"));
    } catch (error) {
      throw new Error("Invalid core manifest JSON: "+filename,{cause:error});
    }
    const errors = validateFederatedCoreManifest(manifest,schema);
    if (errors.length) throw new Error("Core manifest schema validation failed: "+filename+" ("+errors.join(", ")+")");
    if (manifest.spec.lifecycle !== "PROPOSED") {
      throw new Error("Static manifest cannot activate a core: "+filename);
    }
    if (seen.has(manifest.metadata.key)) throw new Error("Duplicate core key: "+manifest.metadata.key);
    seen.add(manifest.metadata.key);
    items.push(manifest);
  }

  return {
    registryMode:"DECLARATIVE_READ_ONLY",
    activationEnabled:false,
    count:items.length,
    items
  };
}

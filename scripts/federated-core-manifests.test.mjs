import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadProposedCoreManifests, validateFederatedCoreManifest } from "../app/federated-core-registry.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const schema = JSON.parse(await readFile(path.join(root, "schemas/federated-core-manifest-v1.schema.json"), "utf8"));
const manifestDir = path.join(root, "config/federated-cores");
const manifestFiles = (await readdir(manifestDir)).filter(name => name.endsWith(".json")).sort();

test("proposed core manifest catalogue contains twelve declarations", () => {
  assert.deepEqual(manifestFiles, [
    "dil.domain.json",
    "domain.core.template.json",
    "jarviser.core.json",
    "laminaria.resilience.json",
    "luximmo.domain.json",
    "maritime.domain.json",
    "media.domain.json",
    "olamaq.execution.json",
    "rima.serendipity.json",
    "security.policy.json",
    "verification.evidence.json",
    "webcodepath.domain.json"
  ]);
});

test("all proposed declarations validate against the checked-in schema", async () => {
  for (const filename of manifestFiles) {
    const manifest = JSON.parse(await readFile(path.join(manifestDir, filename), "utf8"));
    assert.deepEqual(validateFederatedCoreManifest(manifest,schema), [], filename);
    assert.equal(manifest.spec.lifecycle,"PROPOSED",filename);
    assert.equal(manifest.spec.execution.correlationRequired,true,filename);
    assert.ok(manifest.spec.permissions.prohibited.length>0,filename);
  }
});

test("read-only registry returns proposed declarations and cannot activate them", async () => {
  const registry = await loadProposedCoreManifests();
  assert.equal(registry.registryMode,"DECLARATIVE_READ_ONLY");
  assert.equal(registry.activationEnabled,false);
  assert.equal(registry.count,12);
  assert.ok(registry.items.every(item => item.spec.lifecycle==="PROPOSED"));
});

test("static manifest loader rejects activation through a file edit", async () => {
  const source = JSON.parse(await readFile(path.join(manifestDir,"rima.serendipity.json"),"utf8"));
  source.spec.lifecycle = "ENABLED";
  const temp = await mkdtemp(path.join(os.tmpdir(),"fmcia-manifest-"));
  try {
    await writeFile(path.join(temp,"rima.json"),JSON.stringify(source));
    await assert.rejects(
      loadProposedCoreManifests({manifestDir:temp}),
      /Static manifest cannot activate a core/
    );
  } finally {
    await rm(temp,{recursive:true,force:true});
  }
});

test("static manifest loader rejects duplicate stable core keys", async () => {
  const source = JSON.parse(await readFile(path.join(manifestDir,"rima.serendipity.json"),"utf8"));
  const temp = await mkdtemp(path.join(os.tmpdir(),"fmcia-duplicate-"));
  try {
    await writeFile(path.join(temp,"rima-a.json"),JSON.stringify(source));
    await writeFile(path.join(temp,"rima-b.json"),JSON.stringify(source));
    await assert.rejects(
      loadProposedCoreManifests({manifestDir:temp}),
      /Duplicate core key: rima.serendipity/
    );
  } finally {
    await rm(temp,{recursive:true,force:true});
  }
});

test("Control Plane exposes the registry only after administrator middleware", async () => {
  const server = await readFile(path.join(root,"app/server.js"),"utf8");
  const desk = await readFile(path.join(root,"app/public/control/index.html"),"utf8");
  const gate = server.indexOf('app.use("/api/control", requireAuth, requireAdmin)');
  const route = server.indexOf('app.get("/api/control/federated-cores"');
  assert.ok(gate>=0);
  assert.ok(route>gate);
  assert.match(server,/loadProposedCoreManifests/);
  assert.match(desk,/data-page="Federated Core Registry"/);
  assert.match(desk,/function renderFederatedCoreRegistry\(\)/);
  assert.match(desk,/request\(\x27\/federated-cores\x27\)/);
  assert.match(desk,/FMCIA target topology/);
  assert.match(desk,/LOGICAL LAYERS AND INTENDED BOUNDARIES|Logical layers and intended boundaries/);
  assert.match(desk,/PROVIDER\/MODEL POOL IS A SEPARATE LOWER-LEVEL ADAPTER|Provider\/model pool is a separate lower-level adapter/);
  assert.match(desk,/Lifecycle authority matrix/);
  assert.match(desk,/A core instance cannot change its own lifecycle/);
  assert.match(desk,/NO ACTIVATION CONTROLS/);
});

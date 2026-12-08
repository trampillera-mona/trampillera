import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateFederatedCoreManifest } from "../app/federated-core-registry.js";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const schema=JSON.parse(await readFile(path.join(root,"schemas/federated-core-runtime-state-v1.schema.json"),"utf8"));
const trustSchema=JSON.parse(await readFile(path.join(root,"schemas/federated-core-trust-record-v1.schema.json"),"utf8"));
const sample={
 apiVersion:"trampillera.io/core-runtime/v1",
 kind:"FederatedCoreRuntimeState",
 metadata:{coreKey:"rima.serendipity",instanceId:"rima-node-0000001",runtimeVersion:"0.1.0",environment:"STAGING",issuerId:"trampillera-core-issuer",sequence:1},
 spec:{
  lifecycle:"HEALTHY",
  health:{status:"PASS",checks:[{name:"process",status:"PASS",checkedAt:"2026-12-09T12:00:00.000Z"}]},
  observedAt:"2026-12-09T12:00:00.000Z",
  validUntil:"2026-12-09T12:01:00.000Z",
  capabilities:["research.synthesize"],
  resourceUsage:{activeJobs:0,maxConcurrentJobs:2,memoryBytes:1048576,cpuMillis:120}
 },
 attestation:{algorithm:"Ed25519",keyId:"rima-key-01",signature:"A".repeat(86)}
};

test("runtime-state schema declares an attested, short-lived, non-secret contract",()=>{
 assert.equal(schema.properties.apiVersion.const,"trampillera.io/core-runtime/v1");
 assert.equal(schema.additionalProperties,false);
 assert.ok(schema.required.includes("attestation"));
 assert.ok(schema.properties.spec.required.includes("validUntil"));
 assert.equal(schema.properties.attestation.properties.algorithm.const,"Ed25519");
 assert.equal(schema.properties.attestation.additionalProperties,false);
});

test("valid runtime-state example passes structural schema validation",()=>{
 assert.deepEqual(validateFederatedCoreManifest(sample,schema),[]);
 assert.ok(Date.parse(sample.spec.validUntil)>Date.parse(sample.spec.observedAt));
});

test("runtime-state rejects unrecognized core keys and additional credential fields",()=>{
 const badKey=JSON.parse(JSON.stringify(sample));
 badKey.metadata.coreKey="RIMA";
 assert.ok(validateFederatedCoreManifest(badKey,schema).some(error=>error.includes("metadata.coreKey:pattern")));
 const leaked=JSON.parse(JSON.stringify(sample));
 leaked.attestation.secret="never-store-secrets-here";
 assert.ok(validateFederatedCoreManifest(leaked,schema).some(error=>error.includes("attestation.secret:additionalProperties")));
});

test("runtime-state lifecycle cannot use PROPOSED as a heartbeat state",()=>{
 const invalid=JSON.parse(JSON.stringify(sample));
 invalid.spec.lifecycle="PROPOSED";
 assert.ok(validateFederatedCoreManifest(invalid,schema).some(error=>error.includes("spec.lifecycle:enum")));
});

test("trusted-key schema scopes public keys to one core, environment and capabilities",()=>{
 assert.equal(trustSchema.properties.algorithm.const,"Ed25519");
 assert.equal(trustSchema.additionalProperties,false);
 assert.ok(trustSchema.required.includes("coreKey"));
 assert.ok(trustSchema.required.includes("allowedEnvironments"));
 assert.ok(trustSchema.required.includes("capabilities"));
 assert.ok(trustSchema.required.includes("validUntil"));
 assert.equal(trustSchema.properties.publicKey.type,"string");
 assert.equal(trustSchema.properties.active.type,"boolean");
});

test("runtime-state rejects duplicate capabilities and non-positive sequence",()=>{
 const invalid=JSON.parse(JSON.stringify(sample));
 invalid.metadata.sequence=0;
 invalid.spec.capabilities=["research.synthesize","research.synthesize"];
 const errors=validateFederatedCoreManifest(invalid,schema);
 assert.ok(errors.some(error=>error.includes("metadata.sequence:minimum")));
 assert.ok(errors.some(error=>error.includes("spec.capabilities:uniqueItems")));
});

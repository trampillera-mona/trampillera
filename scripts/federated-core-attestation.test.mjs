import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { loadProposedCoreManifests } from "../app/federated-core-registry.js";
import { signRuntimeState, verifyRuntimeStateAttestation } from "../app/federated-core-attestation.js";

const registry=await loadProposedCoreManifests();
const manifest=registry.items.find(item=>item.metadata.key==="rima.serendipity");
const {publicKey,privateKey}=generateKeyPairSync("ed25519");
const trustRecord={
 keyId:"rima-test-key-01",
 algorithm:"Ed25519",
 issuerId:"trampillera-test-issuer",
 coreKey:"rima.serendipity",
 active:true,
 allowedEnvironments:["STAGING"],
 capabilities:["research.synthesize"],
 validFrom:"2026-12-09T11:00:00.000Z",
 validUntil:"2026-12-09T13:00:00.000Z",
 revokedAt:null,
 publicKey:publicKey.export({type:"spki",format:"pem"})
};
const now=Date.parse("2026-12-09T12:00:00.000Z");
function state(overrides={}) {
 return {
  apiVersion:"trampillera.io/core-runtime/v1",
  kind:"FederatedCoreRuntimeState",
  metadata:{coreKey:"rima.serendipity",instanceId:"rima-node-0000001",runtimeVersion:"0.1.0",environment:"STAGING",issuerId:"trampillera-test-issuer",sequence:1},
  spec:{
   lifecycle:"HEALTHY",
   health:{status:"PASS",checks:[{name:"process",status:"PASS",checkedAt:"2026-12-09T12:00:00.000Z"}]},
   observedAt:"2026-12-09T12:00:00.000Z",
   validUntil:"2026-12-09T12:01:00.000Z",
   capabilities:["research.synthesize"],
   resourceUsage:{activeJobs:0,maxConcurrentJobs:2,memoryBytes:1048576,cpuMillis:120}
  },
  attestation:{algorithm:"Ed25519",keyId:trustRecord.keyId},
  ...overrides
 };
}
function signed(overrides={}) {
 const value=state(overrides);
 return signRuntimeState(value,{privateKey,keyId:trustRecord.keyId});
}

test("Ed25519 runtime attestation verifies and only HEALTHY fresh states are dispatchable",()=>{
 const result=verifyRuntimeStateAttestation({state:signed(),manifest,trustRecord,lastSequence:0,now});
 assert.equal(result.valid,true);
 assert.equal(result.dispatchable,true);
 assert.deepEqual(result.errors,[]);
});

test("tampering with an attested runtime state invalidates its signature",()=>{
 const value=signed();
 value.spec.resourceUsage.activeJobs=1;
 const result=verifyRuntimeStateAttestation({state:value,manifest,trustRecord,now});
 assert.equal(result.valid,false);
 assert.ok(result.errors.includes("SIGNATURE_INVALID"));
});

test("runtime state rejects an untrusted issuer and inactive key",()=>{
 const value=signed();
 const wrongIssuer={...trustRecord,issuerId:"another-issuer"};
 assert.ok(verifyRuntimeStateAttestation({state:value,manifest,trustRecord:wrongIssuer,now}).errors.includes("ISSUER_NOT_TRUSTED"));
 assert.ok(verifyRuntimeStateAttestation({state:value,manifest,trustRecord:{...trustRecord,active:false},now}).errors.includes("TRUST_RECORD_INACTIVE"));
});

test("runtime state rejects replayed sequence numbers",()=>{
 const value=signed();
 const result=verifyRuntimeStateAttestation({state:value,manifest,trustRecord,lastSequence:1,now});
 assert.ok(result.errors.includes("SEQUENCE_REPLAY_OR_INVALID"));
});

test("runtime state rejects expired and future observations",()=>{
 const expired=signed({spec:{...state().spec,observedAt:"2026-12-09T11:00:00.000Z",validUntil:"2026-12-09T11:30:00.000Z"}});
 assert.ok(verifyRuntimeStateAttestation({state:expired,manifest,trustRecord,now}).errors.includes("RUNTIME_STATE_EXPIRED_OR_TTL_INVALID"));
 const future=signed({spec:{...state().spec,observedAt:"2026-12-09T12:05:00.000Z",validUntil:"2026-12-09T12:06:00.000Z"}});
 assert.ok(verifyRuntimeStateAttestation({state:future,manifest,trustRecord,now}).errors.includes("OBSERVATION_TIME_INVALID"));
});

test("runtime state cannot report capabilities outside the approved manifest",()=>{
 const value=signed({spec:{...state().spec,capabilities:["publish.content"]}});
 const result=verifyRuntimeStateAttestation({state:value,manifest,trustRecord,now});
 assert.ok(result.errors.includes("UNDECLARED_CAPABILITY_REPORTED"));
});

test("HEALTHY requires every mandatory probe to pass",()=>{
 const value=signed({spec:{...state().spec,health:{status:"PASS",checks:[{name:"database",status:"FAIL",checkedAt:"2026-12-09T12:00:00.000Z"}]}}});
 const result=verifyRuntimeStateAttestation({state:value,manifest,trustRecord,now});
 assert.ok(result.errors.includes("HEALTHY_STATE_WITH_FAILED_PROBES"));
});

test("trusted key cannot authorize another core, environment or capability scope",()=>{
 const value=signed();
 assert.ok(verifyRuntimeStateAttestation({state:value,manifest,trustRecord:{...trustRecord,coreKey:"olamaq.execution"},now}).errors.includes("TRUSTED_KEY_CORE_SCOPE_MISMATCH"));
 assert.ok(verifyRuntimeStateAttestation({state:value,manifest,trustRecord:{...trustRecord,allowedEnvironments:["PRODUCTION"]},now}).errors.includes("TRUSTED_KEY_ENVIRONMENT_SCOPE_DENIED"));
 assert.ok(verifyRuntimeStateAttestation({state:value,manifest,trustRecord:{...trustRecord,capabilities:["research.search"]},now}).errors.includes("TRUSTED_KEY_CAPABILITY_SCOPE_EXCEEDED"));
});

test("revoked or expired trusted keys are rejected",()=>{
 const value=signed();
 assert.ok(verifyRuntimeStateAttestation({state:value,manifest,trustRecord:{...trustRecord,revokedAt:"2026-12-09T11:59:00.000Z"},now}).errors.includes("TRUSTED_KEY_REVOKED_OR_INVALID"));
 assert.ok(verifyRuntimeStateAttestation({state:value,manifest,trustRecord:{...trustRecord,validUntil:"2026-12-09T11:59:00.000Z"},now}).errors.includes("TRUSTED_KEY_OUTSIDE_VALIDITY_WINDOW"));
});

test("HEALTHY state requires at least one passing probe and declared capabilities",()=>{
 const noChecks=signed({spec:{...state().spec,health:{status:"PASS",checks:[]}}});
 assert.ok(verifyRuntimeStateAttestation({state:noChecks,manifest,trustRecord,now}).errors.includes("HEALTHY_STATE_WITH_FAILED_PROBES"));
 const noCapabilities=signed({spec:{...state().spec,capabilities:[]}});
 assert.ok(verifyRuntimeStateAttestation({state:noCapabilities,manifest,trustRecord,now}).errors.includes("RUNTIME_CAPABILITIES_REQUIRED"));
});

test("DEGRADED can be attested but is never dispatchable",()=>{
 const value=signed({spec:{...state().spec,lifecycle:"DEGRADED",health:{status:"DEGRADED",checks:[{name:"provider",status:"DEGRADED",checkedAt:"2026-12-09T12:00:00.000Z"}]}}});
 const result=verifyRuntimeStateAttestation({state:value,manifest,trustRecord,now});
 assert.equal(result.valid,true);
 assert.equal(result.dispatchable,false);
});

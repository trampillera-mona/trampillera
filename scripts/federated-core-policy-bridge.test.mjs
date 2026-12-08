import test from "node:test";
import assert from "node:assert/strict";
import { loadProposedCoreManifests } from "../app/federated-core-registry.js";
import { resolveCoreCapability, authorizeCoreCapability } from "../app/federated-core-policy.js";
import { validateCoreBridgeEnvelope, authorizeCoreBridgeEnvelope } from "../app/federated-core-bridge.js";

const registry=await loadProposedCoreManifests();
const rima=registry.items.find(item=>item.metadata.key==="rima.serendipity");
const capability="research.synthesize";
const caller={
 id:"jarviser.service",
 allowedCoreKeys:["rima.serendipity"],
 grantedCapabilities:[capability],
 permissions:["core.registry.read","policy.evaluate"]
};
const healthy={ "rima.serendipity":{lifecycle:"HEALTHY"} };
const now=Date.parse("2026-12-09T12:00:00.000Z");
const envelope={
 version:"1.0",
 messageType:"REQUEST",
 senderCoreKey:"jarviser.coordination",
 targetCoreKey:"rima.serendipity",
 capability,
 correlationId:"corr-20261209-0001",
 deadlineAt:"2026-12-09T12:01:00.000Z",
 dataClassification:"INTERNAL",
 operation:"READ",
 payload:{query:"compare verified sources"}
};
const senderGrant={
 senderCoreKey:"jarviser.coordination",
 allowedTargets:["rima.serendipity"],
 capabilities:[capability],
 mutationCapabilities:[]
};

test("proposed manifests are never dispatchable, even with caller grants",()=>{
 const result=resolveCoreCapability({registry,capability,caller,now});
 assert.equal(result.status,"NO_ELIGIBLE_CORE");
 assert.ok(result.rejections.some(item=>item.reasons.includes("CORE_NOT_HEALTHY")));
});

test("healthy core still requires explicit caller core and capability grants",()=>{
 const noCore={...caller,allowedCoreKeys:[]};
 const result=resolveCoreCapability({registry,capability,caller:noCore,runtimeStates:healthy,now});
 assert.equal(result.status,"NO_ELIGIBLE_CORE");
 assert.ok(result.rejections.some(item=>item.reasons.includes("CALLER_NOT_GRANTED_CORE")));
});

test("healthy core resolves only when all grants and required permissions match",()=>{
 const result=resolveCoreCapability({registry,capability,caller,runtimeStates:healthy,now});
 assert.equal(result.status,"ELIGIBLE_CANDIDATES");
 assert.equal(result.candidates[0].coreKey,"rima.serendipity");
 assert.equal(authorizeCoreCapability({registry,coreKey:"rima.serendipity",capability,caller,runtimeStates:healthy,now}).allowed,true);
});

test("core authorization rejects undeclared capabilities",()=>{
 const result=authorizeCoreCapability({registry,coreKey:"rima.serendipity",capability:"publish.content",caller,runtimeStates:healthy,now});
 assert.equal(result.allowed,false);
});

test("expired runtime disable marker rejects a candidate",()=>{
 const result=resolveCoreCapability({registry,capability,caller,runtimeStates:{"rima.serendipity":{lifecycle:"HEALTHY",disabledAt:"2026-12-09T11:00:00.000Z"}},now});
 assert.equal(result.status,"NO_ELIGIBLE_CORE");
 assert.ok(result.rejections[0].reasons.includes("CORE_DISABLED"));
});

test("bridge envelope accepts a bounded read-only request",()=>{
 assert.deepEqual(validateCoreBridgeEnvelope(envelope,{now}),[]);
});

test("bridge envelope requires idempotency key for mutations",()=>{
 const mutation={...envelope,operation:"MUTATION"};
 assert.ok(validateCoreBridgeEnvelope(mutation,{now}).includes("IDEMPOTENCY_KEY_REQUIRED"));
});

test("bridge rejects malformed core identities, expired deadlines and oversized payloads",()=>{
 const badIdentity={...envelope,senderCoreKey:"not a core key"};
 assert.ok(validateCoreBridgeEnvelope(badIdentity,{now}).includes("SENDER_REQUIRED"));
 const expired={...envelope,deadlineAt:"2026-12-09T11:59:00.000Z"};
 assert.ok(validateCoreBridgeEnvelope(expired,{now}).includes("DEADLINE_EXPIRED_OR_INVALID"));
 const oversized={...envelope,payload:{blob:"x".repeat(70000)}};
 assert.ok(validateCoreBridgeEnvelope(oversized,{now}).includes("PAYLOAD_TOO_LARGE"));
});

test("receiver authorization is explicit and performs no execution",()=>{
 const result=authorizeCoreBridgeEnvelope({envelope,receiverManifest:rima,senderGrant,senderLifecycle:"HEALTHY",receiverLifecycle:"HEALTHY",now});
 assert.equal(result.allowed,true);
 assert.equal(result.executionPerformed,false);
 assert.equal(result.decision,"AUTHORIZED_FOR_RECEIVER_REVIEW");
});

test("receiver rejects unauthorized target and restricted data",()=>{
 const wrongTarget=authorizeCoreBridgeEnvelope({envelope:{...envelope,targetCoreKey:"olamaq.execution"},receiverManifest:rima,senderGrant,senderLifecycle:"HEALTHY",receiverLifecycle:"HEALTHY",now});
 assert.equal(wrongTarget.allowed,false);
 const restricted=authorizeCoreBridgeEnvelope({envelope:{...envelope,dataClassification:"RESTRICTED"},receiverManifest:rima,senderGrant,senderLifecycle:"HEALTHY",receiverLifecycle:"HEALTHY",now});
 assert.equal(restricted.allowed,false);
 assert.equal(restricted.reason,"DATA_CLASSIFICATION_DENIED");
});

test("bridge rejects a sender core that is not healthy",()=>{
 const result=authorizeCoreBridgeEnvelope({envelope,receiverManifest:rima,senderGrant,senderLifecycle:"DEGRADED",receiverLifecycle:"HEALTHY",now});
 assert.equal(result.allowed,false);
 assert.equal(result.reason,"SENDER_NOT_HEALTHY");
});

test("receiver rejects mutation without separate mutation grant",()=>{
 const mutation={...envelope,operation:"MUTATION",idempotencyKey:"idem-20261209-0001"};
 const result=authorizeCoreBridgeEnvelope({envelope:mutation,receiverManifest:rima,senderGrant,senderLifecycle:"HEALTHY",receiverLifecycle:"HEALTHY",now});
 assert.equal(result.allowed,false);
 assert.equal(result.reason,"MUTATION_NOT_GRANTED");
});

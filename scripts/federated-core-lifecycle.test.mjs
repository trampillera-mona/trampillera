import test from "node:test";
import assert from "node:assert/strict";
import { evaluateCoreLifecycleTransition, getCoreLifecycleTransitions } from "../app/federated-core-lifecycle.js";

const operator={kind:"OPERATOR",id:"platform-owner"};
const monitor={kind:"SYSTEM_HEALTH_MONITOR",id:"health-monitor"};
const core={kind:"CORE_INSTANCE",id:"rima-instance"};

test("Operator approval is required to register a proposed core",()=>{
 assert.equal(evaluateCoreLifecycleTransition({from:"PROPOSED",to:"REGISTERED",actor:operator,approvalRef:"CHG-2026-001"}).allowed,true);
 assert.equal(evaluateCoreLifecycleTransition({from:"PROPOSED",to:"REGISTERED",actor:operator}).reason,"APPROVAL_REFERENCE_REQUIRED");
});

test("a core instance cannot self-register or self-promote",()=>{
 const result=evaluateCoreLifecycleTransition({from:"PROPOSED",to:"REGISTERED",actor:core,approvalRef:"CHG-2026-002"});
 assert.equal(result.allowed,false);
 assert.equal(result.reason,"CORE_CANNOT_CHANGE_OWN_LIFECYCLE");
});

test("health monitor cannot approve configuration or activation",()=>{
 const result=evaluateCoreLifecycleTransition({from:"CONFIGURED",to:"ENABLED",actor:monitor,approvalRef:"CHG-2026-003"});
 assert.equal(result.allowed,false);
 assert.equal(result.reason,"OPERATOR_APPROVAL_REQUIRED");
});

test("HEALTHY requires a verified attestation from the health monitor",()=>{
 assert.equal(evaluateCoreLifecycleTransition({from:"ENABLED",to:"HEALTHY",actor:monitor}).reason,"VERIFIED_ATTESTATION_REQUIRED");
 assert.equal(evaluateCoreLifecycleTransition({from:"ENABLED",to:"HEALTHY",actor:monitor,attestationVerified:true}).allowed,true);
});

test("DEGRADED and FAILED health outcomes require the health monitor",()=>{
 assert.equal(evaluateCoreLifecycleTransition({from:"HEALTHY",to:"DEGRADED",actor:monitor,attestationVerified:true}).allowed,true);
 assert.equal(evaluateCoreLifecycleTransition({from:"HEALTHY",to:"FAILED",actor:operator,approvalRef:"CHG-2026-004"}).reason,"HEALTH_MONITOR_REQUIRED");
});

test("recovery from FAILED or DISABLED requires Operator approval",()=>{
 assert.equal(evaluateCoreLifecycleTransition({from:"FAILED",to:"CONFIGURED",actor:operator,approvalRef:"CHG-2026-005"}).allowed,true);
 assert.equal(evaluateCoreLifecycleTransition({from:"DISABLED",to:"CONFIGURED",actor:monitor,attestationVerified:true}).reason,"OPERATOR_APPROVAL_REQUIRED");
});

test("retirement is Operator-controlled and terminal",()=>{
 assert.equal(evaluateCoreLifecycleTransition({from:"HEALTHY",to:"RETIRED",actor:operator,approvalRef:"CHG-2026-006"}).allowed,true);
 assert.equal(evaluateCoreLifecycleTransition({from:"RETIRED",to:"CONFIGURED",actor:operator,approvalRef:"CHG-2026-007"}).reason,"RETIRED_IS_TERMINAL");
});

test("unsupported transitions and unknown states fail closed",()=>{
 assert.equal(evaluateCoreLifecycleTransition({from:"PROPOSED",to:"HEALTHY",actor:monitor,attestationVerified:true}).reason,"TRANSITION_NOT_ALLOWED");
 assert.equal(evaluateCoreLifecycleTransition({from:"UNKNOWN",to:"HEALTHY",actor:monitor,attestationVerified:true}).reason,"UNKNOWN_LIFECYCLE_STATE");
});

test("every lifecycle state has an explicit transition list",()=>{
 const map=getCoreLifecycleTransitions();
 assert.deepEqual(Object.keys(map).sort(),["CONFIGURED","DEGRADED","DISABLED","ENABLED","FAILED","HEALTHY","PROPOSED","REGISTERED","RETIRED"].sort());
 assert.deepEqual(map.RETIRED,[]);
});

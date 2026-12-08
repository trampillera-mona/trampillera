const TRANSITIONS={
 PROPOSED:new Set(["REGISTERED","RETIRED"]),
 REGISTERED:new Set(["CONFIGURED","DISABLED","RETIRED"]),
 CONFIGURED:new Set(["ENABLED","DISABLED","RETIRED"]),
 ENABLED:new Set(["HEALTHY","DEGRADED","FAILED","DISABLED","RETIRED"]),
 HEALTHY:new Set(["DEGRADED","FAILED","DISABLED","RETIRED"]),
 DEGRADED:new Set(["HEALTHY","FAILED","DISABLED","RETIRED"]),
 FAILED:new Set(["CONFIGURED","DISABLED","RETIRED"]),
 DISABLED:new Set(["CONFIGURED","RETIRED"]),
 RETIRED:new Set()
};
const OPERATOR_TARGETS=new Set(["REGISTERED","CONFIGURED","ENABLED","DISABLED","RETIRED"]);
const HEALTH_TARGETS=new Set(["HEALTHY","DEGRADED","FAILED"]);

export function evaluateCoreLifecycleTransition({from,to,actor,approvalRef,attestationVerified=false}={}) {
 if (!Object.prototype.hasOwnProperty.call(TRANSITIONS,from)||!Object.prototype.hasOwnProperty.call(TRANSITIONS,to)) {
  return {allowed:false,reason:"UNKNOWN_LIFECYCLE_STATE"};
 }
 if (!TRANSITIONS[from].has(to)) return {allowed:false,reason:from==="RETIRED"?"RETIRED_IS_TERMINAL":"TRANSITION_NOT_ALLOWED"};
 if (!actor||typeof actor.id!=="string"||!actor.id.trim()) return {allowed:false,reason:"ACTOR_IDENTITY_REQUIRED"};
 if (OPERATOR_TARGETS.has(to)) {
  if (actor.kind!=="OPERATOR") return {allowed:false,reason:"OPERATOR_APPROVAL_REQUIRED"};
  if (typeof approvalRef!=="string"||approvalRef.trim().length<4) return {allowed:false,reason:"APPROVAL_REFERENCE_REQUIRED"};
 }
 if (HEALTH_TARGETS.has(to)) {
  if (actor.kind!=="SYSTEM_HEALTH_MONITOR") return {allowed:false,reason:"HEALTH_MONITOR_REQUIRED"};
  if (attestationVerified!==true) return {allowed:false,reason:"VERIFIED_ATTESTATION_REQUIRED"};
 }
 if (actor.kind==="CORE_INSTANCE") return {allowed:false,reason:"CORE_CANNOT_CHANGE_OWN_LIFECYCLE"};
 return {allowed:true,from,to,actorId:actor.id,decision:"TRANSITION_AUTHORIZED_FOR_PERSISTENCE",executionPerformed:false};
}

export function getCoreLifecycleTransitions() {
 return Object.fromEntries(Object.entries(TRANSITIONS).map(([state,next])=>[state,[...next]]));
}

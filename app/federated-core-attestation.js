import { sign, verify } from "node:crypto";

const SIGNATURE_RE=/^[A-Za-z0-9_-]{86}$/;
const LIFECYCLE=new Set(["REGISTERED","CONFIGURED","ENABLED","HEALTHY","DEGRADED","FAILED","DISABLED","RETIRED"]);

function canonical(value) {
  if (Array.isArray(value)) return "["+value.map(canonical).join(",")+"]";
  if (value && typeof value==="object") {
    return "{"+Object.keys(value).sort().map(key=>JSON.stringify(key)+":"+canonical(value[key])).join(",")+"}";
  }
  return JSON.stringify(value);
}

function unsignedState(state) {
  const copy={...state,attestation:{...state.attestation}};
  delete copy.attestation.signature;
  return copy;
}

export function signRuntimeState(state,{privateKey,keyId}={}) {
  if (!state||typeof state!=="object"||!state.attestation||!privateKey||typeof keyId!=="string"||!keyId) {
    throw new TypeError("Runtime state, private key, and key ID are required.");
  }
  const unsigned={...state,attestation:{...state.attestation,algorithm:"Ed25519",keyId}};
  delete unsigned.attestation.signature;
  const signature=sign(null,Buffer.from(canonical(unsigned)),privateKey).toString("base64url");
  return {...unsigned,attestation:{...unsigned.attestation,signature}};
}

export function verifyRuntimeStateAttestation({
 state,manifest,trustRecord,lastSequence=0,now=Date.now(),maxTtlMs=300000,clockSkewMs=30000
}={}) {
 const errors=[];
 if (!state||typeof state!=="object"||!state.metadata||!state.spec||!state.attestation) return {valid:false,dispatchable:false,errors:["RUNTIME_STATE_REQUIRED"]};
 if (state.apiVersion!=="trampillera.io/core-runtime/v1"||state.kind!=="FederatedCoreRuntimeState") errors.push("RUNTIME_STATE_VERSION_INVALID");
 if (!manifest||manifest.metadata?.key!==state.metadata.coreKey) errors.push("CORE_IDENTITY_MISMATCH");
 if (!LIFECYCLE.has(state.spec.lifecycle)) errors.push("LIFECYCLE_INVALID");
 if (!trustRecord||trustRecord.active!==true) errors.push("TRUST_RECORD_INACTIVE");
 if (trustRecord?.keyId!==state.attestation.keyId) errors.push("KEY_ID_NOT_TRUSTED");
 if (trustRecord?.algorithm!=="Ed25519") errors.push("TRUSTED_KEY_ALGORITHM_INVALID");
 if (trustRecord?.issuerId!==state.metadata.issuerId) errors.push("ISSUER_NOT_TRUSTED");
 if (trustRecord?.coreKey!==state.metadata.coreKey) errors.push("TRUSTED_KEY_CORE_SCOPE_MISMATCH");
 if (!Array.isArray(trustRecord?.allowedEnvironments)||!trustRecord.allowedEnvironments.includes(state.metadata.environment)) errors.push("TRUSTED_KEY_ENVIRONMENT_SCOPE_DENIED");
 const keyValidFrom=Date.parse(trustRecord?.validFrom);
 const keyValidUntil=Date.parse(trustRecord?.validUntil);
 if (!Number.isFinite(keyValidFrom)||keyValidFrom>now||!Number.isFinite(keyValidUntil)||keyValidUntil<=now) errors.push("TRUSTED_KEY_OUTSIDE_VALIDITY_WINDOW");
 if (trustRecord?.revokedAt!==null && trustRecord?.revokedAt!==undefined) {
  const revokedAt=Date.parse(trustRecord.revokedAt);
  if (!Number.isFinite(revokedAt)||revokedAt<=now) errors.push("TRUSTED_KEY_REVOKED_OR_INVALID");
 }
 if (state.attestation.algorithm!=="Ed25519"||!SIGNATURE_RE.test(state.attestation.signature||"")) errors.push("ATTESTATION_FORMAT_INVALID");
 const observedAt=Date.parse(state.spec.observedAt);
 const validUntil=Date.parse(state.spec.validUntil);
 if (!Number.isFinite(observedAt)||observedAt>now+clockSkewMs) errors.push("OBSERVATION_TIME_INVALID");
 if (!Number.isFinite(validUntil)||validUntil<=now||validUntil<=observedAt||validUntil-observedAt>maxTtlMs) errors.push("RUNTIME_STATE_EXPIRED_OR_TTL_INVALID");
 if (typeof state.metadata.instanceId!=="string"||state.metadata.instanceId.length<8||state.metadata.instanceId.length>128) errors.push("INSTANCE_ID_INVALID");
 if (!Number.isSafeInteger(state.metadata.sequence)||state.metadata.sequence<1||state.metadata.sequence<=lastSequence) errors.push("SEQUENCE_REPLAY_OR_INVALID");
 const declared=new Set(Array.isArray(manifest?.spec?.capabilities)?manifest.spec.capabilities:[]);
 const reported=Array.isArray(state.spec.capabilities)?state.spec.capabilities:[];
 if (!Array.isArray(state.spec.capabilities)||reported.length===0) errors.push("RUNTIME_CAPABILITIES_REQUIRED");
 if (reported.some(capability=>!declared.has(capability))) errors.push("UNDECLARED_CAPABILITY_REPORTED");
 const trustedCapabilities=new Set(Array.isArray(trustRecord?.capabilities)?trustRecord.capabilities:[]);
 if (reported.some(capability=>!trustedCapabilities.has(capability))) errors.push("TRUSTED_KEY_CAPABILITY_SCOPE_EXCEEDED");
 if (state.spec.lifecycle==="HEALTHY") {
  if (state.spec.health?.status!=="PASS"||!Array.isArray(state.spec.health?.checks)||state.spec.health.checks.length===0||state.spec.health.checks.some(check=>check.status!=="PASS")) errors.push("HEALTHY_STATE_WITH_FAILED_PROBES");
 }
 if (!errors.length) {
  try {
   const signature=Buffer.from(state.attestation.signature,"base64url");
   const valid=verify(null,Buffer.from(canonical(unsignedState(state))),trustRecord.publicKey,signature);
   if (!valid) errors.push("SIGNATURE_INVALID");
  } catch {
   errors.push("SIGNATURE_VERIFICATION_FAILED");
  }
 }
 const valid=errors.length===0;
 return {
  valid,
  dispatchable:valid&&state.spec.lifecycle==="HEALTHY",
  coreKey:state.metadata.coreKey,
  instanceId:state.metadata.instanceId,
  sequence:state.metadata.sequence,
  lifecycle:state.spec.lifecycle,
  errors
 };
}

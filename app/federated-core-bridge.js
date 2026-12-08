const CLASSIFICATIONS=new Set(["PUBLIC","INTERNAL","CONFIDENTIAL","RESTRICTED"]);
const MESSAGE_TYPES=new Set(["REQUEST","RESPONSE","EVENT"]);
const OPERATIONS=new Set(["READ","MUTATION","PLAN"]);
const ID_RE=/^[a-zA-Z0-9][a-zA-Z0-9._:-]{7,127}$/;
const CORE_KEY_RE=/^[a-z][a-z0-9]*(?:\\.[a-z0-9-]+)+$/;

export function validateCoreBridgeEnvelope(envelope,{now=Date.now(),maxPayloadBytes=65536}={}) {
  const errors=[];
  if (!envelope||typeof envelope!=="object"||Array.isArray(envelope)) return ["ENVELOPE_OBJECT_REQUIRED"];
  if (envelope.version!=="1.0") errors.push("UNSUPPORTED_VERSION");
  if (!MESSAGE_TYPES.has(envelope.messageType)) errors.push("INVALID_MESSAGE_TYPE");
  if (typeof envelope.senderCoreKey!=="string"||!CORE_KEY_RE.test(envelope.senderCoreKey)) errors.push("SENDER_REQUIRED");
  if (typeof envelope.targetCoreKey!=="string"||!CORE_KEY_RE.test(envelope.targetCoreKey)) errors.push("TARGET_REQUIRED");
  if (typeof envelope.capability!=="string"||!/^([a-z][a-z0-9]*)(\.[a-z0-9-]+)+$/.test(envelope.capability)) errors.push("INVALID_CAPABILITY");
  if (typeof envelope.correlationId!=="string"||!ID_RE.test(envelope.correlationId)) errors.push("INVALID_CORRELATION_ID");
  if (typeof envelope.deadlineAt!=="string"||!Number.isFinite(Date.parse(envelope.deadlineAt))||Date.parse(envelope.deadlineAt)<=now) errors.push("DEADLINE_EXPIRED_OR_INVALID");
  if (!CLASSIFICATIONS.has(envelope.dataClassification)) errors.push("INVALID_DATA_CLASSIFICATION");
  if (!OPERATIONS.has(envelope.operation)) errors.push("INVALID_OPERATION");
  if (envelope.operation==="MUTATION" && (typeof envelope.idempotencyKey!=="string"||!ID_RE.test(envelope.idempotencyKey))) errors.push("IDEMPOTENCY_KEY_REQUIRED");
  if (envelope.payload===undefined) errors.push("PAYLOAD_REQUIRED");
  else {
    let size;
    try { size=Buffer.byteLength(JSON.stringify(envelope.payload),"utf8"); } catch { size=Infinity; }
    if (size>maxPayloadBytes) errors.push("PAYLOAD_TOO_LARGE");
  }
  return errors;
}

export function authorizeCoreBridgeEnvelope({envelope,receiverManifest,senderGrant,senderLifecycle,receiverLifecycle,now=Date.now()}={}) {
  const errors=validateCoreBridgeEnvelope(envelope,{now});
  if (errors.length) return {allowed:false,reason:"INVALID_ENVELOPE",errors};
  if (!receiverManifest||receiverManifest.metadata?.key!==envelope.targetCoreKey) return {allowed:false,reason:"TARGET_IDENTITY_MISMATCH"};
  if (receiverLifecycle!=="HEALTHY") return {allowed:false,reason:"RECEIVER_NOT_HEALTHY"};
  if (!(receiverManifest.spec?.capabilities||[]).includes(envelope.capability)) return {allowed:false,reason:"RECEIVER_CAPABILITY_NOT_DECLARED"};
  if (!senderGrant||senderGrant.senderCoreKey!==envelope.senderCoreKey) return {allowed:false,reason:"SENDER_IDENTITY_MISMATCH"};
  if (senderLifecycle!=="HEALTHY") return {allowed:false,reason:"SENDER_NOT_HEALTHY"};
  if (!Array.isArray(senderGrant.allowedTargets)||!senderGrant.allowedTargets.includes(envelope.targetCoreKey)) return {allowed:false,reason:"TARGET_NOT_GRANTED"};
  if (!Array.isArray(senderGrant.capabilities)||!senderGrant.capabilities.includes(envelope.capability)) return {allowed:false,reason:"SENDER_CAPABILITY_NOT_GRANTED"};
  if (envelope.operation==="MUTATION" && (!Array.isArray(senderGrant.mutationCapabilities)||!senderGrant.mutationCapabilities.includes(envelope.capability))) return {allowed:false,reason:"MUTATION_NOT_GRANTED"};
  if (envelope.dataClassification==="RESTRICTED" && senderGrant.allowRestricted!==true) return {allowed:false,reason:"DATA_CLASSIFICATION_DENIED"};
  return {allowed:true,decision:"AUTHORIZED_FOR_RECEIVER_REVIEW",executionPerformed:false};
}

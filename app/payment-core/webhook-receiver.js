import { hashWebhookPayload, verifyProviderWebhook } from "./webhook-gateway.js";

const PROVIDERS = new Set(["btcpay", "lnbits", "opennode"]);

function inspectJsonEventType(rawBody) {
  try {
    const value = JSON.parse(rawBody.toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { valid: false, eventType: "UNCLASSIFIED" };
    }
    // Store the provider-supplied type as opaque metadata only; do not infer business meaning.
    const candidate = typeof value.type === "string" ? value.type : "";
    const eventType = /^[A-Za-z][A-Za-z0-9_.:-]{0,99}$/.test(candidate)
      ? candidate
      : "UNCLASSIFIED";
    return { valid: true, eventType };
  } catch {
    return { valid: false, eventType: "UNCLASSIFIED" };
  }
}

export async function receiveWebhook(pool, { providerId, rawBody, headers = {}, verifiers } = {}) {
  if (!PROVIDERS.has(providerId)) {
    throw Object.assign(new Error("Unknown webhook provider."), { code: "UNKNOWN_PROVIDER" });
  }
  if (!Buffer.isBuffer(rawBody) || rawBody.length === 0 || rawBody.length > 128 * 1024) {
    throw Object.assign(new Error("Webhook body must be a non-empty Buffer up to 128 KiB."), { code: "INVALID_WEBHOOK_BODY" });
  }

  const payloadSha256 = hashWebhookPayload(rawBody);
  const eventId = `sha256:${payloadSha256}`;
  const envelope = inspectJsonEventType(rawBody);
  const verificationHeaders = { ...headers, "x-event-id": eventId };
  const verification = verifiers
    ? verifyProviderWebhook(providerId, rawBody, verificationHeaders, verifiers)
    : verifyProviderWebhook(providerId, rawBody, verificationHeaders);
  const verified = verification.verified === true;
  const accepted = verified && envelope.valid;
  const status = accepted ? "RECEIVED" : "REJECTED";
  const rejectionCode = !envelope.valid ? "INVALID_JSON_ENVELOPE" : (verification.rejectionCode || "");
  const stored = await pool.query(
    `INSERT INTO payment_webhook_inbox(provider_id, external_event_id, payload_sha256, signature_verified, status, rejection_code, event_type)
     VALUES($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT(provider_id, external_event_id) DO NOTHING
     RETURNING id`,
    [providerId, eventId, payloadSha256, verified, status, rejectionCode, envelope.eventType]
  );

  return {
    accepted: true,
    duplicate: stored.rowCount === 0,
    verification: verified ? "VERIFIED" : "REJECTED",
    inboxStatus: status,
    eventType: envelope.eventType,
    rejectionCode,
    paymentStateChanged: false,
    processing: "NOT_IMPLEMENTED"
  };
}

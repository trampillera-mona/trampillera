import { hashWebhookPayload, verifyProviderWebhook } from "./webhook-gateway.js";

const PROVIDERS = new Set(["btcpay", "lnbits", "opennode"]);

export async function receiveWebhook(pool, { providerId, rawBody, headers = {}, verifiers } = {}) {
  if (!PROVIDERS.has(providerId)) {
    throw Object.assign(new Error("Unknown webhook provider."), { code: "UNKNOWN_PROVIDER" });
  }
  if (!Buffer.isBuffer(rawBody) || rawBody.length === 0 || rawBody.length > 128 * 1024) {
    throw Object.assign(new Error("Webhook body must be a non-empty Buffer up to 128 KiB."), { code: "INVALID_WEBHOOK_BODY" });
  }

  const payloadSha256 = hashWebhookPayload(rawBody);
  const eventId = `sha256:${payloadSha256}`;
  const verificationHeaders = { ...headers, "x-event-id": eventId };
  const verification = verifiers
    ? verifyProviderWebhook(providerId, rawBody, verificationHeaders, verifiers)
    : verifyProviderWebhook(providerId, rawBody, verificationHeaders);
  const verified = verification.verified === true;
  const status = verified ? "RECEIVED" : "REJECTED";
  const stored = await pool.query(
    `INSERT INTO payment_webhook_inbox(provider_id, external_event_id, payload_sha256, signature_verified, status, rejection_code)
     VALUES($1, $2, $3, $4, $5, $6)
     ON CONFLICT(provider_id, external_event_id) DO NOTHING
     RETURNING id`,
    [providerId, eventId, payloadSha256, verified, status, verification.rejectionCode || ""]
  );

  return {
    accepted: true,
    duplicate: stored.rowCount === 0,
    verification: verified ? "VERIFIED" : "REJECTED",
    inboxStatus: status,
    paymentStateChanged: false,
    processing: "NOT_IMPLEMENTED"
  };
}

import { assertPaymentTransition } from "./state-machine.js";
import { isVerifiedWebhookEvidence } from "./webhook-gateway.js";

export async function transitionPayment(pool, {
  paymentId,
  toStatus,
  source,
  externalEventId = "",
  providerId = null,
  payloadSha256 = "",
  verification = {},
  details = {}
}) {
  if (!["STATE_ENGINE", "WEBHOOK", "RECONCILIATION", "ADMIN"].includes(source)) {
    throw Object.assign(new Error("Invalid payment transition source."), { code: "INVALID_PAYMENT_SOURCE" });
  }

  if (toStatus === "PAID" && !(
    source === "WEBHOOK" &&
    isVerifiedWebhookEvidence(verification) &&
    providerId === verification.providerId &&
    externalEventId === verification.eventId &&
    payloadSha256 === verification.payloadSha256
  )) {
    throw Object.assign(new Error("PAID requires verifier-issued evidence matching the exact provider, event ID and payload hash being recorded."), {
      code: "PAYMENT_CONFIRMATION_SOURCE_REQUIRED"
    });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT * FROM payment_intents WHERE id=$1 FOR UPDATE", [paymentId]);
    if (!found.rowCount) {
      throw Object.assign(new Error("Payment intent not found."), { code: "PAYMENT_NOT_FOUND" });
    }

    const payment = found.rows[0];

    // A valid webhook from one provider must never settle another provider's intent.
    if (toStatus === "PAID" && payment.provider_id !== providerId) {
      throw Object.assign(new Error("Verified webhook provider does not match the payment intent provider."), {
        code: "PAYMENT_PROVIDER_MISMATCH"
      });
    }

    if (externalEventId) {
      const duplicate = await client.query(
        "SELECT id FROM payment_events WHERE source=$1 AND provider_id IS NOT DISTINCT FROM $2 AND external_event_id=$3",
        [source, providerId, externalEventId]
      );
      if (duplicate.rowCount) {
        await client.query("COMMIT");
        return { item: payment, duplicate: true };
      }
    }

    assertPaymentTransition(payment.status, toStatus, source, verification);
    const updated = await client.query(
      "UPDATE payment_intents SET status=$2,updated_at=NOW() WHERE id=$1 RETURNING *",
      [paymentId, toStatus]
    );
    await client.query(
      "INSERT INTO payment_events(payment_id,event_type,from_status,to_status,source,provider_id,external_event_id,payload_sha256,details) VALUES($1,'PAYMENT_STATUS_CHANGED',$2,$3,$4,$5,$6,$7,$8::jsonb)",
      [paymentId, payment.status, toStatus, source, providerId, externalEventId, payloadSha256, JSON.stringify(details)]
    );
    await client.query("COMMIT");
    return { item: updated.rows[0], duplicate: false };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

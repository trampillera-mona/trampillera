import { createHash, randomUUID } from "node:crypto";
import { createBTCPayInvoice } from "../payment-providers/adapters/btcpay.js";
import { canTransitionPayment } from "./state-machine.js";
import { normalizeBaseUrl } from "../payment-providers/http.js";

function fingerprint(intent) {
  return createHash("sha256").update(JSON.stringify({
    paymentId: intent.id,
    providerId: intent.provider_id,
    merchantOrderId: intent.merchant_order_id,
    amountMinor: String(intent.amount_minor),
    currency: String(intent.currency).trim()
  })).digest("hex");
}

export async function createProviderInvoice(pool, paymentId, { env = process.env, fetchImpl = fetch } = {}) {
  if (!env.BTCPAY_SERVER_URL || !env.BTCPAY_API_KEY || !env.BTCPAY_STORE_ID) {
    throw Object.assign(new Error("BTCPay Server URL, API key and Store ID must be configured before invoice creation."), { code: "NOT_CONFIGURED" });
  }
  normalizeBaseUrl(env.BTCPAY_SERVER_URL);
  const client = await pool.connect();
  let intent;
  let attempt;
  let requestFingerprint;
  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT id,merchant_order_id,provider_id,amount_minor,currency,status,provider_reference FROM payment_intents WHERE id=$1 FOR UPDATE",
      [paymentId]
    );
    if (!found.rowCount) throw Object.assign(new Error("Payment intent not found."), { code: "PAYMENT_NOT_FOUND" });
    intent = found.rows[0];
    if (intent.provider_id !== "btcpay") {
      throw Object.assign(new Error("Invoice creation is not enabled for this provider in the current phase."), { code: "PROVIDER_INVOICE_UNSUPPORTED" });
    }
    if (intent.provider_reference) {
      const existing = await client.query(
        "SELECT id,status,provider_reference,checkout_url,error_code FROM payment_provider_invoice_attempts WHERE payment_id=$1",
        [paymentId]
      );
      if (existing.rowCount && existing.rows[0].status === "CREATED") {
        await client.query("COMMIT");
        return { item: existing.rows[0], reused: true };
      }
      throw Object.assign(new Error("A provider reference already exists or requires manual resolution."), { code: "PROVIDER_INVOICE_ALREADY_EXISTS" });
    }
    requestFingerprint = fingerprint(intent);
    const existing = await client.query(
      "SELECT id,status,provider_reference,checkout_url,error_code,request_fingerprint FROM payment_provider_invoice_attempts WHERE payment_id=$1 FOR UPDATE",
      [paymentId]
    );
    if (existing.rowCount) {
      const row = existing.rows[0];
      if (row.request_fingerprint !== requestFingerprint) {
        throw Object.assign(new Error("Stored invoice attempt does not match the current payment intent."), { code: "INVOICE_ATTEMPT_CONFLICT" });
      }
      if (row.status === "CREATED") {
        await client.query("COMMIT");
        return { item: row, reused: true };
      }
      throw Object.assign(new Error("A previous provider invoice attempt is unresolved or failed. Automatic retry is disabled to prevent duplicate invoices."), {
        code: row.status === "UNKNOWN" || row.status === "CREATING" ? "PROVIDER_INVOICE_OUTCOME_UNKNOWN" : "PROVIDER_INVOICE_RETRY_DISABLED"
      });
    }
    if (intent.status !== "CREATED") {
      throw Object.assign(new Error("Only a newly created payment intent can start provider invoice creation."), { code: "PAYMENT_NOT_CREATABLE" });
    }
    attempt = {
      id: randomUUID(),
      payment_id: paymentId,
      provider_id: intent.provider_id,
      status: "CREATING",
      request_fingerprint: requestFingerprint
    };
    await client.query(
      "INSERT INTO payment_provider_invoice_attempts(id,payment_id,provider_id,status,request_fingerprint) VALUES($1,$2,$3,'CREATING',$4)",
      [attempt.id, paymentId, intent.provider_id, requestFingerprint]
    );
    await client.query(
      "INSERT INTO payment_events(payment_id,event_type,from_status,to_status,source,details) VALUES($1,'PROVIDER_INVOICE_CREATE_STARTED',$2,$2,'ORCHESTRATOR',$3::jsonb)",
      [paymentId, intent.status, JSON.stringify({ providerId: intent.provider_id, attemptId: attempt.id })]
    );
    await client.query("COMMIT");
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch {}
    throw error;
  } finally {
    client.release();
  }

  let created;
  try {
    created = await createBTCPayInvoice({
      serverUrl: env.BTCPAY_SERVER_URL || "",
      apiKey: env.BTCPAY_API_KEY || "",
      storeId: env.BTCPAY_STORE_ID || ""
    }, intent, { fetchImpl });
  } catch (error) {
    const definitive = ["NOT_CONFIGURED", "INVALID_PROVIDER_AMOUNT", "INVALID_PAYMENT_INTENT", "AUTHENTICATION_FAILED", "PERMISSION_DENIED", "PROVIDER_REQUEST_REJECTED"].includes(error.code);
    const uncertain = !definitive;
    const status = uncertain ? "UNKNOWN" : "FAILED";
    await pool.query(
      "UPDATE payment_provider_invoice_attempts SET status=$2,error_code=$3,updated_at=NOW() WHERE id=$1 AND status='CREATING'",
      [attempt.id, status, typeof error.code === "string" ? error.code : "PROVIDER_REQUEST_FAILED"]
    );
    await pool.query(
      "INSERT INTO payment_events(payment_id,event_type,from_status,to_status,source,details) VALUES($1,$2,$3,$3,'ORCHESTRATOR',$4::jsonb)",
      [paymentId, uncertain ? "PROVIDER_INVOICE_OUTCOME_UNKNOWN" : "PROVIDER_INVOICE_CREATE_FAILED", intent.status, JSON.stringify({ providerId: intent.provider_id, attemptId: attempt.id, errorCode: typeof error.code === "string" ? error.code : "PROVIDER_REQUEST_FAILED" })]
    );
    throw Object.assign(new Error(uncertain
      ? "Provider invoice creation outcome is unknown. Do not retry automatically; verify the provider dashboard first."
      : "Provider rejected invoice creation. Automatic retry is disabled in this phase."), {
      code: uncertain ? "PROVIDER_INVOICE_OUTCOME_UNKNOWN" : "PROVIDER_INVOICE_CREATE_FAILED"
    });
  }

  const finalClient = await pool.connect();
  try {
    await finalClient.query("BEGIN");
    const current = await finalClient.query("SELECT status,provider_reference FROM payment_intents WHERE id=$1 FOR UPDATE", [paymentId]);
    if (!current.rowCount || current.rows[0].provider_reference) {
      throw Object.assign(new Error("Payment intent changed while provider invoice was being created."), { code: "PAYMENT_INTENT_CHANGED" });
    }
    if (!canTransitionPayment(current.rows[0].status, "PENDING")) {
      throw Object.assign(new Error("Payment intent cannot enter PENDING after invoice creation."), { code: "INVALID_PAYMENT_TRANSITION" });
    }
    await finalClient.query(
      "UPDATE payment_provider_invoice_attempts SET status='CREATED',provider_reference=$2,checkout_url=$3,updated_at=NOW() WHERE id=$1 AND status='CREATING'",
      [attempt.id, created.invoiceId, created.checkoutUrl]
    );
    await finalClient.query(
      "UPDATE payment_intents SET provider_reference=$2,status='PENDING',updated_at=NOW() WHERE id=$1",
      [paymentId, created.invoiceId]
    );
    await finalClient.query(
      "INSERT INTO payment_events(payment_id,event_type,from_status,to_status,source,external_event_id,details) VALUES($1,'PROVIDER_INVOICE_CREATED','CREATED','PENDING','ORCHESTRATOR',$2,$3::jsonb)",
      [paymentId, created.invoiceId, JSON.stringify({ providerId: intent.provider_id, attemptId: attempt.id })]
    );
    await finalClient.query("COMMIT");
    return {
      item: { id: attempt.id, payment_id: paymentId, status: "CREATED", provider_reference: created.invoiceId, checkout_url: created.checkoutUrl },
      reused: false
    };
  } catch (error) {
    try { await finalClient.query("ROLLBACK"); } catch {}
    await pool.query(
      "UPDATE payment_provider_invoice_attempts SET status='UNKNOWN',error_code='PERSISTENCE_AFTER_PROVIDER_CREATE_FAILED',updated_at=NOW() WHERE id=$1 AND status='CREATING'",
      [attempt.id]
    );
    throw Object.assign(new Error("Provider invoice may exist, but the internal reference could not be committed. Manual provider-side verification is required; do not retry."), {
      code: "PROVIDER_INVOICE_OUTCOME_UNKNOWN"
    });
  } finally {
    finalClient.release();
  }
}

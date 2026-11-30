import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeProviderTransaction,
  compareProviderTransactionToIntent
} from "../app/payment-core/transaction-evidence.js";

const intent = {
  id: "payment-1",
  provider_id: "btcpay",
  merchant_order_id: "order-100",
  amount_minor: "2599",
  currency: "EUR",
  status: "PENDING"
};
const settled = {
  providerId: "btcpay",
  externalTransactionId: "invoice-100",
  merchantOrderId: "order-100",
  amountMinor: 2599,
  currency: "eur",
  settlementStatus: "SETTLED",
  observedAt: "2026-11-30T12:00:00.000Z"
};

test("normalizes provider transaction into a bounded read-only record", () => {
  const result = normalizeProviderTransaction(settled);
  assert.equal(result.providerId, "btcpay");
  assert.equal(result.currency, "EUR");
  assert.equal(result.source, "PROVIDER_API_READ");
  assert.equal(Object.isFrozen(result), true);
});

test("matches only exact provider, merchant order, amount, currency and settled status", () => {
  const result = compareProviderTransactionToIntent(settled, intent);
  assert.equal(result.matched, true);
  assert.equal(result.code, "READ_ONLY_MATCH");
  assert.equal(result.paymentStateChanged, false);
  assert.equal(result.requiresVerifiedWebhookEvidence, true);
});

test("rejects provider, order, amount and currency mismatches independently", () => {
  assert.equal(compareProviderTransactionToIntent({ ...settled, providerId: "lnbits" }, intent).code, "PROVIDER_MISMATCH");
  assert.equal(compareProviderTransactionToIntent({ ...settled, merchantOrderId: "other-order" }, intent).code, "MERCHANT_ORDER_MISMATCH");
  assert.equal(compareProviderTransactionToIntent({ ...settled, amountMinor: 2600 }, intent).code, "AMOUNT_MISMATCH");
  assert.equal(compareProviderTransactionToIntent({ ...settled, currency: "USD" }, intent).code, "CURRENCY_MISMATCH");
});

test("does not match pending, failed, refunded or unknown provider states", () => {
  for (const settlementStatus of ["PENDING", "FAILED", "REFUNDED", "UNKNOWN"]) {
    const result = compareProviderTransactionToIntent({ ...settled, settlementStatus }, intent);
    assert.equal(result.matched, false);
    assert.equal(result.code, `PROVIDER_STATUS_${settlementStatus}`);
    assert.equal(result.paymentStateChanged, undefined);
  }
});

test("rejects malformed IDs, amounts, currencies, statuses and dates", () => {
  assert.throws(() => normalizeProviderTransaction({ ...settled, providerId: "unknown" }), { code: "UNKNOWN_PROVIDER" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, externalTransactionId: "" }), { code: "INVALID_PROVIDER_TRANSACTION" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, amountMinor: 2.5 }), { code: "INVALID_PROVIDER_TRANSACTION" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, currency: "XYZ" }), { code: "UNSUPPORTED_CURRENCY" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, settlementStatus: "PAID" }), { code: "INVALID_PROVIDER_TRANSACTION" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, observedAt: "not-a-date" }), { code: "INVALID_PROVIDER_TRANSACTION" });
});

test("does not match a missing intent or a provider response without an exact merchant order reference", () => {
  assert.equal(compareProviderTransactionToIntent(settled, null).code, "PAYMENT_INTENT_NOT_FOUND");
  const withoutOrder = { ...settled, merchantOrderId: null };
  assert.equal(compareProviderTransactionToIntent(withoutOrder, intent).code, "MERCHANT_ORDER_REFERENCE_MISSING");
});

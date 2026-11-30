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

test("matches only exact provider, merchant order, amount, currency and eligible intent status", () => {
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

test("rejects malformed provider transaction fields", () => {
  assert.throws(() => normalizeProviderTransaction({ ...settled, providerId: "unknown" }), { code: "UNKNOWN_PROVIDER" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, externalTransactionId: "" }), { code: "INVALID_PROVIDER_TRANSACTION" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, amountMinor: 2.5 }), { code: "INVALID_PROVIDER_TRANSACTION" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, currency: "XYZ" }), { code: "UNSUPPORTED_CURRENCY" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, settlementStatus: "PAID" }), { code: "INVALID_PROVIDER_TRANSACTION" });
  assert.throws(() => normalizeProviderTransaction({ ...settled, observedAt: "not-a-date" }), { code: "INVALID_PROVIDER_TRANSACTION" });
});

test("rejects missing or malformed intent references and amounts", () => {
  assert.equal(compareProviderTransactionToIntent(settled, null).code, "PAYMENT_INTENT_NOT_FOUND");
  assert.equal(compareProviderTransactionToIntent(settled, { ...intent, merchant_order_id: "" }).code, "INTENT_ORDER_REFERENCE_MISSING");
  assert.equal(compareProviderTransactionToIntent({ ...settled, merchantOrderId: null }, intent).code, "MERCHANT_ORDER_REFERENCE_MISSING");
  assert.equal(compareProviderTransactionToIntent(settled, { ...intent, amount_minor: "9007199254740992" }).code, "INTENT_AMOUNT_INVALID");
  assert.equal(compareProviderTransactionToIntent(settled, { ...intent, amount_minor: 0 }).code, "INTENT_AMOUNT_INVALID");
  assert.equal(compareProviderTransactionToIntent(settled, { ...intent, currency: "XYZ" }).code, "INTENT_CURRENCY_INVALID");
});

test("does not label terminal or unknown intent states as reconciliation matches", () => {
  for (const status of ["CREATED", "PAID", "FAILED", "EXPIRED", "CANCELLED", "REFUNDED", "SIMULATED", "PARTIALLY_PAID"]) {
    const result = compareProviderTransactionToIntent(settled, { ...intent, status });
    assert.equal(result.matched, false);
    assert.equal(result.code, "INTENT_STATUS_NOT_RECONCILABLE");
    assert.equal(result.paymentStateChanged, undefined);
  }
});

test("allows only pending, processing and unknown intents to reach read-only match", () => {
  for (const status of ["PENDING", "PROCESSING", "UNKNOWN"]) {
    assert.equal(compareProviderTransactionToIntent(settled, { ...intent, status }).matched, true);
  }
});


test("matches BTC intents using integer satoshis without floating-point conversion", () => {
  const btcIntent = {
    provider_id: "btcpay",
    merchant_order_id: "btc-order",
    amount_minor: "123456789",
    currency: "BTC",
    status: "PENDING"
  };
  const btcTransaction = {
    providerId: "btcpay",
    externalTransactionId: "btc-invoice",
    merchantOrderId: "btc-order",
    amountMinor: 123456789,
    currency: "BTC",
    settlementStatus: "SETTLED"
  };
  const result = compareProviderTransactionToIntent(btcTransaction, btcIntent);
  assert.equal(result.matched, true);
  assert.equal(result.transaction.amountMinor, 123456789);
});

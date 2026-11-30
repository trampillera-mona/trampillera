const PROVIDERS = new Set(["btcpay", "lnbits", "opennode"]);
const SETTLEMENT_STATUSES = new Set(["SETTLED", "PENDING", "FAILED", "REFUNDED", "UNKNOWN"]);
const RECONCILABLE_INTENT_STATUSES = new Set(["PENDING", "PROCESSING", "UNKNOWN"]);
const CURRENCIES = new Set(["EUR", "USD", "RSD", "GBP", "CHF", "CAD", "AUD", "BTC"]);

function requiredText(value, field, max = 160) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw Object.assign(new Error(`${field} is required and must be at most ${max} characters.`), {
      code: "INVALID_PROVIDER_TRANSACTION",
      field
    });
  }
  return value.trim();
}

export function normalizeProviderTransaction(input) {
  const providerId = requiredText(input?.providerId, "providerId", 32).toLowerCase();
  if (!PROVIDERS.has(providerId)) {
    throw Object.assign(new Error("Provider is not registered."), { code: "UNKNOWN_PROVIDER" });
  }
  const externalTransactionId = requiredText(input?.externalTransactionId, "externalTransactionId");
  const merchantOrderId = input?.merchantOrderId == null || input.merchantOrderId === ""
    ? null
    : requiredText(input.merchantOrderId, "merchantOrderId", 120);
  const amountMinor = input?.amountMinor;
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) {
    throw Object.assign(new Error("Provider transaction amountMinor must be a non-negative safe integer."), {
      code: "INVALID_PROVIDER_TRANSACTION",
      field: "amountMinor"
    });
  }
  const currency = requiredText(input?.currency, "currency", 3).toUpperCase();
  if (!CURRENCIES.has(currency)) {
    throw Object.assign(new Error("Provider transaction currency is not enabled."), {
      code: "UNSUPPORTED_CURRENCY",
      field: "currency"
    });
  }
  const settlementStatus = requiredText(input?.settlementStatus, "settlementStatus", 16).toUpperCase();
  if (!SETTLEMENT_STATUSES.has(settlementStatus)) {
    throw Object.assign(new Error("Provider transaction settlementStatus is invalid."), {
      code: "INVALID_PROVIDER_TRANSACTION",
      field: "settlementStatus"
    });
  }
  const observedAt = input?.observedAt == null ? null : requiredText(input.observedAt, "observedAt", 40);
  if (observedAt !== null && !Number.isFinite(Date.parse(observedAt))) {
    throw Object.assign(new Error("Provider transaction observedAt must be a valid date."), {
      code: "INVALID_PROVIDER_TRANSACTION",
      field: "observedAt"
    });
  }
  return Object.freeze({
    providerId,
    externalTransactionId,
    merchantOrderId,
    amountMinor,
    currency,
    settlementStatus,
    observedAt,
    source: "PROVIDER_API_READ"
  });
}

export function compareProviderTransactionToIntent(transactionInput, intent) {
  const transaction = normalizeProviderTransaction(transactionInput);
  if (!intent || typeof intent !== "object") {
    return { matched: false, code: "PAYMENT_INTENT_NOT_FOUND", transaction };
  }

  const intentProviderId = typeof intent.provider_id === "string" ? intent.provider_id : "";
  if (!PROVIDERS.has(intentProviderId) || transaction.providerId !== intentProviderId) {
    return { matched: false, code: "PROVIDER_MISMATCH", transaction };
  }

  const intentOrderId = typeof intent.merchant_order_id === "string" ? intent.merchant_order_id.trim() : "";
  if (!intentOrderId) {
    return { matched: false, code: "INTENT_ORDER_REFERENCE_MISSING", transaction };
  }
  if (transaction.merchantOrderId === null) {
    return { matched: false, code: "MERCHANT_ORDER_REFERENCE_MISSING", transaction };
  }
  if (transaction.merchantOrderId !== intentOrderId) {
    return { matched: false, code: "MERCHANT_ORDER_MISMATCH", transaction };
  }

  const intentAmountMinor = typeof intent.amount_minor === "number"
    ? intent.amount_minor
    : (typeof intent.amount_minor === "string" && /^\d+$/.test(intent.amount_minor)
      ? Number(intent.amount_minor)
      : NaN);
  if (!Number.isSafeInteger(intentAmountMinor) || intentAmountMinor <= 0) {
    return { matched: false, code: "INTENT_AMOUNT_INVALID", transaction };
  }
  if (transaction.amountMinor !== intentAmountMinor) {
    return { matched: false, code: "AMOUNT_MISMATCH", transaction };
  }

  const intentCurrency = typeof intent.currency === "string" ? intent.currency.trim().toUpperCase() : "";
  if (!CURRENCIES.has(intentCurrency)) {
    return { matched: false, code: "INTENT_CURRENCY_INVALID", transaction };
  }
  if (transaction.currency !== intentCurrency) {
    return { matched: false, code: "CURRENCY_MISMATCH", transaction };
  }

  const intentStatus = typeof intent.status === "string" ? intent.status.toUpperCase() : "";
  if (!RECONCILABLE_INTENT_STATUSES.has(intentStatus)) {
    return { matched: false, code: "INTENT_STATUS_NOT_RECONCILABLE", transaction };
  }
  if (transaction.settlementStatus !== "SETTLED") {
    return {
      matched: false,
      code: `PROVIDER_STATUS_${transaction.settlementStatus}`,
      transaction
    };
  }

  return {
    matched: true,
    code: "READ_ONLY_MATCH",
    transaction,
    paymentStateChanged: false,
    requiresVerifiedWebhookEvidence: true
  };
}

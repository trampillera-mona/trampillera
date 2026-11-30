import { normalizeBaseUrl, requestJson } from "../http.js";

export async function lookupLNbitsPayment(config, checkingId, options = {}) {
  const base = normalizeBaseUrl(config.baseUrl, { allowLocalHttp: options.allowLocalHttp === true });
  if (!config.invoiceKey) {
    throw Object.assign(new Error("LNbits Invoice Key is required."), { code: "NOT_CONFIGURED" });
  }
  if (typeof checkingId !== "string" || !checkingId.trim() || checkingId.length > 160) {
    throw Object.assign(new Error("A stored LNbits checking ID is required."), { code: "PROVIDER_REFERENCE_MISSING" });
  }
  const url = new URL(`api/v1/payments/${encodeURIComponent(checkingId.trim())}`, `${base.toString().replace(/\/+$/, "")}/`);
  const result = await requestJson(url, { ...options, headers: { "X-Api-Key": config.invoiceKey } });
  const details = result.body.details;
  if (!details || typeof details !== "object" || Array.isArray(details) ||
      details.checking_id !== checkingId.trim() ||
      !Number.isSafeInteger(details.amount) || details.amount < 0 ||
      !["pending", "success", "failed"].includes(details.status) ||
      typeof result.body.paid !== "boolean") {
    throw Object.assign(new Error("LNbits payment response does not match the documented status-check contract."), { code: "INVALID_RESPONSE_SHAPE", httpStatus: result.httpStatus });
  }
  return {
    ok: true,
    provider: "lnbits",
    httpStatus: result.httpStatus,
    elapsedMs: result.elapsedMs,
    transaction: {
      providerId: "lnbits",
      externalTransactionId: details.checking_id,
      merchantOrderId: null,
      amountMinor: details.amount,
      currency: "BTC",
      settlementStatus: details.status === "success" && result.body.paid === true
        ? "SETTLED"
        : details.status === "failed" ? "FAILED" : "PENDING",
      observedAt: Number.isSafeInteger(details.time) && details.time > 0
        ? new Date(details.time * 1000).toISOString()
        : null
    },
    metadata: { paid: result.body.paid, providerStatus: details.status, amountUnit: "SATOSHI" }
  };
}

export async function testLNbitsConnection(config, options = {}) {
  const base = normalizeBaseUrl(config.baseUrl, { allowLocalHttp: options.allowLocalHttp === true });
  if (!config.invoiceKey) {
    throw Object.assign(new Error("LNbits Invoice Key is required."), { code: "NOT_CONFIGURED" });
  }
  const url = new URL("api/v1/wallet", `${base.toString().replace(/\/+$/, "")}/`);
  const result = await requestJson(url, { ...options, headers: { "X-Api-Key": config.invoiceKey } });
  if (typeof result.body.id !== "string" || typeof result.body.name !== "string" ||
      !Number.isFinite(Number(result.body.balance))) {
    throw Object.assign(new Error("LNbits wallet response shape is invalid."), { code: "INVALID_RESPONSE_SHAPE", httpStatus: result.httpStatus });
  }
  return {
    ok: true,
    provider: "lnbits",
    httpStatus: result.httpStatus,
    elapsedMs: result.elapsedMs,
    metadata: { walletVerified: true, walletName: result.body.name }
  };
}

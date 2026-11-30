import { normalizeBaseUrl, requestJson } from "../http.js";

const FIAT_CURRENCIES = new Set(["EUR", "USD", "RSD", "GBP", "CHF", "CAD", "AUD"]);

function decimalToMinor(value, currency) {
  const precision = currency === "BTC" ? 8 : FIAT_CURRENCIES.has(currency) ? 2 : null;
  if (precision === null || typeof value !== "string") {
    throw Object.assign(new Error("BTCPay invoice amount or currency cannot be normalized safely."), { code: "UNSUPPORTED_MONEY_FORMAT" });
  }
  const pattern = precision === 8
    ? /^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/
    : /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/;
  if (!pattern.test(value)) {
    throw Object.assign(new Error("BTCPay invoice amount precision is invalid."), { code: "UNSUPPORTED_MONEY_FORMAT" });
  }
  const [whole, fraction = ""] = value.split(".");
  const scale = 10 ** precision;
  const minor = Number(whole) * scale + Number(fraction.padEnd(precision, "0"));
  if (!Number.isSafeInteger(minor) || minor < 0) {
    throw Object.assign(new Error("BTCPay invoice amount exceeds the safe integer range."), { code: "INVALID_PROVIDER_AMOUNT" });
  }
  return minor;
}

function normalizeInvoiceStatus(status, additionalStatus) {
  const exception = typeof additionalStatus === "string" ? additionalStatus : "";
  if (exception && exception !== "None") return "UNKNOWN";
  if (status === "Settled") return "SETTLED";
  if (status === "New" || status === "Processing") return "PENDING";
  if (status === "Expired" || status === "Invalid") return "FAILED";
  return "UNKNOWN";
}

export async function lookupBTCPayInvoice(config, invoiceId, options = {}) {
  const base = normalizeBaseUrl(config.serverUrl, { allowLocalHttp: options.allowLocalHttp === true });
  if (!config.apiKey || !config.storeId) {
    throw Object.assign(new Error("BTCPay API key and Store ID are required."), { code: "NOT_CONFIGURED" });
  }
  if (typeof invoiceId !== "string" || !invoiceId.trim() || invoiceId.length > 160) {
    throw Object.assign(new Error("A stored BTCPay invoice reference is required."), { code: "PROVIDER_REFERENCE_MISSING" });
  }
  const url = new URL(`api/v1/invoices/${encodeURIComponent(invoiceId.trim())}`, `${base.toString().replace(/\/+$/, "")}/`);
  const result = await requestJson(url, { ...options, headers: { Authorization: `token ${config.apiKey}` } });
  const invoice = result.body;
  if (invoice.id !== invoiceId.trim() || typeof invoice.status !== "string" ||
      typeof invoice.amount !== "string" || typeof invoice.currency !== "string") {
    throw Object.assign(new Error("BTCPay invoice response does not match the requested invoice contract."), { code: "INVALID_RESPONSE_SHAPE", httpStatus: result.httpStatus });
  }
  const currency = invoice.currency.toUpperCase();
  const amountMinor = decimalToMinor(invoice.amount, currency);
  const merchantOrderId = typeof invoice.metadata?.orderId === "string" ? invoice.metadata.orderId : null;
  const observedAt = typeof invoice.createdTime === "number" && Number.isFinite(invoice.createdTime)
    ? new Date(invoice.createdTime * 1000).toISOString()
    : null;
  return {
    ok: true,
    provider: "btcpay",
    httpStatus: result.httpStatus,
    elapsedMs: result.elapsedMs,
    transaction: {
      providerId: "btcpay",
      externalTransactionId: invoice.id,
      merchantOrderId,
      amountMinor,
      currency,
      settlementStatus: normalizeInvoiceStatus(invoice.status, invoice.additionalStatus),
      observedAt
    },
    metadata: { invoiceStatus: invoice.status, additionalStatus: invoice.additionalStatus || "None" }
  };
}

export async function testBTCPayConnection(config, options = {}) {
  const base = normalizeBaseUrl(config.serverUrl, { allowLocalHttp: options.allowLocalHttp === true });
  if (!config.apiKey || !config.storeId) {
    throw Object.assign(new Error("BTCPay API key and Store ID are required."), { code: "NOT_CONFIGURED" });
  }
  const authorization = { Authorization: `token ${config.apiKey}` };
  const health = await requestJson(new URL("api/v1/health", `${base.toString().replace(/\/+$/, "")}/`), options);
  if (health.body.synchronized !== undefined && typeof health.body.synchronized !== "boolean") {
    throw Object.assign(new Error("BTCPay health response shape is invalid."), { code: "INVALID_RESPONSE_SHAPE", httpStatus: health.httpStatus });
  }
  const server = await requestJson(new URL("api/v1/server/info", `${base.toString().replace(/\/+$/, "")}/`), { ...options, headers: authorization });
  if (typeof server.body.version !== "string" || !Array.isArray(server.body.supportedPaymentMethods)) {
    throw Object.assign(new Error("BTCPay server information response shape is invalid."), { code: "INVALID_RESPONSE_SHAPE", httpStatus: server.httpStatus });
  }
  const store = await requestJson(new URL(`api/v1/stores/${encodeURIComponent(config.storeId)}`, `${base.toString().replace(/\/+$/, "")}/`), { ...options, headers: authorization });
  if (typeof store.body.id !== "string" || store.body.id !== config.storeId) {
    throw Object.assign(new Error("BTCPay Store response does not match the configured Store ID."), { code: "STORE_SCOPE_MISMATCH", httpStatus: store.httpStatus });
  }
  return {
    ok: true,
    provider: "btcpay",
    httpStatus: store.httpStatus,
    elapsedMs: health.elapsedMs + server.elapsedMs + store.elapsedMs,
    metadata: { serverVersion: server.body.version, storeVerified: true, supportedPaymentMethodCount: server.body.supportedPaymentMethods.length }
  };
}


function minorToProviderAmount(amountMinor, currency) {
  const precision = currency === "BTC" ? 8 : FIAT_CURRENCIES.has(currency) ? 2 : null;
  if (precision === null || !Number.isSafeInteger(Number(amountMinor)) || Number(amountMinor) <= 0) {
    throw Object.assign(new Error("Payment amount cannot be represented safely for BTCPay."), { code: "INVALID_PROVIDER_AMOUNT" });
  }
  const value = BigInt(amountMinor);
  const scale = 10n ** BigInt(precision);
  const whole = value / scale;
  const fraction = String(value % scale).padStart(precision, "0");
  return precision === 0 ? String(whole) : `${whole}.${fraction}`;
}

export async function createBTCPayInvoice(config, intent, options = {}) {
  const base = normalizeBaseUrl(config.serverUrl, { allowLocalHttp: options.allowLocalHttp === true });
  if (!config.apiKey || !config.storeId) {
    throw Object.assign(new Error("BTCPay API key and Store ID are required."), { code: "NOT_CONFIGURED" });
  }
  if (!intent || typeof intent.id !== "string" || typeof intent.merchant_order_id !== "string") {
    throw Object.assign(new Error("A persisted payment intent is required."), { code: "INVALID_PAYMENT_INTENT" });
  }
  const currency = String(intent.currency || "").trim().toUpperCase();
  const amount = minorToProviderAmount(intent.amount_minor, currency);
  const url = new URL(`api/v1/stores/${encodeURIComponent(config.storeId)}/invoices`, `${base.toString().replace(/\\/+$/, "")}/`);
  const fetchImpl = options.fetchImpl || fetch;
  let response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `token ${config.apiKey}`
      },
      body: JSON.stringify({
        amount,
        currency,
        metadata: { orderId: intent.merchant_order_id, paymentIntentId: intent.id }
      }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs || 8000)
    });
  } catch (error) {
    throw Object.assign(new Error("BTCPay invoice request could not be completed; provider outcome may be unknown."), {
      code: error?.name === "TimeoutError" || error?.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR"
    });
  }
  const raw = await response.text();
  if (raw.length > 64 * 1024) {
    throw Object.assign(new Error("BTCPay invoice response exceeded the allowed size."), { code: "RESPONSE_TOO_LARGE", httpStatus: response.status });
  }
  let body;
  try { body = raw ? JSON.parse(raw) : null; }
  catch { throw Object.assign(new Error("BTCPay returned an invalid invoice response."), { code: "INVALID_JSON", httpStatus: response.status }); }
  if (!response.ok) {
    throw Object.assign(new Error("BTCPay rejected invoice creation."), {
      code: response.status >= 500 || response.status === 429 ? "PROVIDER_HTTP_ERROR" :
        response.status === 401 ? "AUTHENTICATION_FAILED" :
        response.status === 403 ? "PERMISSION_DENIED" : "PROVIDER_REQUEST_REJECTED",
      httpStatus: response.status
    });
  }
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      typeof body.id !== "string" || !body.id.trim() || body.id.length > 160 ||
      typeof body.checkoutLink !== "string") {
    throw Object.assign(new Error("BTCPay invoice response does not match the expected create-invoice contract."), {
      code: "INVALID_RESPONSE_SHAPE", httpStatus: response.status
    });
  }
  let checkout;
  try { checkout = new URL(body.checkoutLink); }
  catch { throw Object.assign(new Error("BTCPay checkout URL is invalid."), { code: "INVALID_CHECKOUT_URL" }); }
  if (checkout.protocol !== "https:" || checkout.origin !== base.origin ||
      checkout.username || checkout.password || checkout.search || checkout.hash) {
    throw Object.assign(new Error("BTCPay checkout URL must be HTTPS and remain on the configured server origin."), {
      code: "INVALID_CHECKOUT_URL"
    });
  }
  return { invoiceId: body.id.trim(), checkoutUrl: checkout.toString(), amount, currency };
}

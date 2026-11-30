import { normalizeBaseUrl, requestJson } from "../http.js";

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

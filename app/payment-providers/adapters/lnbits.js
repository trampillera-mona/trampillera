import { normalizeBaseUrl, requestJson } from "../http.js";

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

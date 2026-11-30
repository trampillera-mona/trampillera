import { requestJson } from "../http.js";

const DEVELOPMENT_API = "https://dev-api.opennode.com";

export async function testOpenNodeConnection(config, options = {}) {
  if (config.environment !== "development") {
    throw Object.assign(new Error("OpenNode production access is not enabled in the test phase."), { code: "PRODUCTION_DISABLED_IN_TEST_PHASE" });
  }
  if (!config.apiKey) {
    throw Object.assign(new Error("OpenNode Development API key is required."), { code: "NOT_CONFIGURED" });
  }
  const result = await requestJson(new URL("/v1/account/balance", DEVELOPMENT_API), {
    ...options,
    headers: { Authorization: config.apiKey }
  });
  if (!result.body.data || typeof result.body.data !== "object" || Array.isArray(result.body.data)) {
    throw Object.assign(new Error("OpenNode account response shape is invalid."), { code: "INVALID_RESPONSE_SHAPE", httpStatus: result.httpStatus });
  }
  return {
    ok: true,
    provider: "opennode",
    httpStatus: result.httpStatus,
    elapsedMs: result.elapsedMs,
    metadata: { environment: "development", accountReadVerified: true }
  };
}

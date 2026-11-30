const DEFAULT_TIMEOUT_MS = 8000;
const MAX_RESPONSE_BYTES = 64 * 1024;

export function normalizeBaseUrl(value, { allowLocalHttp = false } = {}) {
  if (typeof value !== "string" || !value.trim()) {
    throw Object.assign(new Error("Provider base URL is not configured."), { code: "NOT_CONFIGURED" });
  }
  let url;
  try { url = new URL(value.trim()); }
  catch { throw Object.assign(new Error("Provider base URL is invalid."), { code: "INVALID_BASE_URL" }); }
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(allowLocalHttp && localHost && url.protocol === "http:")) {
    throw Object.assign(new Error("Provider endpoint must use HTTPS."), { code: "HTTPS_REQUIRED" });
  }
  if (url.username || url.password || url.search || url.hash) {
    throw Object.assign(new Error("Provider base URL must not contain credentials, query parameters or fragments."), { code: "INVALID_BASE_URL" });
  }
  url.pathname = url.pathname.replace(/\/+$/, "");
  return url;
}

export function providerEndpoint(baseUrl, path) {
  const base = normalizeBaseUrl(baseUrl);
  const suffix = String(path || "").replace(/^\/+/, "");
  return new URL(suffix, `${base.toString().replace(/\/+$/, "")}/`);
}

export async function requestJson(url, { headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch } = {}) {
  const startedAt = Date.now();
  let response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: { Accept: "application/json", ...headers },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    const code = error?.name === "TimeoutError" || error?.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";
    throw Object.assign(new Error("Provider API request could not be completed."), { code, elapsedMs: Date.now() - startedAt });
  }

  const raw = await response.text();
  const elapsedMs = Date.now() - startedAt;
  if (raw.length > MAX_RESPONSE_BYTES) {
    throw Object.assign(new Error("Provider response exceeded the allowed size."), { code: "RESPONSE_TOO_LARGE", httpStatus: response.status, elapsedMs });
  }
  let body;
  try { body = raw ? JSON.parse(raw) : null; }
  catch {
    throw Object.assign(new Error("Provider returned a non-JSON response."), { code: "INVALID_JSON", httpStatus: response.status, elapsedMs });
  }
  if (!response.ok) {
    throw Object.assign(new Error("Provider rejected the read-only API request."), {
      code: response.status === 401 ? "AUTHENTICATION_FAILED" :
        response.status === 403 ? "PERMISSION_DENIED" :
        response.status === 404 ? "ENDPOINT_NOT_FOUND" :
        response.status === 429 ? "RATE_LIMITED" : "PROVIDER_HTTP_ERROR",
      httpStatus: response.status,
      elapsedMs
    });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw Object.assign(new Error("Provider response has an unexpected JSON shape."), { code: "INVALID_RESPONSE_SHAPE", httpStatus: response.status, elapsedMs });
  }
  return { body, httpStatus: response.status, elapsedMs };
}

export function safeFailure(error) {
  return {
    ok: false,
    errorCode: typeof error?.code === "string" ? error.code : "PROVIDER_CHECK_FAILED",
    httpStatus: Number.isInteger(error?.httpStatus) ? error.httpStatus : null,
    elapsedMs: Number.isFinite(error?.elapsedMs) ? error.elapsedMs : null
  };
}

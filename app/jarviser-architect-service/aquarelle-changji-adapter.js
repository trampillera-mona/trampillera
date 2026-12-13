import { setTimeout as delay } from "node:timers/promises";

const DEFAULT_TIMEOUT_MS = 15_000;
const SAFE_LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function normalizeBaseUrl(value) {
  if (!value) return "";
  let url;
  try { url = new URL(value); } catch { throw new TypeError("ChangJi base URL must be a valid absolute URL."); }
  if (!["https:", "http:"].includes(url.protocol)) throw new TypeError("ChangJi URL must use HTTP or HTTPS.");
  if (url.username || url.password || url.search || url.hash) throw new TypeError("ChangJi base URL must not contain credentials, query, or fragment.");
  if (url.protocol !== "https:" && !SAFE_LOCAL_HOSTS.has(url.hostname)) {
    throw new TypeError("Remote ChangJi endpoints must use HTTPS.");
  }
  return url.toString().replace(/\/$/, "");
}

function requiredString(value, name) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(name + " is required.");
  return value.trim();
}

export function createChangJiAdapter({
  baseUrl = process.env.AQUARELLE_CHANGJI_BASE_URL || "",
  token = process.env.AQUARELLE_CHANGJI_TOKEN || "",
  dispatchEnabled = process.env.AQUARELLE_CHANGJI_DISPATCH_ENABLED === "true",
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS
} = {}) {
  const base = normalizeBaseUrl(baseUrl);
  const bearer = typeof token === "string" ? token.trim() : "";
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch-compatible implementation is required.");

  const configured = Boolean(base && bearer);
  const state = () => ({
    engine: "ChangJi",
    configured,
    dispatchEnabled: configured && dispatchEnabled,
    status: !configured ? "NOT_CONFIGURED" : dispatchEnabled ? "READY_FOR_APPROVED_JOBS" : "READ_ONLY",
    baseUrl: base || null,
    policy: "No automatic dispatch; no retries for POST requests; approval required per production action."
  });

  async function request(path, { method = "GET", body, allowUnconfigured = false } = {}) {
    if (!base || (!bearer && !allowUnconfigured)) {
      return { ok: false, status: 503, error: "ChangJi adapter is not configured." };
    }
    const headers = { Accept: "application/json" };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let response;
    try {
      response = await fetchImpl(base + path, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "error"
      });
    } catch (error) {
      return { ok: false, status: 0, error: error?.name === "TimeoutError" ? "ChangJi request timed out." : "ChangJi endpoint is unreachable." };
    }
    const raw = await response.text().catch(() => "");
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = { raw: raw.slice(0, 1000) }; }
    if (!response.ok) {
      return { ok: false, status: response.status, error: typeof data?.detail === "string" ? data.detail : "ChangJi returned HTTP " + response.status + ".", data };
    }
    return { ok: true, status: response.status, data };
  }

  return Object.freeze({
    state,
    async health() {
      return request("/api/health", { allowUnconfigured: true });
    },
    async doctor() { return request("/api/doctor"); },
    async nodes() { return request("/api/nodes"); },
    async projects() { return request("/api/projects"); },
    async createProject({ path, title, orientation, quality, approved = false } = {}) {
      if (approved !== true) return { ok: false, status: 403, error: "Explicit approval is required before creating a ChangJi project." };
      const payload = { path: requiredString(path, "Project path") };
      if (typeof title === "string" && title.trim()) payload.title = title.trim();
      if (typeof orientation === "string" && orientation.trim()) payload.orientation = orientation.trim();
      if (typeof quality === "string" && quality.trim()) payload.quality = quality.trim();
      return request("/api/new", { method: "POST", body: payload });
    },
    async previewRun({ project, episodeId, approved = false } = {}) {
      if (approved !== true) return { ok: false, status: 403, error: "Explicit approval is required before querying a production render preview." };
      const query = new URLSearchParams({
        path: requiredString(project, "Project path"),
        episode_id: requiredString(episodeId, "Episode ID")
      });
      return request("/api/run/preview?" + query.toString());
    },
    async startRun({ project, episodeId, shotIds, approved = false, skipDraft = true } = {}) {
      if (!dispatchEnabled) return { ok: false, status: 423, error: "ChangJi dispatch is disabled by configuration." };
      if (approved !== true) return { ok: false, status: 403, error: "Explicit approval is required before starting a render." };
      const payload = {
        project: requiredString(project, "Project path"),
        episode_id: requiredString(episodeId, "Episode ID"),
        skip_draft: skipDraft === true
      };
      if (Array.isArray(shotIds) && shotIds.length) {
        if (!shotIds.every(id => typeof id === "string" && id.trim())) throw new TypeError("Every shot ID must be a non-empty string.");
        payload.shot_ids = [...new Set(shotIds.map(id => id.trim()))];
      }
      return request("/api/run", { method: "POST", body: payload });
    },
    async runStatus(project) {
      const query = project ? "?path=" + encodeURIComponent(requiredString(project, "Project path")) : "";
      return request("/api/run" + query);
    },
    async watchJob(stream) {
      return request("/api/job/watch", { method: "POST", body: { stream: requiredString(stream, "Stream ID") } });
    },
    async jobEvents(stream, since = 0) {
      const id = requiredString(stream, "Stream ID");
      const cursor = Number.isSafeInteger(since) && since >= 0 ? since : 0;
      return request("/api/job/events?stream=" + encodeURIComponent(id) + "&since=" + cursor);
    },
    async cancelJob(stream, approved = false) {
      if (approved !== true) return { ok: false, status: 403, error: "Explicit approval is required before cancelling a job." };
      return request("/api/job/cancel", { method: "POST", body: { stream: requiredString(stream, "Stream ID") } });
    },
    async film(project) {
      return request("/api/film?path=" + encodeURIComponent(requiredString(project, "Project path")));
    },
    async joinFilm(project, approved = false) {
      if (!dispatchEnabled) return { ok: false, status: 423, error: "ChangJi dispatch is disabled by configuration." };
      if (approved !== true) return { ok: false, status: 403, error: "Explicit approval is required before joining the final film." };
      return request("/api/film/join", { method: "POST", body: { project: requiredString(project, "Project path") } });
    },
    async outputs(project) {
      return request("/api/outputs?path=" + encodeURIComponent(requiredString(project, "Project path")));
    }
  });
}

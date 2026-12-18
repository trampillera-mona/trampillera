import crypto from "node:crypto";
import net from "node:net";

const MAX_CAMERAS = 100;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const CAMERA_ID = /^[a-z0-9][a-z0-9_-]{1,39}$/;
const STALE_AFTER_MS = 180_000;
const MYT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "medium", hour12: false
});

function parseHostAllowlist(raw = "") {
  return new Set(String(raw).split(",").map(value => value.trim().toLowerCase()).filter(Boolean));
}

export function parseCameraSources(raw = "[]", allowedHosts = new Set()) {
  let rows;
  try { rows = JSON.parse(raw); } catch { throw new Error("CAMERA_AGGREGATOR_SOURCES_JSON must be valid JSON."); }
  if (!Array.isArray(rows) || rows.length > MAX_CAMERAS) {
    throw new Error("Camera source configuration must be an array of no more than 100 entries.");
  }
  const seen = new Set();
  const seenUrls = new Set();
  return rows.map((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Camera source entries must be objects.");
    const id = String(row.id || "").trim().toLowerCase();
    const name = String(row.name || "").trim();
    const district = String(row.district || "Malaysia").trim();
    const source = String(row.source || "Authorised public source").trim();
    let url;
    try { url = new URL(String(row.url || "")); } catch { throw new Error("Camera source " + (index + 1) + " has an invalid URL."); }
    if (!CAMERA_ID.test(id) || seen.has(id)) throw new Error("Camera source IDs must be unique and use 2–40 lowercase letters, digits, underscores or hyphens.");
    if (url.protocol !== "https:" || url.username || url.password || url.hash || (url.port && url.port !== "443") || net.isIP(url.hostname)) throw new Error("Camera source URLs must use HTTPS on the standard port, use a hostname, and contain no credentials or fragments.");
    if (!allowedHosts.has(url.hostname.toLowerCase())) throw new Error("Camera source hostname is not in CAMERA_AGGREGATOR_ALLOWED_HOSTS.");
    const canonicalUrl = url.toString();
    if (seenUrls.has(canonicalUrl)) throw new Error("Duplicate camera image URL: each camera must have its own unique source URL.");
    if (!name || name.length > 120 || district.length > 80 || source.length > 120) throw new Error("Camera source display metadata is invalid.");
    const hasLatitude = row.latitude !== undefined && row.latitude !== null && row.latitude !== "";
    const hasLongitude = row.longitude !== undefined && row.longitude !== null && row.longitude !== "";
    if (hasLatitude !== hasLongitude) throw new Error("Camera coordinates must include both latitude and longitude.");
    const latitude = hasLatitude ? Number(row.latitude) : null;
    const longitude = hasLongitude ? Number(row.longitude) : null;
    if (hasLatitude && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
      throw new Error("Camera coordinates must be valid latitude and longitude values.");
    }
    seen.add(id);
    seenUrls.add(canonicalUrl);
    return { id, name, district, source, url: canonicalUrl, mediaType: "STILL_IMAGE", latitude, longitude };
  });
}

function hasValidImageSignature(bytes, contentType) {
  if (contentType === "image/jpeg") return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === "image/webp") return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  return false;
}

async function readImageBody(response, maxBytes = MAX_IMAGE_BYTES) {
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared > maxBytes) throw new Error("Image exceeds the 4 MiB limit.");
  if (!response.body) throw new Error("Image response has no body.");
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    const buffer = Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBytes) throw new Error("Image exceeds the 4 MiB limit.");
    chunks.push(buffer);
  }
  if (!size) throw new Error("Image response is empty.");
  return Buffer.concat(chunks, size);
}

export function createLiveCameraAggregator({ express, env = process.env, fetchImpl = fetch, now = Date.now } = {}) {
  if (!express?.Router) throw new TypeError("An Express-compatible instance is required.");
  const allowedHosts = parseHostAllowlist(env.CAMERA_AGGREGATOR_ALLOWED_HOSTS);
  const staticCameras = parseCameraSources(env.CAMERA_AGGREGATOR_SOURCES_JSON || "[]", allowedHosts);
  let cameras = [...staticCameras];
  const ltaEnabled = String(env.CAMERA_AGGREGATOR_LTA_ENABLED ?? "true").toLowerCase() !== "false";
  const LTA_API_URL = "https://api.data.gov.sg/v1/transport/traffic-images";
  let ltaRefreshing = false;
  let ltaLastSuccessAt = null;
  let ltaLastError = null;
  let ltaCameraCount = 0;
  const adminToken = String(env.CAMERA_AGGREGATOR_ADMIN_TOKEN || "");
  const requestedPollSeconds = Number(env.CAMERA_AGGREGATOR_POLL_INTERVAL_SECONDS || 30);
  const pollIntervalMs = (Number.isFinite(requestedPollSeconds) ? Math.max(10, Math.min(300, requestedPollSeconds)) : 30) * 1000;
  const cache = new Map();
  const router = express.Router();
  router.use((req, res, next) => {
    if (req.method === "GET" || req.method === "OPTIONS") {
      res.set("Access-Control-Allow-Origin", "*");
      res.set("Access-Control-Allow-Methods", "GET, OPTIONS");
      res.set("Access-Control-Allow-Headers", "Accept");
      if (req.method === "OPTIONS") return res.sendStatus(204);
    }
    next();
  });
  let timer = null;
  let ltaTimer = null;
  let polling = false;
  let closed = false;

  function cameraStatus(camera, timestamp) {
    const entry = cache.get(camera.id);
    if (!entry) return { status: "PENDING", ageSec: null, updatedAt: null, error: null, snapshotUrl: null };
    const age = entry.lastChangedAt ? Math.max(0, Math.floor((timestamp - entry.lastChangedAt) / 1000)) : null;
    let state = entry.error ? "OFFLINE" : entry.changed ? "FRESH" : "UNCHANGED";
    if (entry.lastChangedAt && timestamp - entry.lastChangedAt > STALE_AFTER_MS) state = "STALE";
    return {
      status: state,
      ageSec: age,
      updatedAt: entry.fetchedAt ? new Date(entry.fetchedAt).toISOString() : null,
      error: entry.error || null,
      snapshotUrl: entry.bytes ? "/api/live-camera-aggregator/snapshot/" + camera.id : null
    };
  }

  async function pollCamera(camera) {
    try {
      const response = await fetchImpl(camera.url, {
        method: "GET",
        redirect: "error",
        signal: AbortSignal.timeout(8_000),
        headers: { "User-Agent": "TRAMPILLERA-MEDIA-Camera-Aggregator/1.0", "Accept": "image/jpeg,image/png,image/webp" }
      });
      if (!response.ok) throw new Error("Upstream returned HTTP " + response.status + ".");
      const contentType = String(response.headers.get("content-type") || "").split(";", 1)[0].trim().toLowerCase();
      if (!IMAGE_TYPES.has(contentType)) throw new Error("Upstream did not return an approved image content type.");
      const bytes = await readImageBody(response);
      if (!hasValidImageSignature(bytes, contentType)) throw new Error("Image bytes do not match the declared content type.");
      const digest = crypto.createHash("sha256").update(bytes).digest("hex");
      const previous = cache.get(camera.id);
      const changed = !previous || previous.digest !== digest;
      cache.set(camera.id, {
        bytes, contentType, digest, changed,
        fetchedAt: now(),
        lastChangedAt: changed ? now() : previous.lastChangedAt,
        error: null
      });
    } catch (error) {
      const previous = cache.get(camera.id);
      cache.set(camera.id, { ...(previous || {}), changed: false, error: String(error?.message || "SOURCE_FETCH_FAILED").slice(0, 160), checkedAt: now() });
    }
  }

  async function refreshLtaCameras() {
    if (!ltaEnabled || ltaRefreshing || closed) return;
    ltaRefreshing = true;
    try {
      const response = await fetchImpl(LTA_API_URL, {
        method: "GET", redirect: "error", signal: AbortSignal.timeout(10_000),
        headers: { "User-Agent": "TRAMPILLERA-MEDIA-Ravens-Eye/0.2", "Accept": "application/json" }
      });
      if (!response.ok) throw new Error("Singapore LTA API returned HTTP " + response.status + ".");
      const payload = await response.json();
      const rows = Array.isArray(payload?.items) ? payload.items.flatMap(item => Array.isArray(item?.cameras) ? item.cameras : []) : [];
      if (!rows.length) throw new Error("Singapore LTA API returned no camera records.");
      const discovered = [];
      for (const row of rows) {
        const cameraId = String(row?.camera_id ?? "").trim();
        const idPart = cameraId.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 28);
        const image = String(row?.image ?? "");
        const latitude = Number(row?.location?.latitude);
        const longitude = Number(row?.location?.longitude);
        let imageUrl;
        try { imageUrl = new URL(image); } catch { continue; }
        if (!idPart || imageUrl.protocol !== "https:" || imageUrl.hostname !== "images.data.gov.sg" ||
            !imageUrl.pathname.startsWith("/api/traffic-images/") || imageUrl.username || imageUrl.password ||
            !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
            !Number.isFinite(longitude) || longitude < -180 || longitude > 180) continue;
        discovered.push({
          id: "sg-lta-" + idPart, name: "Singapore LTA Camera " + cameraId,
          district: "Singapore", source: "Land Transport Authority · data.gov.sg",
          url: imageUrl.toString(), latitude, longitude, sourceTimestamp: String(row.timestamp || "")
        });
      }
      if (!discovered.length) throw new Error("Singapore LTA response contained no valid, allow-listed image records.");
      const unique = new Map();
      const uniqueImageUrls = new Set();
      for (const camera of discovered) {
        if (unique.has(camera.id) || uniqueImageUrls.has(camera.url)) continue;
        unique.set(camera.id, camera);
        uniqueImageUrls.add(camera.url);
      }
      const remaining = Math.max(0, MAX_CAMERAS - staticCameras.length);
      const ltaCameras = [...unique.values()].slice(0, remaining);
      cameras = [...staticCameras, ...ltaCameras];
      ltaCameraCount = ltaCameras.length;
      ltaLastSuccessAt = new Date(now()).toISOString();
      ltaLastError = null;
    } catch (error) {
      ltaLastError = String(error?.message || "LTA_SOURCE_REFRESH_FAILED").slice(0, 180);
    } finally { ltaRefreshing = false; }
  }

  async function pollAll() {
    if (polling || closed || !cameras.length) return;
    polling = true;
    try {
      for (let index = 0; index < cameras.length; index += 5) {
        await Promise.allSettled(cameras.slice(index, index + 5).map(pollCamera));
      }
    } finally { polling = false; }
  }

  router.get("/health", (_req, res) => res.json({ status: "ok", service: "live-camera-aggregator", configuredSources: cameras.length, providers: { singaporeLta: { enabled: ltaEnabled, cameras: ltaCameraCount, lastSuccessAt: ltaLastSuccessAt, lastError: ltaLastError } } }));
  router.get("/cameras", (_req, res) => {
    const timestamp = now();
    const items = cameras.map(camera => {
      const state = cameraStatus(camera, timestamp);
      return {
        id: camera.id, name: camera.name, district: camera.district, source: camera.source, mediaType: camera.mediaType || "STILL_IMAGE",
        latitude: camera.latitude, longitude: camera.longitude,
        status: state.status, ageSec: state.ageSec, updatedAt: state.updatedAt,
        error: state.error, snapshotUrl: state.snapshotUrl
      };
    });
    res.set("Cache-Control", "no-store");
    res.json({
      service: "TRAMPILLERA MEDIA — MALAYSIA LIVE CAMERA NETWORK",
      serverTimeMYT: MYT.format(new Date(timestamp)),
      pollIntervalSeconds: Math.round(pollIntervalMs / 1000),
      count: items.length, capacity: MAX_CAMERAS,
      providers: { singaporeLta: { enabled: ltaEnabled, cameras: ltaCameraCount, lastSuccessAt: ltaLastSuccessAt, lastError: ltaLastError } },
      summary: {
        fresh: items.filter(item => item.status === "FRESH").length,
        unchanged: items.filter(item => item.status === "UNCHANGED").length,
        stale: items.filter(item => item.status === "STALE").length,
        offline: items.filter(item => item.status === "OFFLINE").length,
        pending: items.filter(item => item.status === "PENDING").length
      },
      cameras: items
    });
  });

  router.get("/snapshot/:id", (req, res) => {
    const camera = cameras.find(item => item.id === req.params.id);
    const entry = camera && cache.get(camera.id);
    if (!entry?.bytes) return res.status(404).json({ error: "No verified image is currently cached for this camera." });
    res.set({
      "Content-Type": entry.contentType,
      "Content-Length": String(entry.bytes.length),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Camera-Fetched-At": new Date(entry.fetchedAt).toISOString()
    });
    res.send(entry.bytes);
  });

  router.post("/cameras", express.json({ limit: "12kb" }), async (req, res) => {
    if (!adminToken) return res.status(503).json({ error: "Source administration is disabled until CAMERA_AGGREGATOR_ADMIN_TOKEN is configured." });
    const supplied = String(req.get("authorization") || "");
    const expected = "Bearer " + adminToken;
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: "A valid administrator bearer token is required." });
    if (cameras.length >= MAX_CAMERAS) return res.status(409).json({ error: "The 100-source capacity has been reached." });
    try {
      const candidate = parseCameraSources(JSON.stringify([req.body]), allowedHosts)[0];
      if (cameras.some(camera => camera.id === candidate.id)) return res.status(409).json({ error: "Camera ID already exists." });
      cameras = [...cameras, candidate];
      res.status(201).json({ status: "added", id: candidate.id, note: "Runtime additions are temporary. Add the source to CAMERA_AGGREGATOR_SOURCES_JSON for durable configuration." });
      pollCamera(candidate).catch(error => console.error("[CAMERA_AGGREGATOR]", error.message));
    } catch (error) {
      res.status(422).json({ error: error.message });
    }
  });

  function start() {
    if (timer || closed || (!cameras.length && !ltaEnabled)) return;
    if (ltaEnabled) {
      refreshLtaCameras().then(() => pollAll()).catch(error => console.error("[CAMERA_AGGREGATOR]", error.message));
      ltaTimer = setInterval(() => refreshLtaCameras().then(() => pollAll()).catch(error => console.error("[CAMERA_AGGREGATOR]", error.message)), 60_000);
      ltaTimer.unref?.();
    }
    pollAll().catch(error => console.error("[CAMERA_AGGREGATOR]", error.message));
    timer = setInterval(() => pollAll().catch(error => console.error("[CAMERA_AGGREGATOR]", error.message)), pollIntervalMs);
    timer.unref?.();
  }
  function stop() {
    closed = true;
    if (timer) clearInterval(timer);
    if (ltaTimer) clearInterval(ltaTimer);
    timer = null;
    ltaTimer = null;
  }
  return { router, start, stop, pollAll, refreshLtaCameras, getStatus: () => ({ configuredSources: cameras.length, cacheEntries: cache.size, singaporeLta: { enabled: ltaEnabled, cameras: ltaCameraCount, lastSuccessAt: ltaLastSuccessAt, lastError: ltaLastError } }) };
}

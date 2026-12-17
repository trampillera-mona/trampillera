import { Router } from "express";
import rateLimit from "express-rate-limit";

const OPEN_SKY_TOKEN_URL = "https://auth.opensky-network.org/auth/realms/opensky/protocol/openid-connect/token";
const OPEN_SKY_API = "https://opensky-network.org/api";
const WEATHER_API = "https://api.weather.com/v2/pws/observations/current";
const CACHE = new Map();

function cached(key, ttlMs) {
  const item = CACHE.get(key);
  return item && item.expiresAt > Date.now() ? item.value : null;
}
function store(key, value, ttlMs) {
  CACHE.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}
function numberParam(value, fallback, min, max) {
  const number = value === undefined ? fallback : Number(value);
  if (!Number.isFinite(number) || number < min || number > max) return null;
  return number;
}
function cleanState(row) {
  return {
    icao24: row[0] || "",
    callsign: String(row[1] || "").trim(),
    originCountry: row[2] || "",
    timePosition: row[3] ?? null,
    lastContact: row[4] ?? null,
    longitude: row[5] ?? null,
    latitude: row[6] ?? null,
    barometricAltitudeM: row[7] ?? null,
    onGround: Boolean(row[8]),
    velocityMs: row[9] ?? null,
    trueTrackDeg: row[10] ?? null,
    verticalRateMs: row[11] ?? null,
    geoAltitudeM: row[13] ?? null,
    squawk: row[14] || null,
    positionSource: row[16] ?? null
  };
}
async function getOpenSkyToken(fetchImpl) {
  const existing = cached("opensky-token", 25 * 60 * 1000);
  if (existing) return existing;
  const clientId = process.env.OPENSKY_CLIENT_ID;
  const clientSecret = process.env.OPENSKY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  const body = new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret });
  const response = await fetchImpl(OPEN_SKY_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error("OpenSky authentication failed with HTTP " + response.status);
  const data = await response.json();
  if (!data.access_token) throw new Error("OpenSky did not return an access token.");
  return store("opensky-token", data.access_token, Math.max(60_000, (Number(data.expires_in) || 1800) * 1000 - 60_000));
}
export function createRavenEyeTrackingRouter({ fetchImpl = fetch } = {}) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false }));

  router.get("/status", (_req, res) => {
    res.json({
      openSky: process.env.OPENSKY_CLIENT_ID && process.env.OPENSKY_CLIENT_SECRET ? "CONFIGURED" : "NOT_CONFIGURED",
      weatherUnderground: process.env.WU_API_KEY ? "CONFIGURED" : "NOT_CONFIGURED",
      weatherProvider: "The Weather Company PWS API",
      checkedAt: new Date().toISOString()
    });
  });

  router.get("/aircraft", async (req, res) => {
    const lamin = numberParam(req.query.lamin, -10, -90, 90);
    const lomin = numberParam(req.query.lomin, 95, -180, 180);
    const lamax = numberParam(req.query.lamax, 25, -90, 90);
    const lomax = numberParam(req.query.lomax, 135, -180, 180);
    if ([lamin, lomin, lamax, lomax].some(value => value === null) || lamin >= lamax || lomin >= lomax || (lamax - lamin) * (lomax - lomin) > 2500) {
      return res.status(400).json({ status: "INVALID_REQUEST", error: "Provide a valid bounding box: lamin < lamax, lomin < lomax and area no larger than 2,500 square degrees." });
    }
    const key = ["aircraft", lamin, lomin, lamax, lomax].join(":");
    const previous = cached(key, 15_000);
    if (previous) return res.json({ ...previous, cache: "HIT" });
    try {
      const token = await getOpenSkyToken(fetchImpl);
      const url = new URL(OPEN_SKY_API + "/states/all");
      url.searchParams.set("lamin", String(lamin));
      url.searchParams.set("lomin", String(lomin));
      url.searchParams.set("lamax", String(lamax));
      url.searchParams.set("lomax", String(lomax));
      const headers = { Accept: "application/json" };
      if (token) headers.Authorization = "Bearer " + token;
      const response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(12000) });
      if (response.status === 401 && token) {
        CACHE.delete("opensky-token");
        return res.status(502).json({ status: "UPSTREAM_AUTH_ERROR", error: "OpenSky token expired; retry shortly." });
      }
      if (!response.ok) return res.status(response.status === 429 ? 429 : 502).json({ status: "UPSTREAM_ERROR", error: "OpenSky returned HTTP " + response.status });
      const data = await response.json();
      const aircraft = (data.states || []).filter(row => row[5] !== null && row[6] !== null).map(cleanState);
      const result = {
        status: "LIVE",
        provider: "OpenSky Network",
        authenticated: Boolean(token),
        dataTimestamp: data.time ? new Date(data.time * 1000).toISOString() : null,
        fetchedAt: new Date().toISOString(),
        count: aircraft.length,
        boundingBox: { lamin, lomin, lamax, lomax },
        aircraft
      };
      store(key, result, 15_000);
      res.set("Cache-Control", "private, max-age=10");
      return res.json({ ...result, cache: "MISS" });
    } catch (error) {
      return res.status(502).json({ status: "UNAVAILABLE", error: error.name === "TimeoutError" ? "OpenSky request timed out." : error.message });
    }
  });

  router.get("/weather", async (req, res) => {
    const stationId = String(req.query.stationId || "").trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(stationId)) return res.status(400).json({ status: "INVALID_REQUEST", error: "A valid Weather Underground Personal Weather Station ID is required." });
    const apiKey = process.env.WU_API_KEY;
    if (!apiKey) return res.status(503).json({ status: "NOT_CONFIGURED", provider: "Weather Underground / The Weather Company", error: "Set WU_API_KEY on the server to enable this connector." });
    const key = "weather:" + stationId;
    const previous = cached(key, 5 * 60 * 1000);
    if (previous) return res.json({ ...previous, cache: "HIT" });
    try {
      const url = new URL(WEATHER_API);
      url.searchParams.set("stationId", stationId);
      url.searchParams.set("format", "json");
      url.searchParams.set("units", "m");
      url.searchParams.set("numericPrecision", "decimal");
      url.searchParams.set("apiKey", apiKey);
      const response = await fetchImpl(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
      if (!response.ok) return res.status(response.status === 429 ? 429 : 502).json({ status: "UPSTREAM_ERROR", error: "Weather Underground API returned HTTP " + response.status });
      const data = await response.json();
      const observation = data.observations?.[0];
      if (!observation) return res.status(404).json({ status: "NO_CURRENT_OBSERVATION", error: "No current observation was returned for this station." });
      const metric = observation.metric || {};
      const result = {
        status: "LIVE",
        provider: "Weather Underground / The Weather Company",
        stationId: observation.stationID || stationId,
        neighborhood: observation.neighborhood || null,
        country: observation.country || null,
        latitude: observation.lat ?? null,
        longitude: observation.lon ?? null,
        observedAt: observation.obsTimeUtc || null,
        temperatureC: metric.temp ?? null,
        feelsLikeC: metric.heatIndex ?? metric.windChill ?? null,
        humidityPct: observation.humidity ?? null,
        windKph: metric.windSpeed ?? null,
        windGustKph: metric.windGust ?? null,
        windDirectionDeg: observation.winddir ?? null,
        pressureHpa: metric.pressure ?? null,
        precipitationRateMmH: metric.precipRate ?? null,
        precipitationTodayMm: metric.precipTotal ?? null,
        qualityControl: observation.qcStatus ?? null,
        fetchedAt: new Date().toISOString()
      };
      store(key, result, 5 * 60 * 1000);
      res.set("Cache-Control", "private, max-age=60");
      return res.json({ ...result, cache: "MISS" });
    } catch (error) {
      return res.status(502).json({ status: "UNAVAILABLE", error: error.name === "TimeoutError" ? "Weather API request timed out." : error.message });
    }
  });

  return router;
}

#!/usr/bin/env node
/**
 * NYONYA public smoke test.
 *
 * Usage:
 *   NYONYA_BASE_URL=https://trampillera.onrender.com node app/scripts/nyonya-smoke-test.mjs
 *   node app/scripts/nyonya-smoke-test.mjs https://trampillera.onrender.com
 *
 * Read-only GET requests only. Does not modify production data.
 */
const baseUrl = (process.argv[2] || process.env.NYONYA_BASE_URL || "http://localhost:10000").replace(/\/+$/, "");
const timeoutMs = Number(process.env.NYONYA_SMOKE_TIMEOUT_MS || 15000);

const checks = [
  ["/nyonya/", "homepage"],
  ["/nyonya/news/", "news section"],
  ["/nyonya/discover/", "discovery section"],
  ["/nyonya/weather/", "weather section"],
  ["/nyonya/map/", "map section"],
  ["/nyonya/beaches/", "beaches section"],
  ["/nyonya/restaurants/", "restaurants section"],
  ["/nyonya/stay/", "accommodation section"],
  ["/nyonya/clubs/", "clubs section"],
  ["/nyonya/travel/", "travel section"],
  ["/nyonya/market/", "marketplace section"],
  ["/nyonya/shops/", "shops section"],
  ["/nyonya/business/", "business section"],
  ["/nyonya/events/", "events section"],
  ["/nyonya/radio/", "radio section"],
  ["/nyonya/tv/", "TV section"],
  ["/nyonya/culture/", "culture section"],
  ["/nyonya/community/", "community section"],
  ["/nyonya/assistant/", "assistant section"],
  ["/ready", "readiness endpoint"],
  ["/api/health", "health endpoint"],
  ["/api/v1/news", "public news API"],
  ["/api/localization", "localization API"],
];

const results = await Promise.all(checks.map(async ([path, label]) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const response = await fetch(new URL(path, baseUrl), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "NYONYA-Smoke-Test/1.0" },
    });
    const elapsedMs = Math.round(performance.now() - started);
    const contentType = response.headers.get("content-type") || "";
    await response.arrayBuffer();
    return { path, label, status: response.status, elapsedMs, contentType, ok: response.status >= 200 && response.status < 400 };
  } catch (error) {
    return { path, label, status: "ERROR", elapsedMs: Math.round(performance.now() - started), error: error.name === "AbortError" ? `timeout after ${timeoutMs}ms` : error.message, ok: false };
  } finally {
    clearTimeout(timer);
  }
}));

const width = Math.max(...results.map(x => x.path.length));
for (const result of results) {
  const state = result.ok ? "PASS" : "FAIL";
  const detail = result.status === "ERROR" ? result.error : `HTTP ${result.status} · ${result.elapsedMs}ms · ${result.contentType}`;
  console.log(`[${state}] ${result.path.padEnd(width)}  ${detail}`);
}

const failed = results.filter(x => !x.ok);
console.log(`\nNYONYA smoke test: ${results.length - failed.length}/${results.length} passed · base=${baseUrl}`);
if (failed.length) process.exitCode = 1;

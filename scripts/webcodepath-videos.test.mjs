import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeYouTubeOEmbed } from "../app/webcodepath-videos.js";

test("normalizes official YouTube oEmbed metadata", () => {
  const result = normalizeYouTubeOEmbed({
    title: "A programming lesson",
    author_name: "freeCodeCamp.org",
    author_url: "https://www.youtube.com/@freecodecamp",
    thumbnail_url: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg"
  }, "abcdefghijk");
  assert.equal(result.ok, true);
  assert.equal(result.value.title, "A programming lesson");
  assert.equal(result.value.creatorName, "freeCodeCamp.org");
});

test("rejects malformed video IDs", () => {
  assert.equal(normalizeYouTubeOEmbed({title:"x",author_name:"x",thumbnail_url:"https://i.ytimg.com/x"}, "bad").ok, false);
});

test("rejects non-YouTube author and thumbnail URLs", () => {
  const result = normalizeYouTubeOEmbed({
    title: "A programming lesson",
    author_name: "Unknown",
    author_url: "https://example.com/channel",
    thumbnail_url: "https://example.com/image.jpg"
  }, "abcdefghijk");
  assert.equal(result.ok, false);
});

test("catalogue migration links registered videos to JARVISER and records metadata sync outcomes", async () => {
  const sql = await readFile(new URL("../app/migrations/0015_webcodepath_video_catalog.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS webcodepath_video_catalog/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS webcodepath_video_sync_events/);
  assert.match(sql, /REFERENCES jarviser_sources\(id\)/);
  assert.match(sql, /REFERENCES jarviser_media_assets\(id\)/);
  assert.match(sql, /REFERENCES jarviser_source_connectors\(id\)/);
  assert.match(sql, /https:\/\/www\.youtube\.com\/oembed/);
  assert.doesNotMatch(sql, /jarviser_intelligence_events/);
});

test("catalogue API applies filters and returns a stable next-page cursor", async () => {
  const { createWebCodePathRouter } = await import("../app/webcodepath-videos.js");
  const handlers = {};
  const express = { Router: () => ({
    get(path, handler) { handlers["GET " + path] = handler; },
    post() {}
  }) };
  let capturedSql = "";
  let capturedValues = [];
  const rows = Array.from({ length: 7 }, (_, index) => ({ video_id: "video-" + index }));
  const pool = { query: async (sql, values) => {
    capturedSql = sql;
    capturedValues = values;
    return { rows };
  } };
  const router = createWebCodePathRouter(express, pool);
  let payload;
  let status;
  await handlers["GET /videos"](
    { query: { limit: "6", offset: "6", category: "web", level: "Beginner", q: "css" } },
    { set(name, value) { status = [name, value]; }, json(value) { payload = value; } },
    error => { throw error; }
  );
  assert.match(capturedSql, /v\.category=\$1/);
  assert.match(capturedSql, /v\.level=\$2/);
  assert.match(capturedSql, /v\.title ILIKE \$3/);
  assert.deepEqual(capturedValues, ["web", "Beginner", "%css%", 7, 6]);
  assert.equal(payload.items.length, 6);
  assert.equal(payload.hasMore, true);
  assert.equal(payload.nextOffset, 12);
  assert.deepEqual(status, ["Cache-Control", "public, max-age=30, stale-while-revalidate=60"]);
});

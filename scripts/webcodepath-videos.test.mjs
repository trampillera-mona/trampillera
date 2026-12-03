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

import test from "node:test";
import assert from "node:assert/strict";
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

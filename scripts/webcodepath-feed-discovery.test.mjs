import test from "node:test";
import assert from "node:assert/strict";
import { parseYouTubeFeed, classifyVideoCategory } from "../app/scripts/collect-webcodepath-feeds.mjs";

test("parses unique video entries only from the approved channel", () => {
  const xml = `<?xml version="1.0"?><feed>
    <entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>CHANNEL_A</yt:channelId><published>2026-12-01T10:00:00+00:00</published></entry>
    <entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>CHANNEL_A</yt:channelId><published>2026-12-01T10:00:00+00:00</published></entry>
    <entry><yt:videoId>lmnopqrstuv</yt:videoId><yt:channelId>CHANNEL_B</yt:channelId><published>2026-12-02T10:00:00+00:00</published></entry>
  </feed>`;
  assert.deepEqual(parseYouTubeFeed(xml, "CHANNEL_A"), [
    { videoId: "abcdefghijk", channelId: "CHANNEL_A", publishedAt: "2026-12-01" }
  ]);
});

test("rejects invalid and undated entries", () => {
  const xml = `<feed>
    <entry><yt:videoId>short</yt:videoId><yt:channelId>CHANNEL_A</yt:channelId><published>2026-12-01T10:00:00Z</published></entry>
    <entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>CHANNEL_A</yt:channelId></entry>
  </feed>`;
  assert.deepEqual(parseYouTubeFeed(xml, "CHANNEL_A"), []);
  assert.throws(() => parseYouTubeFeed("x".repeat(2 * 1024 * 1024 + 1)), /invalid_or_too_large/);
});

test("classifies new videos into the existing WEBCodePath taxonomy", () => {
  assert.equal(classifyVideoCategory("Build an AI Agent with Python"), "ai");
  assert.equal(classifyVideoCategory("PostgreSQL Database Design"), "data");
  assert.equal(classifyVideoCategory("Docker and Kubernetes"), "devops");
  assert.equal(classifyVideoCategory("React and CSS Full Stack Web Development"), "web");
  assert.equal(classifyVideoCategory("Learn C++ Programming"), "programming");
});

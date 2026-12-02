import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../app/public/defence-industry-live/index.html", import.meta.url), "utf8");

test("DIL consumes the shared Classic Portal public newsroom API", () => {
  assert.match(html, /https:\/\/trampillera\.com\/api\/v1\/news/);
  assert.match(html, /credentials:\s*["']omit["']/);
  for (const field of ["title", "summary", "original_url", "published_at", "image_url", "category", "region_tags", "source_name"]) {
    assert.ok(html.includes("item." + field), "DIL mapping must consume " + field);
  }
  assert.match(html, /VERIFIED_AND_PUBLISHED/);
  assert.match(html, /APPROVED_AND_ENABLED/);
});

test("Balkans desk is available from the main navigation and filters the shared newsroom", () => {
  assert.match(html, /href="#balkans">BALKANS NEWS/);
  assert.match(html, /id="balkans"/);
  assert.match(html, /id="balkansNewsItems"/);
  for (const tag of ["southern-serbia", "kosovo-metohija", "serbia", "western-balkans", "regional"]) {
    assert.ok(html.includes('"'+tag+'"'), "missing Balkans region tag: " + tag);
  }
  assert.match(html, /Balkans News &(?:amp;)? Industry Desk/);
  assert.match(html, /APPROVED BALKANS COVERAGE/);
});

test("DIL footer contains social sharing icons and Google Maps with a full-map link", () => {
  assert.match(html, /class="footer-social"/);
  for (const network of ["LinkedIn", "Facebook", "Share on X", "Telegram", "WhatsApp"]) {
    assert.ok(html.includes('aria-label="' + network + '"') || html.includes('title="' + network + '"'), "missing social network " + network);
  }
  assert.match(html, /maps\.google\.com\/maps\?q=Vranje/);
  assert.match(html, /www\.google\.com\/maps\/search/);
  assert.match(html, /OPEN FULL GOOGLE MAP/);
});

test("existing six publisher RSS monitoring panels remain intact and separate", () => {
  for (const id of ["air", "naval", "space", "unmanned", "industry", "global"]) {
    assert.match(html, new RegExp('id:"' + id + '"'));
  }
  assert.match(html, /api\.rss2json\.com/);
  assert.match(html, /refreshNewsFeeds\(false\)/);
  assert.match(html, /UNVERIFIED/);
});

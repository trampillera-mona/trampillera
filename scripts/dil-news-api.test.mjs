import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../app/public/defence-industry-live/index.html", import.meta.url), "utf8");

test("DIL consumes the shared Classic Portal public API", () => {
  assert.match(html, /https:\/\/trampillera\.com\/api\/v1\/news/);
  assert.match(html, /\/api\/v1\/news\/sources/);
  assert.match(html, /credentials:"omit"/);
  assert.match(html, /cache:"no-store"/);
});

test("DIL enforces the API editorial and source-rights response contract", () => {
  assert.match(html, /VERIFIED_AND_PUBLISHED/);
  assert.match(html, /APPROVED_AND_ENABLED/);
  assert.match(html, /editorialGate/);
  assert.match(html, /sourceRightsGate/);
});

test("Balkans desk filters the shared stream by the agreed regional tags", () => {
  for (const tag of ["southern-serbia", "kosovo-metohija", "serbia", "western-balkans", "regional"]) {
    assert.ok(html.includes('"'+tag+'"'), "missing Balkans region tag: "+tag);
  }
  assert.match(html, /balkansNewsItems/);
});

test("existing publisher RSS monitoring remains present as a separate source-monitoring layer", () => {
  assert.match(html, /api\.rss2json\.com/);
  assert.match(html, /refreshNewsFeeds\(false\)/);
  assert.match(html, /UNVERIFIED · EXTERNAL SOURCE MATERIAL/);
});

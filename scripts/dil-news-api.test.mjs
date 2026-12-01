import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../app/public/defence-industry-live/index.html", import.meta.url), "utf8");

test("DIL consumes the shared Classic Portal public newsroom API", () => {
  assert.match(html, /https:\/\/trampillera\.com\/api\/v1\/news\?limit=20/);
  assert.match(html, /credentials:\s*["']omit["']/);
  for (const field of ["title", "summary", "original_url", "published_at", "image_url", "category", "region_tags", "source_name"]) {
    assert.ok(html.includes("item." + field), "DIL mapping must consume " + field);
  }
  assert.match(html, /VERIFIED \/ PUBLISHED/);
  assert.match(html, /OPEN ORIGINAL SOURCE/);
  assert.match(html, /rights-approved,\s*editor-verified and published records/);
});

test("DIL publisher RSS monitoring remains present and separate", () => {
  for (const id of ["air", "naval", "space", "unmanned", "industry", "global"]) {
    assert.match(html, new RegExp('id:"' + id + '"'));
  }
  assert.match(html, /Publisher RSS monitoring remains separate/);
});

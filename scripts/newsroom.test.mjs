import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeReviewInput, publicNewsEligibility, validateNewsSourceUrl, normalizeLocalAudience, NEWS_COUNTRIES, NEWS_LANGUAGES } from "../app/newsroom.js";

test("source URLs must be HTTPS and cannot target local or credentialed endpoints", () => {
  assert.equal(validateNewsSourceUrl("https://publisher.example/feed.xml"), true);
  assert.equal(validateNewsSourceUrl("http://publisher.example/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://user:pass@publisher.example/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://localhost/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://127.0.0.1/feed.xml"), false);
});

test("public distribution requires enabled source, approved rights, verified and published item", () => {
  const base = { enabled:true, rights_status:"APPROVED", verification_status:"VERIFIED", publication_status:"PUBLISHED" };
  assert.equal(publicNewsEligibility(base), true);
  assert.equal(publicNewsEligibility({ ...base, rights_status:"PENDING_REVIEW" }), false);
  assert.equal(publicNewsEligibility({ ...base, verification_status:"UNVERIFIED" }), false);
  assert.equal(publicNewsEligibility({ ...base, publication_status:"DRAFT" }), false);
  assert.equal(publicNewsEligibility({ ...base, enabled:false }), false);
});

test("publication cannot be requested without verified status", () => {
  assert.equal(normalizeReviewInput({ verificationStatus:"UNVERIFIED", publicationStatus:"PUBLISHED" }), null);
  assert.deepEqual(normalizeReviewInput({ verificationStatus:"VERIFIED", publicationStatus:"PUBLISHED", verificationNotes:"Checked against two primary sources." }), {
    verificationStatus:"VERIFIED", publicationStatus:"PUBLISHED", verificationNotes:"Checked against two primary sources."
  });
  assert.equal(normalizeReviewInput({ verificationStatus:"UNKNOWN", publicationStatus:"DRAFT" }), null);
});

test("Balkan local editions use local-impact framing without collapsing language identity", () => {
  for (const country of ["RS","XK","BA","ME","HR","AL","MK","SI","BG","RO"]) {
    assert.equal(normalizeLocalAudience(country), "LOCAL_IMPACT");
    assert.equal(NEWS_COUNTRIES.includes(country), true);
  }
  assert.equal(normalizeLocalAudience("WB"), "REGIONAL_CONTEXT");
  assert.equal(normalizeLocalAudience("INT"), "INTERNATIONAL_CONTEXT");
  for (const language of ["sr-Cyrl","sr-Latn","sq","bs","hr","cnr","mk","sl","bg","ro","en"]) {
    assert.equal(NEWS_LANGUAGES.includes(language), true);
  }
});


test("feed intake handles all unique-index conflicts without fragile index inference", async () => {
  const server = await readFile(new URL("../app/server.js", import.meta.url), "utf8");
  assert.ok(server.includes("ON CONFLICT DO NOTHING RETURNING id"));
  assert.ok(server.includes("WHERE original_url=$1 AND publication_status<>'ARCHIVED' RETURNING id"));
});

test("authenticated newsroom intake desk exposes per-item local metadata without publishing drafts", async () => {
  const server = await readFile(new URL("../app/server.js", import.meta.url), "utf8");
  const page = await readFile(new URL("../app/public/control/newsroom/index.html", import.meta.url), "utf8");
  assert.ok(server.includes('app.get("/control/newsroom/",requireAuth,requireAdmin'));
  assert.ok(server.includes("i.country_code,i.region_name,i.language_code,i.audience_mode,i.local_relevance"));
  assert.ok(page.includes("/api/control/newsroom/items"));
  assert.ok(page.includes("Mark verified · keep unpublished"));
  assert.ok(page.includes("RSS access does not grant republication rights"));
});

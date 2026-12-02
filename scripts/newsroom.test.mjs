import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeReviewInput, publicNewsEligibility, validateNewsSourceUrl, normalizeLocalAudience, inferNewsCountry, isInternationalFeedItem, buildLocalRelevance, NEWS_COUNTRIES, NEWS_LANGUAGES, extractNewsImage, isPublisherArticleUrl } from "../app/newsroom.js";

test("source URLs must be HTTPS and cannot target local or credentialed endpoints", () => {
  assert.equal(validateNewsSourceUrl("https://publisher.example/feed.xml"), true);
  assert.equal(validateNewsSourceUrl("http://publisher.example/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://user:pass@publisher.example/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://localhost/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://127.0.0.1/feed.xml"), false);
});

test("public distribution requires enabled source, approved rights, verified and published item", () => {
  const base = { enabled:true, rights_status:"APPROVED", verification_status:"VERIFIED", publication_status:"PUBLISHED", image_url:"https://publisher.example/images/story.jpg" };
  assert.equal(publicNewsEligibility(base), true);
  assert.equal(publicNewsEligibility({ ...base, rights_status:"PENDING_REVIEW" }), false);
  assert.equal(publicNewsEligibility({ ...base, verification_status:"UNVERIFIED" }), false);
  assert.equal(publicNewsEligibility({ ...base, publication_status:"DRAFT" }), false);
  assert.equal(publicNewsEligibility({ ...base, enabled:false }), false);
  assert.equal(publicNewsEligibility({ ...base, image_url:"" }), false);
});

test("publication cannot be requested without verified status", () => {
  assert.equal(normalizeReviewInput({ verificationStatus:"UNVERIFIED", publicationStatus:"PUBLISHED" }), null);
  assert.deepEqual(normalizeReviewInput({ verificationStatus:"VERIFIED", publicationStatus:"PUBLISHED", verificationNotes:"Checked against two primary sources." }), {
    verificationStatus:"VERIFIED", publicationStatus:"PUBLISHED", verificationNotes:"Checked against two primary sources."
  });
  assert.equal(normalizeReviewInput({ verificationStatus:"UNKNOWN", publicationStatus:"DRAFT" }), null);
  assert.equal(normalizeReviewInput({ verificationStatus:"PARTIALLY_VERIFIED", publicationStatus:"DRAFT" }), null);
  assert.deepEqual(normalizeReviewInput({ verificationStatus:"PARTIALLY_VERIFIED", publicationStatus:"DRAFT", verificationNotes:"One official source checked; independent corroboration pending." }), {
    verificationStatus:"PARTIALLY_VERIFIED", publicationStatus:"DRAFT", verificationNotes:"One official source checked; independent corroboration pending."
  });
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

test("regional feed classification distinguishes local, cross-border and world sections", () => {
  assert.equal(inferNewsCountry("Novi Sad Serbia"), "RS");
  assert.equal(inferNewsCountry("Sarajevo Bosnia and Herzegovina"), "BA");
  assert.equal(isInternationalFeedItem("World", "", "https://n1info.rs/svet/example/"), true);
  assert.equal(isInternationalFeedItem("Local municipal project", "", "https://n1info.rs/srbija/example/"), false);
  assert.match(buildLocalRelevance("LOCAL_IMPACT"), /employment.*public spending.*infrastructure/i);
  assert.match(buildLocalRelevance("REGIONAL_CONTEXT"), /cross-border effects/i);
});

test("article image metadata is extracted only as HTTPS and image lookups stay on publisher domain", () => {
  const html = '<html><head><meta property="og:image" content="/media/story.jpg"></head></html>';
  assert.equal(extractNewsImage(html,"https://publisher.example/story/1"),"https://publisher.example/media/story.jpg");
  assert.equal(extractNewsImage('<meta name="twitter:image" content="http://cdn.example/story.jpg">',"https://publisher.example/story/1"),"");
  assert.equal(isPublisherArticleUrl("https://news.publisher.example/story/1","https://publisher.example"),true);
  assert.equal(isPublisherArticleUrl("https://attacker.example/story/1","https://publisher.example"),false);
});

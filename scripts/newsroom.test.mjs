import test from "node:test";
import assert from "node:assert/strict";
import { normalizeReviewInput, publicNewsEligibility, validateNewsSourceUrl } from "../app/newsroom.js";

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

import test from "node:test";
import assert from "node:assert/strict";
import {
  validateSourceUrl, parseSourcePayload, createEvidenceRecord, evaluateEvidenceReview
} from "../app/jarviser-ingestion.js";

const base = {
  sourceId: "SRC-001",
  sourceType: "WEB_PAGE",
  sourceUrl: "https://publisher.example/reports/ai.html",
  sourceTitle: "Publisher",
  accessBasis: "PUBLIC_ACCESS",
  rightsStatus: "APPROVED",
  capturedAt: "2026-12-03T16:00:00Z",
  content: "<html><head><title>Report &amp; analysis</title><meta name=\"description\" content=\"A source summary\"></head><body><script>ignoreSecret()</script><article><h1>Evidence</h1><p>Observed facts.</p></article></body></html>"
};

test("source URL policy rejects insecure, credentialed and local targets", () => {
  assert.equal(validateSourceUrl("https://publisher.example/a"), true);
  assert.equal(validateSourceUrl("http://publisher.example/a"), false);
  assert.equal(validateSourceUrl("https://user:pass@publisher.example/a"), false);
  assert.equal(validateSourceUrl("https://localhost/a"), false);
  assert.equal(validateSourceUrl("https://host.local/a"), false);
  assert.equal(validateSourceUrl("https://10.0.0.8/a"), false);
  assert.equal(validateSourceUrl("https://192.168.1.5/a"), false);
  assert.equal(validateSourceUrl("https://[fd00::1]/a"), false);
});

test("HTML parser extracts title and text while removing executable content", () => {
  const parsed = parseSourcePayload({ sourceType: "WEB_PAGE", content: base.content });
  assert.equal(parsed.ok, true);
  assert.equal(parsed.value.title, "Report & analysis");
  assert.match(parsed.value.text, /Observed facts/);
  assert.doesNotMatch(parsed.value.text, /ignoreSecret/);
  assert.equal(parsed.value.parserVersion, "jarviser-ingestion-0.1.0");
});

test("RSS and Atom item parsing extracts supplied item fields without fetching the feed", () => {
  const rss = parseSourcePayload({ sourceType: "RSS_ITEM", content: "<item><title>Launch</title><description><![CDATA[<p>Payload summary</p>]]></description></item>" });
  assert.equal(rss.ok, true);
  assert.equal(rss.value.title, "Launch");
  assert.match(rss.value.text, /Payload summary/);
  const atom = parseSourcePayload({ sourceType: "ATOM_ITEM", content: "<entry><title>Update</title><summary>Atom summary</summary></entry>" });
  assert.equal(atom.ok, true);
  assert.equal(atom.value.title, "Update");
  assert.match(atom.value.text, /Atom summary/);
});

test("video transcript parsing removes cue timestamps but preserves speech", () => {
  const parsed = parseSourcePayload({ sourceType: "VIDEO_TRANSCRIPT", content: "00:00:01.200\nWelcome to the lesson.\n00:00:03.000\nThe next section begins." });
  assert.equal(parsed.ok, true);
  assert.match(parsed.value.text, /Welcome to the lesson/);
  assert.doesNotMatch(parsed.value.text, /00:00:01/);
});

test("evidence records preserve provenance and always begin UNVERIFIED", () => {
  const result = createEvidenceRecord(base);
  assert.equal(result.ok, true);
  assert.equal(result.value.verificationStatus, "UNVERIFIED");
  assert.equal(result.value.publicationStatus, "NOT_PUBLISHED");
  assert.equal(result.value.sourceId, "SRC-001");
  assert.match(result.value.contentHash, /^[a-f0-9]{64}$/);
  assert.equal(result.value.accessBasis, "PUBLIC_ACCESS");
});

test("invalid rights basis, timestamps and missing content are rejected", () => {
  assert.equal(createEvidenceRecord({ ...base, rightsStatus: "UNKNOWN" }).ok, false);
  assert.equal(createEvidenceRecord({ ...base, accessBasis: "" }).ok, false);
  assert.equal(createEvidenceRecord({ ...base, capturedAt: "not-a-date" }).ok, false);
  assert.equal(createEvidenceRecord({ ...base, content: "" }).ok, false);
});

test("verification requires reviewer, method, timestamp and at least two evidence references", () => {
  const record = createEvidenceRecord(base).value;
  const incomplete = evaluateEvidenceReview(record, {
    status: "VERIFIED", reviewerId: "editor-1", method: "Compare claims",
    checkedAt: "2026-12-03T16:30:00Z", evidenceRefs: ["SRC-002"]
  });
  assert.equal(incomplete.ok, false);
  assert.ok(incomplete.errors.includes("verified_requires_two_evidence_references"));

  const reviewed = evaluateEvidenceReview(record, {
    status: "VERIFIED", reviewerId: "editor-1", method: "Compare the primary record and independent corroboration",
    checkedAt: "2026-12-03T16:30:00Z", evidenceRefs: ["SRC-002", "SRC-003"]
  });
  assert.equal(reviewed.ok, true);
  assert.equal(reviewed.value.publicationAllowed, true);
});

test("verification status does not override unapproved rights", () => {
  const record = createEvidenceRecord({ ...base, rightsStatus: "PENDING_REVIEW" }).value;
  const reviewed = evaluateEvidenceReview(record, {
    status: "VERIFIED", reviewerId: "editor-1", method: "Compare two evidence records",
    checkedAt: "2026-12-03T16:30:00Z", evidenceRefs: ["SRC-002", "SRC-003"]
  });
  assert.equal(reviewed.ok, true);
  assert.equal(reviewed.value.publicationAllowed, false);
});

test("partial and disputed reviews require explanatory notes", () => {
  const record = createEvidenceRecord(base).value;
  assert.equal(evaluateEvidenceReview(record, {
    status: "PARTIALLY_VERIFIED", reviewerId: "editor-1", method: "Primary source check",
    checkedAt: "2026-12-03T16:30:00Z"
  }).ok, false);
  assert.equal(evaluateEvidenceReview(record, {
    status: "DISPUTED", reviewerId: "editor-1", method: "Contradictory evidence",
    notes: "Two records conflict.", checkedAt: "2026-12-03T16:30:00Z"
  }).ok, true);
});

test("a verified record can be reopened as disputed with an auditable review", () => {
  const record = { ...createEvidenceRecord(base).value, verificationStatus: "VERIFIED" };
  const reviewed = evaluateEvidenceReview(record, {
    status: "DISPUTED", reviewerId: "editor-2", method: "Reassess after contradictory primary evidence",
    notes: "A newly discovered record conflicts with the earlier conclusion.",
    checkedAt: "2026-12-03T17:30:00Z", evidenceRefs: ["SRC-004"]
  });
  assert.equal(reviewed.ok, true);
  assert.equal(reviewed.value.verificationStatus, "DISPUTED");
});

import crypto from "node:crypto";
import { isIP } from "node:net";

export const SOURCE_TYPES = Object.freeze([
  "WEB_PAGE", "RSS_ITEM", "ATOM_ITEM", "VIDEO_METADATA",
  "VIDEO_TRANSCRIPT", "VIDEO_CAPTIONS", "DOCUMENT_TEXT", "API_RECORD"
]);
export const ACCESS_BASES = Object.freeze([
  "PUBLIC_ACCESS", "LICENSED", "USER_PROVIDED", "OFFICIAL_API", "AUTHORIZED_FEED"
]);
export const RIGHTS_STATES = Object.freeze(["APPROVED", "PENDING_REVIEW", "RESTRICTED"]);
export const EVIDENCE_STATES = Object.freeze(["UNVERIFIED", "PARTIALLY_VERIFIED", "VERIFIED", "DISPUTED"]);

const clean = (value, max = 500) => typeof value === "string" ? value.trim().slice(0, max) : "";
const validDate = value => Number.isFinite(Date.parse(value || ""));

function isNonPublicAddress(hostname) {
  const host = hostname.replace(/^\\[|\\]$/g, "").toLowerCase();
  const version = isIP(host);
  if (!version) return false;
  if (version === 4) {
    const octets = host.split(".").map(Number);
    const [a,b] = octets;
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19));
  }
  return host === "::" || host === "::1" || host.startsWith("fc") ||
    host.startsWith("fd") || host.startsWith("fe8") ||
    host.startsWith("fe9") || host.startsWith("fea") ||
    host.startsWith("feb") || host.startsWith("::ffff:");
}

export function validateSourceUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username && !url.password && !url.port && !url.hash &&
      !["localhost", "127.0.0.1", "::1"].includes(url.hostname.toLowerCase()) &&
      !url.hostname.endsWith(".local") &&
      !isNonPublicAddress(url.hostname);
  } catch {
    return false;
  }
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function extractTag(xml, names) {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = String(xml || "").match(new RegExp("<" + escaped + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + escaped + "\\s*>", "i"));
    if (match) return decodeEntities(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, " ").trim());
  }
  return "";
}

export function parseSourcePayload({ sourceType, content, title = "", summary = "" } = {}) {
  const type = clean(sourceType, 40).toUpperCase();
  const raw = typeof content === "string" ? content : "";
  if (!raw.trim() || raw.length > 250000) {
    return { ok: false, errors: ["content_required_or_too_large"] };
  }
  if (!SOURCE_TYPES.includes(type)) return { ok: false, errors: ["source_type_not_supported"] };

  let parsedTitle = clean(title, 500);
  let parsedSummary = clean(summary, 4000);
  let text = raw;

  if (type === "WEB_PAGE") {
    const titleMatch = raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    parsedTitle ||= decodeEntities(titleMatch?.[1]?.replace(/<[^>]+>/g, " ").trim() || "");
    const descriptionMatch = raw.match(/<meta\b(?=[^>]*(?:name|property)=[\"'](?:description|og:description)[\"'])(?=[^>]*content=[\"']([^\"]*)[\"'])[^>]*>/i);
    parsedSummary ||= decodeEntities(descriptionMatch?.[1] || "");
    text = raw
      .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(br|hr)\b[^>]*>/gi, "\n")
      .replace(/<\/(p|div|article|section|h[1-6]|li|blockquote|tr)\s*>/gi, "\n")
      .replace(/<[^>]+>/g, " ");
  } else if (type === "RSS_ITEM" || type === "ATOM_ITEM") {
    parsedTitle ||= extractTag(raw, ["title"]);
    parsedSummary ||= extractTag(raw, ["description", "summary", "content"]);
    text = parsedSummary || extractTag(raw, ["content:encoded", "content"]);
  } else if (type === "VIDEO_TRANSCRIPT" || type === "VIDEO_CAPTIONS") {
    text = raw.replace(/^\s*\[?\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?\]?\s*/gm, "");
  }

  const normalizedText = decodeEntities(text)
    .replace(/<[^>]+>/g, " ")
    .replace(/[\t\u00a0 ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 200000);

  if (!normalizedText) return { ok: false, errors: ["no_extractable_text"] };
  return {
    ok: true,
    value: {
      title: parsedTitle || "Untitled source item",
      summary: parsedSummary,
      text: normalizedText,
      sourceType: type,
      contentHash: crypto.createHash("sha256").update(raw).digest("hex"),
      parserVersion: "jarviser-ingestion-0.1.0"
    }
  };
}

export function createEvidenceRecord(input = {}) {
  const errors = [];
  const sourceId = clean(input.sourceId, 100);
  const sourceType = clean(input.sourceType, 40).toUpperCase();
  const sourceUrl = clean(input.sourceUrl, 2048);
  const accessBasis = clean(input.accessBasis, 40).toUpperCase();
  const rightsStatus = clean(input.rightsStatus, 40).toUpperCase();
  const capturedAt = clean(input.capturedAt, 80);
  if (!sourceId) errors.push("source_id_required");
  if (!SOURCE_TYPES.includes(sourceType)) errors.push("source_type_not_supported");
  if (!validateSourceUrl(sourceUrl)) errors.push("source_url_must_be_public_https");
  if (!ACCESS_BASES.includes(accessBasis)) errors.push("access_basis_required");
  if (!RIGHTS_STATES.includes(rightsStatus)) errors.push("rights_status_invalid");
  if (!validDate(capturedAt)) errors.push("captured_at_invalid");
  if (errors.length) return { ok: false, errors };

  const parsed = parseSourcePayload({
    sourceType,
    content: input.content,
    title: input.title,
    summary: input.summary
  });
  if (!parsed.ok) return parsed;

  return {
    ok: true,
    value: {
      documentId: crypto.randomUUID(),
      sourceId,
      sourceType,
      sourceUrl,
      sourceTitle: clean(input.sourceTitle, 240),
      accessBasis,
      rightsStatus,
      capturedAt: new Date(capturedAt).toISOString(),
      title: parsed.value.title,
      summary: parsed.value.summary,
      text: parsed.value.text,
      contentHash: parsed.value.contentHash,
      parserVersion: parsed.value.parserVersion,
      verificationStatus: "UNVERIFIED",
      publicationStatus: "NOT_PUBLISHED"
    }
  };
}

export function evaluateEvidenceReview(record, review = {}) {
  if (!record || record.verificationStatus !== "UNVERIFIED" &&
      record.verificationStatus !== "PARTIALLY_VERIFIED") {
    return { ok: false, errors: ["record_not_reviewable"] };
  }
  const status = clean(review.status, 40).toUpperCase();
  const reviewerId = clean(review.reviewerId, 120);
  const method = clean(review.method, 1000);
  const notes = clean(review.notes, 5000);
  const evidenceRefs = Array.isArray(review.evidenceRefs)
    ? [...new Set(review.evidenceRefs.map(value => clean(value, 120)).filter(Boolean))]
    : [];
  const errors = [];
  if (!EVIDENCE_STATES.includes(status) || status === "UNVERIFIED") errors.push("review_status_invalid");
  if (!reviewerId) errors.push("reviewer_required");
  if (!method) errors.push("verification_method_required");
  if (!validDate(review.checkedAt)) errors.push("checked_at_invalid");
  if (status === "VERIFIED" && evidenceRefs.length < 2) errors.push("verified_requires_two_evidence_references");
  if (status === "PARTIALLY_VERIFIED" && !notes) errors.push("partial_verification_notes_required");
  if (status === "DISPUTED" && !notes) errors.push("dispute_notes_required");
  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      verificationStatus: status,
      reviewerId,
      method,
      notes,
      evidenceRefs,
      checkedAt: new Date(review.checkedAt).toISOString(),
      publicationAllowed: status === "VERIFIED" && record.rightsStatus === "APPROVED"
    }
  };
}

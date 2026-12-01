export const NEWS_CATEGORIES = Object.freeze([
  "aerospace-space", "maritime-shipbuilding", "defence-technology",
  "electronics-robotics", "industrial-production", "defence-markets-economics",
  "energy-infrastructure", "research-innovation", "supply-chains",
  "international-events", "strategy-analysis"
]);

export const NEWS_REGIONS = Object.freeze([
  "southern-serbia", "kosovo-metohija", "western-balkans", "serbia", "regional"
]);

export function validateNewsSourceUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      !url.port && !url.hash && !url.search &&
      !["localhost", "127.0.0.1", "::1"].includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function publicNewsEligibility(item) {
  return Boolean(item &&
    item.enabled === true &&
    item.rights_status === "APPROVED" &&
    item.verification_status === "VERIFIED" &&
    item.publication_status === "PUBLISHED");
}

export function normalizeReviewInput(body = {}) {
  const verification = body.verificationStatus;
  const publication = body.publicationStatus;
  if (!["UNVERIFIED", "VERIFIED", "DISPUTED"].includes(verification)) return null;
  if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(publication)) return null;
  if (publication === "PUBLISHED" && verification !== "VERIFIED") return null;
  return {
    verificationStatus: verification,
    publicationStatus: publication,
    verificationNotes: typeof body.verificationNotes === "string" ? body.verificationNotes.trim().slice(0, 5000) : ""
  };
}

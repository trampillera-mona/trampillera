const text = (value, max = 500) => typeof value === "string" ? value.trim().slice(0, max) : "";
const finite = (value) => Number.isFinite(Number(value)) ? Number(value) : null;
const absoluteHttpUrl = (value) => {
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; } catch { return ""; }
};
const array = (value) => value == null ? [] : Array.isArray(value) ? value : [value];
const first = (...values) => values.find((value) => value !== undefined && value !== null && value !== "");

function flattenJsonLd(input) {
  const roots = Array.isArray(input) ? input : [input];
  const output = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (node["@graph"]) visit(node["@graph"]);
    if (node["@type"] || node.name || node.offers || node.address) output.push(node);
  };
  roots.forEach(visit);
  return output;
}

function normalizeAddress(address) {
  if (typeof address === "string") return { formatted: text(address, 300) };
  if (!address || typeof address !== "object") return null;
  const parts = ["streetAddress", "addressLocality", "addressRegion", "postalCode", "addressCountry"]
    .map((key) => text(address[key], 100)).filter(Boolean);
  return parts.length ? {
    formatted: parts.join(", "),
    street: text(address.streetAddress, 150),
    locality: text(address.addressLocality, 100),
    region: text(address.addressRegion, 100),
    postalCode: text(address.postalCode, 30),
    country: text(typeof address.addressCountry === "object" ? address.addressCountry.name : address.addressCountry, 80)
  } : null;
}

function normalizeImages(value) {
  const seen = new Set();
  return array(value).flatMap((item) => {
    const raw = typeof item === "string" ? item : item?.contentUrl || item?.url || item?.thumbnailUrl;
    const url = absoluteHttpUrl(raw);
    if (!url || seen.has(url)) return [];
    seen.add(url);
    return [{ url, alt: text(typeof item === "object" ? item.caption || item.name : "", 180), rightsStatus: "UNCONFIRMED" }];
  }).slice(0, 40);
}

function normalizeVideo(value) {
  return array(value).map((item) => {
    const url = absoluteHttpUrl(typeof item === "string" ? item : item?.contentUrl || item?.embedUrl || item?.url);
    if (!url) return null;
    return { url, title: text(typeof item === "object" ? item.name : "", 160), mediaType: "VIDEO", rightsStatus: "UNCONFIRMED", embedAllowed: false };
  }).filter(Boolean).slice(0, 12);
}

function normalizeTour(value) {
  return array(value).map((item) => {
    const url = absoluteHttpUrl(typeof item === "string" ? item : item?.url || item?.embedUrl);
    if (!url) return null;
    return { url, title: text(typeof item === "object" ? item.name : "", 160), mediaType: "VIRTUAL_TOUR", rightsStatus: "UNCONFIRMED", embedAllowed: false };
  }).filter(Boolean).slice(0, 8);
}

function normalizeListing(node, context) {
  const offers = array(node.offers)[0] || {};
  const address = normalizeAddress(node.address || node.location?.address);
  const geo = node.geo || node.location?.geo || {};
  const price = finite(first(offers.price, node.price));
  const areaValue = first(node.floorSize?.value, node.floorSize, node.floorArea?.value, node.floorArea);
  const area = finite(areaValue);
  const currency = text(first(offers.priceCurrency, node.priceCurrency), 3).toUpperCase();
  const images = normalizeImages(first(node.image, node.photo, node.photos));
  const videos = normalizeVideo(first(node.video, node.subjectOf));
  const tours = normalizeTour(first(node.virtualTour, node.virtualTourUrl, node.hasMap));
  const latitude = finite(geo.latitude);
  const longitude = finite(geo.longitude);
  const sourceUrl = absoluteHttpUrl(context.sourceUrl || node.url || node["@id"]);
  const name = text(node.name || node.headline, 180);
  const warnings = [];
  if (!sourceUrl) warnings.push("SOURCE_URL_MISSING");
  if (!name) warnings.push("TITLE_MISSING");
  if (price === null || !currency) warnings.push("PRICE_OR_CURRENCY_MISSING");
  if (area === null || area <= 0) warnings.push("AREA_MISSING_OR_INVALID");
  if (!address) warnings.push("ADDRESS_MISSING");
  if (images.length < 6) warnings.push("GALLERY_BELOW_6_IMAGES");
  if (latitude === null || longitude === null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) warnings.push("VALID_COORDINATES_MISSING");
  return {
    externalId: text(first(node.sku, node.productID, node["@id"], sourceUrl), 240),
    title: name,
    description: text(node.description, 4000),
    propertyType: text(array(node["@type"]).join(","), 100),
    listingUrl: sourceUrl,
    source: { url: sourceUrl, name: text(context.sourceName, 120), capturedAt: context.capturedAt || new Date().toISOString() },
    price: price !== null && price >= 0 ? { amount: price, currency } : null,
    area: area !== null && area > 0 ? { value: area, unit: text(node.floorSize?.unitCode || node.floorSize?.unitText, 12) || "M2" } : null,
    bedrooms: finite(first(node.numberOfBedrooms, node.numberOfRooms)),
    bathrooms: finite(node.numberOfBathroomsTotal),
    address,
    geo: latitude !== null && longitude !== null && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude, precision: "SOURCE_ASSERTED_UNVERIFIED" } : null,
    media: { images, videos, virtualTours: tours },
    provenance: { status: "UNVERIFIED", warnings, sourceType: "EXTERNAL_FEED", rightsReviewRequired: true },
    rawType: array(node["@type"]).map((type) => text(type, 80)).filter(Boolean)
  };
}

export function parsePropertyFeed(payload, context = {}) {
  if (!payload || typeof payload !== "object") throw new TypeError("Property feed must be a JSON object or array.");
  const nodes = flattenJsonLd(payload);
  const listings = nodes.filter((node) => {
    const type = array(node["@type"]).join(" ").toLowerCase();
    return /house|apartment|residence|singlefamilyresidence|product|realestate|accommodation/.test(type) || node.offers || node.floorSize;
  }).map((node) => normalizeListing(node, context));
  const unique = new Map();
  for (const listing of listings) {
    const key = listing.externalId || listing.listingUrl || listing.title;
    if (key && !unique.has(key)) unique.set(key, listing);
  }
  return {
    schemaVersion: "luximmo.property-feed.v1",
    parsedAt: new Date().toISOString(),
    sourceName: text(context.sourceName, 120),
    count: unique.size,
    listings: [...unique.values()]
  };
}

export function buildGalleryManifest(listing) {
  const images = array(listing?.media?.images).filter((item) => absoluteHttpUrl(item?.url));
  return {
    cover: images[0] || null,
    gallery: images,
    galleryReady: images.length >= 6 && images.every((image) => image.rightsStatus === "CLEARED"),
    imageCount: images.length,
    rightsState: images.length ? (images.every((image) => image.rightsStatus === "CLEARED") ? "CLEARED" : "REVIEW_REQUIRED") : "EMPTY"
  };
}

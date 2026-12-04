# LUXIMMO listing ingestion and media contract v1

## Purpose
Define a source-aware ingestion boundary for property feeds. This module parses JSON-LD / schema.org-shaped payloads already obtained through an authorised provider or agency export. It does not crawl websites, bypass access controls, fetch arbitrary URLs, or assert legal truth.

## Supported fields
- Listing identity: `sku`, `productID`, `@id`, URL and title.
- Offer: price and ISO-like currency string.
- Area, bedrooms, bathrooms, structured postal address and coordinates.
- Image, video and virtual-tour references.
- Source URL, source name, capture timestamp, warnings and rights review state.

## Required production lifecycle
1. Provider agreement / public API or explicit agency feed export.
2. Capture immutable source payload and source timestamp.
3. Parse into canonical listing; preserve source ID and source URL.
4. Deduplicate by provider ID and canonical URL.
5. Validate mandatory fields and geospatial bounds.
6. Review image/video/3D-tour ownership and embed permissions.
7. Human or trusted-provider verification before publication.
8. Refresh, expire, delist and retain an audit trail.

## Trust rules
- Every parsed record begins as `UNVERIFIED`.
- Coordinates are `SOURCE_ASSERTED_UNVERIFIED`; never imply surveyed precision.
- Image rights begin `UNCONFIRMED`; gallery readiness requires at least six rights-cleared images.
- Video and virtual-tour URLs are references only; embedding is disabled until the provider/domain is explicitly allowlisted and its terms permit it.
- Missing data is represented as null with warning codes, not invented.
- No market price trend or ROI series can be derived from a single listing feed.

## Integration boundary
This is a parser and contract, not a connected feed. Production ingestion still requires provider credentials / agreed exports and an authenticated, tenant-scoped ingestion endpoint. Map tiles, geocoding, 3D and video delivery require separately selected providers, keys and terms. No database migration or environment-variable change is included in this release.

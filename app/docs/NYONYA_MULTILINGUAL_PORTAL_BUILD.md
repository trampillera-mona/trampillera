# NYONYA.NEWS — Multilingual Portal Build

## Checkpoint
Branch: \`feature/nyonya-multilingual-portal\`

This checkpoint builds the first modular public portal shell and the shared localization control plane. It is a development branch and is not yet deployed to the public Render service.

## Public portal work completed in this checkpoint
- Responsive module launcher added below the hero section.
- Header dropdown menus added for discovery and community navigation.
- Independent modal workspaces added for weather, regional map, beaches, restaurants, accommodation, clubs, travel agencies, local market, shops, radio, TV, business, events, ratings and community.
- OpenStreetMap embedded in the footer and available in a full-screen map workspace.
- Live Melaka weather request wired to Open-Meteo; the UI identifies the provider and observation time.
- Twelve locale choices added: English (default), Bahasa Melayu, Simplified Chinese, Tamil, Indonesian, Japanese, Korean, Arabic, German, French, Dutch and Russian.
- Locale options are loaded from the server registry; manually selected language is persisted in the browser.
- Published server translations can override the public navigation and module labels.

## Shared localization control plane
- New PostgreSQL migration: \`0028_platform_localization_registry.sql\`.
- \`platform_locales\`: locale code, native and English names, direction, enabled/default flags, order and translation readiness.
- \`platform_translations\`: app-scoped translation keys and values with DRAFT, MACHINE_TRANSLATED, HUMAN_REVIEWED and PUBLISHED states.
- Public endpoint: \`GET /api/localization\`.
- Authenticated control endpoints:
  - \`GET /api/control/localization\`
  - \`PATCH /api/control/localization/locales/:code\`
  - \`POST /api/control/localization/translations\`
- Global Control Plane page: Governance → Languages & Localization.
- Locale enable/disable, default-language selection, readiness status and translation upsert actions are persisted in PostgreSQL and recorded in the audit log.

## Explicitly not yet operational
- No NYONYA-owned business, hotel, restaurant, beach, club or travel-agency directory has been populated or verified.
- The local market / Buy-Sell-Give board has no public posting, account, moderation or listing database yet.
- No rating or review database is connected; no ratings are fabricated.
- No NYONYA radio stream or TV channel is connected.
- Event and community feeds are not connected.
- The directory windows currently hand off to external map/search providers and clearly identify that boundary.
- The current built-in locale dictionaries cover the navigation and module launcher labels. The rest of the editorial and descriptive page copy still requires complete translation keys and human review. Locale registry availability is not equivalent to full-page translation completeness.
- Public articles remain in their source language unless a reviewed published translation exists.

## Next engineering stages
1. Complete translation keys for every public section, form, search mode, empty state, modal and footer; populate and review locale packs.
2. Build NYONYA places and business registry with source provenance, geolocation, operator ownership, status, expiry, correction history and publication controls.
3. Build classifieds with account identity, anti-spam, consent, moderation, expiry and report/takedown workflow.
4. Build review/rating records with verified visit or transaction signals where practical, moderation and anti-manipulation controls.
5. Connect local editorial feeds, event calendar, radio/video publishing and media rights workflows.
6. Add administrator and local-operator screens for listings, editorial modules and community moderation.
7. Run database migration and endpoint tests, browser/mobile checks, then deploy a reviewed commit to Render and verify the live URL.

## Integrity rules
- Planned, connected and verified are separate states.
- No sample businesses, fake ratings, fabricated adverts or simulated media streams.
- External directory search results are not presented as NYONYA-verified records.
- Machine translation is never labelled human-reviewed.
- UNVERIFIED ≠ FALSE. NO SIMULATED SUCCESS.

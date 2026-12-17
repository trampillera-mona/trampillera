# NYONYA.NEWS — Regional Digital Media Platform
## Foundation audit and implementation plan

**Project:** TRAMPILLERA MEDIA / NYONYA.NEWS  
**Scope:** Melaka, Malaysia, with regional coverage across Malaysia and Southeast Asia  
**Status:** FOUNDATION AUDIT — planning checkpoint  
**Date:** 2026-12-17  
**Working branch:** `nyonya-platform-foundation`  
**Production policy:** Preserve the existing public experience. No production deployment is implied by this document.

---

## 1. Mission

Develop NYONYA.NEWS from its existing regional media portal into a modular, multilingual information platform for residents, visitors, businesses, researchers and the international audience.

The platform combines:
- Regional journalism and editorial publishing.
- Tourism, local discovery and practical visitor information.
- Culture, heritage, food and community stories.
- Business and economic information.
- Events, local directories and a moderated marketplace.
- Radio, television, podcasts and multimedia.
- Maps and knowledge discovery.
- TOOGLE / JARVISER-assisted search and reader assistance.

NYONYA remains a distinct regional media identity within TRAMPILLERA MEDIA. It must not be reduced to a generic AI-generated news aggregator.

## 2. Verified repository baseline

Repository: `trampillera-mona/trampillera`  
Default branch at audit: `main`  
Production Render service: `trampillera`  
Render root directory: `app/`  
Runtime: Docker-based Node.js service  
Production URL: `https://trampillera.onrender.com`  
NYONYA URL: `https://trampillera.onrender.com/nyonya/`

Existing NYONYA files:
- `app/public/nyonya/index.html` — approximately 138 KB.
- `app/public/nyonya/section.html` — approximately 39 KB.

The existing homepage already contains a substantial dark editorial portal, regional discovery areas, media rooms, trust/source messaging, and links to multiple NYONYA modules. The shared section template contains a responsive section layout, navigation, cards, search/chat presentation and a map frame.

Existing server routes serve the NYONYA homepage and the following section paths:
- `/nyonya/news/`
- `/nyonya/discover/`
- `/nyonya/weather/`
- `/nyonya/map/`
- `/nyonya/beaches/`
- `/nyonya/restaurants/`
- `/nyonya/stay/`
- `/nyonya/clubs/`
- `/nyonya/travel/`
- `/nyonya/market/`
- `/nyonya/shops/`
- `/nyonya/business/`
- `/nyonya/events/`
- `/nyonya/radio/`
- `/nyonya/tv/`
- `/nyonya/culture/`
- `/nyonya/community/`
- `/nyonya/assistant/`

Existing API surfaces observed in the application:
- `GET /api/v1/news` — public news feed with category, region, country and language filters.
- `GET /api/localization` — enabled locales and published translations.
- `POST /api/ai/chat` — AI chat endpoint subject to configured origin controls.
- News ingestion and editorial workflows exist server-side. Public news selection is gated by publication/verification status and source/image rights checks.

The Render service configuration observed during this audit has automatic deployment disabled. A Git commit alone must therefore not be described as a live release. Any deployment must be explicitly triggered and then verified.

## 3. Non-negotiable operating principles

1. **Preserve first:** do not replace the existing NYONYA homepage or shared section template without a reviewed migration plan.
2. **No simulated success:** never present mock records, placeholder counters or fabricated activity as live data.
3. **Unverified is not false:** distinguish unknown, unverified, draft, verified and published states.
4. **Human editorial approval:** AI may collect, classify, summarize and translate; editors approve publication.
5. **Source transparency:** store source URL, publisher, timestamps, rights/attribution and verification state where applicable.
6. **Rights-aware media:** do not republish images, video, audio or article text without appropriate rights or a permitted reference/embed.
7. **Security by default:** protect admin functions, validate user submissions, rate-limit public endpoints and maintain audit logs.
8. **Mobile-first:** all public sections and administrative workflows must work on modest Android devices and narrow screens.
9. **Incremental delivery:** each phase must be independently testable and reversible.
10. **Git + Render:** use the existing repository and Render production service; do not introduce Vercel or Netlify as production dependencies.

## 4. Target information architecture

### Editorial
- Home / Regional Front Page
- Latest News
- Melaka
- Malaysia
- ASEAN / Southeast Asia
- Business & Economy
- Science & Technology
- Culture & Heritage
- Environment
- Community
- Special Reports
- Editorial Standards / Sources / Corrections

### Discovery and practical guide
- Places and attractions
- Hotels, guesthouses and resorts
- Restaurants, cafés and local food
- Beaches, nature and outdoor activities
- Transport and visitor information
- Healthcare and essential services
- Local maps and themed itineraries
- Events calendar

### Business and community
- Business directory
- Company profiles and interviews
- Investment and industry information
- Jobs and training opportunities
- Community organisations and announcements
- Moderated classifieds / marketplace
- Property and hospitality listings, with explicit provenance and verification labels

### Media and knowledge
- Radio
- TV and video
- Podcasts and interviews
- Photo galleries
- Educational resources
- Research and university directory
- Special projects and digital heritage

### Intelligent assistance
- TOOGLE regional search
- TOOGLE DINO reader guide
- JARVISER-assisted discovery and editorial tooling
- Source-linked answers, language selection and clear uncertainty labels

## 5. Target platform architecture

Keep the current Node.js application and PostgreSQL database as the platform foundation. Prefer modular routes and services over a large collection of unrelated standalone applications.

Logical components:
- Public web interface and section templates.
- Editorial content and source registry.
- Directory, places and events data.
- Community submissions and moderation.
- Media metadata and rights records.
- Search and indexing.
- Localization and translation records.
- AI-assisted workflows with human approval.
- Admin control panel, role management and audit trail.
- Observability, backup and recovery procedures.

Potential data domains to assess before schema changes:
- editorial_sources
- editorial_items
- editorial_item_events
- places
- place_categories
- business_profiles
- events
- community_submissions
- marketplace_listings
- media_assets
- media_rights
- locales and translations
- user_roles and audit_events

These are target domains, not a declaration that all tables currently exist. Inspect the live schema and existing migrations before creating or altering any table.

## 6. Automation design

Recommended editorial pipeline:

1. Collect from approved RSS feeds, public APIs, official sources and direct submissions.
2. Record provenance and ingestion time.
3. Detect duplicates and classify topic, geography and language.
4. Prepare summaries and translations as drafts.
5. Check source quality, publication date, attribution and image/media rights.
6. Route to an editor or moderator.
7. Publish only after explicit approval and required verification.
8. Refresh search indexes and relevant section feeds.
9. Monitor broken sources, stale records and failed jobs.
10. Retain an event log for each material state change.

Automation must be rate-limited and resilient. A failed feed must not take down the public site. Do not scrape sites that prohibit it or bypass access controls.

## 7. Delivery roadmap

### Phase 0 — Foundation audit
- Confirm production service, repository branch and deployment settings.
- Inventory all NYONYA pages, routes, APIs, database tables and existing automation.
- Check homepage and section behavior on desktop and mobile.
- Test public endpoints and identify errors.
- Record current screenshots or other reproducible baseline evidence.
- Identify content that is static, dynamic, placeholder, stale or unverified.

### Phase 1 — Editorial foundation
- Refine the homepage hierarchy without losing existing identity.
- Build a consistent editorial story model and archive.
- Improve category, region, country and language filters.
- Add source, correction, author and publication metadata.
- Provide clear draft / review / verified / published states.

### Phase 2 — Melaka discovery
- Build the place directory and map layer.
- Add category filters and place detail pages.
- Add tourism, food, accommodation and transport modules.
- Track source and last-checked dates for operational information.

### Phase 3 — Community and business
- Add company and organisation profiles.
- Add moderated announcements and submissions.
- Introduce classifieds/marketplace only after abuse controls and moderation workflow are ready.

### Phase 4 — Events and media
- Build a sourced events calendar.
- Integrate licensed radio streams and permitted video embeds.
- Add podcast, interview and photo-story formats.

### Phase 5 — Knowledge and AI
- Connect TOOGLE search to indexed, permissioned NYONYA content.
- Add TOOGLE DINO as a clearly identified assistant/guide.
- Require citations or source links for factual answers.
- Keep AI output separate from editorially approved reporting.

### Phase 6 — Regional expansion
- Extend country and regional coverage based on source availability and editorial capacity.
- Add regional partner directories and special projects.
- Expand localization after translation review workflows are established.

## 8. Acceptance gates

A phase is not complete until:
- The intended pages load on the production preview or approved test target.
- Mobile navigation and key interactions work.
- Public APIs return expected status codes and valid response shapes.
- No unrelated routes have regressed.
- No secrets or private data are exposed.
- Content provenance and publication status are visible where required.
- The change has a Git commit and a documented rollback point.
- Render deployment status and live URL are checked when a production deployment is explicitly approved.

## 9. Immediate next audit tasks

1. Inventory the complete NYONYA homepage and section-template behavior.
2. Enumerate every server route and API used by NYONYA.
3. Inspect the news database schema, feed collector and publication gates.
4. Check whether current section links resolve and whether any modules are placeholders.
5. Test `/nyonya/`, representative section URLs, `/ready`, `/api/health` and `/api/v1/news`.
6. Produce a gap list ranked by user value, risk and implementation effort.
7. Propose the first small, reversible code change only after the baseline is recorded.

---

**Current checkpoint:** this document records the initial repository and deployment audit. It does not claim that every public page, API, feed, database record or user workflow has been tested. No production files have been changed by this planning checkpoint.


## 10. Section behavior observed in source review

The current shared section template is not yet a complete implementation of every named destination:

- **News:** reads `/api/v1/news`, separates Melaka, Malaysia and Southeast Asia desks, paginates approved items, displays original source links and explicitly labels empty slots rather than inventing headlines.
- **Assistant:** sends reader questions to `/api/ai/chat` with the `NYONYA_PUBLIC` domain and a TOOGLE DINO regional-assistant instruction. The interface correctly labels AI output as analysis rather than independent verification.
- **Map:** embeds OpenStreetMap for the Melaka area.
- **Weather:** requests current conditions from Open-Meteo and displays a source-unavailable message if the request fails.
- **Beaches, restaurants, stay, clubs, travel, shops, business, discover and culture:** currently use a generic external-discovery handoff to Google Maps, OpenStreetMap and web search. These are discovery links, not a NYONYA-verified directory.
- **Market, radio, TV, events and community:** currently show explicit future-work / disabled-state notices. No live marketplace, broadcaster, verified event calendar or public community posting is claimed as operational.

This is a useful and honest prototype foundation. The next work should replace generic handoffs with structured, sourced NYONYA records one module at a time, and replace future-work notices only when the relevant operational safeguards and data sources exist.

## 11. First implementation priorities

Priority order based on the current source review:

1. **Baseline verification:** test the production homepage, representative section routes, readiness/health endpoints and news API. Capture actual response codes and observed behavior.
2. **Newsroom completeness:** verify live feed population, source attribution, categories, pagination and empty/error states. Add editorial standards and archive navigation where absent.
3. **Melaka discovery data model:** build a source-backed place directory and detail page before expanding external search handoffs.
4. **Events directory:** establish organiser, source, start/end time, venue, status, last-checked date and moderation fields before public event listings.
5. **Business and hospitality directory:** establish partner/owner provenance, contact verification and listing expiry before displaying directory claims.
6. **Community and marketplace safeguards:** identity, moderation queue, abuse reporting, privacy controls, listing expiry and audit trail before enabling public submissions.
7. **Radio/TV rights and player integration:** connect only licensed streams and rights-cleared media; keep idle/empty states honest.
8. **TOOGLE DINO:** improve source-linked answers and route-aware discovery after the underlying directories and content records are dependable.

No module should be marked LIVE or VERIFIED merely because its page or navigation link exists.


## 12. Read-only smoke-test harness

Added `app/scripts/nyonya-smoke-test.mjs` on the working branch. It performs read-only GET requests against 19 public NYONYA page routes plus `/ready`, `/api/health`, `/api/v1/news` and `/api/localization`. It reports HTTP status, elapsed time, content type and a final pass/fail count. It exits non-zero if any check fails.

Run from the repository root:

```bash
node app/scripts/nyonya-smoke-test.mjs https://trampillera.onrender.com
```

Or against a local app:

```bash
node app/scripts/nyonya-smoke-test.mjs http://localhost:10000
```

The test makes GET requests only and does not modify production data.

### Test execution limitation at this checkpoint

An attempted live probe from the current execution environment could not resolve `trampillera.onrender.com` (DNS/network resolution failure). The web retrieval path also reported the host as inaccessible. Render service metadata confirms that the production service is configured on the `main` branch with auto-deploy disabled, and the latest recorded deployment is live; this is not equivalent to a successful HTTP smoke test of the NYONYA routes.

Therefore, no live route is marked PASS or FAIL from this environment. Run the smoke-test script from a network with access to Render (for example, the user's Termux device or another local machine) and retain its output as the first real HTTP baseline.

## 13. Working-branch changes in this test cycle

- `docs/NYONYA_PLATFORM_MASTER_PLAN.md` — architecture, audit findings, priorities and test procedure.
- `app/scripts/nyonya-smoke-test.mjs` — read-only public route/API smoke test.

These changes are isolated to `nyonya-platform-foundation`. The production `main` branch and Render service configuration were not changed, and no deployment was triggered.

# FeedBridge ↔ Shared Newsroom ↔ JARVISER Integration Contract v1.0

Status: integration specification recorded; **not yet connected or deployed**.
Scope: preserve the existing FeedBridge service and the existing Shared Newsroom/JARVISER pipeline. Do not create a parallel news database or bypass editorial review.

## Existing components verified in source/configuration

- Render web service `trampillera-media-feedbridge`, service ID `srv-dc8584ajnfac73fgh3r0`, branch `feat/trampillera-media-feedbridge-api`, Docker context `media-api`, URL `https://trampillera-media-feedbridge.onrender.com`. Auto-deploy is OFF.
- FeedBridge code version `3.6.1-feedbridge`; currently read-only GET/HEAD API:
  - `GET /api/health`
  - `GET /api/config`
  - `GET /api/articles`
  - `GET /api/feeds/aggregate?category=world`
  - `GET /api/feed?url=<configured-feed-url>`
- Current FeedBridge default inventory is five feeds: BBC World, BBC Technology, The Guardian World, Sky News, ScienceDaily. FeedBridge uses an exact host allowlist, DNS/private-address checks, redirect rejection, 2 MB response limit, 9-second timeout, 90 requests/minute/IP, 90-second cache, publisher attribution, and `verificationState=UNVERIFIED`.
- FeedBridge CORS defaults currently allow TRAMPILLERA CAPITAL and Media Framework origins; it does not list the main portal origin by default.
- Main TRAMPILLERA app contains `app/scripts/collect-newsroom-feeds.mjs`, Shared Newsroom tables and API, JARVISER ingestion/evidence modules, and a background launch hook in `app/server.js`.
- The main app launches that collector only when `NEWSROOM_INGEST_TOKEN` is configured and `NEWSROOM_AUTO_SYNC !== "false"`; it attempts a run on process start and retries every 30 minutes. The collector reads `/api/internal/newsroom/sources` and posts to `/api/internal/newsroom/ingest`.
- The current main-app collector reads the Shared Newsroom source registry; it is not the same as the FeedBridge five-feed API.
- Migration `0006_shared_newsroom.sql` seeds publisher sources with `enabled=FALSE` and `rights_status=PENDING_REVIEW`. Migration `0009_balkans_regional_source_expansion.sql` adds 14 Balkans sources with monitoring enabled but publication disabled and rights pending. Migration `0013_jarviser_source_evidence_registry.sql` defines the JARVISER source/document/claim/evidence registry. Migration files alone do not prove these migrations have been applied to production.
- The Render FeedBridge and main TRAMPILLERA services both currently have auto-deploy disabled. The DIL static site is a separate static service and is not itself the ingestion worker.

## Target data path

```
Publisher feeds / approved public sources
       |                         |
       v                         v
FeedBridge GET API       Shared Newsroom source registry
       |                         |
       +------> ingestion adapters <------+
                         |
                         v
              Shared Newsroom intake
              idempotency + URL/hash dedupe
              timestamps + source snapshots
                         |
                         v
              JARVISER evidence registry
              provenance + claims + evidence
              verification state + audit events
                         |
                         v
              JARVISER dispatcher / routing
                         |
             +-----------+------------+
             |           |            |
             v           v            v
          Media         DIL       other approved
         editorial   editorial    newsroom channels
             |           |            |
             +-----------+------------+
                         |
                 human editorial gate
                         |
                 approved publication
```

## Required integration work (not yet performed)

1. **Single source of truth:** retain `news_sources` / `news_items` as the editorial intake registry; retain `jarviser_sources` / `jarviser_documents` / `jarviser_claims` / evidence tables for provenance and verification. Do not mirror article content into a second independent news store.
2. **FeedBridge adapter:** add a server-to-server adapter in the main collector (or a dedicated worker) that reads FeedBridge's `/api/articles` and `/api/config`, maps each item to a registered `source_key`, and posts to the existing internal Newsroom ingest endpoint. FeedBridge is currently read-only and does not push to Newsroom itself.
3. **Stable source identities:** register FeedBridge publishers in `news_sources` and JARVISER's source registry with canonical URLs, access basis, language, trust tier, terms/rights status, refresh interval and allowed uses. Never auto-enable publication rights.
4. **JARVISER handoff:** after Newsroom intake, create or link a JARVISER document with source URL, capture timestamp, SHA-256, parser version, rights snapshot and verification status. Route by editorial taxonomy/region to Media, DIL and other explicitly mapped channels.
5. **Evidence gate:** `VERIFIED` must require at least two independent evidence references (as enforced by migration 0013); conflicting evidence becomes `DISPUTED`. A single RSS item is never sufficient evidence.
6. **Operational scheduling:** move collection out of an opportunistic web-process child into a dedicated always-on worker or scheduled Render job once the deployment plan and budget are approved. Render Free web services can sleep; a web-process timer is not a guaranteed continuous worker.
7. **Observability:** publish per-source last-attempt, last-success, HTTP status, item count, parse errors, lag, dedupe count, queue age and downstream delivery state. Add alerts for stale feeds and failed recipient deliveries.
8. **Recipient contracts:** Media and DIL should read the shared editorial API, not independently scrape RSS for their main verified-news panels. Keep raw source material visibly separate from editor-approved publications.
9. **Rights and security:** keep source intake, public display and republication as separate permissions. Use a server-side secret for internal ingestion; never expose `NEWSROOM_INGEST_TOKEN` or database credentials to browsers. Restrict CORS to exact consuming origins; retain FeedBridge SSRF controls.
10. **Replay/backfill:** make ingestion idempotent by canonical URL and content hash, preserve source snapshots and event history, and support safe replay without duplicate publication.

## Runtime gates before enabling the connection

- Confirm production database has migrations 0006, 0009 and 0013 applied.
- Confirm the FeedBridge health endpoint and configured feeds are reachable from Render; check current logs and last successful fetch.
- Confirm the main app has `NEWSROOM_INGEST_TOKEN`, a valid `NEWSROOM_API_BASE`, and the matching source registry entries. Never print secret values.
- Confirm the internal Newsroom API accepts the proposed FeedBridge adapter payload and returns stable inserted/duplicate/error counts.
- Run in intake-only mode first. Verify records in the database and JARVISER evidence registry, then verify Media/DIL routing in preview.
- Keep all external publication disabled until a human editor approves the source rights and editorial output.

## Service and source links

- FeedBridge: https://trampillera-media-feedbridge.onrender.com
- FeedBridge health: https://trampillera-media-feedbridge.onrender.com/api/health
- FeedBridge configuration: https://trampillera-media-feedbridge.onrender.com/api/config
- FeedBridge aggregate: https://trampillera-media-feedbridge.onrender.com/api/articles
- Main TRAMPILLERA: https://trampillera.onrender.com
- Main health: https://trampillera.onrender.com/api/health
- JARVISER pilot: https://trampillera-jarviser-pilot.onrender.com
- Media: https://trampillera.onrender.com/
- Defence Industry Live: https://trampillera-defence-industry-live.onrender.com/
- FeedBridge Render dashboard: https://dashboard.render.com/web/srv-dc8584ajnfac73fgh3r0
- Main Render dashboard: https://dashboard.render.com/web/srv-dc1g90cs728c73cc019g
- DIL Render dashboard: https://dashboard.render.com/static/srv-dc7d9d95efls7380q5fg

## Important operational truth

This document records the verified source-level topology and the implementation contract. It does **not** claim that the FeedBridge is currently pushing to Shared Newsroom, that the JARVISER evidence pipeline is consuming every feed, that migrations are live, or that the listed endpoints have passed a live smoke test. The Render log query was unavailable during this inspection. No production code, secrets, database migrations, or Render service settings were changed by this specification.

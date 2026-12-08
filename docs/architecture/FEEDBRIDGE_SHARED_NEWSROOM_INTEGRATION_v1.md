# FeedBridge ↔ Shared Newsroom ↔ JARVISER Integration Contract v1.0

Status: FeedBridge-to-Shared-Newsroom intake adapter and JARVISER Ministry dashboard are implemented on this branch; production deployment and live end-to-end verification remain pending.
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
- The main-app collector reads the Shared Newsroom source registry. This branch extends that same collector with a FeedBridge adapter; FeedBridge itself remains read-only.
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

## Implementation status and remaining integration work

1. **Single source of truth:** retain `news_sources` / `news_items` as the editorial intake registry; retain `jarviser_sources` / `jarviser_documents` / `jarviser_claims` / evidence tables for provenance and verification. Do not mirror article content into a second independent news store.
2. **FeedBridge adapter — implemented in this branch:** the existing `app/scripts/collect-newsroom-feeds.mjs` now requests FeedBridge `/api/articles` server-to-server, maps the five known publisher labels to existing source keys (`bbc-world`, `bbc-tech`, `guardian-world`, `sky-news`, `science-daily`), requires the source to report CONNECTED, validates article URLs against the registered publisher domain, and posts to the existing `/api/internal/newsroom/ingest` endpoint. It does not create a second store or bypass the source registry.
3. **Stable source identities — partially implemented:** the adapter reuses the five publisher identities seeded in the existing Newsroom source registry. All five production records were verified with `monitor_enabled=true`. Rights remain `PENDING_REVIEW`; no source is auto-enabled for publication. JARVISER's separate source-evidence registry is not automatically populated by this adapter.
4. **JARVISER evidence handoff — not yet implemented:** link each Newsroom intake record to a JARVISER document with source URL, capture timestamp, SHA-256, parser version, rights snapshot and verification status. Current FeedBridge adapter stops at Shared Newsroom intake; it does not claim evidence-document creation or automatic claim verification.
5. **Evidence gate:** `VERIFIED` must require at least two independent evidence references (as enforced by migration 0013); conflicting evidence becomes `DISPUTED`. A single RSS item is never sufficient evidence.
6. **Operational scheduling:** move collection out of an opportunistic web-process child into a dedicated always-on worker or scheduled Render job once the deployment plan and budget are approved. Render Free web services can sleep; a web-process timer is not a guaranteed continuous worker.
7. **Observability:** publish per-source last-attempt, last-success, HTTP status, item count, parse errors, lag, dedupe count, queue age and downstream delivery state. Add alerts for stale feeds and failed recipient deliveries.
8. **Recipient contracts — partially implemented:** DIL already has a read-only connection to the shared `/api/v1/news` endpoint, which exposes only verified/published items from approved/enabled sources. DIL also retains separate direct RSS panels. Media's portal has its own feed presentation. Do not imply that every screen is already routed through one shared API.
9. **Rights and security:** keep source intake, public display and republication as separate permissions. Use a server-side secret for internal ingestion; never expose `NEWSROOM_INGEST_TOKEN` or database credentials to browsers. Restrict CORS to exact consuming origins; retain FeedBridge SSRF controls.
10. **Replay/backfill:** make ingestion idempotent by canonical URL and content hash, preserve source snapshots and event history, and support safe replay without duplicate publication.

## Runtime gates and current deployment status

- Confirm production database has migrations 0006, 0009 and 0013 applied.
- FeedBridge's latest known Render deploy is live and its app logs show the HTTP server listening on port 8080. A live health/API request could not be confirmed through the available HTTP inspection path; verify after deployment using the links below.
- Render confirms that the main service has the required environment-variable names `NEWSROOM_INGEST_TOKEN`, `NEWSROOM_API_BASE` and `NEWSROOM_AUTO_SYNC`; values were not read or exposed. After deployment, the existing collector logged 24 sources, 434 items fetched, 39 inserted and 0 source failures.
- Live adapter event: `state=LIVE`, 5 sources connected, 50 fetched, 33 accepted, 17 skipped, 1 inserted, 0 failed groups. A read-only database check confirmed 1 newly created Guardian World record and 32 existing records refreshed by URL deduplication.
- The new adapter is intake-only: FeedBridge items enter the existing Newsroom as unverified drafts; URL deduplication applies and source rights/publication flags are unchanged. After deploy, verify its `feedbridge_newsroom_sync` log event and confirm inserted/duplicate counts. Database migration state and JARVISER evidence-document linkage still require separate verification.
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

This document records the source-level topology and the new adapter implementation. It does **not** claim that production has deployed the new code, that the adapter has completed a successful live fetch, that every Newsroom item has a linked JARVISER evidence document, or that every migration is applied in production. The main service's existing RSS collector has been observed running successfully; FeedBridge's public health endpoint was not independently reachable through the available HTTP inspection path. The JARVISER Ministry page is an organizational simulation with 170 model positions, not a real staffing roster.


## JARVISER Ministry model

A new Control Plane page at `/control/ministry/` defines the role-play ministry led by JARVISER CORE and a 170-position model: Newsroom 38, Research & Analysis 22, Television & Radio 27, Regional & International 18, Digital & Audience 20, Verification & Rights 16, Technology & Systems 12, Administration & Services 17. The dashboard reads existing read-only Shared Newsroom counters. It does not create employees, grant permissions, or change publication policy.


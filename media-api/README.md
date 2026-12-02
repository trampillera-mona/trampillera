# TRAMPILLERA MEDIA FeedBridge API

Recovered from the TRAMPILLERA MEDIA v3.6 deployment package and isolated as a read-only RSS/Atom service for connected products such as TRAMPILLERA CAPITAL.

## Endpoints
- GET /api/health — service and version health.
- GET /api/config — public feed names and categories; no secrets.
- GET /api/articles — aggregated, deduplicated RSS/Atom headlines.
- GET /api/feeds/aggregate?category=world — category-filtered aggregation.
- GET /api/feed?url=... — one configured feed only.

Publisher hosts are constrained by an exact HTTPS allowlist; redirects are rejected, private-address DNS results are blocked, responses are size/time limited, and results are cached. Read-only methods only. Each article carries publisher attribution and verificationState=UNVERIFIED. Ingestion is not verification; editorial authority remains human.

## Render
Docker runtime, Docker context media-api, Dockerfile Dockerfile, port 8080.

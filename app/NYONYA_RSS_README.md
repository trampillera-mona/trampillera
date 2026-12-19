# TRAMPILLERA · NYONYA Regional RSS Engine

This is an isolated NYONYA regional intake layer inside the existing TRAMPILLERA Node.js / Express application. It does not replace the shared TRAMPILLERA MEDIA newsroom or its editorial publication gates.

## Included

- Melaka Hari Ini latest news page (HTML metadata parser)
- Free Malaysia Today headlines and main feeds
- Malaysiakini Malaysia RSS and Malaysia Asia travel RSS
- Channel NewsAsia Asia and World RSS
- Image metadata extraction from RSS enclosure / media tags
- Stable item identity and PostgreSQL deduplication
- Four editorial levels: Melaka, Malaysia, Southeast Asia, World · Local Perspective
- Seven editorial topics: Tourism & Travel, Hospitality, Business & Economy, Culture & Heritage, Food & Lifestyle, Transport & Infrastructure, Science & Environment
- Explicit UNVERIFIED / DRAFT intake state
- Optional public preview controlled by `SEA_FEED_PUBLIC`
- Read-only status, cursor-paginated item/story endpoints, and preview endpoints
- Infinite-scroll newsroom with autonomous story and regional-desk windows

## Docker Compose

Run from this directory (`app/`):

```sh
cp .env.example .env
# Edit .env and set long random passwords/secrets.
docker compose up -d --build
```

Open http://localhost:8080/nyonya/

Useful checks:

```sh
docker compose ps
docker compose logs -f app
docker compose exec app npm run check:nyonya
```

To stop without deleting the database volume:

```sh
docker compose down
```

To delete the local database volume as well (destructive):

```sh
docker compose down -v
```

## RSS API

- `GET /api/nyonya/feeds/status` — feed sync state, sources and item counts.
- `GET /api/nyonya/feeds/items?limit=24&cursor=<id>&region=<region>&category=<category>&q=<query>` — cursor-paginated preview.
- `GET /api/nyonya/feeds/item/:id` — individual story metadata for a standalone NYONYA story window.
- `GET /api/nyonya/feeds/preview?limit=48` — backward-compatible first page. Preview endpoints require `SEA_FEED_PUBLIC=true`.
- The service refreshes on startup, every 30 minutes while the Render web process is awake, and when a visitor requests the feed after a 15-minute stale interval. Render Free instances may sleep; the next request after wake-up triggers a refresh. A GitHub Actions schedule also requests the public feed status endpoint every 30 minutes to wake the Render Free service and trigger stale refresh. Scheduled workflow timing can be delayed, so this remains best-effort polling rather than a guaranteed real-time or always-on SLA.

## Editorial and rights policy

RSS ingestion is not publication permission. All newly collected items are stored as `UNVERIFIED` / `DRAFT`. The preview interface labels them as not published and links to the original publisher. Images remain `RIGHTS_REVIEW`; no publisher image is marked licensed automatically. The module does not write to shared `news_items` or modify TRAMPILLERA MEDIA Classic.

`SEA_FEED_PUBLIC=true` exposes the labelled preview, not the production publication feed. Keep it false until the operator explicitly approves a public metadata preview.

## Optional NewsAPI

NewsAPI is not enabled in this build. Add it only after obtaining a valid key and confirming the provider's current terms permit the intended deployment and display use. Do not commit API keys to Git.

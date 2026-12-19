# TRAMPILLERA · NYONYA Regional RSS Engine

This is an isolated NYONYA regional intake layer inside the existing TRAMPILLERA Node.js / Express application. It does not replace the shared TRAMPILLERA MEDIA newsroom or its editorial publication gates.

## Included

- Malay Mail Malaysia RSS
- Free Malaysia Today headlines RSS
- Channel NewsAsia Asia and World RSS
- Image metadata extraction from RSS enclosure / media tags
- Stable item identity and PostgreSQL deduplication
- Four editorial levels: Melaka, Malaysia, Southeast Asia, World · Local Perspective
- Seven editorial topics: Tourism & Travel, Hospitality, Business & Economy, Culture & Heritage, Food & Lifestyle, Transport & Infrastructure, Science & Environment
- Explicit UNVERIFIED / DRAFT intake state
- Optional public preview controlled by `SEA_FEED_PUBLIC`
- Read-only status and preview endpoints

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
- `GET /api/nyonya/feeds/preview?limit=48` — public preview only when `SEA_FEED_PUBLIC=true`.
- The service refreshes feeds at a best-effort 30-minute interval while the web process is awake.

## Editorial and rights policy

RSS ingestion is not publication permission. All newly collected items are stored as `UNVERIFIED` / `DRAFT`. The preview interface labels them as not published and links to the original publisher. Images remain `RIGHTS_REVIEW`; no publisher image is marked licensed automatically. The module does not write to shared `news_items` or modify TRAMPILLERA MEDIA Classic.

`SEA_FEED_PUBLIC=true` exposes the labelled preview, not the production publication feed. Keep it false until the operator explicitly approves a public metadata preview.

## Optional NewsAPI

NewsAPI is not enabled in this build. Add it only after obtaining a valid key and confirming the provider's current terms permit the intended deployment and display use. Do not commit API keys to Git.

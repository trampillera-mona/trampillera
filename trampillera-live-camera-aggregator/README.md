# TRAMPILLERA MEDIA — Malaysia Live Camera Aggregator

An independent FastAPI service for collecting authorised public camera snapshots and presenting them in an English-language, responsive three-column wall (up to 100 positions).

## Important distinction

This service collects **still images** from explicitly approved HTTPS image endpoints. It does not turn a still-image endpoint into a live video stream. A frame is `FRESH` only when its bytes change; `UNCHANGED` means the endpoint responded with identical bytes. `STALE`, `OFFLINE` and `PENDING` are never represented as live.

## Requirements

- Python 3.11+
- An HTTPS image endpoint whose operator permits automated retrieval
- An explicit hostname allowlist
- An administrator bearer token to add sources through the API

## Configuration

Set `CAMERA_ALLOWED_HOSTS` to comma-separated exact hostnames, `CAMERA_SOURCES_JSON` to a JSON array of sources, `CAMERA_ADMIN_TOKEN` to a long random secret, and optionally `CAMERA_POLL_INTERVAL` (10–300 seconds). The hosting platform supplies `PORT`.

Example source (replace with an endpoint for which you have permission):

```json
[{"id":"melaka-example-01","name":"Melaka Public View — Example","district":"Melaka City","source":"Authorised camera operator","url":"https://images.example.org/camera.jpg"}]
```

Every URL hostname must exactly match `CAMERA_ALLOWED_HOSTS`. The service does not ship fabricated URLs or treat portal pages as image feeds.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export CAMERA_ALLOWED_HOSTS="images.example.org"
export CAMERA_ADMIN_TOKEN="replace-with-a-long-random-secret"
export CAMERA_SOURCES_JSON='[]'
uvicorn app:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000.

## API

- `GET /health` — service health.
- `GET /api/cameras` — public metadata and status (upstream URLs are not exposed).
- `GET /api/snapshot/{camera_id}` — most recently cached image.
- `POST /api/cameras` — add a source; requires `Authorization: Bearer <CAMERA_ADMIN_TOKEN>`.

## Engineering and security controls

- Exact HTTPS hostname allowlist; no arbitrary URL fetching, embedded credentials, or redirects.
- Image MIME allowlist (`image/jpeg`, `image/png`, `image/webp`) and 4 MiB response limit.
- Bounded concurrency, connection limits and request timeouts.
- No unauthenticated source mutation; no credentials in browser storage.
- Public API omits upstream source URLs.
- Camera IDs and metadata are validated; capacity is capped at 100.
- No default sample sources and no synthetic camera images.
- Admin-added sources are runtime-only; use `CAMERA_SOURCES_JSON` for durable configuration across restarts.
- The in-memory image cache resets on restart. Add persistent storage only when operational scale requires it.

## Tests

Run `pytest -q`. Tests use mocked HTTP responses and do not contact public camera endpoints.

## Deployment note

Deploy as a **separate Render Web Service** with build command `pip install -r requirements.txt` and start command `uvicorn app:app --host 0.0.0.0 --port $PORT`. Do not change the existing TRAMPILLERA Node service or its root directory to host this module. Configure secrets in the hosting dashboard, never in Git.

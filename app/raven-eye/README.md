# RAVEN'S EYE

**Global Camera & Situational Intelligence — Module 0.1**

RAVEN'S EYE is an isolated, mobile-first web module served by the existing TRAMPILLERA application. It does not create a new Render service or a separate Docker deployment.

## Runtime

- Public module route: `/raven-eye/`
- Camera API: `/api/live-camera-aggregator`
- Existing camera collector: `app/live-camera-aggregator.js`
- Existing hosting: TRAMPILLERA web service on Render
- Frontend: standalone HTML, CSS and JavaScript
- Map: MapLibre GL JS with OpenStreetMap raster tiles
- No additional npm dependencies or paid services are required for this module.

## Current capabilities

- Mobile-first camera wall with 30 visible positions.
- Three-column desktop layout and responsive mobile layout.
- Live API status, source search and status filters.
- Snapshot display only when the existing collector has validated an image.
- Map markers only when a source has explicit latitude and longitude metadata.
- Optional camera coordinates in the existing source registry.
- Separate workspaces for map, globe, transport, aviation/maritime, weather and radio.
- Unconnected data layers are visibly marked as NOT CONNECTED.

## Camera source configuration

The existing collector reads `CAMERA_AGGREGATOR_SOURCES_JSON` and enforces the exact HTTPS hostname allowlist in `CAMERA_AGGREGATOR_ALLOWED_HOSTS`.

Each source may include:

```json
{
  "id": "melaka-city-01",
  "name": "Melaka City Camera 01",
  "district": "Melaka",
  "source": "Authorised public operator",
  "url": "https://camera.example.org/frame.jpg",
  "latitude": 2.1896,
  "longitude": 102.2501
}
```

Coordinates are optional, but latitude and longitude must be supplied together and must be valid. Do not add a source until direct endpoint access, publication rights, attribution and privacy requirements have been reviewed. The example above is illustrative and is not a live source.

## Honest status model

- `FRESH`: a changed image was received.
- `UNCHANGED`: the endpoint responded, but the image bytes did not change.
- `STALE`: the last changed frame is older than three minutes.
- `OFFLINE`: the latest collection attempt failed.
- `PENDING`: no verified frame has been collected yet.

A still image is never presented as continuous video. The module does not access private CCTV systems or bypass authentication.

## Roadmap (not enabled in 0.1)

1. CesiumJS 3D globe after a performance and licensing review.
2. Public transport connectors (LTA, Caltrans and regional road authorities).
3. Weather and environmental feeds (Open-Meteo, MET Norway, NASA FIRMS, USGS).
4. Aviation and maritime data connectors (subject to provider terms and quotas).
5. Radio Browser integration.
6. Native Flutter client only after the web MVP and data contracts are validated.

MediaMTX, RTSP transcoding, Redis and PostGIS are not deployed by this module. They require a separate capacity, licensing, security and operating-cost decision. The existing Render Free service is not treated as a media-transcoding host.

## Verification

- `node --check app/live-camera-aggregator.js`
- `node --test app/live-camera-aggregator.test.mjs`
- `GET /api/live-camera-aggregator/health`
- `GET /api/live-camera-aggregator/cameras`
- `GET /raven-eye/`


## Public source portals

The interface includes direct links to verified public operator/catalogue entry points:

- KLCCC / DBKL CCTV Images: `https://klccc.dbkl.gov.my/cctv-images/` — official public page lists provider-hosted live channels. RAVEN'S EYE links to the operator's viewer; it does not extract or redistribute the underlying video.
- ARGOS ATLAS Malaysia, Selangor and Malacca camera directories.
- GodsView AI Malaysia public camera directory.
- Lembaga Lebuhraya Malaysia (LLM) public CCTV page. The portal may display a maintenance notice and points users to the Tuju application.

Provider-reported catalogue counts are discovery metadata, not RAVEN'S EYE verified camera counts. External catalogue pages are not treated as permission to scrape or republish their feeds.

## Deployment configuration audit (17 Dec 2026)

The Render service environment variable name audit returned no `CAMERA_AGGREGATOR_SOURCES_JSON` or `CAMERA_AGGREGATOR_ALLOWED_HOSTS` keys. Therefore the internal image collector currently starts with zero configured sources unless these variables are added. Do not add provider directory URLs as image endpoints: the collector accepts only direct HTTPS JPEG, PNG or WebP image responses and rejects HTML pages and HLS video streams.

The current UI links to public operator viewers, while internal camera-wall ingestion remains pending source-by-source endpoint, permission, attribution and privacy verification. The KLCCC viewer is not yet an internally proxied feed.


## Singapore LTA integration (0.2)

The collector now discovers Singapore's official Data.gov.sg Traffic Images API by default (set CAMERA_AGGREGATOR_LTA_ENABLED=false to disable it). It refreshes the provider directory every 60 seconds, validates every returned image URL against the exact HTTPS host images.data.gov.sg and path prefix /api/traffic-images/, requires actual latitude/longitude coordinates, and sends snapshots through the existing JPEG/PNG/WebP signature validator and cache. Camera images are fetched server-side; upstream image URLs are not exposed to the browser. The API is documented by Data.gov.sg as updated from LTA Datamall every 20 seconds and recommends one-minute polling.

Provider health and camera counts are included in /api/live-camera-aggregator/health and /cameras. LTA records are labeled Singapore and Land Transport Authority · data.gov.sg; the existing 100-camera capacity is shared with manually configured sources. Only actual returned records are listed; failed provider refreshes retain the previous known directory and report the error.

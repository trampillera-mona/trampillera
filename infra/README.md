# NYAM-NYAM PMTiles hosting — preparation only

**Status: TEMPLATE / NOT DEPLOYED / NOT VERIFIED**

The NYAM-NYAM prototype currently uses its existing GeoJSON map path by default.
These files prepare two future hosting options for a PMTiles archive without
selecting or activating either one:

1. **Cloudflare R2** — CORS template: `infra/r2-cors.json`.
2. **Self-hosted Nginx** — static byte-range serving template:
   `infra/nginx-pmtiles.conf`.

No R2 bucket, credentials, Nginx host, PMTiles archive, upload pipeline, or public
archive URL is configured by these files. Nothing here changes the live Render
service or the current map data source.

## Cloudflare R2

1. Create/select an R2 bucket only when the hosting decision is made.
2. Review `r2-cors.json` and keep only the exact browser origins that should read
   the archive. The listed origins are the known public site origins; adjust them
   if the site is moved or served from another hostname.
3. Apply the CORS policy through the Cloudflare dashboard or the current R2 API/
   CLI workflow for the selected bucket.
4. Upload a real, validated `.pmtiles` archive.
5. Record the resulting public archive URL and test it with the smoke-test script.

Do not commit access keys, account IDs, tokens, or other secrets.

## Self-hosted Nginx

1. Choose and provision a server separately.
2. Copy the Nginx location template into the intended virtual host and replace
   `/srv/nyam-nyam/tiles/` with the real archive directory.
3. Ensure the CORS origin matches the exact public site origin.
4. Place a real `.pmtiles` file in that directory.
5. Run `nginx -t` before reloading Nginx.
6. Test the public archive URL with the smoke-test script.

The template is for static files. It does not provision a server, configure TLS,
set up DNS, install Nginx, or publish an archive.

## HTTP smoke test

Requires `curl`:

```sh
PMTILES_URL="https://YOUR-HOST/YOUR-PATH/region.pmtiles" \
ORIGIN="https://trampillera.onrender.com" \
sh scripts/nyam-nyam/smoke-test-pmtiles.sh
```

The script checks for HTTP 206 on a one-byte Range request, a matching
Content-Range, Accept-Ranges, and (when supplied) an allowed CORS origin.
ETag absence is a warning, not an automatic failure. A passing HTTP test does
not prove that the archive is structurally valid or that MapLibre can render it.

## Current application safeguards

- Keep the existing vanilla HTML/CSS/JavaScript + MapLibre application.
- Keep GeoJSON as the active default until a real PMTiles archive is built,
  published, and verified end-to-end.
- Do not add a React/Vite/TypeScript build pipeline solely for PMTiles hosting.
- Do not label demo locations as verified merchants.
- No scheduled rebuild or upload job is enabled by this preparation.

## Automated PMTiles build and guarded R2 publication

Workflow: `.github/workflows/publish-tiles.yml`.

- Runs when the current prototype GeoJSON changes, weekly for a build check, or manually.
- Uses the actual source path `app/public/nyonya/nyam-nyam/prototype/data/discovery-pins.geojson`.
- Builds the vector layer named `discovery_pins`, runs `pmtiles verify`, and retains the verified archive and metadata as a GitHub Actions artifact for 14 days.
- R2 upload is skipped unless all of the following are configured:
  - repository secret `CLOUDFLARE_API_TOKEN`;
  - repository secret `CLOUDFLARE_ACCOUNT_ID`;
  - repository variable `CLOUDFLARE_R2_BUCKET`;
  - repository variable `NYAM_PMTILES_PUBLISH_ENABLED=true`.
- In addition, publication is blocked while any source feature is marked `demo: true` or is not explicitly `verified: true`. This protects the current sample pins from being published as a verified public catalog.
- The versioned archive uses a one-year immutable cache policy; `tiles/latest.json` uses a five-minute cache policy.
- No R2 bucket is created by the workflow. No credentials are stored in the repository.

The workflow can therefore build and verify an artifact now, but it cannot publish the current demo catalog. The weekly schedule is a build/verification check; it is not a live data ingestion feed.

### Post-publication HTTP check

Use the stricter browser-facing check:

```sh
bash scripts/nyam-nyam/smoke-check-pmtiles.sh \
  "https://YOUR-PUBLIC-HOST/tiles/sea-discovery-pins.YYYYMMDD-SHA.pmtiles" \
  "https://trampillera.onrender.com"
```

It checks CORS preflight for `Range` and `If-Match`, a 127-byte range response (206), visible ETag, matching `If-Match` (206), and stale `If-Match` (412). A successful result confirms HTTP behavior, not MapLibre rendering.

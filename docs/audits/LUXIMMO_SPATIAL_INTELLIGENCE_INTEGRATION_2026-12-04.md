# LUXIMMO Spatial Intelligence Integration — 2026-12-04

## Release target

Existing Render web service: `trampillera`  
Production portal: `https://trampillera.onrender.com/luximmo/`  
Spatial module: `https://trampillera.onrender.com/luximmo/spatial.html`

## Scope delivered in this change

- Integrates the existing NEXUS-derived spatial intelligence experience into the existing LUXIMMO application and deployment repository.
- Adds a first-class `/luximmo/spatial.html` module; no second Render service is required.
- Adds portal navigation and hero entry points to the spatial module.
- Replaces MapLibre asset URLs with jsDelivr, already allowed by the application script policy; extends the stylesheet policy only for the matching jsDelivr host.
- Connects the interactive map to OpenStreetMap tiles and user-submitted Nominatim place geocoding.
- Provides global view plus Europe, Middle East, Americas and Asia Pacific regional presets.
- Provides a clear source registry and selected-place readout.
- Links authorised administrators to the existing protected `/luximmo/ingestion/` desk and isolated ingestion worker.

## Verified integration boundaries

**Connected by the frontend:** OpenStreetMap raster basemap and Nominatim geocoding. These confirm geographic context only.

**Existing LUXIMMO backend integration:** `/luximmo/ingestion/` is protected by the existing administrator guard. Its parser worker accepts bounded JSON payloads, preserves source metadata and returns unverified parse results. It does not crawl source URLs, persist to the production database or publish listings.

**Not connected / not asserted:** licensed property provider feeds, verified active inventory, market transaction statistics, rental yields, CRM/enquiry delivery, account sync, JARVISER live runtime, video hosting and 3D-tour providers.

## Data integrity

- Regional reference hubs are explicitly geographic references, not property assets.
- No random live-viewer count or simulated listing count is displayed.
- Market metrics remain blank until source coverage, sample size, currency, date range and methodology can be established.
- Imported records remain `UNVERIFIED`; source assertions and media rights are not automatically promoted to verified.
- Local JSON inspection on the spatial page does not upload or publish the file. Authorised ingestion uses the protected server desk.

## Deployment constraints

The existing Render service is a Docker web service linked to `trampillera-mona/trampillera`, branch `main`, root directory `app/`. Automatic deploy is disabled. The intended release is a controlled manual deploy on this existing service; do not create another Render service, modify the database schema, or change unrelated environment variables.

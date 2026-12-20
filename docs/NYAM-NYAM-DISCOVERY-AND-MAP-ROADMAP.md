# NYAM-NYAM — Geographic Discovery & Map Architecture

## Product direction

NYAM-NYAM is a food discovery and services network inspired by the convenience model of ride-hailing platforms. The map is the geographic entry point into a wider service journey: discover food, explore a market or dining area, open a place profile, choose a service, and eventually connect to ordering, pickup, delivery, booking and merchant operations.

The current public prototype is not a live marketplace. Its map fixture is illustrative and must not be presented as a directory of verified restaurants or live availability.

## Current map implementation

- MapLibre GL JS with OpenFreeMap Liberty as the day style and OpenFreeMap Dark as the night style.
- Four geographic scopes: Melaka City, Melaka Region, Malaysia and Southeast Asia.
- Scope-specific GeoJSON filtering using `properties.minScope`.
- Category filters: `street-food`, `market`, `dining`, `cafe` and `hub`.
- Clustered points, selected-point detail panel and OpenStreetMap search link.
- 3D building extrusion from OpenFreeMap vector data when zoom and source attributes permit it.
- The existing document-level light/dark theme is observed by the map and switches the map style; custom layers are restored after style reload.
- Every fixture feature carries `verified: false` and `demo: true`.

## GeoJSON contract

Each feature is a Point with:
- `id`: stable fixture or catalog identifier
- `title`, `shortLabel`
- `category`
- `minScope`: one of `city`, `region`, `country`, `sea`
- `city`, `countryCode`
- `verified`: true only after an explicit review workflow
- `demo`: true for sample data

Scope filtering is intentionally exclusive: city features appear at city scope, regional hubs at region scope, national hubs at country scope, and regional gateways at Southeast Asia scope. This prevents local pins from overwhelming wider geographic views.

## PMTiles build pipeline

Run from the repository root on a Linux build machine with `pmtiles`, `tippecanoe` and `curl` installed:

```bash
bash scripts/nyam-nyam/build-sea-pmtiles.sh
```

Optional environment variables:
- `PMTILES_SOURCE_URL`: exact published Protomaps source archive URL
- `PMTILES_BUILD_DATE`: UTC date used to form the default daily archive URL (defaults to yesterday)
- `SEA_BBOX`: west,south,east,north; default `92.0,-11.5,141.5,28.5`
- `MIN_ZOOM`, `MAX_ZOOM`: discovery tile zoom limits

Outputs:
- `dist/nyam-nyam/tiles/sea-basemap.pmtiles`
- `dist/nyam-nyam/tiles/sea-discovery-pins.pmtiles`

The script checks required tools and source availability, extracts the regional basemap from the remote archive, tiles the discovery GeoJSON separately, then verifies both outputs. It has not been run as part of this source integration; availability of the selected daily source archive and installed build tools must be confirmed on the build host.

## PMTiles hosting gate

Do not switch the browser to PMTiles until both archives have been built, verified and uploaded to a byte-range-capable object store. The host must correctly support HTTP Range requests and CORS for the required headers. Then register `pmtiles.Protocol()` with MapLibre and configure explicit archive URLs. Until that gate is passed, the live prototype continues using OpenFreeMap's hosted vector basemap and the local GeoJSON fixture.

## Marketplace roadmap

1. **Discovery foundation:** geographic scopes, category filters, map selection and explicit demo/verified status.
2. **Place profiles:** verified merchant identity, cuisine, menu, opening hours, price range, dietary/allergen information, photos and contact details.
3. **Availability and services:** distinguish dine-in, takeaway, pickup, delivery and booking; never infer availability from a map pin.
4. **Customer journey:** search, filters, place details, menu, cart or booking request, transparent fees and order status.
5. **Merchant operations:** claim/review workflow, catalog management, order acceptance, preparation status and handover.
6. **Regional expansion:** verified local catalogs, multilingual content, local currencies and service coverage by city.

## Trust and release rules

- `verified: false` means unverified; it does not mean the place is false or nonexistent.
- Demo fixture points are not merchant endorsements, current opening-hour claims or service availability.
- Do not display live prices, ratings, delivery ETAs or inventory without a source and freshness timestamp.
- Keep human review for merchant verification and public catalog publication.
- Keep map attribution visible: OpenStreetMap contributors / OpenFreeMap / OpenMapTiles.

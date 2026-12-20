# NYAM-NYAM Map Architecture

**Status:** Prototype integration; all pins are illustrative and unverified. **Hierarchy:** City → Region → Country → Southeast Asia (ASEAN).

## Rendering and basemap
- MapLibre GL JS 6.23.0; one WebGL engine for all scopes.
- OpenFreeMap Liberty style: `https://tiles.openfreemap.org/styles/liberty`.
- OpenFreeMap planet vector source for building geometry and height attributes: `https://tiles.openfreemap.org/planet`.
- Keep OpenStreetMap contributors and OpenFreeMap / OpenMapTiles attribution visible.
- Public tile services have acceptable-use and capacity limits. Evaluate regional PMTiles hosting or contracted tile delivery before sustained production traffic.

## Geographic scopes
| ID | Zoom band | Pitch | Strategy |
|---|---:|---:|---|
| city | 14.5–19 | 52° | Individual POIs and 3D buildings |
| region | 9.5–14.4 | 30° | District hubs and clusters |
| country | 5.5–9.4 | 12° | Malaysia state/city gateways |
| sea | 3.5–5.4 | 0° | ASEAN country gateways |

Scope buttons use camera presets; manual zoom updates the active scope. No engine switch occurs.

## 3D buildings
The map adds a vector source and `fill-extrusion` layer from the `building` source layer. It uses `render_height`, `render_min_height` and `hide_3d` where available. Extrusion creates flat-topped volumes; it does not reconstruct pitched roofs or guarantee complete coverage. The layer is visible only at city-scale zoom and can be disabled.

## GeoJSON contract
Properties: `id`, `title`, `shortLabel`, `category`, `city`, `countryCode`, `minScope`, `verified`, `demo`. Every current fixture is `verified:false` and `demo:true`; it is not a merchant record. Production features must derive from approved merchant/branch records with provenance and verification timestamps.

## Scale and performance
- Cluster the prototype GeoJSON; do not load an unbounded ASEAN-wide GeoJSON collection in the browser.
- For larger datasets, use PostGIS with Martin-generated MVT or regional PMTiles built with Tippecanoe.
- PMTiles hosting requires HTTP byte-range support, CORS and suitable cache headers.
- Use viewport-aware requests and server-side filtering for dynamic merchant inventory.
- Choose migration thresholds from measured payload size, latency and device performance.
- Lazy-initialize only when the map view is opened; resize after becoming visible.

## Files
- `index.html`: map shell and library loading.
- `map.css`: responsive layout and scope controls.
- `map.js`: lifecycle, scope presets, clustering, popups and 3D layer.
- `data/discovery-pins.geojson`: unverified demo fixture.

## Release gates
Replace demo pins with verified merchant records; validate coordinates; test style/source availability, attribution, mobile performance and fallback behavior; establish scalable tile hosting before traffic requires it. LIVE/VERIFIED labels require end-to-end evidence.

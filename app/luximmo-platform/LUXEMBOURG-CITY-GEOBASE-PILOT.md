# Luxembourg City BD-L-GeoBase Pilot

Status: DESIGN / NOT YET IMPORTED

## Decision

The first geographic pilot is the official Commune of Luxembourg (Luxembourg City). Expansion to the remaining communes is a separate phase and must use the same source identity, transformation and validation rules.

## Official source package

Producer: Administration du cadastre et de la topographie (ACT), Luxembourg.
Dataset: BD-L-GeoBase, release 2026-10-01.
License: CC0 as stated by the official open-data catalogue.
Source CRS: LUREF LTM, EPSG:2169.

Official catalogue:
https://data.public.lu/en/datasets/bd-l-geobase/?resources=all

Pilot source files:
- Administrative units: https://download.data.public.lu/resources/bd-l-geobase/20261001-010242/administrativeunits-20261001.zip (8.6 MB; MD5 e7f1b5b50df68bba899d9655017c243c)
- Buildings: https://download.data.public.lu/resources/bd-l-geobase/20261001-010523/buildings-20261001.zip (37.4 MB; MD5 f414154f993128a63f539aae2644c75a)
- Cadastral parcels: https://download.data.public.lu/resources/bd-l-geobase/20261001-010644/cadastralparcels-20261001.zip (509.9 MB; MD5 7e97e2178dc304666dd6b83af491ac98)

The commune boundary must be selected from the official administrative-units dataset. Do not substitute a guessed bounding box or a hand-drawn polygon.

## Existing platform constraints

- Existing Render PostgreSQL database: `trampillera-db`, PostgreSQL 18, Free plan.
- Last inspected database size: approximately 198 MB.
- Current database expiry shown by Render: 2026-12-22.
- Existing LUXIMMO spatial storage uses JSONB geometry and scalar latitude/longitude; PostGIS was not present at inspection.
- The existing address layer contains 179,849 Luxembourg address points.
- The existing Free web service may sleep; it is not a reliable long-running ETL host.

These constraints prohibit running a full-country parcel import or an unbounded geometry load into the current database.

## Pilot sequence

1. Verify the database lifecycle and provision/upgrade a durable database before importing geometry. Do not assume the current Free database survives its displayed expiry date.
2. Inspect the administrative-units package and identify the exact official Luxembourg City commune feature and stable identifier.
3. Verify source archives using the catalogue MD5 values before extraction.
4. Inspect GeoPackage layers, field definitions, feature counts and geometry validity with GDAL/OGR in a bounded one-off ETL environment. Keep temporary source archives outside the production web container.
5. Clip buildings and parcels against the official commune geometry. Transform output from EPSG:2169 to EPSG:4326 using a tested PROJ/GDAL transformation.
6. Preserve ACT feature identifiers, source release, source URL, retrieval timestamp, original CRS, output CRS, licence and transformation version.
7. Load into dedicated spatial tables with appropriate spatial indexes (prefer PostGIS geometry/geography). Do not overload `luximmo_spatial_features.geometry JSONB` with large polygon collections.
8. Validate counts, invalid geometries, duplicate source IDs, coordinate bounds and sample alignment against the existing address points.
9. Publish no property listings from these datasets. Building footprints and cadastral parcels are reference geography, not ownership evidence, title extracts, sale records or listing inventory.
10. Only after the Luxembourg City pilot passes validation may the import boundary be expanded to additional communes.

## Acceptance gates

- Official commune identity and boundary documented.
- Archive checksums match the official catalogue.
- CRS transformation is independently checked against known control locations.
- Feature counts before/after clipping are recorded.
- Geometry validity and duplicate-ID checks are recorded.
- Import is idempotent and can resume safely.
- Database size, CPU, memory and transaction duration remain within the approved plan.
- Source provenance and CC0 attribution metadata are retained.
- No existing address, OSM or Eurostat rows are deleted or rewritten.

## Explicit non-goals

- No scraping of agency or portal listings.
- No inference of ownership from parcel geometry.
- No automatic property publication.
- No full-country parcel import during this pilot.
- No database replacement, PostGIS extension, or schema migration until the database lifecycle and storage plan are approved.
- No claim of successful import until database counts and API output verify it.

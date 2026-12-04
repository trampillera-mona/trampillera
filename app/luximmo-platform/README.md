# LUXIMMO Data Platform Foundation

This package establishes a source-aware property data lifecycle, market observation model, media rights metadata, spatial context storage, role/permission registry, connector adapters and governed JARVISER REALTOR knowledge.

## Runtime
- Node.js 22+, existing Express service and Render Postgres.
- Additive migration: 0019_luximmo_property_data_platform.sql.
- Open data adapters: Eurostat quarterly House Price Index (prc_hpi_q) and bounded OSM Overpass context.
- No PostGIS extension, new service, paid provider, or portal crawler is introduced.

## API
- GET /api/luximmo/platform/status — public aggregate status, no secrets.
- GET /api/luximmo/platform/market?geo=RS — imported statistical observations.
- GET /api/luximmo/platform/sources — admin-only source registry.
- GET /api/luximmo/platform/roles and /roles/assignments — admin-only role catalog and assignments.
- POST /api/luximmo/platform/roles/assign — admin-only assignment of an approved employee role to an active employee.
- GET /api/luximmo/platform/sync/runs — admin-only sync history.
- POST /api/luximmo/platform/sync/eurostat-hpi — admin-only Eurostat HPI sync; body {"geo":"RS"}.
- POST /api/luximmo/platform/sync/osm-context — admin-only bounded OSM context sync; body {"bbox":[south,west,north,east]}.
- GET /api/luximmo/platform/spatial/context?south=...&west=...&north=...&east=... — admin-only context query.

## Data guarantees
- Eurostat HPI is an index, not a listing price, per-square-metre figure or individual sale record.
- OSM features are geographic context, not property inventory.
- Property records default to UNVERIFIED, DRAFT and UNCONFIRMED rights.
- No property is publicly listed by this package.
- The existing ingestion desk is not converted into a publisher.
- Source credentials are never returned by APIs.
- Provider connectivity is only marked after a successful response.

## Refresh orchestration
The schema includes durable sync history and orchestration schedule records. This first increment exposes controlled, admin-triggered sync jobs. A persistent recurring scheduler should be enabled only after a Render execution model and operational budget are approved; a timer inside a sleeping free web service is not a reliable scheduler.

## Next integration gates
1. Provider contracts and credentials for real listing feeds.
2. FRED key for macroeconomic series.
3. Media provider accounts and rights.
4. Identity provider / agency user provisioning for non-admin roles.
5. PostGIS evaluation and migration plan, separately approved.

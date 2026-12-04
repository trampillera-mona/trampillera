---
document_id: luximmo-spatial-method-001
version: 1.0.0
owner: LUXIMMO Spatial Intelligence
source: Internal methodology specification
rights_status: INTERNAL
status: APPROVED
tenant_scope: platform
reviewed_by: platform-owner
reviewed_at: 2026-12-04
---
# Spatial Data Rules

- Store longitude and latitude as WGS84 decimal degrees unless the source declares another CRS.
- Preserve original geometry and source feature identifier when licensing permits.
- Store location precision separately from coordinate presence.
- Never expose exact addresses for hidden or privacy-restricted listings.
- OSM features describe geographic context, not property ownership, listing availability or property verification.
- Attribute OpenStreetMap contributors and comply with ODbL obligations for derived databases and public displays.
- Do not query broad Overpass areas; use bounded requests, caching and conservative refresh intervals.
- A geocoder match is a location suggestion, not proof of the property address.

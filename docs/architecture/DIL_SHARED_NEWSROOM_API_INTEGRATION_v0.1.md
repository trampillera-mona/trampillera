# DEFENCE INDUSTRY LIVE — Shared Newsroom API Integration v0.1

## Connection
DIL reads the public Classic Portal endpoints over HTTPS:

- `GET https://trampillera.com/api/v1/news?limit=50`
- `GET https://trampillera.com/api/v1/news/sources`

Requests are anonymous, read-only browser fetches. DIL does not call administrative endpoints and does not write to the Classic Portal database.

## Publication and rights gates
The client accepts the news response only when the API declares:

- `editorialGate = VERIFIED_AND_PUBLISHED`
- `sourceRightsGate = APPROVED_AND_ENABLED`

The server remains authoritative for these gates. DIL does not promote, infer, or locally override editorial status. The source directory is used only to report the count of publicly approved/enabled sources.

## International and Balkans views
The international DIL approved-news panel renders the returned shared stream. The Balkans desk filters the same response by `region_tags`:

- `southern-serbia`
- `kosovo-metohija`
- `serbia`
- `western-balkans`
- `regional`

This is a regional lens over one shared stream, not a separate ingestion or publication system.

## Preservation and fallback
The existing six publisher RSS monitoring panels remain unchanged and continue to be explicitly identified as source material, not verified editorial copy. If the shared API is empty, the approved-news panels show an empty-state message. If the API is unavailable, DIL reports the connection failure while RSS monitoring remains available. RSS items are never silently promoted into the verified/publication panels.

## Boundaries
- No feed ingestion, source approval, item verification, publication, or write operation is performed by DIL.
- No automatic publication or AI editorial decision is introduced.
- The editor retains final authority.

## Verification
The DIL prototype branch is included in the pull-request verification workflow. The integration test is part of `npm --prefix app run check` and protects the API gates, regional filters and continued RSS source-monitoring path.

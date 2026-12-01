# TRAMPILLERA Classic Portal — Shared News API Foundation v0.1

## Purpose
One shared newsroom data layer for TRAMPILLERA Classic Portal and downstream editorial surfaces such as DEFENCE INDUSTRY LIVE. Regional views are filters over the shared international stream, not separate ingestion systems.

## Editorial state model
1. Source registry: publisher, feed endpoint, source type, attribution and rights status.
2. Intake: candidate records are stored as drafts with original source URL and provenance.
3. Verification: `UNVERIFIED`, `VERIFIED`, or `DISPUTED`.
4. Publication: `DRAFT`, `PUBLISHED`, or `ARCHIVED`.
5. Public distribution: an item is returned only when its source is enabled and rights-approved and the item is both verified and published.

Feed arrival is not verification. Automated classification is not editorial approval. Human editor remains the final authority.

## Initial source posture
The existing Classic Portal source inventory is registered for review only. All seeded sources are disabled and have `PENDING_REVIEW` rights status. This migration does not fetch feeds or assert permission to republish publisher content.

## API contract
- `GET /api/v1/news` — public, approved + verified + published items only; supports `category`, `region`, `limit`, `offset`.
- `GET /api/v1/news/sources` — public directory of enabled, rights-approved source names and publisher URLs.
- `GET /api/control/newsroom/overview` — admin counts and system state.
- `GET /api/control/newsroom/sources` — admin source registry.
- `POST /api/control/newsroom/sources` — register a controlled HTTPS source; starts disabled and pending rights review.
- `PATCH /api/control/newsroom/sources/:id` — update rights review and enablement; enabling requires `APPROVED`.
- `POST /api/control/newsroom/items` — manually intake a source-linked candidate; always starts unverified and draft.
- `POST /api/control/newsroom/items/:id/review` — human editorial review; publishing requires `VERIFIED` and a source that is enabled and rights-approved.

## Deliberate boundaries in v0.1
- No automatic RSS fetcher or arbitrary URL fetch endpoint (prevents SSRF and unreviewed ingestion).
- No republishing of full publisher article text.
- No claim that the Classic Portal UI or DIL is already consuming this API.
- No changes to existing Classic Portal front-end feeds in this foundation checkpoint.
- DIL CORS is read-only and restricted to the known DIL Render origin.

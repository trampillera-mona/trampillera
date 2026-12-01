# DEFENCE INDUSTRY LIVE — Community, Comments & Guest Access v0.1

## Product decision

Public reading remains open. Participation uses a limited guest tier and registered accounts.

### Access policy

| Capability | Guest | Registered user |
|---|---:|---:|
| Read articles and public discussion | Yes | Yes |
| Post top-level comments | 2 total per platform identity | Yes, subject to rate limits |
| Reply to discussion threads | Counts toward the same 2-comment guest allowance | Yes |
| React to an article/comment | Yes, rate-limited; one active reaction per identity and target | Yes, one active reaction per user and target |
| Upload images, video or files | No | Yes, subject to validation and quotas |
| Edit own comments | No | Yes, within a defined edit window |
| Report content | Yes | Yes |
| Follow/save discussions | Local-only only until account exists | Yes |

The guest allowance is **two comments total across the entire platform**, not two comments per article. Replies consume the same allowance. Once exhausted, guests can continue reading and reacting but must register/sign in to post further comments or replies.

## Identity and abuse controls

- Enforce guest allowance on the server; never trust localStorage, cookies or client counters as the authoritative quota.
- Use a privacy-minimised, pseudonymous guest identity token backed by a signed, server-issued identifier. Apply rate limits and abuse signals without exposing raw IP addresses in public data.
- Do not promise perfect anti-evasion: clearing browser storage, changing devices or network identity can still complicate guest recognition. Add graduated throttling, bot protection and moderation rather than invasive fingerprinting.
- Registered accounts require verified email before posting or uploading. Account recovery and session revocation must be supported.
- Rate-limit comments, replies, reactions, reports, sign-in and upload initiation.
- Sanitize rendered text; escape HTML; protect against XSS, CSRF, SQL injection and spam.
- Provide report, mute/block, moderator hide/restore, and an auditable moderation log.
- Keep editorial publication authority separate from community moderation. User comments never alter an article's verification or publication status.

## Discussion model

- Threaded comments attached to a stable article/content ID, with parent-comment references and bounded nesting depth.
- Sort options: newest, oldest and most relevant; relevance must not silently promote unverified claims.
- Reactions use a controlled set (e.g. Like, Insightful, Question, Concern). Avoid star ratings that imply an editorial fact-check score.
- Display aggregate reaction counts and comment counts from the API.
- Sharing uses native share where available and copy-link fallback. External networks receive a canonical article URL and preview metadata; no automatic posting to a user's account.

## Media attachments

- Uploads are registered users only.
- Accept common image, video and document formats through an explicit allowlist; “any file type” is not a safe implementation contract.
- Enforce per-file and per-user quotas, MIME sniffing, extension/content consistency checks, malware scanning, safe download headers and private quarantine before publication.
- Store objects outside the application filesystem in an object-storage service; use short-lived signed upload/download URLs.
- Strip image EXIF location metadata by default. Generate safe thumbnails/transcodes for supported media.
- Never serve uploaded HTML, scripts or executable files inline.
- Moderator review and takedown support for reported attachments.

## Homepage engagement counters

Each short news card may show:
- Views
- Comments
- Reactions

All counters must come from server-backed, privacy-minimised event aggregation. Count qualified article views rather than every refresh; deduplicate repeated views within a configurable window. Do not fabricate or seed counts. Until the API is configured, show a clear unavailable state or hide the counters rather than displaying demo numbers.

## API and data requirements

Add isolated DIL community tables and endpoints to the separate editorial API:
- users / profiles (or integrate with an established identity provider)
- guest identities and guest comment quota ledger
- comments and parent-child relationships
- reactions with uniqueness constraints
- reports and moderation actions
- media attachment metadata and quarantine state
- article view events and aggregated engagement counters

Suggested public endpoints:
- GET /api/dil/articles/:articleId/discussion
- GET /api/dil/articles/:articleId/engagement
- POST /api/dil/guest/session
- POST /api/dil/comments
- POST /api/dil/comments/:commentId/replies
- PUT /api/dil/comments/:commentId
- POST /api/dil/reactions
- DELETE /api/dil/reactions/:reactionId
- POST /api/dil/reports
- POST /api/dil/uploads/initiate (authenticated)
- POST /api/dil/uploads/:uploadId/complete (authenticated)

The server must return the guest quota state and a registration-required response after the two-comment allowance is exhausted. The exact database schema and endpoint names may be adjusted during implementation, but the access policy above is the acceptance contract.

## UI requirements

- Article dossier: move the source image into a dedicated media card in the right-hand sidebar, alongside source/date/status metadata. On narrow screens, stack the media card after the article heading and before the discussion.
- Below the article: add a discussion area with threaded replies, reactions, report action, share controls and authenticated attachment composer.
- Guests see a visible “2 guest comments available” hint and remaining allowance; after exhaustion show a clear sign-in/register gate.
- Homepage news cards show compact views / comments / reactions counters beneath each item.
- Do not render fake users, fake comments, demo reactions or invented audience counts in production.

## Release and governance boundaries

- Implement against the isolated DIL staging API and database only.
- Do not modify the production TRAMPILLERA database or unrelated services.
- Keep Render Blueprint auto-sync disabled. Do not create or deploy staging resources until the Blueprint and costs are explicitly reviewed.
- Human editors retain final authority over editorial verification and publication.
- JARVISER may assist moderation triage but must not autonomously make final editorial decisions.

## Acceptance checks

1. A guest can post exactly two comments total across different articles; the third attempt is rejected server-side with a registration prompt.
2. Guest replies consume the same allowance.
3. Refreshing, opening another article or using another browser tab does not reset the server-side allowance for the same guest identity.
4. Registered users can comment, reply, react and upload allowed attachments under quotas.
5. Duplicate reactions by one identity on one target are prevented.
6. Public reading remains available without sign-in.
7. Counts on homepage and article pages are sourced from API aggregates; unavailable API means no invented values.
8. Untrusted uploads remain quarantined until checks pass.
9. Moderation actions are auditable; hidden content is not publicly served.
10. Editorial verification and publication states are unchanged by community activity.

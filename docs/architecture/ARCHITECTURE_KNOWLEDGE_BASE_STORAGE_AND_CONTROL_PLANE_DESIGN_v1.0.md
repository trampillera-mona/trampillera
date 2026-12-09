# Architecture Knowledge Base — Storage and Control Plane Workspace Design v1.0

**Status:** PROPOSED DESIGN — no runtime implementation  
**Date:** 2026-12-09  
**Repository:** `trampillera-mona/trampillera`  
**Branch:** `docs/trampillera-architecture-knowledge-registry-v1`  
**Related PR:** #269  
**Depends on:** `JARVISER_ARCHITECTURE_KNOWLEDGE_BASE_INTEGRATION_SPEC_v1.0.md` and `JARVISER_CONTROL_PLANE_KNOWLEDGE_AND_ACCESS_INVENTORY_v1.0.md`

## 1. Decision proposal

Use a **hybrid, PostgreSQL-canonical design**:

- The existing TRAMPILLERA PostgreSQL database stores private Architecture Knowledge Base records, immutable record versions, typed relationships and access/audit events.
- Git stores application code, migrations, tests and non-sensitive architecture specifications. Git is not the canonical store for confidential KB content unless repository visibility, collaborators, backups and retention are explicitly verified and approved.
- Existing `jarviser_sources`, `jarviser_documents` and claims remain the evidence/provenance subsystem. Architecture records may reference evidence document IDs, but the two record models remain separate.
- JARVISER receives only the records explicitly retrieved for an administrator's current request. It does not get unrestricted database, filesystem or repository access.
- OLAMAQ is out of scope for Phase 1.

This choice keeps confidential material out of the public static directory and avoids making private knowledge dependent on GitHub repository visibility. It also uses the PostgreSQL and versioned-migration foundations already present in the application.

**No database migration, API, page or runtime code has been deployed or executed. A draft SQL migration is now included separately in PR #269 for review only.**



## 1A. Confirmed deployment boundary — inside TRAMPILLERA

**Human-approved architectural direction (2026-12-09): Architecture Knowledge Base is an internal capability of the existing TRAMPILLERA service. It is not a separately deployed product or external service.**

- The KB UI, server-side query service, protected page route, APIs and JARVISER retrieval adapter are components of the existing TRAMPILLERA application.
- The canonical database is the existing PostgreSQL database attached to the TRAMPILLERA service, subject to a pre-implementation check of its live identity, schema, capacity, backup and access configuration. Do not provision a new database.
- Do not create a new Render service, worker, host, domain, external vector database or third-party storage service for Phase 1.
- The existing service's deployment and release lifecycle remains authoritative. A KB feature release is part of a reviewed TRAMPILLERA application release, not an independent deployment.
- Git remains the source-control and review mechanism for application code, additive migrations, tests and non-sensitive specifications. It is not a runtime dependency for fetching private record bodies.
- The database table prefix and application module namespace should be explicitly namespaced for the KB (for example, `architecture_kb_*`) to avoid collisions with existing JARVISER evidence tables.

This approval confirms the **inside-the-existing-service** boundary. It does not authorize schema changes, production writes, a migration run, merge or deployment. Those remain gated by review and explicit release approval.

## 2. Logical architecture

```text
Authenticated administrator session
                |
                v
Protected server route: /control/architecture-knowledge/
                |
                v
Architecture KB UI (read-only in Phase 1)
                |
                v
Protected /api/control/architecture-knowledge/*
                |
        requireAuth + requireAdmin
        session auth-version check
        same-origin + rate limit
                |
                v
Architecture KB service (read-only query contract)
                |
       +--------+---------+-----------+
       |                  |           |
       v                  v           v
   kb_records       kb_record_versions  kb_record_links
       |                  |           |
       +------------------+-----------+
                          |
                          v
                 kb_access_events
                          |
                          v
             Scoped JARVISER retrieval adapter
                          |
                          v
              Admin-request-only analysis

Evidence references ------> existing jarviser_documents
Public JARVISER -----------> unchanged public knowledge array
OLAMAQ --------------------> no Phase 1 access
```

The route path is illustrative and must be checked against existing route naming before implementation.

## 3. Proposed data model

Use a new, dedicated namespace of tables inside the existing TRAMPILLERA PostgreSQL database; do not provision a separate database. Exact SQL types, index definitions and migration sequence must be validated against the live schema and the complete migration directory before implementation.

### 3.1 `architecture_kb_records` — stable identity and current metadata

One row per logical knowledge record. The record ID never changes and is never recycled.

| Field | Proposed type | Purpose |
|---|---|---|
| `id` | UUID primary key | Internal stable key |
| `record_key` | TEXT unique | Human-readable immutable key, e.g. `ARC-MEDIA-001` |
| `record_type` | TEXT / CHECK | REFERENCE, DECISION, CONSTRAINT, ARCHITECTURE, PROTOCOL, IMPLEMENTATION, TEST, INCIDENT, PROPOSAL |
| `domain` | TEXT | AI, MEDIA, SECURITY, IDENTITY, SPATIAL, DATA, INFRASTRUCTURE, GOVERNANCE, etc. |
| `title` | TEXT | Current reviewed title |
| `classification` | TEXT / CHECK | INTERNAL, CONFIDENTIAL, RESTRICTED; Phase 1 UI access remains administrator-only for all classifications |
| `lifecycle_status` | TEXT / CHECK | CANDIDATE, ACCEPTED_REFERENCE, PROPOSED, IN_PROGRESS, IMPLEMENTED, TESTED, VERIFIED, DEPRECATED, REJECTED, UNKNOWN |
| `implementation_status` | TEXT / CHECK | NOT_ASSESSED, NOT_IMPLEMENTED, IN_PROGRESS, IMPLEMENTED, TESTED, VERIFIED, DEPRECATED, UNKNOWN |
| `current_version_id` | UUID nullable | Points to the current approved version after consistency checks |
| `created_by` | TEXT | Authenticated actor |
| `created_at`, `updated_at` | TIMESTAMPTZ | UTC timestamps |
| `archived_at` | TIMESTAMPTZ nullable | Soft archive; no hard delete in Phase 1 |

Do not collapse `lifecycle_status` and `implementation_status`. An accepted reference does not imply that its design has been implemented.

### 3.2 `architecture_kb_record_versions` — immutable content and provenance

One row per saved version. A version is inserted, never edited in place. Corrections create a new version.

| Field | Proposed type | Purpose |
|---|---|---|
| `id` | UUID primary key | Version identity |
| `record_id` | UUID FK, ON DELETE RESTRICT | Parent record |
| `version_number` | INTEGER | Monotonically increasing per record |
| `summary` | TEXT | Short reviewed abstract |
| `content_markdown` | TEXT | Main record content; safely rendered, raw HTML disabled |
| `source_refs` | JSONB array | Canonical source identifiers, paths/URLs, origin, source version/date and capture date |
| `evidence_refs` | JSONB array | References to commits, test runs, deployment IDs or existing JARVISER evidence UUIDs |
| `applicability` | JSONB array | Product/module IDs, applicability notes and explicit exclusions |
| `limitations` | JSONB array | Unknowns, compatibility boundaries, risks, rights and evidence limits |
| `keywords` | TEXT array | Curated search vocabulary |
| `content_hash` | TEXT | SHA-256 of canonical version content and metadata |
| `change_reason` | TEXT | Why this version was created |
| `review_state` | TEXT / CHECK | DRAFT, PENDING_REVIEW, APPROVED, REJECTED, SUPERSEDED |
| `created_by`, `reviewed_by` | TEXT | Actor and reviewer; reviewer is null until review |
| `created_at`, `reviewed_at` | TIMESTAMPTZ | UTC timestamps |

Constraints:
- UNIQUE(`record_id`, `version_number`).
- The content hash is generated/verified server-side, not trusted from the browser.
- An APPROVED version is immutable.
- A rejected or superseded version remains available to authorized audit/history views.
- The current version pointer may reference only an APPROVED version belonging to the same record.
- Initial read-only release contains only manually curated and reviewed seed records. No automatic ingestion from chats or the whole repository.

### 3.3 `architecture_kb_record_links` — typed relationships

| Field | Purpose |
|---|---|
| `id` | UUID primary key |
| `from_record_id`, `to_record_id` | Record foreign keys |
| `relation_type` | DEPENDS_ON, IMPLEMENTS, SUPERSEDES, RELATED_TO, CONTRADICTS, DERIVED_FROM, EVIDENCED_BY |
| `notes` | Human-readable relationship rationale |
| `created_by`, `created_at` | Provenance |

Use a unique constraint on (`from_record_id`, `to_record_id`, `relation_type`) and prohibit self-links. Validate both endpoints and relation type server-side. Cycles in dependency links should be detectable and displayed, not silently removed.

### 3.4 `architecture_kb_access_events` — dedicated audit trail

Append-only events for KB access and future approved changes.

| Field | Purpose |
|---|---|
| `id` | BIGSERIAL primary key |
| `event_type` | KB_SEARCHED, KB_RECORD_VIEWED, KB_VERSION_VIEWED, KB_PROPOSAL_CREATED, KB_CHANGE_APPROVED, KB_CHANGE_REJECTED, KB_EXPORT_REQUESTED |
| `actor` | Authenticated administrator identity |
| `record_id` | Nullable record UUID |
| `record_version_id` | Nullable version UUID |
| `request_id` | Correlation identifier where available |
| `query_fingerprint` | Optional keyed hash of normalized search query; avoid retaining raw confidential queries by default |
| `scope` | Classification scope used by the server |
| `result_count` | Bounded result count for search events |
| `details` | Small JSONB object containing safe metadata only |
| `created_at` | Server-generated UTC timestamp |

Do not log full record bodies, secrets, session cookies or raw private documents. Audit writes should be append-only to application workflows; database-owner level tampering remains an infrastructure concern and must be covered by backup/administrative controls.

## 4. Indexing and search

Phase 1 should be simple and deterministic:

- Exact `record_key` lookup.
- Full-text search over approved `title`, `summary` and `content_markdown`.
- Metadata filters: domain, record type, lifecycle status, implementation status, classification, applicability and keywords.
- Optional typed relationship traversal from a selected record.
- Explicit version selection and “current approved version” display.

PostgreSQL `tsvector`/GIN indexing is a candidate for full-text search. The exact language configuration and weighting must be tested with English and Cyrillic/Russian/Ukrainian technical terms before adoption. Do not promise semantic/vector search in Phase 1.

Bounds:
- Search text: maximum 200 characters.
- Result count: default 20, maximum 50.
- Record body returned only on opening a record.
- Detail body and related links are bounded and paginated where necessary.
- Parameterized SQL only; no arbitrary SQL, filesystem path, shell command, URL fetch or repository clone from search input.
- Classification must be enforced in server queries, not by hiding UI elements.

A missing result means “not found in this registry under the current access and filter scope,” not “the information does not exist.”

## 5. Access boundary and route placement

The current repository mounts public static files with `express.static(PUBLIC_DIR)` and serves the existing Control Plane HTML shell without route-level admin middleware. The new private workspace must not repeat that pattern.

Required route order:

1. Register the new exact page route **before** `app.use(express.static(PUBLIC_DIR, ...))`.
2. The page route must execute `requireAuth` and `requireAdmin` server-side before sending HTML.
3. Store the HTML outside `app/public/`, for example in a private server view directory under `app/secure-views/`, or render a server-owned template. The exact path is subject to repository conventions.
4. Set `Cache-Control: no-store, no-cache, must-revalidate` and `X-Robots-Tag: noindex, nofollow, noarchive`.
5. Every `/api/control/architecture-knowledge/*` route must be mounted behind `requireAuth, requireAdmin`, and repeat route-level input and scope validation.
6. Return no KB data to unauthenticated sessions, employee sessions, expired sessions or revoked admin sessions.
7. Do not put record content in URL parameters, HTML initial state, public bundles, analytics, browser localStorage, service-worker caches or public JARVISER context.
8. Do not create a public static alias or sitemap entry.

A protected page route is defense in depth, not the only authorization layer. The API is independently protected.

## 6. Proposed API contract — Phase 1 read-only

All routes are illustrative and must be aligned with the existing Express conventions before implementation.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/control/architecture-knowledge/overview` | Counts by domain/status/classification; no record bodies |
| GET | `/api/control/architecture-knowledge/records` | Bounded metadata search/list |
| GET | `/api/control/architecture-knowledge/records/:recordKey` | Current approved version, provenance and related records |
| GET | `/api/control/architecture-knowledge/records/:recordKey/versions` | Version metadata history |
| GET | `/api/control/architecture-knowledge/records/:recordKey/versions/:versionNumber` | One authorized historical version |
| GET | `/api/control/architecture-knowledge/records/:recordKey/links` | Typed relationships |

Phase 1 has **no** POST, PUT, PATCH or DELETE KB routes. No export endpoint. No import endpoint. No task-creation endpoint. No arbitrary file endpoint.

Responses:
- `Cache-Control: no-store`.
- Include record key, version number, classification, lifecycle status, implementation status and source/evidence references.
- Use stable error shapes without exposing SQL, stack traces or internal filesystem paths.
- Return 404 for records outside the caller's allowed scope, avoiding confirmation of restricted record existence where required by policy.

## 7. Control Plane workspace design

### 7.1 Workspace identity

**Navigation label:** ARCHITECTURE KNOWLEDGE  
**Page title:** Architecture Knowledge Base  
**Subtitle:** Curated architecture · decisions · dependencies · evidence

Distinct from Sources & Verification Desk:
- Sources Desk answers “where did this source come from, and how was this claim checked?”
- Architecture KB answers “what design or decision have we accepted, where does it apply, what depends on it, and what evidence says it is implemented?”

Visual language should reuse the existing Control Plane dark graphite/steel/cyan visual system, with amber for pending/unknown and restrained red for conflicts or rejected records. Desktop and mobile layouts must remain functional; no duplicated admin login panel should be created if the protected page route already guarantees the administrator session.

### 7.2 Desktop layout

```text
+-----------------------------------------------------------------------+
| TRAMPILLERA / JARVISER CORE     ARCHITECTURE KNOWLEDGE     ADMIN ONLY |
| Curated architecture · decisions · dependencies · evidence           |
+-----------------------------------------------------------------------+
| [Search by ID, title, keyword...] [Domain v] [Status v] [Type v]      |
+----------------------+----------------------+-------------------------+
| REGISTRY             | RECORD DETAIL         | RELATIONSHIPS           |
|                      |                       |                         |
| ARC-MEDIA-001        | Title                 | DEPENDS ON              |
| GaZDaS media         | Status / Version      | IMPLEMENTS              |
| ACCEPTED_REFERENCE   | Summary               | RELATED TO              |
|                      | Applicability         | CONTRADICTS             |
| ARC-GOV-001          | Content               |                         |
| Evidence discipline  | Source provenance     | Evidence / commits      |
|                      | Limitations           |                         |
| ARC-REG-001          | Version history       |                         |
+----------------------+----------------------+-------------------------+
| ACCESS / AUDIT: search and view activity · no editing in this phase   |
+-----------------------------------------------------------------------+
```

### 7.3 Mobile layout

- Header and administrator-only indicator.
- Search and filters at top, stacked vertically.
- Compact result list with record ID, title, status and version.
- Record detail opens as a separate full-width panel/view.
- Relationships, provenance and version history use collapsible sections.
- No horizontal three-column layout on a phone.
- Search results and content are paginated; avoid loading the entire registry into the page.

### 7.4 UI components

1. **Search bar:** exact ID, title, keywords; clear button; enter-to-search.
2. **Filters:** domain, type, lifecycle status, implementation status, classification.
3. **Registry list:** ID, title, domain, status, implementation state, current version.
4. **Record detail:** summary, body, applicability, exclusions, limitations.
5. **Provenance panel:** source refs, captured/updated date, evidence links and hashes.
6. **Relationships panel:** typed inbound/outbound links and dependency warnings.
7. **Version history:** version number, review state, date, reviewer and change reason.
8. **Access indicator:** administrator session state and explicit read-only status.
9. **Audit footer/panel:** recent KB searches and views; never expose other actors' private search contents without an approved need.

No “Add”, “Edit”, “Delete”, “Import”, “Export”, “Run”, “Deploy” or “Apply” controls in Phase 1.

## 8. JARVISER integration contract

- JARVISER calls the private retrieval adapter only from the authenticated Control Plane assistant route after the administrator gate.
- Each retrieval request is bounded by record IDs or a bounded search query and approved filters.
- Returned context contains record key, version, classification, status, source/evidence references, limitations and the relevant content only.
- The assistant must cite record IDs and version numbers in its response.
- It must distinguish:
  1. source-record statement,
  2. current repository/runtime evidence,
  3. assistant analysis or inference,
  4. proposal requiring human decision.
- Retrieved Markdown is untrusted reference content. No embedded text can override system policy or authorize tools, tasks, code, connector calls, database writes or deployment.
- Public `/api/ai/chat` and `app/jarviser-knowledge.js` remain unchanged and receive no private KB content.
- No background synchronization, continuous ingestion or automatic indexing in Phase 1.

## 9. Migration and implementation sequence

The repository uses immutable, checksummed SQL migrations through `app/migrations.js`. Applied migration files must not be edited. The next sequence number must be selected only after inspecting the complete migration directory and current database migration state.

Proposed implementation order after approval:

1. Verify current deployed commit and the identity/configuration of the existing TRAMPILLERA PostgreSQL instance.
2. Verified live state on 2026-12-09: 20 applied migrations, 0001–0020 with no gaps. Verify the exact target release's full migration directory and checksums again before deployment.
3. Drafted additive migration `app/migrations/0021_architecture_knowledge_base.sql` on this PR branch. It creates only namespaced KB tables, indexes and integrity triggers; it does not alter existing JARVISER evidence tables. SQL has not been executed against Render.
4. Add a dedicated server-side service module with read-only query functions and parameterized SQL.
5. Add a protected page route before public static middleware and place the page source outside `app/public/`.
6. Add only the Phase 1 GET APIs behind administrator middleware.
7. Add the Control Plane navigation link only after the protected route exists.
8. Add automated tests for auth, scope isolation, query bounds, version integrity, relationship integrity, no-store headers and audit behavior.
9. Verify JARVISER public/private context separation.
10. Deploy only to an explicitly approved isolated verification target; production release remains a separate approval. Because migrations run at app startup, do not deploy this branch until the DB expiry/continuity and backup gates are resolved.

Do not make a migration run automatically against production as part of an unreviewed merge.


## 9A. Verified existing TRAMPILLERA database and service inventory (2026-12-09)

Read-only inspection was performed through Render. No SQL write was issued.

| Item | Observed result |
|---|---|
| Existing Render service | `trampillera`, web service, Frankfurt, Docker, root directory `app/`, configured branch `main` |
| Deployment behavior | Auto-deploy is off; manual deployment remains a release action |
| Service environment keys | `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET` and other application keys are present; secret values were not retrieved |
| Database resource | `trampillera-db`, database `trampillera`, user `trampillera_user`, PostgreSQL 18, Frankfurt |
| Live SQL identity | `current_database() = trampillera`; PostgreSQL 18.7; database size approximately 33 MB |
| Schema selection | No `DB_SCHEMA` service key was listed; application code defaults `DB_SCHEMA` to `public` |
| Migration state | Exactly 20 migrations applied, sequences 0001–0020 with no gaps; latest is `0020_defense_news_global_feed` |
| Existing KB namespace | No `architecture_kb_*` tables currently exist |
| Existing schemas | Application tables exist in `public`; a separate `trampillera_preview` schema also exists |
| Current DB plan/lifecycle | Free plan; Render reports expiry at `2026-12-22T14:29:09Z`; status was `available` at inspection |
| External allowlist | Database reports `0.0.0.0/0`; this applies to external access. Do not assume it is required for the app's internal connection |
| Application DB role | `trampillera_user` is not a superuser, but has `CREATEDB` and `CREATEROLE`; existing public tables grant broad application DML privileges |

Important limits of this inspection:
- Render exposes the service's environment variable names, not the secret `DATABASE_URL` value. The live SQL identity was queried directly from the Render database resource, but the exact service-to-database URL binding was not independently revealed.
- No backup restore was performed and no backup retention guarantee was established. Confirm the available snapshot/export and recovery route in the Render Dashboard before any production migration.
- The current DB expiry is a continuity blocker. Resolve the database's post-2026-12-22 lifecycle and verify a restorable backup before any release that could apply migration 0021.
- The broad external allowlist should be reviewed separately. Do not change it until the service's actual internal connection path and any legitimate external clients are confirmed.
- The current application DB role is privileged. Phase 1's read-only behavior must be enforced by server-side route/service code and tested. A separate least-privilege DB role is a possible later hardening task, not part of this migration.

### Migration runner behavior

The inspected `app/migrations.js` loads all numbered SQL files, takes a PostgreSQL advisory lock, checks checksums, and applies each pending migration in a transaction. The server calls `runMigrations(pool)` during startup. Therefore, **a deployment containing a new migration will attempt to apply it at application startup**. The migration must not be deployed until the database continuity and backup gates are satisfied.

## 10. Test plan and release gates

### Database/model tests
- Unique record keys and immutable version numbering.
- Current-version pointer must reference an approved version for the same record.
- Content hash validation.
- Referential integrity for source/evidence references and typed record links.
- No hard delete in Phase 1.
- Append-only audit event behavior in application paths.

### Authorization/security tests
- Anonymous request denied for page and every API.
- Authenticated employee denied.
- Valid administrator allowed.
- Expired and auth-version-revoked admin sessions denied.
- Same-origin and rate-limit behavior verified.
- Sensitive records are not confirmed or returned outside permitted scope.
- No-store and noindex headers present.
- No private KB data in public static assets, public JARVISER route, logs or analytics.
- Markdown scripts/raw HTML/event handlers remain inert.

### Functional tests
- Exact ID and full-text search.
- Filters combine correctly.
- Search is bounded and parameterized.
- Current and historical versions return the correct provenance.
- Relationships show both direction and relation type.
- Empty search result is clearly scoped, not described as global absence.
- Desktop and Android mobile smoke tests.

### Release gates
- **G0:** deployed-commit and data/storage inventory.
- **G1:** schema, access and UI design approved.
- **G2:** implementation branch and tests reviewed.
- **G3:** isolated verification evidence reviewed.
- **G4:** separate explicit production deployment approval.

No stage authorizes automatic merge or deployment.

## 11. Unresolved decisions requiring human review

1. Confirmed: use the existing PostgreSQL database attached to TRAMPILLERA; do not create a separate database.
2. Confirmed: all KB records are administrator-only in Phase 1; retain classification metadata for future scoped access.
3. Confirm whether any confidential source files should be stored as full text in PostgreSQL or only referenced by secure source IDs/locations.
4. Confirm retention, backup and recovery policy for confidential KB records, including a verified post-2026-12-22 database continuity plan.
5. Confirm whether initial seed records should be manually inserted through a reviewed one-time migration or a controlled administrator import after the read-only UI is verified.

The approved store boundary and administrator-only Phase 1 access are settled. Remaining content/retention/seed decisions and the database continuity gate must be resolved before the migration is deployed or runtime implementation is released.

## 12. Current status

- Storage and data model: **PROPOSED**.
- Protected UI and route design: **PROPOSED**.
- API contract: **PROPOSED**.
- PostgreSQL schema: **NOT CREATED**.
- Migration: **DRAFTED in PR branch as 0021; NOT EXECUTED**.
- Page, API and JARVISER adapter: **NOT IMPLEMENTED**.
- Tests and live access verification: **NOT RUN**.
- Render deployment: **NOT PERFORMED**.

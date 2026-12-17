# JARVISER / Control Plane — Existing Knowledge, Data, API and Access Inventory v1.0

**Status:** REPOSITORY INSPECTION — not a live Render security assessment  
**Date:** 2026-12-09  
**Inspected ref:** `docs/trampillera-architecture-knowledge-registry-v1`  
**Related specification:** `docs/architecture/JARVISER_ARCHITECTURE_KNOWLEDGE_BASE_INTEGRATION_SPEC_v1.0.md`  
**Related PR:** #269

## 1. Executive finding

TRAMPILLERA already has a useful JARVISER evidence and source-verification subsystem, a separate curated public knowledge file, and an authenticated Control Plane assistant. These should be reused where their existing responsibilities fit.

However, the inspected repository does **not** contain a dedicated Architecture Knowledge Base with architecture-record IDs, versioned decisions, dependency/applicability metadata and its own search interface/API.

The existing evidence subsystem is not a substitute for that registry: it stores captured source documents and claims with verification/rights provenance. The architecture registry stores reviewed architecture references, decisions, constraints and implementation facts. Their lifecycles and metadata differ.

No live Render database, deployed route behavior, browser session or runtime authorization test was performed.

## 2. Existing knowledge and intelligence components

| Component | Repository location | Existing responsibility | Suitability for Architecture KB |
|---|---|---|---|
| Curated JARVISER knowledge | `app/jarviser-knowledge.js` | Version-controlled, human-reviewed knowledge records, currently described in code as public knowledge | Do not place private architecture records here. Reuse only the discipline of IDs, status and source references. |
| JARVISER dispatcher | `app/jarviser-dispatcher.js` | Keyword retrieval from the curated knowledge array; public request intent routing | Reuse concepts only. Its static array retrieval is not a private registry search service. |
| JARVISER evidence retrieval | `app/jarviser-evidence.js` | PostgreSQL full-text retrieval of approved, verified source documents under rights and visibility gates | Potentially reuse query patterns and evidence references; do not repurpose its source-document schema as the architecture record model. |
| Source & Verification Desk | `app/public/control/jarviser-sources.html` | Register sources, capture documents, review evidence, manage claims and inspect intelligence events | Existing adjacent workspace; not an Architecture KB. |
| Control Plane JARVISER chat | `POST /api/control/ai/chat` in `app/server.js` | Authenticated assistant request; combines curated knowledge, internal-scope evidence and approved WebCodePath learning artifacts | Possible future integration point, but only after explicit record-scoped retrieval and context separation are implemented. |
| JARVISER task policy | `app/jarviser-core.js` | Validates a bounded task contract; simulation-only, allowlisted capabilities, no external side effects, worker disabled, human approval required for completion | Governance reference; not a document store or knowledge index. |

### Important public/private separation

- `app/jarviser-knowledge.js` is used by the public JARVISER dispatch route and by the authenticated Control Plane assistant. Its contents must be treated as public-safe.
- The public route is `POST /api/ai/chat`; its dispatcher retrieves from the curated knowledge array.
- The authenticated route is `POST /api/control/ai/chat`; it retrieves curated knowledge with `includeNonVerified: true`, approved WebCodePath learning, and JARVISER evidence using the `INTERNAL` scope.
- The internal evidence retrieval helper includes both INTERNAL and PUBLIC visibility; PUBLIC scope returns only PUBLIC records.
- The private Architecture KB must not be merged into the public curated array or public chat context.

## 3. Existing PostgreSQL structures

### 3.1 Core/control structures created in `app/server.js`

| Table | Relevant fields / purpose |
|---|---|
| `platform_modules` | Module key, name, version, lifecycle status, description, timestamps |
| `platform_connectors` | Connector key, provider, endpoint, status, timestamps |
| `model_providers` | Provider/model registry metadata and status |
| `audit_events` | Action, entity type/key, details, actor, timestamp |
| `admin_auth_state` | Singleton administrator auth version and password fingerprint |
| `employees` | Employee identity, password hash, active state, auth version, setup requirement |
| `schema_migrations` | Applied migration version, SHA-256 checksum and timestamp; maintained by `app/migrations.js` |

The server also creates operational tables for team missions, assignments/messages, analytics and campaign events. Those are not Architecture KB stores.

### 3.2 JARVISER evidence/source structures from `app/migrations/0013_jarviser_source_evidence_registry.sql`

| Table | Purpose |
|---|---|
| `jarviser_sources` | Registered publisher/source, canonical URL, access basis, rights status, trust tier, allowed uses, language, refresh policy, visibility scope and source status |
| `jarviser_documents` | Captured source document text, source URL/type, rights snapshot, capture time, content hash, parser version, title/summary and verification status |
| `jarviser_evidence_reviews` | Document review history, reviewer, method, notes, evidence references and checked time |
| `jarviser_claims` | Claims extracted from documents, extraction method/model, confidence and claim status |
| `jarviser_claim_evidence` | SUPPORTS / CONTRADICTS / CONTEXT links between claims and evidence documents |
| `jarviser_claim_reviews` | Claim-level review history and independence confirmation |
| `jarviser_intelligence_events` | Event type, entity, actor, JSON details and timestamp |

Evidence design features worth preserving: source rights/visibility gates, immutable content hashes, parser version, explicit verification states, provenance links, review records and event history.

### 3.3 Why these tables should not simply be reused as the Architecture KB

The evidence model is source-centric and captures external/user-provided materials. Architecture records need stable record IDs, record type, domain, classification, record version, product applicability, dependencies, decision rationale, implementation status and explicit links to commits/tests/deployments. These are not equivalent concepts.

A future implementation may use a separate architecture-record table and version table, or a version-controlled document source with a small metadata/search index. This choice remains open pending storage-visibility and backup review. No schema change is proposed by this inventory.

## 4. Existing API map

The following Control Plane APIs are declared after the global middleware:

```js
app.use("/api/control", requireAuth, requireAdmin);
```

They therefore require an authenticated session and administrator authorization.

### 4.1 JARVISER source/evidence APIs

| Method | Route | Existing behavior |
|---|---|---|
| GET | `/api/control/jarviser/evidence/search?q=...` | Search verified, rights-approved evidence; logs retrieval event |
| GET | `/api/control/jarviser/sources/overview` | Counts sources, documents and claims by status |
| GET | `/api/control/jarviser/sources` | List registered sources |
| POST | `/api/control/jarviser/sources` | Register a source |
| PATCH | `/api/control/jarviser/sources/:id/review` | Review source rights/trust/visibility/status |
| POST | `/api/control/jarviser/sources/:id/capture` | Capture from a registered source under the existing capture rules |
| GET | `/api/control/jarviser/documents` | List captured documents with optional verification filter |
| GET | `/api/control/jarviser/documents/:id` | Retrieve document and review history |
| POST | `/api/control/jarviser/documents/:id/review` | Record document verification review |
| GET | `/api/control/jarviser/claims` | List extracted claims |
| POST | `/api/control/jarviser/documents/:id/claims` | Add a claim to a document |
| POST | `/api/control/jarviser/claims/:id/evidence` | Link claim and evidence |
| POST | `/api/control/jarviser/claims/:id/review` | Record claim-level review |
| GET | `/api/control/jarviser/events` | Read recent JARVISER intelligence events |
| POST | `/api/control/ai/chat` | Authenticated Control Plane JARVISER chat |

The route group is preceded by the admin middleware, so these endpoints inherit that gate. The source desk uses same-origin requests with credentials and `cache: no-store`; the evidence search endpoint explicitly sets `Cache-Control: no-store`.

### 4.2 Other relevant Control Plane APIs

The same protected route group includes module, connector, model, audit, diagnostics, team/organization and other administrative endpoints. The generic audit endpoint is:

- `GET /api/control/audit` — returns recent `audit_events`.

The JARVISER-specific event endpoint is:

- `GET /api/control/jarviser/events` — returns recent `jarviser_intelligence_events`.

These are separate event stores with different purposes and schemas.

## 5. Authentication and authorization findings

### 5.1 API authorization

- `requireAuth` checks `req.session.authenticated === true`.
- `requireAdmin` additionally requires `req.session.role === "admin"` and a valid administrator auth-version value.
- `requireAdmin` queries `admin_auth_state.auth_version` and invalidates the session if the stored version differs.
- Employee sessions do not satisfy the admin role check.
- Administrator login checks the configured administrator password and creates a session containing role, auth version, actor and timestamps.
- `GET /api/auth/me` validates the current admin auth version and reports the session role.
- `POST /api/auth/logout` clears the session.
- The server applies a same-origin guard and a general API rate limit before API routes. The login route has a stricter rate limit.

This is a useful existing foundation for a private API. It is not a substitute for testing deployed session behavior, CSRF behavior and cookie configuration.

### 5.2 Important UI-route distinction

The inspected source declares these routes without `requireAuth` or `requireAdmin`:

- `GET /control/`
- `GET /control/index.html`
- `GET /control/jarviser-sources/`

They serve HTML files from `app/public/control/`. The public static middleware is also mounted before these explicit routes. The HTML workspaces then call `/api/auth/me` and show their login/authenticated states in the browser; their data APIs remain server-protected.

**Meaning:** the current repository does not protect the Control Plane HTML shell itself at the route layer. This is not evidence that protected database records are publicly returned—the API gate is present—but it does mean the current UI pattern is not the required “private page route” boundary for a new Architecture KB.

**Requirement for the new KB:** do not place its page or record bodies under `app/public/`. Serve the page through a server route protected by `requireAuth` and `requireAdmin`, placed before the public static middleware, or use another verified private delivery mechanism. Every data endpoint must independently repeat the server-side authorization gate. Set `Cache-Control: no-store`. A client-side login overlay alone is not sufficient.

## 6. Existing user interface map

| UI | Path | Observed role |
|---|---|---|
| Main Control Plane | `app/public/control/index.html` → `/control/` | Operations Desk, module/connector/model registries, analytics, audit and other workspaces; client checks administrator session |
| JARVISER Sources & Verification Desk | `app/public/control/jarviser-sources.html` → `/control/jarviser-sources/` | Source registration, rights/trust/visibility review, capture, document verification, claim review and intelligence audit trail |
| Control Plane assistant | Embedded in main Control Plane; `POST /api/control/ai/chat` | Administrator-session JARVISER assistant |

No dedicated Architecture Knowledge Base navigation item, page, endpoint or architecture-record table was found in the inspected files.

## 7. Reuse recommendation

Reuse existing foundations selectively:

1. **Authorization:** reuse `requireAuth` + `requireAdmin`, the administrator auth-version revocation check, same-origin guard and rate-limit patterns.
2. **Evidence provenance:** link architecture records to `jarviser_documents` only when a captured source document genuinely supports a claim. Do not make every architecture record a captured source document.
3. **Audit:** use the established audit conventions, but define dedicated events such as `KB_SEARCHED`, `KB_RECORD_VIEWED`, `KB_PROPOSAL_CREATED` and human approval/rejection. Avoid recording confidential document bodies in event details.
4. **JARVISER:** add an explicit administrator-only architecture retrieval adapter; keep private records out of public `JARVISER_KNOWLEDGE` and public chat.
5. **UI:** create a distinct Architecture Knowledge workspace, not an overloaded Sources & Verification Desk. Protect the page route itself, not only the data APIs.
6. **Storage:** choose Git-backed documents plus metadata index or a dedicated PostgreSQL record/version schema only after confirming repository visibility, database access, backup and retention controls.

## 8. Open checks before implementation

- Verify the repository visibility and collaborator permissions for any canonical documents that may contain confidential architecture material.
- Verify the currently deployed Render commit and environment before relying on these source-level findings.
- Inspect the complete migration sequence and live `schema_migrations` state before adding a migration.
- Verify actual cookie/session settings, CSRF behavior, reverse-proxy behavior and cache headers in an isolated environment.
- Verify the Control Plane HTML shell access pattern and confirm no sensitive data is embedded in static HTML or client bundles.
- Define whether Architecture KB content itself is confidential, restricted, or split into multiple classifications.
- Obtain explicit approval for the storage design and any implementation.

## 9. Evidence boundary

Repository source inspection confirms the declarations and code paths described above. It does not prove that the currently deployed Render service runs this exact commit, that every migration has been applied, that the live database has these tables, that a particular admin session succeeds, or that external services are connected.

**Current state:** existing evidence subsystem — implemented in repository; dedicated private Architecture Knowledge Base — not identified; integration — not implemented; live security verification — not performed.

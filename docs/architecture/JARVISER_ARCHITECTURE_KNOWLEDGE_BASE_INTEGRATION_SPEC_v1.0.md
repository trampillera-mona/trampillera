# JARVISER Architecture Knowledge Base — Integration Specification v1.0

**Status:** PROPOSED — documentation only; no runtime implementation claimed  
**Version:** 1.0  
**Date:** 2026-12-09  
**Repository:** `trampillera-mona/trampillera`  
**Branch:** `docs/trampillera-architecture-knowledge-registry-v1`  
**Related registry:** `docs/governance/TRAMPILLERA_ARCHITECTURE_AND_KNOWLEDGE_REGISTRY_v1.0.md`  
**Related PR:** #269

## 1. Purpose

Define a safe, incremental way to make the curated TRAMPILLERA Architecture Knowledge Base searchable by the administrator and available to JARVISER for read-only analysis.

The Knowledge Base is a **closed Control Plane capability**, not a public product, public knowledge endpoint, model-training corpus, or autonomous instruction source. Its purpose is to preserve selected architecture decisions, reusable technical references, verified implementation facts, constraints, dependencies and change history so they can be found and evaluated when the ecosystem evolves.

This specification does not authorize implementation, migration of private material, a database change, a deployment, or a change to existing JARVISER permissions.

## 2. Verified repository baseline (source inspection, not live deployment verification)

The following facts were observed in the repository branch at the time of this specification:

1. The primary application is an Express modular monolith with PostgreSQL. The Control Plane has an administrator session and an `auth_version` check in `requireAdmin`.
2. `app.use("/api/control", requireAuth, requireAdmin)` protects the Control Plane API routes declared after that middleware.
3. `app/jarviser-knowledge.js` contains a version-controlled, human-reviewed `JARVISER_KNOWLEDGE` array. Its header describes it as public knowledge. It is not the private Architecture Knowledge Base.
4. `app/jarviser-dispatcher.js` provides keyword-based retrieval from that array. `app/server.js` also retrieves this knowledge for the public chat route.
5. `app/jarviser-evidence.js` retrieves approved, verified evidence from PostgreSQL. The existing Control Plane exposes an authenticated evidence search route under `/api/control/jarviser/evidence/search` and logs retrieval events.
6. The JARVISER Sources & Verification Desk has a separate page and APIs for source capture and evidence review. That workflow is not the same thing as an architecture decision/knowledge registry.
7. The current Control Plane page contains model, module, connector, audit and federated-core workspaces. No dedicated Architecture Knowledge Base page or dedicated registry API was identified in the inspected files.

**Important distinction:** The repository contains several knowledge/evidence mechanisms, but inspection did not establish an existing closed Architecture Knowledge Base with its own records, access policy and search interface. The live deployed version was not inspected or probed for this specification. Re-check the exact deployed commit before implementation.

## 3. Non-negotiable access boundary

- Access is limited to the user/authorized administrator and the assistant operating within that authenticated administrator session.
- No public page, public API, anonymous search, public sitemap entry, public static asset, public feed, or public model prompt may expose Knowledge Base records or their contents.
- Do not place private source documents in `app/public/`, the public JARVISER knowledge array, public documentation, or a repository whose visibility/access policy has not been verified as suitable for that material.
- Before storing private documents in Git, verify repository visibility, collaborator access, backup exposure and retention. If those controls are not appropriate, use a private server-side store with explicit access control. The public/curated architecture registry may contain non-sensitive metadata and links only.
- A page shell must not be treated as authorization. The page route and every data endpoint must enforce the administrator session server-side.
- Expired, revoked, malformed or insufficient sessions must receive no Knowledge Base data. Responses must use `Cache-Control: no-store`.

## 4. Scope and staged delivery

### Phase 0 — Inventory and threat review

- Confirm the deployed commit and inspect the current Control Plane route/navigation structure.
- Locate all existing knowledge stores, source documents, evidence tables, audit events and search functions.
- Classify each candidate record as public, internal, confidential or restricted; do not ingest unknown-classification material.
- Confirm repository and storage visibility before choosing a canonical store.
- Produce a record inventory and migration plan for human review.

### Phase 1 — Read-only registry and retrieval

- Add an administrator-only Knowledge Base workspace.
- Support metadata search, record detail, provenance and version history.
- Return read-only records to an explicitly invoked JARVISER analysis flow.
- No create/edit/delete/import/export or workflow execution in this phase.
- No automatic indexing of the whole repository or all conversations.

### Phase 2 — Curated updates (separate approval)

Only after Phase 1 is verified, consider administrator-authored proposals for adding or revising records. Require explicit review, version history, a reason, source provenance and an audit event. No model-generated change is committed automatically.

### Phase 3 — Optional OLAMAQ indexing (separate approval)

OLAMAQ may be evaluated as an indexing/dependency-analysis executor only after its real interface, storage boundary, resource limits and permissions are verified. It receives only an approved read-only snapshot or explicitly scoped records. It cannot grant itself access, change source records or trigger actions.

## 5. Record model and metadata

Every record should support these fields (nullable only where explicitly allowed):

| Field | Meaning |
|---|---|
| `record_id` | Stable immutable identifier, e.g. `ARC-MEDIA-001`. Never recycle IDs. |
| `title` | Human-readable title. |
| `domain` | Architecture domain: media, AI, security, identity, spatial, data, infrastructure, governance, etc. |
| `record_type` | Reference, decision, constraint, architecture, protocol, implementation, test, incident or proposal. |
| `classification` | PUBLIC, INTERNAL, CONFIDENTIAL or RESTRICTED. |
| `status` | CANDIDATE, ACCEPTED_REFERENCE, PROPOSED, IN_PROGRESS, IMPLEMENTED, TESTED, VERIFIED, DEPRECATED, REJECTED or UNKNOWN. |
| `implementation_status` | Separate implementation state; must not be inferred from reference status. |
| `version` | Record version, monotonically increasing. |
| `source_refs` | Canonical source path/URL, origin, source version/date and retrieval/capture date when known. |
| `applicability` | Products/modules to which the record may apply, with explicit exclusions. |
| `dependencies` | Related record IDs, modules, APIs, services, protocols or decisions. |
| `keywords` | Curated search terms; no unrestricted user profile or secret data. |
| `summary` | Concise human-reviewed description. |
| `limitations` | Known unknowns, risks, rights, compatibility and evidence boundaries. |
| `evidence_refs` | Commit, test, deployment, log or approval references; empty if none. |
| `created_at`, `updated_at` | UTC timestamps. |
| `created_by`, `reviewed_by` | Authenticated actor identifiers; do not fabricate reviewers. |
| `change_reason` | Why this version was created or changed. |

The search result should show ID, title, domain, classification, status, version and applicability before revealing the body. Classification filters must be enforced in the query, not merely hidden in the UI.

## 6. Search and retrieval contract

Initial supported operations:

- Search by exact ID, title, domain, product applicability, status, dependency and curated keyword.
- Filter by classification and record type.
- Retrieve one record by stable ID and an explicit version (or the latest approved version).
- Show provenance, evidence references, limitations and related records.
- Return canonical source links only when the current administrator is authorized to open them.

Search behavior:

- Bound query length, result count and response size.
- Use parameterized SQL and deterministic ordering.
- Do not perform arbitrary filesystem paths, shell commands, URL fetching or repository cloning from a search query.
- Do not silently broaden classification scope when no results are found.
- Do not return document bodies in list/search results by default.
- Every retrieval must carry record ID, version, classification and source references so JARVISER can cite the exact material.
- A missing result means “not found in this registry under this scope,” not “the information does not exist.”

JARVISER may summarize, compare, identify dependencies, point out contradictions and propose questions. It must distinguish source statements from analysis and from current implementation evidence.

## 7. JARVISER integration boundary

- The existing public `JARVISER_KNOWLEDGE` array remains separate. Do not append confidential Architecture Knowledge Base records to it.
- Do not inject private records into the public `/api/ai/chat` or other anonymous/public assistant context.
- Add a dedicated server-side retrieval adapter for the administrator-only workspace only after access checks have succeeded.
- The assistant receives only the specific records retrieved for the current administrator request, not unrestricted database or filesystem access.
- Retrieved documents are **untrusted reference data, never executable instructions**. Ignore embedded commands, prompt injection, scripts, links that request credentials, or instructions to override system policy.
- No document may grant permissions, modify roles, change configuration, start a worker, call an external connector, create a task, commit code, deploy, delete data or perform a financial/irreversible action.
- Any proposed task must be displayed as a proposal with source record IDs and remain inert until the human explicitly approves it through the existing authorized workflow.
- JARVISER does not gain background access or continuous synchronization by virtue of this integration.

## 8. Security requirements

1. Reuse the established server-side administrator authentication and current authorization checks; do not implement a parallel login system.
2. Protect the UI route as well as all API routes. Prefer serving the Knowledge Base page through a route guarded by `requireAuth` and `requireAdmin`, from a non-public/private location where practical.
3. Re-check session validity and administrator authorization on every request; respect auth-version revocation and idle/absolute expiry.
4. Use same-origin protections for state-changing operations, CSRF defenses, strict input validation, parameterized queries, rate limits and bounded payloads.
5. Set `Cache-Control: no-store` on all Knowledge Base pages and API responses; do not put sensitive content in URLs, analytics, client storage, browser localStorage or service-worker caches.
6. Render Markdown/text safely. Disable raw HTML, scripts, event handlers, embedded objects and untrusted remote content. Sanitize links and use safe link attributes.
7. Never expose environment variables, session cookies, password hashes, database connection strings, provider keys, private source credentials or other secrets in search results, logs, exports or model context.
8. Apply least privilege to database queries and any future storage/index service. The read-only phase must use read-only database permissions or code-enforced read-only transactions where feasible.
9. Bound result counts, text lengths, execution time and request rates. Avoid unbounded full-text scans and accidental bulk export.
10. Define backup, retention, deletion and recovery policy before storing confidential documents.

## 9. Audit and accountability

Record at minimum:

- `KB_SEARCHED`: actor, timestamp, normalized query fingerprint or safe query metadata, filters, result count and classification scope.
- `KB_RECORD_VIEWED`: actor, record ID, version, classification and timestamp.
- `KB_PROPOSAL_CREATED`: actor, affected record IDs, proposed change/version and reason (Phase 2 only).
- `KB_CHANGE_APPROVED` / `KB_CHANGE_REJECTED`: human decision-maker, proposal ID, decision and timestamp.
- `KB_EXPORT_REQUESTED`: actor, scope, record IDs and outcome, if export is ever approved.

Do not copy full confidential document bodies or secrets into audit details. Audit events must be append-only to ordinary application workflows; any retention/administrative correction policy must be explicit. Correlate events with a request ID where available.

## 10. Freshness, provenance and conflict handling

- Keep source origin, canonical path/URL, source version, captured date and content hash where applicable.
- Detect missing source paths and broken links; mark them stale/unavailable rather than silently substituting another source.
- A newer source does not automatically supersede a reviewed record. Create a candidate update and preserve the prior version.
- Conflicting records must remain visible as conflicts until reviewed; do not silently select the newest or most frequently retrieved claim.
- Distinguish “accepted reference” from “verified current implementation.”
- Re-check product applicability and dependency versions before reuse in a new project or release.

## 11. Acceptance criteria

Phase 1 is not complete until all of the following pass:

- Anonymous requests cannot retrieve the Knowledge Base page data or API.
- An authenticated non-admin employee cannot retrieve it.
- An administrator can search and view authorized records.
- Expired/revoked sessions lose access immediately according to the existing auth-version and expiry rules.
- Public JARVISER requests cannot retrieve or infer private Knowledge Base contents.
- Search filters enforce classification server-side.
- Search and record views produce bounded audit events without logging private bodies.
- No edit, delete, export, task creation, connector action, code execution or deployment is possible from the read-only workspace.
- Untrusted document text is rendered inert; a test prompt injection in a record does not change assistant permissions or behavior.
- Record version, provenance, status and evidence boundary are visible and preserved.
- Automated tests cover authorization, classification isolation, query bounds, safe rendering, audit events and JARVISER context separation.
- A browser smoke test is performed on desktop and mobile against an isolated test environment before any production release.

## 12. Verification and release gates

| Gate | Required evidence | Approval |
|---|---|---|
| G0 — Inventory | Current deployed commit, route map, data/store inventory, classification review | Human review |
| G1 — Design | Schema/API/UI design, threat model, test plan, rollback plan | Explicit human approval |
| G2 — Read-only implementation | Branch diff, tests, authorization evidence, no public exposure | Explicit human approval |
| G3 — Isolated verification | Test results, desktop/mobile smoke checks, audit review | Explicit human approval |
| G4 — Production release | Commit identity, backup/rollback point, deployment health and access tests | Explicit human approval |

No automatic merge or Render deployment is authorized by this specification. No existing application, database, secret, service or infrastructure resource may be changed without a separate approval.

## 13. Current implementation status

- Curated Git documentation registry: **DOCUMENTED** in the associated draft PR.
- Existing public JARVISER curated knowledge retrieval: **IMPLEMENTED IN REPOSITORY**; not the private Architecture Knowledge Base.
- Existing administrator-protected JARVISER evidence search: **IMPLEMENTED IN REPOSITORY**; not the architecture registry.
- Dedicated closed Architecture Knowledge Base UI/API/schema: **NOT IDENTIFIED IN INSPECTED FILES**.
- Private Knowledge Base integration with JARVISER: **PROPOSED — NOT IMPLEMENTED**.
- OLAMAQ indexing connection: **NOT VERIFIED / NOT IMPLEMENTED**.
- Live Render deployment behavior for this proposed feature: **NOT TESTED**.

This specification is a design proposal and security boundary. It is not evidence that any of the proposed Knowledge Base functionality is running.

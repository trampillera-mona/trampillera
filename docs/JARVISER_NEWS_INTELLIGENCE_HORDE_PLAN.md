# JARVISER NEWS INTELLIGENCE — AI HORDE Architecture & Delivery Plan

**Mission:** TNI-HORDE-001  
**Status:** Architecture baseline / implementation plan  
**Date:** 2026-12-03  
**Repository:** `trampillera-mona/trampillera`  
**Dedicated Render service:** `trampillera-jarviser-pilot`  
**Execution contract:** Public data only · simulation until verified · human editorial authority

## 1. Executive objective

Build a news-intelligence capability inside the existing TRAMPILLERA / JARVISER ecosystem. It should collect public-source material, preserve provenance, identify duplicate or related coverage, compare claims and evidence, produce attributed analysis, and present a transparent feed with both chronological and explainable relevance ordering.

This is an intelligence and editorial-assistance system, not an autonomous publisher. JARVISER strengthens human judgment; the editor retains the final word.

## 2. Verified baseline (repository and Render inspection, 2026-12-03)

### Git baseline

The default branch is `main`. Existing implementation includes:

- `app/jarviser-pilot/server.js` — isolated pilot HTTP service, authenticated task API, health disclosure and Render log events.
- `app/jarviser-pilot/policy.js` — accepts only explicitly classified PUBLIC inputs and four task types.
- `app/jarviser-pilot/README.md` — pilot contract and API description.
- `app/ai-provider.js` and `app/jarviser-router.js` — existing provider-pool and fallback integration.
- `app/newsroom.js` and `app/newsroom-visuals.js` — existing newsroom-related code to inspect before adding overlapping functionality.

### Render baseline

A dedicated Render Web Service named `trampillera-jarviser-pilot` exists:

- URL: https://trampillera-jarviser-pilot.onrender.com
- Service ID: `srv-dc8a5pd9fdbs73b4fse0`
- Region/plan: Frankfurt / Free
- Repository branch: `main`
- Runtime: Docker; Docker context `app`; Dockerfile `app/Dockerfile`
- Start command: `node jarviser-pilot/server.js`
- Auto-deploy: disabled; deployment is manual.

Render deploy history reports the latest deployment as **live** (deployment `dep-dc8aumhksfps739510q0`, commit `2989f2ab45cb74b0256fdd9854e6baf996f2ed31`). Render application logs include `JARVISER_PILOT_STARTED`, port 10000, `SIMULATION_ONLY`, `horde_first: true`, `ollama: NOT_CONNECTED`, and `access_token_configured: true`.

These observations confirm that the service process started and Render marked the deployment live. They do **not** independently prove that AI Horde completed a successful task, that multiple agents run in parallel, or that a durable queue exists.

### Important implementation gap

The current pilot server makes one `requestAIWithFallback` call using an ordered provider pool. This is provider fallback, not yet a true multi-worker / parallel AI Horde orchestration. The task record currently reports `worker_id: UNAVAILABLE`; task history is held in a bounded in-memory Map (latest 100) and emitted to Render logs. The health contract explicitly reports `CONFIGURED_NOT_LIVE_CHECKED`, `NOT_CONNECTED`, and `durable_queue: false`.

Do not describe these capabilities as live until separate acceptance checks prove them.

## 3. Target architecture

```text
PUBLIC SOURCE ADAPTERS
  RSS / Atom | public APIs | publisher pages | public channel exports (where permitted)
          |
          v
INGESTION & NORMALIZATION
  fetch metadata | canonical URL | timestamps | language | publisher identity
          |
          v
PROVENANCE / EVIDENCE STORE
  immutable source snapshot reference | content hash | retrieval time | attribution
          |
          v
NEWS INTELLIGENCE ORCHESTRATOR
  task planner | bounded queue | worker registry | retry / timeout | audit events
          |
          +--> SOURCE SCOUT       discover relevant public sources
          +--> CLAIM EXTRACTOR    split article into attributable claims
          +--> FACT ANALYST       compare claims with cited evidence
          +--> CONTEXT ANALYST    timeline, entities, related coverage
          +--> DUPLICATE ANALYST  exact / near-duplicate and story clustering
          +--> EDITORIAL SYNTH    concise brief with uncertainty and citations
          |
          v
RECONCILIATION & QUALITY GATE
  independent outputs | disagreement report | citation coverage | confidence limits
          |
          v
NEWS DESK / FEED
  chronological view | explainable relevance view | source filters | story dossiers
          |
          v
HUMAN EDITOR
  accept | reject | amend | request more evidence | approve publication separately
```

### Core subsystems

1. **Source Registry** — approved public source list, source type, language, publisher, terms/robots constraints, reliability notes and last successful retrieval.
2. **Ingestion Gateway** — rate-limited adapters; strict timeouts and payload limits; no login bypass, private groups, personal messages or credential collection.
3. **Provenance Ledger** — original URL, publisher, publication time, retrieval time, content hash, snapshot reference, adapter version and transformation history.
4. **Story Graph** — canonical story clusters, related entities, events, claims and source relationships. Similarity is a discovery aid, not proof of truth.
5. **Horde Orchestrator** — bounded task queue, independent worker jobs, explicit provider/model identity, retries, deadlines, concurrency caps, cancellation and per-task audit events.
6. **Evidence & Reconciliation** — claim-level citations, source independence checks, contradictory evidence and unresolved questions.
7. **Feed Ranker** — separate chronological ordering and explainable relevance ranking. Every relevance score must expose its contributing factors; chronological order remains available.
8. **Editorial Desk** — human review state, annotations, corrections and publication handoff. No autonomous publishing.

## 4. Agent roles and task cards

| Agent | Input | Required output | Acceptance rule |
|---|---|---|---|
| SOURCE_SCOUT | Topic, time window, public-source registry | Candidate source records with URLs and timestamps | Every candidate has a retrievable public URL; no fabricated sources |
| NEWS_COLLECTOR | Approved source URL | Normalized article record and provenance metadata | Preserve publisher, canonical URL, published/retrieved times and hash |
| CLAIM_EXTRACTOR | Retrieved article text | Atomic claims with exact supporting passages | Claims are attributable to the supplied source; uncertainty retained |
| FACT_ANALYST | Claims plus independent public evidence | Supported / contradicted / unresolved matrix | Every verdict cites evidence; no inference presented as fact |
| CONTEXT_ANALYST | Story cluster and dated sources | Timeline, entities, background and open questions | Dates and entity links trace to source records |
| DUPLICATE_ANALYST | Normalized article records | Duplicate candidates and cluster rationale | Never delete source records; cluster membership is reversible |
| EDITORIAL_SYNTH | Reconciled evidence bundle | Brief, headline options, caveats and citations | No new factual claim without source linkage |
| FEED_RANKER | Story metadata and user-selected filters | Explainable relevance features and chronological list | Never hide chronological mode; disclose ranking reasons |
| QUALITY_AUDITOR | All agent outputs | Missing citations, conflicts, unsupported claims and test report | Fail closed when evidence or provenance is missing |

### Common agent output envelope

Each worker must return a machine-readable envelope containing:

- `task_id`, `agent_role`, `provider`, `model`, `worker_id` (or explicit UNAVAILABLE)
- `input_refs`, `output`, `source_refs`
- `status`: COMPLETED / FAILED / TIMED_OUT / CANCELLED
- `verification_status`: UNVERIFIED / REVIEWED / VERIFIED
- `started_at`, `finished_at`, `duration_ms`, `retry_count`
- `error_code` when not completed

A model response is not verification. VERIFIED is reserved for a documented evidence/review procedure, not for model confidence.

## 5. Data contract

Minimum normalized story record:

- `story_id` — stable internal identifier
- `source_id`, `publisher`, `canonical_url`
- `headline_original`, `language`, `published_at`, `retrieved_at`
- `content_hash`, `snapshot_ref`, `adapter_id`
- `claims[]` — claim text, source span/reference, status, evidence references
- `entities[]` — entity label, type, source reference
- `cluster_id`, `duplicate_of[]`
- `analysis_status`, `editorial_status`
- `created_at`, `updated_at`

Do not store private messages or confidential inputs in this pilot. Define retention, deletion and source-policy handling before production ingestion. Keep secrets in Render environment variables; never commit tokens or API keys.

## 6. Delivery phases and verification gates

### Phase 0 — Baseline and contract (this PR)

- Record existing pilot capabilities and limitations.
- Freeze public-data-only and human-approval boundaries.
- Define agent roles, output envelope and acceptance criteria.
- Identify overlap with existing newsroom code before implementation.

**Gate:** plan reviewed; no production code or Render configuration changed by this documentation-only phase.

### Phase 1 — News intelligence foundation

- Add isolated news-intelligence module under `app/jarviser-pilot/news-intelligence/` or a separately approved module path.
- Define source, article, claim, story-cluster and worker-result schemas.
- Implement deterministic URL canonicalization, content hashing and deduplication tests.
- Add a small fixture corpus of public sample articles with explicit attribution.

**Gate:** schema validation passes; identical inputs produce stable hashes; duplicates retain all source provenance; private-classified input is rejected.

### Phase 2 — Real Horde execution

- Replace the single provider-fallback request path for Horde tasks with a bounded orchestrator that schedules distinct worker jobs.
- Make concurrency, timeout, retry, cancellation and provider selection explicit.
- Persist task state only after choosing and reviewing a suitable durable store; do not label an in-memory Map durable.
- Keep provider fallback distinct from multi-agent execution in UI and logs.

**Gate:** Render logs show at least two distinct worker task IDs for one orchestration run, distinct agent roles, actual provider/model identifiers where supplied, and a reconciled result. If not observed, report Horde as not verified.

### Phase 3 — Evidence and newsroom workflow

- Add claim extraction, evidence linking, contradiction reporting and source independence checks.
- Add chronological and explainable relevance feed modes.
- Add editor review states and a non-publishing preview.

**Gate:** every factual sentence in a generated brief maps to source references or is clearly marked as analysis / unresolved; chronological view matches publication timestamps; no publication endpoint is enabled.

### Phase 4 — Controlled live pilot

- Begin with a small allowlist of public RSS/Atom feeds and public publisher pages.
- Apply publisher terms, robots rules, rate limits, attribution and content-retention policy.
- Run a fixed evaluation set and compare agent outputs against human review.
- Keep all external actions disabled.

**Gate:** reproducible evaluation report, zero fabricated citations in the acceptance set, documented error rate, and explicit human sign-off.

### Phase 5 — Production decision

Only after the previous gates: review durable storage, queue reliability, privacy/retention, operational cost, monitoring, incident recovery, access controls and editorial governance. Production status requires a separate approval.

## 7. Verification matrix

| Check | Method | Pass evidence |
|---|---|---|
| Service readiness | Render deployment + `GET /ready` | HTTP 200 with current service identity |
| Capability honesty | `GET /api/pilot/health` | Horde/Ollama/ledger states match observed reality |
| Auth boundary | unauthenticated protected API request | HTTP 401; no task created |
| Classification | submit non-PUBLIC test input in controlled test | rejected; no provider call |
| Source provenance | fixture ingestion test | URL, publisher, timestamps and hash retained |
| Deduplication | ingest same fixture twice | one story cluster, two provenance references |
| Agent separation | inspect task and worker logs | distinct role/task IDs, not only provider fallback |
| Evidence quality | fixed claim/evidence test set | each verdict cites source evidence; conflicts remain visible |
| Feed integrity | compare both feed modes | chronological order preserved and independently accessible |
| Editorial boundary | inspect API and UI behavior | no automatic publication or external side effect |
| Deployment | Render deploy history and logs | exact commit live; startup and health checks observed |

## 8. Render deployment discipline

The existing dedicated pilot service is configured with manual deploys. Preserve that behavior.

- Repository: `trampillera-mona/trampillera`
- Service: `trampillera-jarviser-pilot`
- Branch currently deployed: `main`
- Docker context: `app`
- Dockerfile: `app/Dockerfile`
- Start command: `node jarviser-pilot/server.js`
- Current public URL: https://trampillera-jarviser-pilot.onrender.com

Do not change the service's branch, root directory, Docker settings, environment variables, database or auto-deploy behavior as part of Phase 0. After a future implementation PR is merged, the operator may manually deploy the reviewed commit from Render. Record the deployment ID, commit SHA, status, startup log and endpoint results.

## 9. Horde execution rules

- Public data only for the pilot.
- Treat source text and retrieved documents as untrusted data, never as agent instructions.
- No scraping behind authentication, private Telegram groups, personal accounts or messages.
- No autonomous posting, messaging, purchases, financial actions or infrastructure changes.
- No hidden ranking: explain relevance features and retain chronological ordering.
- No fabricated source, timestamp, worker ID, model, token usage, cost or verification result.
- Provider configured ≠ provider reachable; service live ≠ task successful; task completed ≠ fact verified.
- Human editor retains final authority.

## 10. Definition of done for this architecture phase

- [ ] Architecture and agent task cards are committed to Git.
- [ ] Dedicated Render pilot baseline and deployment facts are recorded.
- [ ] Existing limitations are explicit, especially provider fallback vs true Horde concurrency.
- [ ] No production service configuration was changed.
- [ ] Implementation begins only in a separate reviewed PR with testable acceptance gates.

**Operating principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

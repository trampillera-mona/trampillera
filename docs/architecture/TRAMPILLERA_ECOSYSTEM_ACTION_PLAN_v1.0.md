# TRAMPILLERA ECOSYSTEM — Action & Preservation Plan v1.0

**Document ID:** TRAMP-ARCH-PLAN-001  
**Status:** PROPOSED / PRESERVED FOR REVIEW  
**Created:** 2026-12-09  
**Repository:** `trampillera-mona/trampillera`  
**Branch:** `docs/trampillera-ecosystem-action-plan-v1`  
**Scope:** TRAMPILLERA ecosystem-wide architecture, knowledge preservation, selective reuse, and implementation governance.  
**Authority:** This document is an internal engineering plan. It is not a ministerial submission, government approval, production authorization, or proof that any proposed integration is already implemented.

---

## 1. Purpose

Preserve the work already created across TRAMPILLERA, prevent loss of architectural decisions and original concepts, and establish a careful method for reusing proven capabilities across projects.

DEFENCE INDUSTRY LIVE (DIL) is one product direction within TRAMPILLERA, not a separate owner of ecosystem-wide rules. DIL may contribute reusable media, provenance, editorial, archive, and workflow capabilities. Other TRAMPILLERA products may reuse those capabilities only after fit, safety, rights, cost, and operational requirements are assessed.

The goal is **shared foundations with independent product boundaries** — not a monolith and not uncontrolled duplication.

## 2. Governing principles

1. **Preserve before changing.** Protect current working versions, original files, source history, and deployment checkpoints before implementation.
2. **Reuse with judgment.** A capability is shared only when its interfaces, ownership, security, cost, and operating model fit the receiving product.
3. **No simulated success.** A mock, placeholder, registry entry, diagram, or untested configuration is never reported as a working integration.
4. **Evidence before status.** Every operational claim must be linked to a test, source, timestamp, responsible actor, and result.
5. **Unknown is a valid state.** UNKNOWN is neither PASS nor FAIL. Missing evidence must remain visible.
6. **Human authority.** Consequential publication, rights decisions, access changes, production releases, and external submissions require authorized human approval.
7. **Independent product ownership.** Each product owns its domain rules and data; shared services do not silently take over product decisions.
8. **Incremental and reversible delivery.** Work is performed in small reviewable changes with rollback notes.
9. **Least privilege and data minimization.** Share only what a receiving module needs, for a declared purpose and period.
10. **No production changes by implication.** A plan, commit, or successful test does not authorize a Render deployment or production migration.

## 3. TRAMPILLERA ecosystem architecture

### 3.1 Shared platform capabilities

The following are candidate shared capabilities, not a claim that every one is fully implemented:

- **JARVISER CORE** — orchestration, task planning, policy checks, human approval checkpoints, delegation trace, and audit coordination.
- **OLAMAQ** — compute and processing execution: media jobs, rendering, transcription, previews, storage/compute coordination, and approved workload execution.
- **Common Identity & Access** — authenticated subjects, scoped permissions, delegation, service identities, and authorization evidence.
- **Common Event & Task Model** — stable IDs, lifecycle states, correlation IDs, schedules, retries, and task history.
- **Common Provenance & Evidence** — origin, authorship claims, acquisition time, transformations, checksums, source references, and verification records.
- **Common Rights Registry** — licenses, permissions, attribution, restrictions, expiry, and usage scope.
- **Common Audit Journal** — append-oriented records of actions, actors, timestamps, outcomes, errors, approvals, and evidence references.
- **Common Module Contracts** — manifests, API schemas, event envelopes, health states, version compatibility, and ownership declarations.

A shared PostgreSQL host or common gateway does not mean shared unrestricted table ownership. Each domain retains an authoritative writer and documented interfaces.

### 3.2 Product domains

Product examples include DIL Media Network, TRAMPILLERA MEDIA, LUXIMMO, AQUARELLE STUDIO, WEBCodePath, and future directions. This list is an ecosystem portfolio reference, not an assertion that every product currently uses the shared capabilities.

Each product retains:
- its own user experience and brand;
- its domain-specific data and business rules;
- its editorial, financial, creative, or professional decision authority;
- its own release and rollback controls;
- explicit interfaces to shared services.

### 3.3 Reuse classification

Every candidate capability must be classified before adoption:

| Class | Meaning | Required treatment |
|---|---|---|
| COMMON | Broadly useful, stable, and safe across products | Implement once behind a versioned contract |
| ADAPTABLE | Reusable core with product-specific rules or UI | Use an adapter/configuration layer; do not fork blindly |
| SPECIALIZED | Valid only for a particular product/domain | Keep within that product |
| EXPERIMENTAL | Hypothesis or prototype without sufficient evidence | Isolate, label, test; never present as production |
| DEPRECATED | Superseded or unsafe | Preserve history, document replacement, retire only with approval |

A reuse decision must include receiving product, use case, data classification, required permissions, operational owner, dependencies, cost, acceptance tests, and rollback plan.

## 4. Internal terminology and external naming

TRAMPILLERA maintains an internal corporate vocabulary and working slang. It is part of internal engineering culture and must not be erased or casually renamed.

Use a three-layer naming policy:

1. **Internal vocabulary:** preserve established internal names, codenames, shorthand, and concepts in internal notes and the controlled glossary.
2. **Code and contracts:** use stable, explicit, machine-readable identifiers. Existing names are preserved where changing them would break compatibility. New identifiers should be concise, consistent, and documented.
3. **External and official documentation:** use neutral, professional, internationally understandable descriptions. Where useful, provide the formal description alongside the internal name.

Maintain a terminology register with fields: internal term, canonical code identifier, external description, meaning, owner, status, aliases, and change history. Do not expose confidential internal slang, credentials, private operational details, or restricted material in public documentation.

## 5. Knowledge preservation and archive policy

### 5.1 Canonical repository location

The Git repository is the version-controlled source of truth for code, architecture documents, schemas, decisions, and technical records. This plan is stored under:

`docs/architecture/TRAMPILLERA_ECOSYSTEM_ACTION_PLAN_v1.0.md`

Recommended companion structure as the archive grows:

- `docs/architecture/` — architecture baselines, target designs, and system boundaries.
- `docs/architecture/adr/` — Architecture Decision Records.
- `docs/architecture/contracts/` — API, event, identity, module, and evidence contracts.
- `docs/architecture/glossary/` — internal-to-formal terminology register.
- `docs/operations/` — runbooks, recovery, monitoring, and operational procedures.
- `docs/records/` — review records, acceptance evidence, and approved decisions.
- `originals/` — immutable or preserved original source artifacts; do not overwrite originals during adaptation.

Create folders only when a real document or artifact needs them. Avoid empty scaffolding and duplicate copies.

### 5.2 Preservation rules

- Keep originals unchanged; adaptations become new versioned files.
- Record source repository, branch, commit, date, author/submitter, license, and provenance where known.
- Record SHA-256 checksums for preserved binary artifacts where practical. A checksum demonstrates byte integrity, not truth, authorship, or legal ownership.
- Never commit credentials, API keys, private tokens, session data, personal records, or restricted source material.
- Store large media masters in an authorized object store or controlled archive; Git stores manifests, references, metadata, and small documentation, not large video masters.
- Use signed releases or verified provenance when available; do not claim cryptographic authenticity unless signature verification actually occurred.
- Keep retention, access, backup, restore, and deletion policies explicit.
- A Git commit is a version-history record, not a substitute for independent backup.

### 5.3 JARVISER archive discovery

JARVISER may use this plan as an architecture input only after a real repository/document connector or ingestion capability is configured and tested. Until then, the document is stored in Git and can be manually supplied to JARVISER. Do not claim that JARVISER has read, indexed, or adopted it without execution evidence.

## 6. DIL contribution: Broadcast and Media Network

DIL is a candidate reference implementation for a governed media pipeline. Reuse should be considered by other media-heavy products only after validation.

### 6.1 Separate planes

- **Production plane:** studios, cameras, microphones, operators, remote contributors, graphics, and programme direction.
- **Media data plane:** ingest, normalization, transcoding, packaging, recording, storage, and distribution.
- **Control plane:** event catalogue, schedules, source identity, roles, resource allocation, state transitions, and operator controls.
- **Editorial plane:** source assessment, claim verification, rights review, editorial decisions, publication, and corrections.
- **Observability plane:** metrics, logs, traces, quality monitoring, and audit evidence.

Technical signal health and editorial approval are independent state domains. A healthy stream is not automatically verified or publishable.

### 6.2 Candidate media pipeline

`Source → Ingest → Validation → Recording → Processing → Packaging → Origin/Storage → CDN or approved delivery → Player → Archive`

Initial candidate technologies:
- OBS Studio for accessible production;
- FFmpeg for media processing;
- SRT or RTMPS for contribution ingest, selected per source/network;
- HLS for initial internet delivery;
- HLS.js or native platform playback where supported;
- PostgreSQL for metadata and workflow records;
- S3-compatible object storage for large media assets;
- background workers for asynchronous processing.

Later options, only when justified:
- WebRTC for interactive low-latency contribution;
- RIST for professional contribution workflows;
- MPEG-DASH/CMAF for broader delivery compatibility;
- multi-region origin/CDN redundancy;
- SMPTE ST 2110 for a professional managed studio IP core.

Do not start with ST 2110 or multi-CDN complexity. The first goal is one genuine, recorded, monitored stream and one reliable audio path. No false LIVE labels.

### 6.3 Media asset identity

Each asset should have a stable Asset ID and, where relevant, link to:
- event/session/programme IDs;
- source and creator;
- capture and ingestion timestamps;
- original/master and derivative relationships;
- transformation history;
- codec, resolution, duration, language, and tracks;
- license, attribution, territory, and permitted use;
- checksum and verification method;
- publication and archive states;
- audit and correction history.

Original masters and public derivatives must remain distinct. Subtitles, translations, crops, excerpts, and dubbed versions must link back to the source asset.

### 6.4 Editorial and legal safeguards

- A press release proves that an organization issued a statement; it does not independently prove every statement in it.
- AI-generated transcripts, translations, summaries, and speaker labels are drafts until reviewed where accuracy matters.
- Rights to record, edit, publish, redistribute, and archive must be assessed separately.
- Preserve corrections and withdrawal history.
- Public-data visualization is for journalism, education, and explanation. Do not turn DIL visualization into targeting, vulnerability discovery, or operational military planning.

## 7. JARVISER and OLAMAQ operating boundaries

### JARVISER CORE

May coordinate:
- task intake and classification;
- capability discovery;
- policy and permission checks;
- scheduling and queue coordination;
- human approval requests;
- status tracking and exception routing;
- audit and evidence references;
- cross-product reuse proposals.

Must not:
- bypass a product's authorization or domain API;
- silently elevate privileges;
- mark unverified outputs as verified;
- claim an action occurred without execution evidence;
- publish editorial content or make consequential decisions without required human approval.

### OLAMAQ

May execute approved workloads such as:
- media transcode and preview generation;
- audio extraction and transcription jobs;
- image/video technical quality checks;
- 3D rendering and approved visualization;
- batch processing and resource scheduling.

Must operate within declared resource, data, rights, and security limits. Compute execution does not confer editorial authority or ownership of source data.

### Failure behavior

If JARVISER is unavailable, independent product workflows should continue where safe and authorized. Tasks requiring orchestration may remain PENDING or UNKNOWN. A timeout after dispatch must be reconciled before retrying a non-idempotent operation.

## 8. Shared event, task, and audit model

Use stable identifiers and correlation across products. A common record should support, as applicable:

- event_id / task_id / asset_id / module_id;
- application and product domain;
- actor or service identity;
- action and target;
- current and previous state;
- timestamp and timezone;
- correlation_id and idempotency_key;
- input/output references;
- status: REQUESTED, PLANNED, AUTHORIZED, RUNNING, BLOCKED, FAILED, PARTIAL, UNKNOWN, COMPLETED;
- errors and retry history;
- evidence references;
- approval identity and timestamp.

Do not force unrelated domains into one universal status field. Keep technical, editorial, rights, distribution, and publication states independent.

Use append-oriented audit records for consequential operations. Do not log secrets or unnecessary personal data.

## 9. Implementation plan and gates

### Phase 0 — Preserve and baseline

- Preserve current working branches, original assets, and verified deployment checkpoints.
- Inventory existing architecture specifications, module inventory, DIL master architecture, provenance procedure, and media architecture documents.
- Mark each item as CURRENT, HISTORICAL, PROPOSED, EXPERIMENTAL, or SUPERSEDED.
- Create an As-Is / Target / Gap / Evidence / Risk / Next Action register.
- No application code changes and no production deployment in this phase.

**Exit gate:** a reviewable inventory with source links, commit references, owners where known, and unresolved questions.

### Phase 1 — Common contracts

- Define module manifest schema.
- Define API and event envelopes.
- Define identity, permission, delegation, evidence, and audit contracts.
- Define rights and provenance metadata.
- Define terminology register.
- Add contract validation and compatibility tests.

**Exit gate:** schemas validate in CI; no runtime capability is claimed solely because a schema exists.

### Phase 2 — First reusable common services

Select only high-value, low-risk foundations:
- audit journal conventions;
- stable IDs and correlation;
- versioned module manifests;
- role/scope model;
- task lifecycle and human approval records.

Build one reference integration and test permission denial, duplicate delivery, timeout, unknown outcome, recovery, and rollback.

**Exit gate:** a real end-to-end operation with attributable evidence and documented failure behavior.

### Phase 3 — DIL Broadcast MVP

- Event and session catalogue.
- One controlled ingest method.
- One real video stream and one audio stream.
- Automatic local or authorized remote recording.
- HLS playback and basic quality monitoring.
- Asset metadata and rights register.
- Post-event archive workflow.
- Manual editorial release gate.

**Exit gate:** tested stream, recording, playback, archive retrieval, rights status, and audit history. No fake channels or synthetic viewer metrics.

### Phase 4 — Processing and multilingual workflows

- Worker queue and FFmpeg processing.
- Renditions and thumbnails.
- Transcript/subtitle drafts.
- Human review of names, quotations, technical terms, and translations.
- Version linkage to original media.

**Exit gate:** repeatable processing with measured resource use, error handling, and review evidence.

### Phase 5 — Selective cross-product reuse

For each receiving product:
- state the use case and expected benefit;
- map its data and authority boundaries;
- classify the capability COMMON / ADAPTABLE / SPECIALIZED / EXPERIMENTAL;
- define adapter and version compatibility;
- assess cost, privacy, rights, and security;
- test independently without changing the source product's behavior.

Potential candidates include media processing for AQUARELLE STUDIO, learning video for WEBCodePath, and property video/tours for LUXIMMO. These are candidates only; each requires its own requirements and approval.

### Phase 6 — Distributed production network

Only after the MVP is stable:
- remote contributors and partner studios;
- multi-camera sessions;
- language tracks;
- interactive contribution;
- CDN and regional delivery;
- redundancy and disaster recovery;
- advanced broadcast control.

### Phase 7 — External review and formal submissions

If a competent institution or ministry is identified and the owner chooses to submit work:
- prepare a separate formal package;
- distinguish TRAMPILLERA ownership, author contributions, licenses, and third-party dependencies;
- include technical maturity, test evidence, limitations, security review, and requested decision;
- mark the package NOT SUBMITTED until a real submission receipt exists;
- record any official response separately from internal approval.

No ministry, minister, agency, or external party is represented as having reviewed, endorsed, accepted, or distributed this work unless documentary evidence exists.

## 10. Delivery and change-control rules

- Use GitHub branches and reviewable commits.
- Preserve the current DIL feature branch and create focused branches for new work.
- Prefer pull requests for changes spanning multiple files or affecting shared contracts.
- Git + Render remains the deployment path for the current TRAMPILLERA work; do not introduce Vercel or Netlify.
- Do not create additional hosting resources merely to satisfy architectural diagrams.
- Do not alter unrelated services, databases, domains, or environment variables.
- Keep Render auto-deploy/manual deployment policy as currently configured.
- A production release requires explicit operator approval, test evidence, deployment record, and rollback checkpoint.
- Architecture changes affecting ownership, identity, permissions, event semantics, data retention, or orchestration authority require an ADR.

## 11. Immediate execution checklist

1. [x] Inspect repository and current DIL feature branch.
2. [x] Identify existing architecture, DIL master architecture, media architecture, and provenance documents.
3. [x] Create a dedicated documentation branch for this plan.
4. [ ] Review this plan against the existing architecture documents.
5. [ ] Add an index entry in the architecture documentation index, after checking the current index.
6. [ ] Create the As-Is / Target / Gap / Evidence / Risk / Next Action inventory.
7. [ ] Review module and bridge contracts before proposing code changes.
8. [ ] Implement one small, testable foundation at a time.
9. [ ] Run tests and document actual results.
10. [ ] Request explicit approval before merge or Render deployment.

## 12. Existing repository documents to preserve and cross-reference

The following documents were present in the reviewed feature branch and should be treated as related records, not silently replaced:

- `app/docs/DEFENCE_INDUSTRY_LIVE_MASTER_SYSTEM_ARCHITECTURE_v1.0.md`
- `docs/architecture/TRAMPILLERA_MEDIA_UNIFIED_PLATFORM_ARCHITECTURE_SPEC_v1.0.md`
- `docs/architecture/TRAMPILLERA_FEDERATED_ARCHITECTURE_RECOVERY_v1.0.md`
- `docs/architecture/TRAMPILLERA_MEDIA_MODULE_INVENTORY_v1.0.md`
- `docs/architecture/TRAMPILLERA_PROVENANCE_RELEASE_PROCEDURE_v1.0.md`
- `docs/architecture/JARVISER_CORE_V0.2_IMPLEMENTATION_STATUS.md`
- `docs/architecture/README.md`
- `docs/ARCHITECTURE.md`
- `docs/VERIFICATION.md`

The existence of a document is not proof that its proposed architecture is implemented. Use source audits, tests, and deployment evidence to establish actual status.

---

**Final operating rule**

TRAMPILLERA preserves its original work, reuses proven capabilities intelligently, keeps each product's authority and identity intact, and makes no claim of success without evidence. Internal vocabulary is preserved internally; code identifiers remain stable and explicit; external descriptions remain professional and understandable. Every consequential change is reviewable, attributable, and reversible.

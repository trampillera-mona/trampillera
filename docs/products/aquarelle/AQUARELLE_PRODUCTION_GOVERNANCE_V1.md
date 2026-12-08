# AQUARELLE PRODUCTION GOVERNANCE v1
## Architecture proposal and non-destructive integration audit

**Status:** PROPOSAL — NOT ACTIVE  
**Base branch:** `feat/aquarelle-render-repository-test-mode`  
**Working branch:** `feat/aquarelle-production-governance-v1`  
**Scope:** Documentation and integration planning only. No existing application files, routes, database migrations, provider settings, or Render services are changed by this document.

## 1. Governing principles

1. Preserve the existing AQUARELLE Studio — LOUIS implementation and all parallel branches.
2. Reuse proven Ministry / JARVISER governance ideas and DIL evidence-handling practices; do not copy the Ministry as a monolith into the studio.
3. LOUIS coordinates creative work and proposes decisions. The human operator retains approval for external generation, rights-sensitive actions, final exports, and publication.
4. A demo, mock, local preview, provider request, completed provider job, imported asset, rendered master, and released deliverable are different states and must never be conflated.
5. Never claim success without an observable result and evidence.
6. Missing evidence means `EVIDENCE_MISSING` / `NOT_RECONCILED`, not falsehood or automatic failure.
7. Preserve originals. Edits and corrections create new versions or events; they do not silently overwrite source assets or erase history.
8. Keep application-local journals authoritative for their own events. A central production ledger may reconcile them read-only.
9. Do not invent staff, agents, connected providers, model capabilities, completed tasks, or rights clearances.
10. All integration work must be additive, isolated, reversible, and tested before any production rollout.

## 2. Source audit — observed implementation

The following findings were read from the existing `feat/aquarelle-render-repository-test-mode` branch. They describe the source files, not a claim that every browser workflow has been end-to-end tested.

| Module | Observed capability | Boundary / gap to preserve |
|---|---|---|
| `generation-studio.js` | Reads `/api/aquarelle/generation/status`; submits jobs to `/api/aquarelle/generation/jobs`; requires explicit external-provider approval; polls jobs; offers download and import after provider completion | Provider availability and job state must remain evidence-backed. Do not replace with simulated generation. |
| `scene-generation-studio.js` | Local image staging and preview | Header explicitly says external engines are disabled pending verified JARVISER routing. Do not relabel staging as generation. |
| `production-desk.js` | Browser camera discovery, permission-based camera preview, snapshots, MediaRecorder recording to supported WebM, import to local vault | This is camera capture, not a universal video converter or cloud production service. Browser recording formats are capability-dependent. |
| `video-studio.js` | Local multi-track edit metadata, clip in/out points, splits, title/subtitle cues, local preview, JSON edit-decision-list export | Export explicitly records `renderedVideo:false`. It is not yet a rendered master/export pipeline. |
| `workspace-manager.js` | Modular workspace panels, presets, browser-local layout persistence, pop-out windows | Layout persistence is local to a browser; removing a panel does not remove the project or media. |
| `media-vault.js` | IndexedDB asset storage, project association, local import and preview, up to 200 MB per file | Header explicitly says no cloud upload. Browser quota/device scope must be visible. |
| `character-dna.js` | Project-local character identity and appearance variants | Stored in localStorage; needs versioned continuity records and project-aware references before multi-device sharing. |
| `character-performance-lipsync.js` | Explicitly disabled external lip-sync adapter | Keep disabled until a real provider route is verified. |
| `generation-combination-engine.js` | Provider-independent model profiles and compute route discovery/planning | A listed model/route is not proof of availability, authorization, or successful execution. |

### 2.1 Critical integration findings

- The current studio already contains real generation request plumbing with explicit user approval. Governance must wrap and audit this, not replace it.
- The local Media Vault and project timeline are browser-local. Do not imply shared cloud storage or multi-device synchronization.
- The Video Studio produces an edit decision list, not a final rendered video. A future render/export backend must be separately implemented and verified.
- MediaRecorder records in browser-supported formats; it is not a substitute for FFmpeg/FFprobe-based transcoding and validation.
- Scene generation and lip-sync are intentionally paused pending verified provider routing. Keep their state explicit.
- The workspace manager manages panels/layout, not production task state or asset lifecycle.
- Character DNA is a useful continuity foundation but currently browser-local. A portable continuity package must not imply that downstream providers enforce it.

## 3. Ministry and DIL concepts to adapt

### 3.1 Ministry operating model

Adapt these principles from the Ministry organizational blueprint / review branch:

- Six-level authority separation: Operator, Minister/Orchestrator, Deputies, Directorates, Thematic Departments, Working Groups.
- Role queues are separate from real staff identities and assignments.
- A task is not assigned to an imaginary person or agent.
- Delegated authority is explicit and bounded.
- Independent assurance functions remain separate from production execution.
- Append-only event history for consequential task transitions.
- Application-local event journals remain authoritative; central reconciliation is read-only.
- Lifecycle states distinguish proposed, registered, available, active, paused, blocked, and retired.

For AQUARELLE, these become role definitions and task queues, not a second Ministry instance or a claim that the studio has a staffed organization.

### 3.2 DIL evidence and editorial controls

Adapt DIL's source intake and evidence workflow:

- Preserve source provenance, authorship, timestamps, rights and revision history.
- Separate source intake, research, verification, rights review, standards review, creative review, operator approval and release.
- Separate media category/type from workflow status.
- Never infer rights, authenticity, provider capability or production completion from a label, preview, promotional claim or model catalogue.
- Keep `UNVERIFIED` distinct from `FALSE`.
- Preserve rejected/held source material and the reason for the decision; do not silently erase it.

## 4. Proposed AQUARELLE production hierarchy

| Level | Proposed AQUARELLE role | Responsibility |
|---|---|---|
| 1 | Human Operator / Producer | Mandate, budgets, reserved approvals, final release decision |
| 2 | LOUIS Creative Director / Orchestrator | Creative coordination, task planning, continuity oversight, escalation |
| 3 | Production Leads | Creative production; technical production; assurance and rights |
| 4 | Specialist Desks | Story, characters, scenes/cinematography, audio, editing/post, assets, technology |
| 5 | Project / Sequence Teams | Film, episode, scene, shot, campaign or client project |
| 6 | Registered Tools / Contributors | Explicitly connected engines, verified adapters, human contributors and scoped agents |

This hierarchy is conceptual until role registry, identity, authorization and task lifecycle are implemented and tested. A role name does not mean a worker or agent exists.

## 5. Proposed specialist queues

1. Creative Direction & Production Planning
2. Script, Story & Dialogue
3. Storyboard & Shot Planning
4. Character Identity & Continuity
5. Scene Design, Camera & Cinematography
6. Image / Video Generation Operations
7. Audio, Voice, Music & Performance
8. Editing, Color & Post-production
9. Media Asset & Project Library
10. Technical Pipeline, Conversion & Rendering
11. Rights, Provenance & Licensing
12. Quality Control & Delivery Verification
13. Publishing & Distribution Preparation

Each work item should carry: stable ID, project ID, parent/child relation, role queue, explicitly assigned identity (if any), priority, due time, status, input references, output references, evidence, approvals, errors, retry count, and append-only event history.

## 6. Proposed production lifecycle

`IDEA → CONCEPT_APPROVED → PREPRODUCTION → READY_FOR_GENERATION → GENERATION_SUBMITTED → PROVIDER_PROCESSING → OUTPUT_RECEIVED → ASSET_IMPORTED → POSTPRODUCTION → TECHNICAL_QC → RIGHTS_REVIEW → HUMAN_REVIEW → APPROVED_FOR_RELEASE → RELEASED`

Non-success and exception states:

- `DEMO_ONLY`
- `ENGINE_UNAVAILABLE`
- `PROVIDER_NOT_VERIFIED`
- `EVIDENCE_MISSING`
- `HOLD`
- `FAILED`
- `CANCELLED`
- `REJECTED`
- `NOT_RECONCILED`

Rules:
- Provider submission is not provider completion.
- Provider completion is not successful download.
- Download is not successful import.
- Import is not final rendering.
- A rendered file is not rights clearance.
- Technical QC is not human creative approval.
- Approval is not publication until the destination confirms acceptance.
- Any mandatory gate failure defaults to `HOLD`, with the reason recorded.

## 7. Production Ledger — proposed event model

Use an append-only event stream for production events. Suggested event fields:

- `event_id`, `occurred_at_utc`, `recorded_at_utc`
- `project_id`, `sequence_id`, `shot_id`, `asset_id`, `job_id`
- `event_type`, `actor_type`, `actor_id`, `role_key`
- `source_module`, `source_record_id`
- `before_state`, `after_state`
- `evidence_refs[]`, `artifact_checksum`
- `provider_id`, `model_id`, `adapter_version` where applicable
- `approval_ref`, `reason`, `error_code`, `correlation_id`

Do not migrate or rewrite browser-local data as part of this proposal. First add read-only adapters and explicit export/import with backup and conflict reporting.

## 8. Integration map — additive only

| Existing module | Proposed additive connection |
|---|---|
| `generation-studio.js` | Record job lifecycle, approval reference, provider/model evidence and output checksum; retain current API calls and UI behavior |
| `scene-generation-studio.js` | Register staged references as assets; retain explicit non-generation status |
| `production-desk.js` | Record capture session and resulting asset metadata; retain browser permission controls |
| `video-studio.js` | Associate EDL versions with project/sequence and referenced assets; keep `renderedVideo:false` until an actual renderer exists |
| `media-vault.js` | Add export/backup manifest and provenance metadata; do not imply cloud storage |
| `character-dna.js` | Add versioned continuity snapshots and stable references; no automatic overwrite of prior character versions |
| `workspace-manager.js` | Optional task/production status panel; do not couple task persistence to visual layout state |
| `generation-combination-engine.js` | Record verified provider capability snapshots with source, timestamp, test status and expiry |
| `character-performance-lipsync.js` | Keep paused until provider, route, rights and output checks are verified |

## 9. Suggested implementation phases

### Phase 0 — this proposal
- Documentation only.
- Branch isolated from the live deployment branch.
- No changes to existing application behavior.

### Phase 1 — read-only audit adapters
- Inspect actual project/asset/job schemas and existing backend APIs.
- Produce a module-to-data-contract map.
- Add read-only status aggregation only after confirming API contracts.
- No schema migration and no writes to user data.

### Phase 2 — project-scoped ledger and task model
- Design versioned records and append-only event storage.
- Add tests for authorization, idempotency, state transitions, retention and rollback.
- Keep new storage separate from current local browser stores until migration is explicitly approved.

### Phase 3 — UI integration
- Add a Production Control panel as a separate module/panel.
- Display real status, evidence gaps, pending approvals and blockers.
- Never fabricate progress or provider connectivity.

### Phase 4 — verified render and delivery pipeline
- Evaluate FFmpeg/FFprobe or an equivalent real rendering backend.
- Validate codecs, containers, streams, duration, frame rate, dimensions, audio, checksum and output readability.
- Separate transcode, render, package and publish operations.
- Require human approval before release.

### Phase 5 — optional cloud collaboration
- Only after provider/storage selection, security review, cost approval, access model and backup/restore tests.
- Preserve local-first workflow as a supported mode.

## 10. Non-goals and explicit prohibitions

- Do not replace the current AQUARELLE interface or modules.
- Do not merge Ministry PR #230 or DIL issue #231 into the studio.
- Do not add a database migration in this documentation phase.
- Do not change Render service configuration, environment variables, branch, deploy or domain.
- Do not remove or rename existing files, routes, local storage keys or IndexedDB stores.
- Do not overwrite browser-local assets or project data.
- Do not enable paused adapters or invent provider credentials.
- Do not claim universal format conversion from MediaRecorder.
- Do not label an EDL as a rendered movie.
- Do not automatically publish generated content.

## 11. Acceptance criteria before any implementation

1. A complete map of the live branch's UI modules, API routes, database tables and storage boundaries exists.
2. Existing user workflows have baseline regression tests or documented manual test cases.
3. New code is additive and isolated behind a feature flag or separate route/panel.
4. Existing project IDs, asset IDs, local storage keys and IndexedDB stores remain readable.
5. Failure paths are tested: unavailable provider, rejected approval, timeout, partial download, failed import, quota exceeded, missing rights evidence and interrupted render.
6. Every state shown to the operator is derived from a real record or explicitly marked unknown/unverified.
7. Rollback can disable the new feature without altering existing project/media records.
8. No production deployment occurs without separate explicit approval.

## 12. Current decision

**Recommended:** accept this document as an architecture proposal for review only. Next engineering step should be a read-only audit of the backend routes, database schema, storage and tests used by the current Render-connected branch. Implementation should begin only after that audit confirms the contracts and risks.

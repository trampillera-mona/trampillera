# AQUARELLE STUDIO — Technical Architecture

## 1. Goals
Keep the UI responsive during long-running work; separate creative orchestration from provider execution and media processing; store project metadata and binary assets durably; make providers replaceable; preserve tenant/project isolation and auditable state transitions; deploy incrementally without changing unrelated TRAMPILLERA services.

## 2. Logical components
1. Studio UI — responsive workspace, project editor, asset browser, preview and job monitor.
2. API/Application Layer — authentication, authorization, validation and domain operations.
3. LOUIS Core — creative brief, story planning, scene/shot breakdown, director recommendations and workflow coordination.
4. Project Manager — projects, versions, collaborators, lifecycle and production manifests.
5. Script Engine — story structure, screenplay, dialogue and scene breakdown.
6. Storyboard Engine — frame records, references, camera intent and scene linkage.
7. Character & World Registry — reusable continuity references and versions.
8. Provider Gateway — capability registry, credentials, adapters, rate limits, cost metadata and provider health.
9. Job Orchestrator/Queue — idempotent task submission, retry policy, cancellation, progress events and dead-letter handling.
10. Media Pipeline — FFmpeg/FFprobe, thumbnailing, waveform generation, audio processing, render and validation.
11. Asset Manager — durable object storage, metadata, access policy, versioning and retention.
12. Publishing Engine — packaging, destination adapters, rights checks and human approval.
13. Rights & Provenance Registry — origin, licence, consent and contribution records.
14. Observability — structured logs, metrics, traces, audit events and operational alerts.

## 3. Deployment boundaries
Initial implementation fits the existing TRAMPILLERA Git + Render workflow and remains isolated on its own branch until reviewed. Do not create a new production service or alter main application routing/database without explicit deployment design and resource review.

Potential deployment shape:
- Existing web application or isolated AQUARELLE route.
- Background worker process for generation and conversion.
- PostgreSQL for structured metadata, only after schema/migration review.
- S3-compatible object storage for persistent binary assets.
- Queue implementation selected after checking available infrastructure and cost.
- FFmpeg installed in a worker image, not assumed available in the browser.

Heavy processing must not run in a synchronous web request.

## 4. Core data entities
User, Organization, Membership, Role, Permission, Project, ProjectVersion, ProjectMember, CreativeBrief, Script, Act, Scene, Shot, Storyboard, StoryboardFrame, Character, CharacterVersion, World, WorldVersion, Asset, AssetVersion, AssetRendition, AssetProvenance, AssetLicence, Provider, ProviderCapability, ProviderCredentialReference, Job, JobAttempt, JobEvent, JobOutput, Timeline, Track, Clip, Effect, Caption, Render, Conversion, ValidationReport, Publication, Destination, Approval, ConsentRecord and AuditEvent.

Tenant-owned records must enforce an owner/tenant boundary and be authorized server-side.

## 5. Job lifecycle
Normal path: DRAFT → QUEUED → VALIDATING → RUNNING → FINALIZING → VERIFYING → SUCCEEDED.
Failure paths: FAILED, CANCELLED, RETRY_WAIT, EXPIRED.

Assign immutable job ID and idempotency key. Persist provider/model and input manifest. Record attempt number and timestamps. Report progress only when supplied by worker/provider or derived from measurable work. Do not invent percentage completion. Store structured errors and safe user-facing messages. Retry only transient failures and avoid duplicate chargeable jobs. Validate outputs before marking success. Apply cleanup policy to temporary files.

## 6. Provider Gateway
Each adapter declares capabilities, accepted input/output types, limits, parameter schema, asynchronous behavior, cost metadata availability and cancellation support. Validate requests against the selected adapter before enqueueing. Credentials remain server-side and never reach browser code. An unconfigured provider cannot receive a real job.

## 7. Storage model
Structured metadata belongs in a database. Large binary objects belong in durable object storage. Store checksums, media metadata, ownership, licence, MIME type, size, version and storage key. Use short-lived signed upload/download URLs where supported. Validate uploads before making assets available. Temporary worker scratch space is not permanent cloud storage.

## 8. Media processing
Use FFprobe to inspect inputs and outputs. Use FFmpeg for supported remux/transcode/filter/thumbnail/audio operations. Conversion profiles declare container, video codec, audio codec, pixel format, resolution, frame rate and quality/bitrate constraints. Validate actual output, not only process exit status. See MEDIA_PIPELINE.md.

## 9. Security and observability
Enforce authorization on every project, asset and job operation. Apply upload limits, MIME inspection, safe filenames, sandboxed processing, resource/time limits and audit events. Redact secrets and sensitive user content from logs. See SECURITY_AND_RIGHTS.md.

## 10. Integration contracts
AQUARELLE exposes bounded operations to JARVISER through an authenticated integration boundary. JARVISER may delegate/monitor tasks subject to permissions; it must not bypass AQUARELLE authorization. LOUIS owns creative planning, not ecosystem-wide governance. OLAMAQ may provide compute resources only when an actual supported integration is configured. RIMA may provide attributed research inputs. No integration is assumed active until tested.

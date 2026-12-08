# AQUARELLE Registry Persistence — Isolated Storage Plan v1

Status: DESIGN ONLY — no infrastructure or database changes have been applied.

## Decision

AQUARELLE registry and production records must use a dedicated PostgreSQL database instance (preferred) or a separately provisioned database with independent credentials, backup/retention policy and lifecycle. Do not reuse the shared `trampillera-db` connection or its existing schema for AQUARELLE.

The current application process has a global `DATABASE_URL`, a configurable `DB_SCHEMA`, and startup database initialization. A schema name alone is not sufficient isolation when it shares the same database role, connection pool, backup lifecycle or retention boundary. AQUARELLE should receive a dedicated connection variable and its own pool only after a separately approved infrastructure step.

## Proposed boundary

- `AQUARELLE_DATABASE_URL`: dedicated PostgreSQL connection string; never log or expose it.
- `AQUARELLE_DB_SCHEMA`: fixed schema name `aquarelle` inside the dedicated database.
- `AQUARELLE_DB_POOL_SIZE`: small bounded pool; initial target 3 connections.
- Dedicated migration ledger: `aquarelle_schema_migrations`.
- Dedicated DB role with least privilege; no access to TRAMPILLERA application tables.
- Dedicated backup and retention policy; document provider expiry and free-tier limits.
- No Redis requirement in Phase 1. PostgreSQL is the durable source of truth; transient in-process behavior remains explicitly non-durable until a separately approved queue is available.
- Media binaries remain in the existing Media Vault/local storage contract for now; the registry stores opaque asset references and checksums, not media blobs.

## Proposed tables

1. `model_registry`: immutable model identity/version plus current review state and JSONB validated against model schema v1.
2. `weight_artifacts`: one row per checkpoint/artifact, source revision, checksum, license evidence and HF exclusion assertion.
3. `compute_offers`: provider/node offers, identity, opt-in, capacity heartbeat, pricing and data policy. Static research candidates are never dispatchable.
4. `benchmarks`: immutable benchmark evidence, hardware, runtime, measured cost and validation outcomes.
5. `generation_jobs`: job state machine, idempotency key, budget/approval state and retry lineage.
6. `production_assets`: output references, SHA-256, ffprobe data, quality/rights review and vault state.
7. `registry_evidence`: source URLs, captured timestamps, evidence type and content digest.
8. `audit_events`: append-only state changes and human approvals.

Use UUID primary keys, UTC TIMESTAMPTZ, JSONB only for schema-governed payloads, relational columns for queryable state, foreign keys, unique source/model revisions, and indexes on status/created_at/model_id. Store no provider secrets, passwords, access tokens or private user media in registry JSON.

## Safety and lifecycle

- All records start non-dispatchable and non-spend-authorized.
- A database record cannot itself authorize a paid job. Approval must be a separate, authenticated, time-bounded approval event tied to one job, route, estimated maximum cost and data destination.
- A compute offer is eligible only after verified identity, owner opt-in, fresh capacity evidence, capability match, data policy approval and cost preflight.
- Expired heartbeats automatically make offers ineligible; they do not delete audit history.
- Production assets enter `staged` or `quarantined`. `verified` requires file existence, SHA-256 match, ffprobe pass, decode-integrity pass, rights approval and visual/audio review. ffprobe alone does not establish perceptual quality.
- Model code license and each weight artifact license are independently reviewed. Unknown is not equivalent to permitted.
- No Hugging Face domains, endpoints, Spaces, ZeroGPU or artifacts are accepted by registry ingestion.
- Schema migrations are additive and forward-only. Never rewrite applied migration files.

## Deployment sequence (requires separate approval)

1. User reviews and approves the dedicated database resource, provider, region, plan, storage limit and any expiry/backup implications.
2. Provision a separate database only after cost is confirmed as zero or explicitly approved.
3. Create a least-privilege AQUARELLE database role and dedicated connection string.
4. Add `AQUARELLE_DATABASE_URL` as a Render secret only with explicit approval; never pass credentials through Git.
5. Run a read-only connectivity/preflight check.
6. Apply AQUARELLE-only migrations using an explicit opt-in migration command, not general application startup.
7. Verify tables, indexes, permissions and migration checksums.
8. Enable registry read/write in shadow mode; existing UI and generation behavior remain unchanged.
9. Run CRUD, rollback/recovery and backup-restore tests before any production write path is enabled.

## Rollback

Disable AQUARELLE persistence through a feature flag, stop registry writes, retain database snapshots and audit evidence, and revert the application adapter. Do not drop tables or delete records automatically. The existing AQUARELLE UI, current local Media Vault and other TRAMPILLERA services must continue unaffected.

## Current status

- JSON Schema v1 contracts are in PR #212.
- Dedicated GitHub Actions test workflow is green (6/6 tests).
- No PostgreSQL resource has been created.
- No Render environment variable has been changed.
- No database migration has been applied.
- No Render deployment has been triggered.

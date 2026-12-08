# AQUARELLE Backend Read-Only Audit — v1

**Status:** READ-ONLY SOURCE AUDIT — NOT A RUNTIME VERIFICATION  
**Audited branch:** `feat/aquarelle-render-repository-test-mode`  
**Audit date:** 2026-12-08  
**Scope:** GitHub source tree, Express route declarations, migration inventory, AQUARELLE repository module, and existing AQUARELLE tests.  
**Production safety:** No application code, database, Render service, provider configuration, or production data was changed.

## Executive finding

The AQUARELLE client-side studio and its conceptual architecture are substantially more developed than the backend production integration that can currently be confirmed from this branch. The source contains a PostgreSQL repository abstraction and tests for it, but the inspected Express server does not register AQUARELLE-specific API routes, and the inspected migration inventory contains no AQUARELLE production-schema migration.

This is a source-level finding only. It does not prove that no external service, uninspected deployment, or separately configured database contains related functionality. It means the inspected branch does not provide enough evidence to claim that the complete AQUARELLE production backend is wired and operational.

## 1. Express API route inventory

Inspected: `app/server.js` on the audited branch.

The registered route declarations include platform health/status, authentication, analytics, AI chat, newsroom, media asset control, platform modules/connectors/models, organization/team workflows, and readiness.

No registered AQUARELLE-specific route declarations were found for:
- generation job submission/status/cancellation;
- AQUARELLE model or artifact registry;
- compute offers or benchmark records;
- production asset registration and verification;
- AQUARELLE project/shot/scene persistence;
- production ledger or AQUARELLE audit-event API.

The client-side generation workflow must therefore be treated separately from a confirmed server-side production API until its actual endpoint targets and runtime responses are traced.

## 2. Database and migration inventory

Inspected: `app/migrations.js`, `app/migrations/`, and `app/db-schema.js`.

The migration directory on this branch contains SQL migrations `0001` through `0012`. No AQUARELLE-specific migration or table definitions were identified in the inspected inventory.

The existing migration runner has useful safeguards:
- ordered, versioned SQL migration discovery;
- SHA-256 checksums;
- immutable applied migrations;
- PostgreSQL advisory locking;
- transaction/rollback around each migration;
- failure when an applied migration file is missing or its checksum changes.

These are useful foundations for a future additive AQUARELLE schema migration. No migration was created or executed during this audit.

## 3. AQUARELLE repository abstraction

Inspected: `app/aquarelle/repository.js`.

The module defines eight collections mapped to the `aquarelle` schema:
1. `model_registry`
2. `weight_artifacts`
3. `compute_offers`
4. `benchmarks`
5. `generation_jobs`
6. `production_assets`
7. `registry_evidence`
8. `audit_events`

Positive controls in the implementation:
- collection/table and column allowlists;
- parameterized values;
- bounded list limits (1–200);
- allowlisted sorting fields and directions;
- primary-key update protection;
- explicit transaction commit/rollback and client release;
- refusal to construct the repository unless `databaseVerified === true`.

Important gap: this module is an abstraction, not proof of schema existence or application integration. In the inspected `app/server.js`, no AQUARELLE route registration or repository construction/use was found. The caller-side database identity preflight also needs to be located and reviewed before any repository access is enabled.

## 4. Existing tests and what they prove

Inspected:
- `app/tests/aquarelle-generation-combination.test.js`
- `app/tests/aquarelle-repository.test.js`
- `app/tests/aquarelle-tee-contracts.test.js`

The tests cover:
- static model/compute candidate filtering and explicit paid-route opt-in;
- bounded candidate enumeration and no-dispatch/no-spend policy in the tested sweep;
- fail-closed discovery behavior under mocked unavailable or ineligible offers;
- repository construction gate, allowlisted collections/columns, parameterized identifiers, list bounds, and transaction behavior using a fake pool;
- JSON Schema contracts for evidence-backed contributions, bilateral approvals, and non-cash settlements.

These tests are valuable unit/contract checks. The repository tests use a fake pool; they do not establish that a real PostgreSQL schema exists. The inspected files do not establish a successful end-to-end provider dispatch, media render, output validation, or release on the live Render service. No test suite was executed as part of this read-only source inspection.

## 5. Existing production UI modules — integration boundary

The earlier client-module audit remains applicable:
- Generation Studio has a provider/job workflow and approval concepts, but its complete backend endpoint chain still needs tracing.
- Scene Generation Studio is local staging/preview; external engines are explicitly disabled pending verified routing.
- Production Desk handles browser camera/microphone capture and local recording; it is not a universal cloud production pipeline.
- Video Studio stores local editing/timeline metadata and exports EDL; `renderedVideo:false` means this is not evidence of a rendered final video.
- Media Vault stores assets in browser IndexedDB; browser quota and device scope apply, and the inspected module states there is no cloud upload.
- Character DNA uses browser-local persistence and needs stable, versioned cross-device storage before multi-device claims.
- External lip-sync adapter remains disabled pending a verified route.
- Model/compute catalogues and candidate ranking are not proof of live provider availability or permission to dispatch.

## 6. Risks and recommended order

**P0 — Confirm backend integration boundary**
1. Trace the exact endpoint URLs used by the current Generation Studio and other AQUARELLE modules.
2. Confirm whether those endpoints exist on the deployed server, a separate service, or are currently unavailable.
3. Locate and review the database identity preflight referenced by the repository gate.
4. Read database identity/schema metadata only after a separately approved, read-only connection path is established. Do not query or mutate production data as part of this source-only audit.

**P1 — Schema design and additive migration**
1. Compare the eight repository collections with the actual required project, shot, asset, approval, and event relationships.
2. Design an additive, namespaced `aquarelle` schema migration with explicit foreign keys, indexes, retention rules, and rollback/forward-recovery strategy.
3. Keep existing TRAMPILLERA tables and current browser-local workflows intact.
4. Do not run migrations until the target database identity and backup/recovery plan are independently verified and explicitly approved.

**P2 — API and policy integration**
1. Add scoped read/write routes only after schema and identity verification.
2. Enforce authentication, project-level authorization, idempotency, rate limits, approval references, spend limits, and audit events.
3. Keep provider dispatch disabled by default; require explicit human approval for external or paid execution.
4. Separate `DISCOVERED`, `UNVERIFIED`, `AVAILABLE`, `SUBMITTED`, `PROCESSING`, `OUTPUT_RECEIVED`, `VALIDATED`, and release states.

**P3 — End-to-end verification**
1. Use an isolated test database and non-production provider credentials.
2. Test a complete low-risk path: create job → approval → dispatch → receive output → verify media → import asset → audit receipt.
3. Record real timestamps, request IDs, output hashes, cost, provider/model revision, rights status, and test evidence.
4. Only then consider a separately approved staging deployment.

## 7. Non-actions and safeguards

This audit did not:
- edit or replace any AQUARELLE UI or backend source;
- create or execute a database migration;
- connect to, inspect, or modify production database contents;
- enable providers, paid routes, lip-sync, cloud uploads, or dispatch;
- change Render settings, service branch, environment variables, or deployment;
- merge any branch or pull request.

## Conclusion

The next safe engineering step is endpoint tracing and a read-only database identity/schema preflight design—not a rewrite of the studio and not a production deployment. The current evidence supports preserving the existing client modules while completing the missing integration map and proving the backend path in isolation.

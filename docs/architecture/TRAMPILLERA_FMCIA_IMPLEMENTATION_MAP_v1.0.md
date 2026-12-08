# TRAMPILLERA FMCIA — Implementation Map & Source Conformance Audit v1.0

**Document ID:** TRP-ARCH-MCORE-002  
**Status:** Source-level audit; implementation roadmap  
**Date:** 2026-12-09  
**Target architecture:** Federated Multi-Core Intelligence Architecture (FMCIA) v1.0  
**Scope:** Git source inspection only. No production database, authenticated runtime, Render deployment, or live provider check was performed.

## 1. Executive finding

TRAMPILLERA already contains reusable foundations for FMCIA. The next step is integration and explicit contracts, not a parallel AI stack.

Inspected source shows JARVISER provider configuration and ordered fallback routing; request intent dispatch and verified-knowledge retrieval; a bounded task contract/state machine; evidence retrieval constrained to verified documents, approved rights, active sources and permitted summarization use; PostgreSQL migration infrastructure; and authenticated Control Plane routes.

These foundations do **not** yet constitute a live federated multi-core runtime. A configured provider pool does not prove provider reachability; a SIMULATION task contract does not prove autonomous execution; and a source registry is not a registry of intelligence cores.

## 2. Source-backed component map

| FMCIA component | Existing source evidence | Assessment |
|---|---|---|
| JARVISER model/provider routing | `app/ai-provider.js`, `app/jarviser-router.js` | PARTIAL — provider configuration, fallback attempts and usage extraction exist; live provider availability unverified |
| JARVISER request dispatch | `app/jarviser-dispatcher.js` | PARTIAL — intent routing and knowledge retrieval exist; not a general cross-core router |
| JARVISER task lifecycle | `app/jarviser-core.js` | PARTIAL — task contract and transition policy exist; execution mode explicitly SIMULATION, worker disabled, external side effects disabled |
| Evidence and provenance | `app/jarviser-evidence.js`, `app/jarviser-ingestion.js`, migration `0013_jarviser_source_evidence_registry.sql` | PARTIAL — source/evidence records and constrained retrieval exist |
| Persistence and schema evolution | `app/migrations.js`, `app/migrations/` | IMPLEMENTED FOUNDATION — ordered, checksummed, advisory-locked migrations; no FMCIA-specific schema yet |
| Admin governance boundary | `app/server.js` and existing `/api/control/*` routes | PARTIAL — administrator-gated control APIs exist; distinct least-privilege JARVISER service identity not evidenced |
| Core registry | `schemas/federated-core-manifest-v1.schema.json` on FMCIA branch | CONTRACT ONLY — schema does not register, authorize, activate or execute cores |
| Core-to-core bridge / event bus | No source implementation identified in inspected files | NOT IMPLEMENTED — requires broader repository audit and a separate contract phase |
| Shared memory fabric | Existing domain knowledge/evidence stores | PARTIAL — no unified policy-enforced cross-core memory interface identified |
| RIMA Serendipity runtime | No dedicated runtime identified in inspected files | NOT VERIFIED — target specialist core, not marked active |
| OLAMAQ execution/resource runtime | No dedicated runtime identified in inspected files | NOT VERIFIED — provider fallback is not OLAMAQ |
| LAMINARIA runtime | Evidence/editorial verification foundations exist; separate core boundary not identified | PARTIAL — capabilities overlap, independent core not evidenced |
| Security core | Platform security controls and middleware exist | PARTIAL — controls exist; no separately governed Security Core runtime identified |
| Domain cores | Product-specific modules exist, e.g. LUXIMMO | PARTIAL — domain modules exist; federated child-core registration not implemented |

This assessment is limited to inspected files and is not an exhaustive proof that no other implementation exists elsewhere in the repository.

## 3. Architecture mapping decisions

### 3.1 JARVISER CORE

Reuse `jarviser-dispatcher.js` for current intent routing; `jarviser-router.js` and `ai-provider.js` for model/provider selection and fallback; `jarviser-core.js` as the bounded task lifecycle foundation; and existing audit/authenticated Control Plane infrastructure.

Do not replace these with a second router, task queue, provider registry or admin panel.

Required evolution:
- typed core identities and capability contracts;
- separation of model routing from core routing;
- persisted task-to-core assignments and correlation identifiers;
- policy enforcement at dispatch and receiving-core boundaries;
- SIMULATION remains the only permitted task execution mode until execution authorization and safety review are completed.

### 3.2 RIMA

Target responsibility: research, discovery, synthesis, strategy and hypothesis generation. RIMA may produce hypotheses and research plans; claims retain source references and confidence; it cannot promote its own output to VERIFIED. Publication, financial actions, credential changes and production releases remain outside its authority. Initial integration should be read-only over approved knowledge/evidence retrieval.

### 3.3 OLAMAQ

Target responsibility: compute/resource adapters, local/edge execution, memory/storage adapters, resource and energy accounting, and recovery. OLAMAQ is the execution/resource fabric, not a privilege authority. It accepts only scoped task contracts from authorized callers and cannot mint permissions or expand its own resource budget. Initial integration should be an inventory/health adapter with no side effects.

### 3.4 LAMINARIA and Verification

Reuse source/evidence foundations where appropriate, but preserve distinct responsibilities:
- LAMINARIA: resilient information processing and verification workflow coordination.
- Verification/Evidence: source provenance, evidence records, claim relations, review outcomes and rights checks.

Do not collapse source rights approval, factual verification, editorial approval and publication into one status.

### 3.5 Domain cores

Domain cores are bounded capabilities inside existing products, not a requirement to create one service per product. First candidates for contract mapping: TRAMPILLERA MEDIA, LUXIMMO, WEBCodePath, Defence Industry Live, SDT5D / Maritime and spatial workspaces. Domain rules and records remain owned by their product while only explicitly approved capabilities are exposed to the federation.

## 4. Implementation sequence

### Phase 0 — Source inventory and contracts
Keep FMCIA v1.0 and the manifest schema as the target contract. Complete repository-wide inventory of core-like modules, routes, migrations, tests and service boundaries. Add proposed manifests with lifecycle `PROPOSED`; do not imply runtime registration.

### Phase 1 — Read-only Core Registry
Implement a registry service over declarative manifests. Validate each manifest against JSON Schema; enforce unique stable keys and semantic versions; store lifecycle, owner, capabilities, dependencies, interfaces, policy references and audit metadata. Expose authenticated read-only inspection first. Manifest self-registration must never grant executable permissions.

### Phase 2 — Capability and policy resolver
- **Pure policy resolver added on this feature branch:** matches declared capabilities, requires a HEALTHY runtime state, explicit caller core grants, explicit capability grants and all manifest-required permissions; returns candidate and rejection reasons without executing work.
- Runtime state is supplied as a trusted internal input; it is not accepted from public request payloads. The current static registry supplies PROPOSED declarations only, so no core is presently dispatchable.
- Unit tests cover proposed-core rejection, missing grants, missing permissions, disabled state, duplicate manifest keys and positive policy resolution under an injected HEALTHY test state.
- Remaining work: connect a separately governed runtime-state source and a least-privilege service identity before any real routing.

### Phase 3 — Core-to-core bridge
- **Contract and receiver authorization primitives added on this feature branch:** versioned envelopes, message type, sender/target core keys, capability, correlation ID, deadline, data classification, operation and bounded payload; mutations require an idempotency key.
- Receiver-side checks verify target identity, HEALTHY sender and receiver states, declared capability, sender identity, target grant, capability grant and separate mutation grant. Restricted data requires an explicit grant. Core keys and deadlines are format-checked; payloads are size-bounded.
- Authorization returns `AUTHORIZED_FOR_RECEIVER_REVIEW`; it does not invoke a worker or execute the payload.
- Unit tests cover malformed/missing metadata, invalid core keys, expired deadlines, oversized payloads, mutation idempotency, sender/receiver mismatch, unhealthy sender, restricted data and no-execution semantics.
- Remaining work: add authenticated transport, trusted service identities, replay protection, durable audit and contract-level integration tests.

### Phase 4 — Memory and evidence fabric
Expose scoped retrieval adapters over existing knowledge/evidence records. Preserve source, ownership, classification, rights, freshness and retention metadata. Do not create unrestricted shared memory or duplicate private domain records.

### Phase 5 — Controlled execution and health
Add health probes distinguishing CONFIGURED, ENABLED, HEALTHY, DEGRADED and FAILED. Introduce durable execution only after authorization, rollback, idempotency, audit and human approval tests pass. Production release and credential authority remain with the Operator.

## 5. Minimum acceptance criteria

1. Invalid manifests are rejected with actionable validation errors.
2. Duplicate core keys and incompatible versions are rejected.
3. PROPOSED or DISABLED cores cannot receive executable work.
4. A core cannot invoke capabilities it did not declare or was not granted.
5. Receiver-side authorization is tested independently of caller-side routing.
6. Model/provider fallback cannot silently change the requested core capability.
7. Cross-core requests carry correlation IDs and are auditable end-to-end.
8. Unverified model output cannot become verified evidence without the existing review process.
9. A failed specialist core does not disable unrelated cores.
10. Read-only inspection remains available when execution is disabled.
11. No new Render service is required for the first logical implementation.
12. No production migration or deployment occurs without explicit release approval.

## 6. Verification status

- Source inspection: completed for the files listed in section 2.
- Runtime database inspection: NOT PERFORMED.
- Authenticated Control Plane inspection: NOT PERFORMED.
- Provider connectivity checks: NOT PERFORMED.
- Render deployment: NOT PERFORMED.
- Feature-branch automated test execution: VERIFIED by GitHub Actions runs #1208, #1216, #1228, #1239, #1248 and #1252; latest lifecycle UI snapshot passed run #1252.
- FMCIA Core Registry: PARTIAL on feature branch — read-only static loader/API/UI implemented; no dynamic registration, core activation, capability execution or production verification.
- Independent production status of RIMA, OLAMAQ and LAMINARIA: NOT VERIFIED.

## 7. Preservation and rollback

This feature branch now includes documentation, declarative manifests, a read-only registry loader/API, an authenticated Control Plane view and automated tests. It does not alter database schema, credentials, employee records, service configuration or deployment settings. Runtime phases must proceed on a dedicated feature branch, each with isolated tests and a rollback path. Existing JARVISER, evidence, provider, product and DIL components remain intact.


## 8. Latest branch verification

The FMCIA registry/policy/bridge/topology and 12-manifest catalogue passed GitHub Actions run #1208 (18 FMCIA tests, 25 repository checks, isolated image build and app/PostgreSQL smoke stack). The runtime-state schema passed run #1216 (23 FMCIA tests, 25 repository checks and the same isolated smoke sequence). The Ed25519 signer/verifier passed run #1228: **32 FMCIA tests passed, 0 failed**. The trusted-key core/environment/capability scope and revocation extension passed run #1239: **35 FMCIA tests passed, 0 failed**. The lifecycle state machine passed run #1248: **44 FMCIA tests passed, 0 failed**. The latest lifecycle authority UI and its read-only assertions passed run #1252: **44 FMCIA tests passed, 0 failed; 25 repository checks passed, 0 failed; isolated PAY LAB image build and application/PostgreSQL smoke stack completed successfully.** LUXIMMO checks passed in run #238. Temporary validation PRs #236–#241 were closed after their checks, their trigger files were removed, and none was merged. Run #1252 tested the feature snapshot represented by commit `4e2c23d` plus a temporary docs-only trigger file. The current feature branch adds only subsequent documentation and PR-description updates.


## 9. Product-domain core proposals

Five additional manifests declare product-owned domain boundaries for TRAMPILLERA MEDIA, LUXIMMO, Defence Industry Live, WEBCodePath and SDT5D Maritime. Each remains `PROPOSED`, exposes only narrow product-domain capabilities, prohibits cross-domain bulk export and unreviewed publication or execution where applicable, and preserves product ownership of its records. These declarations do not imply the products currently run independent AI core services.


## 10. Runtime trust contract status

The runtime-state schema is a contract only and now specifies Ed25519. A pure verifier signs/verifies canonical runtime-state payloads and checks trusted issuer/key ID, signature, core identity, key validity/revocation, environment scope, capability subset, monotonic sequence, observation freshness, TTL and HEALTHY probe consistency. A separate trusted-key schema binds public keys to one core, explicit environments and capabilities. Tests use ephemeral in-memory key pairs only. A schema-valid or signature-valid heartbeat is not trusted for production until public keys and last sequence are sourced from a persistent trusted store, revocation is enforced and the heartbeat receiver is authenticated. No heartbeat endpoint exists and no instance can self-register or self-promote through this schema.


## 11. Persistent registry schema foundation

Migration `0022_federated_core_registry.sql` adds the database schema for core manifest identities, trusted public keys, runtime instances, heartbeat metadata, lifecycle events, key events and inter-core message audit. Append-only tables are protected against UPDATE, DELETE and TRUNCATE; mutation audit rows require idempotency hashes. The migration is schema-only and seeds no identities, keys, instances or workers. It has not been applied to any production database. Its sequence follows the open TRAMPILLERA migration proposals `0020_luximmo_agent_dossiers` and `0021_ministry_organization_and_work_queue`; the shared release order must still be reconciled before merge/deploy.

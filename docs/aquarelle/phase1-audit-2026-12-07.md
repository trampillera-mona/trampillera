# AQUARELLE STUDIO — Phase 1 Audit
Date: 2026-12-07
Repository: trampillera-mona/trampillera
Branch: feat/aquarelle-louis-atelje-integration
Render service: atelje-gea-jarviser (srv-dc8mo22fngtc739h1u60)

## Executive result

The existing AQUARELLE workspace is live and its latest Render deployment is confirmed LIVE. It is a functioning creative workspace and research/planning prototype, but it is not yet a persistent, provider-independent audiovisual generation platform.

This audit is read-only. No application code, production data, database schema, environment variables, provider credentials, storage configuration, or Render service settings were changed. No generation job was launched and no external media was uploaded.

## 1. GitHub and deployment baseline

- Repository: https://github.com/trampillera-mona/trampillera
- Active branch: feat/aquarelle-louis-atelje-integration
- Current audited deployment commit: 034ee020f950746f97eb1c32b70acf9e19f93b51
- Render deploy: dep-dcbe7bifngtc73br2oj0
- Render deploy status: live (Render deployment API)
- Build/start commands: `cd app && npm install --omit=dev --no-audit --no-fund`; `cd app && node jarviser-architect-service/server.js`
- Runtime: Node.js; package engine >=22; PostgreSQL driver `pg` is already a dependency.
- Region/plan: Frankfurt / Free.
- Auto-deploy: disabled; manual deploy workflow retained.
- Studio URL: https://atelje-gea-jarviser.onrender.com/aquarelle/

## 2. Existing capabilities confirmed in source

### UI and creative workspace
- AQUARELLE static application is served from `app/public/aquarelle`.
- Existing workspace contains generation, production and creative-planning surfaces.
- Browser-side media staging and project state are part of the existing architecture.
- Do not replace the existing UI or workspace manager during the backend foundation work.

### Model research and combination planning
- `provider-research-catalog.json` is a static research corpus.
- `generation-combination-engine.js` enumerates model/source/runtime/compute/quantization permutations.
- Static research candidates are tagged as research-only and non-dispatchable.
- TOCE discovery performs a read-only request to `/toce/api/registry`.
- TOCE selection fails closed unless identity/status, explicit owner opt-in, capacity, capability and price evidence pass.
- The catalogue permutations are not runtime compatibility proofs or live provider offers.

### Existing generation endpoint
- `aquarelle-generation-router.js` implements an optional Replicate remote image/video adapter.
- It requires both a provider token and a separate generation access gate.
- Each request requires explicit external-processing approval.
- Provider output is restricted to approved delivery hosts and media types.
- The job ledger and request rate-limit state are in process memory (`Map`), not durable.
- A process restart can make a job lookup unavailable.
- This is not a native open-weight execution adapter and does not establish a verified zero-cost route.
- Render environment-variable listing returned an empty key list for this service; therefore the Replicate adapter is not configured on the audited Render service.

### Audio
- The current scene-studio TTS endpoint is deliberately retired and returns HTTP 410.
- No verified TTS execution route is active.
- Audio generation, diarization, stem mixing and lip-sync are not established as production-ready services.

### Runtime orchestration
- The server mounts AQUARELLE, TOCE, generation and scene-studio routers.
- The live readiness response declares TOCE observe/dry-run mode, dispatch disabled and persistence disabled.
- The application does not currently mount an AQUARELLE PostgreSQL registry or durable generation queue.

## 3. Persistence and infrastructure findings

### Render application
- The AQUARELLE Render service has no environment-variable keys configured according to the read-only service environment listing.
- The live readiness contract reports `persistence: disabled`.
- No Render Key Value instance was found in the workspace.

### Existing PostgreSQL
- A Render PostgreSQL 18 Free database named `trampillera-db` exists in Frankfurt.
- It is a shared TRAMPILLERA database, not a dedicated AQUARELLE database.
- It contains schemas and tables for several unrelated platform modules, including JARVISER, media assets, LUXIMMO, newsroom and WEBCodePath.
- Its current expiry is 2026-12-22.
- The database already has generic JARVISER task/artifact and media registry structures, but these are not evidence of an AQUARELLE-specific persistence integration.
- This database was inspected using read-only catalog queries only. No rows were changed and no DDL was run.

### Decision
Do not connect AQUARELLE to the shared TRAMPILLERA database as part of this audit. Its shared scope, existing unrelated workloads and approaching Free-plan expiry make it an unsafe default for a new production subsystem.

Before persistence implementation, choose an explicitly isolated AQUARELLE database/storage boundary and document its lifecycle, backup/expiry and cost. Do not create or upgrade infrastructure without a separate approval.

## 4. Current limitations and risks

1. No durable AQUARELLE job ledger, queue or worker heartbeat.
2. No AQUARELLE-specific model registry persistence.
3. No AQUARELLE-specific provider/compute attestation ledger.
4. No native, verified Wan/LTX/etc. inference adapter on Render.
5. No verified TTS adapter.
6. No FFmpeg/FFprobe-based final media validation pipeline confirmed in the live server.
7. No durable object storage integration confirmed for the AQUARELLE Media Vault.
8. Existing Replicate adapter is external-provider code, not a zero-cost-first model runner, and is unconfigured.
9. Static model catalogues and generated combination matrices must remain clearly distinguished from tested capabilities.
10. Render Free web service is a control-plane host, not an appropriate GPU inference host.

## 5. Existing tests found

- `app/tests/aquarelle-generation-combination.test.js` contains tests for candidate enumeration, free-first filtering, paid opt-in, bounded exports, HF exclusion, fail-closed TOCE discovery and research-only ranking.
- The test source establishes intended safeguards but does not prove that a model has been executed or that media has passed FFprobe.
- These tests were inspected, not executed as part of this read-only audit.

## 6. Recommended Phase 1 target architecture

Keep the existing Render service as a lightweight control plane. Do not run large diffusion inference inside the Free web service.

Proposed bounded packages/services:
- `aquarelle-registry`: model, weight, license, provider, compute and benchmark records.
- `aquarelle-jobs`: durable job state, attempts, leases, approvals and idempotency.
- `aquarelle-worker-adapters`: isolated model/runtime adapters, initially disabled until a compatible host is verified.
- `aquarelle-media-validation`: FFprobe metadata, decode/integrity checks, black-frame/audio-silence checks and checksum generation.
- `aquarelle-media-vault`: asset manifests and storage references, with local/object-storage adapter boundary.
- `aquarelle-research`: RIMA source/evidence records; research leads cannot become dispatchable offers without independent checks.

JARVISER remains the control plane and policy gate; LOUIS produces structured creative/shot specifications; RIMA researches and records evidence; OLAMAQ profiles and manages execution workers; TOCE discovers consenting compute nodes but does not dispatch until separately approved.

## 7. Registry contract decisions

Use independent evidence dimensions rather than one overloaded `verified` boolean:
- source provenance: discovered / source_verified
- code license: verified / pending / restricted / unknown
- weight license: verified / pending / restricted / unknown
- artifact provenance and checksum: verified / pending / mismatch
- modality support: documented / tested / unsupported / unknown
- hardware compatibility: documented / benchmarked / incompatible / unknown
- runtime benchmark: not_tested / passed / failed
- production approval: pending / approved / blocked

Every model and every weight artifact must be separate records. A code repository license must never automatically be copied to model weights. A model may be source-verified but still blocked from execution or commercial use.

Production assets must separately record:
- technical media validation
- visual quality review
- audio quality and synchronization review
- rights/consent review
- cost and execution evidence

FFprobe success is necessary for technical validation but is not sufficient to prove artistic quality or correct lip-sync.

## 8. Safe next implementation steps

1. Add versioned JSON Schema contracts for model, weight artifact, compute offer, benchmark and production asset records.
2. Add schema validation tests using the current Node test runner; no provider calls.
3. Design isolated AQUARELLE persistence migrations and repository interfaces without applying them to the shared database.
4. Add a read-only readiness/status surface showing registry, queue, storage and worker states honestly.
5. Implement the first non-HF inference adapter only after the chosen host, exact model artifact, license and resource profile are verified.
6. Add FFprobe validation and checksum manifest before marking any output as verified.

## 9. Explicitly not done

- No database/schema changes.
- No new Render services, databases, disks, Key Value instances or paid infrastructure.
- No Render environment-variable changes.
- No Hugging Face access.
- No external provider calls or jobs.
- No model downloads.
- No external media uploads.
- No production application-code changes.
- No deployment triggered by this audit document.

## Audit conclusion

AQUARELLE is live and has a useful UI, research catalogue and safe discovery prototype. The next engineering priority is not another provider button: it is an isolated, durable registry/job/asset foundation plus independent media validation. The shared TRAMPILLERA database must not be silently repurposed for this purpose.

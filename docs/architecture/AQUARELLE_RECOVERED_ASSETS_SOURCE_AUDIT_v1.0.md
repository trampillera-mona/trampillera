# AQUARELLE — Recovered Assets Source Audit v1.0

**Date:** 2026-12-07  
**Scope:** Read-only source inspection of TOCE, OLAMAQ v0.6, PLANET ORCHESTRATOR / PLANET FORGE, and SDT5D.  
**Repository:** `trampillera-mona/trampillera` unless otherwise stated.  
**Purpose:** Establish what can safely be reused by AQUARELLE and what remains a prototype, design, or discovery lead.  
**Changes made by this audit:** Documentation only. No runtime code, provider dispatch, account, credential, infrastructure, database, or Render changes.

## 1. Executive findings

1. **TOCE is more than a static mock-up:** the current AQUARELLE integration branch contains an Express router, a JSON provider registry, and a deterministic offer-evaluation / dry-run scheduler. It is nevertheless **not a live compute marketplace connector**. It does not discover GPU offers, call provider APIs, provision machines, execute containers, dispatch jobs, persist offers, or authorize spending.
2. **OLAMAQ v0.6 is a real, testable structural-analysis engine:** it normalizes architecture snapshots, compares nodes/edges, checks declared dependencies and cycles, reports heuristic cross-project identifier/interface overlaps, suggests common components, hashes snapshots and exports JSON. It is not a hardware inventory agent, GPU scheduler, execution broker, or runtime integration tester.
3. **PLANET FORGE is a real browser-side Three.js procedural visual prototype:** it creates a procedural sphere and surface texture, allows parameter changes, layer visibility, exploded layer view, bounded six-variant exploration, local command shortcuts, Planet DNA JSON import/export and PNG capture. It does not run physical/scientific simulation, import general-purpose 3D scenes, generate cinematic footage, or connect to a server-side orchestration API.
4. **SDT5D currently appears as one large HTML source file in its public repository tree:** the repository metadata reports no declared GitHub license, and no README or LICENSE file appears in the inspected tree. Its substantial source may contain useful interface and spatial-data concepts, but reuse/copying is blocked pending an explicit license/IP decision and a structured source audit.
5. The inspected PRs #166 (OLAMAQ v0.6) and #186 (PLANET ORCHESTRATOR) report `state=open`, `merged=false`, and `draft=true`. Do not treat their prototype code as integrated into the AQUARELLE production branch.

## 2. TOCE — Trampillera Open Compute Exchange

### 2.1 Source evidence

Inspected on `feat/aquarelle-louis-atelje-integration`:

- `app/toce-broker/README.md` — blob `827d7abff79239f020949462795650d7e0d26e81`
- `app/toce-broker/express-router.js` — blob `c8418319e65d977cfdd474dcb39aaf18e4ec8bf0`
- `app/toce-broker/registry.json` — blob `703c8e1964df714217d89a0d873b2d317dfa763e`
- `app/toce-broker/scheduler.js` — blob `82f4ad462c9b88f8bf87da60f8e4f546464e2552`
- `app/toce-broker/public/index.html` — blob `3cc3dc97eb801fe782de10459171a5b2f1719e14`
- AQUARELLE compute dashboard in `app/public/aquarelle/index.html` on `feat/aquarelle-global-compute-exchange` — blob `9fa49ecb7da17d32d38c831a30f2b6be4622b252`

### 2.2 Implemented behavior found in source

The Express router exposes:

- `GET /toce/health` — reports service/version, registry mode and `dispatch_enabled:false`.
- `GET /toce/api/registry` — returns schema version, policy and provider directory.
- `POST /toce/api/dry-run` — accepts a task and optional supplied offer list, evaluates offers with the scheduler and returns a request UUID plus policy/result.
- Static UI at `/toce/`.

The scheduler `evaluateOffer(task, offer, policy)` applies these hard filters:

- explicit owner opt-in;
- requested region;
- required capability match;
- data-class compatibility;
- isolation attestation;
- known non-negative price;
- fresh heartbeat (default TTL 120 seconds);
- provider verification status.

`dryRunSchedule` sorts eligible supplied offers by price then latency, but always returns `mode: DRY_RUN`, `dispatch_performed: false`, and `spend_authorized: false`. It does not call the selected provider.

Registry policy is explicitly:

- `OBSERVE_AND_DRY_RUN`;
- paid execution disabled;
- dispatch disabled;
- default spend limit zero;
- explicit opt-in required;
- unverified nodes disallowed.

The six directory entries are leads, not active connectors: Salad, Akash, Vast.ai, RunPod, EuroHPC JU and BOINC. Their capacity fields are `UNKNOWN`; EuroHPC is eligibility-review-only; BOINC is research-only. No provider is marked verified in the registry.

### 2.3 Important limits / engineering findings

- There is no live provider discovery or GPU inventory polling in the inspected scheduler/router.
- There is no provider adapter implementation or provider API client in the inspected TOCE module.
- There is no worker agent, container runner, resource reservation, job queue, artifact transfer or dispatch path.
- No persistent offer/node/job database is implemented in the module; the registry is read from a JSON file at process startup.
- The scheduler only evaluates offer objects supplied by the caller. The AQUARELLE dashboard deliberately sends `offers: []` to its dry-run endpoint; therefore it is a policy-path demonstration, not a live candidate search.
- The router source shown does not add authentication/authorization of its own. Before any future node registration or dispatch endpoint is introduced, access control, request signing, replay protection, rate limits, schema validation and audit persistence must be designed and tested at the service boundary.
- Provider evidence URLs are reference links, not verification. A registry record must not be rendered as an active integration.
- TOCE README explicitly says the module shares the LOUIS Express process/container and is not a separate service/container.

### 2.4 Reuse decision

**ADAPT — reuse the deterministic scheduler and registry contracts as the seed of a future broker.** Preserve the current safety policy. Add contract tests, strict input schemas, authenticated node/offer registration, provenance, persistence and observable health before any external integration. Provider discovery and execution adapters must be separate modules. No dispatch should be enabled in the current milestone.

## 3. OLAMAQ v0.6 — Universal Architecture Intelligence Engine

### 3.1 Source evidence

Inspected on `feat/olamaq-architecture-intelligence-v0.6`:

- `olamaq-3d-preview-v0-6/src/intelligence-engine.mjs` — blob `2ba3e215802fe4385f1d3825bbdeb0d154d92b34`
- `olamaq-3d-preview-v0-6/tests/intelligence-engine.test.mjs` — blob `da9df1925b993ea312ee679a720e3852520d93f4`
- `olamaq-3d-preview-v0-6/package.json` — blob `e87b6c81896f607490de386c713d6b20a8918ba2`
- `olamaq-3d-preview-v0-6/server.mjs` — blob `27961ff2cc7d95526ac28f91b0055d55c352dcd2`
- `.github/workflows/olamaq-v06-tests.yml` — blob `04140c852a69dae17cf18838486488749929be25`
- PR #166 metadata and description.

### 3.2 Implemented behavior found in source

The pure module exports:

- `normalizeSnapshot`: validates node identifiers, rejects duplicate IDs, normalizes declared interfaces/dependencies and edges.
- `compareSnapshots`: reports added, removed and changed nodes/edges and computes SHA-256 hashes for normalized snapshots.
- `analyzeDependencies`: reports missing declared dependencies and dependency cycles.
- `analyzeCompatibility`: identifies repeated node IDs across supplied project snapshots and flags type/interface mismatches. Results are explicitly `UNVERIFIED` and heuristic.
- `suggestMissingComponents`: suggests common architectural types (identity, audit log, observability, backup, access control), explicitly marked heuristic and unverified.
- `createHistory`: creates append-only session events with UTC timestamps and snapshot hashes; storage is in-memory only.
- `exportReport`: serializes a report as JSON.

The test file contains 12 focused Node test cases covering snapshot diffs, duplicate IDs, missing dependencies, cycles, compatibility status, suggestions, session history and JSON export. The workflow runs `npm test` on Node 22.

The isolated server is a small static-file HTTP server. It accepts only GET/HEAD and serves the local workbench; it is not a remote execution server.

### 3.3 Limits

- Input is user-supplied architecture JSON. The engine does not scan deployed services or discover hidden dependencies.
- Compatibility is metadata-level and heuristic, not an API handshake or integration test.
- Suggestions are generic heuristics, not a learned model or autonomous architecture authority.
- History disappears on reload/process restart.
- No CPU/GPU/VRAM inventory, worker heartbeat, resource reservation, job scheduling, container execution or media-generation capability is present.
- The PR remains a draft/open isolated workstream; do not assume production integration.

### 3.4 Reuse decision

**REUSE / ADAPT — reuse the pure analysis module and its tests as OLAMAQ's architecture-intelligence submodule.** Keep compute-node inventory and execution management in a separate OLAMAQ capability layer. Add versioned manifests and durable storage only in a later, separately tested milestone.

## 4. PLANET ORCHESTRATOR / PLANET FORGE

### 4.1 Source evidence

Inspected on `feat/planet-orchestrator-lab`:

- `app/public/planet-orchestrator/index.html` — blob `0cbbd94580373ad7f1f1d01398e06f2830c3e373`
- `docs/planet-orchestrator/README.md` — blob `9132f39ce9f16df26eea342631b5523cd2c5cae1`
- PR #186 metadata and description.

The prototype uses Three.js 0.160.0 and OrbitControls from jsDelivr at runtime.

### 4.2 Implemented browser behavior found in source

- Procedural sphere/planet rendering with a seeded surface texture.
- Adjustable seed, ocean coverage, terrain relief and polar ice parameters.
- Layer visibility for crust, hydrosphere, atmosphere and cloud envelope.
- Assemble/disassemble (exploded layer) and iterate modes.
- Six bounded candidate variants, generated from local parameters.
- Orbit/zoom controls, rotation pause/resume and reset view.
- Planet DNA JSON import/export and viewport PNG capture.
- Local command shortcuts for oceanic, arid, icy, random, assemble, disassemble, rotate and reset.
- Manifest records coordinate frame `local_sphere`, normalized units, revision/variant count and explicit provenance/validation warnings.

The manifest states `browser_procedural_preview`, `scientific_validation:false`, `external_simulation:false`, and `NOT_SCIENTIFICALLY_VALIDATED`.

### 4.3 Limits

- It is a browser visual prototype. Its command channel is a local keyword parser, not a live JARVISER API.
- The current procedural surface is generated in browser JavaScript; it is not a verified geophysical or climate model.
- The prototype does not implement the broader blueprint's task graph, durable world registry, physics, hydrology/climate simulation, asset parser, scene interchange adapter, or server-side renderer.
- It does not provide video generation or final cinematic rendering.
- Runtime/browser tests and Render deployment were explicitly not performed in the PR description.
- The prototype loads Three.js from a public CDN; pinning and supply-chain policy should be reviewed before production.

### 4.4 Reuse decision

**ADAPT — reuse the Planet DNA manifest concepts, seeded procedural preview and layer/variant UX.** Extract a versioned scene schema and renderer adapter; keep preview rendering separate from scientific simulation and production rendering. Do not import the whole single-file prototype into AQUARELLE as a production engine.

## 5. SDT5D — spatial / temporal / multi-frame source

### 5.1 Repository evidence

Repository: `trampillera-mona/SDT5D`, default branch `main`, latest observed push 2026-12-06. The inspected Git tree contains a single file, `index.html` (371,796 bytes). GitHub repository metadata reports `license: null`. No README or LICENSE file was present in the inspected tree.

### 5.2 Reuse decision

**REFERENCE_ONLY / LICENSE_REVIEW_REQUIRED.** The source is large and likely deserves a dedicated component inventory and source review, but no code should be copied, vendored, bundled or redistributed until the owner establishes and records the intended license and checks embedded third-party libraries/assets. A repository being public does not itself grant a general right to reuse its code.

Next audit should inventory the HTML by module, external dependency, data schema, scene/camera controls, coordinate transforms, provenance, storage, network calls and embedded assets. Compare the actual interfaces with AQUARELLE's scene/asset manifest before designing an adapter.

## 6. Cross-component integration plan

The correct direction is not to merge these prototypes into one large script. Define a small number of stable contracts:

1. **Scene / World Manifest:** PLANET DNA and SDT5D spatial concepts map to a versioned, renderer-neutral scene graph. Coordinate frames, units, transforms, time basis, asset lineage and validation status are mandatory fields.
2. **Architecture / Capability Manifest:** OLAMAQ can inspect the declared architecture and report missing references or incompatible interfaces; it does not claim runtime health.
3. **Compute Node / Offer Manifest:** TOCE owns provider/offer eligibility, trust, opt-in, capacity freshness, region, capability, privacy, price and isolation evidence.
4. **Job / Task Contract:** JARVISER decomposes a creative request into typed tasks. Each task declares inputs, outputs, required capabilities, data classification, resource bounds and approval references.
5. **Execution Adapter:** a separately tested adapter executes one specific capability (e.g. ComfyUI image workflow, video model, TTS, Blender render or FFmpeg validation) on an explicitly eligible node.
6. **Evidence / Provenance Record:** every output links to input hashes, task, engine/adapter versions, provider/node, prompt/parameters, timestamps, license evidence and independent output validation.

### Proposed responsibility split

- **LOUIS:** creative intent, story/shot/scene design and final creative approval.
- **RIMA:** research, source/benchmark/license evaluation and evidence ranking.
- **JARVISER:** task planning, permissions, job orchestration, retries, event trace and approval gates.
- **OLAMAQ:** architecture intelligence plus future authenticated compute-node inventory/capability intelligence.
- **TOCE:** opted-in provider/node registry, offer verification, dry-run routing and future governed dispatch.
- **AQUARELLE:** production workspace, asset/scene registry, timeline and final delivery validation.

## 7. Priority order and exit criteria

### A0 — Preserve and classify
- Keep the existing feature branches isolated.
- Record immutable source SHAs and licenses.
- Label each component as `SOURCE_PRESENT`, `PROTOTYPE`, `DISCOVERY_LEAD` or `VERIFIED_IMPLEMENTATION`.

**Exit:** source and license inventory reviewed; no accidental branch merge.

### A1 — TOCE contract hardening (dry-run only)
- Add tests for every hard filter, malformed task/offer, stale heartbeat, zero price, incompatible data class, missing opt-in and provider status.
- Add strict schemas and bounded payload validation.
- Add a read-only broker status report and explicit evidence timestamps.
- Keep dispatch disabled and spend limit zero.

**Exit:** test suite proves no dispatch/payment path exists and all rejected offers explain why.

### A2 — OLAMAQ capability bridge
- Add JSON schema for engine/node/scene manifests.
- Feed TOCE registry and AQUARELLE engine manifests into OLAMAQ as snapshots.
- Show declared capability gaps as unverified findings.
- Do not equate metadata presence with a healthy runtime.

**Exit:** reproducible report identifies missing/changed capabilities from pinned manifests.

### A3 — Scene graph bridge
- Convert Planet DNA to the shared scene/world manifest without losing seed, layer, coordinate and provenance fields.
- Add import/export validation and fixtures.
- Audit SDT5D license and source modules before any code reuse.

**Exit:** a Planet Forge scene manifest imports into AQUARELLE's scene registry and can be previewed with a pinned renderer; SDT5D remains reference-only until approved.

### A4 — Real execution adapter
- Select one task and one executor only after model license, hardware, isolation, cost and data policy are verified.
- Keep public Spaces as experimental fallbacks, not the production foundation.
- Add output fetch, media inspection, checksums and validation.
- No paid execution until explicit approval.

**Exit:** one real non-sensitive job completes and the output independently validates; no simulated result is accepted.

## 8. Explicit non-actions

This audit did not:
- merge PR #166 or #186;
- merge PR #205;
- change the AQUARELLE production branch;
- trigger or modify Render deployments;
- connect a provider, GPU, node, API key or external account;
- enable dispatch, payment or provider probing;
- copy SDT5D code or assets;
- claim a working unlimited video/audio engine.

**Decision:** preserve the useful prototypes, reuse only the proven deterministic submodules, and integrate through explicit contracts. The immediate next code milestone should be TOCE dry-run contract tests and manifest alignment, not live compute dispatch.


## 9. Implementation and verification log

### A1.1 — TOCE dry-run contract tests (CI passed)

Changes added on this documentation / integration branch:

- `app/toce-broker/tests/scheduler.test.js` — 31 Node.js tests covering the hard-filter contract, valid and rejected offers, zero/unknown price handling, heartbeat freshness, deterministic ranking, empty-offer behavior, dry-run non-dispatch guarantees, registry policy, task constraints, malformed input, duplicate IDs and dry-run request-handler responses.
- `app/package.json` — `npm run test:toce` script.
- `.github/workflows/aquarelle-toce-contract-tests.yml` — isolated Node.js 22 workflow, triggered by relevant pull-request changes and pushes to this branch.
- Heartbeat acceptance test uses a 119-second-old heartbeat against a 120-second TTL to avoid a wall-clock boundary race.

**Verification:** GitHub Actions TOCE run `47851934299` completed successfully for commit `258d8ec5bb4f4bcf31cd358bc77b8be47ef59f5d`; Scene Studio integration run `47851934335` also completed successfully for the same commit. The isolated Node.js 22 suite passed. Earlier run `47851424847` exposed a stale Scene Studio assertion: the checker expected the Wan endpoint inside the Kokoro TTS router, although image/video generation is implemented in the separate Replicate generation router. The checker was corrected to verify the actual split (TTS voice allowlist, Replicate provider status, configured credentials, model validation, and explicit external-processing approval). The old failed runs remain in history; the corrected runs are green.

No Render deployment was triggered. No provider connections, credentials, paid execution, dispatch, or spend were enabled.

### A1.2 — Strict dry-run input validation (implemented; CI passed)

- Added `validateDryRunInput` to `app/toce-broker/scheduler.js` and called it from `POST /toce/api/dry-run`.
- The route now rejects malformed tasks and offer entries with HTTP 400 and structured field-level errors instead of silently replacing a malformed offers value with an empty list.
- Bounds: 250 offers per request, 32 task capabilities, 20 task regions and 64 capabilities per offer; bounded string lengths and numeric checks are enforced.
- Unknown price remains representable as `null` so the scheduler can report `price_known:false` and reject that candidate through the existing hard filter. Missing consent/isolation booleans are rejected as malformed input.
- Added nine malformed-input and validation tests; total TOCE suite is now 27 tests.
- Valid dry-run requests retain the same policy-only behavior. No provider is contacted, no job is dispatched, and no spend is authorized.

**Verification:** latest TOCE contract run `47852273070` — PASS on commit `7bd323fc8822c9e0f61a314cda5e2cb5d8101d25`. Scene Studio integration run `47851934335` — PASS on commit `258d8ec5bb4f4bcf31cd358bc77b8be47ef59f5d`; the additional handler extraction does not change its routes.

### A1.3 — Dry-run handler contract and duplicate IDs (implemented; CI passed)

- Extracted the route's validation/response logic into `app/toce-broker/dry-run-handler.js` so it can be tested without installing or starting the Express server.
- Express now delegates `POST /toce/api/dry-run` to this pure handler.
- Added tests for HTTP-style 400 status and structured errors on invalid tasks/offers, plus the valid response shape and immutable non-dispatch/non-spend flags.
- Duplicate offer IDs are rejected to prevent ambiguous ranking and lookup behavior.
- Offer data-class and verification-status fields must be uppercase labels; required identifiers cannot be empty.
- TOCE suite now contains 31 tests. Latest run `47852273070` — PASS.

**Boundary:** these are request-handler contract tests using a response recorder, not a live HTTP socket test. Express transport wiring is syntax-checked by the existing Scene Studio workflow. A true HTTP integration test remains optional before any live broker capability is added.

### Required next verification steps

1. Add deterministic clock injection for heartbeat tests if the scheduler later needs simulated-time replay.
2. Add versioned JSON Schemas for task, offer and node manifests, and contract tests against those fixtures.
3. Only after review and explicit approval should this branch be merged or deployed to the isolated AQUARELLE Render service.


### A1.1 verification snapshot — 2026-12-07

- TOCE dry-run contract tests: **PASS** — [GitHub Actions run 47851536186](https://github.com/trampillera-mona/trampillera/actions/runs/47851536186).
- Scene Studio integration checks: **PASS** — [GitHub Actions run 47851536135](https://github.com/trampillera-mona/trampillera/actions/runs/47851536135).
- Earlier stale-check failure: diagnosed and corrected; retained in Actions history as evidence of the issue and fix.
- Render: **NOT DEPLOYED**.
- Provider connections / dispatch / spend: **NOT ENABLED**.


### A1.2 verification snapshot — 2026-12-07

- TOCE strict input validation and 27-test suite: **PASS** — https://github.com/trampillera-mona/trampillera/actions/runs/47851934299
- Scene Studio syntax and integration checks: **PASS** — https://github.com/trampillera-mona/trampillera/actions/runs/47851934335
- Runtime change is limited to validating the existing dry-run request boundary and returning structured HTTP 400 errors for invalid input.
- No live provider calls, dispatch, payment, Render deployment or production branch merge occurred.


### A1.3 verification snapshot — 2026-12-07

- TOCE dry-run validation, handler and duplicate-ID tests (31 total): **PASS** — https://github.com/trampillera-mona/trampillera/actions/runs/47852273070
- Scene Studio integration check for the handler refactor: **PASS** — https://github.com/trampillera-mona/trampillera/actions/runs/47852291473
- No Render deployment, provider connection, dispatch, payment or production merge.



### A1.4 — Versioned TOCE manifest schemas (implemented; CI passed)

Added Draft 2020-12 JSON Schema contracts:

- `app/toce-broker/schemas/task.schema.v1.json` — bounded task identity, uppercase data classification, optional capability and region constraints.
- `app/toce-broker/schemas/offer.schema.v1.json` — provider offer identity, capabilities, explicit opt-in, isolation attestation, verification label and nullable price/heartbeat fields.
- `app/toce-broker/schemas/node.schema.v1.json` — separate node identity/capability declaration with accepted data classes, opt-in, isolation, verification and provenance metadata.
- `app/toce-broker/tests/schemas.test.js` — schema fixtures, positive/negative contract cases and alignment checks against the existing runtime task/offer validator.
- `app/package.json` — `test:toce` now runs both scheduler/handler and schema contract suites.

**Compatibility notes:** unknown `price_per_unit` and `last_heartbeat_ms` remain representable as JSON `null`; this preserves the existing scheduler behavior in which unknown price fails the `price_known` hard filter. Schemas permit additional properties to avoid rejecting fields that the current runtime validator intentionally ignores.

**Verification:** GitHub Actions run `47854301474` — **PASS** on commit `fe8fad7da32b8f03a15380fccbb731f915d83957`. The workflow runs the scheduler/handler suite together with the new schema contract suite. The small test helper checks the JSON Schema keywords used by these contracts; it is not a general-purpose Draft 2020-12 validator. Node manifest is a versioned declaration contract only and is not yet wired to node registration or live inventory. No dispatch, provider probing, spend, Render deployment or production merge.


### A1.4 verification snapshot — 2026-12-07

- TOCE scheduler / handler + versioned schema contract workflow: **PASS** — https://github.com/trampillera-mona/trampillera/actions/runs/47854301474
- Schema fixtures cover valid task/offer/node declarations, missing opt-in/isolation, malformed labels, bounded capability lists, negative price and nullable unknown price/heartbeat.
- CI run was triggered by the package-script commit and includes the preceding schema/test files on the same branch head.
- Render: **NOT DEPLOYED**. Provider discovery/connection: **NOT ENABLED**. Dispatch/payment: **DISABLED**. Production branch: **UNCHANGED**.


## 10. A2 — Read-only TOCE / OLAMAQ capability bridge

Added `app/toce-broker/olamaq-capability-bridge.js` as a pure adapter from TOCE v1 node and offer declarations to the OLAMAQ v0.6 snapshot shape:

- Emits provider, compute-node, compute-offer and TOCE execution-policy nodes.
- Maps declared capabilities to OLAMAQ-style interfaces and declared relationships to dependencies/edges.
- Deduplicates provider declarations and rejects duplicate node/offer identifiers.
- Carries data classification, region, opt-in, isolation declaration, verification label and nullable heartbeat/price metadata.
- Marks compute declarations `DECLARED_NOT_PROBED`, runtime status `UNKNOWN`, and analysis status `UNVERIFIED`.
- Refuses any policy that enables dispatch, paid execution or nonzero spend.
- Emits explicit metadata showing no runtime probes, provider calls, dispatch or spend authorization occurred.

Added `app/toce-broker/tests/olamaq-capability-bridge.test.js` and included it in `npm run test:toce`. The focused command `npm run test:toce:bridge` is also available.

**Verification:** GitHub Actions TOCE contract run `47854953442` — **PASS**; Scene Studio integration run `47854953318` — **PASS** on commit `6798003178ef7943203797132472af41689777ac`. The TOCE workflow runs scheduler/handler, schema and bridge tests together (45 test cases total).

**Integration boundary:** the adapter targets OLAMAQ v0.6's normalized snapshot shape but does not import the isolated OLAMAQ feature branch or execute OLAMAQ analysis inside AQUARELLE yet. The next step is to validate the generated snapshot against OLAMAQ's normalizer and analysis functions in an isolated test harness, without merging the separate OLAMAQ branch. No live node registration, provider probe, execution, Render deployment or production merge.


### A2.1 — OLAMAQ v0.6 normalizer compatibility (CI passed)

- Added a test-only, pinned reference copy of `olamaq-3d-preview-v0-6/src/intelligence-engine.mjs` from the isolated OLAMAQ v0.6 branch. It is not imported by production runtime.
- Added compatibility tests that pass TOCE bridge output through the actual v0.6 `normalizeSnapshot`, `analyzeDependencies` and `compareSnapshots` functions.
- Confirmed the generated graph normalizes, all declared dependencies resolve, no dependency cycles are introduced, repeated normalization produces stable hashes, and compute metadata remains explicitly `UNVERIFIED` / `UNKNOWN`.
- The pinned source oracle must be refreshed only after reviewing changes to the upstream OLAMAQ source.

**Verification:** TOCE + schema + bridge + OLAMAQ normalizer compatibility workflow `47855276760` — **PASS**; Scene Studio integration workflow `47855276748` — **PASS**, both on commit `0cd06b13a4440fdb6c1341e94707e8e84a33b0c2`. Combined TOCE suite: 49 test cases.

**Boundary:** This proves compatibility with the pinned OLAMAQ v0.6 source snapshot, not that the isolated OLAMAQ branch is deployed or live-integrated. No provider calls, probes, dispatch, spend, Render deployment or production merge.


## 11. A1.5 — Live HTTP socket contract (CI passed)

Added `app/toce-broker/tests/http-socket.test.js` using Node's built-in HTTP server and a real TCP socket to exercise the production `handleDryRunRequest` handler:

- malformed task returns structured HTTP 400 with field-level validation details;
- valid task/offer returns HTTP 200 and a DRY_RUN response with dispatch and spend flags false;
- empty offers return no selected candidate and no fabricated capacity.

The tests use an ephemeral loopback port and no third-party HTTP test dependency. They do **not** start the production Express router; the production Express route remains unchanged and is still covered by syntax/integration checks. This distinction is intentional and recorded.

**Verification:** TOCE contract workflow `47855508593` — **PASS**; Scene Studio integration workflow `47855508569` — **PASS**, both on commit `8117b496322ba98499fd22f4fc61b6ce79086ddb`. Combined TOCE suite: 52 test cases.

**A1/A2 status:** dry-run validation, versioned manifest contracts, read-only OLAMAQ capability bridge, pinned OLAMAQ v0.6 normalizer compatibility and handler socket contract all have passing CI evidence. This remains a review branch: no Render deployment, provider connection, live execution, payment, production merge or production branch change.

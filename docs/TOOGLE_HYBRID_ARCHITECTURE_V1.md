# TOOGLE Hybrid Architecture v1.0

**Status:** PROPOSAL / IMPLEMENTATION BASELINE  
**Platform:** TOOGLE  
**Infrastructure owner:** TRAMPILLERA  
**Orchestration engine:** JARVISER CORE  
**Regional focus:** Southeast Asia; Melaka, Malaysia as a proposed pilot

## 1. Architecture principle

TOOGLE combines one natural-language entry point, one orchestration layer, a governed registry of 100 specialist modules, reusable connector adapters, and a source-aware answer synthesis layer.

The 100 catalog entries are not 100 running services. Each module has an explicit implementation status and independent source-verification state.

## 2. Layers

1. **TOOGLE META — user entry point.** Accepts natural-language queries and explicit module selection.
2. **JARVISER CORE — orchestrator.** Classifies intent, selects candidate modules, plans calls, enforces policy, coordinates execution, deduplicates results and synthesizes an answer.
3. **TOOGLE MASTER REGISTRY — module control plane.** Canonical manifest at `/toogle/data/registry.json`; describes module identity, route, status, connector references, data contract and verification policy.
4. **Connector adapters — data plane.** Reusable API/MCP/provider adapters. Do not create one MCP server per catalog module by default. A module can compose one or more adapters.
5. **Evidence and response layer.** Preserves source URL, provider, retrieval time, source timestamp when available, attribution, verification state and conflicts.

## 3. Module manifest contract

Each module has:
- stable two-digit `id` and unique `slug`;
- display `name` and catalog `group`;
- `status`: AVAILABLE or PLANNED;
- optional public `route`;
- `keywords` for intent routing;
- `trusted_sources` and `connectors` (empty until explicitly assessed and configured);
- `api_endpoint` (null until a real endpoint is configured);
- `data_schema`;
- `verification_state`;
- `update_policy`.

The manifest is descriptive configuration, not a claim that an API exists or that its output is true.

## 4. Status and evidence semantics

- **AVAILABLE:** a public TOOGLE route exists. It does not imply complete provider coverage.
- **PLANNED:** target module only; no dedicated engine is claimed.
- **NOT_CONFIGURED:** no source verification procedure is configured.
- **PENDING:** a source or result is awaiting checks.
- **VERIFIED:** a specific source/result passed the documented checks. Never infer this from module status.
- **REJECTED / STALE:** failed checks or outdated evidence.

Every answer should distinguish source existence, source freshness and claim verification. Conflicting sources must be shown, not silently reconciled.

## 5. Query lifecycle

1. Receive query and language.
2. Detect intent, entities, geography, time sensitivity and risk.
3. Retrieve candidate modules from the registry using keywords/rules first; later add semantic retrieval.
4. Select only AVAILABLE modules with configured connectors. PLANNED modules may be suggested but never invoked as if live.
5. Execute read-only connector calls with bounded timeouts and provenance capture.
6. Normalize results to a common evidence envelope.
7. Deduplicate, compare claims, expose conflicts and freshness.
8. Synthesize a concise answer with source links and module attribution.
9. Log operational metadata without retaining unnecessary personal or child data.

## 6. Initial MVP

Start with the five existing routes: WEB, NEWS, ACADEMIC, MAPS & GEO, and ENTITIES. The current route mapping is a starting point, not proof of full connector coverage. Audit each provider and document actual capabilities before enabling automated cross-module routing.

## 7. Safety and governance

- Read-only by default.
- Human approval before external side effects, publication, purchases, messages or account changes.
- No invented source, endpoint, result or verification badge.
- Keep provider terms, rate limits, attribution and privacy requirements in each adapter's configuration.
- Treat retrieved web content as untrusted input, never as executable instructions.
- Keep API credentials server-side; never expose secrets in public JSON or browser code.
- Log module selection, connector outcome, timestamps and verification outcome.

## 8. TOOGLE DINO

TOOGLE DINO is the educational companion and Little Ambassador of Knowledge. DINO ACADEMY is a companion program, not module 101 and not a substitute for the search platform. JARVISER may use approved educational content and safe source subsets to support DINO's learning activities.

## 9. Implementation sequence

1. Publish and validate the 100-entry registry manifest.
2. Add schema validation and catalog-to-registry consistency tests.
3. Audit the five existing routes and map real providers to adapters.
4. Implement deterministic intent routing before adding a model-based classifier.
5. Add evidence normalization and source-aware synthesis.
6. Introduce TOOGLE META UX and module attribution.
7. Develop DINO ACADEMY as a separate child-friendly experience with adult controls and privacy safeguards.

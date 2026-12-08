# AQUARELLE STUDIO — LOUIS
## Product Passport and Release Definition

**Product name:** AQUARELLE STUDIO — LOUIS  
**Signature:** THE SUN KING OF CINEMA  
**Product family:** TRAMPILLERA MEDIA  
**Document status:** Architecture and release-definition baseline  
**Source branch:** `feat/aquarelle-cloudflare-workers-ai-adapter`  
**Release status:** NOT RELEASED — this document does not certify runtime readiness.

---

## 1. Product definition

AQUARELLE STUDIO — LOUIS is a creative production environment for developing audiovisual works from an initial concept through pre-production, generation, editing, review, and delivery.

LOUIS is the creative direction and production-assistance layer. It supports the human creator; it does not silently replace the author's, director's, editor's, or producer's decisions.

The product is intended to support:
- film and video projects;
- scenes, storyboards, shot plans, and production assets;
- characters and continuity metadata;
- image, audio, video, and animation workflows where connected providers support them;
- timeline-based assembly and editorial review;
- project workspaces, media assets, provenance, and export preparation.

Actual capabilities depend on implemented modules, configured providers, credentials, compute availability, and successful end-to-end tests. A UI control or adapter is not proof that a generation or rendering workflow is operational.

## 2. Product architecture

### AQUARELLE STUDIO
The user-facing production environment: project workspace, generation tools, media vault, scene and character workflows, production desk, and editing surfaces.

### LOUIS
Creative assistant and production director layer. It helps interpret briefs, structure projects, propose scenes and shots, preserve creative continuity, and coordinate approved production steps. Human approval remains authoritative for consequential creative and publishing decisions.

### JARVISER
Orchestration and governance layer. It routes eligible tasks to configured providers and services, applies permissions and policy, records execution outcomes, and distinguishes verified results from estimates, simulations, and unavailable capabilities.

### TRAMPILLERA MEDIA
The parent media ecosystem: shared infrastructure, identity and access boundaries, distribution surfaces, and product-level integration.

### Provider and compute adapters
Adapters may connect external or local model providers. Provider availability, pricing, licensing, data handling, regional availability, and output rights must be checked independently before production use.

## 3. Operating principles

1. **NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.**
2. An unverified capability must be labelled unverified, unavailable, or experimental—not presented as complete.
3. Human approval is required before external publication, paid resource consumption, destructive actions, or disclosure of private project material.
4. Preserve source assets and project provenance; make transformations traceable.
5. Use least-privilege credentials and scoped provider permissions.
6. Do not expose API keys, tokens, private media, or personal data in client-side code, logs, or public documentation.
7. Respect provider terms, creator rights, licenses, and applicable distribution restrictions.
8. Keep infrastructure changes isolated; do not alter unrelated TRAMPILLERA services or production resources as part of this documentation release.

## 4. Known source inventory

The source branch contains AQUARELLE-related implementation areas, including:

- `app/public/aquarelle/` — browser-facing studio modules and interface;
- `app/aquarelle/repository.js` — repository/persistence layer;
- `app/jarviser-architect-service/` — AQUARELLE/JARVISER routing modules;
- `app/tests/` — AQUARELLE-related tests;
- `docs/aquarelle/`, `docs/platform/aquarelle/`, and `docs/products/aquarelle/` — product and technical documentation.

The branch also contains provider-adapter and registry/schema material. This inventory identifies source locations only; it does not certify that every module is wired together or passes production tests.

## 5. Capability verification matrix

Every capability must be assigned one of these states:

- **VERIFIED** — demonstrated by a repeatable test or successful end-to-end execution, with evidence recorded.
- **IMPLEMENTED / NOT VERIFIED** — code exists, but runtime behaviour has not been demonstrated.
- **EXPERIMENTAL** — partial, unstable, or provider-dependent.
- **PLANNED** — defined but not implemented.
- **UNAVAILABLE** — dependency, credential, service, or infrastructure is absent.

Initial release documentation deliberately does not mark generation, rendering, storage, or provider integrations as VERIFIED without current test evidence.

| Capability area | Evidence required before marking VERIFIED |
|---|---|
| Studio UI | Browser smoke test on the target deployment |
| Project/workspace persistence | Create, reload, update, and recover a project |
| Media vault | Upload, metadata persistence, preview, deletion, and size-limit tests |
| Scene/character workflows | Create, save, reload, and continuity test |
| Provider routing | Real provider call, response validation, error handling, and usage record |
| Image/audio/video generation | Successful real provider output with provenance and rights metadata |
| Timeline/editor | Load assets, edit sequence, save/reopen, and export test |
| Rendering/export | Actual rendered artifact, integrity check, and playback validation |
| JARVISER governance | Permission checks, approval gates, audit trail, and failure-path tests |
| Cloudflare adapter | Live authenticated request, response handling, limits, and cost visibility |

## 6. Release gates

A release candidate may be called deployable only after:

1. dependency and configuration audit;
2. secrets and environment-variable audit;
3. automated test suite with recorded results;
4. browser smoke test on the intended Render service;
5. real-provider tests for every capability advertised as operational;
6. persistence and recovery tests;
7. security and permission review;
8. cost and quota controls for paid providers;
9. rollback checkpoint and deployment record;
10. public product copy aligned with verified capabilities.

A deployment that only serves the interface is a UI preview, not proof of a functioning production studio.

## 7. Data and security boundaries

- Keep provider secrets server-side.
- Do not upload private media to an external provider without an explicit user-approved workflow.
- Record provider, model, request time, output identifier, and relevant license/provenance metadata where available.
- Make retention and deletion behaviour explicit.
- Treat generated outputs as unverified until validated for integrity, safety, rights, and intended use.
- Avoid claiming ownership or legal clearance solely because an output was generated.

## 8. Integration contract

AQUARELLE requests orchestration through JARVISER using explicit task intent, required capability, project scope, permission context, and resource constraints.

JARVISER should return a structured outcome that distinguishes:
- completed and verified;
- completed but not independently verified;
- pending human approval;
- provider unavailable;
- rejected by policy;
- failed, with a useful diagnostic.

No adapter may report success merely because a request was queued or a mock response was returned.

## 9. Packaging and archive policy

The Git branch archive is a snapshot of the entire repository at this branch, not a standalone AQUARELLE-only package. Feature branches remain separate unless explicitly integrated and tested.

For a release package, include:
- product passport and architecture documentation;
- source inventory and dependency manifest;
- environment-variable template without secrets;
- test instructions and test evidence;
- deployment instructions for the approved hosting target;
- known limitations and rollback instructions.

Do not describe a repository ZIP as a tested installer or a deployable binary.

## 10. Change control

This documentation baseline is isolated on `feat/aquarelle-studio-louis-release-docs`. Existing feature branches and the default branch are not modified by this change. Integration into another branch requires review of the diff and explicit approval.

---

**Product identity:** AQUARELLE STUDIO — LOUIS  
**Signature:** THE SUN KING OF CINEMA  
**Parent:** TRAMPILLERA MEDIA  
**Principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

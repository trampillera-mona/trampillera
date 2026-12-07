# AQUARELLE — Federated Media & Compute Architecture v1.0

**Status:** Proposed architecture and implementation contract; documentation-only milestone  
**Date:** 2026-12-07  
**Repository:** `trampillera-mona/trampillera`  
**Target integration branch:** `feat/aquarelle-louis-atelje-integration`  
**Working branch:** `docs/aquarelle-federated-media-compute-architecture-v1`  
**Deployment:** None. This document does not change the Render service.  
**Cost policy:** $0 default; no paid execution, provider subscription, GPU rental, secret, or infrastructure change without explicit approval.

---

## 1. Executive decision

AQUARELLE must not depend on one hosted video-generation Space, one model vendor, or one anonymous quota. It should become a provider-independent media production environment in which JARVISER routes work to interchangeable execution adapters, OLAMAQ describes and manages compute capacity, RIMA researches and ranks candidate engines, and LOUIS defines creative intent and approves results.

The system must support multiple kinds of work, not only image-to-video:

- text-to-image, image editing, image-to-video, text-to-video;
- speech synthesis, dialogue, sound effects, transcription and audio analysis;
- lip-sync, facial performance, character animation and motion transfer;
- 2D compositing, 2.5D parallax and motion graphics;
- 3D asset creation, procedural worlds, scene assembly, simulation and rendering;
- media inspection, transcoding, synchronization, editing, mastering and packaging.

A model is one possible executor, not the architecture. A production job may combine deterministic tools, generative models, 3D engines and human review in one graph.

**No provider offers genuinely unlimited, unrestricted, guaranteed video and audio generation at zero cost.** Public demos and community Spaces have quotas, queue limits, changing availability and licenses. Commercial GPU services charge for compute. Volunteer capacity is intermittent and cannot be treated as guaranteed production capacity. The design therefore aims for provider resilience, replaceability, local/federated capacity and low marginal cost, not a false promise of infinite free generation.

## 2. Evidence and status vocabulary

| Label | Meaning |
|---|---|
| `VERIFIED_IMPLEMENTATION` | Source and a repeatable test demonstrate the stated behavior. |
| `SOURCE_PRESENT` | Relevant code or specification exists; runtime behavior is not yet proven. |
| `PROTOTYPE` | A limited prototype exists; do not represent it as production capability. |
| `DISCOVERY_LEAD` | A provider or project is a candidate for investigation, not a connected resource. |
| `REQUIRES_VALIDATION` | Source, license, API, compatibility, security or runtime test is outstanding. |
| `NOT_IMPLEMENTED` | No implementation was established in the inspected scope. |
| `UNKNOWN` | Evidence is unavailable or inconclusive. |

Execution states are separate from component lifecycle:

`RECEIVED → VALIDATING → PLANNED → QUEUED → DISPATCHED → RUNNING → FINALIZING → VERIFYING → SUCCEEDED`

Alternate states: `REJECTED`, `FAILED`, `CANCELLED`, `RETRY_WAIT`, `BLOCKED_APPROVAL`, `UNKNOWN`.

A job is not successful because a provider returned HTTP 200, a queue accepted it, a UI animation completed, or a file URL exists. The output must be fetched, inspected and validated independently.

## 3. Recovered project assets and reuse boundaries

The following are known repository/history leads from TRAMPILLERA work. Presence does not automatically grant production readiness or permission to copy code across projects.

| Asset / workstream | Evidence currently known | Intended AQUARELLE role | Boundary |
|---|---|---|---|
| AQUARELLE Scene Generation Studio | `app/public/aquarelle/scene-generation-studio.js`; `docs/platform/aquarelle/SCENE-GENERATION-STUDIO.md` | First image-to-video and dialogue workflow | Wan 2.2 and Kokoro public Space adapters are quota/availability constrained; output paths and end-to-end results require repeatable verification. |
| AQUARELLE Media Pipeline | `docs/products/aquarelle/MEDIA_PIPELINE.md` | FFmpeg/FFprobe inspection, conversion, validation and packaging requirements | Specification is not proof that FFmpeg workers or final rendering are deployed. |
| TRAMPILLERA media inventory | `docs/architecture/TRAMPILLERA_MEDIA_MODULE_INVENTORY_v1.0.md` | Source-based capability baseline | Historical snapshot; re-audit current source before implementation decisions. |
| Unified platform architecture | `docs/architecture/TRAMPILLERA_MEDIA_UNIFIED_PLATFORM_ARCHITECTURE_SPEC_v1.0.md` | Shared module/provider/job/evidence contracts | Modular monolith first; avoid premature microservices and infrastructure spend. |
| TOCE / Global Compute Exchange | Branch `feat/aquarelle-global-compute-exchange`; provider-discovery work and compute dashboard previously inspected | Candidate external compute catalogue and future broker boundary | Provider entries are discovery leads. Dispatch and paid execution are not enabled or verified. Server broker completeness must be audited before reuse. |
| OLAMAQ 3D preview | Branch `experiment/olamaq-3d-preview`; Three.js visual prototype | Compute/memory/energy/security topology visualization | Visual simulation only; not a real GPU scheduler, cluster, quantum computer or distributed executor. |
| OLAMAQ architecture intelligence | PR #166, Universal Architecture Intelligence Engine | Dependency, architecture and capability analysis | Reports are analysis, not proof that external resources are connected. |
| PLANET ORCHESTRATOR / PLANET FORGE | PR #186 and related branches `feat/planet-orchestrator-blueprint`, `feat/planet-orchestrator-forge`, `feat/planet-orchestrator-lab` | Procedural planet/world authoring concepts and scene data | Prototype/PR scope; verify branch content, tests, license and current merge state before reuse. |
| SDT5D | Separate repository `trampillera-mona/SDT5D`; spatial scene and engineering work | Coordinate-aware scene graph, assets, camera/spatial interfaces and digital-twin concepts | Independent repository; audit its license, dependencies, provenance and exact capabilities before copying or linking code. |
| WORLDS & PLAY / Mars HC-04 | `app/public/worlds-play/` and associated dossier/specification leads in OLAMAQ experiment history | Layered world data: terrain, infrastructure, resources, operations, environment and scenario/time | Verify current paths and data schema on the source branch; do not assume production persistence. |
| JARVISER Reactor / model registry | Existing JARVISER work and prior registry discussions | Model/provider catalogue and task orchestration boundary | A catalogue entry is not an installed model, working credential, healthy endpoint or available GPU. |
| RIMA Serendipity | Defined as research, analysis and strategy role | Provider/model discovery, benchmark comparison, license and risk research | A role in the architecture, not a claim that a standalone production API is deployed. |
| LOUIS | AQUARELLE creative-director role | Brief interpretation, story/shot design, continuity and creative approval | Does not autonomously approve external data processing, paid usage or publication. |

### 3.1 Reuse rule

For every candidate component, record: source repository and immutable commit, license, dependencies, runtime, resource requirements, API/data contract, security boundary, tests, current owner, and an explicit reuse decision (`REUSE`, `ADAPT`, `REFERENCE_ONLY`, `REJECT`, `UNKNOWN`). No code is copied from SDT5D or other independent repositories until license and dependency obligations are checked.

## 4. Target logical architecture

### 4.1 Control plane

**LOUIS — Creative direction**
- Converts a brief into story, scene, shot, character, camera, sound and delivery requirements.
- Defines quality criteria and continuity constraints.
- Reviews creative outputs and makes final creative approval decisions.

**RIMA — Research and intelligence**
- Discovers candidate models, engines, providers and open-source projects.
- Compares task suitability, license, hardware needs, benchmarks, queue behavior and operational risks.
- Produces evidence-backed recommendations; cannot mark an untested provider as verified.

**JARVISER CORE — Orchestration and governance**
- Accepts a production graph and decomposes it into typed tasks.
- Resolves dependencies, checks permissions and approvals, selects eligible executors, schedules work, tracks retries and records provenance.
- Exposes stable APIs to the studio; provider-specific APIs stay inside adapters.
- Does not fabricate completion or silently substitute a different model/provider.

**OLAMAQ — Compute and execution intelligence**
- Inventories local and remote compute nodes and their declared capabilities.
- Collects CPU/GPU/VRAM/RAM/storage/accelerator/runtime availability and health where a trusted agent can report them.
- Matches task requirements to node capability and policy.
- Reports capacity and execution evidence; never treats a visual node simulation as a real resource.

**TOCE — Federated compute exchange**
- Discovers and registers external compute providers and independently operated worker nodes.
- Maintains eligibility, region, trust, license, cost, quota, availability and data-handling policies.
- Initially operates in `OBSERVE_AND_DRY_RUN`; dispatch remains disabled until a separate approval and security milestone.

### 4.2 Execution plane

Adapters expose a common task contract while preserving engine-specific capabilities:

1. **Generative image:** text-to-image, image-to-image, inpainting, outpainting, upscaling.
2. **Generative video:** image-to-video, text-to-video, video-to-video, extension/interpolation where supported.
3. **Audio:** TTS, speech recognition, dialogue alignment, sound design and audio analysis.
4. **Character performance:** lip-sync, facial animation, pose/motion transfer and character animation.
5. **3D authoring:** procedural geometry, materials, scene graph, rigging, animation, simulation and asset conversion.
6. **Rendering:** Blender/headless rendering, Three.js/WebGL/WebGPU preview, compositing and frame export.
7. **Media processing:** FFmpeg/FFprobe, extraction, transcoding, audio mixing, subtitles, muxing and validation.

Adapters may be hosted, self-hosted, local, community-operated or commercial. Their source type and trust class must remain visible.

### 4.3 Data and evidence plane

- **Project/Scene Registry:** projects, sequences, scenes, shots, characters, locations, assets and revisions.
- **Asset Registry:** source/generated files, checksums, media metadata, ownership and storage location.
- **Workflow/Job Registry:** immutable job IDs, task graph, attempts, queue transitions, selected adapter and execution evidence.
- **Provider/Node Registry:** provider identity, endpoint, adapter version, capability claims, policy and health history.
- **Provenance Ledger:** model/version, prompt/parameters, source asset IDs, seed when available, provider job ID, timestamps, license and transformation chain.
- **Approval Ledger:** explicit approval for external processing, paid execution, sensitive assets, publication and irreversible actions.
- **Usage/Cost Ledger:** estimated and actual usage/cost where exposed; unknown values remain unknown.
- **Storage Adapter:** local browser vault for drafts; durable object storage only after an approved, costed design.

Browser IndexedDB/localStorage remains a convenience for local drafts, not the authoritative shared project/job/asset database.

## 5. Common contracts

### 5.1 Engine manifest

Each adapter publishes a versioned manifest:

```json
{
  "engine_id": "provider.model.task",
  "adapter_version": "1.0.0",
  "engine_version": "provider-reported-version-or-unknown",
  "engine_type": "VIDEO_GENERATION",
  "capabilities": ["IMAGE_TO_VIDEO"],
  "input_schema": {},
  "output_schema": {},
  "constraints": {
    "max_duration_seconds": null,
    "max_resolution": null,
    "max_input_bytes": null,
    "supported_formats": []
  },
  "execution_modes": ["REMOTE_API"],
  "license_status": "REQUIRES_VALIDATION",
  "data_policy": "EXTERNAL_PROCESSING",
  "health_status": "UNKNOWN",
  "evidence": []
}
```

Do not use a single generic `supports_video=true` flag. Capabilities must be task-specific, versioned and evidence-backed.

### 5.2 Compute node manifest

```json
{
  "node_id": "stable-node-id",
  "operator_id": "trusted-operator-id",
  "trust_class": "UNVERIFIED",
  "execution_agent_version": "unknown",
  "region": "unknown",
  "hardware": {
    "cpu": "unknown",
    "gpu": [],
    "vram_bytes": null,
    "ram_bytes": null,
    "storage_bytes_available": null
  },
  "runtimes": [],
  "available_capabilities": [],
  "availability": "UNKNOWN",
  "cost_policy": "NO_PAID_EXECUTION",
  "data_residency": "UNKNOWN",
  "last_attested_at": null
}
```

Node claims are not accepted as attestation by themselves. A node must pass identity, health, capability, isolation and policy checks before receiving work.

### 5.3 Job contract

A job contains:
- `job_id`, `project_id`, `workflow_id`, `task_id`, `parent_task_id`;
- typed task and input asset IDs/checksums;
- prompt/instructions and normalized parameters;
- required capabilities and resource constraints;
- data classification and allowed processing regions;
- approval references;
- selected engine/adapter/node and selection rationale;
- provider job ID and attempt number;
- timestamps, progress events, logs and error classification;
- output asset IDs, checksums and independent validation report;
- estimated/actual cost and usage, or explicit `UNKNOWN`.

Never persist API keys in job payloads, browser storage, logs or generated manifests.

### 5.4 Example production graph

A one-minute scene is not one request to one video model. It is a graph:

1. LOUIS approves script, shot list, characters and visual bible.
2. RIMA researches needed assets and selects candidate engines based on evidence.
3. JARVISER creates scene/shot tasks with continuity and duration targets.
4. Image/3D adapters create keyframes, environments, props and characters.
5. Video/animation adapters generate shot motion or render animation from 3D scenes.
6. Audio adapters generate narration/dialogue and permitted sound layers.
7. Alignment tasks synchronize dialogue, scene timing and character performance.
8. FFmpeg/Blender/compositing tasks assemble and render the timeline.
9. Validation checks codecs, duration, dimensions, frame rate, audio streams, decode integrity and provenance.
10. LOUIS reviews the assembled cut; only explicit approval allows publication/export actions.

A failed shot may be retried or routed to another eligible adapter without losing successful assets. The workflow preserves continuity metadata and records every substitution.

## 6. Provider and compute strategy

### 6.1 Provider classes

| Class | Examples / candidates | Suitable use | Reliability assumptions |
|---|---|---|---|
| Public demo / community Space | Hugging Face Spaces and similar hosted demos | Experiments and low-risk evaluation | Quotas, cold starts, queue limits and endpoint changes; never the only production route. |
| Open-source self-hosted engine | ComfyUI workflows, Wan-family, LTX-family and other compatible projects after audit | Reproducible pipelines on owned/authorized GPU capacity | Requires compatible hardware, setup, model weights, license review and maintenance. |
| Hosted GPU infrastructure | RunPod, Vast.ai, Salad and similar candidates | On-demand execution where economics and terms are acceptable | Paid or marketplace capacity; no execution until explicit cost approval. |
| Decentralized compute marketplace | Akash and similar candidates | Research and optional workloads | Verify provider identity, hardware, data handling, availability and price. |
| Volunteer/distributed compute | BOINC-style networks and community nodes | Suitable partitionable research workloads | Not assumed to support private media, low-latency video generation or guaranteed service levels. |
| Owned/partner edge nodes | User-owned PC, studio workstation or trusted partner hardware | Private processing, preview, queue overflow when available | Capacity is opportunistic; low-spec devices must not receive heavy diffusion/rendering tasks. |
| HPC / institutional resources | EuroHPC and research facilities | Eligible research workloads subject to programme rules | Not a general-purpose free commercial rendering pool; eligibility and permitted use must be checked. |

### 6.2 Current provider leads, not integrations

TOCE discovery work has named Salad, Akash, Vast.ai, RunPod, EuroHPC and BOINC as leads. Their presence in a registry or interface does not mean an account exists, credentials are configured, a node is healthy, an API is connected, or work has been dispatched.

For each candidate, RIMA must collect current official documentation for:
- API and authentication model;
- pricing, billing units, minimum charges and cancellation;
- GPU models, VRAM, region and availability;
- container/runtime restrictions;
- data retention, privacy, residency and security;
- commercial-use terms and model license compatibility;
- quotas, rate limits and service-level commitments;
- shutdown/eviction and artifact persistence behavior.

Do not publish hard-coded prices or availability without a dated source and retrieval timestamp.

### 6.3 Cost and “unlimited” policy

- Default spend cap: `0`.
- Paid execution: disabled.
- No automatic account creation, top-up, rental, subscription or paid API call.
- Every paid route must show estimated cost, uncertainty, maximum spend and explicit human approval.
- A provider's free tier is a provider policy, not a TRAMPILLERA guarantee.
- No adapter may advertise “unlimited” unless a contractual, technically verified quota and capacity guarantee exists.
- The UI must show quota/rate-limit failures as provider constraints and offer eligible alternatives without claiming retrying will bypass the limit.

### 6.4 Practical low-cost operating modes

1. **Local preview mode:** lightweight previews, low-resolution assets, storyboard and timeline work; no assumption that the user's low-memory PC can run diffusion or heavy 3D rendering.
2. **Community trial mode:** public endpoints for non-sensitive tests, respecting quotas and terms.
3. **Trusted node mode:** optional opt-in worker on a capable machine owned/controlled by the user or trusted partner.
4. **Federated paid mode:** disabled by default; enabled only per provider after cost/security approval.
5. **Hybrid mode:** keep planning, editing metadata, orchestration and validation local/low-cost; send selected heavy tasks only to an approved capable executor.

## 7. 2D, 2.5D, 3D and higher-order scene production

AQUARELLE must not confuse a 3D-looking image with a structured 3D scene. Every asset and output declares its dimensional/structural class.

| Class | Data/output | Engines and responsibilities |
|---|---|---|
| 2D | Raster/vector image, texture, matte, frame | Image models, vector tools, image processing |
| 2.5D | Layered planes, depth maps, camera parallax, projections | Depth estimation, compositing, camera projection |
| 3D | Meshes, materials, skeletons, cameras, lights, scene graph, animation | Blender, procedural geometry, Three.js/WebGPU viewers, physics engines |
| 4D/time-based | 3D scene plus time, animation, simulation state and events | Timeline, animation, physics/simulation and versioned state |
| Spatial/multiverse data | Multiple coordinate frames, linked worlds, branches, provenance and causal/event relationships | SDT5D concepts, World Registry, scene graph and temporal/spatial services |

The term “higher-dimensional” must be used precisely. A 4D timeline or multiverse graph is not proof of a physically simulated extra spatial dimension. Store coordinate-frame definitions, units, transforms, time basis and provenance explicitly.

### 7.1 World/scene asset hierarchy

`Project → Sequence → Scene → Shot → World/Set → Collection → Asset → Component`

A scene manifest includes:
- stable IDs and parent-child relationships;
- coordinate frame, units and transform;
- mesh/material/texture/skeleton references;
- camera, lens, focal length, sensor and movement;
- lighting and environment;
- physics/collision settings when implemented;
- animation tracks and time range;
- external asset provenance and license;
- source/derived relationships and checksums.

PLANET FORGE, WORLDS & PLAY and SDT5D are candidate sources for world/scene concepts. Integrate them through a stable scene/asset contract, not by copying wholesale into the studio.

## 8. Audio and video production contracts

### 8.1 Audio

Separate speech synthesis, voice identity, dialogue timing, sound effects, music, ambience, mixing and mastering. Every generated voice/music asset carries provider/model, voice/model identifier, prompt or script, license/consent basis and source lineage.

Do not clone or imitate a real person's voice without appropriate rights and consent. Do not imply a voice is a real actor if it is synthetic.

### 8.2 Video

Each video output declares container, video/audio codecs, dimensions, frame rate, duration, color metadata, subtitle/caption tracks and provenance. Short model clips may be assembled into longer sequences, but continuity and frame/audio synchronization require explicit checks. Repeating or concatenating short clips does not automatically create a coherent one-minute scene.

### 8.3 Final render

The Media Pipeline specification remains the target for FFmpeg/FFprobe processing and independent output validation. A native final renderer, durable worker queue and persistent asset store are not to be considered deployed until source, runtime and end-to-end evidence confirm them.

## 9. Security, privacy, licensing and governance

- External processing requires explicit consent for the specific asset/prompt and destination provider.
- Sensitive/private material must not be sent to public demo endpoints.
- Worker nodes run least-privilege, isolated, time/resource-limited jobs; no arbitrary shell access to the host.
- Validate file content, not only extensions or browser MIME; enforce size, duration and decode limits.
- Scan and sandbox untrusted model files, workflows, plugins and uploaded media.
- Keep secrets server-side; redact credentials and signed URLs from logs.
- Enforce provider allowlists, egress restrictions and artifact expiration policies.
- Preserve source assets and checksums; generated derivatives never overwrite originals.
- Track model, dataset, asset and dependency licenses separately. “Open source” does not automatically mean unrestricted commercial use.
- Keep user approval gates for paid execution, external transfer, publishing and destructive operations.
- Unknown security/license state blocks production dispatch; it does not silently become approval.

## 10. Operational observability

Every execution exposes:
- job ID, workflow ID, task type and current state;
- selected provider/adapter/node and why it was selected;
- queue wait, execution duration and attempt count;
- provider job ID and attributable provider error;
- resource telemetry when available;
- estimated/actual cost or `UNKNOWN`;
- input/output checksums and media metadata;
- independent validation outcome;
- provenance and approval references.

Metrics should include queue depth, wait time, success/failure rate by adapter, retries, quota errors, GPU utilization when available, output validation failures and cost per accepted output. Do not expose fabricated progress percentages when a provider supplies no progress information.

## 11. Implementation sequence

This architecture is deliberately incremental. The first milestone is a safe, testable control-plane foundation, not a big-bang rewrite.

### Milestone 0 — Source and license audit
- Freeze a source inventory for TOCE, OLAMAQ, PLANET FORGE, SDT5D, WORLDS & PLAY and AQUARELLE.
- Record immutable commit SHAs and exact paths.
- Verify PR/branch/merge state and tests.
- Inspect licenses and dependency licenses, especially independent repositories.
- Produce a reuse matrix: reuse/adapt/reference-only/reject/unknown.

**Exit:** every proposed reused component has source, license and capability evidence.

### Milestone 1 — Contracts and provider catalogue
- Define versioned engine, provider, node, job, asset and approval schemas.
- Add capability-specific engine manifests.
- Normalize provider status and evidence fields.
- Import TOCE provider leads as `DISCOVERY_LEAD` only.
- Keep `OBSERVE_AND_DRY_RUN`, paid execution off, dispatch off and spend cap zero.

**Exit:** schema validation and tests pass; no external job is dispatched.

### Milestone 2 — JARVISER job planning and dry-run routing
- Convert a storyboard into typed tasks.
- Check required capabilities, input/output schemas, permissions and policy.
- Produce an explainable ranked route plan.
- Record why an adapter is eligible/ineligible.
- Simulate only the plan, clearly labeled `DRY_RUN`; do not simulate completed outputs.

**Exit:** deterministic route plans and auditable dry-run traces pass tests.

### Milestone 3 — OLAMAQ node inventory
- Define a minimal authenticated node agent protocol.
- Start with read-only hardware/runtime inventory and heartbeat.
- Verify node identity and signed/attested capability reports.
- Add resource reservation only after authentication and isolation review.
- Do not install a worker on the user's PC or any external host without explicit approval.

**Exit:** a test node can be inventoried and marked healthy with evidence; no production workload yet.

### Milestone 4 — First replaceable adapters
- Keep Wan/Kokoro as experimental adapters, not privileged defaults.
- Add at least one independently deployable open-source workflow adapter (candidate: ComfyUI) after license/API audit.
- Add audio and video validation adapters.
- Add an adapter contract test harness and failure injection for quota, timeout, malformed output and provider outage.

**Exit:** test assets complete a real end-to-end run on an approved executor and outputs independently validate.

### Milestone 5 — 3D engine bridges
- Define a neutral scene/asset manifest.
- Prototype Blender batch rendering and Three.js/WebGPU preview as separate responsibilities.
- Import a procedural world from a verified PLANET FORGE/WORLDS & PLAY source only after schema mapping.
- Evaluate SDT5D interoperability without copying code before license review.

**Exit:** one versioned scene can be previewed, rendered and validated through a reproducible test.

### Milestone 6 — Controlled federated dispatch
- Select one provider/node with verified terms, identity, cost and data policy.
- Add explicit per-job user approval and maximum spend.
- Execute a non-sensitive test asset.
- Verify output, cost and deletion/retention behavior.
- Only then consider additional providers and automatic failover.

**Exit:** one approved real remote job completes with independent output and cost evidence.

### Milestone 7 — Production timeline and mastering
- Durable workflow/job storage.
- Persistent object storage with lifecycle rules.
- FFmpeg/FFprobe worker and final MP4/MOV/WebM packaging.
- Audio mixing, dialogue alignment, subtitles, color pipeline and timeline assembly.
- Recovery, cancellation, retry and artifact retention tests.

**Exit:** a complete multi-shot project can be reopened, rendered, validated and exported after service restart.

## 12. Initial acceptance tests

1. Unknown provider is never selected for dispatch.
2. Public Space quota error becomes a typed `QUOTA_EXCEEDED` failure and does not claim completion.
3. No paid provider can execute when spend cap is zero.
4. A provider health check cannot be mistaken for model inference success.
5. A queue acknowledgement cannot be mistaken for output completion.
6. Every output is fetched and validated for expected media type, non-zero size, stream metadata and decode integrity.
7. Retries preserve the original job ID and create separate attempt records.
8. Provider failover records the substitution and requires policy eligibility.
9. External processing is blocked without per-job consent.
10. Sensitive inputs cannot route to public/community endpoints.
11. Worker nodes cannot access secrets or arbitrary host paths.
12. Scene manifests validate coordinate frames, units, asset references and provenance.
13. 3D render output is reproducible from a pinned scene revision and engine configuration.
14. Job and asset records survive application restart once durable persistence is implemented.
15. UI labels distinguish `DEMO`, `DRY_RUN`, `EXECUTED` and `VERIFIED`.

## 13. Explicit non-goals for this milestone

- No promise of unlimited free video/audio generation.
- No automatic Hugging Face quota bypass or account/token creation.
- No paid GPU rental, API subscription, top-up or infrastructure upgrade.
- No new Render service, database, Redis, Kubernetes or external broker.
- No automatic deployment or changes to unrelated TRAMPILLERA services.
- No claim that TOCE, OLAMAQ, PLANET FORGE, SDT5D or a provider is production-ready solely because a branch, UI or prototype exists.
- No replacement of the current AQUARELLE studio UI.
- No arbitrary code execution on the user's PC or third-party nodes.
- No automatic publishing or irreversible asset deletion.

## 14. Decision record

**Decision:** adopt a provider-independent, federated, evidence-first architecture with JARVISER as orchestrator, OLAMAQ as compute/node intelligence, RIMA as research and evaluation, LOUIS as creative authority, TOCE as the future compute exchange, and AQUARELLE as the production workspace.

**Deployment strategy:** preserve the existing Render service and current AQUARELLE integration branch. Implement in small GitHub-reviewed milestones; deploy manually to the existing AQUARELLE Render service only after the relevant code milestone passes checks and receives approval.

**Current implementation status:** this document is an architecture proposal. It does not create a broker, worker, provider connection, GPU capacity, durable queue, media renderer or new studio feature.

**Governing principles:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS. / UNVERIFIED ≠ FALSE. / Human approval remains authoritative.

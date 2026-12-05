# PLANET ORCHESTRATOR
## TRAMPILLERA MEDIA · JARVISER ECOSYSTEM

**Status:** Concept specification / architecture blueprint  
**Version:** 0.1.0  
**Delivery principle:** Small Core. Pluggable capabilities. Verified results only.  
**Runtime status:** Design only — no simulation, generation, export, or external-engine integration is claimed to be operational.

PLANET ORCHESTRATOR is a universal coordination layer for constructing, inspecting, transforming, iterating, validating, and exporting planetary and larger astronomical-world models. It is not tied to a single game engine, renderer, scientific package, or file format.

JARVISER is the orchestrator's conversational and governance layer. PLANET ORCHESTRATOR coordinates specialist modules and adapters. Those modules perform the actual work and return explicit results, provenance, validation status, and errors.

## 1. Product mission

Provide one consistent workspace in which a user can:

1. Assemble a planet from procedural parameters, reusable components, imported assets, or supplied datasets.
2. Disassemble an existing model into inspectable layers, regions, assets, and metadata where the source format permits.
3. Iterate through parameter sets and controlled variations, compare outcomes, and retain selected branches.
4. Orchestrate specialist tools and export validated outputs to multiple downstream environments.
5. Expand from a single planet to moons, planetary systems, star clusters, galaxies, and larger scene hierarchies without changing the core contract.

Primary initial audience: game-world designers, technical artists, procedural-content teams, simulation developers, and digital-world builders. Scientific use is supported only when the underlying datasets and methods are explicitly identified; visual plausibility must never be presented as scientific validation.

## 2. Core operating modes

### ASSEMBLER — build

- Create a planet shell and configurable planetary profile.
- Compose terrain, elevation, hydrology, atmosphere, climate zones, biomes, and optional civilization layers.
- Import meshes, heightmaps, textures, vector boundaries, and metadata through format-specific adapters.
- Use deterministic seeds so a build can be reproduced.
- Keep every layer independently editable and versioned.

### DISASSEMBLER — inspect and decompose

- Inspect supported source files and identify available geometry, materials, textures, metadata, and scene hierarchy.
- Split a supported model into logical layers or reusable assets.
- Preserve source references and coordinate-system information.
- Report unsupported, missing, ambiguous, or lossy elements rather than silently inventing replacements.
- Never claim that arbitrary 3D assets can be semantically decomposed without a compatible parser or explicit metadata.

### ITERATOR — explore variations

- Run parameter sweeps, seeded random variations, constraint-based searches, and evolutionary experiments.
- Compare variants using user-selected metrics: silhouette, land/water ratio, elevation range, biome distribution, polygon budget, texture budget, performance budget, or project-specific criteria.
- Save parent/child lineage and the exact parameter delta for every variant.
- Support pause, cancel, resume, and bounded batch sizes.
- Do not silently overwrite a selected or published version.

### ORCHESTRATOR — coordinate

- Convert a user request into a typed task plan.
- Select compatible specialist modules and adapters.
- Resolve dependencies and execution order.
- Apply permission, resource, time, and cost limits.
- Collect outputs, logs, validation reports, and provenance.
- Require human approval before publishing, overwriting, or triggering external side effects.

## 3. System architecture

```text
                         USER
                          |
                    JARVISER CORE
             intent · dialogue · governance
                          |
                 PLANET ORCHESTRATOR
          task graph · policy · queue · audit
                          |
       +------------------+------------------+
       |                  |                  |
   ASSEMBLER          DISASSEMBLER         ITERATOR
       |                  |                  |
       +------------------+------------------+
                          |
                     PLANET CORE
       identity · schema · coordinates · versioning
                          |
          +---------------+----------------+
          |               |                |
       TERRAIN LAB     CLIMATE LAB      BIOSPHERE
          |               |                |
          +---------------+----------------+
                          |
                SCENE / SYSTEM GRAPH
             planets · moons · stars · links
                          |
                    ADAPTER LAYER
          import · render · simulation · export
                          |
      glTF / GLB · OBJ · STL · USD* · engine adapters
```

`USD*` and engine-specific integrations are future adapter targets, not current capabilities. The first implementation should prioritize browser-native preview and a small number of well-supported interchange formats.

### Responsibility boundaries

- **JARVISER CORE:** intent interpretation, delegation, permissions, approval gates, and user-facing explanations. It does not fabricate successful execution.
- **PLANET ORCHESTRATOR:** task planning, scheduling, dependency management, retries, cancellation, resource budgets, and audit trail.
- **PLANET CORE:** canonical data model, object identity, coordinate conventions, version graph, and validation contracts.
- **Specialist modules:** terrain, climate, hydrology, atmosphere, biosphere, civilization, materials, and other domain operations.
- **Adapters:** explicit bridges to renderers, simulation tools, storage, and game engines.
- **Viewer:** visualization only; a rendered preview is not proof that a model is physically accurate or export-ready.

## 4. Planet DNA — canonical manifest

Every world receives a stable identity and a versioned manifest. The manifest is the portable source of truth; generated meshes and textures are derived artifacts.

Minimum fields:

| Field | Meaning |
|---|---|
| `schema_version` | Manifest schema version |
| `world_id` | Stable unique identifier |
| `name` | Human-readable name |
| `world_type` | planet, moon, star, system, cluster, galaxy, or scene |
| `parent_id` | Parent object in the scene/system graph, if any |
| `seed` | Reproducible generation seed |
| `parameters` | Typed generation and simulation inputs |
| `layers` | Layer descriptors and references to artifacts |
| `coordinates` | Units, axes, origin, orientation, and reference frame |
| `assets` | Mesh, texture, heightmap, material, and metadata references |
| `lineage` | Parent version and parameter changes |
| `provenance` | Source, method, tool/module, timestamp, and license where known |
| `validation` | Checks run, results, warnings, and unresolved issues |
| `status` | draft, processing, ready, failed, or archived |

A manifest must distinguish:
- measured/imported data;
- user-authored values;
- procedural parameters;
- simulated outputs;
- illustrative or placeholder content.

Unknown values remain unknown. Do not substitute plausible-looking numbers and label them as measured facts.

## 5. Initial domain modules

The first release should keep modules independently replaceable:

- **GEOMETRY CORE:** sphere/ellipsoid, topology, coordinate conversion, mesh budgets.
- **TERRAIN LAB:** elevation fields, landforms, coastlines, erosion-style procedural effects.
- **HYDROLOGY LAB:** oceans, seas, lakes, rivers, drainage layers.
- **ATMOSPHERE & CLIMATE LAB:** configurable atmospheric and climate visualization layers.
- **BIOME LAB:** rule-based biome assignment and distribution.
- **MATERIAL LAB:** surface materials, texture sets, shader metadata.
- **CIVILIZATION LAYER:** optional settlements, roads, structures, and authored points of interest.
- **SYSTEM GRAPH:** stars, planets, moons, orbital relationships, and scene hierarchy.
- **ASSET INSPECTOR:** source inspection, metadata extraction, and supported decomposition.
- **VALIDATOR:** schema, geometry, texture, coordinate, dependency, and export checks.

The initial MVP does not need scientifically complete climate, orbital mechanics, tectonics, or biosphere simulation. Those require separately validated models and should be integrated as specialist capabilities later.

## 6. Task graph and execution contract

Each orchestration request becomes a task graph. A task has:

- `task_id`, `task_type`, and `schema_version`;
- input manifest/artifact references;
- declared module and adapter requirements;
- dependencies;
- resource limits and cancellation policy;
- permission scope;
- status and progress;
- output artifact references;
- logs, warnings, and validation report;
- provenance and timestamps.

Suggested task states:

`QUEUED → PLANNING → RUNNING → VALIDATING → SUCCEEDED`

Alternative terminal or control states: `FAILED`, `CANCELLED`, `BLOCKED_APPROVAL`, `PARTIAL`.

A task is only `SUCCEEDED` when its declared acceptance checks pass. A preview, placeholder, mock, or simulated adapter response must be labelled as such and cannot produce a verified-success state.

## 7. Iteration and comparison

Iteration must be reproducible and bounded:

- Every batch declares its search space, seed strategy, maximum variants, and resource budget.
- Every child version stores its parent and exact parameter delta.
- Comparison metrics are declared before ranking.
- A ranking is meaningful only for the selected objective and metric definitions.
- Users can pin, branch, archive, or restore a version.
- Failed variants remain inspectable but are excluded from successful-result counts.
- Human approval is required before promoting a candidate to a shared or production asset library.

## 8. Interoperability strategy

Use a capability-based adapter registry. Each adapter declares:

- supported operations (import, inspect, transform, preview, export, simulate);
- supported input/output formats and versions;
- coordinate and unit handling;
- feature limitations and lossiness;
- runtime requirements;
- licensing constraints;
- validation tests and adapter version.

Potential targets:
- Browser preview: Three.js or another replaceable WebGL/WebGPU viewer.
- Interchange: glTF/GLB as an early practical target; OBJ and STL where suitable.
- DCC: Blender adapter.
- Game engines: Unity, Unreal Engine, and Godot adapters.
- Advanced scene formats and simulation tools: later, after compatibility testing.

No engine is the system of record. The canonical manifest and versioned artifacts remain portable.

## 9. User interface concept

A dark graphite/steel workspace with restrained cyan instrumentation, amber warnings, and violet analytics. Avoid decorative complexity that hides status or consumes the working area.

Primary workspace:
- central interactive 3D viewport;
- left object/system hierarchy;
- right contextual properties and layer inspector;
- bottom task queue, logs, and validation results;
- floating JARVISER command panel for text/voice requests;
- explicit mode switch: Assemble / Disassemble / Iterate / Orchestrate.

Every visible control must perform a real action or be clearly marked as a planned/disabled capability. Mobile layout should prioritize the viewport, task status, and compact command panel.

## 10. MVP delivery plan

### Phase 0 — contract and static shell
- Define manifest and task schemas.
- Establish module/adapter capability contracts.
- Build responsive workspace shell with honest demo/sample labels.
- Add a static sample planet and layer tree.

### Phase 1 — browser-native planet builder
- Generate a deterministic sphere/ellipsoid and procedural height field.
- Add basic land/water and configurable surface layers.
- Provide camera controls, parameter editing, seed replay, and local project save/export.
- Validate schema, geometry, and export constraints.

### Phase 2 — inspect and iterate
- Import supported glTF/GLB assets for inspection.
- Extract available scene hierarchy, meshes, materials, and textures.
- Add bounded parameter sweeps and side-by-side variant comparison.
- Save version lineage and validation reports.

### Phase 3 — orchestration and adapters
- Add JARVISER task-plan interface and approval workflow.
- Add adapter registry and background task queue.
- Integrate Blender and one game-engine export adapter after test coverage.
- Add optional specialist simulation modules with explicit model provenance.

### Phase 4 — planetary systems
- Add parent/child astronomical object graph.
- Add moons, stars, systems, and scene-level iteration.
- Add collaboration, shared asset libraries, and access controls only after core versioning is stable.

## 11. Governance, security, and integrity

- Default to read-only inspection for imported assets.
- No external upload, publication, deployment, deletion, or overwrite without explicit user approval.
- Treat imported files, metadata, prompts, and tool outputs as untrusted input.
- Sandbox parsers and conversion tools; enforce file-size, polygon-count, texture-size, CPU, memory, and execution-time limits.
- Do not execute scripts embedded in imported assets.
- Record tool versions, data sources, licenses, and transformation history.
- Separate demo data from real user projects.
- Never imply scientific accuracy from a visually convincing render.
- Never claim a task ran unless a real module returned a verifiable result.

## 12. Acceptance criteria for the first usable prototype

1. A user can create a named planet from a deterministic seed and editable parameters.
2. The same manifest and seed reproduce the same generated result within declared tolerances.
3. The viewport supports orbit, zoom, and pan without blocking the rest of the workspace.
4. Layers can be enabled, disabled, and inspected independently.
5. The project can be saved and reopened with its manifest and artifact references intact.
6. A supported GLB can be imported and its available scene structure inspected.
7. At least two parameter variants can be generated, compared, and traced to their parent.
8. Validation reports distinguish pass, warning, failure, and not-tested.
9. Export reports list format, adapter version, limitations, and output artifacts.
10. No placeholder or mock operation is reported as a verified success.

## 13. Repository implementation boundary

This document establishes the product contract only. It does not modify the existing TRAMPILLERA homepage, Control Plane, database schema, or production routes. The prototype should be developed as an isolated module and integrated only after review.

Suggested future location:
`app/public/planet-orchestrator/`

Suggested future API namespace, only when backend work is approved:
`/api/planet-orchestrator/*`

Suggested module registry identifier:
`planet.orchestrator`

**Guiding principle:** JARVISER conducts. PLANET ORCHESTRATOR coordinates. Specialist modules execute. Validators verify. The human retains final authority.

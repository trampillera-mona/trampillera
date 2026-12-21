# MAGOLAMAQ STUDIO — Master Architecture & Production Specification v1.0

**Product:** MAGOLAMAQ STUDIO  
**Positioning:** AI FILM & DIGITAL WORLD PRODUCTION OPERATING SYSTEM  
**Parent ecosystem:** TRAMPILLERA  
**Orchestration:** JARVISER CORE  
**Compute and model infrastructure:** OLAMAQ ENGINE  
**Digital-world destination:** TERSANESI — Living Digital Worlds  
**Specification status:** MASTER DESIGN / IMPLEMENTATION BASELINE  
**Release date:** 2026-12-21

> From the First Idea to the Final Frame. Beyond Film, Into Digital Worlds.

## 1. Executive definition

MAGOLAMAQ STUDIO is a unified creative and technical production environment for developing, producing, finishing and delivering films, episodic content, documentaries, advertising, music videos, animation, synthetic characters, virtual production scenes and persistent digital worlds.

It is designed as a connected studio rather than a collection of unrelated AI tools. A project has one identity and one production record across creative development, pre-production, production, post-production, rendering, review, delivery and archival.

**Core principle: ONE STUDIO. MANY DEPARTMENTS. ONE CONNECTED PRODUCTION ENVIRONMENT.**

The platform combines:
- a public-facing studio portal and showcase;
- a private production workspace;
- specialist production departments and role-specific work surfaces;
- a governed AI agent network;
- a model and tool catalogue;
- asset, version and provenance management;
- workflow design and execution controls;
- local, external and hybrid compute connectors;
- rendering, review, delivery and audit services.

MAGOLAMAQ is not represented as a fully operational AI film factory until the required providers, compute, storage, licensing and production services have actually been connected and verified.

## 2. Ecosystem and responsibility boundaries

| System | Responsibility | Boundary |
|---|---|---|
| TRAMPILLERA | Ecosystem owner, platform governance and commercial identity | Owns the product direction and release decisions |
| JARVISER CORE | Orchestration, agent coordination, context, routing, permissions and audit | Coordinates work; does not replace specialist creative judgement |
| MAGOLAMAQ STUDIO | Film, media and digital-world production workspace | Owns production projects, departments, timelines and deliverables |
| OLAMAQ ENGINE | Compute, local inference, memory, storage and rendering resource integration | Reports actual resource state and measured execution |
| TERSANESI | Living Digital Worlds and persistent world experiences | Receives world packages and connected experiences |

The systems communicate through explicit, versioned contracts. A visual link or menu item is not evidence of a live integration.

## 3. Product surfaces

### 3.1 Public Studio Portal

The public portal introduces the studio and presents its work without exposing private project data.

Primary sections:
1. **Studio** — identity, mission, capabilities and production philosophy.
2. **Film Production** — feature films, shorts, series, documentary and commercial production.
3. **AI Creation** — image, video, animation, voice, music and assisted editing capabilities.
4. **Digital Worlds** — environments, virtual production, simulations and TERSANESI experiences.
5. **Technology** — JARVISER, OLAMAQ, supported connectors and compute approach.
6. **Showcase** — approved films, scenes, reels, characters and world demonstrations.
7. **About Studio** — team, departments, governance and responsible-production principles.
8. **Contact** — enquiries, collaboration and production briefs.

Homepage composition: global header; cinematic hero; project/create entry; department overview; AI production capabilities; approved showcase; digital-world gallery; technology and infrastructure; collaboration/contact; footer.

### 3.2 Private MAGOLAMAQ Workspace

The existing deployed workspace is the first product shell. It currently includes workspace navigation, project records, model catalogue, workflow recipes, a browser-local timeline experiment, media library, audio tools, world and render areas, AI Videos, Downloads, Store, Usage, Subscription, Settings and Help.

The current implementation is a browser-side prototype. Project metadata and workflow recipes use browser localStorage; imported media and rendered outputs use temporary browser object URLs; the existing timeline uses browser Canvas, Web Audio and MediaRecorder. These are not server-synchronized production records or cloud rendering.

### 3.3 Workspace navigation contract

The global workspace navigation is organized into:
- Home / Production Control Room
- Projects
- Pre-Production
- Production
- Post-Production
- Digital Worlds
- AI Agents
- Model Center
- Asset Library
- Workflows
- Render Center
- Collaboration
- Analytics
- Administration

Existing Terra Trampillera Workspace navigation entries remain available. New departments may be introduced as focused work surfaces within this shell. Do not remove or silently replace the existing local timeline editor.

### 3.4 Global workspace frame

Persistent global controls:
- current workspace and project;
- current production phase and scene;
- universal search;
- notifications and task queue;
- JARVISER assistant entry;
- actual compute and model connection status;
- user identity and permissions;
- theme and interface mode selector.

Changing a mode must preserve the active project, scene, selected asset, timeline position and context.

## 4. Production lifecycle

A production moves through explicit phases:

1. **Brief & Development** — objective, audience, format, creative brief, references and constraints.
2. **Pre-Production** — concept, script, breakdown, budget assumptions, casting, locations, storyboard and previs.
3. **Production** — scene and shot execution, generation or capture, virtual production and asset intake.
4. **Post-Production** — edit, compositing, VFX, colour, sound, music, subtitles and finishing.
5. **Quality Control** — technical checks, continuity, rights, editorial review and director approval.
6. **Render & Delivery** — approved masters, variants, captions, metadata, package and delivery record.
7. **Archive & Reuse** — immutable approved versions, source lineage, rights and reusable assets.

A phase may be marked complete only when its required review and approval conditions are met.

## 5. Production departments

Each department has a landing page, work queue, project context, tools, assets, agent assignments, review states, activity log and output hand-off contract.

### 01 — Director's Office
Creative vision, shot intent, scene interpretation, performance direction, visual references, director notes, approvals and final creative decisions.

### 02 — Producer's Office
Project scope, schedule, resource assumptions, task ownership, dependencies, production status, delivery milestones, risk register and cost visibility.

### 03 — Story Development
Concept development, logline, synopsis, treatment, world premise, character arcs, script drafts, dialogue, research notes and script version comparison.

### 04 — Storyboard & Previsualization
Shot breakdown, panels, shot order, camera intent, blocking, lens notes, animatic timing, previs sequences and scene-to-shot traceability.

### 05 — Casting & Character Studio
Character profiles, appearance references, wardrobe, voice/performance notes, casting alternatives, character sheets, expression ranges and identity continuity.

### 06 — Cinematography Department
Camera plan, framing, lens language, movement, lighting intent, exposure references, shot matching, visual continuity and camera metadata.

### 07 — Production Design
Sets, props, architecture, costume, materials, colour scripts, visual motifs, location dressing and art-direction references.

### 08 — AI Image Generation
Prompt and reference management, image model selection, generation jobs, variations, inpainting/editing, upscale, provenance and approved stills.

### 09 — AI Video Generation
Text/image/video conditioning, shot generation, duration and aspect settings, motion references, seed/version tracking, comparisons and generated clip review.

### 10 — Animation Studio
2D/3D animation, character motion, rig and motion references, timing, keyframes, procedural motion, render previews and animation review.

### 11 — Virtual Production
Virtual sets, camera tracking integration points, LED-volume planning, real-time scene composition, previs-to-stage hand-off and environment playback.

### 12 — 3D & Digital Asset Studio
Models, meshes, materials, textures, lighting rigs, environment assets, optimisation, format conversion and reusable asset packages.

### 13 — Visual Effects & Compositing
Layered compositing, masks, roto, keying, effects, tracking, cleanup, plates, shot-level VFX notes and versioned composites.

### 14 — Video Editing
Footage and generated-clip assembly, selects, sequences, multi-track timeline, transitions, titles, edit decisions, review links and edit versions.

### 15 — Color Grading
Shot matching, colour pipeline, look development, grading references, scopes, colour-space metadata and approved grading versions.

### 16 — Audio & Sound Production
Dialogue, voice, ambience, Foley, sound effects, spatial/stereo mix, cleanup, loudness review, stems and audio versioning.

### 17 — Music & Composition
Music brief, themes, score cues, composition workflow, tempo/key notes, stems, rights and licensing records, revisions and approvals.

### 18 — Post-Production & Finishing
Conform, online finishing, titles, captions, credits, technical masters, delivery variants and final package validation.

### 19 — Render Center
Render queue, job priority, resource allocation, progress, worker health, retry policy, output validation, measured resource use and render logs.

### 20 — Digital World Production
World concept, geography, environment systems, locations, persistent assets, rules, simulation hooks, interactive characters, world-state versions and TERSANESI export.

## 6. Department page template

Every department uses a consistent information architecture:
- **Department Header:** name, purpose, project and phase.
- **Overview:** current state, deliverables and next actions.
- **Work Queue:** assigned tasks, priority, due date and owner.
- **Workspace:** the department's specialist editor, canvas or controls.
- **Assets & References:** linked project assets and approved references.
- **AI Specialists:** available agents and their permission state.
- **Review & Approval:** comments, required reviewers and decision record.
- **Activity & Audit:** chronological changes, inputs, outputs and errors.
- **Handoff:** explicit output package and receiving department.

## 7. JARVISER AI Agent Network

JARVISER CORE coordinates specialist agents. Agents are assistants with bounded responsibilities, not autonomous authorities over final creative or commercial decisions.

Core specialist roles:
- **LAMA — Director Agent:** creative synthesis, scene intent and director-facing coordination.
- Producer Agent — schedules, task dependencies and production tracking.
- Story Architect — story structure, world premise and continuity.
- Scriptwriter — draft and revision assistance.
- Visual Architect — visual language, design references and shot concepts.
- Casting Agent — character and performance profiles.
- Cinematographer Agent — camera and lighting proposals.
- Animation Agent — motion and animation planning.
- Generation Agent — model-specific generation preparation and job submission where connected.
- Editor Agent — edit structure and timeline assistance.
- VFX Agent — compositing and effects assistance.
- Colorist Agent — look development and grading proposals.
- Sound Agent — dialogue, sound design and mix assistance.
- Composer Agent — music brief and composition support.
- Render Agent — render preparation, queue and output checks.
- Continuity Agent — character, prop, location and shot consistency checks.
- QA Agent — technical and delivery validation.
- Archivist Agent — metadata, versions, lineage and archive organisation.

Every agent profile defines: identity; role; skills; tools; allowed models; project context; input/output schema; permissions; task queue; execution history; quality report; escalation conditions; human approval rules.

**LAMA in the director's chair** is the creative metaphor. JARVISER provides orchestration and governance. Specialist agents perform bounded tasks. The human director and authorised operators retain final approval.

## 8. Model Center and provider gateway

Model categories:
- video generation and video editing;
- image generation and image editing;
- speech synthesis and voice;
- speech recognition and transcription;
- music and sound generation;
- 2D/3D animation;
- 3D asset and environment generation;
- upscaling, restoration and segmentation;
- vision and multimodal analysis;
- language and reasoning models.

Connection types:
1. **External API** — provider-hosted execution through a server-side connector.
2. **Local Inference** — model runs on verified local or rented compute.
3. **Hybrid Routing** — task selection based on capability, latency, cost, privacy and resource policy.

Each model record includes provider, exact model ID and version, task category, supported inputs and outputs, constraints, resolution/duration limits, connection method, licence/usage notes, cost basis when verified, health state, test history and owner.

A catalogue entry is not an active connector. A model is **AVAILABLE** only after a real connection and test. Secrets remain server-side and never appear in client bundles or logs.

## 9. Asset Library and provenance

Asset categories:
- scripts and documents;
- raw footage and captured media;
- generated video and images;
- characters, voices and performances;
- locations and environments;
- 3D models, materials and textures;
- audio, music and stems;
- graphics, titles, subtitles and fonts;
- references, approvals and delivery packages.

Every asset has a stable Asset ID, project, asset type, source, owner, version, creation timestamp, format, dimensions/duration, size, licence/rights state, metadata, linked scene/shot, parent assets, generation/job record and usage history.

Asset dependency graph rules:
- preserve source assets separately from derivatives;
- never silently overwrite approved assets;
- create a new version for material changes;
- retain prompt/model/parameter provenance where applicable;
- identify dependent shots and sequences when a source changes;
- make rights and licence state visible before publication.

## 10. Workflow Designer

Workflow graph node families:
- INPUT
- AI AGENT
- MODEL
- TOOL
- PROCESS
- CONDITION
- REVIEW
- APPROVAL
- STORAGE
- OUTPUT

A workflow has an ID, version, owner, trigger, inputs, nodes, edges, conditions, permissions, retry policy, expected outputs, logs and approval gates.

Standard production pipeline:
Project Creation → Creative Brief → Research → Script → Character & World Design → Storyboard → Previsualization → Production Plan → Scene/Shot Production → Generation or Capture → Assembly → Editing → VFX → Colour → Audio → Quality Control → Director Approval → Final Render → Delivery → Archive.

Workflow templates should cover:
- feature film;
- short film;
- episodic series;
- documentary;
- commercial and product film;
- music video;
- 2D/3D animation;
- character creation;
- virtual production;
- digital-world creation;
- game cinematics;
- social and vertical video.

A saved recipe is not an executed workflow. Execution requires a connected runtime, valid inputs, permission and recorded results.

## 11. Master UI/UX template library

| ID | Template | Primary use |
|---|---|---|
| T01 | Master Dashboard | Studio status, project overview and work queues |
| T02 | Project Management | Project metadata, phases, tasks and milestones |
| T03 | Generation Studio | Prompting, references, model settings and results |
| T04 | Timeline Editor | Multi-track media, playback and edit decisions |
| T05 | Storyboard Canvas | Shot panels, sequencing and annotations |
| T06 | Character Profile | Character identity, reference and continuity |
| T07 | World Builder | Geography, environments and world-state tools |
| T08 | Audio Workstation | Tracks, waveforms, stems and mix controls |
| T09 | Node Graph | Workflow design and data connections |
| T10 | Render Control | Queue, telemetry, outputs and failure handling |
| T11 | Model Catalog | Search, capability, connection and model details |
| T12 | System Control | Users, permissions, health, logs and configuration |

Additional reusable patterns: media browser, inspector panel, version comparison, review/comment surface, approval drawer, job detail, asset provenance view, notification centre, audit log and empty/error/loading states.

## 12. Visual design system

### 12.1 Themes

- **GRAPHITE STUDIO** — default professional workspace; graphite and steel surfaces.
- **CINEMA DARK** — low-distraction viewing and editing.
- **NEURAL CYAN** — AI and model operations.
- **DIRECTOR GOLD** — premium creative review and approval.
- **VIOLET LAB** — experimental, analytical and research tools.
- **INDUSTRIAL HUD** — compute, telemetry and technical control.
- **PROFESSIONAL LIGHT** — bright office and review environment.

### 12.2 Core palette

| Token | Value | Meaning |
|---|---|---|
| Graphite | #111820 | Primary shell |
| Steel | #283542 | Panels and structure |
| Cyan | #46C5F5 | Active, interactive and AI accents |
| Amber | #D1A45C | Attention, review and caution |
| Violet | #8B79D9 | Analysis and experimental tools |
| Silver | #D8E2EA | Primary light text |
| Green | #388D72 | Verified/healthy states |
| Red | #C65A57 | Error/blocked states |

Typography: Inter or Manrope for interface text; JetBrains Mono or IBM Plex Mono for technical values, IDs, telemetry and timestamps.

Components: navigation, panels, media cards, timelines, inspectors, generation controls, status chips, tables, filters, command bars, dialogs, toasts and data visualisations. Each interactive component must define default, hover, active, focus, disabled, loading, success and error states as applicable.

## 13. FUI and HUD system

FUI modes:
- **FUI-01 Cinematic Interface** — image-first, minimal chrome, review and director presentation.
- **FUI-02 Neural Interface** — agent, model and workflow visualisation.
- **FUI-03 Industrial Interface** — resource, render and system operations.
- **FUI-04 World Interface** — spatial navigation, environment and digital-world controls.

HUD layers:
1. Global Studio Status.
2. Project and Production Phase.
3. Director Control.
4. AI Agent Activity.
5. Model Execution.
6. Render Telemetry.
7. Asset and Version State.
8. Quality Control.
9. Security and Permissions.
10. Event and Audit Log.

HUD layers are independently configurable. They must not obscure creative content or imply measurements that are not available.

## 14. Technical architecture

Logical layers:
1. **Experience Layer** — responsive web, desktop-oriented workspace, mobile task surface, FUI and HUD.
2. **Studio Application Layer** — departments, projects, timelines, media, collaboration and administration.
3. **JARVISER Core Layer** — agent orchestration, context, workflow runtime, routing and governance.
4. **Model & Compute Layer** — external model connectors, local inference, OLAMAQ resource management and model gateway.
5. **Production Infrastructure Layer** — API, database, object storage, queues, render workers, delivery and monitoring.

Service boundaries:
- Identity and Access;
- Project Core;
- Production Core;
- Agent Runtime;
- Model Gateway;
- Workflow Engine;
- Media and Asset Service;
- Render Orchestrator;
- Job Queue;
- Database;
- Object Storage;
- Event and Audit System;
- Monitoring and Health;
- Export and Delivery.

The current TRAMPILLERA deployment is a single Node.js service with PostgreSQL. The MAGOLAMAQ module is a static/browser-side workspace within that application. This specification describes the target logical architecture, not a claim that all services already exist.

## 15. Core data model

Studio / Organization → Project → Production Phase → Script / World / Characters / Locations / Scenes → Shots → Assets / Timeline / Workflows → Generation Jobs / Versions → Reviews / Approvals → Rendered Outputs → Delivery / Archive.

Required invariants:
- stable unique IDs for all core records;
- scenes and shots remain traceable to their project and script version;
- character identity and approved references remain versioned;
- source assets are distinct from derivatives;
- approved materials are immutable; changes create new versions;
- generation jobs retain inputs, model/version, parameters and outputs;
- approvals record actor, time, scope and decision;
- all state transitions are auditable;
- deletion and retention policies are explicit.

## 16. Collaboration and governance

Roles may include Owner, Studio Administrator, Producer, Director, Department Lead, Artist/Editor, Reviewer, Client Reviewer and Read-only Observer.

Permissions are scoped by workspace, project, department, asset and operation. Sensitive actions require explicit permission. External sharing uses expiring, revocable review access rather than public exposure of project workspaces.

Human approval gates apply to creative sign-off, rights-sensitive assets, public delivery, spend-bearing jobs, destructive operations, production model changes and release decisions.

## 17. Administration and operations

Administration surfaces:
- Studio Overview;
- Users & Organizations;
- Department Access;
- Agent Administration;
- Model Administration;
- Compute Resources;
- Render Monitoring;
- Storage Management;
- Usage & Billing;
- System Health;
- Security;
- Event Logs;
- Audit Center;
- Backup & Recovery.

Every production operation records: source service; actor or agent; model and version; input asset IDs; parameters; start/end timestamps; result; output asset IDs; errors; retry history; measured compute and storage use where available.

## 18. Operational status vocabulary

Use explicit states:
- **CONCEPT** — documented idea, no implementation claim.
- **PROTOTYPE** — visible or locally functional experiment.
- **CONNECTED** — a real external or internal connector has been configured.
- **AVAILABLE** — a real capability passed a connection or execution test.
- **PROCESSING** — a real job is running.
- **VERIFIED** — output and relevant behavior have been checked.
- **FAILED** — an attempted operation failed; preserve error evidence.
- **OFFLINE** — service is unavailable or disconnected.
- **UNKNOWN** — state has not been established.

Rules:
- NO SIMULATED SUCCESS.
- UNVERIFIED DOES NOT MEAN FALSE.
- A mock-up is not a working integration.
- A model listing is not provider availability.
- A queued job is not a completed job.
- A successful deploy is not proof of production functionality.
- Never invent GPU availability, render completion, credits, pricing or output quality.

## 19. Responsive experience

- **Desktop Studio:** full department navigation, timeline, multi-panel editing and detailed inspectors.
- **Tablet Studio:** adaptive panels, touch-aware timeline and review surfaces.
- **Mobile Studio:** task approvals, notifications, project status, comments, capture/import and voice/text assistant; not a shrunken desktop editor.
- **Command Mode:** high-level system status and approved operational controls.

Heavy generation, large media processing and 3D rendering must not run on the browser main thread. Use asynchronous services and separate workers when implemented. Keep the workspace usable on low-powered devices through progressive loading, modest media previews, lazy loading and clear resource limits.

## 20. Security, rights and responsible production

- Keep provider credentials and signing keys server-side.
- Apply least-privilege access to agents and tools.
- Record asset rights, licences, consent and permitted usage.
- Identify synthetic or generated material where disclosure is required.
- Do not train or reuse private project assets outside the authorised scope.
- Validate uploads and exports; enforce size and type limits.
- Maintain backups and test recovery.
- Keep audit records for approvals and material production changes.
- Do not expose private projects or unreleased assets through public indexes.

## 21. Implementation roadmap

### Phase 01 — Studio Foundation
Workspace shell, project records, asset metadata, agent directory, model catalogue, workflow designer, audit vocabulary, responsive design system and navigation.

### Phase 02 — AI Film Production
Story development, character profiles, storyboard, image/video provider adapters, generation job records, director review and continuity tools.

### Phase 03 — Professional Post-Production
Timeline/editor improvements, audio, colour, VFX hand-offs, review and delivery packaging.

### Phase 04 — Compute & Render
OLAMAQ integration, verified compute inventory, render queue, workers, model routing, local inference and distributed rendering where infrastructure supports it.

### Phase 05 — Digital Worlds
3D environment production, world builder, virtual production, simulation, persistent characters and TERSANESI hand-off.

Each phase has acceptance criteria, tests, rollback notes and an implementation status. Do not mark a phase complete merely because its navigation or visual shell exists.

## 22. Current implementation baseline

The current MAGOLAMAQ module is located at `app/public/magolamaq-lab/` and is served as an isolated static workspace by the existing TRAMPILLERA application.

Current implementation evidence:
- responsive Terra Trampillera Workspace shell and navigation;
- browser-local project and workflow records;
- model catalogue with explicit not-connected states;
- browser-local media import/library;
- experimental scene/timeline editor with browser MediaRecorder export;
- procedural stereo audio preview;
- AI Videos and Downloads history for current-session exports;
- informational Store, Subscription and Usage surfaces.

Not established by this baseline:
- authenticated MAGOLAMAQ user accounts or cloud project sync;
- server-side persistent media library;
- external AI provider execution;
- cloud GPU inference or production rendering;
- full professional NLE/DAW functionality;
- full 3D reconstruction or virtual production;
- billing, subscription processing or provider credits;
- production-grade digital-world simulation.

## 23. Acceptance criteria for future releases

A release is accepted only when:
1. existing workspace navigation and timeline behavior remain intact unless a change is explicitly approved;
2. all visible controls perform their stated action or are clearly disabled with an explanation;
3. project, asset and job state is labelled by its actual persistence boundary;
4. every model and provider displays a truthful connection state;
5. workflows distinguish saved recipes from executed jobs;
6. render jobs expose actual queue, execution and output status;
7. desktop and mobile layouts are usable;
8. tests cover changed logic and navigation;
9. deployment health is checked independently from feature behavior;
10. a rollback point and release note are recorded.

## 24. Release and rollback discipline

The production service is deployed from the GitHub `main` branch with Render using the existing `app/` root and Docker configuration. The Render service currently has automatic deploy disabled; a new Git commit therefore requires an explicit operator-triggered deployment.

Preserve unrelated modules and configuration. Do not alter database schemas, environment variables, domains, service plans or other production modules as part of a documentation/workspace release unless separately authorised.

A Git recovery point is not a database backup. A live deploy is not proof of every browser feature. Verify the public module route, the application health endpoint and the relevant browser workflows after each release.

---

**Specification owner:** TRAMPILLERA  
**Product:** MAGOLAMAQ STUDIO  
**Version:** 1.0  
**Status:** Master architecture baseline; implementation remains capability-by-capability and evidence-driven.

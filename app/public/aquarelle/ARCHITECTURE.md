# AQUARELLE STUDIO — LOUIS
## Target architecture and implementation boundary

Revision 1.0 · TRAMPILLERA MEDIA  
Operating principle: NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

## Product definition

AQUARELLE is an agentic creative-production platform for film, video, animation, branded content and virtual production. It is not merely a prompt-to-video interface.

- LOUIS — Creative Director: creative intent, story, script, character bible, scene direction, shot design and continuity.
- JARVISER — Agent Orchestrator: task planning, specialist-agent delegation, provider/model routing, permissions, audit trail, retries and human approval.
- OLAMAQ — Runtime body: local/edge compute, memory, energy and security execution resources.
- AQUARELLE — Production environment: project workspace, media assets, generation workflows, editing, production management and delivery.
- TRAMPILLERA MEDIA — Parent ecosystem: shared identity, governance, infrastructure and distribution.

The human creator retains final creative authority and approves consequential operations.

## Logical architecture

1. Studio UX: projects, scripts, storyboards, characters/worlds, media vault, production desk, generation studio, video workbench and settings.
2. Creative context: versioned project brief, creative bible, character identity, wardrobe, props, locations, style references, chronology and scene/shot graph.
3. LOUIS layer: converts creative direction into structured briefs, scene plans, shot lists, prompts and review criteria.
4. JARVISER orchestration: task planner, agent registry, tool policy, provider arbitration, execution queue, retry policy, provenance and approval.
5. Media engines: image, video, audio, music, speech, upscale/restoration, compositing and continuity validation.
6. Model gateway: provider-neutral adapters with capability metadata, availability, latency, pricing, licence/terms, data handling and health checks.
7. Runtime/infrastructure: local OLAMAQ execution plus optional cloud providers, object storage, CDN, job workers, GPU compute and render pipeline.
8. MCP/API surface: an AQUARELLE MCP server based on the existing Model Context Protocol standard, plus scoped REST APIs.

## Model gateway contract

Each provider adapter should expose provider/model identifiers and version; capability tags; input/output formats and limits; region; secret reference (never credentials in project data); pricing, quota and estimated cost; latency and availability observations; documented licence, retention and training terms; and a health state.

Suggested health states: DISCOVERED, UNVERIFIED, AVAILABLE, DEGRADED, DISABLED, FAILED.

Routing optimizes task fit, quality, cost, speed, availability, rights and privacy. A fallback is valid only if the alternate adapter has been configured and tested. A model name in a catalogue is not evidence of integration.

Each execution should produce a receipt with request ID, selected route, timestamps, parameters, output references, cost if known and validation result.

## Core data objects

StudioProject, CreativeBible, Character, Location, Prop, Scene, Shot, Asset, GenerationJob, Timeline, Track, Clip, Provider, Model, Adapter, Task, Approval, ExecutionReceipt and ReleasePackage.

Objects need stable IDs, schema versions, timestamps, provenance and explicit ownership/permissions. Media binaries should be stored separately from project metadata; project export must remain portable.

## Production Graph and continuity

Every scene and shot should link to the assets and creative constraints it depends on. Continuity checks can compare character identity, wardrobe, props, location, lighting, camera language and chronology. Checks return evidence and confidence; they do not silently rewrite creative decisions.

## Infrastructure direction

- Current web hosting: Render service for the AQUARELLE web application.
- Object storage: S3-compatible storage is a future option; AWS S3 is a candidate, not a current connection claim.
- CDN/edge: Cloudflare and/or CloudFront are candidates subject to cost and architecture review.
- Google Cloud: Vertex AI and related compute are optional provider integrations, not assumed active.
- Compute: local OLAMAQ first where practical; GPU workers and cloud rendering later.
- Queues: durable background jobs for generation, media processing and rendering.
- Database: durable project metadata, job state, provider registry and audit records; browser localStorage is not the final multi-device persistence layer.

Avoid multi-cloud complexity until measured workload, latency, storage egress and provider coverage justify it.

## MCP and security

Use the standard Model Context Protocol. AQUARELLE may publish its own MCP server and tools. Enforce scoped credentials, per-tool permissions, read-only defaults where possible, explicit approval for paid generation/publication/deletion, rate limits, audit events and secret isolation. MCP connectivity does not itself imply that a tool is authorized or safe to execute.

## Implementation phases

1. Studio Core: stable project schema, export/import, creative bible, durable persistence and honest local/cloud status.
2. JARVISER Gateway: task contracts, provider registry, adapter interface, policy engine, audit and approvals.
3. First real engines: one verified image, video and audio integration with cost caps and output validation.
4. Production Graph: continuity, asset lineage, versions and collaboration.
5. Editor and rendering: real timeline semantics, proxy media, render queue, background workers and export.
6. MCP and 3D bridge: scoped external agent tools and Blender/Unreal/Unity workflows.

## Current implementation boundary

The current AQUARELLE interface contains studio navigation and experimental/local workflows. Some project/script/storyboard/camera data is saved in the current browser. Local media previews and timeline/editing workbench functions do not by themselves constitute cloud rendering or a finished NLE.

Do not describe these as production-ready until separately verified:
- Cloud project persistence and multi-user collaboration.
- Production-scale GPU rendering and render queue.
- Universal 100+/200+ model orchestration.
- AWS S3/CloudFront or Google Vertex AI connection.
- Full MCP server and external agent control.
- Full multilingual translation of all internal studio content.
- Unreal/Unity/Blender round-trip integration.

## Verification policy

Every claimed integration needs a repeatable test, observed request/response, output validation, cost/rights review and recorded timestamp. Mark a feature successful only after the real test passes. Preserve the distinction between UNVERIFIED and FALSE.

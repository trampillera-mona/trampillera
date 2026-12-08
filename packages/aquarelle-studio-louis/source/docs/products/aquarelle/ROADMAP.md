# AQUARELLE STUDIO — Delivery Roadmap

Roadmap order is a proposal. Each phase has an independent acceptance gate; dates and estimates are omitted until scope and infrastructure are measured.

## M0 — Repository and product foundation
- Dedicated feature branch.
- Product specification and architecture.
- Evidence-based feature register.
- Baseline source audit and dependency inventory.
- No changes to unrelated production modules.
**Exit:** source paths, existing implementation and deployment boundaries are known.

## M1 — Studio shell and project foundation
- Responsive LOUIS Creative Desk.
- Navigation and module shells.
- Project create/open/archive.
- Project metadata and lifecycle.
- Asset-library shell.
- Honest unavailable/coming-soon states.
**Exit:** project create/save/reload works with authorization and tests; no inert controls presented as working.

## M2 — Upload and persistent storage
- Audio/image/video uploads.
- Type/size validation and safe previews.
- Durable object storage adapter.
- Asset metadata, ownership, checksums and versioning.
- Download and deletion policy.
**Exit:** assets survive process restart and cannot be accessed by unauthorized users.

## M3 — Real AI provider gateway
- Provider/capability registry.
- Server-side credential configuration.
- Real provider integration for each released modality.
- Job queue, polling/webhooks, error handling and output ingestion.
- Cost/limit disclosure where available.
**Exit:** a real provider job produces a validated asset; disconnected providers are clearly unavailable.

## M4 — LOUIS creative director
- Project creative brief.
- Story development and script outline.
- Scene/shot breakdown.
- Storyboard generation.
- Character/world references.
- Continuity review and revision suggestions.
- Human approval before paid generation and publishing.
**Exit:** reproducible brief-to-production-plan workflow with stored versions and distinction between suggestion and execution.

## M5 — Media conversion and processing
- FFmpeg/FFprobe worker image.
- Job queue integration.
- MP4/MOV/GIF/AVI profiles based on actual codecs.
- Audio conversion profiles.
- Progress, cancellation and structured errors.
- Output probe/decode validation.
- Test fixtures and regression suite.
**Exit:** each advertised profile passes conversion and validation tests. Unsupported codecs are rejected clearly.

## M6 — Storyboard, animation and editing
- Interactive storyboard.
- Timeline model and persistence.
- Audio/video synchronization.
- Preview and render separation.
- Animation engine integrations.
- Render queue and export validation.
**Exit:** a sample project can be assembled, saved, rendered and reopened.

## M7 — Beauty & Fashion vertical
- Hair-style and colour concept workflows.
- Beauty/fashion image and video production.
- Salon campaign templates.
- Before/after workflow with consent.
- Brand rights and disclaimers.
- Social-format exports.
**Exit:** an end-to-end vertical workflow works with authorized source assets and connected engines.

## M8 — Creator and distribution ecosystem
- Creator profiles and portfolios.
- Collaboration permissions.
- Rights/provenance records.
- Publishing packages and destination adapters.
- Human approval and audit history.
- Commercial records only after payment integration.
**Exit:** an approved asset package can be published to a verified authorized destination and traced end to end.

## Cross-phase quality gates
Automated tests and security checks; no secrets in Git; reviewed and reversible database migrations; idempotent/observable background tasks; explicit costs and resource limits; no fake progress or confirmations; regression checks protect existing TRAMPILLERA resources; deploy only after explicit review and resource approval.

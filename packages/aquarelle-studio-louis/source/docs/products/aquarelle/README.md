# AQUARELLE STUDIO — LOUIS
## The Sun King of Cinema

**Status:** Product foundation specification.  
**Parent ecosystem:** TRAMPILLERA MEDIA.  
**Branch:** `feat/aquarelle-louis-atelje-integration`.

AQUARELLE STUDIO is a modular creative and audiovisual production environment. LOUIS is its specialist creative intelligence: director, story developer and production coordinator. The product covers the journey from an initial idea to a finished, reviewed and distributable audiovisual work.

> The world is your canvas. Cinema is your kingdom.

> NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

This directory is the source of truth for the product definition. It describes intended capabilities and implementation boundaries; it does not claim that planned capabilities are already implemented.

## Documents
- PRODUCT_SPEC.md — vision, users, workflows and module catalogue.
- ARCHITECTURE.md — service boundaries, data flow, workers and storage.
- PROJECT_DATA_MODEL.md — versioned project, script, scene, shot, storyboard and asset contracts.
- FEATURE_STATUS.md — evidence-based implementation status and acceptance criteria.
- INITIAL_AUDIT_2026-12-07.md — first source/deployment audit and immediate engineering priorities.
- ROADMAP.md — phased delivery and release gates.
- MEDIA_PIPELINE.md — FFmpeg conversion, rendering and validation.
- LOUIS_DIRECTOR.md — creative reasoning, direction and human approval.
- INTEGRATION.md — JARVISER, OLAMAQ, RIMA and Media ecosystem boundaries.
- SECURITY_AND_RIGHTS.md — privacy, access control, provenance and safe operations.

## Delivery principles
1. Keep this work isolated from unrelated production modules.
2. Do not describe a UI control as a working capability until its end-to-end operation has been tested.
3. Distinguish WORKING/VERIFIED, PARTIAL, DEMO, UI ONLY, NOT IMPLEMENTED, FAILED and NOT AUDITED.
4. Never fake AI output, progress, storage persistence, conversion or publication.
5. Run expensive generation and transcoding in background jobs.
6. Require explicit human approval for paid operations, rights-sensitive actions and publication.
7. Use provider adapters rather than hard dependencies on one AI vendor.
8. Separate source assets, project metadata, generated outputs and temporary job files.

**AQUARELLE creates. LOUIS directs. The author decides. TRAMPILLERA MEDIA distributes.**

# MAGOLAMAQ — AI Film & Digital World Production Studio

A multi-workspace production platform shell hosted as an isolated static module inside TRAMPILLERA.

## Platform workspaces
- Home — production control room and department shortcuts.
- Models — searchable/filterable catalog of image, video, audio, editing and 3D tools. Each model profile states that provider execution is not connected.
- Projects — create, open and delete local project records using browser localStorage.
- Workflows — choose a production template, add/remove steps and save workflow recipes locally. This is planning only; it does not execute provider jobs.
- Timeline Editor — existing browser-local experimental scene monitor, 2.5D camera, stereo preview, timeline and MediaRecorder export.
- Media Library — session-level image import and visual asset listing.
- Audio Studio — entry point to the existing procedural audio deck.
- 3D & Digital Worlds — department workspace with explicit integration status.
- Render Studio — export information and direct access to the existing local render/player.
- Store — provider and extension connection directory placeholder.

## Model catalog
The catalog contains a broad sample of current creative model families and tool categories, including video generation, image generation, speech/music/audio, video editing, upscaling, segmentation, camera control and 3D asset generation. Catalog entries are not proof of provider availability, licensing, API access, pricing or model version. All entries are marked NOT CONNECTED in this prototype.

## Operational truth
- No external AI provider API is configured by this module.
- The model detail panel is informational. Its generation action remains disabled.
- Workflow recipes are saved locally and are not executed.
- The general workspace Projects list remains browser-local. Production Desk projects use the MAGOLAMAQ Project Core API and PostgreSQL after an authenticated TRAMPILLERA admin sign-in.
- Imported media is session-local and is not uploaded to Render or persisted remotely.
- The Timeline Editor retains its browser-local Canvas/Web Audio/MediaRecorder experimental engine.
- No server-side rendering, GPU inference, full 3D reconstruction, or production AI generation is claimed.

## Existing local engine limitations
- Depth is heuristic, not AI depth estimation.
- 2.5D image projection is not full 3D reconstruction.
- Audio is procedural tonal ambience, not a full DAW, voice model or licensed music library.
- Export depends on browser MediaRecorder, canvas.captureStream, Web Audio and combined MediaStream support. Browser/device compatibility must be tested.
- Export is performed in real time and may be slow on low-powered devices.

## Character and video prototype boundaries
- AI Video Desk prepares source media, prompts and a portable job manifest. Manifest creation does not dispatch a worker or start neural inference.
- Local 2.5D render animates the source image plane with procedural camera/depth motion. It does not infer or independently animate the character.
- Character Rig is a manual landmark/rig blueprint. Landmark placement does not deform or animate source pixels.
- Puppet Composer animates manually supplied transparent PNG cutout layers. It does not extract body parts from a flattened image.
- Character Extraction is a browser adapter contract for a future segmentation worker. No segmentation model or worker endpoint is currently provisioned.
- Segmentation, alpha matting, background inpainting, pose estimation, rigging, motion generation and compositing are distinct production stages. One does not automatically provide the others.
- The accurate current capability status and next audit gates are recorded in [MAGOLAMAQ Consolidated Source Audit](../../../docs/architecture/MAGOLAMAQ_CONSOLIDATED_SOURCE_AUDIT_2026-12-21.md).

## Verification
- Existing project checks include JavaScript syntax and automated tests, but a full execution of the complete check suite was not performed in the 2026-12-21 consolidated source audit.
- Module source and deployment metadata were inspected; target-device browser acceptance remains outstanding.
- Deployment success alone does not prove in-browser playback, audio, export, model inference or output quality. Test on the target browser/device.

## Terra Trampillera Workspace shell
- Account-style workspace shell with responsive sidebar navigation.
- Home, Projects, Agents & Models, Workflows, Timeline Editor, Library, AI Videos, Downloads, Audio Studio, 3D & Worlds, Render Studio, Store, Subscription, Usage, Settings and FAQs.
- Library accepts image, video and audio files in the current browser session, with category filters, search and local album labels.
- Browser-local timeline exports are listed in AI Videos and Downloads for the current session.
- Subscription, provider credits and billing remain informational placeholders. The Production Desk Project Core reuses the existing TRAMPILLERA admin session; it does not create a separate MAGOLAMAQ identity system.
- Workspace settings, album names, project records and workflow recipes use browser localStorage. Imported media and rendered outputs use temporary browser object URLs and are not persistent cloud storage.

## Master studio specification
The full target architecture is documented in [MAGOLAMAQ Studio Master Specification](../../../docs/architecture/MAGOLAMAQ_STUDIO_MASTER_SPECIFICATION_v1.0.md). It defines the public portal, workspace surfaces, 20 production departments, department page contract, JARVISER agent network, model gateway, asset provenance, workflow graph, 12 UI templates, seven themes, FUI/HUD layers, data model, governance, operational states and five-phase roadmap. This is a design and implementation baseline; the operational truth and limitations above remain controlling for the currently deployed prototype.

## MAGOLAMAQ Project Core v0.3.1
- PostgreSQL migration: `0032_magolamaq_project_core.sql`.
- API: `/api/magolamaq/status`, `/api/magolamaq/projects`, and `/api/magolamaq/projects/:id`.
- All project API routes require the existing TRAMPILLERA administrator session. Sign in through `/control/` and return to the Production Desk.
- Project records contain a title, format, lifecycle status, JSON production document, version and timestamps.
- Updates use optimistic version checks. A concurrent edit returns HTTP 409 rather than silently overwriting another session.
- The Production Desk can create, list, open and save shared project documents. Script, character, location, shot and checklist records are included in the project document.
- Project data is stored in PostgreSQL; browser-local copies remain as a convenience and are not treated as proof of a successful cloud save.
- Media binaries, AI model execution, job queues, rendering workers and cross-user collaboration are not part of this milestone.
- The API writes project create/update audit events to the existing audit log.

## MAGOLAMAQ Model Center v1.0
- Adds a dedicated Video Model Center to the existing Generative Models workspace.
- Initial backend profiles: Wan 2.2, LTX-Video, FramePack, HunyuanVideo 1.5 and CogVideoX.
- Worker base URL and fallback preference are saved in this browser only.
- The endpoint check requests `/health`; a successful response confirms endpoint reachability only, not model loading or inference.
- Creates and exports a portable `magolamaq.video-job/v1` JSON manifest with prompt, model profile, duration, aspect ratio, resolution, FPS, seed and dispatch state.
- The exported manifest is not an executable ComfyUI workflow. A worker adapter and real model runtime are still required.
- No model weights, GPU worker, provider API, server-side queue or AI video rendering are installed or claimed by this milestone.
- Existing browser-local Timeline Editor, Media Library, Production Desk and Project Core are preserved.

## Hybrid Live Engine audit v1.0
- Audit and integration contract: [MAGOLAMAQ Hybrid Live Engine Audit](../../../docs/architecture/MAGOLAMAQ_HYBRID_LIVE_ENGINE_AUDIT_v1.0.md).
- The standalone extracted HTML is not yet checked into the repository; its reported capabilities are recorded as user-supplied findings pending source-level verification.
- The current repository `app.js` has a cancellation guard after MediaRecorder stop and before output Blob creation. Do not treat that as proof that the separate standalone HTML cancellation issue has been fixed.
- Hybrid Live Engine and AI Video Engine remain separate execution paths; no AI inference or GPU worker is claimed.

## Team training
Use the [MAGOLAMAQ Production Team Training Playbook](../../../docs/architecture/MAGOLAMAQ_PRODUCTION_TEAM_TRAINING_PLAYBOOK_v1.0.md) as the shared onboarding reference for human contributors and AI agents. It defines terminology, role responsibilities, pipeline selection, acceptance gates, evidence-based status reporting and task hand-off requirements.

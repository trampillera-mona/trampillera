# MAGOLAMAQ STUDIO — Consolidated Source Audit & Capability Register

**Audit date:** 2026-12-21  
**Repository:** trampillera-mona/trampillera  
**Branch:** main  
**Audited baseline:** bf57542afa31e8f837c6c542599602343973cc77  
**Live deployment observed:** dep-dckms1qvcj2c738sl6t0  
**Scope:** MAGOLAMAQ workspace shell, AI Video Desk, local render path, manual rig, puppet composer, character extraction adapter, project/model documentation and deployment metadata.

> This is a source-and-deployment baseline, not a complete browser/device acceptance test. Anything not exercised end-to-end remains UNVERIFIED.

## 1. Executive finding

MAGOLAMAQ currently has a substantial workspace shell and several independent browser-side prototypes. It does **not** yet have a connected end-to-end AI film generation pipeline. The correct next step is architecture consolidation, capability contracts, integration tests and GPU/model infrastructure planning—not adding more disconnected UI panels.

The current implementation contains useful foundations:
- a workspace shell and production navigation;
- a browser-local image/video preparation desk;
- a procedural Canvas/MediaRecorder 2.5D image animation path;
- a manual 2D landmark authoring panel;
- a local transparent-cutout puppet layer animator;
- a front-end adapter contract for a future segmentation worker;
- a model catalogue and portable job-manifest preparation;
- a broader MAGOLAMAQ master design specification and existing project-core documentation.

No source inspected in this pass establishes that neural video inference, segmentation inference, pose estimation, automatic rigging, inpainting, GPU rendering or persistent media storage is connected to the deployed MAGOLAMAQ workspace.

## 2. Evidence and operational baseline

### Confirmed from repository source
- The AI Video Desk is injected by `video-desk.js`.
- The source image selected in the desk is held as a browser File/object URL.
- The video job manifest records settings and explicitly marks the job as not dispatched, worker not configured and inference not verified.
- Local 2.5D export is a separate browser path. The prompt is stored in the manifest but is not interpreted by that renderer.
- Character Rig is manual landmark authoring and JSON export.
- Puppet Composer rotates uploaded transparent PNG cutout layers around manually configured pivots.
- Character Extraction is an API adapter; it does not contain segmentation weights or an inference runtime.
- The main workspace README explicitly describes model catalogue, local workflows, local media and local render limitations.
- The app package declares Node.js >=22 and has a large check/test script. A complete execution of that suite was not performed in this audit session.

### Confirmed from Render metadata
- Service: `trampillera`, service ID `srv-dc1g90cs728c73cc019g`.
- Region: Frankfurt; plan: Free; root directory: `app/`; runtime: Docker.
- Branch: `main`; automatic deploy: disabled.
- Deployment `dep-dckms1qvcj2c738sl6t0` was reported as `live`, built from `bf57542afa31e8f837c6c542599602343973cc77`.
- A live deployment means the service accepted the deployment. It does not certify browser interactions, model inference, output quality or GPU availability.

## 3. Capability register

Status meanings:
- **IMPLEMENTED** — source contains the described function.
- **LOCAL / EXPERIMENTAL** — browser-side function, with device/browser constraints.
- **ADAPTER ONLY** — integration contract exists; external service is absent.
- **DESIGN ONLY** — documented target, not a working runtime.
- **NOT CONNECTED** — no verified provider or execution path.
- **UNVERIFIED** — evidence is insufficient to claim success.

| Area | Current status | Evidence / limitation |
|---|---|---|
| Workspace shell and navigation | IMPLEMENTED | Existing HTML/CSS/JS shell |
| Local media selection and preview | LOCAL / EXPERIMENTAL | Browser File and object URLs; no durable cloud upload |
| Model catalogue | DESIGN / CATALOG | Entries do not prove API access, weights, licensing or availability |
| Video job manifest | IMPLEMENTED | JSON preparation only; not an executable workflow |
| GPU job dispatch | NOT CONNECTED | No confirmed worker, queue or artifact storage |
| Text-to-Video | NOT CONNECTED | Prompt is not sent to a model |
| Neural Image-to-Video | NOT CONNECTED | No neural inference in the local renderer |
| Local 2.5D image animation | LOCAL / EXPERIMENTAL | Procedural depth/parallax and browser recording |
| Automatic character segmentation | ADAPTER ONLY | Worker endpoint and model are not provisioned |
| Background removal / alpha matting | NOT CONNECTED | No inference model connected |
| Background reconstruction / inpainting | NOT CONNECTED | No plate reconstruction service |
| Manual character landmarks | IMPLEMENTED / MANUAL | User places points; no automatic pose inference |
| Automatic pose estimation | NOT CONNECTED | No pose model |
| Character rig deformation | NOT IMPLEMENTED | Landmark JSON is not a deformation solver |
| Puppet layer animation | LOCAL / EXPERIMENTAL | Requires manually prepared transparent PNG layers |
| Motion transfer / performance capture | NOT CONNECTED | No driving-video pipeline |
| Audio generation / phoneme lip sync | NOT CONNECTED | Procedural audio is not neural voice/music generation |
| Browser WebM export | LOCAL / EXPERIMENTAL | Depends on browser MediaRecorder support |
| MP4/MOV/GIF transcoding | NOT VERIFIED | UI format choices do not establish encoders |
| Cloud media storage | NOT CONNECTED in this module | No verified asset upload/retention pipeline |
| Shared production project metadata | PARTIAL / EXISTING CORE | PostgreSQL project core exists; media binaries and render jobs are separate |
| End-to-end AI film workflow | NOT IMPLEMENTED | No proven continuous execution chain |

## 4. Source-level findings by component

### 4.1 AI Video Desk — `app/public/magolamaq-lab/video-desk.js`
Responsibilities:
- image input and local preview;
- prompt and negative prompt;
- model profile and generation parameters;
- source/output monitor;
- local 2.5D render control;
- JSON job manifest creation.

Boundaries:
- source image remains local until a future upload adapter exists;
- manifest creation is not job dispatch;
- Text-to-Video is not executed;
- the prompt does not control local 2.5D motion;
- delivery format options must not be shown as confirmed encoder support.

### 4.2 Local renderer — `app/public/magolamaq-lab/app.js`
The local renderer is a browser Canvas/MediaRecorder path. It is suitable for testing camera motion, parallax and a lightweight preview. It is not a neural video generator and does not understand character anatomy. A full source image can move as one image plane even when the character inside it appears stationary.

Required future separation:
- keep this renderer as a clearly named local preview tool;
- do not present it as the same execution mode as neural video generation;
- test export, cancellation, audio tracks and browser support on target devices.

### 4.3 Character Rig — `character-rig.js`
The module creates manually positioned landmarks and exports a rig blueprint. The points do not yet drive mesh deformation, skeletal skinning, optical flow or pixel warping. It is an authoring input for a future animation system, not a functioning character animator.

### 4.4 Puppet Composer — `puppet-composer.js`
The module draws transparent PNG layers on Canvas and rotates each layer around a configured pivot. It can demonstrate articulated motion only after the user supplies cutout assets. It does not segment the original image, infer joints, repair hidden pixels or preserve complex anatomy automatically.

Integration gap: no confirmed automated path currently takes a segmentation result, converts it into layered body parts, places pivots, and sends those layers into Puppet Composer.

### 4.5 Character Extraction — `character-extraction.js`
The module expects:
- `GET /health` returning a loaded-model declaration;
- `POST /segment` accepting multipart image input and a foreground task;
- a foreground image and mask, with optional background plate.

The worker and model are not provisioned. The panel is an adapter contract only.

Quality and reliability issues to resolve before production:
1. Rename `EXTRACTION VERIFIED` to a statement such as `ARTIFACTS RECEIVED · DECODED`. Decoding does not prove correct segmentation.
2. Add request timeout and cancellation via AbortController.
3. Validate response schema, MIME type, dimensions, file size and image origin.
4. Distinguish model health, inference completion, artifact decoding and human-approved visual quality.
5. Add a mask preview with alpha/overlay inspection and before/after comparison.
6. Add retry/error classification and worker request IDs.
7. Define authentication, CORS, upload limits, retention and privacy controls.
8. Treat background reconstruction as a separate optional capability with its own status.
9. Do not pass worker-provided URLs to the browser without an explicit allowlist and security design.
10. Add automated tests for malformed responses, timeouts, empty files, unsupported image types and failed image decoding.

## 5. Correct production pipeline

A single flat image cannot be turned into a reliable articulated character merely by drawing joint markers over it. A viable character-animation pipeline must handle separate technical tasks:

1. **Asset intake** — validate source, dimensions, colour profile, provenance and rights.
2. **Object selection** — identify the intended character/object, including user click, box, text or mask prompt.
3. **Segmentation** — produce a pixel mask for the selected object.
4. **Matting** — refine hair, fur, translucent edges and alpha.
5. **Scene reconstruction** — create a clean background plate where the character was removed; this is inpainting/reconstruction, not segmentation.
6. **Pose/landmark inference** — estimate body joints, face landmarks or a suitable character skeleton.
7. **Rigging** — build a 2D/3D deformation structure and bind image/mesh regions to it.
8. **Motion source** — keyframes, procedural animation, pose sequence, driving video or a generative video model.
9. **Deformation and occlusion** — solve joints, mesh warping, hidden regions and foreground/background ordering.
10. **Render and composite** — combine character, reconstructed scene, camera, lighting, effects and audio.
11. **Quality control** — inspect identity, anatomy, temporal stability, edges, occlusion, flicker and scene continuity.
12. **Delivery** — encode a real supported format, validate the file and store its provenance.

These stages are not interchangeable:
- segmentation is not rigging;
- matting is not inpainting;
- pose detection is not motion generation;
- a rig blueprint is not an animated character;
- a successful HTTP request is not proof of good visual output.

## 6. Two production modes

### MODE A — Character-aware animation
Use when the character must retain identity and be independently controlled, reused or animated repeatedly.

Typical chain:
source → segmentation/matting → background plate → pose/landmarks → rig/deformation → motion → compositing → QC.

Best suited to repeatable mascots, recurring characters, controlled performances and reusable assets. It is technically demanding, especially for single-image sources with hidden body regions.

### MODE B — Cinematic generative video
Use when the goal is a cinematic shot rather than a reusable articulated character asset.

Typical chain:
source/reference + prompt + motion/camera controls → video model → generated frames → temporal/identity QC → edit and finish.

This path may animate the character and environment together without exposing a reusable rig. It can be more practical for one-off cinematic shots, but may introduce identity drift, anatomy changes or temporal inconsistencies.

MAGOLAMAQ should support both as explicitly separate modes. The user must be able to choose which output is required before the workflow starts.

## 7. Research and model evaluation rules

Do not choose a model from its name or a demo video alone. For every candidate, record:
- official repository/provider and exact model version;
- task: segmentation, matting, pose, inpainting, motion transfer or video generation;
- input/output contract and supported formats;
- weights and GPU/VRAM requirements;
- speed, resolution and temporal limits;
- licence and commercial-use conditions;
- hosting options and operational cost;
- security, data retention and privacy implications;
- reproducible test result on the same MAGOLAMAQ reference set.

Candidate families for controlled evaluation (not yet selected or connected):
- promptable image/video segmentation: SAM-family models;
- alpha matting/background removal: BiRefNet/U2-Net-family and comparable models;
- pose/landmarks: dedicated human pose and face-landmark models;
- background plate: inpainting models;
- cinematic generation: Wan, LTX-Video, HunyuanVideo and other current supported systems;
- motion transfer: performance-driven character animation systems.

A candidate is not approved until licence, hardware, output quality and reproducibility are reviewed.

## 8. Integration architecture target

Recommended separation of responsibilities:

- **MAGOLAMAQ UI:** creative controls, preview, review and approvals.
- **JARVISER CORE:** task orchestration, agent assignment, permissions, evidence and audit.
- **Model Gateway:** provider-neutral model contracts, credentials, version pinning and capability registry.
- **GPU Worker:** isolated inference and rendering runtime; never run heavy video inference inside the Render Free web process.
- **Job Queue:** durable job state, retries, cancellation and worker leases.
- **Asset Storage:** source, intermediate and output files with version IDs, checksums and retention.
- **PostgreSQL:** project metadata, job records, asset metadata, approvals and provenance; not the large binary store.
- **Render/Delivery:** encoding, validation, preview and download URLs.
- **Observability:** real progress events, logs, timings, hardware metrics, model versions and failure reasons.

Every job should have a durable ID, project ID, input asset IDs, model/runtime version, parameters, worker ID, timestamps, progress events, output asset IDs, validation report and final status.

## 9. Training and team hand-off

The training playbook is maintained in:
[`MAGOLAMAQ_PRODUCTION_TEAM_TRAINING_PLAYBOOK_v1.0.md`](MAGOLAMAQ_PRODUCTION_TEAM_TRAINING_PLAYBOOK_v1.0.md).

Every human or AI agent must:
- identify the exact production task before choosing a model;
- state inputs, outputs, dependencies and failure conditions;
- separate facts from assumptions;
- never claim an integration is live based only on a UI element or health endpoint;
- attach evidence to every VERIFIED status;
- preserve original source assets and version history;
- respect model licences, source rights, privacy and user approval;
- escalate unknowns rather than fabricate results.

## 10. Test and acceptance plan

### Source and contract tests
- syntax checks for every MAGOLAMAQ script;
- module load/order and duplicate-ID checks;
- API schema and error-path tests;
- request timeout/cancel tests;
- job manifest schema validation;
- file upload validation;
- security checks for remote URLs, CORS and authentication.

### Visual acceptance tests
Use a fixed reference set containing:
- full-body human on clean background;
- human with hair/fur and complex edges;
- two overlapping people;
- mascot/creature with non-human anatomy;
- character with partially hidden limbs;
- low-resolution or compressed source;
- transparent PNG cutout layers.

Score:
- foreground completeness;
- edge quality and halo;
- identity preservation;
- background reconstruction;
- joint/pose accuracy;
- motion stability;
- occlusion correctness;
- temporal flicker;
- export integrity.

### End-to-end acceptance
A feature is VERIFIED only after a real source asset passes through the intended live worker, returns actual output, is decoded, visually reviewed, and the resulting file is validated and retrievable.

## 11. Audit limitations and next work

Not completed in this pass:
- full repository checkout and execution of the complete `npm run check` suite;
- live browser tests on Android and desktop;
- GPU worker provisioning or inference;
- current licence/VRAM/cost comparison for candidate models;
- exhaustive review of every MAGOLAMAQ file and every master-specification section;
- end-to-end upload, queue, inference, storage and download test.

Next audit stages:
1. inspect all MAGOLAMAQ source files and integration points;
2. run complete project checks in a reproducible Node 22 environment;
3. perform Android/desktop browser acceptance tests;
4. build a model comparison matrix from official current sources;
5. approve one small segmentation/matting experiment and one cinematic video experiment;
6. define GPU worker, queue and storage contracts;
7. only then implement the next production milestone.

## 12. Release rule

**NO SIMULATED SUCCESS. UNVERIFIED ≠ FALSE.**

Allowed states:
- CONCEPT
- DESIGN
- PROTOTYPE
- LOCAL / EXPERIMENTAL
- ADAPTER ONLY
- CONNECTED
- INFERENCE RUN
- OUTPUT RECEIVED
- QUALITY REVIEWED
- VERIFIED

Do not collapse these states into a single green “ready” badge.


## 13. Current technology research update — 2026-12-21

This section records current primary-source findings reviewed after the source audit. It is a shortlist for controlled evaluation, not a selection or integration approval.

### Promptable object segmentation

- **Meta SAM 2** supports click, box or mask prompts on images and video. Its video predictor uses session memory to track the selected object across frames and accepts correction prompts on later frames. This is a strong open research/runtime candidate for interactive object selection and video mask propagation. Official overview: https://ai.meta.com/SAM2/ ; official code and checkpoints: https://github.com/facebookresearch/sam2 .
- **Meta SAM 3.1 via Meta Model API** is documented as supporting noun-phrase prompts as well as boxes, points and masks, returning boxes and masks and following objects through video. This is a hosted API path, not the same deployment model as self-hosting SAM 2. It must be evaluated for API access, pricing, data handling, latency and commercial terms before adoption. Official documentation: https://dev.meta.ai/docs/sam/overview .

Decision: test SAM 2 as a self-hosted interactive segmentation candidate and SAM 3.1 as a separate managed-API candidate. Do not treat either as a character rigging or animation solution.

### Image alpha matting / background removal

- **BiRefNet v1** has an official implementation under MIT and is a relevant baseline for high-resolution dichotomous image segmentation/background removal. Repository: https://github.com/ZhengPeng7/BiRefNet .
- **BiRefNet-V2** documents commercial use subject to both MIT and the embedded DINOv3 license. Its authors note that the currently released weights are benchmark-focused and that general-purpose background-removal weights are not yet the main ready-to-use release. Repository and licence explanation: https://github.com/ZhengPeng7/BiRefNet-V2 .
- **BRIA RMBG 2.0** is a smaller/faster background-removal model; the Hugging Face model card labels the weights CC BY-NC 4.0 and says commercial use requires a separate agreement or appropriately licensed API route. Model card: https://huggingface.co/briaai/RMBG-2.0 .
- **BRIA RMBG 3.0** is a newer, higher-quality candidate for difficult hair/fur/transparency edges, but its self-hosted weights are non-commercial absent a separate agreement. BRIA documentation states a 32 GB+ NVIDIA GPU requirement for self-hosting and distinguishes it from the smaller/faster RMBG 2.0. Official docs: https://docs.bria.ai/self-hosted/rmbg-3 ; model repository: https://github.com/Bria-AI/RMBG-3.0 .
- **BRIA VRMBG 3.0** is a video matting candidate where temporal consistency matters, but the model card states commercial use requires a BRIA agreement and it is not currently described as open source. Model card: https://huggingface.co/briaai/VRMBG-3.0 .

Decision: for the first still-image comparison, test BiRefNet v1 against a legally usable alternative on the same images. Evaluate RMBG 2.0/3.0 only after licence and hosting route are decided. For video matting, keep VRMBG 3.0 as a research candidate pending access and commercial terms. Do not silently use non-commercial weights in a commercial TRAMPILLERA product.

### Motion-driven character animation

- **Runway Act-Two** accepts a driving performance video plus a character image or video and transfers movement, speech and expression. With a character image it can transfer body/hand gestures and add environmental motion. The official page currently documents a web workflow, supported durations up to 30 seconds, 24 fps and plan/credit constraints. This is a hosted performance-transfer path, not an open local rigging component. Official guide: https://help.runwayml.com/hc/en-us/articles/42311337895827-Performance-Capture-with-Act-Two .

Decision: include Act-Two in a hosted-service benchmark for character performance transfer, including a non-human mascot test. Review cost, data retention, plan access and rights before production use.

### Controllable generative video

- **ComfyUI Wan 2.2 Fun Control** can condition video generation on control streams such as Canny edges, depth, OpenPose, MLSD and trajectories. The official workflow documentation describes paired high-/low-noise 14B models and optional accelerated LoRAs; this is a full video-generation pipeline, not just a pose detector. Official guide: https://docs.comfy.org/tutorials/video/wan/wan2-2-fun-control ; workflow: https://comfy.org/hub/workflows/wan-2-2-14b-fun-control-67a816af8a73/ .
- **LTX-2.5 Image-to-Video** documentation describes a ComfyUI workflow that conditions generation on a source image and prompt, generates synchronized audio/video, then upscales and refines. The documented starting workflow uses 768×512 base dimensions, 97 frames at 24 fps (about four seconds), and warns that higher resolution and duration increase VRAM requirements. Official guide: https://docs.ltx.io/open-source-model/usage-guides/image-to-video/ .

Decision: include Wan 2.2 Fun Control and LTX-2.5 I2V in the cinematic-generation benchmark. Do not assume they can run on the existing Render Free web service. Benchmark on a dedicated GPU worker or a hosted provider.

### Research caveats

- Vendor benchmark claims are vendor-reported and must be independently tested on MAGOLAMAQ's fixed reference set.
- Licence statements must be rechecked at procurement/release time and matched to the exact weights, API endpoint and intended commercial use.
- Model versions, API prices, plan availability, hardware requirements and terms can change.
- A strong segmentation mask is still only one input to a character animation workflow; hidden geometry, anatomy, rigging, motion and compositing remain separate problems.


## 14. Repository CI result observed during this audit

GitHub Actions run `50869451533` (workflow run #2090, push event for commit `91ffa9797382f4b7f4b92323dc4897576f33d579`) completed with **failure** in the repository-wide `Static checks and source preservation` step.

The captured failing suite was `scripts/luximmo-platform-foundation.test.mjs`:
- Eurostat adapter test expected a request for `geo=RS`, but the current adapter rejects RS with `EUROSTAT_GEO_NOT_ALLOWED` because RS is absent from its allowlist.
- OSM adapter test mock provides `json()` only, while the implementation reads `response.text()`; the test then falls through the configured Overpass endpoints and reports `response.text is not a function`.

Observed result in that test file: 16 tests, 14 passed, 2 failed. This is a repository-wide LUXIMMO test failure, not evidence of a MAGOLAMAQ-specific failure. It nevertheless blocks the overall CI workflow and should be resolved in a separate scoped change after confirming the intended Eurostat geography policy and updating the OSM test fixture to match the Fetch Response contract.

The CI run stopped before later Compose/build/PostgreSQL integration steps, so those stages were skipped. Do not describe the full repository verification as passed.

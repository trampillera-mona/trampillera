# MAGOLAMAQ Research Lab v1.0
## Reproducible Character Extraction & Motion Benchmark

**Date:** 2026-12-21  
**Repository:** trampillera-mona/trampillera  
**Status:** DESIGN / RESEARCH PROTOCOL — no model is connected by this document.  
**Owner:** MAGOLAMAQ Technical Direction  
**Rule:** NO SIMULATED SUCCESS. A UI state, health endpoint, API response, or decoded file is not proof of visual quality.

---

## 1. Mission

Determine, with repeatable tests, which technologies can:

1. isolate a chosen character from a flattened image;
2. produce a usable alpha matte and mask;
3. reconstruct the background after extraction;
4. estimate pose and support controllable deformation;
5. transfer a performance or generate a controlled motion sequence;
6. preserve character identity and deliver a valid video artifact.

The lab must distinguish these tasks. No single segmentation result is to be described as rigging or animation.

## 2. Two production tracks — never conflate them

### Track A — Character-aware animation

For reusable characters, mascots, repeatable performances and independent control:

Source image → subject selection → segmentation → alpha matting → background plate/inpainting → pose/landmarks → rig/mesh binding → deformation or motion transfer → compositing → encode → visual QA.

### Track B — Generative cinematic Image-to-Video

For one-off cinematic shots where the model may reinterpret the whole scene:

Source image → prompt/action/camera brief → image-to-video model → controlled variants → identity/anatomy/temporal QA → edit/finish → encode.

Track B does not require pixel extraction. It may be the better answer for a single cinematic shot, but it does not guarantee precise independent control of a reusable character.

## 3. Candidate technology matrix

Candidates are hypotheses to benchmark, not approved dependencies.

| Candidate | Task | Execution type | What it can establish | What it cannot establish alone |
|---|---|---|---|---|
| Meta SAM 3.1 | Concept/point/box/mask segmentation and video tracking | Hosted API | Candidate masks and object tracks | Matting quality, background repair, rigging |
| Meta SAM 2 | Promptable image/video segmentation with interactive corrections | Self-hostable research model / demo | Interactive masks and temporal object tracking | Rigging or character animation |
| BiRefNet / RMBG family | Foreground segmentation and alpha refinement | Model/runtime dependent | Foreground cutout quality | Anatomical parts or hidden pixels |
| rembg model variants | Background removal baseline | Local Python/CLI/service | Fast baseline transparent cutout | High-end temporal consistency or body-part separation |
| Pose estimator (select after survey) | Joint/landmark estimation | Local or hosted | Candidate skeletal landmarks | Correct rig topology or motion by itself |
| Inpainting model (select after survey) | Background reconstruction | Local or hosted | Plausibility of removed-region fill | Recovery of the true unseen background |
| Wan 2.2 Fun Control | Video generation guided by pose/depth/edge control video | GPU workflow / ComfyUI | Controllable generated motion | Pixel-preserving character identity |
| Runway Act-Two | Performance transfer to a character image/video | Hosted service | Practical motion/gesture/expression transfer | Local self-hosting or guaranteed exact identity |

Primary references:
- SAM 2: https://ai.meta.com/sam2/
- SAM 3.1 segmentation: https://dev.meta.ai/docs/sam/segmenting
- SAM 3.1 model/API overview: https://dev.meta.ai/models/sam-3-1
- Wan 2.2 Fun Control workflow: https://comfy.org/hub/workflows/wan-2-2-14b-fun-control-67a816af8a73/
- Runway Act-Two guide: https://help.runwayml.com/hc/en-us/articles/42311337895827-Performance-Capture-with-Act-Two

Before any commercial deployment, record exact model revision, code revision, provider terms, licence, attribution obligations, commercial-use rights, data retention, and whether source media leaves our infrastructure. Do not infer licensing from a model name or a demo page.

## 4. Controlled test corpus

Create a small, rights-cleared corpus. Do not use private or third-party images without permission.

Minimum set:
- T01: single human, full body, clean contrast, neutral pose;
- T02: human with fine hair/strands and soft edges;
- T03: mascot / stylized non-human character;
- T04: character overlapping a foreground object;
- T05: low contrast between character and background;
- T06: complex background with texture and shadows;
- T07: transparent or reflective accessories, if relevant;
- T08: source with a partially occluded limb;
- T09: a short, consented driving-performance video for motion-transfer tests.

For each asset record: asset ID, creator/source, permission, SHA-256, dimensions, color profile, format, subject description, expected target mask, known occlusions, and permitted processing.

Keep one untouched original. Derivatives must have explicit version IDs.

## 5. Test protocol

### Experiment A — object segmentation
Run the same still images through SAM 3.1 and SAM 2 where available.
- Use a text prompt where supported.
- Use the same positive/negative point or box prompts for interactive comparison.
- Save raw mask, overlay, selected object ID, request/model version, latency and error.
- Record whether manual correction was needed and how many corrections.

### Experiment B — foreground matting
Run the same images through at least two licensed/available matting candidates.
- Save alpha as an 8-bit or higher grayscale image.
- Inspect hair, fur, thin appendages, translucent edges, shadows and holes.
- Compare against a manually reviewed reference mask where available.

### Experiment C — background reconstruction
For every approved foreground cutout, test:
1. no reconstruction (transparent output);
2. simple background plate from an independently supplied clean plate;
3. inpainting of the removed subject region.

Do not describe inpainting as recovery of the true background. Score visual plausibility and visible artifacts.

### Experiment D — pose and rig feasibility
- Estimate landmarks on T01/T03.
- Compare predicted points with manually reviewed landmarks.
- Record missing/ambiguous joints and confidence where supplied.
- Test whether a rig can deform the actual image/mesh, not merely display joint markers.
- Record hidden-area requirements and any manual cutout work.

### Experiment E — motion paths
Use the same approved character reference and the same action brief:
- Path A: performance transfer (e.g. Act-Two candidate);
- Path B: pose/depth-controlled generation (e.g. Wan 2.2 Fun Control);
- Path C: conventional 2D puppet only when transparent body-part layers exist.

Keep prompts, driver video, duration, aspect ratio and review criteria fixed. Do not compare unrelated prompts or different source assets as if they were controlled tests.

## 6. Scoring rubric

Score each dimension from 0 to 5. A score without an artifact and reviewer note is invalid.

| Dimension | 0 | 3 | 5 |
|---|---|---|---|
| Subject completeness | Wrong/missing subject | Main subject mostly present | All intended parts retained |
| Edge quality | Severe holes/halos | Usable with visible defects | Clean fine edges |
| Mask leakage | Major background included | Minor leakage | No material leakage |
| Background quality | Broken/obvious holes | Plausible but imperfect | Clean and perspective-consistent |
| Identity preservation | Character changes | Recognisable with drift | Stable defining traits |
| Anatomy/deformation | Broken | Some artifacts | Plausible and coherent |
| Temporal stability | Flicker/drift | Occasional artifacts | Stable across frames |
| Motion controllability | No control | Partial control | Action follows intended direction |
| Delivery integrity | File invalid | Plays with limitations | Correct container/codec/duration/dimensions/FPS |
| Reproducibility | Cannot repeat | Partial record | Same inputs/settings reproduce comparable result |

Also record:
- wall-clock time;
- GPU type and VRAM, or hosted provider;
- peak memory if available;
- cost per image / second / job;
- retries and failure category;
- human correction time;
- licence/privacy status.

Do not collapse all scores into one average until hard blockers are applied. A model that violates rights or cannot return retrievable outputs is not eligible regardless of visual score.

## 7. Acceptance gates

- G0 Source and rights cleared.
- G1 Input validated and immutable original preserved.
- G2 Model invocation actually occurred; provider/model/version and request ID recorded.
- G3 Output artifact received, decoded, dimensions and MIME verified.
- G4 Visual quality reviewed against the rubric by a human.
- G5 Reproduction test completed on the same inputs/settings.
- G6 Operational, privacy, security, licensing and cost review approved.

Only G6 may be marked **VERIFIED FOR APPROVED USE**. A successful health check is only CONNECTED. A successful inference is only INFERENCE RUN. A decoded image is only OUTPUT RECEIVED.

## 8. MAGOLAMAQ integration target

Do not build another disconnected panel. The existing Character Extraction UI is an adapter prototype and should eventually call a versioned worker contract.

Target logical services:
- Asset Intake & Provenance;
- Segmentation Provider Adapter;
- Matting Provider Adapter;
- Background Reconstruction Adapter;
- Pose & Landmark Adapter;
- Rig/Deformation Engine;
- Motion Generation/Transfer Adapter;
- Compositor & Encoder;
- Job Orchestrator, queue and artifact storage;
- Quality Review & Evidence Registry.

Each job must have a stable job ID, project/shot IDs, immutable source asset reference, model/provider/version, parameters, status transitions, timestamps, artifact references, cost/resource metrics, error details and reviewer decision.

The Render web service must not be treated as a GPU worker. Keep web/API control plane, GPU execution plane, and object storage as separate deployable concerns.

## 9. Current MAGOLAMAQ baseline and known blockers

As of 2026-12-21:
- Local 2.5D Canvas/MediaRecorder is a browser-local camera/parallax experiment.
- Character Rig is manual landmark authoring; it does not deform pixels.
- Puppet Composer animates manually supplied transparent PNG layers.
- Character Extraction is an API adapter; no segmentation worker/model is provisioned.
- Model catalogue and job manifest do not prove provider access or inference.
- No verified GPU queue, persistent media artifact store, inpainting, automatic pose, automatic rigging or end-to-end neural video pipeline is established.

Keep the existing tools, but label them according to their actual capability. Do not delete working prototypes until a replacement passes acceptance.

## 10. Immediate sequence

1. Obtain 6–9 rights-cleared test assets and one short consented driver video.
2. Create ground-truth masks for a subset (manual reference, reviewed by a second person).
3. Run SAM 3.1 hosted trial and SAM 2 baseline on the same images.
4. Run two matting candidates on the same images.
5. Review outputs side by side and fill the score sheet.
6. Only then choose a GPU/runtime path and estimate infrastructure.
7. Integrate one winning segmentation/matting adapter behind a stable contract.
8. Re-run acceptance gates before enabling the feature in production.

No paid API call, GPU deployment, external upload, or production UI change is authorised by this research plan alone.

## 11. Training assignment for every team member / AI agent

Before implementation, each participant must:
1. explain the difference between segmentation, matting, inpainting, pose estimation, rigging, deformation and motion transfer;
2. identify which production track fits a given creative brief and why;
3. inspect one mask and one alpha matte and report distinct defects;
4. identify a licence/privacy blocker from a model card or provider terms;
5. produce a benchmark record with source IDs, exact settings, output references and reviewer notes;
6. refuse to mark VERIFIED without passing all acceptance gates.

Training completion is recorded per person/agent, not assumed from reading this document.

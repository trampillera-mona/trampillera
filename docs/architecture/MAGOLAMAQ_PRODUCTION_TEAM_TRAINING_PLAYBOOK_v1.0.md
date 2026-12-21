# MAGOLAMAQ PRODUCTION TEAM — Training & Operating Playbook v1.0

**Purpose:** Give human contributors and AI agents a shared, technically accurate understanding of the MAGOLAMAQ production pipeline before implementation work begins.

**Status:** Training baseline. It is not evidence that the described future systems are already connected.

## 1. Shared operating doctrine

1. Understand the creative goal before selecting a tool.
2. Separate creative intent from technical execution.
3. Define the input and expected output before starting a task.
4. Use the least complex workflow that can meet the quality requirement.
5. Preserve the source, intermediate files and versions.
6. Report real progress, not invented percentages.
7. Never equate an interface control with a working integration.
8. Never equate a successful health check with successful inference.
9. Never equate a decoded image with a visually correct result.
10. Record the model, version, settings, licence and provenance for every approved output.

## 2. Production vocabulary everyone must use correctly

| Term | Meaning | Does not mean |
|---|---|---|
| Segmentation | Pixel-level mask for an object/region | A skeleton or animation |
| Matting | Refined foreground alpha, especially difficult edges | Background reconstruction |
| Inpainting | Synthesising/reconstructing missing or removed image regions | Extracting a character |
| Pose estimation | Estimating body joints or landmarks | Generating motion |
| Rigging | Creating a controllable skeletal/mesh structure and bindings | Merely drawing joint dots |
| Deformation | Moving image/mesh regions according to a rig | Rendering a new performance automatically |
| Motion transfer | Applying motion from a driver/performance to a target | Guaranteed identity preservation |
| Image-to-Video | Generating a video conditioned on an image and other controls | Simple camera movement over a still |
| Text-to-Video | Generating a video from text and optional conditions | A saved prompt or job manifest |
| Compositing | Combining visual layers into a shot | Video encoding |
| Encoding | Writing a playable file in a supported codec/container | Proof that the content is visually correct |
| Quality control | Reviewing technical and creative acceptance criteria | A successful API response |

## 3. Roles and responsibilities

### Director / Creative Director
- defines the intended scene, performance, emotional tone and visual continuity;
- decides whether the requirement is reusable character animation or one-off cinematic generation;
- approves character identity, acting, camera and final shot;
- does not assume a model can perform an action until tested.

### Producer / Production Manager
- owns scope, schedule, dependencies, resource allocation and approval gates;
- tracks assets, versions, rights and delivery requirements;
- separates prototype milestones from production-ready milestones;
- does not mark a task complete without acceptance evidence.

### AI Technical Director
- translates the creative brief into a technical pipeline;
- selects model candidates based on task, quality, hardware, licence and cost;
- defines input/output schemas and failure handling;
- records reproducible benchmark settings;
- rejects unsupported capability claims.

### Computer Vision / Segmentation Specialist
- evaluates object selection, masks, alpha mattes and edge quality;
- distinguishes segmentation from matting and background reconstruction;
- tests difficult hair/fur, transparent edges, overlaps and occlusions;
- provides masks and confidence/quality diagnostics, not claims of automatic rigging.

### Character / Animation Specialist
- validates anatomy, landmarks, rig topology, deformation and motion;
- defines pivots, weights, joints, mesh regions and hidden-area requirements;
- checks identity and temporal consistency;
- explains when a single still lacks enough information for plausible movement.

### Compositing / VFX Specialist
- handles clean plates, inpainting, layer order, shadows, edges, lighting and integration;
- checks for holes, halos, ghosting and mismatched perspective;
- maintains source and intermediate plates.

### Render / Infrastructure Engineer
- owns GPU worker runtime, job queue, storage, codecs, monitoring and retries;
- records actual hardware, memory, time and failure reasons;
- separates web application hosting from GPU inference;
- validates every output file and its retrieval path.

### QA / Rights & Provenance Reviewer
- checks visual quality, reproducibility, file integrity and metadata;
- verifies source rights, model licences and commercial-use terms;
- reviews privacy, retention and third-party transfer;
- can block release when evidence or rights are missing.

### JARVISER Orchestrator / AI Agents
- routes tasks to approved specialist agents and tools;
- passes versioned job contracts and project context;
- records tool calls, results, uncertainty and evidence;
- never invents a model connection, render result, progress state or licence.

## 4. Decision tree: choose the correct animation path

### Question A — Must the character be independently controlled and reusable?
If yes, choose **Character-aware animation**:
1. isolate the character;
2. refine the alpha;
3. reconstruct the background if needed;
4. estimate or manually author pose/landmarks;
5. rig and bind image/mesh regions;
6. create or transfer motion;
7. solve occlusion and deformation;
8. composite and inspect.

If no, and the goal is a cinematic one-off shot, evaluate **Generative Image-to-Video**:
1. prepare a clean reference image;
2. define subject action and environmental motion;
3. define camera and temporal intent;
4. choose a model with the required controls;
5. generate controlled variants;
6. review identity, anatomy, camera and temporal stability;
7. edit and finish.

### Question B — Is the input a single flattened image?
If yes:
- segmentation can isolate a foreground region;
- matting can improve the boundary;
- inpainting can attempt to reconstruct the missing background;
- pose estimation can infer likely landmarks;
- none of these automatically reveals hidden body parts or guarantees correct anatomy;
- manual cutouts, layered artwork, multi-view references or generative completion may be required.

## 5. Standard task brief template

Every production task should contain:

- **Task ID / project / scene / shot**
- **Creative objective**
- **Chosen production mode**
- **Source assets and versions**
- **Expected output**
- **Model/provider/runtime and exact version**
- **Input parameters and constraints**
- **Hardware/VRAM/time budget**
- **Rights/licence/privacy status**
- **Acceptance criteria**
- **Failure and retry policy**
- **Reviewer and approval state**
- **Evidence links and provenance**

## 6. Mandatory quality gates

### Gate 1 — Source readiness
File opens, dimensions and format are valid, source rights are recorded, and the intended subject is identified.

### Gate 2 — Extraction quality
Mask follows the intended subject, fine edges are acceptable, no major holes or unwanted objects remain, and alpha is valid.

### Gate 3 — Background quality
Removed regions are reconstructed without obvious holes, duplicated limbs, repeated textures or perspective breaks. If no background plate is needed, record that decision.

### Gate 4 — Rig and motion
Landmarks match anatomy; joints bend plausibly; deformation does not tear or stretch; occlusion is coherent; motion is stable.

### Gate 5 — Cinematic quality
Identity, wardrobe, proportions, camera direction, lighting and scene continuity meet the director's brief.

### Gate 6 — Delivery integrity
Output has the requested actual codec/container, duration, dimensions, frame rate and audio state. The file opens and can be retrieved. The project record points to the correct asset version.

## 7. Evidence-based status language

Use these states precisely:

- **CONCEPT** — idea only.
- **DESIGN** — specification exists.
- **PROTOTYPE** — partial implementation exists.
- **LOCAL / EXPERIMENTAL** — runs in a local browser or machine with stated limitations.
- **ADAPTER ONLY** — integration code exists but service/model is absent.
- **CONNECTED** — endpoint and credentials/configuration are present and verified.
- **INFERENCE RUN** — a real model invocation completed.
- **OUTPUT RECEIVED** — actual output artifact returned and decoded.
- **QUALITY REVIEWED** — a human or defined evaluator inspected output against criteria.
- **VERIFIED** — end-to-end acceptance passed with reproducible evidence.

A green health check cannot promote a task beyond CONNECTED. A decoded artifact cannot promote it beyond OUTPUT RECEIVED. Only the defined acceptance process can set VERIFIED.

## 8. Learning and onboarding exercises

Each new team member or agent should complete these exercises before receiving production tasks:

1. Explain segmentation, matting, inpainting, pose estimation, rigging and motion transfer in their own words.
2. Inspect a flattened character image and list which facts can and cannot be inferred from pixels.
3. Compare a foreground mask with a transparent alpha matte.
4. Identify what a manual landmark JSON can control and what it cannot.
5. Explain why a local parallax export is not neural Image-to-Video.
6. Inspect a job manifest and identify whether it was dispatched.
7. Review a model card and extract licence, hardware, input/output and version information.
8. Run a test task and provide reproducible settings and evidence.
9. Report one failure honestly, including what is unknown.
10. Pass a short QA review before being assigned a live integration.

## 9. Team hand-off format

At the end of each task, the responsible person/agent submits:
- what was attempted;
- what actually ran;
- which exact versions were used;
- what artifacts were produced;
- what was tested;
- what failed or remains unknown;
- whether rights/licence were checked;
- what the next dependency is;
- evidence needed for the next status transition.

## 10. Non-negotiable rules

- No simulated success.
- No fake progress bars.
- No model names presented as connected providers without evidence.
- No source overwrite without versioning and rollback.
- No secret keys in browser code or Git.
- No external image/video upload without clear user intent and data-handling controls.
- No commercial use before model and asset licence review.
- No automatic promotion from prototype to production.
- No deployment merely because a UI panel was added.

**The goal of training is not to memorise model names. It is to understand the production problem, choose the right method, operate it reproducibly, and prove the result.**

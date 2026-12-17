# AQUARELLE STUDIO — LOUIS
# SELF-SOVEREIGN CINEMA
## Native Mathematical, Procedural and Distributed Production Architecture

**Status:** Architecture principle and development direction  
**Version:** 1.0  
**Scope:** AQUARELLE STUDIO / LOUIS  
**Operating principle:** Build and operate a cinema pipeline on computing resources and technologies we can inspect, control and verify.

---

## 1. Core principle

**SELF-SOVEREIGN CINEMA** means producing moving images and films through our own production pipeline, algorithms, mathematical computation and controlled computing infrastructure, without making external AI-generation services a mandatory dependency.

The studio must be able to create, render, assemble, inspect and preserve audiovisual works using local and self-managed compute resources.

External providers and hosted AI models may be used as optional, replaceable capabilities. They must not become the only route to production, the owner of the project workflow, or an opaque point of failure.

This is a principle of technical independence, not a claim that every production problem has already been solved.

## 2. What the first test demonstrated

The initial procedural animation test produced a real five-second MP4 with:
- 1280 × 720 resolution;
- 24 frames per second;
- 120 frames;
- H.264 video.

The test used mathematically defined geometry, object transforms, projection and frame-by-frame rendering. It demonstrated that a moving 3D scene can be generated and assembled without calling a hosted video-generation service.

**Evidence boundary:** this was a small procedural CPU prototype. It was not a Blender/Cycles production render, a GPU-worker test, a character-animation test or a completed film pipeline. It proves a useful technical starting point, not a finished cinema platform.

## 3. Mathematical foundation

The native pipeline is built from deterministic or controllably stochastic computation:

1. **Geometry** — meshes, curves, surfaces, topology and procedural modelling.
2. **Materials** — shader graphs, object-space and UV textures, pigment fields, roughness, reflectance and surface relief.
3. **Animation** — transforms, rigs, keyframes, interpolation, constraints, simulation and procedural motion.
4. **Camera** — projection, lenses, framing, depth of field and camera motion.
5. **Lighting** — direct and indirect illumination, shadows, reflections and exposure.
6. **Rendering** — evaluate the scene at each frame and produce an image sequence.
7. **Compositing** — combine render passes, masks, effects and image layers.
8. **Sound and editing** — assemble dialogue, music, ambience, effects, timing, titles and transitions.
9. **Encoding and delivery** — produce verified masters and distribution copies.

At 24 FPS, one minute contains 1,440 frames. A five-second, 24 FPS clip contains 120 frames. The frame rate describes the output cadence; it does not require 24 independent AI requests every second. A scene can be authored once and evaluated at successive timestamps.

## 4. Production architecture

### LOUIS — directing and artistic continuity
- Interprets the creative brief and develops story, scenes and visual language.
- Maintains character, costume, environment, camera and material continuity.
- Defines shot requirements and quality criteria.
- Proposes changes; human editor retains final approval.

### AQUARELLE — creative production environment
- Scene and shot workspaces.
- Procedural material and asset libraries.
- Timeline, preview, render queue and media management.
- Project settings, versions and reproducible production recipes.

### Blender — native scene and rendering backend
- Geometry, rigging, animation, camera, lights and procedural shader graphs.
- Cycles and Eevee as selectable rendering engines.
- Python automation through Blender's supported API.
- Engine, device and version compatibility must be detected rather than assumed.

### OLAMAQ — compute and execution layer
- Discovers eligible local and remote compute nodes.
- Tracks CPU, GPU, VRAM, memory, storage and supported software.
- Schedules jobs according to capability, availability and policy.
- Supports Windows and Linux nodes where the selected renderer and dependencies are compatible.
- Keeps local execution available when external compute is unavailable.

### JARVISER — orchestration and governance
- Coordinates jobs, queues, permissions and dependencies.
- Records who or what initiated each task, its inputs, executor, timestamps, status, outputs and errors.
- Requires human approval for consequential actions and paid external services.
- Does not report success until outputs and checks have been verified.

### RIMA Serendipity — research and strategy
- Investigates algorithms, models, rendering methods and open technologies.
- Compares alternatives, licensing, hardware requirements and trade-offs.
- Distinguishes documented facts, hypotheses and unverified proposals.

## 5. Modular worker pools

Workers are independent capabilities, not one monolithic generator:

- **3D Asset Worker** — modelling, reconstruction and asset preparation.
- **Video/Animation Worker** — motion generation, simulation and video-specific models.
- **Image Worker** — concept art, textures, matte paintings and image processing.
- **Audio Worker** — speech, sound design, music and audio processing.
- **Render Worker** — frame rendering with Blender or compatible renderers.
- **Compositing Worker** — render passes, masks, effects and image sequences.
- **Assembly Worker** — timeline assembly, audio synchronization and encoding.

Workers expose explicit input/output contracts, capability declarations, version information and failure states. A shared container image does not by itself guarantee identical GPU drivers, devices, storage semantics or runtime behavior across providers; each execution adapter must verify its environment.

## 6. Frame-based rendering and distributed execution

A shot is represented as a versioned scene plus a frame range and render configuration.

A render job must record:
- project and scene version;
- frame range and frame rate;
- resolution and color-management settings;
- renderer and version;
- device/backend and hardware identity;
- samples, denoising and output format;
- asset and dependency hashes;
- output frame paths and checksums;
- start/end timestamps, logs and error state.

Frames may be distributed across compatible nodes when the scene, assets, renderer and settings are available consistently. Results must be checked for missing frames, duplicate frames, inconsistent settings, corrupted files and visible discontinuities before assembly.

Do not assume that arbitrary frames rendered on different machines will match. Validate color management, software versions, random seeds, simulation caches, temporal effects and asset availability. Stateful simulations may require baking or controlled sequential execution.

## 7. Reproducibility, security and governance

- Prefer open, inspectable formats and documented interfaces.
- Track licenses and provenance for models, textures, fonts, sounds and other assets.
- Store hashes for critical inputs and outputs.
- Keep secrets out of source code, logs and project artifacts.
- Validate uploaded files and external URLs; enforce size limits, timeouts and access controls.
- Separate untrusted workloads from the host and production credentials.
- No paid provider call without explicit approval.
- No external provider is silently substituted for a failed local worker.
- Maintain an append-only or otherwise auditable event history for job lifecycle and approvals.
- Preserve project files, source assets and final masters independently of a provider account.

## 8. Verification gates

A job may move through the following states:

`DRAFT → VALIDATED → QUEUED → RUNNING → OUTPUT_READY → VERIFIED`

Failure, cancellation and review states must remain explicit. `OUTPUT_READY` is not the same as `VERIFIED`.

Verification includes:
- expected file exists and is readable;
- frame count, dimensions, frame rate and codec match the specification;
- no missing or duplicated frames;
- audio duration and synchronization are checked when applicable;
- representative frames are visually inspected;
- provenance, settings and checksums are recorded.

No simulated progress, fabricated output or unverified success status.

## 9. Development roadmap

### Stage A — Procedural proof
- Extend the existing cube/sphere test with surface-bound painterly materials.
- Validate that patterns remain attached to geometry during rotation.
- Produce and inspect a real MP4 at 24 FPS.

### Stage B — Blender scene pipeline
- Build a reproducible Blender scene generator.
- Add camera, lighting, background, material presets and render configuration.
- Verify CPU rendering first, then detect and test available GPU backends.
- Record render logs and output metadata.

### Stage C — Shot production
- Add scene/shot structure, reusable assets, camera cuts and timeline assembly.
- Test characters, rigging, facial performance and continuity as separate milestones.
- Add sound and synchronization.

### Stage D — Distributed rendering
- Introduce OLAMAQ worker discovery and capability-aware scheduling.
- Render independent frame ranges on compatible Windows/Linux nodes.
- Compare output consistency and recover failed ranges.

### Stage E — Film workflow
- Connect LOUIS direction, AQUARELLE workspaces, JARVISER governance and RIMA research.
- Produce a short film with documented inputs, reproducible settings and verified final master.

Every stage must be demonstrated with real artifacts before being marked complete.

## 10. Success criteria

SELF-SOVEREIGN CINEMA is operational when the studio can:
- create and revise a scene using native tools;
- render a complete shot without a mandatory hosted generation service;
- reproduce a render from recorded project inputs and settings;
- distribute compatible work across controlled compute nodes;
- assemble picture and sound into a verified film master;
- retain control of project assets, production history and deliverables.

The system may use AI models where they provide real value, but the studio must retain a viable native production path.

---

## Studio declaration

**SELF-SOVEREIGN CINEMA**  
*Our cinema. Our algorithms. Our computing. Our creative control.*

**NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.**  
**External services are optional capabilities — never the foundation of our independence.**

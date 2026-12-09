# AQUARELLE Procedural Environment Engine

## Status

Prototype integration. The original Cathedral Scene has been placed in the repository as a standalone browser-side Three.js scene. It is an interactive environment preview, not yet a production film renderer.

## Location

- Prototype: `app/public/aquarelle/scene-engine/cathedral-scene/index.html`
- Public route after deployment: `/aquarelle/scene-engine/cathedral-scene/`
- This branch is isolated: `feat/aquarelle-procedural-environment-engine`

## Purpose in the studio

The scene is a reference implementation for procedural environment authoring:

- procedural architecture and set dressing;
- procedural materials and painterly surface experiments;
- lighting and atmosphere;
- camera placement and interactive previs;
- time-based object animation;
- reusable environment concepts for multiple productions.

The intended next architectural step is to separate scene description, geometry, materials, lighting, camera, animation and render/export adapters into reusable modules. The current single-file scene remains the visual reference and must not be silently replaced during that refactor.

## Current implementation

- Three.js 0.160.0 loaded from unpkg through an import map.
- OrbitControls, RoomEnvironment and Sky addons.
- Procedural Canvas textures for marble, stone, windows, Earth and paint splatter.
- Procedural cathedral/castle environment, columns, arches, pedestal and armillary globe.
- Real-time animation, pause/play, camera reset, resize handling and FPS display.
- Browser WebGL rendering; no server-side rendering or GPU worker integration.

## Evidence boundary

The author reports that the scene loads and runs smoothly, including on a low-powered device. This is recorded as user-observed behavior, not as an independently reproduced benchmark.

Repository integration confirms that the source was committed. Static syntax validation can be performed in CI. Neither repository storage nor a passing syntax check proves visual correctness, stable frame rate, mobile compatibility across devices, or offline operation.

## Known constraints and follow-up

1. **External dependency:** Three.js and addons are fetched from unpkg. This prototype is not self-contained or guaranteed to work offline. A later dependency-localization task should pin and vendor the required runtime in accordance with its license.
2. **Non-deterministic scene details:** several environment and texture functions use `Math.random()`. The splatter texture itself uses a seeded generator, but the whole scene is not reproducible yet. Introduce one seeded scene RNG and serialize the seed and parameters.
3. **Performance controls:** antialiasing, device pixel ratio (up to 2), 2048 shadow map and high-resolution procedural textures are fixed. Add measured quality tiers rather than assuming one configuration fits every device.
4. **Lifecycle:** PMREM resources, geometries, materials and textures are not explicitly disposed. Add a scene teardown path before embedding this scene in a long-lived editor.
5. **Error handling:** module import, WebGL context creation/loss and renderer initialization do not have a user-facing recovery state.
6. **Film output:** no frame-sequence export, deterministic timestamp evaluation, audio, compositing or MP4 assembly is implemented.
7. **Scene interchange:** no Blender/glTF/USD export or render-engine adapter exists yet. Three.js should remain the interactive previs/runtime option; final offline rendering can be evaluated separately.

## Recommended integration boundaries

- **LOUIS:** creative direction, shot intent, continuity constraints and scene briefs.
- **Scene Engine:** scene graph, geometry, materials, lighting, camera and animation data.
- **OLAMAQ:** available CPU/GPU compute and worker execution.
- **JARVISER:** job orchestration, authorization, queueing, audit log and artifact lifecycle.
- **ML Worker Pool:** optional generated assets, textures, characters and specialized motion.
- **Offline renderer / compositor:** evaluated separately for deterministic frame rendering and final output.
- **Film Assembly:** frame validation, edit, sound, color and encoding.

No paid provider is required by this prototype. No external generation job is called.

## Verification plan

- [x] Source placed in an isolated feature branch.
- [x] Standalone route and documentation defined.
- [ ] CI JavaScript module syntax check.
- [ ] Browser smoke test on desktop and mobile.
- [ ] WebGL context-loss and recovery test.
- [ ] Performance capture on a named low-end device with resolution and FPS recorded.
- [ ] Deterministic scene seed test.
- [ ] Frame-sequence export prototype.
- [ ] Offline-renderer interoperability experiment.

## Principle

**Build worlds, not isolated frames.** Environment assets should be reusable, versioned, inspectable and reproducible across productions.

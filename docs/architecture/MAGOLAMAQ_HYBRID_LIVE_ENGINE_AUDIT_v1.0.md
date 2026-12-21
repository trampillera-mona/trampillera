# MAGOLAMAQ Hybrid Live Engine — Audit v1.0

**Audit date:** 2026-12-21  
**Scope:** repository implementation plus the user's extracted findings from `magolamaq_studio_v1_0_hybrid_live_engine.html`.  
**Evidence rule:** extracted source findings are recorded as reported by the user; they are not represented as independently re-read source code because the original standalone HTML is not currently present in the repository or accessible conversation files.

## Executive decision

Preserve the Hybrid Live Engine as a distinct browser-local production engine. Do not replace it with a generative model and do not describe procedural animation as neural video generation.

MAGOLAMAQ should support two complementary execution paths:

1. **Hybrid Live Engine** — deterministic/browser-local 2.5D animation, character rig signals, audio-envelope-driven mouth movement, compositing, preview and MediaRecorder export.
2. **AI Video Engine** — remote model inference through Model Center and a GPU worker, with real job dispatch, progress, output storage and verified downloads.

Both paths should produce compatible project assets and feed the same Media Bin, Timeline Editor and Render & Playback surfaces.

## Findings reported from the standalone v1.0 HTML

The user-provided extraction reports these functions and capabilities:

| Area | Reported implementation | Correct classification |
|---|---|---|
| Image input | Local image upload and demo portrait | Browser-local input |
| Depth / segmentation | `buildSegmentationAndDepthCanvases()` | Heuristic/procedural unless source proves a trained estimator |
| Character rig | `computeRigSignals()` | Procedural motion signals |
| Foreground motion | `drawMeshDeformedForeground()` | 2D mesh deformation |
| Cinema treatment | `applyCinemaGradeAndOverlays()` | Browser compositing / visual effects |
| Frame output | `renderFrameToCanvas()` | Canvas frame rendering |
| Preview | `startLivePreviewLoop()` | Local preview loop |
| Audio analysis | `extractAudioEnvelope()` | Web Audio amplitude analysis |
| Synthetic envelope | `buildSyntheticVoiceEnvelope()` | Synthetic control signal, not speech recognition |
| Voice cue | `playWebAudioVoiceCue()` | Browser-generated audio cue |
| Video export | `renderVideoLocally(jobId)` | Local MediaRecorder export, subject to browser support |

The reported rig controls include torso/head movement, eye motion, blinking, breathing, mouth movement, hair motion and foreground/background parallax. These should be described as procedural effects, not a trained anatomical skeleton, phoneme recognizer or full 3D character system.

The reported audio lip-sync is amplitude-envelope driven. It does not establish phoneme/viseme alignment or speech-to-mouth recognition.

The reported cinema looks include Teal & Orange, Kodak 2383-style treatment, 35mm Noir, grain, vignette, letterbox, subtitles and title overlays. These are visual treatments; a named film-stock look is not proof of a licensed or calibrated film LUT.

The reported export settings include WebM/MP4 targets, 720p/vertical/square presets, 15–60 fps and 3–300 seconds. Actual output format and quality must be derived from the browser's supported MediaRecorder MIME types and the resulting Blob, not from the selected target alone.

## Repository audit — current MAGOLAMAQ module

Files reviewed:

- `app/public/magolamaq-lab/index.html`
- `app/public/magolamaq-lab/app.js`
- `app/public/magolamaq-lab/platform.js`
- `app/public/magolamaq-lab/production.js`
- `app/public/magolamaq-lab/model-center.js`
- `app/public/magolamaq-lab/video-desk.js`
- `app/public/magolamaq-lab/video-desk.css`
- `app/public/magolamaq-lab/README.md`

Confirmed repository behavior:

- The existing workspace has a browser-local 2.5D scene monitor, Canvas rendering, camera/parallax controls, procedural Web Audio and MediaRecorder export.
- The existing scene depth is explicitly described in the UI as heuristic; the 2.5D projection is not full 3D reconstruction.
- The current `app.js` export routine checks `state.cancel` after stopping the recorder and before constructing the final Blob. A cancellation request therefore returns before the success/finalization branch in this repository version.
- The current export routine chooses a supported MediaRecorder MIME type from a short WebM/MP4 list. The selected UI format is not an independent guarantee of codec support.
- The AI Video Desk accepts a local image, prepares a `magolamaq.video-job/v2` JSON manifest and exposes output-format preferences.
- The AI Video Desk explicitly states that its image remains local, the manifest does not upload media, and no GPU worker is configured.
- Model Center stores a worker endpoint in browser localStorage and can check `/health`; its own UI correctly warns that endpoint reachability is not proof of loaded weights or successful inference.
- Model Center's portable JSON is a job manifest, not an executable ComfyUI workflow.
- The production planning layer and model/job UI are separate browser-local components; there is no demonstrated end-to-end asset/job pipeline connecting them yet.

### Cancellation discrepancy

The extracted standalone HTML report describes a cancellation/finalization bug. The currently committed `app.js` contains a post-recorder cancellation guard before Blob creation and success UI. These are not proven to be the same source revision or implementation. Do not claim the standalone HTML bug is fixed until that exact file is reintroduced, patched and tested. The repository guard should be retained and covered by a browser test.

## Integration contract

### Hybrid Live Engine module

Keep it isolated behind a stable interface:

- `initialize(config)`
- `loadImage(fileOrBitmap)`
- `loadAudio(file)`
- `configureRig(settings)`
- `preview()`
- `render(job, callbacks)`
- `cancel(jobId)`
- `dispose()`

The module must report actual capabilities at runtime. Optional browser APIs must be feature-detected. It must never claim neural depth, neural generation, phoneme lip-sync or GPU rendering unless those capabilities are separately connected and verified.

### Shared job and asset contract

Every local or remote render should record:

- job ID, project ID, engine ID and engine version;
- source asset IDs and local/remote transfer state;
- prompt/script and settings;
- requested output format versus actual MIME/container;
- lifecycle state: `QUEUED`, `RUNNING`, `CANCEL_REQUESTED`, `CANCELLED`, `FAILED`, `COMPLETED`;
- progress only when measured from actual work;
- output URI, byte size, MIME type, dimensions, duration and checksum where available;
- verification state and error details.

A job is `COMPLETED` only after the renderer has stopped successfully, a non-empty output has been produced, and output metadata has been read. A requested cancellation must never create a completed asset. An empty or unreadable output is a failure, not a success.

### Model Center / GPU worker boundary

The AI Video Engine must use a server-side adapter. Do not expose provider secrets in browser JavaScript or store them in localStorage. The browser uploads source media to an authenticated upload endpoint; the server issues a job ID; the worker reports real state; output storage returns a stable asset reference. A health endpoint alone is not inference verification.

## Implementation order

1. Re-add and preserve the exact standalone Hybrid Live Engine source as a versioned module; compare it with the current repository Canvas engine.
2. Reproduce and fix the reported cancellation bug in that exact module; test cancel-before-start, cancel-during-render, recorder error and empty output.
3. Add a shared render lifecycle and asset metadata contract.
4. Connect Hybrid Live Engine output to Media Bin and Timeline Editor without duplicating binary files.
5. Add a real GPU worker adapter and model-specific workflow definitions to Model Center.
6. Add end-to-end tests for image upload, job dispatch, progress, cancellation, output playback and download.
7. Verify browser/device compatibility, especially mobile and low-memory devices.

## Current status

- Existing browser-local engine: **PROTOTYPE / repository code present**.
- Standalone extracted Hybrid Live Engine v1.0: **SOURCE REVIEW PENDING** (source HTML not present in repository at audit time).
- AI Video Desk: **PROTOTYPE / manifest preparation only**.
- Model Center: **CATALOG + endpoint health check / no verified inference**.
- GPU worker, cloud media upload and persistent render storage: **NOT CONFIGURED**.
- End-to-end AI video generation: **NOT VERIFIED**.

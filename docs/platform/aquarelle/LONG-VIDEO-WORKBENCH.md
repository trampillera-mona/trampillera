# AQUARELLE Long Video Workbench — 60-second free workflow

**Status:** Implemented on an isolated feature branch; not yet deployed or browser-verified.  
**Branch:** `feat/aquarelle-long-video-workbench`  
**Scope:** Browser-local segment planning, continuity-frame extraction, and WebM sequence capture.  
**Provider policy:** No paid API, API key, provider secret, or automatic external generation request.

## User workflow

1. Enter the master scenario. LOUIS can turn it into 15 connected shot prompts in chat; paste one prompt into each scene card.
2. Import the rights-cleared starting image into the workbench.
3. Open the public NiftyVid page and manually submit scene 01 using the starting image and its prompt.
4. Import the generated clip into the matching scene card.
5. Extract and download that clip's final frame. Use the downloaded image as the input image for the next NiftyVid generation.
6. Repeat through scene 15. The source image and imported clips remain in the browser-local Media Vault.
7. The workbench reads each clip's actual duration. It enables assembly only when all 15 clips are present and their measured total is at least 60 seconds.
8. The local sequence recorder plays the clips in order and stops at 60 seconds, trimming the final clip when the source total is longer.

## What is implemented

- Project-scoped scene prompt and asset-ID metadata in localStorage.
- Starting image import into the existing IndexedDB Media Vault.
- 15 scene cards with per-scene prompt editing and clipboard copy.
- Manual generated-video import into the Media Vault, subject to the existing 200 MiB per-file limit.
- Browser metadata inspection to measure clip durations.
- Last-frame extraction near the end of each clip, scaled to at most 1280×720, saved as a local JPEG asset.
- Manual download of the starting image and continuity frames for upload to the external generator.
- Ordered local recording via Canvas captureStream + MediaRecorder, 854×480, 24 fps, WebM; attempts to include source audio through Web Audio where supported.
- Final WebM download and import into the active project's Media Vault.
- Explicit errors for missing clips, insufficient total duration, unsupported browser recording, decode failures, and outputs exceeding the local 200 MiB per-file limit.

## Boundaries and risks

- NiftyVid is an external public website. AQUARELLE does not control its queue, uptime, model, output duration, or terms. The user manually uploads prompts and images there.
- The workbench does not call NiftyVid APIs and does not automate external uploads.
- This is not a guaranteed continuous latent video generation process. Continuity is guided by feeding the prior clip's final frame into the next independent generation; visual drift may still occur.
- The recorder produces WebM, not MP4. It is a real-time browser recording, not a lossless/frame-accurate render.
- Browser codec support and MediaRecorder behavior vary. Source audio is included only when the browser supports the Web Audio capture path.
- The recorder uses client CPU/RAM. Low-powered computers may stutter or fail on some codecs. Close heavy tabs and use modest source resolutions.
- Local files remain in this browser profile. There is no cloud backup or cross-device synchronization.
- The 200 MiB limit is per file, not a guarantee of browser storage quota or available memory.
- The workbench's local metadata is not a durable server job record.

## Acceptance checks before deployment

- Confirm the new workbench loads after the existing Media Vault and generation scripts.
- Import a source image and verify it persists after refresh.
- Import a short test clip; verify actual duration measurement.
- Extract its last frame; download and inspect the JPEG.
- Confirm a subsequent scene can use that downloaded frame manually in NiftyVid.
- Import 15 test clips totalling more than 60 seconds.
- Confirm export is disabled below 60 seconds and enabled at/above 60 seconds.
- Record the sequence and verify a playable WebM of approximately 60 seconds, including audio where supported.
- Test an unsupported source codec and confirm a visible failure, not a success message.
- Test a browser storage/import failure and confirm it is visible.
- Verify the final WebM appears in the active project's local Media Vault after refresh.

## Deployment boundary

Only the isolated `atelje-gea-jarviser` Render service may be used for a future deployment. Keep automatic deploy disabled. Do not change the main `trampillera` service, `atelje-gea-showcase`, databases, environment variables, provider credentials, or unrelated resources. A deployment is not authorized by this implementation step; first review and test the feature branch and its pull request.

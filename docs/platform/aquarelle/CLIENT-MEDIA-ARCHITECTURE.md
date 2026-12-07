# AQUARELLE Client Media Architecture — Evidence Audit

**Status:** VERIFIED AGAINST THE ACTIVE SOURCE BRANCH  
**Audited branch:** `feat/aquarelle-louis-atelje-integration`  
**Audit date:** 2026-12-07  
**Scope:** Browser storage, local preview, editing metadata, camera capture, generation API, server runtime.  
**Rule:** A feature is marked implemented only when source code demonstrates it. Appearance and screenshot interpretation are not evidence of a technology dependency.

## Executive summary

AQUARELLE is currently a **vanilla browser application backed by a small Node.js/Express service**. It is not a React, Next.js, Vue, Vite or Tailwind application in the audited source. Its local media library is implemented with the browser's native IndexedDB API. It uses object URLs for local previews and browser-native media elements and capture APIs.

The application has a real, server-side **Replicate model adapter** for image and video prediction requests. This adapter is provider-gated and requires a separate studio access token plus explicit per-job approval for external processing. The active Render service currently has no environment variables configured, so neither image nor video generation is enabled in the deployed environment at the time of this audit.

The browser-local editing features are not a complete rendering engine. Timeline clips, audio mix instructions, color-grade values and subtitle cues are project metadata. Browser CSS filters affect preview only. There is no verified FFmpeg.wasm, FFmpeg server worker, WebCodecs pipeline, OPFS storage, cloud media vault or final MP4 renderer in this implementation.

## 1. Verified technology stack

| Layer | Verified implementation | Evidence / boundary |
|---|---|---|
| UI | HTML, CSS and vanilla JavaScript | `app/public/aquarelle/index.html` and separately loaded browser scripts |
| Backend | Node.js + Express 5 | `app/package.json`, `app/jarviser-architect-service/server.js` |
| Static delivery | Express static middleware | `/aquarelle` serves `app/public/aquarelle` |
| Media storage | Native IndexedDB | `media-vault.js`, database `aquarelle-media-v1`, object store `assets` |
| Project metadata | Browser localStorage | Project records and active-project key |
| Workspace layouts | Browser localStorage | `aquarelle-workspaces-v1` |
| Media preview | HTML image/video/audio elements + Blob URLs | Local Blob preview, object URL cleanup |
| Camera input | `navigator.mediaDevices.getUserMedia` and `enumerateDevices` | Permission-based, one active camera stream in current UI |
| Still capture | Canvas `drawImage` + `toBlob` | Captures current camera frame |
| Camera recording | MediaRecorder | Browser-supported WebM formats only |
| Generation | Server-side Replicate REST adapter | `aquarelle-generation-router.js` |
| Generation job tracking | In-process JavaScript Map | Temporary; lost on service restart |
| HTTP security | Express middleware, bearer gate, timing-safe token comparison, request limits | See generation router and service entry point |

### Technologies not evidenced in the current AQUARELLE source

Do not describe these as installed or integrated unless a later commit adds and tests them:

- React, Next.js, Vue, Vite, Tailwind CSS, shadcn/ui, Radix UI
- Dexie.js or idb
- OPFS / Origin Private File System
- FFmpeg.wasm
- FFmpeg or FFprobe render worker
- WebCodecs encode/decode pipeline
- Web Audio API mixer
- WebRTC camera transport
- OBS, NDI, SRT, GStreamer or HLS ingest
- Three.js virtual production renderer

Some may be useful future candidates. A candidate is not an integration.

## 2. Browser-local media storage

The current Media Vault:

- Opens IndexedDB database `aquarelle-media-v1`.
- Uses object store `assets`, keyed by media ID.
- Stores media Blob/File objects with metadata: name, MIME type, kind, size, creation time, project ID and project title.
- Supports image, video and audio media.
- Enforces a **200 MiB per-file application limit** before import.
- Associates imported media with the active project in this browser.
- Creates object URLs for local previews and revokes them on page exit or media deletion.
- Does not upload imported source files to the AQUARELLE service.
- Does not provide cloud backup or cross-device synchronization.

The 200 MiB rule is an application-level per-file guard. It is not a guarantee of browser quota, available RAM, codec support, sustained playback performance or successful import on every device. Total available storage depends on the browser, device and user storage policy. A failed IndexedDB write must remain a visible error.

The current implementation uses IndexedDB directly, not OPFS. OPFS may be evaluated later for large-file workflows, but it must not replace the current vault without migration, browser compatibility and recovery tests.

## 3. Preview and editing semantics

### Local preview

Local media is played using browser media elements and Blob URLs. This explains a fast preview without uploading the source to the server. It does not imply that the browser has rendered a new media file.

### Timeline

The Video Studio stores non-destructive edit instructions, including:

- source asset references;
- source In/Out points;
- track assignment;
- timeline placement;
- clip labels;
- audio gain and fade instructions;
- per-clip preview color-grade values;
- subtitle/title cue metadata;
- character and appearance continuity notes.

The timeline and EDL are edit metadata. They are not a rendered sequence.

### Color

The current preview grade uses CSS `filter` on the selected video element. It is a visual browser preview and stored instruction only. It does not rewrite the source pixels or encode the grade into an exported MP4.

### Audio

Gain and fade values are stored as edit instructions. There is no confirmed multi-track waveform mixer, real-time audio bus, rendered mix or final audio export in this build.

### Camera capture

Production Desk uses browser device APIs. It can discover camera inputs, request permission, show one active stream, capture a still through Canvas, and record a browser-supported WebM take through MediaRecorder. It does not provide remote camera transport, multicamera synchronized recording, PTZ controls or a broadcast switcher.

## 4. Real image/video generation path

The active source includes a Replicate adapter mounted at:

`/api/aquarelle/generation`

The adapter:

1. Reads provider and model configuration from server-side environment variables.
2. Requires a separate studio bearer token for job submission, polling and download.
3. Requires the user to approve external prompt processing for each job.
4. Accepts image or video modality and a text prompt.
5. Applies configured model-specific JSON input, then supported aspect-ratio and video-duration fields.
6. Submits a prediction to Replicate.
7. Tracks the provider prediction in a process-local Map.
8. Polls provider status.
9. Allows only HTTPS output URLs on the `replicate.delivery` host family.
10. Streams a validated image/video response back to the browser, with a 200 MiB output cap.
11. Allows the browser to import a completed output into its local IndexedDB Media Vault.

### Required Render environment variables

- `AQUARELLE_REPLICATE_API_TOKEN`
- `AQUARELLE_GENERATION_ACCESS_TOKEN`
- `AQUARELLE_IMAGE_MODEL`
- `AQUARELLE_VIDEO_MODEL`

Optional model input JSON:

- `AQUARELLE_IMAGE_INPUT_JSON`
- `AQUARELLE_VIDEO_INPUT_JSON`

The model identifiers must match the adapter's accepted `owner/model-name` syntax. Input JSON is model-specific and must be checked against the chosen model's current schema.

**Current deployment finding:** Render's environment-variable listing returned an empty key list for the isolated AQUARELLE service. Therefore no provider/model is configured there and no real generation test can be performed until the owner adds the required values directly in Render.

### Generation limits and operational risks

- The job ledger is in process memory, not a durable queue. A restart loses job lookup records.
- The service allows at most 80 tracked jobs before expiring old entries.
- The current per-connection rate limit is 3 job submissions in 15 minutes.
- Provider requests have a 25-second request timeout; output retrieval has a 60-second timeout.
- The UI polls jobs every 5 seconds.
- The adapter does not currently expose a provider quote, maximum cost estimate, per-model spend ceiling or billing reconciliation.
- The adapter does not persist generated outputs on the server. Completed output is fetched from the provider and imported by the browser into local IndexedDB.
- A service restart can interrupt the user-facing ability to look up a job even if the provider prediction continues.

**Financial safety:** Do not submit a paid generation job until the selected model's current price, billing unit, expected duration/resolution, input schema and provider terms have been checked. The UI's approval checkbox confirms external processing; it is not a price quote and must never be described as one. The first test must be manually authorized and observed.

## 5. Privacy and data-flow distinction

There are two separate flows:

**Local media workflow**
- Imported source file → browser IndexedDB → browser Blob URL preview.
- No AQUARELLE server upload occurs in this path.

**Generation workflow**
- Text prompt + generation parameters → AQUARELLE server → Replicate API after explicit approval.
- Provider output → AQUARELLE server download proxy → browser → local IndexedDB after user import.
- The prompt is externalized when the user approves the job. The local-only media vault does not make the generation prompt private from the provider.

A future image-to-video workflow must be explicit about source-image upload. It cannot claim zero-upload if the source image is transmitted to a remote generation provider.

## 6. Architecture decision

Keep the browser lightweight and retain the local-first asset vault. Do not move large media into the Render web service as a default storage strategy.

Separate the system into these planes:

1. **Browser Studio:** UI, local asset vault, preview, editing instructions, user approvals.
2. **Generation Gateway:** provider credentials, capability checks, request validation, policy, job IDs and provider adapter.
3. **Durable Job Control Plane (future):** persistent job records, leases, retries, cancellation, cost ledger and status recovery.
4. **Media Worker (future):** FFmpeg/FFprobe processing, proxy generation, audio mixing, color application, subtitles, export validation.
5. **Storage Adapter (future):** optional user-approved object storage for cross-device access and durable output retention.

Do not add a durable queue or object storage without a deliberate service/resource decision. Render Free is not a substitute for a durable media-processing platform.

## 7. Acceptance tests before calling a capability operational

### Local Media Vault
- Import one image, one video and one audio file below the per-file limit.
- Refresh the page and confirm files remain in the same browser profile.
- Confirm a second browser/device does not see those files.
- Test a file above 200 MiB and confirm it is rejected before storage.
- Simulate storage quota failure and confirm the UI reports failure rather than success.
- Remove a file and confirm its object URL is released.

### Camera
- Test HTTPS camera permission allow/deny.
- Test no camera, one camera and multiple enumerated cameras.
- Confirm Stop releases every MediaStream track.
- Capture still and verify PNG file in Media Vault.
- Record a short take and verify actual playable WebM output.
- Confirm the browser's supported MIME type is used.

### Image generation
- Confirm NOT CONFIGURED when provider/model/gate values are absent.
- Configure a model and check the exact provider input schema.
- Check the current provider price and billing unit outside the app.
- Submit one explicitly approved prompt.
- Verify provider prediction ID, final status, actual MIME type, output bytes and local import.
- Confirm failure and timeout are visible, not reported as success.

### Video generation
- Repeat image-generation gates for the selected video model.
- Confirm the model accepts the requested duration and aspect ratio.
- Check billing basis and expected cost before the first run.
- Verify returned file is a playable video and import succeeds.
- Test provider failure, timeout, service restart and expired output URL.

### Render deployment
- Deploy only to `atelje-gea-jarviser`.
- Keep auto-deploy disabled.
- Do not modify `trampillera` or `atelje-gea-showcase`.
- Confirm the deployed commit, Render status, `/ready`, generation status endpoint and browser acceptance tests separately.

## 8. Roadmap

1. Complete the configuration and safety preflight for the current Replicate adapter.
2. Add a verified per-model capability and pricing record before paid generation is enabled.
3. Add durable job tracking and recoverable polling before relying on long-running video jobs.
4. Add image-to-video only after source-image upload, retention and rights handling are explicit.
5. Add FFmpeg/FFprobe worker as a separate service only after resource, storage and spend limits are designed.
6. Add proxy workflow for low-power client devices.
7. Evaluate OPFS, WebCodecs, Web Audio and FFmpeg.wasm only through measured prototypes, not appearance-based assumptions.

---
**Evidence rule:** This document describes the audited branch and the Render service state observed on the audit date. Any future implementation must update this document with commit references and acceptance-test evidence.

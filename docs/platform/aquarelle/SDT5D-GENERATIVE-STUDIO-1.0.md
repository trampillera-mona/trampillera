# AQUARELLE SDT5D Integration and Generative Studio 1.0

## Source review

The reviewed SDT5D repository is a public, single-page HTML application on its main branch. The inspected source contains floating/resizable panels, a panel dock, fullscreen/immersive mode, command bar, Camera Hub, Operator Camera, Director panel, and browser camera capture/recording through getUserMedia and MediaRecorder. Its inline import map references Three.js, WebGPU renderer, Dexie, Yjs, y-indexeddb, y-webrtc, Zod, DOMPurify, Turf, H3, PROJ4, Yuka and Rapier. No root LICENSE or package.json was found during this review. AQUARELLE therefore uses SDT5D as a functional reference and does not copy its source code or assume its dependencies are approved for reuse.

## Implemented in AQUARELLE

- Generation Studio UI for text-to-image and text-to-video requests.
- A configurable Replicate model adapter. Provider credentials remain server-side in Render environment variables.
- A separate studio access-token gate, stored only in the current browser tab's session storage.
- Explicit per-job approval before a prompt is sent to an external provider.
- Job status polling, a temporary in-memory job ledger, host-validated output download and import into the existing browser-local Media Vault.
- Source Registry 1.0 for camera discovery.
- Operator Camera 1.0 for one active camera preview, still capture and browser recording.
- Production Desk saves camera snapshots and takes into the active project's local Media Vault.
- Workspace Manager can arrange Generation Studio and Production Desk as separate panels.

## Render configuration required for real image/video generation

Set these variables on the isolated atelje-gea-jarviser Render service:

- AQUARELLE_REPLICATE_API_TOKEN — provider token, stored only in Render.
- AQUARELLE_GENERATION_ACCESS_TOKEN — a separate high-entropy studio gate token, stored only in Render and entered in the browser for the current tab.
- AQUARELLE_IMAGE_MODEL — Replicate model slug in owner/model format.
- AQUARELLE_VIDEO_MODEL — Replicate model slug in owner/model format.
- Optional AQUARELLE_IMAGE_INPUT_JSON and AQUARELLE_VIDEO_INPUT_JSON — model-specific JSON fields merged with the prompt.

Do not put tokens in Git, prompts, project files, screenshots or chat. Review each model's current input schema, output format, terms and price before enabling it. Do not enable provider billing until the selected models and price are approved. Each generation request requires an explicit approval checkbox. Provider-side spending limits must be configured at the provider; this adapter does not claim to enforce a dollar budget.

The Render service had no environment variables configured at the time of the initial audit. Consequently, generation remains unavailable until the user configures the required variables. The UI reports this accurately rather than simulating success.

## Runtime and persistence boundaries

- The Render job ledger is process-memory only. A service restart clears local job IDs; the provider may continue processing, but this first version does not recover those jobs.
- Generated files are streamed from an allowlisted Replicate delivery hostname and imported into IndexedDB in the current browser. They are not retained in a Render disk, shared cloud library or cross-device sync.
- Camera access is browser permission-based and requires HTTPS. Device labels and IDs are kept in browser-local storage; camera streams are stopped when the page is closed.
- One active camera stream is supported in this lightweight first version. Multi-camera decode, remote camera feeds, NDI/SRT, audio mixing and broadcast output are not claimed.
- Browser recording depends on MediaRecorder codec availability. A saved camera take is local WebM; it is not an AI-generated video.
- Camera snapshots and recordings use the existing 200 MB per-file Media Vault limit.

## Security and operating rules

- Provider credentials remain server-side.
- Generation API requests require the studio access token, origin policy and per-IP request limit.
- Each job requires explicit user approval for external processing.
- Provider output URLs are accepted only from HTTPS Replicate delivery hosts; redirects are revalidated.
- The server does not fetch arbitrary user-supplied URLs.
- No paid job launches automatically, by page load, by polling or by JARVISER.
- This provider adapter does not enable global JARVISER execution. TOCE remains observe/dry-run.

## Acceptance checklist

1. Open /aquarelle/ on the isolated Render service.
2. Confirm Generation Studio reports NOT CONFIGURED before provider variables are set.
3. Review the selected model input schemas and prices, then configure the four required Render variables.
4. Enter the studio access token in the browser and refresh status.
5. Submit one image prompt and one video prompt, explicitly approving external processing for each.
6. Confirm a real provider job ID is returned and status progresses to COMPLETED or FAILED.
7. Preview and download a completed output; import it into the active project.
8. Refresh the page and confirm the imported file remains in the local Media Vault.
9. In Production Desk, grant camera permission, refresh devices, start preview, capture a still, record a short take, stop and confirm both assets appear in the active project.
10. Test on the user's low-resource PC with one camera stream only; do not enable multiview or heavy 3D rendering.

## Not included

No automatic physical-monitor enumeration, cross-device project sync, durable distributed queue, remote worker, FFmpeg render pipeline, compositing, color-managed final render, multi-camera switching, live broadcast or real-time collaboration.

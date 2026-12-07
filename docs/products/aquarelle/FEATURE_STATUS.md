# AQUARELLE STUDIO — Feature Status Register

**Audit snapshot:** 2026-12-07  
**Audited branch:** `feat/aquarelle-louis-atelje-integration`  
**Audited UI:** `app/public/aquarelle/index.html`  
**Deployment:** Render service `atelje-gea-jarviser`, route `/aquarelle/`, deploy `dep-dcavj2qvcj2c73bf7go0` (status `live`)  
**Runtime evidence:** The previously deployed foundation page was confirmed open by the user. The latest workspace code change is committed on the Git branch but has not yet been deployed. No independent automated browser/device test has yet been run.  
**Evidence rule:** A visible control, static mockup, code stub or successful HTTP response alone does not prove a capability works.

## Status vocabulary
- WORKING / VERIFIED — end-to-end operation tested with real input and validated output; evidence recorded.
- PARTIAL — some real behavior exists, but important workflow or acceptance criteria remain incomplete.
- DEMO — explicitly simulated/sample behavior for demonstration only.
- UI ONLY — visible interface exists, but no real operation is connected.
- NOT IMPLEMENTED — no implementation found in audited scope.
- FAILED — attempted operation or acceptance test failed.
- NOT AUDITED — source and runtime have not yet been inspected.

## Latest workspace implementation (source committed; deployment pending)
- Git commit: `512362647cb0fb5bf302d2a334adfcc54b3e9670`.
- Introduces `aquarelle-projects-v1` versioned local project records and active-project selection.
- Migrates existing `aquarelle-local-drafts` entries when the new store is first initialized; the legacy key is retained as a recovery source.
- Connects Script Room title/body, Storyboard frames and camera-intent metadata to the active project.
- Storyboard frames support local add, edit and remove; updates are persisted to browser localStorage.
- Explicitly labels all persistence as local-browser only. No database, cloud sync, account system or provider integration was added.
- JavaScript syntax was checked in the source-validation runtime; required DOM IDs were present and no duplicate IDs were found. This is not a browser end-to-end test.
- Render has not yet deployed this source commit; public behavior must not be described as updated until a deployment is verified.

## Source audit findings

This is a source-code inspection plus a limited deployment check. The user's report that the page opens verifies basic public page availability, not every interaction or a full browser acceptance test.

| Capability | Status | Evidence / limitation |
|---|---|---|
| Public studio page | PARTIAL | Render deploy is live and user confirms page opens. Automated cross-browser, mobile, accessibility and interaction tests remain outstanding. |
| Sidebar navigation | PARTIAL | JavaScript switches visible sections and active navigation state. No automated browser test recorded. |
| Mobile menu | PARTIAL | Toggle adds/removes the sidebar open class; responsive CSS exists. Device-specific testing outstanding. |
| Project workspace | PARTIAL | Versioned project records are stored in browser localStorage. Create/select projects; legacy draft records migrate into the new schema. Local only; no cloud sync, account ownership, project rename/delete/export or cross-device access. Browser storage can still be unavailable or quota-limited. |
| Script Room | PARTIAL | Script title and body save to and reload from the selected local project. No cloud persistence, screenplay formatting, collaboration or revision history. |
| Storyboard | PARTIAL | Frames are project-linked and locally persisted; title/description are editable and frames can be added or removed. No image generation, drag reorder, scene hierarchy or cloud sync. |
| Camera settings | PARTIAL | Movement, lens and lighting metadata persist on the active local project. They remain planning metadata; no real camera, 3D scene or generation engine is controlled. |
| Audio upload/playback | PARTIAL | Browser-local object URL preview; prior object URL is revoked on replacement and page teardown. No server upload, durable storage, processing, waveform or editing. |
| Image/video/audio import library | PARTIAL | New IndexedDB media vault accepts image/video/audio MIME types up to 200 MB per file, associates files with the active local project, renders image previews and browser-native video playback, and lists/removes assets. Source committed; deployment and browser acceptance test pending. Browser-local only; no server/cloud upload, backup, cross-device sync or guaranteed codec support. |
| Animation | DEMO | CSS-animated sun glyph only; no animation asset is generated or exported. |
| LOUIS Director | UI ONLY | Director method is explanatory content; no live LOUIS model/API conversation or orchestration endpoint is connected. |
| Video generation | UI ONLY | Controls are disabled and explicitly state provider not connected. |
| Image generation | UI ONLY | Explanatory placeholder; no provider adapter or generation job. |
| Video editor | UI ONLY | No timeline engine, media processing or validated export. |
| MP4 / MOV / GIF / AVI conversion | NOT IMPLEMENTED | No converter action or FFmpeg/FFprobe worker integration found in this page. |
| Cloud storage / Asset Library | PARTIAL (LOCAL ONLY) | Browser-local IndexedDB Asset Library is implemented for imported media; cloud asset API, object storage, backups and cross-device sync remain NOT IMPLEMENTED. |
| Publishing | UI ONLY | No destination adapter or publish action. |
| Beauty & Fashion | UI ONLY | Product concept copy only; no executable workflow. No Wella partnership or product catalogue integration is claimed. |
| 12-language UI | NOT IMPLEMENTED | No locale selector or translation resource system found. |

## Deployment and server integration
- Render service: `atelje-gea-jarviser`.
- Public studio URL: https://atelje-gea-jarviser.onrender.com/aquarelle/
- Git branch: `feat/aquarelle-louis-atelje-integration`.
- Render reports the latest deploy as `live`; app logs show Node process started and Render's live message.
- Existing service build and start commands were retained.
- Server mounts the static AQUARELLE directory at `/aquarelle`.
- Existing `/ready`, `/api/jarviser-architect` and `/api/jarviser-realtor` routes remain in server source.
- Atelje Gea Showcase and main TRAMPILLERA production service were not changed as part of this integration.
- The user confirmed the AQUARELLE page opens. API behavior and existing Atelje/JARVISER workflows still require explicit regression checks.

## Code-level observations / hardening candidates
1. Add browser-level interaction tests for project migration, switching, reload persistence, script save/load, storyboard editing and camera metadata.
2. Add project rename/delete/export with explicit confirmation and recovery behavior.
3. Add accessible labels, keyboard focus states and explicit status announcements for navigation and file selection.
4. Design isolated server-side persistence, authorization, backups and retention before any cloud project API is implemented.
5. Add a server-side health/feature test suite before exposing real generation or upload actions.

## Required end-to-end evidence
For each capability record repository path and commit, UI entry point, backend endpoint/worker, provider or processing engine, persistence mechanism, test input, expected and actual output, validation result, known limitations, status and date.

## Non-negotiable converter audit
Browser MediaRecorder is a capture/recording API, not a universal converter. Changing a filename extension is not conversion. Remuxing is not transcoding and is valid only when codecs are compatible with the target container. Use FFmpeg and FFprobe in a controlled worker, then probe and decode actual outputs before marking a format verified.

## Next acceptance work
1. Browser-level tests for navigation, mobile menu, legacy migration, project creation/switch/reload, script save/load, storyboard add/edit/remove/reload, camera metadata and audio playback.
2. Add project rename/delete/export and clear storage recovery UX.
3. Decide on isolated project persistence, authorization and backups before implementing a project API; do not reuse shared production databases by default.
4. Implement upload validation and object storage.
5. Implement FFmpeg/FFprobe worker and real format-specific acceptance tests.
6. Add provider adapters and LOUIS orchestration only after credentials, cost controls, queueing, output validation and human approval are configured.

## Release gate
No production feature claim until evidence exists. The current deployment is a foundation preview, not a complete production video studio.


## Media import implementation — 2026-12-07
- New source file: `app/public/aquarelle/media-vault.js`.
- Image Studio accepts `image/*`; Video Studio accepts `video/*`; Asset Library accepts image, video and audio.
- Files are stored as Blob records in IndexedDB database `aquarelle-media-v1`, with a local active-project association read from the existing project selector key.
- Image previews use browser object URLs; video previews use native HTML video controls. Asset Library displays all imported types and supports removal.
- Per-file limit is 200 MB. MIME type is checked; actual playback depends on browser codec support.
- The media vault is isolated from the existing localStorage project records; it does not change project schema or upload files to the server.
- Browser site-data clearing, private browsing restrictions, quota limits or device/browser changes may make local files unavailable. No cloud backup is claimed.
- JavaScript syntax and HTML duplicate-ID checks passed in source inspection. No real browser/device end-to-end import, reload, quota, or codec test has yet been run.
- AI image/video generation remains UI-only and disabled pending provider selection, server-side secrets, queue, cost limits, moderation/rights checks and validated outputs.

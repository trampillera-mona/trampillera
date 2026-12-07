# AQUARELLE STUDIO — Feature Status Register

**Audit snapshot:** 2026-12-07  
**Audited branch:** `feat/aquarelle-louis-atelje-integration`  
**Audited UI:** `app/public/aquarelle/index.html`  
**Deployment:** Render service `atelje-gea-jarviser`, route `/aquarelle/`, deploy `dep-dcavj2qvcj2c73bf7go0` (status `live`)  
**Runtime evidence:** Render deployment and service-start logs verified; user confirmed the public page opens. No independent automated browser/device test has yet been run.  
**Evidence rule:** A visible control, static mockup, code stub or successful HTTP response alone does not prove a capability works.

## Status vocabulary
- WORKING / VERIFIED — end-to-end operation tested with real input and validated output; evidence recorded.
- PARTIAL — some real behavior exists, but important workflow or acceptance criteria remain incomplete.
- DEMO — explicitly simulated/sample behavior for demonstration only.
- UI ONLY — visible interface exists, but no real operation is connected.
- NOT IMPLEMENTED — no implementation found in audited scope.
- FAILED — attempted operation or acceptance test failed.
- NOT AUDITED — source and runtime have not yet been inspected.

## Source audit findings

This is a source-code inspection plus a limited deployment check. The user's report that the page opens verifies basic public page availability, not every interaction or a full browser acceptance test.

| Capability | Status | Evidence / limitation |
|---|---|---|
| Public studio page | PARTIAL | Render deploy is live and user confirms page opens. Automated cross-browser, mobile, accessibility and interaction tests remain outstanding. |
| Sidebar navigation | PARTIAL | JavaScript switches visible sections and active navigation state. No automated browser test recorded. |
| Mobile menu | PARTIAL | Toggle adds/removes the sidebar open class; responsive CSS exists. Device-specific testing outstanding. |
| Project drafts | PARTIAL | Create action stores title, type, brief and timestamp in browser localStorage and renders a list. Local to one browser; no cloud sync, account ownership, edit/delete/export or project-level persistence. Invalid/corrupt localStorage JSON can interrupt rendering. |
| Script Room | UI ONLY | Editable input fields are present; no save/load workflow found. |
| Storyboard | PARTIAL | Three illustrative sample frames; Add Frame appends a DOM card. No edit/reorder/delete, project linkage or persistence. |
| Camera settings | PARTIAL | Movement, lens and lighting selectors update a text summary only; no real camera, 3D scene or generation engine is controlled. |
| Audio upload/playback | PARTIAL | File input creates a browser object URL and assigns it to an audio element. No server upload, durable storage, processing, waveform or editing. Object URLs are not explicitly revoked when replacing files. |
| Animation | DEMO | CSS-animated sun glyph only; no animation asset is generated or exported. |
| LOUIS Director | UI ONLY | Director method is explanatory content; no live LOUIS model/API conversation or orchestration endpoint is connected. |
| Video generation | UI ONLY | Controls are disabled and explicitly state provider not connected. |
| Image generation | UI ONLY | Explanatory placeholder; no provider adapter or generation job. |
| Video editor | UI ONLY | No timeline engine, media processing or validated export. |
| MP4 / MOV / GIF / AVI conversion | NOT IMPLEMENTED | No converter action or FFmpeg/FFprobe worker integration found in this page. |
| Cloud storage / Asset Library | NOT IMPLEMENTED | No asset API or object storage integration. |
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
1. Guard localStorage reads and JSON parsing; malformed browser storage must not crash the project list.
2. Revoke the previous audio object URL when a new file is selected and on page teardown.
3. Add a proper project data model and persist script/storyboard/shot data under a project ID; do not treat DOM-only storyboard frames as saved assets.
4. Add accessible labels, keyboard focus states and explicit status announcements for navigation and file selection.
5. Add a server-side health/feature test suite before exposing real generation or upload actions.

## Required end-to-end evidence
For each capability record repository path and commit, UI entry point, backend endpoint/worker, provider or processing engine, persistence mechanism, test input, expected and actual output, validation result, known limitations, status and date.

## Non-negotiable converter audit
Browser MediaRecorder is a capture/recording API, not a universal converter. Changing a filename extension is not conversion. Remuxing is not transcoding and is valid only when codecs are compatible with the target container. Use FFmpeg and FFprobe in a controlled worker, then probe and decode actual outputs before marking a format verified.

## Next acceptance work
1. Browser-level tests for navigation, mobile menu, project draft creation/reload, storyboard append, camera metadata and audio playback.
2. Harden localStorage and audio object URL lifecycle.
3. Implement project API and durable storage with authorization before claiming cloud persistence.
4. Implement upload validation and object storage.
5. Implement FFmpeg/FFprobe worker and real format-specific acceptance tests.
6. Add provider adapters and LOUIS orchestration only after credentials, cost controls, queueing, output validation and human approval are configured.

## Release gate
No production feature claim until evidence exists. The current deployment is a foundation preview, not a complete production video studio.

# AQUARELLE STUDIO — Feature Status Register

**Current status:** Specification committed; implementation not yet audited.  
**Evidence rule:** A visible control, static mockup, code stub or successful HTTP response alone does not prove a capability works.

## Status vocabulary
- WORKING / VERIFIED — end-to-end operation tested with real input and validated output; evidence recorded.
- PARTIAL — some real behavior exists, but important workflow or acceptance criteria remain incomplete.
- DEMO — explicitly simulated/sample behavior for demonstration only.
- UI ONLY — visible interface exists, but no real operation is connected.
- NOT IMPLEMENTED — no implementation found.
- FAILED — attempted operation or acceptance test failed.
- NOT AUDITED — source and runtime have not yet been inspected.

## Initial register
All rows below are **NOT AUDITED** until source inspection and reproducible tests are completed. This is not a claim that the features are absent.

| Capability | Initial status | Required evidence |
|---|---|---|
| Studio interface | NOT AUDITED | Routes, responsive UI, navigation and control tests |
| Style management | NOT AUDITED | Create/edit/save/apply/reload style settings |
| Camera settings | NOT AUDITED | Parameters affect a real preview or connected engine |
| Storyboard | NOT AUDITED | Create/edit/reorder/save/reload frames linked to scenes |
| Audio upload | NOT AUDITED | Upload, validation, preview and persistent retrieval |
| Demonstration animation | NOT AUDITED | Demo clearly labelled and reproducibly playable |
| Real AI generation | NOT AUDITED | Configured provider, real job ID, provider response and validated asset |
| Real AI director | NOT AUDITED | Brief-to-plan workflow, structured scene/shot output and human approval |
| MP4 conversion | NOT AUDITED | FFmpeg output probe and decode validation |
| MOV conversion | NOT AUDITED | Compatible container/codec output probe and decode validation |
| GIF conversion | NOT AUDITED | Animated output with verified frame count/duration |
| AVI conversion | NOT AUDITED | Valid AVI container and supported codecs confirmed |
| Cloud storage | NOT AUDITED | Durable upload/download across process restart with access isolation |
| Project persistence | NOT AUDITED | Save/reload and ownership checks |
| Asset library | NOT AUDITED | Metadata, preview, search and version retrieval |
| Video editor | NOT AUDITED | Timeline persistence and real render/export |
| Audio generation | NOT AUDITED | Connected provider and validated audio output |
| Publishing | NOT AUDITED | Authorized destination, approval, real publish response and audit event |
| Beauty & Fashion | NOT AUDITED | Dedicated workflow and rights-safe asset handling |
| 12-language UI | NOT AUDITED | Locale coverage and language-switch tests |

## Required audit record
For each capability, record repository path(s) and commit, UI entry point, backend endpoint/service/worker, provider or processing engine, persistence mechanism, test input/procedure, expected and actual output, validation result, known limitations, final status and date.

## Non-negotiable converter audit
Browser MediaRecorder is a capture/recording API. It does not provide universal conversion among MP4, MOV, GIF and AVI. A UI button labelled MP4/MOV/GIF/AVI is not proof of conversion. Changing a filename extension is not conversion. Remuxing is not transcoding and is valid only when codecs are compatible with the target container.

Use FFmpeg and FFprobe in a controlled worker for the supported conversion matrix. Mark a format WORKING only after a real sample has been converted, probed and decoded.

## Release gate
No production feature claim until evidence exists. No production deploy from this foundation branch until code review, tests, resource review and explicit deployment planning are complete.

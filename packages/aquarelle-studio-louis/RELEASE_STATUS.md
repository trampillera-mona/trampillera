# Release status — source bundle

**Current package status:** SOURCE_BUNDLE_ASSEMBLED / RUNTIME_NOT_CERTIFIED

The package contains the AQUARELLE source and supporting specifications present in the source branch. It does not claim that every named production area is already implemented.

## Status labels
- **SOURCE_PRESENT** — corresponding code or documentation is present in this bundle.
- **PARTIAL** — only a subset of the intended workflow is represented.
- **PLANNED** — described in product scope/roadmap, implementation not established.
- **UNVERIFIED** — implementation exists but no accepted end-to-end evidence is available.
- **VERIFIED** — only after repeatable runtime tests with recorded inputs and outputs.

## Explicit release gates
- Local OLAMAQ node discovery and capability report.
- Local-only JARVISER routing; deny remote providers unless explicitly approved.
- FFmpeg/FFprobe worker, queue, cancellation, progress, failure handling and output validation.
- Real MP4 export and audio mixing tests.
- Image→Video and Video→Long Video tests on the target local runtime.
- Character identity and appearance continuity tests across shots.
- Media vault persistence, restore and project portability.
- Licensing/provenance checks, secret scan and dependency audit.
- Human approval for publish/export and provider changes.

Do not infer VERIFIED from source presence. Existing production services were not modified by creating this package.

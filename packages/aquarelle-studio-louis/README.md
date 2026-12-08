# AQUARELLE STUDIO — LOUIS
## THE SUN KING OF CINEMA

This is the consolidated AQUARELLE source bundle, with the baseline source snapshot and preserved variants gathered from **26 AQUARELLE feature branches**.

## What's inside
- Baseline studio source, JARVISER routers, repository layer, tests, schemas, CI workflows and product documentation.
- **152 branch-variant files** preserving materially different revisions without overwriting or silently merging them.
- Long Video Workbench, Character Performance / Lip Sync, Scene Generation Studio, SDT5D, Timeline / Video Studio, Video Mixer, Workspace Manager, provider research and discovery, compute/resource exchange, registry contracts, isolated persistence and PostgreSQL adapter/integration-test work.
- LOUIS product passport and director / production specifications.
- Complete product scope: IDEA & SCRIPT; CHARACTERS & WORLDS; STORYBOARD & SHOT LIST; IMAGE & VIDEO GENERATION; EDIT & FUSION; COLOR & PHOTO; FAIRLIGHT; DELIVER & DISTRIBUTION; VISUAL CONTINUITY ENGINE; PRODUCTION INTELLIGENCE.

## Folder layout
- `source/` — baseline source snapshot, preserving original repository paths.
- `branch-variants/<branch-slug>/` — alternative branch revisions, preserving original paths inside each branch folder.
- `BRANCH_VARIANTS.md` — list of represented branches and how to read the preserved variants.
- `package-manifest.json` — machine-readable inventory and blob hashes.
- `MODULE_MAP.md` and `RELEASE_STATUS.md` — module overview and verification boundary.

## Important: not a merged runtime
Different feature branches contain competing versions of UI and modules. They are retained side-by-side for comparison and integration; no claim is made that every revision can be combined into one runnable build without conflict resolution.

## Runtime and integration boundary
This is a curated source package, **not a certified standalone installer**. Source files are preserved under `source/` and `branch-variants/`; their relative references and parent application dependencies have not been rewritten.

Architecture target:
- JARVISER: orchestration, permissions, provider routing and governance.
- LOUIS: creative direction and production coordination.
- OLAMAQ: local compute/runtime node.
- AQUARELLE: creative production workspace.

## Local-first constraints
- No assistant API or closed assistant-generation capacity is required by this package.
- No paid external provider is enabled by default.
- Provider adapters remain disabled until explicitly configured and tested.
- No changes to production TRAMPILLERA services are part of this package.

## Verification policy
Code presence is not proof of runtime capability. In particular, do not claim real MP4 rendering/mixing, Image→Video, Video→Long Video, local model execution, or provider execution until end-to-end tests pass on the intended OLAMAQ node.

See `BRANCH_VARIANTS.md` before choosing a canonical implementation.

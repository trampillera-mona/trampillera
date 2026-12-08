# AQUARELLE branch variants

This package preserves AQUARELLE-related revisions from 26 feature branches. There are 55 baseline source files and 152 additional branch-variant files.

## Represented branches

- `feat/aquarelle-character-performance-lipsync`
- `feat/aquarelle-client-media-architecture`
- `feat/aquarelle-color-page-preview-grade`
- `feat/aquarelle-global-compute-exchange`
- `feat/aquarelle-global-provider-research`
- `feat/aquarelle-isolated-persistence-migrations`
- `feat/aquarelle-long-video-workbench`
- `feat/aquarelle-louis-atelje-integration`
- `feat/aquarelle-louis-open-technology-lab`
- `feat/aquarelle-louis-studio-foundation`
- `feat/aquarelle-louis-studio-v1`
- `feat/aquarelle-louis-toce-integration`
- `feat/aquarelle-postgres-integration-tests`
- `feat/aquarelle-postgres-isolated-adapter`
- `feat/aquarelle-provider-autodiscovery-no-huggingface`
- `feat/aquarelle-registry-json-schemas-v1`
- `feat/aquarelle-render-repository-test-mode`
- `feat/aquarelle-repository-layer-v1`
- `feat/aquarelle-resource-exchange-foundation`
- `feat/aquarelle-scene-generation-studio`
- `feat/aquarelle-sdt5d-generative-studio`
- `feat/aquarelle-timeline-editor-v2`
- `feat/aquarelle-vibrant-creative-ui`
- `feat/aquarelle-video-mixer-character-dna`
- `feat/aquarelle-video-studio-edit-desk`
- `feat/aquarelle-workspace-manager-v1`

## Reading the variants
- Baseline files are in `source/`.
- Branch-specific files are in `branch-variants/<branch-slug>/`.
- The branch slug replaces `/` with `--`; for example, `feat/aquarelle-long-video-workbench` is stored as `feat--aquarelle-long-video-workbench/`.
- Only revisions that differ from the baseline at the same source path are copied into the variant area. Identical blobs are not duplicated.
- Multiple branch revisions may represent alternative or sequential designs. They are not all intended to run together.

## Important variants included
- Character performance and lip-sync
- Client media architecture
- Color page preview grade
- Global compute exchange and provider research
- Long Video Workbench
- LOUIS / Atelje / studio foundation and TOCE integration
- Isolated persistence and PostgreSQL adapter / integration tests
- Provider autodiscovery
- Registry JSON schemas
- Render repository test mode and repository layer
- Resource exchange
- Scene generation studio
- SDT5D generative studio
- Timeline editor v2
- Vibrant creative UI
- Video mixer + Character DNA
- Video Studio edit desk
- Workspace manager

## Integration rule
Do not select a canonical implementation by branch name alone. Compare each candidate's dependencies, tests, API contracts, UI references and runtime behavior. Resolve conflicts in an isolated integration branch and run acceptance tests before any deployment.

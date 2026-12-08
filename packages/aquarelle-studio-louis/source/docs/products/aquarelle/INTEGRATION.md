# AQUARELLE — TRAMPILLERA Integration Boundaries

## 1. Product position
AQUARELLE STUDIO is the creative production environment within TRAMPILLERA MEDIA. It creates and prepares audiovisual works. Distribution and ecosystem governance remain separate responsibilities.

## 2. Responsibility map

| Component | Responsibility | AQUARELLE relationship |
|---|---|---|
| JARVISER | Ecosystem orchestration, governance, delegation, permissions | Receives/dispatches authorized creative tasks and status |
| LOUIS | Creative direction, script, storyboard and production planning | Specialist intelligence inside AQUARELLE |
| OLAMAQ | Compute/resource execution and infrastructure support | May provide configured execution resources |
| RIMA | Research, analysis and strategy | May supply attributed research/context |
| TRAMPILLERA CINEMA | Cinema catalogue and distribution | Receives approved release packages |
| NAZA CINEMA | Independent cinema | Receives creator-approved independent works |
| BROADCAST | Live production and streaming | Optional live-production integration |
| COMMUNITY | Creators and audiences | Profiles, discussions and community release |
| MEDIA SHOP | Commercial distribution/licensing | Authorized sales and licensing |
| CINDERELLA | Editorial and publishing workflows | Editorial packaging and publishing coordination |

## 3. Integration rules
- Use authenticated, scoped service-to-service interfaces.
- Each system enforces its own authorization.
- Pass stable project, asset and job identifiers rather than large binary files through orchestration messages.
- Share only minimum required metadata.
- Record origin and version of external research/materials.
- Treat incoming status as untrusted until verified against the source operation.
- No assumed live connection: an integration is active only after configuration and end-to-end testing.
- Do not change another TRAMPILLERA module as part of AQUARELLE work without separate scope and review.

## 4. Publishing contract
AQUARELLE prepares a release package containing master asset, renditions, poster/thumbnail, captions/subtitles, metadata, rights/provenance records and creator approval. A destination adapter validates requirements and returns a verifiable publication receipt or structured failure. No UI-only Published state.

## 5. Git and deployment
The foundation lives in a dedicated branch of trampillera-mona/trampillera. Keep the work isolated. Do not merge to main, change Render production configuration, add paid services or alter production routes/databases until the branch passes review and the deployment plan is explicitly approved.

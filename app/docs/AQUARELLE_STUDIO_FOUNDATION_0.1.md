# AQUARELLE STUDIO — LOUIS
## Foundation 0.1 · preservation and implementation note

### Scope
A provider-neutral cinematic workspace at `/aquarelle-studio/`. Added as a new static directory under `app/public`; no existing server routes, database schema, project pages or Render settings are changed.

### Existing work preserved
The supplied `WELLA Black Hole Video Engine — AI Cinema Studio` source is archived at `app/public/aquarelle-studio/legacy/wella-video-engine-v2-original.html` and remains separately accessible from the new workspace. The source in the user's Library remains untouched. The legacy tool is retained for reference and selective future migration; its browser-side canvas renderer must not be represented as a connected generative AI provider.

### New modules
- Studio Desk: editable creative brief, storyboard, camera intent and scene continuity constraints.
- AQUARELLE Memory: character, world, approval and provenance rules.
- Asset Library: local metadata registration; files are not uploaded by the page.
- Engine Routing: provider-neutral adapter acceptance checklist; no live provider configured.
- Cinematic Continuity Exchange (CCX): original draft proposal for portable creative context and rights metadata; not an adopted standard.

### Capability boundary
The page uses browser localStorage and exports JSON/Markdown. It does not generate video, upload source files, call paid APIs, authenticate users or provide cloud persistence. No secrets are stored in Git. A live adapter requires a reviewed server-side implementation, secret management, pricing/rights review, real test jobs and human approval.

### Preservation and governance
- Keep original source and prior project artifacts unchanged.
- Never silently discard unsupported continuity fields.
- Mark unknown rights as unverified; do not publish.
- Keep private assets, credentials and customer data out of public Git.
- Require human approval before paid batches and external publication.

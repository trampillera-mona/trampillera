# AQUARELLE OpenTV-inspired Cinema Workbench

Status: UI PREVIEW CODED / ENGINE NOT CONNECTED
Route: `/aquarelle/opentv-workbench.html`
Service: `atelje-gea-jarviser`
Branch: `feat/aquarelle-render-repository-test-mode`

## Scope

This is an isolated, standalone browser workbench inspired by visual AI film-production workflows. It does not embed, fork or install the OpenTV application.

The page provides:
- director's canvas concept frame;
- editable shot list and per-shot visual direction;
- storyboard navigation;
- character continuity notes;
- dialogue and sound preparation;
- a visual edit timeline;
- local browser workspace save;
- JSON shot-list export.

## Integration boundaries

- LOUIS remains the creative director.
- JARVISER remains the orchestration, approval and audit control plane.
- OLAMAQ remains the model and compute layer.
- TOCE remains the external compute exchange.
- OpenTV is an external candidate, not a live dependency.
- ChangJi remains a separate candidate render worker.

No API keys, credentials, provider endpoints, MCP connections, database writes, GPU jobs or external dispatch are configured by this page. The page makes no network requests. It explicitly labels engine status as NOT CONNECTED.

## Verification

The deployment test command includes `tests/aquarelle-opentv-workbench.test.js`, which checks the page structure, visible connection status, script syntax and absence of external dispatch calls.

A successful test verifies the local workbench contract only. It does not verify an OpenTV installation, model-provider access, GPU generation or MP4 export.

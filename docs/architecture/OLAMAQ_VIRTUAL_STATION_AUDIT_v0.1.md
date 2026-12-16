# OLAMAQ SMART STATION — Existing Virtual Station Audit v0.1

**Repository:** `trampillera-mona/trampillera`  
**Audit date:** 2026-12-17  
**Source branch:** `main`  
**Status:** SOURCE FOUND · CODE REVIEW COMPLETED · LIVE VISUAL QA NOT VERIFIED

## 1. Recovery result

The original Yandex Station-style virtual prototype does not need to be recreated or restored from an external archive: its source is already present in the current main branch.

Primary source:
- `app/jarviser-pilot/station/index.html`

Related integration:
- `app/jarviser-pilot/index.html` — JARVISER Pilot Console, embeds the station in an iframe at `/station/`.
- `app/jarviser-pilot/server.js` — serves the station and exposes authenticated Ollama status/chat endpoints.
- `app/jarviser-pilot/README.md` — documents the pilot's operating and security boundaries.

The source was introduced in commit `e8cc45d2e5d7bf148292bc2fe3cf2efdc4ba7cb6` (3 December 2026), titled `feat(jarviser): add Ollama Local Core virtual station`. The same station source is present in `main`.

## 2. Existing 3D scene

The station is a browser-based Three.js scene using the Three.js 0.160.0 module and OrbitControls.

Verified source elements:
- fabric-like procedural texture on the speaker enclosure;
- top cap and illuminated violet ring;
- orbitable camera with damping and zoom bounds;
- opening side bay with animated door;
- dark slot geometry;
- one removable virtual cartridge labelled OLLAMA LOCAL CORE;
- cartridge pins and an illumination effect;
- responsive controls for opening/closing the bay, inserting/removing the virtual cartridge, and resetting the camera.

The 3D source is a visual prototype. The fabric texture is procedurally generated in the browser; the model is not a manufacturer CAD file.

## 3. Declared virtual geometry

The source defines:
- bay: `BoxGeometry(0.08, 0.12, 0.16)`;
- cartridge body: `BoxGeometry(0.045, 0.075, 0.115)`;
- cartridge top: `BoxGeometry(0.047, 0.008, 0.117)`, offset by `+0.041 m` on Y.

Using the scene's nominal 1 unit = 1 metre convention, the bay is represented as 80 × 120 × 160 mm. The combined conservative cartridge envelope is represented as approximately 47 × 82.5 × 117 mm.

**Critical limitation:** these are dimensions inferred from virtual Three.js geometry. They are not measurements of a physical Yandex Station enclosure, a manufacturer cavity, manufacturing tolerances, clearances, connector placement, or thermal envelope. Physical fit is therefore UNKNOWN.

Only the OLLAMA LOCAL CORE cartridge has 3D geometry. Other proposed module roles remain conceptual and have not been validated for mechanical or electrical fit.

## 4. Existing JARVISER / Ollama integration

The Pilot Console embeds the station using an iframe and exchanges same-origin messages:
- station to console: `STATION_READY`, `CORE_INSERTED`, `CORE_REMOVED`;
- console to station: `PILOT_ACCESS`, `OLLAMA_STATUS`.

The server source includes:
- `GET /station/` — serves the virtual station;
- `GET /api/pilot/ollama/status` — authenticated endpoint that checks the configured Ollama API and lists models;
- `POST /api/pilot/ollama/chat` — authenticated, PUBLIC-classified test generation against a model reported as installed.

The Ollama endpoint is configured server-side using `OLLAMA_BASE_URL`; optional `OLLAMA_API_KEY` is sent server-to-server. The browser does not receive the endpoint credential. The server requires HTTPS for the configured base URL and applies a request timeout.

The station's insert action is a virtual UI event. It does not install software, power a physical cartridge, or itself connect to Ollama. The Pilot Console handles the actual API check and generation request.

## 5. Render evidence snapshot

The Render workspace contains the web service `trampillera-jarviser-pilot`:
- service ID: `srv-dc8a5pd9fdbs73b4fse0`;
- URL: `https://trampillera-jarviser-pilot.onrender.com`;
- latest listed deploy at audit time: `dep-dc8u1249v7es73elcrag`, status `live`;
- deployed commit: `d4e31da0b1bf7aa1f007be64bae1f111c4e8a777`.

The latest available application startup log inspected for this audit (2026-12-16 13:55 UTC) reported `ollama: NOT_CONNECTED`. This is evidence that a live Ollama connection was not established at that startup. It does not establish the current environment-variable value or a later connection state.

The web retrieval attempt could not access the station URL, and no matching Render request log for `/station/` was returned in the inspected log window. Therefore browser rendering, interaction and current HTTP reachability are **NOT VERIFIED** by this audit.

## 6. Branch hygiene

The historical branch `feat/olamaq-jarviser-yandex-station-test` contains 39 commits ahead of and 163 commits behind the current main branch at the time of comparison. It includes additional OLAMAQ previews and experiments, but it is stale and diverged.

Do not merge that branch wholesale. The original station source is already in main. Any future reuse of individual files from that branch must be reviewed and cherry-picked or ported selectively.

## 7. Readiness matrix

| Capability | Status | Evidence / boundary |
|---|---|---|
| Original station source | FOUND IN MAIN | `app/jarviser-pilot/station/index.html` |
| Three.js scene and orbit camera | IMPLEMENTED IN SOURCE | Browser source reviewed; live visual QA pending |
| Opening bay animation | IMPLEMENTED IN SOURCE | Three.js door group |
| OLLAMA LOCAL CORE virtual cartridge | IMPLEMENTED IN SOURCE | One cartridge has geometry |
| Additional interchangeable cartridges | NOT IMPLEMENTED | Roles only; no geometry/fit validation |
| Pilot Console iframe bridge | IMPLEMENTED IN SOURCE | Same-origin `postMessage` handlers |
| Ollama API status/chat routes | IMPLEMENTED IN SOURCE | Server code reviewed |
| Ollama runtime connected | NOT VERIFIED / LAST LOG NOT_CONNECTED | No current successful API check available |
| Binary local inference on target hardware | NOT VERIFIED | No target hardware baseline |
| Ternary model inference | NOT IMPLEMENTED / NOT VERIFIED | No BitNet or other ternary runtime integrated |
| Hybrid scheduler | NOT IMPLEMENTED | No workload-routing engine |
| Physical cartridge or custom hardware | NOT IMPLEMENTED | No hardware design or validation |

## 8. Recommended next engineering sequence

1. Open the deployed Pilot Console and visually verify the embedded 3D station on desktop and mobile.
2. Confirm `/station/` and `/ready` respond on the live service.
3. Review the Render environment-variable configuration without exposing secret values; establish whether `OLLAMA_BASE_URL` is configured.
4. If a private, access-controlled HTTPS Ollama endpoint exists, run the existing authenticated status check and a harmless PUBLIC test prompt. Do not expose an unauthenticated Ollama port publicly.
5. Preserve the original station geometry and interaction. Add OLAMAQ branding and Binary/Ternary labels only as a controlled design revision.
6. Establish a binary local-inference baseline before attempting a ternary model comparison.
7. Only then design a hybrid scheduler and any physical module concept.

No application code, database, hardware configuration or Render deployment was changed during this audit.

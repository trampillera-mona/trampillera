# AQUARELLE API Route Trace — v1

**Status:** SOURCE TRACE + RENDER CONFIGURATION INSPECTION  
**Date:** 2026-12-08  
**Repository:** trampillera-mona/trampillera  
**Audited branch:** `feat/aquarelle-render-repository-test-mode`  
**Service:** `atelje-gea-jarviser` (`srv-dc8mo22fngtc739h1u60`)  
**Production changes:** NONE. No deploy, restart, env change, database query, provider call, or migration was performed.

## 1. Critical correction to the previous backend audit

The previous audit inspected the main platform server `app/server.js` and found no AQUARELLE routes there. That finding is correct for the monolith but incomplete for the whole deployed application.

The AQUARELLE API is mounted by a separate Express process:
- Entrypoint: `app/jarviser-architect-service/server.js`
- Generation router: `app/jarviser-architect-service/aquarelle-generation-router.js`
- Scene studio router: `app/jarviser-architect-service/aquarelle-scene-studio-router.js`
- TOCE broker router: `app/toce-broker/express-router.js`

The Render service is configured to start this standalone server. Therefore the deployed AQUARELLE API is not expected to be found in the main `app/server.js` route list.

## 2. Render service configuration confirmed

Read-only Render service inspection returned:
- Service name: `atelje-gea-jarviser`
- Service ID: `srv-dc8mo22fngtc739h1u60`
- Public base URL: `https://atelje-gea-jarviser.onrender.com`
- Repository: `https://github.com/trampillera-mona/trampillera`
- Branch: `feat/aquarelle-render-repository-test-mode`
- Root directory: repository root
- Runtime: Node
- Region: Frankfurt
- Plan: Free
- Build command: `cd app && npm install --omit=dev --no-audit --no-fund && npm run test:aquarelle-repository`
- Start command: `cd app && node jarviser-architect-service/server.js`
- Auto-deploy: OFF
- Latest deploy observed: `dep-dcc04tm7bikc73944iq0`, status `live`
- Deployed commit: `1365ff75cc340c5004eabd8298895174ab0f6c11`

This establishes that Render is configured to run the standalone JARVISER/AQUARELLE service and that the latest listed deploy is live. It does not by itself prove every endpoint or external provider is responding successfully at runtime.

## 3. Request path from the AQUARELLE UI

The browser loads `/aquarelle/` from the standalone service. The service mounts the static client directory:
`app.use("/aquarelle", express.static(.../public/aquarelle))`

The UI scripts are loaded by `app/public/aquarelle/index.html`, including:
- `/aquarelle/generation-studio.js`
- `/aquarelle/generation-combination-engine.js`
- `/aquarelle/scene-generation-studio.js`
- `/aquarelle/character-performance-lipsync.js`
- `/aquarelle/media-vault.js`
- `/aquarelle/video-studio.js`
- `/aquarelle/production-desk.js`
- `/aquarelle/workspace-manager.js`

Because the client calls relative paths such as `/api/aquarelle/generation/status`, those calls target the same origin serving the studio. The standalone server mounts the generation router at `/api/aquarelle/generation`.

## 4. Real image/video generation route

### 4.1 Availability check

UI:
`GET /api/aquarelle/generation/status`

Router:
`router.get("/status", ... snapshot())`

The response reports:
- provider label: Replicate;
- whether a provider token exists;
- whether the studio access gate is configured;
- image/video availability based on token + gate + model identifier format;
- selected model identifiers, if syntactically valid;
- execution mode `REMOTE_PROVIDER`;
- storage mode `BROWSER_LOCAL_AFTER_IMPORT`;
- queue mode `REQUEST_POLLED_IN_MEMORY`.

Important: `available=true` is a configuration-derived readiness flag. It does not independently prove a successful provider request, available account credit, model entitlement, model health, or a validated output.

### 4.2 Submit a generation job

UI:
`POST /api/aquarelle/generation/jobs`

Request includes:
- `modality`: image or video;
- `prompt`;
- optional aspect ratio;
- optional video duration;
- `approveExternalProcessing: true`;
- `Authorization: Bearer <studio access token>`.

The browser requires the creator to tick the explicit external-processing consent checkbox. The server independently requires:
- a valid bearer token matching `AQUARELLE_GENERATION_ACCESS_TOKEN`;
- image or video modality;
- prompt of at least 8 characters;
- explicit approval flag;
- configured Replicate token;
- syntactically valid model name from the corresponding environment variable;
- configured studio access gate.

The router then calls the Replicate API:
`POST https://api.replicate.com/v1/models/{model}/predictions`

The model names come from:
- `AQUARELLE_IMAGE_MODEL`
- `AQUARELLE_VIDEO_MODEL`

Optional model-specific input JSON comes from:
- `AQUARELLE_IMAGE_INPUT_JSON`
- `AQUARELLE_VIDEO_INPUT_JSON`

The router records the returned provider prediction ID and returns an HTTP 202 job response.

### 4.3 Poll job status

UI:
`GET /api/aquarelle/generation/jobs/:id`

The browser polls every 5 seconds. The server looks up the job in its in-process `Map`, then requests the current Replicate prediction:
`GET https://api.replicate.com/v1/predictions/{providerPredictionId}`

Provider states are mapped into local states:
- `succeeded` → `COMPLETED`
- `failed` → `FAILED`
- `canceled` → `CANCELLED`
- all other nonterminal states → `RUNNING`

The output URL is accepted only when it is HTTPS and belongs to the `replicate.delivery` host family.

### 4.4 Download output

UI:
`GET /api/aquarelle/generation/jobs/:id/download`

Server:
- requires the same generation bearer token;
- requires a completed job and approved output URL;
- fetches the media from the restricted provider output host;
- follows a limited number of redirects;
- rejects non-image/non-video media types;
- enforces the 200 MB maximum;
- streams the media back to the browser.

The browser then imports the downloaded Blob into `AquarelleMediaVault`. That import is local to the browser's IndexedDB and active local project. It is not a cloud upload or a server-side project asset registration.

## 5. Important limits of the generation service

The generation router is real code that calls Replicate when correctly configured and approved. However, the current implementation has important limits:

1. **In-memory job ledger:** jobs are stored in `const jobs = new Map()`. They are not persisted in PostgreSQL. A process restart or redeploy can erase active/recent job records. The UI error explicitly warns that a Render restart may have cleared the ledger.
2. **One service process / one instance:** Render currently reports one instance. There is no durable shared queue or worker in this implementation.
3. **Bounded ledger:** maximum 80 jobs; old entries are removed only when the limit is reached and they are older than six hours.
4. **Rate limit:** at most three job submissions per IP in a 15-minute window. The current in-memory rate-limit map is also process-local.
5. **No durable idempotency:** the router does not persist an idempotency key for job creation.
6. **No cancel endpoint:** provider polling recognizes a cancelled provider state, but the inspected router exposes no client cancellation route.
7. **No database-backed audit receipt:** generation jobs and provider receipts are not written to the AQUARELLE PostgreSQL repository by this router.
8. **No verified final film pipeline:** receiving an image/video file is not equivalent to a validated timeline render, codec QC, rights review, or approved release.
9. **Provider configuration not disclosed:** source inspection reveals required environment variable names, not their actual values or whether each is currently present. No secret values were read or exposed.
10. **Configuration status is not end-to-end proof:** a configured token and model string do not prove that Replicate accepts the request or that the model is currently usable.

## 6. Scene generation, voice and lip-sync

The scene-generation UI is deliberately local-only:
- image staging and preview remain in the browser;
- video generation controls are disabled;
- voice generation controls are disabled;
- script text says external engines remain disabled pending verified JARVISER routing.

The separate scene router exposes:
`POST /api/aquarelle/scene-studio/tts`

It returns HTTP 410 and states that external voice generation is disabled pending verification of a non-Hugging-Face provider. It does not make a provider call.

The lip-sync client is also disabled. Its button reports that the previous adapter has been removed and no alternative adapter is verified. No upload or provider request is made by this module.

## 7. TOCE — compute registry and dry-run

The standalone server mounts:
`app.use("/toce", createToceRouter())`

Routes:
- `GET /toce/health`
- `GET /toce/api/registry`
- `POST /toce/api/dry-run`

The registry and scheduler are static/local to the service process. The policy is observe-and-dry-run:
- `dispatch_enabled: false`;
- no provider API calls;
- no compute provisioning;
- no payments or spend;
- registry entries are discovery leads, not verified live capacity.

The AQUARELLE combination engine uses `GET /toce/api/registry` to retrieve candidate records and labels its ranking as static research only. Its own policy explicitly says no provider probes, no job dispatch and no spend authorization. The dry-run panel sends an empty offers list and requests a schedule simulation only.

Therefore TOCE is not currently a live GPU marketplace or dispatch scheduler. It is a read-only registry plus simulation boundary.

## 8. LOUIS and JARVISER service boundary

The same standalone process also mounts:
- `/api/jarviser-architect`
- `/api/jarviser-realtor`

Its `/ready` response identifies service `atelje-gea-jarviser`, profiles, AQUARELLE/TOCE modules, TOCE dry-run mode, dispatch disabled, and persistence disabled.

The server's browser-origin allowlist includes the AQUARELLE service origin and selected TRAMPILLERA domains. This is an origin control, not user authentication. Generation requests additionally require the dedicated bearer access token.

## 9. Data location map

| Data / operation | Current location or behavior | Durability |
|---|---|---|
| Studio page and JS | Render-served static files | Git + deployed service |
| Generation provider credentials/model config | Render environment variables | Not inspected; secret values not exposed |
| Generation job status | Node process `Map` | Temporary; lost on process restart |
| Provider prediction | Replicate API | Provider-managed |
| Generated output before import | Replicate delivery URL | Provider retention/availability applies |
| Downloaded output in studio | Browser Blob, then IndexedDB | Browser/device-local |
| Active project and character DNA | localStorage | Browser/device-local |
| Video timeline/edit decisions | Browser IndexedDB | Browser/device-local |
| TOCE registry | Static JSON loaded by service | Git/deploy version |
| TOCE dry-run result | Computed per request | Not persisted |
| AQUARELLE repository abstraction | PostgreSQL repository module exists | Not wired into this generation router based on inspected source |

## 10. What is proven and what is not

**Proven from source and Render configuration inspection**
- Render is configured to run the standalone JARVISER service entrypoint.
- The latest listed Render deploy is marked LIVE on the expected branch and commit.
- The standalone server mounts the AQUARELLE generation, scene, and TOCE routers.
- The generation router contains a real Replicate API request path gated by bearer token and explicit per-job approval.
- TOCE dispatch is disabled; scene TTS and lip-sync are disabled.
- The generation job ledger is in memory; imported media is stored locally in the browser.

**Not proven by this inspection**
- Current values/presence of secret environment variables.
- Live HTTP response from each endpoint at the time of this audit.
- Successful real Replicate generation on the current deployed revision.
- Actual billing/account quota or current model entitlement.
- Survival of jobs across a Render restart.
- Durable project/media persistence, multi-user collaboration, server-side render, final QC or publishing.
- End-to-end test completion. The Render build command runs the repository unit test only; it does not run a provider generation or full browser workflow.

## 11. Recommended engineering sequence

1. Keep the current UI and real Replicate adapter intact.
2. Perform read-only runtime checks of `/ready`, generation `/status`, TOCE `/health`, and TOCE `/api/registry` without sending prompts or creating jobs.
3. Confirm environment-variable presence as booleans only; never print secret values.
4. Add an explicit durable job store and event ledger in an isolated test database, after identity/schema preflight and approval.
5. Add idempotency, restart recovery, job expiry policy, retry policy, cancellation semantics and durable rate limits.
6. Separate generation completion from media verification, project import, postproduction render, QC, rights review and release approval.
7. Build end-to-end tests with a mock provider first; then one deliberately approved, cost-capped real provider test in staging.
8. Only after evidence exists, consider a separately approved production rollout.

## 12. Safety record

This trace was read-only. No prompt was submitted, no provider was called, no paid operation was attempted, no secrets were read, no database was connected, and no Render configuration or deployment was changed.

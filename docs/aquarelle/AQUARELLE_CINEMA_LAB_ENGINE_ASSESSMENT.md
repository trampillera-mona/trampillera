# AQUARELLE Cinema Lab — Engine Assessment & Integration Gate

Status: RESEARCHED / NOT INSTALLED / NOT DEPLOYED
Branch: test/aquarelle-cinema-stack-2026-12-13
Baseline: 31ad1e8811288fb237a0db256b0ae087331c12c8
Production impact: none

## 1. Operating boundary

LOUIS remains the master production orchestrator. JARVISER owns job state, approvals, evidence and audit. A rendering engine is an executor, not the authority for project state or release decisions.

The Render service is the control plane only. Do not install GPU model weights or run long video inference inside the current Render Free web service. Do not connect this experiment to production PostgreSQL, production credentials, or automatic external spend.

The current generation route is a Replicate-backed image/video request path with an in-memory job ledger and explicit per-request external-processing approval. It is not a persistent film-production pipeline. The current scene-studio TTS endpoint is intentionally retired (HTTP 410); do not treat voice generation as available.

## 2. Candidate assessment

| Candidate | Useful role | Deployment reality | License / risk | Decision |
|---|---|---|---|---|
| ChangJi | Closest end-to-end film production line: story, script, cast/location understanding, storyboard, frames, video, speech, assembly and film join; exposes HTTP API and persistent jobs | Native C++17 application; model weights are separate downloads; expects local GPU/VRAM-aware execution. Not suitable for this Render Free runtime | Application Apache-2.0; each model weight and third-party component needs its own license review. Telemetry is enabled by default per upstream docs and must be disabled for a private deployment | Preferred first engine to evaluate as an external worker, not to embed in Render |
| Castcut | Character continuity, ComfyUI workflow, scene generation, timeline, subtitles and finishing | Requires ComfyUI and a substantial GPU; upstream lists 24 GB VRAM for full toolset and ~100 GB model storage | MIT application license; model weights and ComfyUI custom nodes have separate terms | Strong later candidate if a GPU worker already exists |
| AI Video Production Editor | Editing/previs, node pipelines and provider integrations | Electron-first for local folders and integrations; browser build is a development/preview mode | GPL-3.0-or-later core; check copyleft implications before incorporating or redistributing code | Evaluate as a separate editor, do not merge its code into the service |
| OpenDirector | Agent-driven asset generation and timeline editing / MP4 export | Local-first desktop/browser harness; can connect self-hosted vLLM-Omni or commercial cloud providers | Apache-2.0; third-party assets and providers need separate review | Keep as a comparison candidate; not yet selected |

## 3. Proposed topology

`AQUARELLE UI → LOUIS API → JARVISER job ledger / approval gate → worker adapter → rendering engine → media vault → verification → LOUIS review`

The worker must be independently addressable and replaceable. The adapter contract should expose:

- `GET /health`: worker availability, engine/version, capabilities, GPU and free VRAM, model readiness.
- `POST /jobs`: accept an idempotency key, immutable input manifest, requested capability and approval reference.
- `GET /jobs/{id}`: report explicit queued/running/succeeded/failed/cancelled state and progress.
- `POST /jobs/{id}/cancel`: best-effort cancellation with a confirmed result.
- `GET /jobs/{id}/artifacts`: return artifact metadata and authenticated download references.

No adapter may report success based only on an accepted request. A job is complete only after the artifact exists, SHA-256 is computed, media is probed with FFprobe, the file decodes, duration/codec/container are recorded, and the asset is imported into the Media Vault. Human review remains required for story, visual quality and character continuity.

## 4. First proof-of-capability film

Use a deliberately small, repeatable test:

1. One original character, one location, three shots.
2. Record the exact prompts, model IDs/revisions, seeds, parameters, worker version and source hashes.
3. Generate three stills, then three short clips; do not assume still generation proves video generation.
4. Generate one voice line and one subtitle track only if the selected engine reports a working speech capability.
5. Assemble a single MP4 and verify it with FFprobe and a full decode.
6. Check character continuity across all three shots and record human review separately from machine checks.
7. Repeat the same manifest once to measure reproducibility and actual runtime/cost.

Pass criteria: real media files; non-zero and plausible duration; decodable streams; valid SHA-256; complete provenance; no hidden simulated status; no production database writes; no external spend without explicit approval.

## 5. Immediate implementation sequence

1. Keep the production branch and Render service untouched.
2. Add only a test-branch adapter contract and isolated job/evidence schema.
3. Run static/unit tests in CI or a local environment before any deployment.
4. Select a worker host only after checking GPU type, VRAM, disk, network access, persistence, privacy, pricing and model license.
5. Connect one candidate behind the adapter; do not hard-wire the UI to a vendor.
6. Run the three-shot proof film and retain all evidence.
7. Consider an in-service route or deployment only after a separate explicit release decision.

## 6. Current verified facts vs unknowns

Verified from the checked repository source:
- Node service mounts AQUARELLE at `/aquarelle`.
- Existing generation route calls Replicate, requires an access token and per-request external-processing approval, keeps its job ledger in process memory, and supports media download up to 200 MB.
- Scene-studio TTS route is retired and returns HTTP 410.
- AQUARELLE repository has registries for models, artifacts, compute offers, benchmarks, jobs, assets, evidence and audit events.
- Existing tests include explicit database-identity verification and parameterized SQL checks.

Not verified yet:
- No ChangJi, Castcut, OpenDirector or AI Video Production Editor installation exists in this service.
- No GPU worker endpoint, worker credentials, model weights or persistent film job queue have been configured for this experiment.
- No candidate has been run end-to-end against the user's own footage or generated a verified MP4 in this environment.
- No model-weight commercial-use review has been completed.

## 7. Release and safety rule

This document is a research/design artifact only. It does not change the Render service, production database, secrets, DNS, deployment branch or public UI. A Git commit is not a deployment. A passing unit test is not proof of a generated film. Status remains RESEARCHED until an actual worker run produces verifiable artifacts.
